import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * 主题回归。
 *
 * 真实事故：面板用「系统 prefers-color-scheme + 手动 .dark class」两套逻辑，
 * 系统是暗色时用户手动切亮色会被媒体查询again压回去 —— 用户看到的就是
 * 「点明暗都是暗」；抽屉挂在 Shadow 根上而不是 .da-root 里，.dark 的变量
 * 覆盖不到，暗色下打开词典就是「黑底上一块白板 + 浅灰字」。
 *
 * 这组测试把这三条钉死。
 */

const css = readFileSync('src/ui/panel/styles.css', 'utf8');
const popup = readFileSync('src/pages/popup.html', 'utf8');

describe('面板主题：唯一真源是 .da-root / .da-root.dark', () => {
  it('面板样式里不许出现 prefers-color-scheme（否则手动切换会被系统覆盖）', () => {
    const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(code).not.toContain('prefers-color-scheme');
  });

  it('六套主题（默认明亮 + 暗夜 + 浅绿/米色/海盐/深蓝）都定义了同一组变量', () => {
    for (const theme of ['mint', 'sepia', 'ocean', 'night']) {
      expect(css).toContain(`.da-root[data-theme="${theme}"]`);
    }
    for (const name of ['--da-bg', '--da-fg', '--da-border', '--da-btn-bg', '--da-accent']) {
      const count = css.split(`${name}:`).length - 1;
      expect(count, `${name} 应该在 6 套主题中都定义`).toBe(6);
    }
  });

  it('运行中是浅绿、失败是主题底+红描边（用户点名要求）', () => {
    expect(css).toContain('.da-btn.busy');
    const busy = css.slice(css.indexOf('.da-btn.busy'), css.indexOf('.da-btn.busy') + 220);
    expect(busy).toContain('var(--da-accent-soft)');
    expect(busy).toContain('var(--da-accent)');
    const error = css.slice(css.indexOf('.da-btn.error'), css.indexOf('.da-btn.error') + 220);
    expect(error).toContain('background: var(--da-bg)');
    expect(error.toLowerCase()).toContain('#d92d20');
    expect(busy).not.toContain('#f59e0b');
  });

  it('表单控件也跟随主题：.da-root 亮色 / .dark 暗色', () => {
    expect(css).toMatch(/\.da-root\s*{[^}]*color-scheme: light/s);
    expect(css).toMatch(/\.da-root\.dark\s*{[^}]*color-scheme: dark/s);
  });

  it('浮动按钮跟随主题（不允许写死深绿渐变）', () => {
    expect(css).toContain('background: var(--da-btn-bg)');
    expect(css).toContain('color: var(--da-btn-fg)');
    expect(css).not.toContain('linear-gradient(135deg, #2e7d32, #1b5e20)');
  });

  it('面板和抽屉的背景都走变量，不能再有写死的 #fff', () => {
    const panel = css.slice(css.indexOf('.da-panel {'), css.indexOf('.da-panel {') + 600);
    expect(panel).toContain('background: var(--da-bg)');
    const drawer = css.slice(css.indexOf('.da-drawer {'), css.indexOf('.da-drawer {') + 600);
    expect(drawer).toContain('background: var(--da-bg)');
    // 只剩 toast（刻意常暗）允许写死色值
    expect(css).not.toMatch(/\.da-drawer[^}]*background:\s*#fff/s);
  });
});

describe('弹窗必须是紧凑、暗色可读的', () => {
  it('卡片/文字都走变量，暗色下不是白块配浅字', () => {
    expect(popup).toContain('--card');
    expect(popup).toContain('background: var(--card)');
    expect(popup).toContain('color: var(--fg)');
    // 暗色分支由 body.dark 控制（跟随插件主题），不是系统偏好
    const dark = popup.slice(popup.indexOf('body.dark {'));
    expect(dark).toContain('--card:');
    expect(dark).toContain('--muted:');
    expect(popup).not.toContain('@media (prefers-color-scheme: dark)');
  });

  it('弹窗主题读的是插件设置（storage.darkMode），不是系统偏好', () => {
    const ts = readFileSync('src/pages/popup.ts', 'utf8');
    expect(ts).toContain("chrome.storage.local.get(['darkMode'])");
    expect(ts).toContain('storage.onChanged');
  });

  it('设置页与弹窗也默认亮色：不读系统偏好', () => {
    const optionsTs = readFileSync('src/pages/options.ts', 'utf8');
    const popupTs = readFileSync('src/pages/popup.ts', 'utf8');
    expect(optionsTs).not.toContain('matchMedia');
    expect(popupTs).not.toContain('matchMedia');
    const optionsHtml = readFileSync('src/pages/options.html', 'utf8');
    expect(optionsHtml).toContain('color-scheme: light;');
    expect(popup).toContain('color-scheme: light;');
  });

  it('按钮是紧凑尺寸，不再整块撑满', () => {
    expect(popup).toMatch(/button\s*{[^}]*padding: 6px 8px/s);
    // 只有主按钮允许整行
    expect(popup).toMatch(/button\.primary\s*{[^}]*width: 100%/s);
  });

  it('弹窗里有「本组词典」入口', () => {
    expect(popup).toContain('id="act-lexicon"');
  });
});

describe('设置页跟随爬楼主题（不再自带明暗开关）', () => {
  const optionsHtml = readFileSync('src/pages/options.html', 'utf8');
  const optionsTs = readFileSync('src/pages/options.ts', 'utf8');

  it('设置页没有自己的暗色开关了', () => {
    expect(optionsHtml).not.toContain('dark-toggle');
    expect(optionsTs).not.toContain('dark-toggle');
  });

  it('五套彩色主题 + 明亮默认都在，且各自独立成块', () => {
    for (const theme of ['dark', 'night', 'mint', 'sepia', 'ocean']) {
      expect(optionsHtml).toContain(`body[data-theme="${theme}"]`);
    }
    expect(optionsHtml).toContain('color-scheme: light;');
    // 不再靠 body.dark / body.theme-dark 的「明暗两态」兜底：
    // 那样深蓝会拿到暗夜的灰，浅绿/米色/海盐的背景也会是同一张浅绿渐变
    expect(optionsHtml).not.toContain('body.dark');
    expect(optionsHtml).not.toContain('body.theme-dark');
  });

  it('设置页读的是爬楼那同一个键，旧 darkMode 只作兼容回落', () => {
    expect(optionsTs).toContain('applyStoredTheme');
    expect(optionsTs).toContain('readSharedTheme');
    expect(optionsTs).toContain("chrome.storage.local.get(['darkMode'])");
  });
});
