import type { Comment } from '../shared/types.js';
import { estimateTokens } from '../shared/token-budget.js';
import { MAX_COMMENT_CHARS_IN_PROMPT, formatCommentLine } from './prompts.js';

export interface Segment {
  index: number;
  comments: Comment[];
  tokens: number;
}

/**
 * 按 token 预算切段。
 *
 * 关键约束：**不丢任何楼层**。哪怕一段里只有一个超长楼层，也单独成段（格式化时按
 * MAX_COMMENT_CHARS_IN_PROMPT 截断正文），绝不因为超预算 skip。
 */
export function segmentComments(
  comments: Comment[],
  segmentBudget: number,
  maxCharsPerComment = MAX_COMMENT_CHARS_IN_PROMPT,
): Segment[] {
  const budget = Math.max(500, segmentBudget);
  const segments: Segment[] = [];
  let current: Comment[] = [];
  let currentTokens = 0;

  const costOf = (c: Comment): number =>
    estimateTokens(formatCommentLine(c, maxCharsPerComment)) + 4;

  for (const comment of comments) {
    const cost = costOf(comment);
    if (current.length > 0 && currentTokens + cost > budget) {
      segments.push({ index: segments.length, comments: current, tokens: currentTokens });
      current = [];
      currentTokens = 0;
    }
    current.push(comment);
    currentTokens += cost;
  }
  if (current.length > 0) {
    segments.push({ index: segments.length, comments: current, tokens: currentTokens });
  }

  const covered = segments.reduce((n, s) => n + s.comments.length, 0);
  if (covered !== comments.length) {
    throw new Error(`分段覆盖不完整：${covered} != ${comments.length}`);
  }
  return segments;
}

/**
 * 段数过多时先做二级合并：相邻 k 段的结果再并一次，避免 Reduce 阶段爆预算。
 */
export function planMergeGroups(segmentCount: number, limit = 12): number {
  if (segmentCount <= limit) return 0;
  return Math.ceil(segmentCount / 6);
}
