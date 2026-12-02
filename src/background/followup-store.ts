import type { HistoryFollowup } from '../shared/types.js';

/**
 * 追问记录的落库规则（纯函数）。
 *
 * 追问比总结更值钱：用户问出来的往往是自己真正关心的点，刷新后丢了很可惜。
 * 这里只管"怎么合并进历史"，写库由调用方负责。
 */

export const MAX_FOLLOWUPS = 20;

export interface FollowupInput {
  q: string;
  a: string;
  citations?: { floor: number; excerpt: string }[];
}

/** 追加一条追问：最近的放最前面，超过上限丢最旧的 */
export function appendFollowup(
  existing: HistoryFollowup[] | undefined,
  input: FollowupInput,
  now = Date.now(),
): HistoryFollowup[] {
  const q = String(input.q ?? '').trim();
  const a = String(input.a ?? '').trim();
  if (!q || !a) return existing ?? [];
  const record: HistoryFollowup = {
    q,
    a,
    citations: (input.citations ?? []).filter(
      (c) => Number.isFinite(c.floor) && c.floor > 0,
    ),
    at: now,
  };
  const rest = (existing ?? []).filter((f) => !(f.q === q && f.a === a));
  return [record, ...rest].slice(0, MAX_FOLLOWUPS);
}
