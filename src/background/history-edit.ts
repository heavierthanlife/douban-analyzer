import type { HistoryEntry } from '../shared/types.js';

/**
 * 结果编辑：只允许改少数几个白名单字段（结论/备注/隐藏话题）。
 *
 * 不做"整份结果随便改"：分析结果是可回溯的证据，放开写只会让历史变成
 * 一份谁也不知道哪句是模型说的、哪句是人改的。编辑会打 editedAt 标记。
 */

export interface HistoryEditPatch {
  headline?: string;
  note?: string;
  /** 要隐藏的话题下标（按当前 result.topics 顺序）；移进 hiddenTopics 而不是删掉 */
  hideTopics?: number[];
  /** 要从 hiddenTopics 恢复的话题（按下标） */
  restoreTopics?: number[];
}

/** 最多保留多少条隐藏话题，防止无限膨胀 */
export const MAX_HIDDEN_TOPICS = 50;

export type HistoryEditResult =
  | { ok: true; entry: HistoryEntry; changed: boolean }
  | { ok: false; error: string };

export function applyHistoryEdit(entry: HistoryEntry, patch: HistoryEditPatch): HistoryEditResult {
  const next: HistoryEntry = {
    ...entry,
    result: { ...entry.result, topics: [...entry.result.topics] },
  };
  let changed = false;

  if (patch.headline !== undefined) {
    const headline = String(patch.headline).trim();
    if (!headline) return { ok: false, error: '结论不能为空' };
    if (headline.length > 200) return { ok: false, error: '结论最多 200 字' };
    if (headline !== entry.result.headline) {
      next.result.headline = headline;
      changed = true;
    }
  }

  if (patch.note !== undefined) {
    const note = String(patch.note).trim();
    if (note.length > 500) return { ok: false, error: '备注最多 500 字' };
    const before = entry.note ?? '';
    if (note !== before) {
      if (note) next.note = note;
      else delete next.note;
      changed = true;
    }
  }

  if (patch.hideTopics !== undefined) {
    const indexes = [
      ...new Set(
        patch.hideTopics.filter(
          (n) => Number.isInteger(n) && n >= 0 && n < entry.result.topics.length,
        ),
      ),
    ].sort((a, b) => a - b);
    if (indexes.length > 0) {
      const hidden = indexes.map((i) => entry.result.topics[i]!);
      next.hiddenTopics = [...(entry.hiddenTopics ?? []), ...hidden].slice(-MAX_HIDDEN_TOPICS);
      for (const i of [...indexes].sort((a, b) => b - a)) next.result.topics.splice(i, 1);
      changed = true;
    }
  }

  if (patch.restoreTopics !== undefined) {
    const pool = [...(entry.hiddenTopics ?? [])];
    const indexes = [
      ...new Set(
        patch.restoreTopics.filter((n) => Number.isInteger(n) && n >= 0 && n < pool.length),
      ),
    ].sort((a, b) => a - b);
    if (indexes.length > 0) {
      const restored = indexes.map((i) => pool[i]!);
      next.result.topics = [...entry.result.topics, ...restored];
      const keep = pool.filter((_, i) => !indexes.includes(i));
      if (keep.length > 0) next.hiddenTopics = keep;
      else delete next.hiddenTopics;
      changed = true;
    }
  }

  if (!changed) return { ok: true, entry, changed: false };
  next.editedAt = Date.now();
  return { ok: true, entry: next, changed: true };
}
