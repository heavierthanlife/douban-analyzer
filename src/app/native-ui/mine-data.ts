/**
 * 「我的」页的数据层：豆列清单 / 获赞通知 / 收到回复。
 *
 * 只做三件事：
 *  1. 条目模型（解析器产出的形状统一在这里）；
 *  2. 本地缓存：合并去重、按时间清理（≤50 条永不删，超过上限只删最旧的）；
 *  3. 导出：JSON + Markdown（用户明确要求「缓存都要可导出」）。
 *
 * 取数（网络/页面解析）不在这里，见 notice-parser.ts。
 */

export type MineTab = 'doulists' | 'likes' | 'replies' | 'dm' | 'publish' | 'reply';

export interface MyDoulist {
  id: string;
  name: string;
  /** 私密豆列（仅自己可见） */
  private?: boolean;
  /** 豆列里的条目数（页面给才有） */
  count?: number;
  /** 已有条目数，如「标记过 0/3」里的 0 */
  marked?: number;
  /** 关注人数文案，如「0 人关注」 */
  followers?: string;
  /** 封面图 */
  cover?: string;
  /** 「2026-12-12 18:53:55 更新」里的时间文案 */
  updatedAt?: string;
  url: string;
}

/** 一条私信会话（列表里的一行） */
export interface DoumailEntry {
  /** 会话对象 uid（豆瓣私信按对端 uid 组织链接） */
  id: string;
  /** 发信人昵称 */
  name: string;
  avatar?: string;
  /** 最新一条的摘要 */
  excerpt: string;
  /** 页面给的日期/时间文案 */
  createdAt: string;
  /** 解析出的毫秒时间戳（解析不出为 0） */
  at: number;
  /** 点开就是这一条会话 */
  url: string;
}

export interface NoticeEntry {
  /** 通知自身 id（没有就用 kind+actor+topic+floor 拼一个，用于去重） */
  id: string;
  kind: 'like' | 'reply';
  actorName: string;
  actorId?: string;
  actorAvatar?: string;
  /** 「赞了你的回复」「回复了你」 */
  actionText: string;
  /** 通知里带出来的内容摘要 */
  excerpt: string;
  /** 能跳楼就用这三个：topicId + 楼内锚点 cid（豆瓣通知链接自带 #cid） */
  topicId?: string;
  topicTitle?: string;
  cid?: string;
  floor?: number;
  /** 通知页没有时间字段：第一次抓到的时刻（本地记录，用于排序与清理） */
  discoveredAt?: number;
  /** 毫秒时间戳；页面只给「2 小时前」这种文案时为 0 */
  at: number;
  /** 页面给的原始时间文案（兜底展示） */
  createdAt?: string;
  url?: string;
}

export interface MineCache<T> {
  v: 1;
  updatedAt: number;
  items: T[];
}

/** 每类最多留这么多条 */
export const MINE_CACHE_MAX = 200;
/** 少于等于这么多条时永不清理（用户要求） */
export const MINE_CACHE_KEEP_MIN = 50;
/** 缓存超过这么久没刷新就当作过期（展示时会提示「上次同步于…」） */
export const MINE_CACHE_TTL_MS = 7 * 86_400_000;

export const MINE_KEYS = {
  doulists: 'da_mine_doulists_v1',
  likes: 'da_mine_likes_v1',
  replies: 'da_mine_replies_v1',
  dm: 'da_mine_dm_v1',
  publish: 'da_mine_publish_v1',
  reply: 'da_mine_reply_v1',
} as const;

