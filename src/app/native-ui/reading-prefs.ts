/**
 * 阅读偏好：正文字号三档。
 *
 * 只影响「读」：主楼正文、楼层正文、楼列表标题、引用原文。
 * 其它 UI（按钮、页码、标签）保持原尺寸，避免放大后一排按钮全换行。
 */

export type FontScale = 's' | 'm' | 'l';

const KEY = 'da_reading_font_v1';
const ORDER: FontScale[] = ['s', 'm', 'l'];

export const FONT_LABELS: Record<FontScale, string> = {
  s: '小',
  m: '中',
  l: '大',
};

export function readFontScale(): FontScale {
  try {
    const raw = window.localStorage?.getItem(KEY);
    if (raw === 's' || raw === 'm' || raw === 'l') return raw;
  } catch {
    /* 私密模式 */
  }
  return 'm';
}

export function writeFontScale(scale: FontScale): void {
  try {
    window.localStorage?.setItem(KEY, scale);
  } catch {
    /* 存不了就只影响本次 */
  }
}

/** 小 → 中 → 大 → 小 */
export function nextFontScale(current: FontScale): FontScale {
  const i = ORDER.indexOf(current);
  return ORDER[(i + 1) % ORDER.length]!;
}

/** 正文超过这个字数就先折起来（默认显示前 300 字） */
export const COLLAPSE_CHARS = 300;
