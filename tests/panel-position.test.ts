import { describe, expect, it } from 'vitest';
import {
  POS_MARGIN,
  clampPanelPos,
  clampPanelSize,
  fromPanelSize,
  fromPosRatio,
  normalizePosRatio,
  toPosRatio,
} from '../src/ui/panel/panel-position.js';

/**
 * 面板位置记忆的核心回归。
 *
 * r73 之前存的是像素 left/top，刷新时再按旧值叠一次，面板每次往上飘一截，
 * 最后上半截出视口。现在存「相对可用空间的比例」，取回时按当前尺寸重算并夹紧。
 * 这里把「反复存/取不会漂」钉成测试。
 */

const PANEL = { width: 440, height: 600 };
const VIEWPORT = { width: 1024, height: 768 };
const MAX_LEFT = VIEWPORT.width - PANEL.width - POS_MARGIN; // 576
const MAX_TOP = VIEWPORT.height - PANEL.height - POS_MARGIN; // 160

describe('面板位置：夹紧到完全可见', () => {
  it('正常坐标原样保留', () => {
    expect(clampPanelPos({ left: 200, top: 150 }, PANEL, VIEWPORT)).toEqual({
      left: 200,
      top: 150,
    });
  });

  it('拖出右下角会被夹住，面板不会有一半在视口外', () => {
    expect(clampPanelPos({ left: 5000, top: 5000 }, PANEL, VIEWPORT)).toEqual({
      left: MAX_LEFT,
      top: MAX_TOP,
    });
    expect(clampPanelPos({ left: -300, top: -300 }, PANEL, VIEWPORT)).toEqual({
      left: POS_MARGIN,
      top: POS_MARGIN,
    });
  });

  it('面板比视口还高时贴住上边距，不会出现负坐标', () => {
    const tall = { width: 440, height: 900 };
    const pos = clampPanelPos({ left: 100, top: 700 }, tall, VIEWPORT);
    expect(pos.top).toBe(POS_MARGIN);
    expect(pos.left).toBe(100);
  });

  it('NaN / Infinity 不会把坐标弄坏', () => {
    expect(clampPanelPos({ left: Number.NaN, top: Infinity }, PANEL, VIEWPORT)).toEqual({
      left: POS_MARGIN,
      top: POS_MARGIN,
    });
  });
});

describe('面板位置：存比例、取像素，反复刷新不漂移', () => {
  it('像素 → 比例 → 像素能还原到同一位置', () => {
    const ratio = toPosRatio({ left: 200, top: 150 }, PANEL, VIEWPORT);
    expect(ratio).toEqual({ x: 0.338, y: 0.934 });
    expect(fromPosRatio(ratio, PANEL, VIEWPORT)).toEqual({ left: 200, top: 150 });
  });

  it('连续 10 次「存 → 取」位置一分不动（旧实现的漂移 bug）', () => {
    let ratio = toPosRatio({ left: 200, top: 150 }, PANEL, VIEWPORT);
    let pos = fromPosRatio(ratio, PANEL, VIEWPORT);
    for (let i = 0; i < 10; i += 1) {
      ratio = toPosRatio(pos!, PANEL, VIEWPORT);
      pos = fromPosRatio(ratio, PANEL, VIEWPORT);
      expect(pos).toEqual({ left: 200, top: 150 });
    }
  });

  it('换窗口尺寸后仍在可见区：夹紧而不是照搬像素', () => {
    const ratio = toPosRatio({ left: 500, top: 150 }, PANEL, VIEWPORT);
    const small = fromPosRatio(ratio, PANEL, { width: 800, height: 720 });
    // 不是照搬 500px，而是按比例落回、再夹到右下边距之内
    expect(small!.left).toBeLessThan(500);
    expect(small!.left + PANEL.width).toBeLessThanOrEqual(800 - POS_MARGIN);
    expect(small!.top).toBeGreaterThanOrEqual(POS_MARGIN);
    expect(small!.top + PANEL.height).toBeLessThanOrEqual(720 - POS_MARGIN);
  });

  it('面板比视口还大时不存比例（存了只会把面板甩到角落）', () => {
    expect(toPosRatio({ left: 10, top: 10 }, { width: 1200, height: 900 }, VIEWPORT)).toBeNull();
  });

  it('越界或坏掉的比例会被夹回 0..1，不会变成负坐标', () => {
    expect(fromPosRatio({ x: 9, y: -5 }, PANEL, VIEWPORT)).toEqual({
      left: MAX_LEFT,
      top: POS_MARGIN,
    });
    expect(fromPosRatio({ x: Number.NaN, y: 0 }, PANEL, VIEWPORT)).toBeNull();
    expect(fromPosRatio(null, PANEL, VIEWPORT)).toBeNull();
  });

  it('storage 里读到的东西要验：坏的当没有，好的夹进范围', () => {
    expect(normalizePosRatio(undefined)).toBeNull();
    expect(normalizePosRatio('{x:1}')).toBeNull();
    expect(normalizePosRatio({ x: '1', y: 2 })).toBeNull();
    expect(normalizePosRatio({ x: 3, y: -2 })).toEqual({ x: 1, y: 0 });
  });
});

describe('面板尺寸：像素 + 视口夹紧', () => {
  it('正常尺寸原样保留；拖出视口会被夹住', () => {
    expect(clampPanelSize({ width: 600, height: 500 }, VIEWPORT)).toEqual({
      width: 600,
      height: 500,
    });
    // 1024-16 / 768-16
    expect(clampPanelSize({ width: 5000, height: 5000 }, VIEWPORT)).toEqual({
      width: 1008,
      height: 752,
    });
  });

  it('拖得太小会顶到最小值，按钮不会被挤爆', () => {
    expect(clampPanelSize({ width: 10, height: 10 }, VIEWPORT)).toEqual({ width: 320, height: 220 });
  });

  it('storage 里的坏数据当没有，合法值按当前视口夹紧', () => {
    expect(fromPanelSize(undefined, VIEWPORT)).toBeNull();
    expect(fromPanelSize({ width: '600' }, VIEWPORT)).toBeNull();
    expect(fromPanelSize({ width: Number.NaN, height: 500 }, VIEWPORT)).toBeNull();
    expect(fromPanelSize({ width: 600, height: 500 }, VIEWPORT)).toEqual({
      width: 600,
      height: 500,
    });
    // 换到更小的窗口后按新视口夹紧：560-16=544，480-16=464
    expect(fromPanelSize({ width: 600, height: 500 }, { width: 560, height: 480 })).toEqual({
      width: 544,
      height: 464,
    });
  });
});
