import type { ProgressEvent, ProgressStage } from '../shared/types.js';
import type { StorageLike } from './storage.js';

/**
 * 后台任务注册表。
 *
 * 解决的问题（v2 的老毛病）：分析跑在 content script 的 port 上——
 * 面板一关、用户一点页面别处、或者刷新页面，port 断开，后台就把
 * AbortController.abort() 掉了，任务当场死掉。v3 里任务的所有权属于
 * background：
 *
 *  - 面板只是"观察者"，通过 watch port 订阅快照；关掉面板不等于取消
 *  - 只有显式 cancel / pause 才影响任务
 *  - 快照落 chrome.storage.local，Service Worker 被回收后能知道
 *    "上次有几个任务没跑完"（标记 interrupted，而不是假装还在跑）
 *  - 暂停是真的暂停：在每次模型调用前设 checkpoint，暂停时挂起等待，
 *    当前那一次请求跑完后才停下，恢复后继续，不浪费已花掉的 token
 */

export type TaskState =
  | 'queued'
  | 'running'
  | 'paused'
  | 'done'
  | 'error'
  | 'cancelled'
  | 'interrupted';

export const ACTIVE_STATES: readonly TaskState[] = ['queued', 'running', 'paused'];

export interface TaskSnapshot {
  id: string;
  topicId: string;
  url: string;
  title: string;
  groupId: string;
  groupName: string;
  state: TaskState;
  stage: ProgressStage | 'queued';
  message: string;
  percent: number;
  trail: string[];
  startedAt: number;
  updatedAt: number;
  finishedAt?: number;
  error?: string;
  /** 批量分析里的归属 */
  batchId?: string;
  /** 发起分析的标签页：用于设置角标、也用于豆瓣请求走页面上下文 */
  tabId?: number;
  /** 结果只在内存里带一份，落盘不带（历史里已经有了，避免双份占用） */
  payload?: unknown;
}

export interface CreateTaskInput {
  topicId: string;
  url: string;
  title?: string;
  groupId?: string;
  groupName?: string;
  batchId?: string;
  tabId?: number;
}

/** 交给 runner 的控制柄 */
export interface TaskControl {
  id: string;
  signal: AbortSignal;
  /** 暂停语义的落点：每次真正开始下一步（尤其是模型调用）前 await 一次 */
  checkpoint: (label?: string) => Promise<void>;
  progress: (e: ProgressEvent) => void;
  /** 让 UI 立刻看到标题/组名（分析抓取后才知道） */
  describe: (patch: Partial<Pick<TaskSnapshot, 'title' | 'groupId' | 'groupName'>>) => void;
  isCancelled: () => boolean;
}

interface Entry {
  snap: TaskSnapshot;
  payload?: unknown;
  controller?: AbortController;
  paused: boolean;
  waiters: { resolve: () => void; reject: (err: Error) => void }[];
  cancelled: boolean;
  persistTimer?: ReturnType<typeof setTimeout>;
}

export interface TaskRegistryOptions {
  storage: StorageLike;
  now?: () => number;
  /** 落盘节流，测试里可设 0 立刻写 */
  persistDelayMs?: number;
  /** 最多保留多少条历史任务快照 */
  maxTasks?: number;
}

const STORE_KEY = 'tasks';
const DEFAULT_MAX = 30;

function abortError(): Error {
  const err = new Error('任务已取消');
  err.name = 'AbortError';
  return err;
}

export class TaskRegistry {
  private entries = new Map<string, Entry>();
  private listeners = new Set<(snap: TaskSnapshot) => void>();
  private seq = 0;
  private readonly now: () => number;
  private readonly persistDelay: number;
  private readonly maxTasks: number;
  private loaded = false;

  constructor(private readonly opts: TaskRegistryOptions) {
    this.now = opts.now ?? (() => Date.now());
    this.persistDelay = opts.persistDelayMs ?? 800;
    this.maxTasks = opts.maxTasks ?? DEFAULT_MAX;
  }

