/**
 * 楼内「刷新最新」的节奏控制。
 *
 * 为什么不无脑定时轮询：豆瓣对请求密度敏感（我们已经被验证码警告过一次），
 * 而一页楼层是 200~300KB 的 HTML，10 秒一次既费电又容易招风控。
 * 所以只在这些条件**同时**成立时才自动刷新，其余时间完全靠手动点：
 *
 *  1. 用户自己打开了「自动刷新」（默认关）
 *  2. 页面在前台（切后台就停）
 *  3. 已经滚到楼层最底部（正在看别处时刷新只会打断阅读）
 *  4. 这楼还能回复（禁止回应的楼不会再变，没必要刷）
 *  5. 最近 12 小时内有新回复（老楼基本不会动，刷了也白刷）
 *  6. 距离上次刷新已经过了基础间隔；连续几次没有新内容就退避
 *
 * 这里只做纯判断，实际取数由调用方执行。
 */

const KEY = 'da_auto_refresh_v1';

/** 12 小时内没人回复的楼，自动刷新会自己停 */
export const ACTIVE_WINDOW_MS = 12 * 3600_000;
/** 打开开关后的基础间隔（一次只拉最后一页，不算重） */
export const BASE_INTERVAL_MS = 45_000;
/** 全 App 任意两次自动刷新之间的最小间隔，避免连开几座楼一起刷 */
export const GLOBAL_COOLDOWN_MS = 20_000;

export function readAutoRefresh(): boolean {
  try {
    return window.localStorage?.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function writeAutoRefresh(on: boolean): void {
  try {
    window.localStorage?.setItem(KEY, on ? '1' : '0');
  } catch {
    /* 私密模式存不了就只影响本次会话 */
  }
}

export interface PollInput {
  /** 用户是否打开了自动刷新 */
  enabled: boolean;
  /** 页面是否在前台 */
  visible: boolean;
  /** 是否已经滚到楼层底部 */
  atBottom: boolean;
  /** 这楼还能不能回复（禁止回应 = 不会再变） */
  canReply: boolean;
  /** 最后一层的时间戳（毫秒）；拿不到就是 0 */
  lastReplyAt: number;
  now: number;
  /** 这楼上次刷新的时间 */
  lastPollAt: number;
  /** 全 App 任意楼上次自动刷新的时间 */
  globalLastPollAt: number;
  /** 连续几次刷新没有任何新内容 */
  emptyStreak: number;
  /** 连续失败次数（风控/网络） */
  errorStreak: number;
}

/**
 * 现在该不该自动刷新。
 * @returns 0 表示立刻可以刷；>0 表示还要等这么多毫秒；null 表示别轮询
 */
export function pollDecision(input: PollInput): number | null {
  // 连错两次就收手，别把风控撞出来；用户手动点一直可用
  if (input.errorStreak >= 2) return null;
  if (!input.enabled) return null;
  if (!input.visible || !input.atBottom) return null;
  if (!input.canReply) return null;
  if (input.lastReplyAt <= 0 || input.now - input.lastReplyAt > ACTIVE_WINDOW_MS) return null;

  const interval =
    input.emptyStreak >= 3
      ? BASE_INTERVAL_MS * 4
      : input.emptyStreak >= 1
        ? BASE_INTERVAL_MS * 2
        : BASE_INTERVAL_MS;

  const waitLocal = input.lastPollAt + interval - input.now;
  const waitGlobal = input.globalLastPollAt + GLOBAL_COOLDOWN_MS - input.now;
  const wait = Math.max(waitLocal, waitGlobal);
  return wait > 0 ? wait : 0;
}

/** 底部那行「上次刷新：xx」 */
export function formatSince(at: number, now: number): string {
  if (!at) return '还没刷新过';
  const sec = Math.max(0, Math.round((now - at) / 1000));
  if (sec < 30) return '刚刚刷新';
  if (sec < 60) return `${sec} 秒前刷新`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} 分钟前刷新`;
  return `${Math.round(min / 60)} 小时前刷新`;
}
