import { beforeEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { THEMES, isThemeName, readTheme, themeById, themeIsDark, writeTheme } from '../src/app/native-ui/theme.js';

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
