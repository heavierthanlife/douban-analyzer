import type { RawComment } from '../shared/types.js';

/**
 * 旧版 HTML 解析器，**仅作降级**。
 *
 * 只在 JSON 接口返回无法解析的内容时才启用（比如豆瓣改了内部接口）。
 * 注意两点局限：
 *  1. 拿不到评论 id → 合成 `html-<楼层>`，去重/增量精度会下降
 *  2. 该页面可能需要登录态，后台 fetch 拿不到 HttpOnly cookie 时会 403
 * 所以它是"总比什么都没有强"的兜底，不是主路径。
 */

export interface LegacyComment {
  authorName: string;
  text: string;
  likes: number;
  createdAt: string;
}

const ENTITIES: [RegExp, string][] = [
  [/&nbsp;/g, ' '],
  [/&lt;/g, '<'],
  [/&gt;/g, '>'],
  [/&quot;/g, '"'],
  [/&#39;/g, "'"],
  [/&amp;/g, '&'],
];

function decodeEntities(s: string): string {
  let out = s;
  for (const [re, ch] of ENTITIES) out = out.replace(re, ch);
  return out;
}

function stripTags(s: string): string {
  return decodeEntities(s.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' '))
    .replace(/[ \t]+/g, ' ')
    .trim();
}

export function parseLegacyHtml(html: string): LegacyComment[] {
  const out: LegacyComment[] = [];
  const lower = html.toLowerCase();
  let cursor = 0;

  while (cursor < lower.length) {
    const liStart = lower.indexOf('<li', cursor);
    if (liStart < 0) break;
    const tagEnd = lower.indexOf('>', liStart);
    if (tagEnd < 0) break;
    const tag = lower.slice(liStart, tagEnd);
    if (!tag.includes('comment')) {
      cursor = tagEnd + 1;
      continue;
    }
    const closeIdx = lower.indexOf('</li>', tagEnd);
    if (closeIdx < 0) break;
    const inner = html.slice(tagEnd + 1, closeIdx);
    cursor = closeIdx + 5;

    const text = stripTags(inner);
    if (!text) continue;

    let authorName = '匿名';
    const author =
      inner.match(/<a[^>]*href=["'][^"']*\/people\/[^"']*["'][^>]*>([^<]{1,40})<\/a>/i) ??
      inner.match(/<h4[^>]*>\s*<a[^>]*>([^<]{1,40})<\/a>/i);
    if (author?.[1]) authorName = decodeEntities(author[1]).trim();

    let likes = 0;
    const likeMatch =
      inner.match(/赞\s*[（(]\s*(\d{1,5})\s*[)）]/) ?? inner.match(/(\d{1,5})\s*人?\s*赞/);
    if (likeMatch?.[1]) likes = Number(likeMatch[1]);

    const timeMatch = text.match(/(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}(?::\d{2})?|\d{2}-\d{2}\s+\d{2}:\d{2})/);
    const createdAt = timeMatch?.[1] ?? '';

    out.push({ authorName, text, likes, createdAt });
  }

  return out;
}

/** 合成 id，让降级数据也能走同一套管线 */
export function legacyToRaw(list: LegacyComment[], offset = 0): RawComment[] {
  return list.map((c, i) => ({
    id: `html-${offset + i + 1}`,
    text: c.text,
    create_time: c.createdAt,
    ip_location: '',
    vote_count: c.likes,
    is_folded: false,
    is_deleted: false,
    photos: [],
    author: { id: `html-a-${c.authorName}`, name: c.authorName },
  }));
}
