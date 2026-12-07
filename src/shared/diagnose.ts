/**
 * 诊断包：用户遇到问题时报给你，你能看懂，但又不能把用户自己的东西带出去。
 *
 * 这个文件里全是**纯函数**，没有 chrome.*、没有 DOM —— 因为"脱敏对不对"
 * 必须能用单测钉住，而不是靠上线前肉眼扫一遍。
 *
 * 三条硬规矩：
 *  1. 绝不包含 API Key（连"前四位 + 后四位"都不给，按整段抹掉）
 *  2. 绝不包含帖子标题/楼层正文（日志里的 title 直接丢掉，detail 先脱敏再截断）
 *  3. 不装浏览器指纹：UA 只折成「Chrome 142」这种粗粒度
 */

export const DIAG_SCHEMA = 1;
export const DIAG_KIND = 'douban-ai-analyzer-diagnostics';

/** 各家的 Key 长什么样：命中就整段抹掉，不做部分保留 */
const SECRET_PATTERNS: RegExp[] = [
  // OpenAI 风格 sk-xxx / sk-proj-xxx
  /\bsk-[A-Za-z0-9_-]{6,}/g,
  // GitHub 细粒度 PAT（这个项目自己推送用过）
  /\bgithub_pat_[A-Za-z0-9_]{10,}/g,
  /\bgh[pousr]_[A-Za-z0-9]{20,}/g,
  // Authorization: Bearer xxx
  /\bBearer\s+[A-Za-z0-9._~+/-]{8,}=*/gi,
  // key=xxx / api_key: "xxx" / apiKey=xxx
  /\b(api[_-]?key|apikey|access[_-]?token|secret|password)\b\s*[:=]\s*["']?[^\s"',;)}]{4,}/gi,
  // URL 查询串里的 key / token
  /([?&](?:key|api_key|apikey|token|access_token|secret)=)[^&\s]+/gi,
  // 一长串"看起来就是密钥"的字符（>=32 位字母数字）
  /\b[A-Za-z0-9]{32,}\b/g,
];

/** 抹掉疑似密钥。宁可多抹，也不能漏一个。 */
export function redactSecrets(text: string): string {
  if (!text) return '';
  let out = text;
  for (const re of SECRET_PATTERNS) {
    out = out.replace(re, (match, g1?: string) => {
      // URL 查询串那种保留键名，值抹掉，方便你看出"是哪个参数"
      if (typeof g1 === 'string' && match.startsWith(g1)) return `${g1}<已抹去>`;
      if (/^bearer/i.test(match)) return 'Bearer <已抹去>';
      return '<已抹去>';
    });
  }
  return out;
}

/** 只保留主机名：路径里可能有小组名之类的信息 */
export function hostOnly(url: string): string {
  try {
    const u = new URL(url);
    return u.host;
  } catch {
    // 不是合法 URL（比如用户填了半截地址）：只保留协议头，别把整串倒出去
    return url.replace(/\/.*$/, '') || '（空）';
  }
}

/** UA 折成粗粒度：只要"哪一家的第几版"，不留系统细节 */
export function browserFamily(ua: string): string {
  const text = ua || '';
  const chrome = /Chrome\/(\d+)/.exec(text);
  const edge = /Edg\/(\d+)/.exec(text);
  const firefox = /Firefox\/(\d+)/.exec(text);
  const safari = /Version\/(\d+)[\d.]* Safari/.exec(text);
  if (edge) return `Edge ${edge[1]}`;
  if (chrome) return `Chrome ${chrome[1]}`;
  if (firefox) return `Firefox ${firefox[1]}`;
  if (safari) return `Safari ${safari[1]}`;
  return text ? '其它浏览器' : '未知';
}

export interface DiagLogInput {
  time: number;
  level: string;
  step: string;
  detail?: string;
  /** 有意不收 title：里面是帖子名 */
  title?: string;
}

export interface DiagnosticInput {
  version: string;
  /** navigator.userAgent 原串（函数内部再折） */
  userAgent?: string;
  provider: {
    id: string;
    name?: string;
    baseUrl?: string;
    model?: string;
    hasKey: boolean;
    permission: boolean;
    targets: number;
  };
  settings: Record<string, unknown>;
  logs?: DiagLogInput[];
  history?: { count: number; floors: number; groups: number };
  /** 额外补充的自定义上下文（同样会被脱敏） */
  extra?: Record<string, unknown>;
}

export interface DiagnosticBundle {
  kind: string;
  schema: number;
  generatedAt: string;
  app: { version: string };
  browser: { family: string };
  provider: {
    id: string;
    name: string;
    host: string;
    model: string;
    hasKey: boolean;
    permission: boolean;
    targets: number;
  };
  settings: Record<string, unknown>;
  history: { count: number; floors: number; groups: number };
  /** 只留最近若干条；细节先脱敏再截断 */
  logs: { time: string; level: string; step: string; detail: string }[];
  extra?: Record<string, unknown>;
}

const MAX_LOG_LINES = 60;
const MAX_DETAIL_CHARS = 400;

/** 只保留 warn / error，由近到远截断 —— 诊断看的是"哪里炸了"，不是全量流水 */
function pickLogs(logs: DiagLogInput[]): DiagnosticBundle['logs'] {
  return [...logs]
    .filter((l) => l.level === 'warn' || l.level === 'error')
    .sort((a, b) => b.time - a.time)
    .slice(0, MAX_LOG_LINES)
    .map((l) => ({
      time: new Date(l.time).toISOString(),
      level: l.level,
      step: l.step,
      detail: redactSecrets(l.detail ?? '').slice(0, MAX_DETAIL_CHARS),
    }));
}

/** 设置项里本来就没有密钥，但值时可能被用户塞进奇怪的东西，统一再过一遍 */
function cleanSettings(settings: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(settings)) {
    if (/key|token|secret|password/i.test(k)) continue; // 字段名带这些的直接不要
    if (typeof v === 'string') out[k] = redactSecrets(v).slice(0, 200);
    else if (typeof v === 'number' || typeof v === 'boolean' || v === null) out[k] = v;
    else out[k] = '<略>';
  }
  return out;
}

