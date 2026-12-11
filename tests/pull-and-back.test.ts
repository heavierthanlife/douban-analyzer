import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import { attachPullToPrev } from '../src/app/pull-pager.js';
import {
  hasOpenOverlay,
  installBackHandler,
  resetOverlayLocks,
  runBack,
  setNativeOverlayLock,
  setNativePullGesture,
} from '../src/app/overlay-lock.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;

/** jsdom 没有 TouchEvent，按条纹自造一个「只有 handler 真正用到的那几个字段」的事件 */
function touchEvent(win: JSDOM['window'], type: string, clientY: number, clientX = 0): Event {
  const ev = new win.Event(type, { cancelable: true, bubbles: true }) as unknown as Event & { touches: unknown[] };
  Object.defineProperty(ev, 'touches', {
    value: type === 'touchend' || type === 'touchcancel' ? [] : [{ clientX, clientY }],
  });
  return ev;
}

function bootDom(): JSDOM {
  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', {
    url: 'https://www.douban.com/group/topic/9/?start=100',
  });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
  return dom;
}

let cleanup: Array<() => void> = [];

beforeEach(() => {
  cleanup = [];
});

afterEach(() => {
  for (const fn of cleanup) fn();
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
});

describe('页首继续上滑 = 上一页（下拉手势）', () => {
  it('在页首拉过阈值就触发上一页；没拉够、横向滑动、页内滚动都不抢手势', () => {
    const dom = bootDom();
    const onPull = vi.fn();
    let canPull = true;
    const handle = attachPullToPrev({ canPull: () => canPull, onPull, maxPull: 60 });
    cleanup.push(handle.detach);

    // 1. 页首往上拉 100px（超过 60 阈值）→ 触发
    dom.window.dispatchEvent(touchEvent(dom.window, 'touchstart', 100));
    dom.window.dispatchEvent(touchEvent(dom.window, 'touchmove', 160));
    dom.window.dispatchEvent(touchEvent(dom.window, 'touchmove', 200));
    dom.window.dispatchEvent(touchEvent(dom.window, 'touchend', 200));
    expect(onPull).toHaveBeenCalledTimes(1);

    // 2. 只拉 20px 就松手 → 不触发（不够就把页面当成普通滚动）
    onPull.mockClear();
    dom.window.dispatchEvent(touchEvent(dom.window, 'touchstart', 100));
    dom.window.dispatchEvent(touchEvent(dom.window, 'touchmove', 120));
    dom.window.dispatchEvent(touchEvent(dom.window, 'touchend', 120));
    expect(onPull).not.toHaveBeenCalled();

    // 3. 横向为主（可能是系统侧滑返回）→ 直接放行
    onPull.mockClear();
    dom.window.dispatchEvent(touchEvent(dom.window, 'touchstart', 100, 10));
    dom.window.dispatchEvent(touchEvent(dom.window, 'touchmove', 130, 90));
    dom.window.dispatchEvent(touchEvent(dom.window, 'touchmove', 400, 120));
    dom.window.dispatchEvent(touchEvent(dom.window, 'touchend', 400, 120));
    expect(onPull).not.toHaveBeenCalled();

    // 4. 没有上一页时不拦截
    onPull.mockClear();
    canPull = false;
    dom.window.dispatchEvent(touchEvent(dom.window, 'touchstart', 100));
    dom.window.dispatchEvent(touchEvent(dom.window, 'touchmove', 260));
    dom.window.dispatchEvent(touchEvent(dom.window, 'touchend', 260));
    expect(onPull).not.toHaveBeenCalled();
  });

  it('不在页首时完全不接管（那时下拉就该是正常滚动/刷新）', () => {
    const dom = bootDom();
    const onPull = vi.fn();
    const handle = attachPullToPrev({
      canPull: () => true,
      onPull,
      maxPull: 40,
      scrollY: () => 300,
    });
    cleanup.push(handle.detach);

    dom.window.dispatchEvent(touchEvent(dom.window, 'touchstart', 100));
    dom.window.dispatchEvent(touchEvent(dom.window, 'touchmove', 260));
    dom.window.dispatchEvent(touchEvent(dom.window, 'touchend', 260));
    expect(onPull).not.toHaveBeenCalled();
  });

  it('拉动过程中给进度回调，松手/取消后归零', () => {
    const dom = bootDom();
    const seen: Array<[number, boolean]> = [];
    const handle = attachPullToPrev({
      canPull: () => true,
      onPull: () => undefined,
      maxPull: 100,
      onProgress: (ratio, active) => seen.push([ratio, active]),
    });
    cleanup.push(handle.detach);

    dom.window.dispatchEvent(touchEvent(dom.window, 'touchstart', 0));
    dom.window.dispatchEvent(touchEvent(dom.window, 'touchmove', 50));
    dom.window.dispatchEvent(touchEvent(dom.window, 'touchcancel', 50));

    expect(seen[0]).toEqual([0.5, true]);
    expect(seen[seen.length - 1]).toEqual([0, false]);
  });
});

