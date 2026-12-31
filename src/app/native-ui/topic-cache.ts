/**
 * 帖子分页缓存（纯本地，无网络）。
 *
 * 目的：豆瓣的楼是按 100 层分页的。把每一页都缓存下来之后，用户「看过、缓存过所有页」
 * 的楼就能一次性铺开、上下无缝滚动；退出再进来直接回到上次读到的那一层，不用重新翻。
 *
 * 三条硬约束：
 *  1. **不猜内容**：只缓存真的抓下来过的页；缺页就明说缺页，绝不拿相邻页凑数。
 *  2. **不无限膨胀**：按总量上限 + 最近最少使用淘汰，淘汰只丢缓存、不丢功能。
 *  3. **不污染别的页**：每层楼一个 key，写入失败（配额满）时先淘汰再重试，仍失败就静默放弃，
 *     阅读行为绝不受影响。
 */

import type { ParsedTopicComment } from './topic-parser.js';

export interface CachedTopicPage {
  /** 该页第一层楼的 start 偏移（0 / 100 / 200 …） */
  start: number;
  comments: ParsedTopicComment[];
  at: number;
}

export interface CachedTopic {
  v: 1;
  topicId: string;
  url: string;
  title: string;
  pageSize: number;
  totalPages: number;
  pages: Record<string, CachedTopicPage>;
  /** 上次读到第几层（0 = 没记录） */
  readFloor: number;
  readAt: number;
  updatedAt: number;
}

export interface CacheStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
  key?: (index: number) => string | null;
  length?: number;
}

export interface CacheIndexEntry {
  topicId: string;
  bytes: number;
  updatedAt: number;
}

export const DEFAULT_PAGE_SIZE = 100;
/** 默认上限，可在「我的小组 → 🗄️ 缓存」里改 */
export const DEFAULT_CACHE_BYTES = 4_000_000;
export const CACHE_CAP_OPTIONS = [2_000_000, 4_000_000, 8_000_000, 16_000_000] as const;
/** 兼容旧名字：外部只读用途 */
export const MAX_CACHE_BYTES = DEFAULT_CACHE_BYTES;

const TOPIC_PREFIX = 'da_topic_cache_v1:';
const READ_POS_PREFIX = 'da_topic_read_pos_v1:';
const INDEX_KEY = 'da_topic_cache_index_v1';
const CAP_KEY = 'da_topic_cache_cap_v1';

let storageOverride: CacheStorage | null = null;

/** 测试用：换成内存存储；传 null 恢复成 localStorage */
export function setTopicCacheStorage(next: CacheStorage | null): void {
  storageOverride = next;
}

