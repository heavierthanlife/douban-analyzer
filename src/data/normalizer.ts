import type { Comment, CommentTag, RawComment } from '../shared/types.js';
import {
  hasLink,
  hasQuestion,
  isNoise,
  isShort,
  normalizeText,
  parseDoubanTime,
} from '../shared/text.js';

/**
 * 原始评论 → 领域对象。
 *
 * 三条铁律：
 * 1. 绝不因为"看起来没意义"而丢弃楼层——只打标签。
 * 2. 去重只按豆瓣评论 id，不按内容 hash（同人重复发言是真实楼层）。
 * 3. 楼层号按接口返回顺序连续编号，保证 UI 可跳转。
 */
export function normalizeComments(raw: RawComment[]): Comment[] {
  const seen = new Set<string>();
  const unique: RawComment[] = [];
  for (const c of raw) {
    const id = String(c.id ?? '');
    if (!id || seen.has(id)) continue;
    seen.add(id);
    unique.push(c);
  }

  // 以时间为主键排序，时间相同的保持接口原有顺序（稳定排序）
  const indexed = unique.map((c, i) => ({ c, i, t: parseDoubanTime(c.create_time ?? '') }));
  indexed.sort((a, b) => {
    if (Number.isNaN(a.t) || Number.isNaN(b.t)) return a.i - b.i;
    if (a.t !== b.t) return a.t - b.t;
    return a.i - b.i;
  });

  const repeatCount = new Map<string, number>();
  return indexed.map(({ c }, idx) => {
    const text = normalizeText(String(c.text ?? ''));
    const authorId = String(c.author?.id ?? 'unknown');
    const authorName = String(c.author?.name ?? '匿名');
    const key = `${authorId}\u0000${text}`;
    const occurrence = (repeatCount.get(key) ?? 0) + 1;
    repeatCount.set(key, occurrence);

    const tags: CommentTag[] = [];
    if (isShort(text)) tags.push('short');
    if (occurrence > 1) tags.push('repeat');
    if (isNoise(text)) tags.push('noise');
    if (hasQuestion(text)) tags.push('question');
    if (hasLink(text)) tags.push('link');

    return {
      id: String(c.id),
      floor: idx + 1,
      authorId,
      authorName,
      authorIsManager: Boolean(c.author?.is_manager),
      text,
      likes: Math.max(0, Number(c.vote_count ?? 0) || 0),
      createdAt: String(c.create_time ?? ''),
      ipLocation: String(c.ip_location ?? ''),
      folded: Boolean(c.is_folded),
      deleted: Boolean(c.is_deleted),
      photos: Array.isArray(c.photos) ? c.photos.length : 0,
      tags,
    } satisfies Comment;
  });
}

export function tagCount(comments: Comment[], tag: CommentTag): number {
  let n = 0;
  for (const c of comments) if (c.tags.includes(tag)) n += 1;
  return n;
}

/**
 * 昵称脱敏：把**作者字段**替换为"用户1/用户2…"。
 *
 * 刻意**不改正文**。原因有两个，都是踩过的坑：
 *  1. 正文里出现的名字往往是分析对象（艺人名、梗），一旦被替换成"用户12"，
 *     人物识别和代号归并就全废了
 *  2. 有人昵称恰好和人名同形时，会把正文里的人名一起改掉
 * 代价是正文里的 @提及 仍会发给模型；如果需要更强脱敏，应该单独做"提及脱敏"，
 * 而不是把整段正文替换掉。
 */
export function maskAuthors(
  comments: Comment[],
  title: string,
): { comments: Comment[]; title: string; mapping: Map<string, string> } {
  const mapping = new Map<string, string>();
  let seq = 0;
  for (const c of comments) {
    if (!mapping.has(c.authorName)) {
      seq += 1;
      mapping.set(c.authorName, `用户${seq}`);
    }
  }
  const masked = comments.map((c) => ({
    ...c,
    authorName: mapping.get(c.authorName) ?? c.authorName,
  }));
  return { comments: masked, title, mapping };
}
