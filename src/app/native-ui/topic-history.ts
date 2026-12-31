/**
 * 「最近看过」：一周内进过的帖子。
 *
 * 只存本地（localStorage），不上传；进楼时顺手记一条，
 * 数据都是页面里已经解析好的，不额外发请求。
 *
 * 每条记下「读到第几层」，点历史条目时带上 `da_floor`，
 * 进楼后直接停回上次那一层——不用先跳回顶部再往下找。
 */

export interface TopicHistoryEntry {
  topicId: string;
  title: string;
  groupName: string;
  groupUrl: string;
  /** 豆瓣小组帖访问参数 _spm_id（部分小组缺它会被豆瓣拒访） */
  spmId?: string;
  /** 进入时间（毫秒） */
  at: number;
  /** 上次读到的楼层（0 = 没记录） */
  lastFloor: number;
}

const KEY = 'da_topic_history_v1';
/** 只留一周 */
export const HISTORY_TTL_MS = 7 * 24 * 3600_000;
/** 最多记这么多条，防止 localStorage 越滚越大 */
export const HISTORY_MAX = 200;

function storage(): Storage | null {
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

function parse(raw: unknown): TopicHistoryEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const topicId = typeof r['topicId'] === 'string' ? r['topicId'] : '';
  if (!topicId) return null;
  const spmId = typeof r['spmId'] === 'string' ? r['spmId'].trim() : '';
  return {
    topicId,
    title: typeof r['title'] === 'string' ? r['title'] : '',
    groupName: typeof r['groupName'] === 'string' ? r['groupName'] : '',
    groupUrl: typeof r['groupUrl'] === 'string' ? r['groupUrl'] : '',
    ...(spmId ? { spmId } : {}),
    at: Number(r['at']) || 0,
    lastFloor: Math.max(0, Number(r['lastFloor']) || 0),
  };
}

export function loadTopicHistory(): TopicHistoryEntry[] {
  const s = storage();
  if (!s) return [];
  try {
    const raw = s.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const out: TopicHistoryEntry[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      const entry = parse(item);
      if (!entry || seen.has(entry.topicId)) continue;
      seen.add(entry.topicId);
      out.push(entry);
    }
    return out.sort((a, b) => b.at - a.at);
  } catch {
    return [];
  }
}

function persist(list: TopicHistoryEntry[]): void {
  const s = storage();
  if (!s) return;
  try {
    s.setItem(KEY, JSON.stringify(list.slice(0, HISTORY_MAX)));
  } catch {
    /* 存不下就算了，不影响读帖 */
  }
}

/** 进楼时登记（同楼只保留最近一次，标题/组名以最新为准） */
export function recordTopicVisit(
  entry: Omit<TopicHistoryEntry, 'at'> & { at?: number },
  now = Date.now(),
): void {
  if (!entry.topicId) return;
  const prevAll = loadTopicHistory();
  const existing = prevAll.find((x) => x.topicId === entry.topicId);
  const spmId = (entry.spmId || existing?.spmId || '').trim();
  const list = prevAll.filter((x) => x.topicId !== entry.topicId);
  list.unshift({
    topicId: entry.topicId,
    title: entry.title,
    groupName: entry.groupName,
    groupUrl: entry.groupUrl,
    ...(spmId ? { spmId } : {}),
    at: entry.at ?? now,
    lastFloor: Math.max(0, entry.lastFloor || 0),
  });
  persist(list);
}

/** 退出/离开时更新「读到第几层」，不改变进入时间 */
export function updateHistoryFloor(topicId: string, floor: number): void {
  if (!topicId || floor <= 0) return;
  const list = loadTopicHistory();
  const hit = list.find((x) => x.topicId === topicId);
  if (!hit || hit.lastFloor === floor) return;
  hit.lastFloor = floor;
  persist(list);
}

/** 一周内的记录，按时间倒序 */
export function recentTopics(now = Date.now(), limit = HISTORY_MAX): TopicHistoryEntry[] {
  return loadTopicHistory()
    .filter((x) => x.at > 0 && now - x.at <= HISTORY_TTL_MS)
    .slice(0, limit);
}

export function clearTopicHistory(): void {
  try {
    storage()?.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** 「3 小时前」这种相对时间 */
export function formatAgo(at: number, now: number): string {
  const sec = Math.max(0, Math.round((now - at) / 1000));
  if (sec < 60) return '刚刚';
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} 分钟前`;
  const hour = Math.round(min / 60);
  if (hour < 24) return `${hour} 小时前`;
  const day = Math.round(hour / 24);
  return `${day} 天前`;
}

/** 历史条目的跳转地址：带上楼层，进楼后直接回到上次读到的地方 */
export function historyUrl(entry: TopicHistoryEntry): string {
  const base = `https://www.douban.com/group/topic/${encodeURIComponent(entry.topicId)}/`;
  const withSpm = entry.spmId ? `${base}?_spm_id=${encodeURIComponent(entry.spmId)}` : base;
  // 放进 URL hash 而不是 query：避免把自定义参数发给豆瓣服务器
  return entry.lastFloor > 0 ? `${withSpm}#da_floor=${entry.lastFloor}` : withSpm;
}
