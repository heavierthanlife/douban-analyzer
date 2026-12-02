import { describe, expect, it } from 'vitest';
import { planBudget } from '../src/shared/token-budget.js';

describe('预算可调：单次输出上限 / 分段大小', () => {
  it('outputTokenCap 直接覆盖自动值', () => {
    const auto = planBudget(128_000, 'balanced', 12);
    expect(auto.maxOutputTokens).toBeGreaterThan(1_024);
    expect(planBudget(128_000, 'balanced', 12, { outputTokenCap: 1024 }).maxOutputTokens).toBe(1024);
    expect(planBudget(128_000, 'balanced', 12, { outputTokenCap: 8192 }).maxOutputTokens).toBe(8192);
  });

  it('0 表示自动；超过 32768 会被夹住', () => {
    const auto = planBudget(128_000, 'balanced', 12).maxOutputTokens;
    expect(planBudget(128_000, 'balanced', 12, { outputTokenCap: 0 }).maxOutputTokens).toBe(auto);
    expect(planBudget(128_000, 'balanced', 12, { outputTokenCap: 99_999 }).maxOutputTokens).toBe(32_768);
  });

  it('分段大小：小段切得更碎，大段更整', () => {
    const small = planBudget(128_000, 'balanced', 12, { segmentSize: 'small' }).segmentBudget;
    const auto = planBudget(128_000, 'balanced', 12, { segmentSize: 'auto' }).segmentBudget;
    const large = planBudget(128_000, 'balanced', 12, { segmentSize: 'large' }).segmentBudget;
    expect(small).toBeLessThan(auto);
    expect(large).toBeGreaterThan(auto);
    expect(auto).toBe(12_000);
  });
});
