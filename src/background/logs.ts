import type { StorageLike } from './storage.js';
import { matchesSearch, type AbbrMap } from '../shared/pinyin.js';

/**
 * 分析日志。
 *
 * v2 有一个 📊 日志面板，但日志只有 background 内部能看，且按月分 key
 * 之后没有清理策略（`analysisLog_` 前缀会一直堆）。
 * 这里按月落 key，最多留 4 个月、每月 300 条，并提供搜索/清空。
 */

export type LogLevel = 'info' | 'warn' | 'error';

export interface LogEntry {
  id: string;
  time: number;
  level: LogLevel;
  /** 分析阶段，如 fetch-comments / map / reduce */
  step: string;
  topicId?: string;
  title?: string;
  detail?: string;
}

export interface LogDeps {
  storage: StorageLike;
  now?: () => number;
  /** 每月保留条数 */
  perMonth?: number;
  /** 保留月数 */
  keepMonths?: number;
}

const PREFIX = 'analysisLog_';
const DEFAULT_PER_MONTH = 300;
const DEFAULT_KEEP_MONTHS = 4;

/** 每个存储实例在同一自然月只做一次跨月清理，避免每次写日志都触发 storage.get(null) 全库扫描 */
const lastPrunedStamp = new WeakMap<StorageLike, string>();
/** 同一存储实例的写队列串行化，防止高并发异步日志读-改-写互相覆盖 */
const writeQueues = new WeakMap<StorageLike, Promise<void>>();

function monthKey(ts: number): string {
  return `${PREFIX}${new Date(ts).toISOString().slice(0, 7)}`;
}

export function logKeyFor(ts: number): string {
  return monthKey(ts);
}

export async function appendLog(
  deps: LogDeps,
  entry: Omit<LogEntry, 'id' | 'time'> & { time?: number },
): Promise<LogEntry> {
  const now = deps.now ?? (() => Date.now());
  const time = entry.time ?? now();
  const item: LogEntry = {
    id: `${time.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    time,
    level: entry.level,
    step: entry.step,
    topicId: entry.topicId,
    title: entry.title,
    detail: entry.detail,
  };
  const key = monthKey(time);
  const keep = deps.keepMonths ?? DEFAULT_KEEP_MONTHS;
  const pruneStamp = `${key}:${keep}`;
  const prev = writeQueues.get(deps.storage) ?? Promise.resolve();
  const task = prev.then(async () => {
    try {
      const raw = await deps.storage.get([key]);
      const list = Array.isArray(raw[key]) ? [...(raw[key] as LogEntry[])] : [];
      list.push(item);
      const cap = deps.perMonth ?? DEFAULT_PER_MONTH;
      while (list.length > cap) list.shift();
      await deps.storage.set({ [key]: list });
      if (lastPrunedStamp.get(deps.storage) !== pruneStamp) {
        await pruneOldMonths(deps, time);
        lastPrunedStamp.set(deps.storage, pruneStamp);
      }
    } catch (err) {
      console.warn('[logs] 写入失败', err);
    }
  });
  writeQueues.set(deps.storage, task);
  await task;
  return item;
}

async function pruneOldMonths(deps: LogDeps, now: number): Promise<void> {
  const keep = deps.keepMonths ?? DEFAULT_KEEP_MONTHS;
  const raw = await deps.storage.get(null);
  const stale: string[] = [];
  for (const key of Object.keys(raw)) {
    if (!key.startsWith(PREFIX)) continue;
    const stamp = `${key.slice(PREFIX.length)}-01T00:00:00Z`;
    const ts = Date.parse(stamp);
    if (Number.isNaN(ts)) continue;
    const months = (now - ts) / (30 * 864_000_00);
    if (months > keep) stale.push(key);
  }
  if (stale.length === 0) return;
  // storage 没有 remove，只能置空
  const patch: Record<string, unknown> = {};
  for (const key of stale) patch[key] = [];
  await deps.storage.set(patch);
}

export async function readLogs(deps: LogDeps, limit = 200): Promise<LogEntry[]> {
  const raw = await deps.storage.get(null);
  const out: LogEntry[] = [];
  for (const [key, value] of Object.entries(raw)) {
    if (!key.startsWith(PREFIX)) continue;
    if (!Array.isArray(value)) continue;
    for (const item of value as LogEntry[]) {
      if (item && typeof item.time === 'number') out.push(item);
    }
  }
  return out.sort((a, b) => b.time - a.time).slice(0, limit);
}

export async function clearLogs(deps: LogDeps): Promise<number> {
  const raw = await deps.storage.get(null);
  const patch: Record<string, unknown> = {};
  let n = 0;
  for (const [key, value] of Object.entries(raw)) {
    if (!key.startsWith(PREFIX)) continue;
    if (Array.isArray(value)) n += value.length;
    patch[key] = [];
  }
  if (Object.keys(patch).length > 0) await deps.storage.set(patch);
  return n;
}

/** 日志搜索：支持中文直接匹配、拼音首字母（zj → 张杰），也支持按等级筛 */
export function filterLogs(
  logs: LogEntry[],
  query: string,
  opts: { level?: LogLevel | 'all'; abbr?: AbbrMap } = {},
): LogEntry[] {
  const level = opts.level ?? 'all';
  const q = query.trim();
  return logs.filter((log) => {
    if (level !== 'all' && log.level !== level) return false;
    if (!q) return true;
    const haystack = [log.step, log.title ?? '', log.topicId ?? '', log.detail ?? ''].join(' ');
    if (matchesSearch(haystack, q, opts.abbr)) return true;
    // 等级也能搜（"error" / "警告"）
    const levelWord =
      log.level === 'error' ? 'error 错误 失败' : log.level === 'warn' ? 'warn 警告' : 'info 信息';
    return matchesSearch(levelWord, q, opts.abbr);
  });
}
