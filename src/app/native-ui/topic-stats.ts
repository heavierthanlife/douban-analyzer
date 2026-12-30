/**
 * 帖子纯本地统计与检索工具（零 AI、零网络、纯计算）。
 *
 * 为纯豆瓣浏览器（及综合版「更多」抽屉）提供瞬时本楼洞察：
 *  - 概览指标（已加载楼层/页覆盖率、发言人数、楼主层数、含图与图片总数、长评数、总赞数、时间跨度）
 *  - 完整水王榜 Top 20（含发言占比与获赞汇总，供一键「只看 TA」）
 *  - 时间线热度分布（48h 内按小时、超过 48h 按天，另附 24h 时段分布）
 *  - IP 属地分布 Top 12
 *  - 本楼图墙索引（按主楼 + 楼层顺序汇总，支持灯箱看图与跳回楼层）
 *  - 多关键词（空格 AND）检索与安全高亮
 */
import type { ParsedTopicComment, ParsedTopicPost } from './topic-parser.js';

export interface SpeakerInsight {
  authorKey: string;
  authorId: string;
  authorName: string;
  count: number;
  sharePct: number;
  totalLikes: number;
  isOp: boolean;
}

export interface HeatBucket {
  label: string;
  count: number;
  pct: number;
}

export interface IpBucket {
  location: string;
  count: number;
  sharePct: number;
}

export interface TopicInsights {
  loadedFloors: number;
  loadedPages: number;
  totalPages: number;
  uniqueSpeakers: number;
  opFloors: number;
  imageFloors: number;
  totalImages: number;
  longFloors: number;
  totalLikes: number;
  hotFloors: number;
  maxLikes: number;
  firstTime: string;
  lastTime: string;
  spanLabel: string;
  topSpeakers: SpeakerInsight[];
  heatGranularity: 'hour' | 'day';
  heatBuckets: HeatBucket[];
  clock24: HeatBucket[];
  ipLocations: IpBucket[];
}

export interface GalleryItem {
  src: string;
  floor: number;
  cid: string;
  authorName: string;
  isOp: boolean;
  excerpt: string;
}

/** 「高赞」统一口径：App 筛选、高赞榜、离线导出与统计指标都用这一个阈值（≥1 赞） */
export const HOT_LIKE_MIN = 1;

/**
 * 从豆瓣时间字符串解析时间戳（支持 YYYY-MM-DD HH:MM(:SS) 与 MM-DD HH:MM）。
 *
 * 无年份的 MM-DD 默认落在 fallbackYear；传入 notBefore（帖子创建时间）后，
 * 如果该日期明显早于帖子时间，会顺延到下一年的同月同日，避免跨年帖被算成「提前一年」。
 */
