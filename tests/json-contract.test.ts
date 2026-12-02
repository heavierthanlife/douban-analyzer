import { describe, expect, it } from 'vitest';
import { extractJson, lenientParse, validate, describeIssues, type SchemaNode } from '../src/shared/json-contract.js';

const schema: SchemaNode = {
  type: 'object',
  required: ['headline'],
  properties: {
    headline: { type: 'string', minLength: 2 },
    topics: { type: 'array', items: { type: 'string' } },
  },
};

describe('extractJson', () => {
  it('干净的 JSON', () => {
    expect(extractJson('{"a":1}')).toEqual({ a: 1 });
  });

  it('markdown 代码块包裹', () => {
    expect(extractJson('好的：\n```json\n{"a":1}\n```\n以上')).toEqual({ a: 1 });
  });

  it('前后有废话时能截出平衡括号', () => {
    expect(extractJson('分析结果如下 {"a":{"b":[1,2]}} 希望有帮助')).toEqual({
      a: { b: [1, 2] },
    });
  });

  it('字符串里的花括号不会误导', () => {
    expect(extractJson('{"a":"包含 } 和 { 的文本"}')).toEqual({ a: '包含 } 和 { 的文本' });
  });

  it('数组根节点', () => {
    expect(extractJson('[1,2,3]')).toEqual([1, 2, 3]);
  });

  it('完全不是 JSON 时返回 null', () => {
    expect(extractJson('抱歉，我无法完成')).toBeNull();
    expect(extractJson('')).toBeNull();
  });
});

describe('validate', () => {
  it('通过', () => {
    expect(validate({ headline: '结论' }, schema)).toEqual([]);
  });

  it('缺必填字段', () => {
    const issues = validate({}, schema);
    expect(issues[0]?.path).toBe('$.headline');
    expect(issues[0]?.message).toContain('缺少');
  });

  it('类型错误与长度错误能定位到路径', () => {
    const issues = validate({ headline: 'x', topics: ['ok', 42] }, schema);
    expect(issues.map((i) => i.path)).toContain('$.topics[1]');
    expect(describeIssues(issues)).toContain('$.headline');
  });

  it('枚举校验', () => {
    const enumSchema: SchemaNode = { type: 'string', enum: ['a', 'b'] };
    expect(validate('a', enumSchema)).toEqual([]);
    expect(validate('c', enumSchema)[0]?.message).toContain('应为');
  });
});

describe('被截断的 JSON 尽力救回（max_tokens 用尽时）', () => {
  it('缺右括号但内容完整 → 自动补齐后能解析', () => {
    const truncated = '{"mode":"chat","headline":"在聊节目","topics":[{"entity":"周可可","description":"讨论集中在节目表现"}';
    const parsed = extractJson(truncated) as Record<string, unknown>;
    expect(parsed).toBeTruthy();
    expect(parsed['headline']).toBe('在聊节目');
    expect(Array.isArray(parsed['topics'])).toBe(true);
  });

  it('截断在半个字符串中间 → 退回到最后一个完整元素', () => {
    const truncated =
      '{"topics":[{"entity":"甲","description":"完整的一条"},{"entity":"乙","description":"被截断的一';
    const parsed = extractJson(truncated) as { topics: unknown[] };
    expect(parsed).toBeTruthy();
    expect(parsed.topics).toHaveLength(1);
  });

  it('末尾停在逗号 → 去掉逗号再补括号', () => {
    const parsed = extractJson('{"topics":[{"entity":"甲"},') as { topics: unknown[] };
    expect(parsed).toBeTruthy();
    expect(parsed.topics).toHaveLength(1);
  });

  it('完全不是 JSON 时仍返回 null（不许瞎编）', () => {
    expect(extractJson('抱歉，我无法完成这个请求。')).toBeNull();
  });
});


describe('不标准但能猜的 JSON（模型常见写法）', () => {
  it('中文引号当分隔符 + 尾逗号', () => {
    const raw = '{“mode”:“chat”,“headline”:“在聊节目”,“topics”:[] ,}';
    const parsed = lenientParse(raw) as Record<string, unknown>;
    expect(parsed['headline']).toBe('在聊节目');
  });

  it('字符串里出现裸换行', () => {
    const raw = '{"headline":"第一行\n第二行","topics":[]}';
    const parsed = lenientParse(raw) as Record<string, unknown>;
    expect(parsed['headline']).toBe('第一行\n第二行');
  });

  it('带 // 注释', () => {
    const raw = '{\n// 这是说明\n"headline":"在聊","topics":[]\n}';
    const parsed = lenientParse(raw) as Record<string, unknown>;
    expect(parsed['headline']).toBe('在聊');
  });

  it('前面有一段解释文字 + 后面还有废话', () => {
    const raw = '好的，分析如下：\n{"headline":"在聊节目","topics":[]}\n希望有帮助。';
    const parsed = extractJson(raw) as Record<string, unknown>;
    expect(parsed['headline']).toBe('在聊节目');
  });
});
