import type { BudgetPlan } from './token-budget.js';
import { estimateTokens } from './token-budget.js';

/**
 * 花多少钱的换算。
 *
 * 这里刻意做得很"薄"：只把 token 数乘一个单价，不做任何猜测。
 * 因为单价是**外面的事** —— 49 家供应商随时调价，还有包月、缓存命中价、
 * 首 token 优惠。所以：
 *
 *  1. 内置表只是"量级参考"，UI 上明说是参考，且允许用户改成自己的实际单价；
 *  2. 拿不到单价（没内置、用户也没填）就**不显示金额**，只显示 token ——
 *     宁可少给一个数字，也不要给一个让人心慌的假数字。
 */

/** 人民币 / 百万 token */
export interface Price {
  input: number;
  output: number;
}

export const FREE_PRICE: Price = { input: 0, output: 0 };

/**
 * 内置参考单价（元 / 百万 token，即「每 1M tokens 多少钱」）。
 *
 * 取的是各家**主力非推理模型**的公开牌价量级，只求数量级正确：
 * 一次长帖分析通常是几万输入、几千输出，落在"几分钱"这个区间。
 * 涨价降价在这里不会有安全后果 —— 上限是拿这个数字算的，用户觉得不准可以改。
 */
export const REFERENCE_PRICES: Record<string, Price> = {
  deepseek: { input: 2, output: 8 },
  zhipu: { input: 4, output: 16 },
  dashscope: { input: 0.8, output: 2 },
  moonshot: { input: 4, output: 16 },
  volcengine: { input: 0.8, output: 2 },
  qianfan: { input: 0.8, output: 2 },
  hunyuan: { input: 0.8, output: 2 },
  minimax: { input: 1, output: 8 },
  'minimax-cn': { input: 1, output: 8 },
  siliconflow: { input: 1, output: 4 },
  openai: { input: 18, output: 72 },
  xai: { input: 15, output: 60 },
  'gemini-openai': { input: 7, output: 30 },
};

/** 本地跑的模型不花钱 */
const LOCAL_PROVIDERS = new Set(['ollama', 'lmstudio']);

const LOCAL_URL = /(?:^|\/\/)(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::|\/|$)/;

export function isLocalProvider(providerId: string, baseUrl?: string): boolean {
  if (LOCAL_PROVIDERS.has(providerId)) return true;
  // 自定义供应商的 id 就是 `custom:<地址>`，地址可能只写在 id 里（baseUrl 参数没传）
  const candidates = [baseUrl ?? ''];
  if (providerId.startsWith('custom:')) candidates.push(providerId.slice('custom:'.length));
  return candidates.some((u) => LOCAL_URL.test(u.toLowerCase()));
}

export interface PriceOverride {
  input?: number | null;
  output?: number | null;
}

/**
 * 决定这次分析按什么单价算钱。
 *
 * 顺序：本地 → 免费；用户填了完整单价 → 用用户的；进程内置表 → 参考价；
 * 都没有 → null（不显示金额）。
 */
export function resolvePrice(
  providerId: string,
  override?: PriceOverride | null,
  baseUrl?: string,
): Price | null {
  if (isLocalProvider(providerId, baseUrl)) return FREE_PRICE;

  const inp = override?.input;
  const out = override?.output;
  // 只填一半不猜：宁可退回参考价，也不要拿"输入价当输出价"算出一个离谱数字
  if (typeof inp === 'number' && typeof out === 'number' && inp >= 0 && out >= 0) {
    return { input: inp, output: out };
  }
  return REFERENCE_PRICES[providerId] ?? null;
}

/** 一次调用（已知真实 usage）花多少钱 */
export function costOf(promptTokens: number, completionTokens: number, price: Price): number {
  const p = Math.max(0, promptTokens);
  const c = Math.max(0, completionTokens);
  return (p / 1_000_000) * price.input + (c / 1_000_000) * price.output;
}

/** 金额展示：小于一分钱也要说清楚，别显示成 ¥0.00 让人以为免费 */
export function formatCny(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '—';
  if (value === 0) return '¥0';
  if (value < 0.01) return '不到 ¥0.01';
  if (value < 1) return `¥${value.toFixed(3)}`;
  if (value < 100) return `¥${value.toFixed(2)}`;
  return `¥${Math.round(value)}`;
}

/** token 数的可读写法：82800 → 83k */
export function formatTokens(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '—';
  if (n < 1000) return String(Math.round(n));
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0)}k`;
  return `${(n / 1_000_000).toFixed(1)}M`;
}

/**
 * 分析开跑前的预估。
 *
 * 只能给范围：分段数、每段楼层长度都是确定的，但"模型会输出多长"不确定。
 * 所以输出按 maxOutputTokens 的 55%（实测多数段的实际输出就在这个量级附近）
 * 以及合并阶段的满额来估，属于偏保守（宁可报高一点，别让人被账单吓到）。
 */
export interface PlanEstimate {
  segments: number;
  /** 预计输入 token（map + reduce 合计） */
  promptTokens: number;
  /** 预计输出 token */
  completionTokens: number;
  /** 预计金额；拿不到单价时为 null */
  cny: number | null;
}

export function estimatePlan(
  segmentTextTokens: number[],
  segmentCount: number,
  budget: Pick<BudgetPlan, 'maxOutputTokens'>,
  price: Price | null,
  /** 每段固定开销（system prompt + 包装） */
  perSegmentOverhead = 900,
): PlanEstimate {
  const mapInput = segmentTextTokens.reduce((n, t) => n + t, 0) + segmentCount * perSegmentOverhead;
  const mapOutput = Math.round(budget.maxOutputTokens * 0.55 * segmentCount);
  // 合并阶段：吃下所有段的摘要，再吐一份完整的
  const reduceInput = mapOutput + perSegmentOverhead * 2;
  const reduceOutput = budget.maxOutputTokens;
  const promptTokens = mapInput + reduceInput;
  const completionTokens = mapOutput + reduceOutput;
  return {
    segments: segmentCount,
    promptTokens,
    completionTokens,
    cny: price ? costOf(promptTokens, completionTokens, price) : null,
  };
}

/** 把一段文本数组估算成 token（给 estimatePlan 用） */
export function textTokens(texts: string[]): number {
  return texts.reduce((n, t) => n + estimateTokens(t), 0);
}

/** 预估的一行说明（面板进度和设置页提示共用，避免两处文案漂移） */
export function describeEstimate(est: PlanEstimate, limitCny?: number): string {
  const base = `${est.segments} 段 · 预计输入 ~${formatTokens(est.promptTokens)} / 输出 ~${formatTokens(est.completionTokens)} token`;
  const money = est.cny === null ? '' : ` ≈ ${formatCny(est.cny)}`;
  const cap =
    est.cny !== null && typeof limitCny === 'number' && limitCny > 0
      ? `（单次上限 ${formatCny(limitCny)}）`
      : '';
  return base + money + cap;
}

/** 上限被触发时给用户看的话：说清楚停在哪、为什么、怎么改 */
export function spendLimitMessage(spent: number, next: number, limitCny: number, calls: number): string {
  return (
    `已到单次预算上限 ${formatCny(limitCny)}：已花 ${formatCny(spent)}，` +
    `下一次调用还要约 ${formatCny(next)}，所以停在 ${calls} 次调用。` +
    `结果已按已完成的部分保存；想跑完整楼请调高「单次预算上限」或换个便宜的模型。`
  );
}