function store(): CacheStorage | null {
  if (storageOverride) return storageOverride;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function topicCacheKey(topicId: string): string {
  return `${TOPIC_PREFIX}${topicId}`;
}

export function topicReadPosKey(topicId: string): string {
  return `${READ_POS_PREFIX}${topicId}`;
}

function readPosOnly(topicId: string, s: CacheStorage): { readFloor: number; readAt: number } | null {
  try {
    const raw = s.getItem(topicReadPosKey(topicId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { readFloor?: unknown; readAt?: unknown };
    const readFloor = Math.max(0, Math.floor(Number(parsed?.readFloor) || 0));
    const readAt = Math.max(0, Number(parsed?.readAt) || 0);
    if (readFloor <= 0) return null;
    return { readFloor, readAt };
  } catch {
    return null;
  }
}

/** 轻量读取上次阅读楼层（优先读 ~35B 微键，避免为拿一个楼层号反序列化数 MB 整帖缓存） */
export function readCachedTopicFloor(topicId: string): number {
  if (!topicId) return 0;
  const s = store();
  if (!s) return 0;
  const pos = readPosOnly(topicId, s);
  if (pos) return pos.readFloor;
  return readCachedTopic(topicId)?.readFloor ?? 0;
}

/** 当前生效的缓存上限（字节） */
export function getCacheCap(): number {
  const s = store();
  if (!s) return DEFAULT_CACHE_BYTES;
  try {
    const raw = Number(s.getItem(CAP_KEY));
    if (Number.isFinite(raw) && raw >= 500_000) return raw;
  } catch {
    /* ignore */
  }
  return DEFAULT_CACHE_BYTES;
}

/** 调整缓存上限；调小会立刻按最久未读淘汰超出部分 */
export function setCacheCap(bytes: number): number {
  const s = store();
  const safe = Math.max(500_000, Math.round(bytes));
  if (s) {
    try {
      s.setItem(CAP_KEY, String(safe));
    } catch {
      /* ignore */
    }
  }
  pruneTopicCache('', safe);
  return safe;
}

/** 单栋楼占多少字节（0 = 没有缓存） */
export function topicCacheBytes(topicId: string): number {
  const s = store();
  if (!s) return 0;
  try {
    return s.getItem(topicCacheKey(topicId))?.length ?? 0;
  } catch {
    return 0;
  }
}

/** 人话字节数 */
export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function readIndex(): CacheIndexEntry[] {
  const s = store();
  if (!s) return [];
  try {
    const raw = s.getItem(INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => {
        const obj = item as Partial<CacheIndexEntry>;
        if (!obj || typeof obj.topicId !== 'string' || !obj.topicId) return null;
        return {
          topicId: obj.topicId,
          bytes: Math.max(0, Number(obj.bytes) || 0),
          updatedAt: Math.max(0, Number(obj.updatedAt) || 0),
        };
      })
      .filter((v): v is CacheIndexEntry => v !== null);
  } catch {
    return [];
  }
}

function writeIndex(entries: CacheIndexEntry[]): void {
  const s = store();
  if (!s) return;
  try {
    s.setItem(INDEX_KEY, JSON.stringify(entries));
  } catch {
    /* ignore */
  }
}

function touchIndex(topicId: string, bytes: number, updatedAt: number): void {
  const entries = readIndex().filter((e) => e.topicId !== topicId);
  entries.push({ topicId, bytes, updatedAt });
  writeIndex(entries);
}

function sanitizeComment(raw: unknown): ParsedTopicComment | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<ParsedTopicComment>;
  if (typeof obj.cid !== 'string' || !obj.cid) return null;
  const floor = Number(obj.floor);
  if (!Number.isFinite(floor) || floor <= 0) return null;
  return {
    cid: obj.cid,
    floor,
    authorName: typeof obj.authorName === 'string' ? obj.authorName : '',
    authorId: typeof obj.authorId === 'string' ? obj.authorId : '',
    authorAvatar: typeof obj.authorAvatar === 'string' ? obj.authorAvatar : '',
    isOp: Boolean(obj.isOp),
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : '',
    ipLocation: typeof obj.ipLocation === 'string' ? obj.ipLocation : '',
    contentHtml: typeof obj.contentHtml === 'string' ? obj.contentHtml : '',
    images: Array.isArray(obj.images) ? obj.images.filter((v): v is string => typeof v === 'string') : [],
    likes: Math.max(0, Number(obj.likes) || 0),
    isLiked: Boolean(obj.isLiked),
    quoteAuthor: typeof obj.quoteAuthor === 'string' ? obj.quoteAuthor : '',
    quoteText: typeof obj.quoteText === 'string' ? obj.quoteText : '',
    ...(obj.isFolded ? { isFolded: true } : {}),
  };
}

function sanitizeTopic(raw: unknown): CachedTopic | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<CachedTopic>;
  if (typeof obj.topicId !== 'string' || !obj.topicId) return null;
  const pages: Record<string, CachedTopicPage> = {};
  if (obj.pages && typeof obj.pages === 'object') {
    for (const [key, value] of Object.entries(obj.pages as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue;
      const page = value as Partial<CachedTopicPage>;
      const start = Number(page.start);
      const keyStart = Number(key);
      const effectiveStart = Number.isFinite(start) ? start : keyStart;
      if (!Number.isFinite(effectiveStart) || effectiveStart < 0) continue;
      const comments = Array.isArray(page.comments)
        ? page.comments.map(sanitizeComment).filter((c): c is ParsedTopicComment => c !== null)
        : [];
      if (comments.length === 0) continue;
      pages[String(effectiveStart)] = {
        start: effectiveStart,
        comments,
        at: Math.max(0, Number(page.at) || 0),
      };
    }
  }
  return {
    v: 1,
    topicId: obj.topicId,
    url: typeof obj.url === 'string' ? obj.url : '',
    title: typeof obj.title === 'string' ? obj.title : '',
    pageSize: Math.max(1, Number(obj.pageSize) || DEFAULT_PAGE_SIZE),
    totalPages: Math.max(0, Number(obj.totalPages) || 0),
    pages,
    readFloor: Math.max(0, Number(obj.readFloor) || 0),
    readAt: Math.max(0, Number(obj.readAt) || 0),
    updatedAt: Math.max(0, Number(obj.updatedAt) || 0),
  };
}

export function readCachedTopic(topicId: string): CachedTopic | null {
  if (!topicId) return null;
  const s = store();
  if (!s) return null;
  const pos = readPosOnly(topicId, s);
  let base: CachedTopic | null = null;
  try {
    const raw = s.getItem(topicCacheKey(topicId));
    if (raw) base = sanitizeTopic(JSON.parse(raw));
  } catch {
    base = null;
  }
  if (!base && !pos) return null;
  if (!base && pos) {
    return {
      v: 1,
      topicId,
      url: '',
      title: '',
      pageSize: DEFAULT_PAGE_SIZE,
      totalPages: 0,
      pages: {},
      readFloor: pos.readFloor,
      readAt: pos.readAt,
      updatedAt: pos.readAt,
    };
  }
  if (base && pos && pos.readAt >= base.readAt) {
    return {
      ...base,
      readFloor: pos.readFloor,
      readAt: pos.readAt,
    };
  }
  return base;
}

export interface MergePageInput {
  topicId: string;
  url: string;
  title: string;
  pageSize: number;
  totalPages: number;
  start: number;
  comments: ParsedTopicComment[];
  at?: number;
}

function persist(topic: CachedTopic, maxBytes: number): CachedTopic {
  const s = store();
  if (!s) return topic;
  const payload = JSON.stringify(topic);
  const write = (): boolean => {
    try {
      s.setItem(topicCacheKey(topic.topicId), payload);
      return true;
    } catch {
      return false;
    }
  };
  if (!write()) {
    // 配额满：先把别的楼按最久未读淘汰掉再试一次
    pruneTopicCache(topic.topicId, maxBytes);
    write();
  }
  touchIndex(topic.topicId, payload.length, topic.updatedAt);
  return topic;
}

function emptyCachedTopic(input: MergePageInput, at: number): CachedTopic {
  return {
    v: 1,
    topicId: input.topicId,
    url: input.url,
    title: input.title,
    pageSize: input.pageSize,
    totalPages: input.totalPages,
    pages: {},
    readFloor: 0,
    readAt: 0,
    updatedAt: at,
  };
}

function mergePage(base: CachedTopic, input: MergePageInput, at: number): CachedTopic {
  const comments = input.comments
    .map(sanitizeComment)
    .filter((c): c is ParsedTopicComment => c !== null);
  return {
    ...base,
    url: input.url || base.url,
    title: input.title || base.title,
    pageSize: input.pageSize || base.pageSize,
    totalPages: Math.max(base.totalPages, input.totalPages || 0),
    pages: {
      ...base.pages,
      [String(input.start)]: { start: input.start, comments, at },
    },
    updatedAt: at,
  };
}

/** 写入 / 合并一页缓存（同一 start 以最新抓到的为准） */
export function writeCachedTopicPage(input: MergePageInput): CachedTopic {
  const at = input.at ?? Date.now();
  const base: CachedTopic = readCachedTopic(input.topicId) ?? emptyCachedTopic(input, at);
  return persist(mergePage(base, input, at), getCacheCap());
}

/** 批量合并多页（一次读、一次写回）：补全/刷新多页时避免逐页全量 parse + stringify */
export function writeCachedTopicPages(inputs: MergePageInput[]): CachedTopic | null {
  if (inputs.length === 0) return null;
  const first = inputs[0]!;
  const at = first.at ?? Date.now();
  let base: CachedTopic = readCachedTopic(first.topicId) ?? emptyCachedTopic(first, at);
  for (const input of inputs) {
    if (input.topicId !== first.topicId) continue;
    base = mergePage(base, input, input.at ?? at);
  }
  return persist(base, getCacheCap());
}

/**
 * 记录上次读到的楼层（用于「退出楼之后回到上次看的楼层」）。
 *
 * 单独写入 ~35 字节的 `da_topic_read_pos_v1:<topicId>` 微键：
 * 滚动每停顿 600ms 只落几十字节，不再读取并重写数 MB 的整楼评论 HTML 缓存。
 */
export function writeCachedReadFloor(topicId: string, floor: number, at = Date.now()): void {
  const safeFloor = Math.floor(Number(floor) || 0);
  if (!topicId || safeFloor <= 0) return;
  const s = store();
  if (!s) return;
  const payload = JSON.stringify({ readFloor: safeFloor, readAt: at });
  try {
    s.setItem(topicReadPosKey(topicId), payload);
  } catch {
    pruneTopicCache(topicId, getCacheCap());
    try {
      s.setItem(topicReadPosKey(topicId), payload);
    } catch {
      /* ignore */
    }
  }
}

/** 已缓存的页起始偏移，升序 */
export function cachedPageStarts(topic: CachedTopic | null): number[] {
  if (!topic) return [];
  return Object.values(topic.pages)
    .map((p) => p.start)
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);
}

/** 全部页都缓存好了吗（0 到最后一页连续齐全） */
export function isThreadFullyCached(topic: CachedTopic | null): boolean {
  if (!topic || topic.totalPages <= 0) return false;
  const pageSize = topic.pageSize || DEFAULT_PAGE_SIZE;
  const starts = new Set(cachedPageStarts(topic));
  for (let page = 0; page < topic.totalPages; page += 1) {
    if (!starts.has(page * pageSize)) return false;
  }
  return true;
}

/** 把缓存里的页按 start 升序拼成一条评论流（丢掉重复 cid） */
export function cachedCommentsInOrder(topic: CachedTopic | null): ParsedTopicComment[] {
  if (!topic) return [];
  const out: ParsedTopicComment[] = [];
  const seen = new Set<string>();
  for (const start of cachedPageStarts(topic)) {
    for (const c of topic.pages[String(start)]?.comments ?? []) {
      if (seen.has(c.cid)) continue;
      seen.add(c.cid);
      out.push(c);
    }
  }
  return out;
}

export function topicCacheStats(): { topics: number; bytes: number } {
  const entries = readIndex();
  return {
    topics: entries.length,
    bytes: entries.reduce((sum, e) => sum + e.bytes, 0),
  };
}

/** 按「最近最少使用」淘汰，keepTopicId 对应的楼永远保留 */
export function pruneTopicCache(keepTopicId = '', maxBytes = getCacheCap()): void {
  const s = store();
  if (!s) return;
  const entries = readIndex();
  let total = entries.reduce((sum, e) => sum + e.bytes, 0);
  if (total <= maxBytes) return;
  const ordered = [...entries].sort((a, b) => a.updatedAt - b.updatedAt);
  const kept: CacheIndexEntry[] = [];
  for (const entry of ordered) {
    if (entry.topicId === keepTopicId) continue;
    if (total <= maxBytes) {
      kept.push(entry);
      continue;
    }
    try {
      s.removeItem(topicCacheKey(entry.topicId));
      s.removeItem(topicReadPosKey(entry.topicId));
    } catch {
      /* ignore */
    }
    total -= entry.bytes;
  }
  // 重新拼索引：保留没被淘汰的 + 保护列表
  const survivors = readIndex().filter((e) => e.topicId === keepTopicId || kept.some((k) => k.topicId === e.topicId));
  writeIndex(survivors);
}

export function clearTopicCache(topicId?: string): void {
  const s = store();
  if (!s) return;
  if (topicId) {
    try {
      s.removeItem(topicCacheKey(topicId));
      s.removeItem(topicReadPosKey(topicId));
    } catch {
      /* ignore */
    }
    writeIndex(readIndex().filter((e) => e.topicId !== topicId));
    return;
  }
  for (const entry of readIndex()) {
    try {
      s.removeItem(topicCacheKey(entry.topicId));
      s.removeItem(topicReadPosKey(entry.topicId));
    } catch {
      /* ignore */
    }
  }
  if (typeof s.length === 'number' && typeof s.key === 'function') {
    const posKeys: string[] = [];
    for (let i = 0; i < s.length; i += 1) {
      const k = s.key(i);
      if (k && (k.startsWith(READ_POS_PREFIX) || k.startsWith(TOPIC_PREFIX))) posKeys.push(k);
    }
    for (const k of posKeys) {
      try {
        s.removeItem(k);
      } catch {
        /* ignore */
      }
    }
  }
  writeIndex([]);
}

/** 清掉超过 N 天没读过的楼（用户手动清理用） */
export function pruneIdleTopics(maxAgeDays: number, now = Date.now()): number {
  const s = store();
  if (!s) return 0;
  const cutoff = now - Math.max(1, maxAgeDays) * 86_400_000;
  let removed = 0;
  for (const entry of readIndex()) {
    if (entry.updatedAt > cutoff) continue;
    try {
      s.removeItem(topicCacheKey(entry.topicId));
      s.removeItem(topicReadPosKey(entry.topicId));
      removed += 1;
    } catch {
      /* ignore */
    }
  }
  if (removed > 0) writeIndex(readIndex().filter((e) => e.updatedAt > cutoff));
  return removed;
}
