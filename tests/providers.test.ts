import { describe, expect, it } from 'vitest';
import { searchProviders, levenshtein, normalizeQuery } from '../src/providers/search.js';
import { PROVIDER_CATALOG, CUSTOM_PROVIDER, ALL_PROVIDERS, providerCount } from '../src/providers/catalog.js';

const first = (q: string): string => searchProviders(q)[0]?.id ?? '';

describe('供应商目录', () => {
  it('共 49 家预置 + 1 个自定义', () => {
    const c = providerCount();
    expect(c.total).toBe(49);
    expect(ALL_PROVIDERS.length).toBe(50);
    expect(c.cn).toBe(30);
    expect(c.intl).toBe(17);
    expect(c.local).toBe(2);
  });

  it('每个预置都有合法 baseUrl 与非空别名', () => {
    for (const p of PROVIDER_CATALOG) {
      expect(() => new URL(p.baseUrl)).not.toThrow();
      expect(p.aliases.length).toBeGreaterThan(0);
      expect(p.id).toBeTruthy();
      expect(p.contextWindow).toBeGreaterThan(4096);
    }
  });

  it('小米 MiMo 的四个入口都在', () => {
    const ids = PROVIDER_CATALOG.map((p) => p.id);
    expect(ids).toContain('xiaomi-token-plan-cn');
    expect(ids).toContain('xiaomi-token-plan-sgp');
    expect(ids).toContain('xiaomi-token-plan-ams');
    expect(ids).toContain('xiaomi');
    expect(PROVIDER_CATALOG.find((p) => p.id === 'xiaomi-token-plan-cn')?.baseUrl).toBe(
      'https://token-plan-cn.xiaomimimo.com/v1',
    );
  });

  it('套餐型与按量型都标注了', () => {
    const plans = PROVIDER_CATALOG.filter((p) => p.billing === 'plan').map((p) => p.id);
    expect(plans).toContain('xiaomi-token-plan-cn');
    expect(plans).toContain('qwen-token-plan-cn');
    expect(plans).toContain('kimi-coding');
    expect(plans).toContain('zai-coding-cn');
  });

  it('实测失效的 5 家没有被塞进来', () => {
    const ids = PROVIDER_CATALOG.map((p) => p.id);
    for (const dead of ['lingyiwanwu', 'fireworks', 'hyperbolic', 'sambanova', 'nvidia']) {
      expect(ids).not.toContain(dead);
    }
  });
});

describe('模糊搜索', () => {
  it('缩写 / 拼音首字母', () => {
    expect(first('ds')).toBe('deepseek');
    expect(first('zp')).toBe('zhipu');
    expect(first('sf')).toBe('siliconflow');
    expect(first('qw')).toBe('dashscope');
  });

  it('中文名', () => {
    expect(first('智谱')).toBe('zhipu');
    expect(first('小米')).toBe('xiaomi-token-plan-cn');
    expect(first('百度')).toBe('qianfan');
    expect(first('月之暗面')).toBe('moonshot');
  });

  it('拼音全拼', () => {
    // 输入 xiaomi 时，id 精确匹配的官方 API 排第一，四个 MiMo 入口都在前四位
    const xiaomi = searchProviders('xiaomi').slice(0, 4).map((p) => p.id).sort();
    expect(xiaomi).toEqual([
      'xiaomi',
      'xiaomi-token-plan-ams',
      'xiaomi-token-plan-cn',
      'xiaomi-token-plan-sgp',
    ]);
    expect(first('mimo')).toBe('xiaomi-token-plan-cn');
    expect(first('tongyi')).toBe('dashscope');
    expect(first('yuezhianmian')).toBe('moonshot');
  });

  it('套餐关键词', () => {
    const ids = searchProviders('qwen plan').map((p) => p.id);
    expect(ids[0]).toMatch(/qwen-token-plan/);
    expect(searchProviders('kimi coding')[0]?.id).toBe('kimi-coding');
  });

  it('拼写容错', () => {
    expect(first('gorq')).toBe('groq');
    expect(first('deepsek')).toBe('deepseek');
  });

  it('本地模型', () => {
    expect(searchProviders('ollama')[0]?.id).toBe('ollama');
    expect(searchProviders('lm').some((p) => p.id === 'lmstudio')).toBe(true);
  });

  it('空查询返回全部且分组有序', () => {
    const all = searchProviders('');
    expect(all.length).toBe(ALL_PROVIDERS.length);
    expect(all[0]?.group).toBe('cn');
    expect(all[all.length - 1]?.id).toBe(CUSTOM_PROVIDER.id);
  });

  it('最近使用会加权', () => {
    const withRecent = searchProviders('o', { recent: ['openai'] });
    expect(withRecent[0]?.id).toBe('openai');
  });

  it('查不到时返回空数组而不是乱给', () => {
    expect(searchProviders('zzzzzz-not-exist')).toEqual([]);
  });

  it('levenshtein 基本正确', () => {
    expect(levenshtein('groq', 'gorq')).toBe(2);
    expect(levenshtein('abc', 'abc')).toBe(0);
    expect(normalizeQuery('  Kimi ')).toBe('kimi');
  });
});
