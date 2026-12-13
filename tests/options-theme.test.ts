/**
 * AI 设置页（options.html）的六主题回归。
 *
 * 之前这里只留了明暗两态：`body.theme-dark` 一条规则管深色，
 * 于是「深蓝」拿到的是暗夜的灰、浅绿/米色/海盐的背景永远是同一张浅绿渐变，
 * 标题色与危险色也写死在普通规则里。现在全部走变量，这条用例防止回退。
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const HTML = readFileSync(join(process.cwd(), 'src/pages/options.html'), 'utf8');

/** 每套主题都必须定义的变量（漏一个就会从 :root 明亮值继承，深色主题上直接不可读） */
const REQUIRED_VARS = [
  '--bg',
  '--bg-grad',
  '--card',
  '--text',
  '--muted',
  '--line',
  '--accent',
  '--accent-soft',
  '--accent-fg',
  '--head',
  '--sub-head',
  '--input-bg',
  '--warn',
  '--warn-bg',
  '--danger',
  '--danger-line',
  '--danger-bg',
  '--plan-fg',
  '--plan-line',
  '--plan-bg',
  '--toast-bg',
  '--toast-fg',
  '--shadow',
];

function varsOf(block: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of block.matchAll(/(--[a-z-]+)\s*:\s*([^;]+);/g)) out.set(m[1]!, m[2]!.trim());
  return out;
}

function themeBlocks(): Map<string, Map<string, string>> {
  const out = new Map<string, Map<string, string>>();
  for (const m of HTML.matchAll(/body\[data-theme="([a-z]+)"\]\s*\{([\s\S]*?)\n\s*\}/g)) {
    out.set(m[1]!, varsOf(m[2]!));
  }
  return out;
}

function rootBlock(): Map<string, string> {
  const m = /:root\s*\{([\s\S]*?)\n\s*\}/.exec(HTML);
  return m ? varsOf(m[1]!) : new Map();
}

describe('AI 设置页：六套主题配色', () => {
  it('六套主题各自都有完整变量集（不会从明亮继承出深色不可读的颜色）', () => {
    const themes = themeBlocks();
    expect([...themes.keys()].sort()).toEqual(['dark', 'mint', 'night', 'ocean', 'sepia']);
    for (const [name, vars] of themes) {
      const missing = REQUIRED_VARS.filter((v) => !vars.has(v));
      expect({ theme: name, missing }).toEqual({ theme: name, missing: [] });
    }
  });

  it(':root（明亮）也定义了全部变量', () => {
    const root = rootBlock();
    const missing = REQUIRED_VARS.filter((v) => !root.has(v));
    expect(missing).toEqual([]);
  });

  it('深色两套（暗夜 / 深蓝）确实不同，不是同一套灰', () => {
    const themes = themeBlocks();
    const dark = themes.get('dark')!;
    const night = themes.get('night')!;
    expect(dark.get('--bg')).not.toBe(night.get('--bg'));
    expect(dark.get('--card')).not.toBe(night.get('--card'));
    expect(dark.get('--accent')).not.toBe(night.get('--accent'));
  });

  it('浅色三套（浅绿 / 米色 / 海盐）各有自己的底色与强调色', () => {
    const themes = themeBlocks();
    const picks = ['mint', 'sepia', 'ocean'].map((id) => themes.get(id)!);
    const bgs = new Set(picks.map((v) => v.get('--bg')));
    const grads = new Set(picks.map((v) => v.get('--bg-grad')));
    const accents = new Set(picks.map((v) => v.get('--accent')));
    expect(bgs.size).toBe(3);
    expect(grads.size).toBe(3);
    expect(accents.size).toBe(3);
  });

  it('不再用 body.theme-dark 两态兜底（那会把深蓝也涂成暗夜的灰）', () => {
    expect(HTML).not.toContain('body.theme-dark');
  });

  it('组件样式里不再出现写死的颜色（全部走变量）', () => {
    const literals = HTML.split('\n')
      .filter((line) => !line.includes('--'))
      .flatMap((line) => line.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g) ?? []);
    expect(literals).toEqual([]);
  });
});
