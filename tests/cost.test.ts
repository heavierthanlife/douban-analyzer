import { describe, expect, it } from 'vitest';
import {
  FREE_PRICE,
  REFERENCE_PRICES,
  costOf,
  describeEstimate,
  estimatePlan,
  formatCny,
  formatTokens,
  isLocalProvider,
  resolvePrice,
  spendLimitMessage,
  textTokens,
} from '../src/shared/cost.js';

/**
 * 花钱的事最容易出错的不是算错，而是**默默给出一个假数字**：
 * 单价拿不到时显示 ¥0.00、预估时按输出满额算、上限触发了却装作跑完了。
 * 这里的用例就是钉住这几种。
 */

describe('单价解析', () => {
  it('本地模型一律免费，不管是 id 还是地址认出来的', () => {
    expect(resolvePrice('ollama')).toEqual(FREE_PRICE);
    expect(resolvePrice('lmstudio')).toEqual(FREE_PRICE);
    expect(resolvePrice('custom:http://localhost:11434/v1')).toEqual(FREE_PRICE);
    expect(resolvePrice('whatever', null, 'http://127.0.0.1:1234/v1')).toEqual(FREE_PRICE);
    expect(isLocalProvider('deepseek', 'https://api.deepseek.com')).toBe(false);
  });

  it('用户填了两个单价就用用户的（照官网改价）', () => {
    expect(resolvePrice('deepseek', { input: 0.5, output: 1.5 })).toEqual({ input: 0.5, output: 1.5 });
  });

  it('只填一半不猜，退回内置参考价', () => {
    expect(resolvePrice('deepseek', { input: 99, output: null })).toEqual(REFERENCE_PRICES['deepseek']);
    expect(resolvePrice('deepseek', { input: null, output: 99 })).toEqual(REFERENCE_PRICES['deepseek']);
  });

  it('既没有内置价也没填 → null（上层据此不显示金额）', () => {
    expect(resolvePrice('some-unknown-provider')).toBeNull();
  });
});

describe('金额换算与展示', () => {
  it('按百万 token 计价', () => {
    // 1M 输入 + 1M 输出，单价 2 / 8 → 10 元
    expect(costOf(1_000_000, 1_000_000, { input: 2, output: 8 })).toBeCloseTo(10, 6);
    expect(costOf(50_000, 5_000, { input: 2, output: 8 })).toBeCloseTo(0.14, 6);
  });

  it('小于一分钱也要说清楚，不能显示成 ¥0.00', () => {
    expect(formatCny(0)).toBe('¥0');
    expect(formatCny(0.0004)).toBe('不到 ¥0.01');
    expect(formatCny(0.0234)).toBe('¥0.023');
    expect(formatCny(1.234)).toBe('¥1.23');
    expect(formatCny(1234)).toBe('¥1234');
    expect(formatCny(Number.NaN)).toBe('—');
  });

  it('token 数写成人能读的', () => {
    expect(formatTokens(980)).toBe('980');
    expect(formatTokens(8_300)).toBe('8.3k');
    expect(formatTokens(82_800)).toBe('83k');
    expect(formatTokens(1_200_000)).toBe('1.2M');
  });
});

describe('开跑前的预估', () => {
  it('按段数、每段正文和输出上限给出保守估算', () => {
    const est = estimatePlan([10_000, 10_000, 10_000], 3, { maxOutputTokens: 2_000 }, { input: 2, output: 8 });
    expect(est.segments).toBe(3);
    // 输入 = 正文 30k + 每段固定开销 900×3 + 合并阶段输入
    expect(est.promptTokens).toBeGreaterThan(30_000);
    // 输出按 55% 估算再叠加合并满额
    expect(est.completionTokens).toBe(Math.round(2_000 * 0.55 * 3) + 2_000);
    expect(est.cny).not.toBeNull();
    expect(est.cny).toBeGreaterThan(0);
  });

  it('没有单价时金额是 null，但 token 仍然给', () => {
    const est = estimatePlan([1_000], 1, { maxOutputTokens: 1_000 }, null);
    expect(est.cny).toBeNull();
    expect(est.promptTokens).toBeGreaterThan(0);
  });

  it('说明文案里带上上限，避免用户以为不设限', () => {
    const est = estimatePlan([1_000], 1, { maxOutputTokens: 1_000 }, { input: 2, output: 8 });
    const line = describeEstimate(est, 0.5);
    expect(line).toContain('1 段');
    expect(line).toContain('单次上限 ¥0.50');
    // 没设上限就不要出现"上限"字样
    expect(describeEstimate(est, 0)).not.toContain('上限');
    // 没单价时不出现人民币符号
    expect(describeEstimate(estimatePlan([1_000], 1, { maxOutputTokens: 1_000 }, null))).not.toContain('¥');
  });

  it('textTokens 用的是同一套估算（两处数字不能漂移）', () => {
    expect(textTokens(['你好', 'hello'])).toBeGreaterThan(0);
    expect(textTokens([])).toBe(0);
  });
});

describe('上限触发时的话要说清楚', () => {
  it('包含已花、下一次要花、停在第几次和怎么改', () => {
    const msg = spendLimitMessage(0.09, 0.02, 0.1, 4);
    expect(msg).toContain('单次预算上限');
    expect(msg).toContain('4 次调用');
    expect(msg).toContain('调高');
  });
});
