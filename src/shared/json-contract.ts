/**
 * 极简 Schema 校验 + JSON 提取。
 *
 * 不引 zod：① 包体小；② 校验规则就这几条，自己写反而更好读；
 * ③ 校验失败时我们要把"哪一条不合法"喂回模型，自己写的路径信息更可控。
 */

export type SchemaNode =
  | {
      type: 'object';
      properties: Record<string, SchemaNode>;
      required?: string[];
    }
  | { type: 'array'; items: SchemaNode; minItems?: number; maxItems?: number }
  | { type: 'string'; enum?: readonly string[]; maxLength?: number; minLength?: number }
  | { type: 'number'; min?: number; max?: number }
  | { type: 'boolean' };

export interface ValidationIssue {
  path: string;
  message: string;
}

export function validate(value: unknown, schema: SchemaNode, path = '$'): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  walk(value, schema, path, issues);
  return issues;
}

function walk(value: unknown, schema: SchemaNode, path: string, out: ValidationIssue[]): void {
  switch (schema.type) {
    case 'object': {
      if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        out.push({ path, message: '应为对象' });
        return;
      }
      const obj = value as Record<string, unknown>;
      for (const key of schema.required ?? []) {
        if (!(key in obj)) out.push({ path: `${path}.${key}`, message: '缺少必填字段' });
      }
      for (const [key, node] of Object.entries(schema.properties)) {
        if (key in obj) walk(obj[key], node, `${path}.${key}`, out);
      }
      return;
    }
    case 'array': {
      if (!Array.isArray(value)) {
        out.push({ path, message: '应为数组' });
        return;
      }
      if (schema.minItems !== undefined && value.length < schema.minItems) {
        out.push({ path, message: `至少 ${schema.minItems} 项，实际 ${value.length}` });
      }
      if (schema.maxItems !== undefined && value.length > schema.maxItems) {
        out.push({ path, message: `最多 ${schema.maxItems} 项，实际 ${value.length}` });
      }
      value.forEach((item, i) => walk(item, schema.items, `${path}[${i}]`, out));
      return;
    }
    case 'string': {
      if (typeof value !== 'string') {
        out.push({ path, message: '应为字符串' });
        return;
      }
      if (schema.enum && !schema.enum.includes(value)) {
        out.push({ path, message: `应为 ${schema.enum.join(' / ')} 之一，实际 "${value}"` });
      }
      if (schema.minLength !== undefined && value.length < schema.minLength) {
        out.push({ path, message: `至少 ${schema.minLength} 字，实际 ${value.length}` });
      }
      if (schema.maxLength !== undefined && value.length > schema.maxLength) {
        out.push({ path, message: `最多 ${schema.maxLength} 字，实际 ${value.length}` });
      }
      return;
    }
    case 'number': {
      if (typeof value !== 'number' || Number.isNaN(value)) {
        out.push({ path, message: '应为数字' });
        return;
      }
      if (schema.min !== undefined && value < schema.min) {
        out.push({ path, message: `不小于 ${schema.min}` });
      }
      if (schema.max !== undefined && value > schema.max) {
        out.push({ path, message: `不大于 ${schema.max}` });
      }
      return;
    }
    case 'boolean': {
      if (typeof value !== 'boolean') out.push({ path, message: '应为布尔值' });
      return;
    }
  }
}

/**
 * 从模型输出里抽 JSON。处理三种常见情况：
 * 1. 干净的 JSON
 * 2. ```json ... ``` 包裹
 * 3. 前后夹了废话（"好的，以下是分析结果："）
 */
export function extractJson(text: string): unknown | null {
  if (!text) return null;
  const trimmed = text.trim();

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidates: string[] = [];
  if (fenced?.[1]) candidates.push(fenced[1].trim());
  candidates.push(trimmed);

  for (const candidate of candidates) {
    const direct = tryParse(candidate);
    if (direct !== undefined) return direct;
    const sliced = sliceBalanced(candidate);
    if (sliced) {
      const parsed = tryParse(sliced);
      if (parsed !== undefined) return parsed;
    }
    // 被 max_tokens 截断的 JSON：括号没闭合，但前面的内容往往是完整的。
    // 尽力把它补成合法 JSON，能救回多少算多少。
    const closed = closeTruncated(candidate);
    if (closed) {
      const parsed = tryParse(closed);
      if (parsed !== undefined) return parsed;
    }
    // 最后一道：修掉常见小毛病再试（中文引号、尾逗号、字面换行、注释）
    const lenient = lenientParse(candidate);
    if (lenient !== null) return lenient;
  }
  return null;
}