function store(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** 清理：≤keepMin 永不删；超过 max 时按时间从旧删到 max */
export function pruneMineItems<T>(
  items: T[],
  atOf: (item: T) => number,
  max = MINE_CACHE_MAX,
  keepMin = MINE_CACHE_KEEP_MIN,
): T[] {
  if (items.length <= keepMin) return items;
  if (items.length <= max) return items;
  const newestFirst = [...items].sort((a, b) => atOf(b) - atOf(a));
  return newestFirst.slice(0, Math.max(keepMin, max));
}

/**
 * 合并：新条目在前；同一 id 以新数据为准；旧缓存里有、这次没抓到的**保留**（别让历史凭空消失）。
 */
export function mergeMineItems<T extends { id: string }>(
  prev: T[],
  fresh: T[],
  atOf: (item: T) => number,
  max = MINE_CACHE_MAX,
  keepMin = MINE_CACHE_KEEP_MIN,
): T[] {
  const byId = new Map<string, T>();
  for (const item of fresh) byId.set(item.id, item);
  for (const item of prev) if (!byId.has(item.id)) byId.set(item.id, item);
  // 统一按时间新→旧：pruneMineItems 在数量少时不会重排，所以顺序必须在这里定好
  const ordered = [...byId.values()].sort((a, b) => atOf(b) - atOf(a));
  return pruneMineItems(ordered, atOf, max, keepMin);
}

export function readMineCache<T>(key: string): MineCache<T> | null {
  const s = store();
  if (!s) return null;
  try {
    const raw = s.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;
    const rec = parsed as Record<string, unknown>;
    const items = Array.isArray(rec['items']) ? (rec['items'] as T[]) : [];
    return { v: 1, updatedAt: Math.max(0, Number(rec['updatedAt']) || 0), items };
  } catch {
    return null;
  }
}

export function writeMineCache<T>(key: string, items: T[], at = Date.now()): MineCache<T> {
  const payload: MineCache<T> = { v: 1, updatedAt: at, items };
  const s = store();
  if (!s) return payload;
  try {
    s.setItem(key, JSON.stringify(payload));
  } catch {
    // 配额满：先各删到保底再试一次，仍然失败就只影响本次会话
    try {
      s.setItem(key, JSON.stringify({ v: 1, updatedAt: at, items: items.slice(0, MINE_CACHE_KEEP_MIN) }));
    } catch {
      /* ignore */
    }
  }
  return payload;
}

export function isMineCacheStale(cache: MineCache<unknown> | null, now = Date.now()): boolean {
  if (!cache || cache.updatedAt <= 0) return true;
  return now - cache.updatedAt > MINE_CACHE_TTL_MS;
}

/* ───────────────────────── 导出 ───────────────────────── */

export interface MyTopicRow {
  topicId: string;
  title: string;
  url: string;
  replies: number;
  lastReply: string;
  groupName: string;
}

export interface MineExportInput {
  doulists: MyDoulist[];
  likes: NoticeEntry[];
  replies: NoticeEntry[];
  dms?: DoumailEntry[];
  publish?: MyTopicRow[];
  reply?: MyTopicRow[];
  /** 各类缓存最后同步时间（毫秒） */
  syncedAt?: Partial<Record<MineTab, number>>;
}

function two(n: number): string {
  return String(n).padStart(2, '0');
}

/** 导出文件名：我的-豆瓣-20261213-2230 */
export function mineExportFilename(ext: 'json' | 'md', now = Date.now()): string {
  const d = new Date(now);
  const stamp = `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}`;
  return `我的-豆瓣-${stamp}.${ext}`;
}

function timeText(at: number, fallback = ''): string {
  if (!at) return fallback || '时间未知';
  const d = new Date(at);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
}

function noticeLine(n: NoticeEntry): string {
  const where = n.topicTitle ? `《${n.topicTitle}》` : n.topicId ? `帖子 ${n.topicId}` : '';
  const floor = n.floor && n.floor > 0 ? ` #${n.floor} 层` : '';
  const excerpt = n.excerpt ? ` —— ${n.excerpt.replace(/\s+/g, ' ').slice(0, 80)}` : '';
  return `- ${n.actorName} ${n.actionText}${where ? ` · ${where}` : ''}${floor}${excerpt} （${timeText(n.at, n.createdAt)}）`;
}

/** 导出用的 Markdown：三段小标题，豆列带 id 与私密标记 */
export function buildMineMarkdown(input: MineExportInput, now = Date.now()): string {
  const lines: string[] = [];
  lines.push('# 我的豆瓣缓存', '');
  lines.push(`导出时间：${timeText(now)}`);
  const synced = input.syncedAt ?? {};
  const tabLabel = (k: MineTab): string =>
    k === 'doulists'
      ? '豆列'
      : k === 'likes'
        ? '获赞'
        : k === 'replies'
          ? '回复'
          : k === 'dm'
            ? '私信'
            : k === 'publish'
              ? '我发的'
              : '我回过的';
  const syncLine = (['doulists', 'likes', 'replies', 'dm', 'publish', 'reply'] as MineTab[])
    .map((k) => `${tabLabel(k)} ${synced[k] ? timeText(synced[k]!) : '未同步'}`)
    .join(' · ');
  lines.push(`数据同步：${syncLine}`, '');

  lines.push(`## 我的豆列（${input.doulists.length}）`, '');
  if (input.doulists.length === 0) lines.push('（空）');
  for (const d of input.doulists) {
    const tag = d.private ? ' 🔒私密' : '';
    const cnt = typeof d.count === 'number' ? ` · ${d.count} 条` : '';
    const upd = d.updatedAt ? ` · ${d.updatedAt}` : '';
    lines.push(`- ${d.name}${tag}${cnt}${upd} — ${d.url}`);
  }
  lines.push('');

  lines.push(`## 获赞（${input.likes.length}）`, '');
  if (input.likes.length === 0) lines.push('（空）');
  for (const n of input.likes) lines.push(noticeLine(n));
  lines.push('');

  lines.push(`## 收到回复（${input.replies.length}）`, '');
  if (input.replies.length === 0) lines.push('（空）');
  for (const n of input.replies) lines.push(noticeLine(n));
  lines.push('');

  const dms = input.dms ?? [];
  lines.push(`## 私信（${dms.length}）`, '');
  if (dms.length === 0) lines.push('（空）');
  for (const d of dms) {
    lines.push(`- ${d.name} — ${d.excerpt.replace(/\s+/g, ' ').slice(0, 80)} （${d.createdAt || timeText(d.at)}）`);
  }
  lines.push('');
  const topicSection = (title: string, rows: MyTopicRow[]): void => {
    lines.push(`## ${title}（${rows.length}）`, '');
    if (rows.length === 0) lines.push('（空）');
    for (const t of rows) {
      lines.push(
        `- ${t.title}${t.groupName ? ` —— ${t.groupName}` : ''}${t.replies > 0 ? ` · ${t.replies} 回复` : ''}${
          t.lastReply ? ` · ${t.lastReply}` : ''
        } — ${t.url}`,
      );
    }
    lines.push('');
  };
  topicSection('我发的帖', input.publish ?? []);
  topicSection('我回过的帖', input.reply ?? []);

  return lines.join('\n');
}

/** 导出用的 JSON：结构稳定，方便外部工具再处理 */
export function buildMineJson(input: MineExportInput, now = Date.now()): string {
  return JSON.stringify(
    {
      exportedAt: now,
      syncedAt: input.syncedAt ?? {},
      doulists: input.doulists,
      likes: input.likes,
      replies: input.replies,
      dms: input.dms ?? [],
      publish: input.publish ?? [],
      reply: input.reply ?? [],
    },
    null,
    2,
  );
}
