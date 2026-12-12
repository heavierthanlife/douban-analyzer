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

/**
 * 增量分析的结果合并。
 *
 * 增量只把「新增楼层」送进模型，模型给出的只是**这几层**的结论。
 * 直接拿它覆盖历史 → 原来几百层的分析就没了（用户实测到的正是这个）。
 *
 * 合并原则（按权重加成，不替换）：
 *  1. 旧结论是底稿：headline 保留旧的（除非旧的是空的）；
 *  2. 话题按 entity 归并：描述留更完整的那个，引证/热度/立场累加；
 *     新话题追加在后面（本轮有新增才可能出现的新话题）；
 *  3. hotComments / highlights / caveats 去重后拼接，旧的整体在前；
 *  4. 有界：话题最多 maxTopics，热评/亮点保持旧数量级，避免越合并越长。
 */
export interface MergeableResult {
  headline: string;
  topics: Array<{
    entity: string;
    description: string;
    hotness: string;
    sentiment: 'pos' | 'neg' | 'neutral' | 'mixed';
    citations: string[];
  }>;
  hotComments: Array<{ commentId: string; floor: number; why: string }>;
  highlights: Array<{ label: string; quote: string; commentId: string }>;
  caveats: string[];
}

export interface MergeOptions {
  /** 本轮新增楼层数（写进 caveats，让读者知道增量了多少） */
  added: number;
  /** 合并前总楼层数 */
  previousTotal: number;
  maxTopics?: number;
}

function uniqStrings(values: Iterable<string>, cap = 40): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const v of values) {
    const key = v.trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
    if (out.length >= cap) break;
  }
  return out;
}

/** 热度按 🔥 个数比较，取更高的那个 */
function higherHotness(a: string, b: string): string {
  const score = (s: string): number => (s.match(/🔥/g)?.length ?? 0) * 10 + (/👍/.test(s) ? 1 : 0);
  if (!a) return b;
  if (!b) return a;
  return score(b) > score(a) ? b : a;
}

/**
 * 把本轮增量结果合并到旧结果上。
 *
 * 纯函数，不改入参；同一 entity 视为同一话题。
 */
export function mergeIncrementalResult(
  previous: MergeableResult,
  incoming: MergeableResult,
  opts: MergeOptions,
): MergeableResult {
  const maxTopics = Math.max(1, opts.maxTopics ?? 12);
  const byEntity = new Map<string, MergeableResult['topics'][number]>();

  const keyOf = (entity: string): string => entity.replace(/\s+/g, '').toLowerCase();

  for (const topic of previous.topics ?? []) {
    const key = keyOf(topic.entity);
    if (!key) continue;
    byEntity.set(key, {
      ...topic,
      citations: [...(topic.citations ?? [])],
    });
  }

  for (const topic of incoming.topics ?? []) {
    const key = keyOf(topic.entity);
    if (!key) continue;
    const old = byEntity.get(key);
    if (!old) {
      byEntity.set(key, { ...topic, citations: [...(topic.citations ?? [])] });
      continue;
    }
    byEntity.set(key, {
      entity: old.entity || topic.entity,
      // 描述是「叠加」而不是二选一：旧描述作底，新描述接在后面（相同就不重复）
      description: (() => {
        const a = (old.description ?? '').trim();
        const b = (topic.description ?? '').trim();
        if (!a) return b;
        if (!b || a === b || a.includes(b)) return a;
        return `${a}；${b}`.slice(0, 300);
      })(),
      hotness: higherHotness(old.hotness, topic.hotness),
      // 立场冲突时标 mixed，别让增量把旧结论的立场冲掉
      sentiment: old.sentiment === topic.sentiment ? old.sentiment : 'mixed',
      citations: uniqStrings([...(old.citations ?? []), ...(topic.citations ?? [])]),
    });
  }

  const topics = [...byEntity.values()]
    .sort((a, b) => {
      const score = (t: MergeableResult['topics'][number]): number => (t.hotness.match(/🔥/g)?.length ?? 0) * 10 + (t.citations?.length ?? 0);
      return score(b) - score(a);
    })
    .slice(0, maxTopics);

  const hotById = new Map<string, MergeableResult['hotComments'][number]>();
  for (const h of [...(previous.hotComments ?? []), ...(incoming.hotComments ?? [])]) {
    if (!h || !h.commentId) continue;
    if (!hotById.has(h.commentId)) hotById.set(h.commentId, h);
  }

  const highlightKeys = new Set<string>();
  const highlights: MergeableResult['highlights'] = [];
  for (const h of [...(previous.highlights ?? []), ...(incoming.highlights ?? [])]) {
    if (!h) continue;
    const key = `${h.commentId}|${h.label}|${h.quote.slice(0, 24)}`;
    if (highlightKeys.has(key)) continue;
    highlightKeys.add(key);
    highlights.push(h);
  }

  const caveats = uniqStrings([
    ...(previous.caveats ?? []),
    ...(incoming.caveats ?? []),
    `增量合并：在 ${opts.previousTotal} 层既有结论上叠加本轮新增 ${opts.added} 层`,
  ]);

  return {
    // 旧结论是底稿：只有旧的为空时才用新的
    headline: (previous.headline ?? '').trim() || (incoming.headline ?? ''),
    topics,
    hotComments: [...hotById.values()].slice(0, 12),
    highlights: highlights.slice(0, 12),
    caveats,
  };
}
