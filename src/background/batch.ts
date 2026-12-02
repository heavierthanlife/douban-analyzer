import type { StorageLike } from './storage.js';

/**
 * 批量分析。
 *
 * v2 的做法是"后台给每个线程开一个隐藏标签页，再往标签页里发 triggerAnalysis"，
 * 一个帖子一个 tab，慢、吵、而且会被豆瓣的反爬页面拦住。
 *
 * v3 不需要开 tab：当前这个小组页的 content script 已经能带着登录态
 * 代发 douban 请求（douban:fetch），后台直接把整批帖子跑完即可。
 * 这个文件只负责"编排"——谁先谁后、暂停/继续/停止、失败怎么记——
 * 真正的单帖分析由调用方注入，方便单测。
 */

export interface BatchThread {
  topicId: string;
  url: string;
  title: string;
  /** 列表页显示的回复数（可能含已删，只用于判新旧） */
  replies: number;
  lastReply?: string;
}

export type BatchItemState = 'pending' | 'running' | 'done' | 'skipped' | 'failed';

export interface BatchItem extends BatchThread {
  state: BatchItemState;
  /** 上次分析时的楼层数，null = 从没分析过 */
  prevTotal: number | null;
  /** replies - prevTotal，>0 表示有新回复 */
  diff: number;
  error?: string;
  /** 分析完成后的真实楼层数 */
  total?: number;
}

export type BatchPhase = 'idle' | 'running' | 'paused' | 'stopped' | 'done';

export interface BatchSnapshot {
  /** 当前帖子开始时间：面板用它显示"已用时"，卡住时一眼能看出来 */
  currentSince?: number;
  id: string;
  groupId: string;
  groupName: string;
  phase: BatchPhase;
  items: BatchItem[];
  cursor: number;
  doneCount: number;
  failedCount: number;
  skippedCount: number;
  message: string;
  startedAt: number;
  updatedAt: number;
  finishedAt?: number;
  /** 刚失败的 url，供"重试失败项" */
  failedUrls: string[];
}

export interface BatchItemResult {
  ok: boolean;
  error?: string;
  total?: number;
  /** 这一帖不值得/无法分析（0 回复、已关闭、无权限），跳过而不是失败 */
  skipped?: boolean;
}

export interface BatchDeps {
  storage: StorageLike;
  /** 单帖最长允许时间；超过就中止这一帖、记为失败并继续下一个 */
  itemTimeoutMs?: number;
  /** 分析单个帖子；实现方负责把异常收进 ok:false */
  runOne: (
    thread: BatchThread,
    ctx: { batchId: string; signal: AbortSignal },
  ) => Promise<BatchItemResult>;
  now?: () => number;
  /** 每完成一个回调一次（用于日志/通知） */
  onItemDone?: (item: BatchItem, snap: BatchSnapshot) => void;
}

const STORE_KEY = 'batchState';

export interface BatchPlan {
  fresh: BatchItem[];
  changed: BatchItem[];
  unchanged: BatchItem[];
  /** 列表里显示 0 回复的：多半是刚发还没人回、或被站方关闭，直接跳过 */
  empty: BatchItem[];
}

/**
 * 把"列表页的帖子"和"已有历史"对上，分出三类：
 * 没分析过的 / 有新回复的 / 回复数没变的。
 * 纯函数，方便测。
 */
export function planBatch(
  threads: BatchThread[],
  historyTotals: Map<string, number>,
): BatchPlan {
  const fresh: BatchItem[] = [];
  const changed: BatchItem[] = [];
  const unchanged: BatchItem[] = [];
  const empty: BatchItem[] = [];
  const seen = new Set<string>();
  for (const t of threads) {
    if (!t.topicId || seen.has(t.topicId)) continue;
    seen.add(t.topicId);
    const prev = historyTotals.get(t.topicId);
    const prevTotal = typeof prev === 'number' ? prev : null;
    const diff = prevTotal === null ? 0 : Math.max(0, Math.round(t.replies) - prevTotal);
    const item: BatchItem = {
      ...t,
      state: 'pending',
      prevTotal,
      diff,
    };
    if (Math.round(t.replies) <= 0) empty.push(item);
    else if (prevTotal === null) fresh.push(item);
    else if (diff > 0) changed.push(item);
    else unchanged.push(item);
  }
  return { fresh, changed, unchanged, empty };
}