/** 把模型常见的"不是标准 JSON 但能猜"的写法修一遍 */
export function lenientParse(text: string): unknown | null {
  const start = Math.min(...[text.indexOf('{'), text.indexOf('[')].filter((i) => i >= 0));
  if (!Number.isFinite(start) || start < 0) return null;
  const end = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'));
  let body = end > start ? text.slice(start, end + 1) : text.slice(start);

  // 中文引号当 JSON 分隔符（模型常这么干）
  body = body.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
  // 行注释 / 块注释
  body = body.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  // 字符串里的裸换行/制表符 → 转义
  body = escapeControlsInStrings(body);
  // 尾逗号
  body = body.replace(/,(\s*[}\]])/g, '$1');

  const direct = tryParse(body);
  if (direct !== undefined) return direct;
  const closed = closeTruncated(body);
  if (closed) {
    const parsed = tryParse(closed.replace(/,(\s*[}\]])/g, '$1'));
    if (parsed !== undefined) return parsed;
  }
  return null;
}

/** 字符串内部出现裸换行/回车/制表符时转义掉，否则 JSON.parse 必挂 */
function escapeControlsInStrings(text: string): string {
  let out = '';
  let inString = false;
  let escaped = false;
  for (const ch of text) {
    if (inString) {
      if (escaped) {
        escaped = false;
        out += ch;
        continue;
      }
      if (ch === '\\') {
        escaped = true;
        out += ch;
        continue;
      }
      if (ch === '"') {
        inString = false;
        out += ch;
        continue;
      }
      if (ch === '\n') {
        out += '\\n';
        continue;
      }
      if (ch === '\r') {
        out += '\\r';
        continue;
      }
      if (ch === '\t') {
        out += '\\t';
        continue;
      }
      out += ch;
      continue;
    }
    if (ch === '"') inString = true;
    out += ch;
  }
  return out;
}

/**
 * 给被截断的 JSON 补括号。
 *
 * 只做两种最保守的尝试：
 *  1) 直接在末尾补上缺失的 } ]；
 *  2) 若末尾停在逗号/半个值，退回到最后一个完整元素再补。
 * 补出来的东西仍然要过 JSON.parse，不合法就当没救回来。
 */
function closeTruncated(s: string): string | null {
  const start = Math.min(
    ...[s.indexOf('{'), s.indexOf('[')].filter((i) => i >= 0),
  );
  if (!Number.isFinite(start) || start < 0) return null;
  const body = s.slice(start);
  const attempt = (text: string): string | null => {
    const stack: string[] = [];
    let inString = false;
    let escaped = false;
    for (const ch of text) {
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === '{') stack.push('}');
      else if (ch === '[') stack.push(']');
      else if (ch === '}' || ch === ']') stack.pop();
    }
    if (inString) return null;
    if (stack.length === 0) return text;
    const closers = [...stack].reverse().join('');
    // 末尾若是逗号，去掉再补
    const trimmed = text.replace(/,\s*$/, '');
    return trimmed + closers;
  };
  const first = attempt(body);
  if (first) {
    try {
      JSON.parse(first);
      return first;
    } catch {
      /* 继续尝试第二种 */
    }
  }
  // 退回到最后一个"完整元素"的边界再补括号：
  // 优先切在最外层（保留完整对象），逐层往里退。
  const commas: { index: number; depth: number }[] = [];
  {
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = 0; i < body.length; i += 1) {
      const ch = body[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === '{' || ch === '[') depth += 1;
      else if (ch === '}' || ch === ']') depth -= 1;
      else if (ch === ',') commas.push({ index: i, depth });
    }
  }
  const depths = [...new Set(commas.map((c) => c.depth))].sort((a, b) => a - b);
  for (const depth of depths) {
    const atDepth = commas.filter((c) => c.depth === depth).reverse();
    for (const comma of atDepth) {
      const closed = attempt(body.slice(0, comma.index));
      if (!closed) continue;
      try {
        JSON.parse(closed);
        return closed;
      } catch {
        /* 同一个深度再往前退 */
      }
    }
  }
  return null;
}

function tryParse(s: string): unknown | undefined {
  try {
    return JSON.parse(s);
  } catch {
    return undefined;
  }
}

/** 找到第一个 { 或 [ 开始、括号平衡的那一段 */
function sliceBalanced(s: string): string | null {
  const startObj = s.indexOf('{');
  const startArr = s.indexOf('[');
  let start = -1;
  if (startObj < 0) start = startArr;
  else if (startArr < 0) start = startObj;
  else start = Math.min(startObj, startArr);
  if (start < 0) return null;

  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < s.length; i += 1) {
    const ch = s[i];
    if (inString) {
      if (escape) escape = false;
      else if (ch === '\\') escape = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{' || ch === '[') depth += 1;
    else if (ch === '}' || ch === ']') {
      depth -= 1;
      if (depth === 0) return s.slice(start, i + 1);
    }
  }
  return null;
}

/** 把校验错误压成一句能塞回 prompt 的话 */
export function describeIssues(issues: ValidationIssue[], limit = 6): string {
  if (issues.length === 0) return '';
  const head = issues.slice(0, limit).map((i) => `${i.path} ${i.message}`);
  const more = issues.length > limit ? `（另有 ${issues.length - limit} 处）` : '';
  return head.join('；') + more;
}
