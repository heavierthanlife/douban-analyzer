/**
 * 面板位置记忆：把拖动后的位置存成「相对可用空间的比例」，取回时再夹紧。
 *
 * 为什么不是像素（r73 之前的做法，出过事故）：
 *  - 存 left/top 像素，换个窗口尺寸/缩放就跑到视口外；
 *  - 刷新时按旧值再叠一次偏移，面板就一次比一次往上飘，最后上半截看不见。
 *
 * 现在的规则：
 *  1. 可用空间 = 视口 − 面板尺寸 − 两侧边距；存的是「占可用空间的比例」0..1；
 *  2. 取回时用**当前**面板尺寸和视口重算像素，再夹到「整块都可见」；
 *  3. 面板比视口还大时（可用空间 ≤ 0），不存比例，取回时贴住左上边距。
 */

export interface Pos {
  left: number;
  top: number;
}

export interface Size {
  width: number;
  height: number;
}

/** 相对可用空间的比例（0..1） */
export interface PosRatio {
  x: number;
  y: number;
}

/** 面板与视口边缘至少留这么多像素 */
export const POS_MARGIN = 8;

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  if (max < min) return min;
  return Math.min(Math.max(min, n), max);
}

/** 面板可移动的空间（像素）：视口减面板再减两侧边距 */
function spanOf(panel: Size, viewport: Size, margin: number): Size {
  return {
    width: viewport.width - panel.width - margin * 2,
    height: viewport.height - panel.height - margin * 2,
  };
}

/** 把左上角夹到「整块面板都可见」的范围内 */
export function clampPanelPos(
  pos: Pos,
  panel: Size,
  viewport: Size,
  margin = POS_MARGIN,
): Pos {
  const maxLeft = viewport.width - panel.width - margin;
  const maxTop = viewport.height - panel.height - margin;
  return {
    left: Math.round(clamp(pos.left, margin, maxLeft)),
    top: Math.round(clamp(pos.top, margin, maxTop)),
  };
}

/**
 * 像素坐标 → 比例。
 * 可用空间为 0（面板比视口还大）时返回 null：这种尺寸下比例没有意义，
 * 存下去只会在下次小窗口里把面板甩到角落。
 */
export function toPosRatio(
  pos: Pos,
  panel: Size,
  viewport: Size,
  margin = POS_MARGIN,
): PosRatio | null {
  const span = spanOf(panel, viewport, margin);
  if (span.width <= 0 || span.height <= 0) return null;
  const fixed = clampPanelPos(pos, panel, viewport, margin);
  return {
    x: Number(((fixed.left - margin) / span.width).toFixed(3)),
    y: Number(((fixed.top - margin) / span.height).toFixed(3)),
  };
}

/** 比例 → 像素；比例越界（老数据、手改过的值）也会夹回 0..1 */
export function fromPosRatio(
  ratio: PosRatio | null | undefined,
  panel: Size,
  viewport: Size,
  margin = POS_MARGIN,
): Pos | null {
  if (!ratio || !Number.isFinite(ratio.x) || !Number.isFinite(ratio.y)) return null;
  const span = spanOf(panel, viewport, margin);
  const left = margin + clamp(ratio.x, 0, 1) * Math.max(0, span.width);
  const top = margin + clamp(ratio.y, 0, 1) * Math.max(0, span.height);
  return clampPanelPos({ left, top }, panel, viewport, margin);
}

/** 从 storage 里读到的原始值可能是任何东西，这里只认合法的 {x,y} */
export function normalizePosRatio(raw: unknown): PosRatio | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const x = obj['x'];
  const y = obj['y'];
  if (typeof x !== 'number' || typeof y !== 'number') return null;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { x: clamp(x, 0, 1), y: clamp(y, 0, 1) };
}

// ───────────────────────── 面板尺寸 ─────────────────────────
// 尺寸存像素（用户拖到 600px 就是 600px，不随屏幕变大而无限放大），
// 取回时按当前视口夹紧；位置仍然存比例。

