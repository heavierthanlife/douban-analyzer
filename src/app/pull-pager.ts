/**
 * 下拉手势 → 上一页。
 *
 * 存在的理由：帖子是按 100 楼一页分页的，原来在页首继续往上滑会被 Android 的
 * SwipeRefreshLayout 当成「刷新整页」，于是用户想「往回翻一页」却看着页面重载、
 * 位置丢失。这里把「已经在最顶上还继续下拉」这个手势接管成「加载上一页」，
 * 和豆瓣原版 App 的上滑翻页直觉一致；没有上一页时完全不拦截，照旧可以刷新。
 *
 * 只处理单指、竖向、从页首开始的拉动；横向滑动（可能是系统的侧滑返回）与
 * 非页首的滚动一律放行，绝不抢手势。
 */

export interface PullToPrevOptions {
  /** 现在是否还有上一页可拉（false 时完全不拦截手势） */
  canPull: () => boolean;
  /** 拉过阈值后触发 */
  onPull: () => void;
  /** 拉动进度 0..1，用于画提示条；结束/取消时以 (0, false) 收尾 */
  onProgress?: (ratio: number, active: boolean) => void;
  /** 拉满所需像素，默认 72 */
  maxPull?: number;
  /** 生效的滚动容器偏移取值，默认 window.scrollY */
  scrollY?: () => number;
  target?: EventTarget;
}

export interface PullToPrevHandle {
  detach: () => void;
  /** 手动复位（例如加载完成后收回提示条） */
  reset: () => void;
}

const OVERSCROLL_STYLE_ID = 'da-pull-overscroll';

function ensureOverscrollContain(): void {
  if (document.getElementById(OVERSCROLL_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = OVERSCROLL_STYLE_ID;
  // 关掉 Chrome 的顶部下拉光晕，否则「加载上一页」的手势会同时带一层回弹阴影
  style.textContent = 'html,body{overscroll-behavior-y:contain}';
  (document.head || document.documentElement).appendChild(style);
}

export function attachPullToPrev(opts: PullToPrevOptions): PullToPrevHandle {
  const target = opts.target ?? window;
  const maxPull = Math.max(24, opts.maxPull ?? 72);
  const readScrollY = opts.scrollY ?? (() => window.scrollY || 0);

  let armed = false;
  let active = false;
  let startX = 0;
  let startY = 0;
  let ratio = 0;

  const finish = (fire: boolean): void => {
    const shouldFire = fire && ratio >= 1;
    armed = false;
    active = false;
    ratio = 0;
    opts.onProgress?.(0, false);
    if (shouldFire) opts.onPull();
  };

  const onTouchStart = (ev: Event): void => {
    const te = ev as TouchEvent;
    if (te.touches.length !== 1) {
      armed = false;
      return;
    }
    if (readScrollY() > 0) {
      armed = false;
      return;
    }
    armed = Boolean(opts.canPull());
    active = false;
    ratio = 0;
    const t = te.touches[0];
    if (!t) {
      armed = false;
      return;
    }
    startX = t.clientX;
    startY = t.clientY;
    if (armed) ensureOverscrollContain();
  };

  const onTouchMove = (ev: Event): void => {
    if (!armed) return;
    const te = ev as TouchEvent;
    if (te.touches.length !== 1) {
      finish(false);
      return;
    }
    const t = te.touches[0];
    if (!t) {
      finish(false);
      return;
    }
    const dy = t.clientY - startY;
    const dx = t.clientX - startX;
    // 横向为主：可能是系统侧滑返回，立刻放行
    if (!active && Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10) {
      finish(false);
      return;
    }
    // 往下滚（手指上移）不是下拉，交回页面
    if (dy <= 0) {
      if (active) finish(false);
      else armed = false;
      return;
    }
    active = true;
    ratio = Math.min(1, dy / maxPull);
    // 拦掉原生滚动/刷新，把这段位移留给「加载上一页」提示条
    if (te.cancelable) te.preventDefault();
    opts.onProgress?.(ratio, true);
  };

  const onTouchEnd = (): void => {
    if (!armed) return;
    finish(true);
  };

  const onTouchCancel = (): void => {
    if (!armed) return;
    finish(false);
  };

  target.addEventListener('touchstart', onTouchStart, { passive: true });
  target.addEventListener('touchmove', onTouchMove, { passive: false });
  target.addEventListener('touchend', onTouchEnd, { passive: true });
  target.addEventListener('touchcancel', onTouchCancel, { passive: true });

  return {
    detach: () => {
      target.removeEventListener('touchstart', onTouchStart);
      target.removeEventListener('touchmove', onTouchMove);
      target.removeEventListener('touchend', onTouchEnd);
      target.removeEventListener('touchcancel', onTouchCancel);
      armed = false;
      active = false;
      document.getElementById(OVERSCROLL_STYLE_ID)?.remove();
    },
    reset: () => finish(false),
  };
}
