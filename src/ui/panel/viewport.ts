/**
 * 移动端（Quetta / Android 等支持扩展的 Chromium 手机浏览器）适配的纯逻辑。
 *
 * 这里刻意不碰 DOM，只接收数值和标志位，方便单测覆盖各种机型尺寸。
 * 真正的 DOM/CSS 适配在 mount.ts 与 styles.css 里。
 */

/** 宽度小于这个值就当作手机；480 能覆盖主流手机竖屏（360~430）与折叠屏外屏 */
export const MOBILE_MAX_WIDTH = 480;

/** 移动端面板四周留白（用于判断是不是贴边全屏） */
export const MOBILE_MARGIN = 6;

/** 手指拖拽/滑动的判定阈值（CSS px）：小于它算点击，不算拖动 */
export const TOUCH_SLOP = 8;

export interface ViewportInfo {
  width: number;
  height: number;
  /** 页面是否在触摸优先的设备上（用来区分「窄窗口的桌面」与「真手机」） */
  coarsePointer?: boolean;
  touch?: boolean;
}

/**
 * 是否按移动端布局。
 *
 * 只靠宽度最稳：Quetta 这类浏览器即使开了「桌面模式」（userAgent 会被改成桌面 UA），
 * 实际视口仍然很窄，按宽度判断不会漏；反过来宽屏桌面上打开手机模式模拟也不会误判。
 */
export function isMobileViewport(info: ViewportInfo): boolean {
  if (!(info.width > 0)) return false;
  return info.width <= MOBILE_MAX_WIDTH;
}

/** 面板在移动端的可用区域（扣掉留白）；竖屏手机基本就是整屏 */
export function mobilePanelBox(viewport: { width: number; height: number }): {
  width: number;
  height: number;
} {
  return {
    width: Math.max(200, viewport.width - MOBILE_MARGIN * 2),
    height: Math.max(200, viewport.height - MOBILE_MARGIN * 2),
  };
}

/** 触屏浏览器底部常有系统手势条/工具栏，给浮动按钮再让开一点 */
export function mobileButtonInset(viewport: { height: number }): number {
  // 低矮的横屏手机上少让一点，避免把按钮顶到页面中部
  return viewport.height < 420 ? 12 : 18;
}

export interface SwipeInput {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

/**
 * 判断一次手势是不是「向下滑动关闭面板」。
 *
 * 只在竖向位移明显大于横向时才认，避免把横向滑动手势误判成关闭。
 */
export function isSwipeDownDismiss(input: SwipeInput, slop = TOUCH_SLOP * 6): boolean {
  const dx = input.endX - input.startX;
  const dy = input.endY - input.startY;
  return dy > slop && dy > Math.abs(dx) * 1.5;
}

/** 位移是否越过「算拖动」的门槛 */
export function exceedsTouchSlop(dx: number, dy: number, slop = TOUCH_SLOP): boolean {
  return Math.abs(dx) > slop || Math.abs(dy) > slop;
}

/**
 * 取用于布局计算的视口尺寸。
 *
 * 移动端地址栏收起/展开、软键盘弹出都会改变 `visualViewport`，
 * 用它的高度才不会出现「软键盘把输入框顶出屏幕」。
 * 无 `visualViewport`（桌面 Firefox 老版本 / jsdom）时退回 window 尺寸。
 */
export function viewportSizeFrom(win: {
  innerWidth?: number;
  innerHeight?: number;
  visualViewport?: { width: number; height: number } | null;
  document?: { documentElement?: { clientWidth?: number; clientHeight?: number } };
}): { width: number; height: number } {
  const vv = win.visualViewport;
  const doc = win.document?.documentElement;
  const width = Math.round(vv?.width || win.innerWidth || doc?.clientWidth || 0);
  const height = Math.round(vv?.height || win.innerHeight || doc?.clientHeight || 0);
  return { width, height };
}
