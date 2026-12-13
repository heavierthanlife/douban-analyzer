/**
 * 楼列表的「已读 / 未读 / 有新回复」标记。
 *
 * 只在本地记「这栋楼我上次看到多少条回复」，下次列表里拿当前回复数一比就知道状态，
 * 不依赖服务端，也不需要把整座楼读一遍。数据量很小（每楼一条），按最近打开时间做 LRU。
 */

export interface TopicReadRecord {
  /** 上次看到的最大楼层号（或列表上的回复数；不一致时取较大值，偏向已读） */
  seenReplies: number;
  /** 上次打开/离开时间 */
  at: number;
}

export type TopicReadState = Record<string, TopicReadRecord>;

export interface TopicReadSummary {
  kind: 'unread' | 'read' | 'updated';
  /** 新增回复数（仅 kind === 'updated' 有意义） */
  fresh: number;
}

const KEY = 'da_topic_reads_v1';
const MAX_ENTRIES = 800;

function safeStorage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadTopicReads(): TopicReadState {
  const s = safeStorage();
  if (!s) return {};
  try {
    const raw = s.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: TopicReadState = {};
    for (const [tid, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!tid || !value || typeof value !== 'object') continue;
      const rec = value as Record<string, unknown>;
      const seenReplies = Math.max(0, Number(rec['seenReplies']) || 0);
      const at = Math.max(0, Number(rec['at']) || 0);
      out[tid] = { seenReplies, at };
    }
    return out;
  } catch {
    return {};
  }
}

function persist(state: TopicReadState): void {
  const s = safeStorage();
  if (!s) return;
  try {
    s.setItem(KEY, JSON.stringify(state));
  } catch {
    /* 配额满就算了：标记只是辅助信息，不能影响浏览 */
  }
}

/** 打开或离开某楼时记一笔（取历史记录与当前楼层号/回复数的较大值，只进不退） */
export function markTopicRead(
  topicId: string,
  replies: number,
  at = Date.now(),
  state?: TopicReadState,
): TopicReadState {
  if (!topicId) return state ?? loadTopicReads();
  const base = state ?? loadTopicReads();
  const normalized = Math.max(0, Math.round(replies) || 0);
  const prev = base[topicId]?.seenReplies ?? 0;
  const next: TopicReadState = {
    ...base,
    [topicId]: { seenReplies: Math.max(prev, normalized), at },
  };
  const ids = Object.keys(next);
  if (ids.length > MAX_ENTRIES) {
    ids
      .sort((a, b) => (next[a]?.at ?? 0) - (next[b]?.at ?? 0))
      .slice(0, ids.length - MAX_ENTRIES)
      .forEach((id) => delete next[id]);
  }
  persist(next);
  return next;
}

/** 纯函数：给定上次记录与当前回复数，算出标记 */
export function classifyReadState(record: TopicReadRecord | undefined, replies: number): TopicReadSummary {
  const now = Math.max(0, Math.round(replies) || 0);
  if (!record) return { kind: 'unread', fresh: 0 };
  const fresh = now - record.seenReplies;
  if (fresh > 0) return { kind: 'updated', fresh };
  return { kind: 'read', fresh: 0 };
}

export function clearTopicReads(): void {
  const s = safeStorage();
  if (!s) return;
  try {
    s.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