describe('返回键接管：先关最上面那层浮层', () => {
  it('后打开的层先被关掉（后进先出），关完返回 false 让网页正常回退', () => {
    bootDom();
    resetOverlayLocks();
    const order: string[] = [];

    setNativeOverlayLock('panel', true, () => {
      order.push('panel');
      setNativeOverlayLock('panel', false);
    });
    setNativeOverlayLock('reply', true, () => {
      order.push('reply');
      setNativeOverlayLock('reply', false);
    });

    expect(hasOpenOverlay()).toBe(true);
    expect(runBack()).toBe(true);
    expect(order).toEqual(['reply']);
    expect(hasOpenOverlay()).toBe(true);

    expect(runBack()).toBe(true);
    expect(order).toEqual(['reply', 'panel']);
    expect(hasOpenOverlay()).toBe(false);

    // 没有可关的了：返回键要落到网页回退上
    expect(runBack()).toBe(false);
  });

  it('同一层重复打开以最后一次登记的关闭函数为准，关掉后不再残留', () => {
    bootDom();
    resetOverlayLocks();
    const calls: string[] = [];
    setNativeOverlayLock('cite', true, () => calls.push('first'));
    setNativeOverlayLock('cite', true, () => {
      calls.push('second');
      setNativeOverlayLock('cite', false);
    });
    expect(runBack()).toBe(true);
    expect(calls).toEqual(['second']);
    expect(hasOpenOverlay()).toBe(false);
  });

  it('关闭函数抛异常也不能把返回键卡死在这一层', () => {
    bootDom();
    resetOverlayLocks();
    setNativeOverlayLock('bad', true, () => {
      throw new Error('boom');
    });
    expect(() => runBack()).not.toThrow();
    expect(hasOpenOverlay()).toBe(false);
  });

  it('挂上 window.__daBack 供原生宿主同步调用', () => {
    const dom = bootDom();
    resetOverlayLocks();
    installBackHandler();
    const collect = vi.fn();
    setNativeOverlayLock('lightbox', true, () => {
      collect();
      setNativeOverlayLock('lightbox', false);
    });
    const back = (dom.window as unknown as { __daBack?: () => boolean }).__daBack;
    expect(typeof back).toBe('function');
    expect(back?.()).toBe(true);
    expect(collect).toHaveBeenCalledTimes(1);
    expect(back?.()).toBe(false);
  });

  it('下拉接管按来源登记：只要还有一个来源需要，就继续关掉原生下拉刷新', () => {
    const dom = bootDom();
    const spy = vi.fn();
    (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = { setPullGesture: spy };

    setNativePullGesture('topic', true);
    setNativePullGesture('original', true);
    expect(spy).toHaveBeenLastCalledWith(true);

    setNativePullGesture('topic', false);
    expect(spy).toHaveBeenLastCalledWith(true);

    setNativePullGesture('original', false);
    expect(spy).toHaveBeenLastCalledWith(false);
  });
});
