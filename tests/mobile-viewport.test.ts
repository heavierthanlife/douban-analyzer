import { describe, expect, it } from 'vitest';
import {
  MOBILE_MARGIN,
  TOUCH_SLOP,
  exceedsTouchSlop,
  isMobileViewport,
  isSwipeDownDismiss,
  mobileButtonInset,
  mobilePanelBox,
  viewportSizeFrom,
} from '../src/ui/panel/viewport.js';

describe('移动端判定：按视口宽度，不依赖 UA', () => {
  it('常见手机竖屏宽度都算移动端', () => {
    for (const w of [320, 360, 375, 390, 393, 412, 430, 480]) {
      expect(isMobileViewport({ width: w, height: 800 }), `width=${w}`).toBe(true);
    }
  });

  it('平板与桌面宽度不算移动端', () => {
    for (const w of [481, 600, 768, 1024, 1440]) {
      expect(isMobileViewport({ width: w, height: 900 }), `width=${w}`).toBe(false);
    }
  });

  it('横屏手机（宽度大于 480）不套用全屏手机布局', () => {
    // iPhone 14 横过来是 844×390：全屏抽屉在横屏下反而更差，保持桌面浮窗
    expect(isMobileViewport({ width: 844, height: 390 })).toBe(false);
  });

  it('尺寸拿不到（0）时不误判成移动端', () => {
    expect(isMobileViewport({ width: 0, height: 0 })).toBe(false);
  });

  it('即使 UA 被改成桌面，窄视口仍然判为移动端', () => {
    // Quetta 的「桌面模式」只改 UA，不改视口宽度
    expect(isMobileViewport({ width: 412, height: 915, coarsePointer: false })).toBe(true);
  });
});

describe('移动端面板区域', () => {
  it('竖屏手机基本占满整屏，只留少量边距', () => {
    const box = mobilePanelBox({ width: 390, height: 844 });
    expect(box.width).toBe(390 - MOBILE_MARGIN * 2);
    expect(box.height).toBe(844 - MOBILE_MARGIN * 2);
    expect(box.width).toBeGreaterThan(320);
  });

  it('极窄屏也不会算出负数或 0 尺寸', () => {
    const box = mobilePanelBox({ width: 200, height: 300 });
    expect(box.width).toBeGreaterThanOrEqual(200);
    expect(box.height).toBeGreaterThanOrEqual(200);
  });
});

describe('底部按钮让开手势条', () => {
  it('正常竖屏让 18px', () => {
    expect(mobileButtonInset({ height: 844 })).toBe(18);
  });

  it('横屏矮视口少让一点，避免按钮跑到页面中部', () => {
    expect(mobileButtonInset({ height: 390 })).toBe(12);
  });
});

describe('手势判定', () => {
  it('向下滑超过阈值算关闭', () => {
    expect(isSwipeDownDismiss({ startX: 100, startY: 100, endX: 105, endY: 200 })).toBe(true);
  });

  it('向上滑不算关闭', () => {
    expect(isSwipeDownDismiss({ startX: 100, startY: 300, endX: 100, endY: 100 })).toBe(false);
  });

  it('横向滑动不算关闭（避免和翻页/返回手势打架）', () => {
    expect(isSwipeDownDismiss({ startX: 100, startY: 300, endX: 400, endY: 340 })).toBe(false);
  });

  it('轻微抖动不算关闭', () => {
    expect(isSwipeDownDismiss({ startX: 100, startY: 100, endX: 101, endY: 104 })).toBe(false);
  });

  it('位移阈值：小抖动算点击，大挪动算拖动', () => {
    expect(exceedsTouchSlop(2, 3)).toBe(false);
    expect(exceedsTouchSlop(TOUCH_SLOP + 1, 0)).toBe(true);
    expect(exceedsTouchSlop(0, -(TOUCH_SLOP + 1))).toBe(true);
  });
});

describe('视口尺寸取值', () => {
  it('优先用 visualViewport（地址栏收起/软键盘弹出后才是真实可视区）', () => {
    const size = viewportSizeFrom({
      innerWidth: 390,
      innerHeight: 844,
      visualViewport: { width: 390, height: 500 },
    });
    expect(size).toEqual({ width: 390, height: 500 });
  });

  it('没有 visualViewport 时退回 window 尺寸', () => {
    expect(viewportSizeFrom({ innerWidth: 390, innerHeight: 844 })).toEqual({ width: 390, height: 844 });
  });

  it('都没有时用 documentElement', () => {
    expect(
      viewportSizeFrom({ document: { documentElement: { clientWidth: 412, clientHeight: 732 } } }),
    ).toEqual({ width: 412, height: 732 });
  });
});