export function parseDoubanCreatedAt(
  raw: string,
  fallbackYear = new Date().getFullYear(),
  notBefore?: number,
): number | null {
  const s = (raw || '').trim();
  if (!s) return null;
  const full = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(s);
  if (full) {
    const dt = new Date(
      Number(full[1]),
      Number(full[2]) - 1,
      Number(full[3]),
      Number(full[4] ?? 0),
      Number(full[5] ?? 0),
      Number(full[6] ?? 0),
    );
    const ms = dt.getTime();
    return Number.isFinite(ms) ? ms : null;
  }
  const md = /^(\d{1,2})-(\d{1,2})\s+(\d{1,2}):(\d{2})/.exec(s);
  if (md) {
    const month = Number(md[1]);
    const day = Number(md[2]);
    const hour = Number(md[3]);
    const minute = Number(md[4]);
    let year = fallbackYear;
    let dt = new Date(year, month - 1, day, hour, minute, 0);
    if (notBefore !== undefined && Number.isFinite(dt.getTime())) {
      // 评论正常不会早于发帖时间；留 1 天时钟误差容忍，最多向后顺延 2 年（超长跨年帖）
      let guard = 0;
      while (dt.getTime() < notBefore - 86_400_000 && guard < 2) {
        year += 1;
        dt = new Date(year, month - 1, day, hour, minute, 0);
        guard += 1;
      }
    }
    const ms = dt.getTime();
    return Number.isFinite(ms) ? ms : null;
  }
  return null;
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** 剥离 HTML 标签得到纯文本（无 DOM 依赖，Node 单测与浏览器一致）；保留段落/换行 */
export function stripHtmlTags(html: string): string {
  return (html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|h[1-6]|blockquote|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u00a0 \t\f\v]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function speakerKeyOf(c: Pick<ParsedTopicComment, 'authorId' | 'authorName'>): string {
  const id = (c.authorId || '').trim();
  if (id) return `id:${id}`;
  return `name:${(c.authorName || '匿名').trim()}`;
}

function formatSpan(spanMs: number): string {
  if (spanMs <= 0) return '—';
  const mins = Math.round(spanMs / 60_000);
  if (mins < 60) return `${Math.max(1, mins)} 分钟`;
  const hours = spanMs / 3_600_000;
  if (hours < 48) return `${hours.toFixed(hours < 10 ? 1 : 0)} 小时`;
  const days = hours / 24;
  return `${days.toFixed(days < 10 ? 1 : 0)} 天`;
}

export function computeTopicInsights(
  post: Pick<ParsedTopicPost, 'images' | 'createTime'>,
  comments: ParsedTopicComment[],
  meta: { loadedPages: number; totalPages: number; textOf?: (c: ParsedTopicComment) => string },
): TopicInsights {
  const total = comments.length;
  const textOf = meta.textOf ?? ((c: ParsedTopicComment) => stripHtmlTags(c.contentHtml));

  const speakers = new Map<
    string,
    { authorId: string; authorName: string; count: number; totalLikes: number; isOp: boolean }
  >();
  const ipCounts = new Map<string, number>();
  const timestamps: number[] = [];
  const clockCounts = new Array<number>(24).fill(0);

  let opFloors = 0;
  let imageFloors = 0;
  let commentImages = 0;
  let longFloors = 0;
  let totalLikes = 0;
  let hotFloors = 0;
  let maxLikes = 0;
  let firstTime = '';
  let lastTime = '';

  const postYearMatch = /^(\d{4})-/.exec(post.createTime || '');
  const fallbackYear = postYearMatch ? Number(postYearMatch[1]) : new Date().getFullYear();
  const postTs = parseDoubanCreatedAt(post.createTime || '', fallbackYear);
  let minTs = Infinity;
  let maxTs = -Infinity;

  for (const c of comments) {
    if (c.isOp) opFloors += 1;
    if (c.images.length > 0) {
      imageFloors += 1;
      commentImages += c.images.length;
    }
    if (textOf(c).length >= 200) longFloors += 1;
    const likes = Math.max(0, Number(c.likes) || 0);
    totalLikes += likes;
    if (likes >= HOT_LIKE_MIN) hotFloors += 1;
    if (likes > maxLikes) maxLikes = likes;

    const sk = speakerKeyOf(c);
    const prev = speakers.get(sk);
    if (prev) {
      prev.count += 1;
      prev.totalLikes += likes;
      if (c.isOp) prev.isOp = true;
    } else {
      speakers.set(sk, {
        authorId: c.authorId || '',
        authorName: c.authorName || '匿名',
        count: 1,
        totalLikes: likes,
        isOp: Boolean(c.isOp),
      });
    }

    const loc = (c.ipLocation || '').trim();
    if (loc) ipCounts.set(loc, (ipCounts.get(loc) ?? 0) + 1);

    const ts = parseDoubanCreatedAt(c.createdAt, fallbackYear, postTs ?? undefined);
    if (ts !== null) {
      timestamps.push(ts);
      const hr = new Date(ts).getHours();
      if (hr >= 0 && hr < 24) clockCounts[hr] = (clockCounts[hr] ?? 0) + 1;
      if (ts < minTs) {
        minTs = ts;
        firstTime = c.createdAt;
      }
      if (ts > maxTs) {
        maxTs = ts;
        lastTime = c.createdAt;
      }
    }
  }

  const topSpeakers: SpeakerInsight[] = [...speakers.entries()]
    .map(([authorKey, s]) => ({
      authorKey,
      authorId: s.authorId,
      authorName: s.authorName,
      count: s.count,
      sharePct: total > 0 ? Math.round((s.count / total) * 1000) / 10 : 0,
      totalLikes: s.totalLikes,
      isOp: s.isOp,
    }))
    .sort((a, b) => b.count - a.count || b.totalLikes - a.totalLikes)
    .slice(0, 20);

  const spanMs = timestamps.length >= 2 ? Math.max(0, maxTs - minTs) : 0;
  const heatGranularity: 'hour' | 'day' = spanMs > 48 * 3_600_000 ? 'day' : 'hour';
  const crossesYear =
    timestamps.length >= 2 && new Date(minTs).getFullYear() !== new Date(maxTs).getFullYear();

  // 用时间戳数值作为桶键并按数值排序，跨年时不会因 “01-01 < 12-31” 的字符串序把时间线排反
  const bucketMap = new Map<number, { label: string; count: number }>();
  for (const ts of timestamps) {
    const d = new Date(ts);
    const yearPrefix = crossesYear ? `${d.getFullYear()}-` : '';
    let bucketMs: number;
    let label: string;
    if (heatGranularity === 'day') {
      bucketMs = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      label = `${yearPrefix}${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    } else {
      bucketMs = new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()).getTime();
      label = `${yearPrefix}${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:00`;
    }
    const prev = bucketMap.get(bucketMs);
    if (prev) prev.count += 1;
    else bucketMap.set(bucketMs, { label, count: 1 });
  }
  const sortedBucketEntries = [...bucketMap.entries()].sort((a, b) => a[0] - b[0]);
  // 最多保留 24 个桶（过长时保留最近的后 24 个时间片），保证手机竖屏紧凑可读
  const trimmedBuckets = sortedBucketEntries.slice(-24);
  const maxBucket = trimmedBuckets.reduce((m, [, b]) => Math.max(m, b.count), 0);
  const heatBuckets: HeatBucket[] = trimmedBuckets.map(([, b]) => ({
    label: b.label,
    count: b.count,
    pct: maxBucket > 0 ? Math.max(6, Math.round((b.count / maxBucket) * 100)) : 0,
  }));

  const maxClock = clockCounts.reduce((m, n) => Math.max(m, n), 0);
  const clock24: HeatBucket[] = clockCounts.map((count, hr) => ({
    label: `${pad2(hr)}`,
    count,
    pct: maxClock > 0 ? Math.round((count / maxClock) * 100) : 0,
  }));

  const ipTotal = [...ipCounts.values()].reduce((s, n) => s + n, 0);
  const ipLocations: IpBucket[] = [...ipCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([location, count]) => ({
      location,
      count,
      sharePct: ipTotal > 0 ? Math.round((count / ipTotal) * 1000) / 10 : 0,
    }));

  return {
    loadedFloors: total,
    loadedPages: Math.max(1, meta.loadedPages),
    totalPages: Math.max(1, meta.totalPages),
    uniqueSpeakers: speakers.size,
    opFloors,
    imageFloors,
    totalImages: (post.images?.length ?? 0) + commentImages,
    longFloors,
    totalLikes,
    hotFloors,
    maxLikes,
    firstTime,
    lastTime,
    spanLabel: formatSpan(spanMs),
    topSpeakers,
    heatGranularity,
    heatBuckets,
    clock24,
    ipLocations,
  };
}

/** 汇总全楼图片（主楼记作 floor=0，其余按楼层升序） */
export function collectTopicGallery(
  post: Pick<ParsedTopicPost, 'authorName' | 'title' | 'images'>,
  comments: ParsedTopicComment[],
  textOf: (c: ParsedTopicComment) => string = (c) => stripHtmlTags(c.contentHtml),
): GalleryItem[] {
  const out: GalleryItem[] = [];
  for (const src of post.images ?? []) {
    if (!src) continue;
    out.push({
      src,
      floor: 0,
      cid: 'post',
      authorName: post.authorName || '楼主',
      isOp: true,
      excerpt: (post.title || '主楼').slice(0, 36),
    });
  }
  for (const c of comments) {
    if (!c.images || c.images.length === 0) continue;
    const excerpt = textOf(c).slice(0, 36);
    for (const src of c.images) {
      if (!src) continue;
      out.push({
        src,
        floor: c.floor,
        cid: c.cid,
        authorName: c.authorName || '匿名',
        isOp: Boolean(c.isOp),
        excerpt,
      });
    }
  }
  return out;
}

/** 拆出多关键词（空白分隔、去重、忽略大小写） */
export function splitSearchTerms(query: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of (query || '').trim().split(/\s+/)) {
    const t = raw.toLowerCase();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out;
}

/** 多关键词 AND 匹配（同时覆盖发言人昵称、属地与正文） */
export function matchesTopicSearch(
  comment: Pick<ParsedTopicComment, 'authorName' | 'ipLocation'>,
  plainText: string,
  terms: string[],
): boolean {
  if (terms.length === 0) return false;
  const haystack = `${comment.authorName || ''}\n${comment.ipLocation || ''}\n${plainText}`.toLowerCase();
  return terms.every((t) => haystack.includes(t));
}

function escapeHtmlBasic(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 对纯文本安全转义并用 <mark class="nu-hl"> 高亮全部命中的搜索词 */
export function highlightSearchText(text: string, query: string): string {
  const terms = splitSearchTerms(query).sort((a, b) => b.length - a.length);
  if (terms.length === 0 || !text) return escapeHtmlBasic(text || '');
  const re = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  let out = '';
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out += escapeHtmlBasic(text.slice(last, m.index));
    out += `<mark class="nu-hl">${escapeHtmlBasic(m[0])}</mark>`;
    last = m.index + m[0].length;
    if (m[0].length === 0) break;
  }
  if (last < text.length) out += escapeHtmlBasic(text.slice(last));
  return out;
}
