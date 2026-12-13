/**
 * 主题：明 / 暗 + 四套大众化配色，一共六种。
 *
 * 只管「看」：背景、卡片、文字、边框、强调色、引用底色。
 * 每套都单独调过对比度，深色系会额外让原网页与 AI 面板一起转暗（走 toggleDarkEverywhere）。
 */

export type ThemeName = 'light' | 'dark' | 'mint' | 'sepia' | 'ocean' | 'night';

export interface ThemeDef {
  id: ThemeName;
  /** 下拉菜单里显示的名字 */
  label: string;
  /** 下拉菜单里的小色块（就是这套的主色） */
  swatch: string;
  /** 属于深色系：需要把原网页/AI 面板也转暗 */
  isDark: boolean;
}

export const THEMES: ThemeDef[] = [
  { id: 'light', label: '明亮', swatch: '#ffffff', isDark: false },
  { id: 'dark', label: '暗夜', swatch: '#1b1f24', isDark: true },
  { id: 'mint', label: '浅绿', swatch: '#e8f4ea', isDark: false },
  { id: 'sepia', label: '米色', swatch: '#f3ead8', isDark: false },
  { id: 'ocean', label: '海盐', swatch: '#e6f0f8', isDark: false },
  { id: 'night', label: '深蓝', swatch: '#141d2b', isDark: true },
];

const KEY = 'da_theme_v1';

export function themeById(id: string | null | undefined): ThemeDef {
  return THEMES.find((t) => t.id === id) ?? THEMES[0]!;
}

export function isThemeName(v: unknown): v is ThemeName {
  return typeof v === 'string' && THEMES.some((t) => t.id === v);
}

export function readTheme(): ThemeName {
  try {
    const raw = window.localStorage?.getItem(KEY);
    if (isThemeName(raw)) return raw;
  } catch {
    /* 私密模式 */
  }
  return 'light';
}

export function writeTheme(theme: ThemeName): void {
  try {
    window.localStorage?.setItem(KEY, theme);
  } catch {
    /* 存不了就只影响本次 */
  }
}

/** 这套主题是不是深色系（决定原网页 / AI 面板要不要一起转暗） */
export function themeIsDark(theme: ThemeName): boolean {
  return themeById(theme).isDark;
}