export const MIN_PANEL_WIDTH = 320;
export const MIN_PANEL_HEIGHT = 220;
export const DEFAULT_PANEL_WIDTH = 440;

/** 尺寸限制在「窗口内放得下」的范围：太小的面板按钮会挤爆，太大的会跑出视口 */
export function clampPanelSize(size: Size, viewport: Size, margin = POS_MARGIN): Size {
  const maxW = Math.max(MIN_PANEL_WIDTH, viewport.width - margin * 2);
  const maxH = Math.max(MIN_PANEL_HEIGHT, viewport.height - margin * 2);
  return {
    width: Math.round(clamp(size.width, MIN_PANEL_WIDTH, maxW)),
    height: Math.round(clamp(size.height, MIN_PANEL_HEIGHT, maxH)),
  };
}

/** 只认合法的 {width,height}；坏数据当没有 */
export function normalizePanelSize(raw: unknown): Size | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const width = obj['width'];
  const height = obj['height'];
  if (typeof width !== 'number' || typeof height !== 'number') return null;
  if (!Number.isFinite(width) || !Number.isFinite(height)) return null;
  return { width, height };
}

/** storage 里的像素尺寸 → 当前视口下可用的尺寸；越界会夹回 */
export function fromPanelSize(
  raw: unknown,
  viewport: Size,
  margin = POS_MARGIN,
): Size | null {
  const size = normalizePanelSize(raw);
  if (!size) return null;
  return clampPanelSize(size, viewport, margin);
}

// ───────────────────────── 引用弹层位置 ─────────────────────────

/** 弹层与面板/视口边缘的最小间距 */
export const CITE_GAP = 12;

export interface CiteLayoutInput {
  /** 分析主面板的视口矩形 */
  panel: { left: number; top: number; width: number; height: number };
  viewport: { width: number; height: number };
  /** 弹层理想宽度（实际会被可用空间夹小） */
  cardWidth: number;
  margin?: number;
}

export interface CiteLayout {
  /** 贴在面板哪一侧：left = 弹层右边缘贴着面板左边缘 */
  side: 'left' | 'inside';
  width: number;
  /** 弹层相对视口的矩形（fixed 定位用） */
  left: number;
  top: number;
  height: number;
}

/**
 * 引用弹层放在哪。
 *
 * 用户要求：弹层贴着分析主界面的左侧（右边缘对齐主面板左边缘），而不是屏幕正中。
 * 但要在"放得下且不挡内容"时才这么做：左侧空间不够、或窗口太窄时退回居中，
 * 否则弹层会盖住主面板，或者被挤出屏幕。
 */
export function layoutCiteCard(input: CiteLayoutInput): CiteLayout {
  const margin = input.margin ?? CITE_GAP;
  const { panel, viewport } = input;
  const spaceLeft = panel.left - margin * 2;
  const wantWidth = Math.max(240, input.cardWidth);

  // 高度：不超过视口，也不超过主面板高度（视觉上跟主面板齐平更好看）
  const height = Math.max(
    160,
    Math.min(viewport.height - margin * 2, panel.height > 0 ? panel.height : viewport.height - margin * 2),
  );
  const top = Math.max(
    margin,
    Math.min(panel.top + (panel.height - height) / 2, viewport.height - height - margin),
  );

  if (spaceLeft >= Math.min(wantWidth, 280)) {
    const width = Math.min(wantWidth, spaceLeft);
    return {
      side: 'left',
      width,
      // 弹层右边缘 = 主面板左边缘 - 间距
      left: Math.max(margin, panel.left - margin - width),
      top,
      height,
    };
  }

  // 左侧放不下：退回覆盖在主面板中央（至少不跑到屏幕外）
  const width = Math.min(wantWidth, Math.max(240, panel.width - margin * 2));
  return {
    side: 'inside',
    width,
    left: Math.round(panel.left + (panel.width - width) / 2),
    top,
    height,
  };
}