export class BatchRunner {
  private snap: BatchSnapshot | null = null;
  private controller: AbortController | null = null;
  private listeners = new Set<(s: BatchSnapshot) => void>();
  private stopped = false;
  private paused = false;
  private waiters: { resolve: () => void; reject: (e: Error) => void }[] = [];
  private readonly now: () => number;
  private readonly itemTimeoutMs: number;

  constructor(private readonly deps: BatchDeps) {
    this.itemTimeoutMs = deps.itemTimeoutMs && deps.itemTimeoutMs > 0 ? deps.itemTimeoutMs : 15 * 60_000;
    this.now = deps.now ?? (() => Date.now());
  }

  snapshot(): BatchSnapshot | null {
    return this.snap;
  }

  subscribe(fn: (s: BatchSnapshot) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** 从存储恢复：上次没跑完的一律标记 stopped，不谎报还在跑 */
  async restore(): Promise<BatchSnapshot | null> {
    try {
      const raw = await this.deps.storage.get([STORE_KEY]);
      const snap = raw[STORE_KEY] as BatchSnapshot | undefined;
      if (!snap || typeof snap.id !== 'string') return null;
      if (snap.phase === 'running' || snap.phase === 'paused') {
        snap.phase = 'stopped';
        snap.message = '批量任务被浏览器回收了（Service Worker 休眠）。已完成的帖子都在历史里，可以重试未完成的。';
        // running/pending/failed 都算"没跑完"，重试时都要补
        snap.failedUrls = snap.items
          .filter((i) => i.state === 'pending' || i.state === 'failed' || i.state === 'running')
          .map((i) => i.url);
      }
      this.snap = snap;
      return snap;
    } catch (err) {
      console.warn('[batch] 恢复失败', err);
      return null;
    }
  }

  /**
   * 开始一批。items 由调用方决定（通常是 fresh + 用户勾选要重分析的 changed）。
   */
  async start(input: {
    groupId: string;
    groupName: string;
    items: BatchItem[];
    resume?: boolean;
  }): Promise<BatchSnapshot> {
    const items = input.resume && this.snap
      ? this.snap.items.map((i) =>
          i.state === 'running' ? { ...i, state: 'pending' as BatchItemState } : i,
        )
      : input.items;
    this.snap = {
      id: `${this.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      groupId: input.groupId,
      groupName: input.groupName,
      phase: 'running',
      items,
      cursor: items.findIndex((i) => i.state === 'pending'),
      doneCount: items.filter((i) => i.state === 'done').length,
      failedCount: 0,
      skippedCount: items.filter((i) => i.state === 'skipped').length,
      message: `开始分析 ${items.filter((i) => i.state === 'pending').length} 个帖子…`,
      startedAt: this.now(),
      updatedAt: this.now(),
      failedUrls: [],
    };
    this.controller = new AbortController();
    this.stopped = false;
    this.paused = false;
    this.emit();
    // 关键：loop 自己兜住所有异常。以前它 reject 后没有任何人接，
    // 批量就会永远停在"正在分析 N"，用户看到的就是"卡住不动"。
    void this.loop().catch((err) => this.fail(err));
    return this.snap;
  }

  /** 只把失败的补跑一遍 */
  async retryFailed(): Promise<BatchSnapshot | null> {
    if (!this.snap) return null;
    const items = this.snap.items.map((i) =>
      i.state === 'failed' || i.state === 'pending' ? { ...i, state: 'pending' as BatchItemState } : i,
    );
    return this.start({
      groupId: this.snap.groupId,
      groupName: this.snap.groupName,
      items,
    });
  }

  pause(): BatchSnapshot | null {
    if (!this.snap || this.snap.phase !== 'running') return this.snap;
    this.paused = true;
    this.snap.phase = 'paused';
    this.snap.message = '已暂停（当前帖子跑完后停下）';
    this.emit();
    return this.snap;
  }

  resume(): BatchSnapshot | null {
    if (!this.snap || this.snap.phase !== 'paused') return this.snap;
    this.paused = false;
    this.snap.phase = 'running';
    this.snap.message = '继续…';
    for (const w of this.waiters.splice(0)) w.resolve();
    this.emit();
    return this.snap;
  }

  stop(): BatchSnapshot | null {
    if (!this.snap) return null;
    this.stopped = true;
    this.paused = false;
    if (this.snap.phase !== 'done') {
      this.snap.phase = 'stopped';
      this.snap.message = '已停止（已完成的帖子都在历史里）';
      this.snap.finishedAt = this.now();
    }
    for (const w of this.waiters.splice(0)) w.reject(new Error('批量任务已停止'));
    try {
      this.controller?.abort();
    } catch {
      /* ignore */
    }
    this.emit();
    return this.snap;
  }

  // ───────────────────────── 内部 ─────────────────────────

  private async loop(): Promise<void> {
    const snap = this.snap;
    if (!snap) return;
    for (let i = 0; i < snap.items.length; i++) {
      if (this.stopped) return;
      const item = snap.items[i];
      if (!item) continue;
      if (item.state === 'done' || item.state === 'skipped') continue;
      try {
        await this.waitIfPaused();
      } catch (err) {
        if (this.stopped) return;
        throw err;
      }
      if (this.stopped) return;

      item.state = 'running';
      snap.cursor = i;
      snap.currentSince = this.now();
      snap.message = `正在分析 ${i + 1}/${snap.items.length}：${item.title}`;
      this.emit();

      const itemController = new AbortController();
      const signals = [this.controller?.signal, itemController.signal].filter(
        (x): x is AbortSignal => Boolean(x),
      );
      const signal =
        signals.length > 1 && typeof AbortSignal.any === 'function'
          ? AbortSignal.any(signals)
          : (signals[0] ?? new AbortController().signal);

      let timedOut = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      // 双保险：既 abort（真取消网络请求），也 race（底层不理会 signal 也能结束等待）
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          timedOut = true;
          try {
            itemController.abort();
          } catch {
            /* ignore */
          }
          reject(
            new Error(
              `这一帖超过 ${Math.round(this.itemTimeoutMs / 60_000)} 分钟没有结果，已跳过（不影响后面的帖子）`,
            ),
          );
        }, this.itemTimeoutMs);
      });

      try {
        const res = await Promise.race([
          this.deps.runOne(item, { batchId: snap.id, signal }),
          timeoutPromise,
        ]);
        if (res.ok) {
          item.state = 'done';
          item.total = res.total;
          snap.doneCount += 1;
        } else if (res.skipped) {
          item.state = 'skipped';
          item.error = res.error ?? '已跳过';
          snap.skippedCount += 1;
        } else {
          item.state = 'failed';
          item.error = res.error ?? '未知错误';
          snap.failedCount += 1;
          snap.failedUrls.push(item.url);
        }
      } catch (err) {
        item.state = 'failed';
        item.error = timedOut
          ? `这一帖超过 ${Math.round(this.itemTimeoutMs / 60_000)} 分钟没有结果，已跳过（不影响后面的帖子）`
          : err instanceof Error
            ? err.message
            : String(err);
        snap.failedCount += 1;
        snap.failedUrls.push(item.url);
      } finally {
        if (timer) clearTimeout(timer);
      }
      snap.currentSince = undefined;
      snap.updatedAt = this.now();
      this.emit();
      try {
        this.deps.onItemDone?.(item, snap);
      } catch {
        /* 回调异常不影响批量 */
      }
      await this.persist();
    }

    if (this.stopped) return;
    snap.phase = 'done';
    snap.finishedAt = this.now();
    snap.currentSince = undefined;
    snap.message = `全部完成：成功 ${snap.doneCount} · 失败 ${snap.failedCount} · 跳过 ${snap.skippedCount}`;
    snap.updatedAt = this.now();
    this.emit();
    await this.persist();
  }

  /** loop 意外抛错时的兜底：把状态从"运行中"改成"已中断"，绝不静默卡死 */
  private fail(err: unknown): void {
    const snap = this.snap;
    if (!snap) return;
    snap.phase = 'stopped';
    snap.message = `批量中断：${err instanceof Error ? err.message : String(err)}`;
    snap.currentSince = undefined;
    snap.finishedAt = this.now();
    snap.updatedAt = this.now();
    this.emit();
    void this.persist();
  }

  /** storage 可能同步抛错（配额/序列化），落盘失败绝不能把循环带死 */
  private persist(): Promise<void> {
    const snap = this.snap;
    if (!snap) return Promise.resolve();
    try {
      return Promise.resolve(this.deps.storage.set({ [STORE_KEY]: snap })).catch(() => undefined);
    } catch {
      return Promise.resolve();
    }
  }

  private waitIfPaused(): Promise<void> {
    if (!this.paused) return Promise.resolve();
    return new Promise<void>((resolve, reject) => {
      this.waiters.push({ resolve, reject });
    });
  }

  private emit(): void {
    if (!this.snap) return;
    for (const fn of this.listeners) {
      try {
        fn(this.snap);
      } catch (err) {
        console.warn('[batch] 监听器异常', err);
      }
    }
  }
}
