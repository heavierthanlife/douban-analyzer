/**
 * 叠层锁 —— 同时承担两件事：
 *
 *  1. **挡住下拉刷新**：在 App 的 WebView 里打开全屏面板 / 抽屉 / 灯箱 / 回复弹窗时，
 *     通知 Android 宿主临时屏蔽 SwipeRefreshLayout，避免用户在弹窗内往回滚动时误触发整页刷新。
 *  2. **接管返回键**：每一层都登记自己的关闭函数；原生返回键先问「有没有还开着的层」，
 *     有就关掉最上面那层，没有才回退网页。这是「返回键先关弹窗」的唯一真相来源 ——
 *     三个入口（面板、准原生视图、快捷翻页）都走这里，不会出现某处漏登记、返回键穿透的情况。
 *
 * 顺序即层级：后打开的在上，`runBack()` 关最上面那层。
 */

export type BackCloser = () => void;

interface LockState {
  keys: Set<string>;
  /** 插入顺序 = 打开顺序；用 Map 才能记住每层的关闭函数 */
  closers: Map<string, BackCloser | undefined>;
}

const LOCK_SET_KEY = '__daOverlayLocks';
const LOCK_CLOSERS_KEY = '__daOverlayClosers';
const BACK_FN_KEY = '__daBack';

type BridgeWin = {
  [LOCK_SET_KEY]?: Set<string>;
  [LOCK_CLOSERS_KEY]?: Map<string, BackCloser | undefined>;
  [BACK_FN_KEY]?: () => boolean;
  __DA_ANDROID__?: { setOverlayOpen?: (on: boolean) => void };
};

function stateOf(win: BridgeWin): LockState {
  const keys = win[LOCK_SET_KEY] ?? (win[LOCK_SET_KEY] = new Set<string>());
  const closers = win[LOCK_CLOSERS_KEY] ?? (win[LOCK_CLOSERS_KEY] = new Map<string, BackCloser | undefined>());
  return { keys, closers };
}

function syncBridge(win: BridgeWin, keys: Set<string>): void {
  try {
    win.__DA_ANDROID__?.setOverlayOpen?.(keys.size > 0);
  } catch {
    /* 扩展里没有原生桥，忽略 */
  }
}

/**
 * 打开 / 关闭一层。
 *
 * @param key    层标识（panel / reply / lightbox / history / digest / lexicon / cite / qnav）
 * @param open   true 打开、false 关闭
 * @param closer 关闭函数：原生返回键会调用它。重复打开会以最后一次传入的为准。
 */
export function setNativeOverlayLock(key: string, open: boolean, closer?: BackCloser): void {
  const win = window as unknown as BridgeWin;
  const { keys, closers } = stateOf(win);
  if (open) {
    keys.add(key);
    // 删掉再塞回去：让「最近打开的」永远排在 Map 末尾，返回键才是真正的后进先出
    closers.delete(key);
    closers.set(key, closer);
  } else {
    keys.delete(key);
    closers.delete(key);
  }
  syncBridge(win, keys);
}

/** 当前是否有开着的层（等价于「返回键应该先关弹窗」） */
export function hasOpenOverlay(): boolean {
  return stateOf(window as unknown as BridgeWin).keys.size > 0;
}

/** 关掉最上面那层，返回是否真的有关掉东西 */
export function runBack(): boolean {
  const win = window as unknown as BridgeWin;
  const { closers } = stateOf(win);
  const entries = [...closers.entries()].reverse();
  for (const [key, closer] of entries) {
    if (!closer) continue;
    try {
      closer();
    } catch {
      /* 关闭失败也要把这一层摘掉，否则返回键会卡死在这一层 */
    }
    // 关闭函数内部通常已经调用 setNativeOverlayLock(key, false)，这里兜底清理
    setNativeOverlayLock(key, false);
    return true;
  }
  return false;
}

/** 挂上 `window.__daBack`，供 Android 宿主在按下返回键时同步调用 */
export function installBackHandler(): void {
  const win = window as unknown as BridgeWin;
  if (win[BACK_FN_KEY]) return;
  win[BACK_FN_KEY] = () => runBack();
}

/** 测试与「切原网页」用：清空所有层，避免残留按键吞掉导航 */
export function resetOverlayLocks(): void {
  const win = window as unknown as BridgeWin;
  const { keys, closers } = stateOf(win);
  keys.clear();
  closers.clear();
  syncBridge(win, keys);
}

/**
 * 告诉 Android 宿主「当前页由 JS 接管下拉手势」。
 *
 * 接管期间宿主要关掉 SwipeRefreshLayout 的下拉刷新，否则在页首往下拉会被父布局
 * 抢走触摸并当成刷新整页；接管后 WebView 才能收到 touchmove，把它变成「加载上一页」。
 *
 * 按来源登记（准原生帖子视图 / 原网页帖子页），任一来源需要接管就接管，
 * 两者都退出才把下拉刷新还给宿主，避免互相清掉对方的开关。
 */
const PULL_KEY = '__daPullGestures';

export function setNativePullGesture(source: string, on: boolean): void {
  const win = window as unknown as {
    [PULL_KEY]?: Set<string>;
    __DA_ANDROID__?: { setPullGesture?: (on: boolean) => void };
  };
  const set = win[PULL_KEY] ?? (win[PULL_KEY] = new Set<string>());
  if (on) set.add(source);
  else set.delete(source);
  try {
    win.__DA_ANDROID__?.setPullGesture?.(set.size > 0);
  } catch {
    /* 扩展里没有原生桥，忽略 */
  }
}