export function buildDiagnosticBundle(input: DiagnosticInput, now = Date.now()): DiagnosticBundle {
  const bundle: DiagnosticBundle = {
    kind: DIAG_KIND,
    schema: DIAG_SCHEMA,
    generatedAt: new Date(now).toISOString(),
    app: { version: input.version },
    browser: { family: browserFamily(input.userAgent ?? '') },
    provider: {
      id: input.provider.id,
      name: input.provider.name ?? '',
      host: hostOnly(input.provider.baseUrl ?? ''),
      model: input.provider.model ?? '',
      hasKey: input.provider.hasKey,
      permission: input.provider.permission,
      targets: input.provider.targets,
    },
    settings: cleanSettings(input.settings),
    history: input.history ?? { count: 0, floors: 0, groups: 0 },
    logs: pickLogs(input.logs ?? []),
  };
  if (input.extra) {
    const extra: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input.extra)) {
      extra[k] = typeof v === 'string' ? redactSecrets(v).slice(0, 500) : v;
    }
    bundle.extra = extra;
  }
  return bundle;
}

/** 文件名：带日期但不带任何用户信息 */
export function diagnosticFileName(now = Date.now()): string {
  const d = new Date(now);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `douban-ai-diagnostic-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
}

/** 导出前自查：给 UI 用一句话说清"包里有什么、没有什么" */
export function describeBundle(b: DiagnosticBundle): string {
  return [
    `扩展版本 ${b.app.version}`,
    b.browser.family,
    `供应商 ${b.provider.id}${b.provider.model ? ` / ${b.provider.model}` : ''}`,
    `最近 ${b.logs.length} 条告警`,
    `历史 ${b.history.count} 条`,
  ].join(' · ');
}
