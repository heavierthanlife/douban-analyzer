import { beforeEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  THEMES,
  applyThemeToDocument,
  isThemeName,
  readSharedTheme,
  readTheme,
  themeById,
  themeIsDark,
  writeSharedTheme,
  writeTheme,
} from '../src/app/native-ui/theme.js';

describe('准原生六套主题：明暗 + 四套大众配色', () => {
  beforeEach(() => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
  });

  it('一共六套，明暗各一 + 四套大众配色', () => {
    expect(THEMES).toHaveLength(6);
    expect(THEMES.map((t) => t.id)).toEqual(['light', 'dark', 'mint', 'sepia', 'ocean', 'night']);
    expect(THEMES.map((t) => t.label)).toEqual(['明亮', '暗夜', '浅绿', '米色', '海盐', '深蓝']);
  });

  it('只有暗夜和深蓝算深色系（要把原网页一起转暗）', () => {
    expect(themeIsDark('dark')).toBe(true);
    expect(themeIsDark('night')).toBe(true);
    for (const id of ['light', 'mint', 'sepia', 'ocean'] as const) expect(themeIsDark(id)).toBe(false);
  });

  it('默认明亮；写进去能读回来；坏值回落到明亮', () => {
    expect(readTheme()).toBe('light');
    writeTheme('sepia');
    expect(readTheme()).toBe('sepia');
    window.localStorage.setItem('da_theme_v1', 'nonsense');
    expect(readTheme()).toBe('light');
  });

  it('themeById / isThemeName 对未知值安全', () => {
    expect(themeById('mint').label).toBe('浅绿');
    expect(themeById('bogus').id).toBe('light');
    expect(isThemeName('ocean')).toBe(true);
    expect(isThemeName('bogus')).toBe(false);
  });
});

describe('与设置页共用主题', () => {
  const store: Record<string, unknown> = {};
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/' });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { chrome: unknown }).chrome = {
    storage: {
      local: {
        get: async (keys: string[]) => Object.fromEntries(keys.filter((k) => k in store).map((k) => [k, store[k]])),
        set: async (items: Record<string, unknown>) => {
          for (const [k, v] of Object.entries(items)) store[k] = v;
        },
      },
    },
  };

  it('读不到时返回 null；写进去之后两边都能读到', async () => {
    expect(await readSharedTheme()).toBeNull();
    await writeSharedTheme('sepia');
    expect(store['da_theme_v1']).toBe('sepia');
    expect(await readSharedTheme()).toBe('sepia');
  });

  it('坏值当没存过', async () => {
    store['da_theme_v1'] = 'rainbow';
    expect(await readSharedTheme()).toBeNull();
  });

  it('applyThemeToDocument 把主题落到 body 上（深色系同时打 theme-dark）', () => {
    applyThemeToDocument('night', dom.window.document);
    expect(dom.window.document.body.dataset['theme']).toBe('night');
    expect(dom.window.document.body.classList.contains('theme-dark')).toBe(true);
    applyThemeToDocument('ocean', dom.window.document);
    expect(dom.window.document.body.dataset['theme']).toBe('ocean');
    expect(dom.window.document.body.classList.contains('theme-dark')).toBe(false);
  });
});
