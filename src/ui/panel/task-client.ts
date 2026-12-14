import type { TaskSnapshot } from '../../background/tasks.js';
import type { BatchSnapshot } from '../../background/batch.js';
import type { AnalyzePayload } from './render.js';

/**
 * 面板与后台任务之间的"观察者"通道。
 *
 * 为什么不用一次性的 runtime.sendMessage：进度要实时推。为什么不用
 * 普通 port 直接当任务通道：port 断开（关面板、刷新、切页面）会被误当
 * 成取消。所以这里只用它做**订阅 + 保活**，取消必须用户显式点。
 *
 * 顺带解决 MV3 的老问题：Service Worker 空闲 30s 会被回收，这里每 20s
 * 发一次 ping，只要页面还开着，分析就不会被宿主回收打断。
 */

const PING_INTERVAL = 20_000;

export async function sendMsg<T>(msg: unknown): Promise<T> {
  const res = (await chrome.runtime.sendMessage(msg)) as T & { ok?: boolean; error?: string };
  if (res && typeof res === 'object' && (res as { ok?: boolean }).ok === false) {
    throw new Error((res as { error?: string }).error ?? '操作失败');
  }
  return res;
}

export interface TaskWatcherOptions {
  topicId?: string;
  groupId?: string;
  onTask: (snap: TaskSnapshot) => void;
  onBatch: (snap: BatchSnapshot) => void;
  /** 断线重连成功时回调（SW 被回收后常发生），面板借此重新拉状态 */
  onReconnect?: () => void;
}

export interface TaskWatcher {
  close: () => void;
  /** 主动重新订阅（比如页面 SPA 换了帖子） */
  rewatch: (opts: { topicId?: string; groupId?: string }) => void;
}

export function createTaskWatcher(opts: TaskWatcherOptions): TaskWatcher {
  let port: chrome.runtime.Port | null = null;
  let closed = false;
  let everConnected = false;
  let retryTimer: number | null = null;
  let pingTimer: number | null = null;

  function stopPing(): void {
    if (pingTimer !== null) {
      window.clearInterval(pingTimer);
      pingTimer = null;
    }
  }

  function startPing(): void {
    stopPing();
    // Android App 后台常驻在 engineWebView 中，不存在 MV3 Service Worker 30s 休眠，无需 20s 轮询唤醒
    if (typeof window !== 'undefined' && Boolean((window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__)) {
      return;
    }
    pingTimer = window.setInterval(() => {
      try {
        port?.postMessage({ action: 'ping' });
      } catch {
        /* 端口已断，重连逻辑会接手 */
      }
    }, PING_INTERVAL);
  }

  function connect(): void {
    if (closed) return;
    try {
      port = chrome.runtime.connect({ name: 'task-watch' });
    } catch {
      scheduleReconnect();
      return;
    }
    port.onMessage.addListener((msg: { type?: string; task?: TaskSnapshot; batch?: BatchSnapshot }) => {
      if (msg?.type === 'task' && msg.task) opts.onTask(msg.task);
      else if (msg?.type === 'batch' && msg.batch) opts.onBatch(msg.batch);
    });
    port.onDisconnect.addListener(() => {
      // 读掉 lastError：页面进 bfcache 时端口会被关掉，不读会在控制台刷 Unchecked runtime.lastError
      void chrome.runtime.lastError;
      port = null;
      stopPing();
      if (closed) return;
      scheduleReconnect();
    });
    try {
      port.postMessage({ action: 'watch', topicId: opts.topicId, groupId: opts.groupId });
    } catch {
      /* ignore */
    }
    startPing();
    if (everConnected) opts.onReconnect?.();
    everConnected = true;
  }

  function scheduleReconnect(): void {
    if (closed || retryTimer !== null) return;
    retryTimer = window.setTimeout(() => {
      retryTimer = null;
      connect();
    }, 1500);
  }

  connect();

  return {
    close: () => {
      closed = true;
      stopPing();
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      try {
        port?.disconnect();
      } catch {
        /* ignore */
      }
      port = null;
    },
    rewatch: (next) => {
      opts.topicId = next.topicId;
      opts.groupId = next.groupId;
      try {
        port?.postMessage({ action: 'watch', topicId: next.topicId, groupId: next.groupId });
      } catch {
        /* 端口断了，靠重连时重新发 watch */
      }
    },
  };
}

/** 把任务快照翻译成面板能画的东西 */
export function taskToPayload(snap: TaskSnapshot): AnalyzePayload | null {
  const payload = snap.payload as AnalyzePayload | undefined;
  if (!payload) return null;
  return payload;
}

export function isActive(snap: TaskSnapshot | null | undefined): boolean {
  if (!snap) return false;
  return snap.state === 'queued' || snap.state === 'running' || snap.state === 'paused';
}

export function isFinished(snap: TaskSnapshot | null | undefined): boolean {
  if (!snap) return false;
  return snap.state === 'done' || snap.state === 'error' || snap.state === 'cancelled' || snap.state === 'interrupted';
}

/** 从历史里把结果拼成面板载荷（任务结果没带在快照里时的兜底） */
export async function payloadFromHistory(topicId: string): Promise<AnalyzePayload | null> {
  try {
    const res = await sendMsg<{
      entry?: {
        result: AnalyzePayload['result'];
        stats: AnalyzePayload['stats'];
        aliases: AnalyzePayload['aliases'];
        title: string;
        url: string;
        total: number;
        analyzedAt: number;
        postDate?: string;
        note?: string;
        followups?: import('../../shared/types.js').HistoryFollowup[];
        hiddenTopics?: import('../../shared/types.js').AnalysisTopic[];
        topLiked?: { floor: number; authorName: string; text: string; likes: number }[];
        calls?: number;
        tokens?: { prompt: number; completion: number };
        warnings?: string[];
        citations?: { id: string; floor: number; authorName: string; text: string }[];
        provider?: { id: string; model: string; label?: string };
      };
    }>({ type: 'history:get', topicId });
    const e = res.entry;
    if (!e) return null;
    return {
      result: e.result,
      stats: e.stats,
      citations: e.citations ?? [],
      aliases: e.aliases ?? { groups: [] },
      topLiked: e.topLiked ?? [],
      title: e.title,
      url: e.url,
      total: e.total,
      lastCommentId: '',
      incremental: { isIncremental: false, added: 0, note: '历史记录' },
      mode: { mode: e.result.mode, reason: '历史记录' },
      warnings: e.warnings ?? [],
      calls: e.calls ?? 0,
      tokens: e.tokens ?? { prompt: 0, completion: 0 },
      analyzedAt: e.analyzedAt,
      postDate: e.postDate,
      note: e.note,
      followups: e.followups ?? [],
      hiddenTopics: e.hiddenTopics ?? [],
      provider: e.provider,
    };
  } catch {
    return null;
  }
}
