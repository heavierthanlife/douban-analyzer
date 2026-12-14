/**
 * 刷新时间文案与「返回组列表时刷新」的节流判断。
 *
 * 楼内自动定时轮询已抛弃（只保留手动「↻ 刷新最新」按钮和进楼补抓末页），
 * 这里保留时间格式函数，并把纯节流逻辑留给组列表的「返回即刷新」。
 */

/**
 * 返回组列表时两次网络刷新之间的最小间隔。
 *
 * 原来是 2 秒 —— 切一次 tab 回来就重刷一次组页（200~300KB），
 * 列表滑动和切换都跟着卡。改成 60 秒：进组读一屏就够新，手动下拉仍然随时可刷。
 */
export const GROUP_RESUME_COOLDOWN_MS = 60_000;

export function shouldRefreshGroupOnResume(
  lastRefreshAt: number,
  now: number,
  inFlight = false,
): boolean {
  if (inFlight) return false;
  if (lastRefreshAt <= 0) return true;
  return now - lastRefreshAt >= GROUP_RESUME_COOLDOWN_MS;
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
