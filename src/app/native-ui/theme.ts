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
/** 和设置页共用的键名（App 里走 chrome.storage 垫片 → 同一个 SharedPreferences） */
export const THEME_STORAGE_KEY = KEY;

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

/**
 * 每套主题的页面底色（和 native-views 里 --nu-bg 一一对应）。
 *
 * 为什么要单独列一份：原网页被藏掉之后露出来的画布是 <html> 的背景色，
 * 那段规则写在普通 CSS 里（HIDE_ORIG_CSS），拿不到 .nu-theme-scope 的变量，
 * 所以浅色三套（浅绿/米色/海盐）会露出一块固定的灰底。这里给出精确值。
 */
export const THEME_SURFACES: Record<ThemeName, string> = {
  light: '#f2f3f5',
  dark: '#101317',
  mint: '#eaf5ec',
  sepia: '#f4ecdd',
  ocean: '#e9f2f9',
  night: '#0f1724',
};

/** 这套主题的画布底色 */
export function themeSurface(theme: ThemeName | string): string {
  return isThemeName(theme) ? THEME_SURFACES[theme] : THEME_SURFACES.light;
}

/** 这套主题是不是深色系（决定原网页 / AI 面板要不要一起转暗） */
export function themeIsDark(theme: ThemeName): boolean {
  return themeById(theme).isDark;
}

/* ---------------- 与设置页共用 ---------------- */

interface ChromeStorageLike {
  get?: (keys: string[]) => Promise<Record<string, unknown>> | void;
  set?: (items: Record<string, unknown>) => Promise<void> | void;
}

function chromeStorage(): ChromeStorageLike | null {
  const c = (globalThis as unknown as { chrome?: { storage?: { local?: ChromeStorageLike } } }).chrome;
  return c?.storage?.local ?? null;
}

/** 读「爬楼那边」存的主题（设置页用同一个键，所以两边天然同步） */
export async function readSharedTheme(): Promise<ThemeName | null> {
  const s = chromeStorage();
  if (!s?.get) return null;
  try {
    const got = (await s.get([THEME_STORAGE_KEY])) as Record<string, unknown> | undefined;
    const v = got?.[THEME_STORAGE_KEY];
    return isThemeName(v) ? v : null;
  } catch {
    return null;
  }
}

export async function writeSharedTheme(theme: ThemeName): Promise<void> {
  const s = chromeStorage();
  if (!s?.set) return;
  try {
    await s.set({ [THEME_STORAGE_KEY]: theme });
  } catch {
    /* 存不了就算了，本地 localStorage 仍生效 */
  }
}

/** 把主题落到一个普通文档上（设置页用；和准原生视图共用同一套 class/属性） */
export function applyThemeToDocument(theme: ThemeName, doc: Document = document): void {
  const body = doc.body;
  if (!body) return;
  body.dataset['theme'] = theme;
  body.classList.toggle('theme-dark', themeIsDark(theme));
  body.classList.toggle('dark', themeIsDark(theme));
  doc.documentElement.style.colorScheme = themeIsDark(theme) ? 'dark' : 'light';
}
