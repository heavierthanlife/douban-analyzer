/**
 * 每日自动备份。
 *
 * 约束：service worker 里**没有** `URL.createObjectURL` / `Blob`
 * （MV3 的 SW 不是 Window 环境），所以这里用
 * `data:text/html;charset=utf-8,` + `encodeURIComponent(html)` 直接交给
 * `chrome.downloads.download`。
 *
 * 节流用 storage 里的 `lastAutoExport`，失败不写回，下一次调用会自然重试。
 */

import { autoBackupFilename, buildHistoryHtml } from '../shared/export-html.js';
import type { HistoryStore } from './history.js';
import type { StorageLike } from './storage.js';

export interface BackupDeps {
  history: HistoryStore;
  storage: StorageLike;
  /** chrome.downloads.download 的注入版（测试用），签名与 Chrome 一致 */
  download: (options: { url: string; filename: string; saveAs?: boolean }) => Promise<number>;
  now?: () => number;
  /** 忽略 24h 节流（手动触发备份时用） */
  force?: boolean;
}

export interface BackupResult {
  ok: boolean;
  skipped?: string;
  count?: number;
  filename?: string;
}

const LAST_AUTO_EXPORT = 'lastAutoExport';
const LAST_EXPORT_TIME = 'lastExportTime';
const DAY_MS = 24 * 60 * 60 * 1000;
/** 备份取全量；各实现内部按 limit 截断，这里给一个足够大的上限 */
const MAX_ENTRIES = 100_000;
const DATA_URL_PREFIX = 'data:text/html;charset=utf-8,';

/** 模块级 in-flight 锁：并发的自动备份只跑一次 */
let inFlight: Promise<BackupResult> | null = null;

function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

async function runBackup(deps: BackupDeps): Promise<BackupResult> {
  try {
    const rawNow = typeof deps.now === 'function' ? deps.now() : Date.now();
    const now = Number.isFinite(rawNow) ? rawNow : Date.now();

    if (deps.force !== true) {
      const stored = await deps.storage.get(LAST_AUTO_EXPORT);
      const last = stored[LAST_AUTO_EXPORT];
      if (typeof last === 'number' && Number.isFinite(last) && last > 0 && now - last < DAY_MS) {
        return { ok: true, skipped: '最近 24 小时内已备份' };
      }
    }

    const entries = await deps.history.list(MAX_ENTRIES);
    if (entries.length === 0) {
      return { ok: false, skipped: '没有历史记录' };
    }

    const html = buildHistoryHtml(entries, { autoBackup: true, now });
    const filename = autoBackupFilename(now);
    const url = `${DATA_URL_PREFIX}${encodeURIComponent(html)}`;

    await deps.download({ url, filename, saveAs: false });
    await deps.storage.set({ [LAST_AUTO_EXPORT]: now, [LAST_EXPORT_TIME]: now });

    return { ok: true, count: entries.length, filename };
  } catch (err) {
    // 任何异常都吞掉：自动备份绝不能把 service worker 带崩
    return { ok: false, skipped: `备份失败: ${errorMessage(err)}` };
  }
}

/** 每天最多一次，静默备份到下载目录；任何异常都吞掉并返回 {ok:false}，绝不抛 */
export function maybeAutoBackup(deps: BackupDeps): Promise<BackupResult> {
  if (inFlight) return inFlight;
  const task = runBackup(deps);
  inFlight = task;
  // 用 then 而不是 finally，保证回调不会改变返回结果；runBackup 自身不会 reject
  void task.then(
    () => {
      inFlight = null;
    },
    () => {
      inFlight = null;
    },
  );
  return task;
}