  // ───────────────────────── 生命周期 ─────────────────────────

  /**
   * 读回落盘快照。上次跑一半就被回收的任务一律标 interrupted——
   * 恢复不了的不能继续显示"进行中"，那是在骗用户。
   */
  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const raw = await this.opts.storage.get([STORE_KEY]);
      const list = raw[STORE_KEY];
      if (!Array.isArray(list)) return;
      for (const item of list) {
        const snap = item as TaskSnapshot;
        if (!snap || typeof snap.id !== 'string' || typeof snap.topicId !== 'string') continue;
        const interrupted =
          ACTIVE_STATES.includes(snap.state) || (snap.state === 'done' && !snap.finishedAt);
        this.entries.set(snap.id, {
          snap: interrupted
            ? {
                ...snap,
                state: 'interrupted',
                message: '任务在后台被浏览器回收了（Service Worker 休眠）。点重试即可，历史不会丢。',
                updatedAt: this.now(),
              }
            : snap,
          paused: false,
          waiters: [],
          cancelled: false,
        });
      }
      if (this.entries.size > 0) this.schedulePersist();
    } catch (err) {
      console.warn('[tasks] 读取任务快照失败', err);
    }
  }

  get isLoaded(): boolean {
    return this.loaded;
  }

  // ───────────────────────── 查询 ─────────────────────────

  list(): TaskSnapshot[] {
    return [...this.entries.values()]
      .map((e) => e.snap)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  get(id: string): TaskSnapshot | undefined {
    return this.entries.get(id)?.snap;
  }

  /** 找这个帖子最近的一条任务（新的优先） */
  findForTopic(topicId: string): TaskSnapshot | undefined {
    const hits = [...this.entries.values()]
      .filter((e) => e.snap.topicId === topicId)
      .sort((a, b) => b.snap.updatedAt - a.snap.updatedAt);
    return hits[0]?.snap;
  }

  activeCount(): number {
    let n = 0;
    for (const e of this.entries.values()) if (ACTIVE_STATES.includes(e.snap.state)) n += 1;
    return n;
  }

  subscribe(fn: (snap: TaskSnapshot) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  // ───────────────────────── 创建 / 状态流转 ─────────────────────────

  /**
   * 同一个帖子已经有活动的任务时直接复用，避免"点两下开了两个分析、
   * 花两倍 token"。
   */
  create(input: CreateTaskInput): { snapshot: TaskSnapshot; reused: boolean } {
    const running = [...this.entries.values()].find(
      (e) => e.snap.topicId === input.topicId && ACTIVE_STATES.includes(e.snap.state),
    );
    if (running) return { snapshot: running.snap, reused: true };

    this.seq += 1;
    const id = `${input.topicId}-${this.now().toString(36)}-${this.seq.toString(36)}`;
    const snap: TaskSnapshot = {
      id,
      topicId: input.topicId,
      url: input.url,
      title: input.title ?? '',
      groupId: input.groupId ?? '',
      groupName: input.groupName ?? '',
      state: 'queued',
      stage: 'queued',
      message: '排队中…',
      percent: 0,
      trail: [],
      startedAt: this.now(),
      updatedAt: this.now(),
      batchId: input.batchId,
      tabId: input.tabId,
    };
    this.entries.set(id, { snap, paused: false, waiters: [], cancelled: false });
    this.emit(snap);
    this.prune();
    this.schedulePersist();
    return { snapshot: snap, reused: false };
  }

  async pause(id: string): Promise<TaskSnapshot | undefined> {
    const entry = this.entries.get(id);
    if (!entry) return undefined;
    if (!ACTIVE_STATES.includes(entry.snap.state)) return entry.snap;
    entry.paused = true;
    entry.snap.state = 'paused';
    entry.snap.message = '已暂停（当前这一步跑完后停下）';
    entry.snap.updatedAt = this.now();
    this.emit(entry.snap);
    this.schedulePersist();
    return entry.snap;
  }

  async resume(id: string): Promise<TaskSnapshot | undefined> {
    const entry = this.entries.get(id);
    if (!entry) return undefined;
    if (entry.snap.state !== 'paused') return entry.snap;
    entry.paused = false;
    entry.snap.state = 'running';
    entry.snap.message = '继续…';
    entry.snap.updatedAt = this.now();
    const waiters = entry.waiters.splice(0);
    for (const w of waiters) w.resolve();
    this.emit(entry.snap);
    this.schedulePersist();
    return entry.snap;
  }

  /**
   * 用户明确中止。注意：这是唯一会让分析真正中断的路径
   * （连同后台回收造成的 interrupted 一起，都是"非正常结束"）。
   */
  async cancel(id: string): Promise<TaskSnapshot | undefined> {
    const entry = this.entries.get(id);
    if (!entry) return undefined;
    entry.cancelled = true;
    entry.paused = false;
    if (ACTIVE_STATES.includes(entry.snap.state)) {
      entry.snap.state = 'cancelled';
      entry.snap.message = '已中止';
      entry.snap.finishedAt = this.now();
      entry.snap.updatedAt = this.now();
    }
    const waiters = entry.waiters.splice(0);
    for (const w of waiters) w.reject(abortError());
    try {
      entry.controller?.abort();
    } catch {
      /* ignore */
    }
    this.emit(entry.snap);
    this.schedulePersist();
    return entry.snap;
  }

  async clearFinished(): Promise<void> {
    for (const [id, entry] of [...this.entries]) {
      if (!ACTIVE_STATES.includes(entry.snap.state)) this.entries.delete(id);
    }
    this.emitAll();
    this.schedulePersist();
  }

  // ───────────────────────── 执行 ─────────────────────────

  /**
   * 在任务作用域内跑一段逻辑。runner 只看到 TaskControl，
   * 不知道面板是否存在——这正是"关窗口不中断"的关键。
   */
  async run(
    id: string,
    runner: (ctl: TaskControl) => Promise<unknown>,
  ): Promise<TaskSnapshot | undefined> {
    const entry = this.entries.get(id);
    if (!entry) return undefined;
    if (entry.snap.state !== 'queued' && entry.snap.state !== 'interrupted') return entry.snap;
    if (entry.snap.state === 'interrupted') {
      // 重试：重置进度，重新开跑
      entry.snap.percent = 0;
      entry.snap.trail = [];
      entry.snap.error = undefined;
      entry.snap.finishedAt = undefined;
    }

    entry.controller = new AbortController();
    entry.cancelled = false;
    entry.paused = false;
    entry.snap.state = 'running';
    entry.snap.message = '准备中…';
    entry.snap.stage = 'fetch-topic';
    entry.snap.startedAt = this.now();
    entry.snap.updatedAt = this.now();
    this.emit(entry.snap);

    const ctl: TaskControl = {
      id,
      signal: entry.controller.signal,
      checkpoint: (label?: string) => this.checkpoint(entry, label),
      progress: (e: ProgressEvent) => {
        if (entry.cancelled) return;
        entry.snap.stage = e.stage;
        entry.snap.message = e.message;
        if (typeof e.percent === 'number') entry.snap.percent = e.percent;
        if (e.message) {
          const trail = entry.snap.trail;
          const last = trail[trail.length - 1];
          if (last !== e.message) {
            if (last && last.startsWith('合并中…已生成') && e.message.startsWith('合并中…已生成')) {
              trail[trail.length - 1] = e.message;
            } else {
              trail.push(e.message);
              if (trail.length > 40) trail.shift();
            }
          }
        }
        entry.snap.updatedAt = this.now();
        this.emit(entry.snap);
        this.schedulePersist();
      },
      describe: (patch) => {
        if (patch.title) entry.snap.title = patch.title;
        if (patch.groupId) entry.snap.groupId = patch.groupId;
        if (patch.groupName) entry.snap.groupName = patch.groupName;
        entry.snap.updatedAt = this.now();
        this.emit(entry.snap);
      },
      isCancelled: () => entry.cancelled || entry.controller?.signal.aborted === true,
    };

    try {
      const payload = await runner(ctl);
      if (entry.cancelled) {
        return entry.snap;
      }
      entry.payload = payload;
      entry.snap.payload = payload;
      entry.snap.state = 'done';
      entry.snap.stage = 'done';
      entry.snap.message = '完成';
      entry.snap.percent = 100;
      entry.snap.finishedAt = this.now();
      entry.snap.updatedAt = this.now();
    } catch (err) {
      const wasPaused = entry.paused;
      if (entry.cancelled) {
        entry.snap.state = 'cancelled';
        entry.snap.message = '已中止';
      } else if (wasPaused) {
        // 暂停期间出错（比如 SW 被回收）：保留 paused，让用户看到"停下了"而不是"失败了"
        entry.snap.state = 'paused';
      } else {
        entry.snap.state = 'error';
        entry.snap.message = err instanceof Error ? err.message : String(err);
        entry.snap.error = entry.snap.message;
      }
      entry.snap.finishedAt = this.now();
      entry.snap.updatedAt = this.now();
    } finally {
      entry.controller = undefined;
      this.emit(entry.snap);
      this.schedulePersist();
    }
    return entry.snap;
  }

  async update(id: string, patch: Partial<TaskSnapshot>): Promise<TaskSnapshot | undefined> {
    const entry = this.entries.get(id);
    if (!entry) return undefined;
    Object.assign(entry.snap, patch, { updatedAt: this.now() });
    this.emit(entry.snap);
    this.schedulePersist();
    return entry.snap;
  }

  // ───────────────────────── 内部 ─────────────────────────

  private checkpoint(entry: Entry, label?: string): Promise<void> {
    if (entry.cancelled || entry.controller?.signal.aborted) return Promise.reject(abortError());
    if (!entry.paused) return Promise.resolve();
    if (label) {
      entry.snap.message = `已暂停（${label}完成后停下）`;
    }
    return new Promise<void>((resolve, reject) => {
      entry.waiters.push({ resolve, reject });
    });
  }

  private emit(snap: TaskSnapshot): void {
    for (const fn of this.listeners) {
      try {
        fn(snap);
      } catch (err) {
        console.warn('[tasks] 监听器异常', err);
      }
    }
  }

  private emitAll(): void {
    for (const entry of this.entries.values()) this.emit(entry.snap);
  }

  private prune(): void {
    const finished = [...this.entries.values()]
      .filter((e) => !ACTIVE_STATES.includes(e.snap.state))
      .sort((a, b) => b.snap.updatedAt - a.snap.updatedAt);
    const keep = new Set(finished.slice(0, this.maxTasks).map((e) => e.snap.id));
    for (const [id, entry] of [...this.entries]) {
      if (ACTIVE_STATES.includes(entry.snap.state)) continue;
      if (!keep.has(id)) this.entries.delete(id);
    }
  }

  private schedulePersist(): void {
    const any = [...this.entries.values()].find((e) => e.snap.id);
    if (!any) return;
    if (this.persistDelay <= 0) {
      void this.persistNow();
      return;
    }
    if (this.persistTimer) return;
    this.persistTimer = setTimeout(() => {
      this.persistTimer = undefined;
      void this.persistNow();
    }, this.persistDelay);
  }

  private persistTimer?: ReturnType<typeof setTimeout>;

  /** 落盘时不带 payload（历史里已有结果），只留轻量快照 */
  private async persistNow(): Promise<void> {
    const list = this.list().map((snap) => {
      const { payload: _payload, ...rest } = snap;
      return rest;
    });
    try {
      await this.opts.storage.set({ [STORE_KEY]: list });
    } catch (err) {
      console.warn('[tasks] 落盘失败', err);
    }
  }

  /** 测试用：立刻落盘并返回快照 */
  async flush(): Promise<TaskSnapshot[]> {
    await this.persistNow();
    return this.list();
  }
}
