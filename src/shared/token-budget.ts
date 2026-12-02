import type { BudgetPreset } from './types.js';

/**
 * 粗略 token 估算。
 *
 * 为什么不用真 tokenizer：49 家供应商、每家分词器都可能不同，装 49 套词表不现实；
 * 而且我们只需要"不超预算"，不需要精确计费。所以按字符类型给经验系数，再乘安全系数。
 */

const CJK_RANGES: [number, number][] = [
  [0x3400, 0x4dbf],
  [0x4e00, 0x9fff],
  [0xf900, 0xfaff],
  [0x3040, 0x30ff],
  [0xac00, 0xd7af],
  [0x3000, 0x303f],
];

const SAFETY = 1.08;

function isCjkCodePoint(cp: number): boolean {
  return CJK_RANGES.some(([lo, hi]) => cp >= lo && cp <= hi);
}

export function estimateTokens(text: string): number {
  if (!text) return 0;
  let cost = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if (isCjkCodePoint(cp)) {
      cost += 1;
    } else if (cp === 32 || cp === 9) {
      cost += 0.25;
    } else if (cp === 10) {
      cost += 0.3;
    } else if (cp < 128) {
      cost += 0.28;
    } else {
      cost += 0.6;
    }
  }
  return Math.ceil(cost * SAFETY);
}

/** system + user + 消息包装开销 */
export function estimateRequestTokens(system: string, user: string): number {
  return estimateTokens(system) + estimateTokens(user) + 24;
}

export interface BudgetPlan {
  /** 上下文窗口（估算） */
  contextWindow: number;
  /** 可用于输入的 token 上限 */
  promptBudget: number;
  /** 单段可用 token */
  segmentBudget: number;
  /** 预留输出 token */
  maxOutputTokens: number;
}

const PRESET_FACTOR: Record<BudgetPreset, number> = {
  eco: 0.5,
  balanced: 0.6,
  deep: 0.72,
};

const PRESET_SEGMENT_CAP: Record<BudgetPreset, number> = {
  eco: 8_000,
  balanced: 12_000,
  deep: 16_000,
};

export interface BudgetOverrides {
  /** 单次输出上限；0 / undefined = 自动 */
  outputTokenCap?: number;
  /** 分段大小倍率 */
  segmentSize?: 'small' | 'auto' | 'large';
}

const SEGMENT_FACTOR: Record<'small' | 'auto' | 'large', number> = {
  small: 0.6,
  auto: 1,
  large: 1.5,
};

export function planBudget(
  contextWindow: number,
  preset: BudgetPreset,
  maxTopics: number,
  overrides: BudgetOverrides = {},
): BudgetPlan {
  const win = Math.max(4_096, Math.min(contextWindow, 4_000_000));
  const factor = PRESET_FACTOR[preset];
  const promptBudget = Math.floor(win * factor);

  const autoOutput = Math.min(8_192, Math.max(1_024, Math.floor(win * 0.08) + maxTopics * 90));
  const cap = overrides.outputTokenCap && overrides.outputTokenCap > 0
    ? Math.min(32_768, overrides.outputTokenCap)
    : 0;
  const maxOutputTokens = cap > 0 ? cap : autoOutput;

  const segFactor = SEGMENT_FACTOR[overrides.segmentSize ?? 'auto'];
  const segmentBudget = Math.max(
    800,
    Math.min(
      Math.floor(PRESET_SEGMENT_CAP[preset] * segFactor),
      Math.max(1_500, Math.floor(promptBudget * 0.55) * segFactor),
    ),
  );
  return { contextWindow: win, promptBudget, segmentBudget, maxOutputTokens };
}

/**
 * 把文本裁到给定 token 预算内。按字符边界切，不会切坏代理对。
 */
export function fitText(text: string, tokenBudget: number): string {
  if (tokenBudget <= 0) return '';
  if (estimateTokens(text) <= tokenBudget) return text;
  const chars = [...text];
  let lo = 0;
  let hi = chars.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (estimateTokens(chars.slice(0, mid).join('')) <= tokenBudget) lo = mid;
    else hi = mid - 1;
  }
  return chars.slice(0, lo).join('') + '…';
}
