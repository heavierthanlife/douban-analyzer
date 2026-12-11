/**
 * 在原生 App WebView 内打开全屏面板 / 抽屉 / 灯箱 / 回复弹窗时，
 * 通知 Android 宿主临时屏蔽 SwipeRefreshLayout 下拉刷新，
 * 避免用户在弹窗内往回滚动时误触发整页刷新。
 */
const LOCK_SET_KEY = '__daOverlayLocks';

export function setNativeOverlayLock(key: string, open: boolean): void {
  const win = window as unknown as {
    [LOCK_SET_KEY]?: Set<string>;
    __DA_ANDROID__?: { setOverlayOpen?: (on: boolean) => void };
  };
  const locks = win[LOCK_SET_KEY] ?? (win[LOCK_SET_KEY] = new Set<string>());
  if (open) locks.add(key);
  else locks.delete(key);
  try {
    win.__DA_ANDROID__?.setOverlayOpen?.(locks.size > 0);
  } catch {
    /* ignore */
  }
}
