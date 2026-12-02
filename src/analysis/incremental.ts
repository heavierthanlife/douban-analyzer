import type { Comment } from '../shared/types.js';

export interface IncrementalPlan {
  isIncremental: boolean;
  /** 本次需要分析的楼层（全量时等于 all） */
  target: Comment[];
  /** 上次分析时的楼层数 */
  previousTotal: number;
  /** 新增楼层数 */
  added: number;
  note: string;
}

/**
 * 增量切分。
 *
 * 不存"上次所有 id"（707 个 id 存进 history 太重），只存 lastCommentId + total：
 * 在新拉的列表里找到 lastCommentId 的位置，它之后的都是新增。
 *
 * 找不到锚点（楼层被删/顺序变了）就退回"楼层号 > 上次总数"的近似判断，
 * 并在 note 里说清楚——不静默改变语义。
 */
export function planIncremental(
  all: Comment[],
  previousTotal: number,
  lastCommentId: string | null | undefined,
): IncrementalPlan {
  if (!previousTotal || previousTotal <= 0) {
    return {
      isIncremental: false,
      target: all,
      previousTotal: 0,
      added: all.length,
      note: '首次分析，全量处理',
    };
  }

  if (lastCommentId) {
    const idx = all.findIndex((c) => c.id === lastCommentId);
    if (idx >= 0) {
      const added = all.slice(idx + 1);
      return {
        isIncremental: added.length > 0,
        target: added.length > 0 ? added : all,
        previousTotal,
        added: added.length,
        note: added.length > 0 ? `增量：锚点后新增 ${added.length} 层` : '无新增楼层',
      };
    }
  }

  const byTotal = all.filter((c) => c.floor > previousTotal);
  return {
    isIncremental: byTotal.length > 0,
    target: byTotal.length > 0 ? byTotal : all,
    previousTotal,
    added: byTotal.length,
    note:
      byTotal.length > 0
        ? `增量（近似）：锚点缺失，按楼层号推断新增 ${byTotal.length} 层`
        : '锚点缺失且无新楼层，按全量处理',
  };
}
