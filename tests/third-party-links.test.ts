import { afterEach, describe, expect, it, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import { installThirdPartyLinkPrompt, showThirdPartyPrompt } from '../src/app/native-ui/third-party-links.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
});

function boot(): { dom: JSDOM; bridge: { opened: string[] } } {
  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', {
    url: 'https://www.douban.com/group/topic/9/',
  });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
  const opened: string[] = [];
  (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
    openExternal: (url: string) => opened.push(url),
  };
  return { dom, bridge: { opened } };
}

function promptEl(dom: JSDOM): HTMLElement | null {
  return dom.window.document.querySelector<HTMLElement>('[data-da="third-party-link"]');
}

describe('第三方链接：先问一句，确认后才用系统浏览器打开', () => {
  it('取消 → 什么都不做（不跳转、不打开）', async () => {
    const { dom, bridge } = boot();
    const pending = showThirdPartyPrompt('https://www.xiaohongshu.com/explore/1');
    expect(promptEl(dom)).toBeTruthy();
    expect(promptEl(dom)?.textContent).toContain('探测到第三方链接');
    expect(promptEl(dom)?.textContent).toContain('xiaohongshu.com');

    (dom.window.document.querySelector('[data-act="cancel"]') as HTMLElement).click();
    await expect(pending).resolves.toBe(false);
    expect(promptEl(dom)).toBeNull();
    expect(bridge.opened).toEqual([]);
    // 当前页没有发生任何导航
    expect(dom.window.location.href).toBe('https://www.douban.com/group/topic/9/');
  });

  it('确认 → 用系统默认浏览器打开，当前页仍然停在这里', async () => {
    const { dom, bridge } = boot();
    installThirdPartyLinkPrompt();
    (dom.window as unknown as { __daThirdPartyLink: (u: string) => void }).__daThirdPartyLink(
      'https://v.douyin.com/abc/',
    );
    (dom.window.document.querySelector('[data-act="open"]') as HTMLElement).click();
    await new Promise((r) => setTimeout(r, 20));
    expect(bridge.opened).toEqual(['https://v.douyin.com/abc/']);
    expect(dom.window.location.href).toBe('https://www.douban.com/group/topic/9/');
    expect(promptEl(dom)).toBeNull();
  });

  it('点遮罩 / Esc 等同取消', async () => {
    const { dom, bridge } = boot();
    const first = showThirdPartyPrompt('https://example.com/a');
    (dom.window.document.querySelector('[data-da="third-party-link"]') as HTMLElement).dispatchEvent(
      new dom.window.MouseEvent('click', { bubbles: true }),
    );
    await expect(first).resolves.toBe(false);

    const second = showThirdPartyPrompt('https://example.com/b');
    dom.window.document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape' }));
    await expect(second).resolves.toBe(false);
    expect(bridge.opened).toEqual([]);
  });

  it('宿主通过 window.__daThirdPartyLink 调用时，确认才真的打开', async () => {
    const { dom, bridge } = boot();
    installThirdPartyLinkPrompt();
    const call = (dom.window as unknown as { __daThirdPartyLink?: (u: string) => void }).__daThirdPartyLink;
    expect(typeof call).toBe('function');

    call?.('https://www.douyin.com/video/1');
    (dom.window.document.querySelector('[data-act="open"]') as HTMLElement).click();
    await new Promise((r) => setTimeout(r, 20));
    expect(bridge.opened).toEqual(['https://www.douyin.com/video/1']);

    // 非 http(s) 一律忽略，避免把 javascript:/douban:// 交出去
    call?.('javascript:alert(1)');
    expect(promptEl(dom)).toBeNull();
  });

  it('没有原生桥时退回新标签页', async () => {
    const { dom } = boot();
    delete (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__;
    const openSpy = vi.fn();
    (dom.window as unknown as { open: typeof window.open }).open = openSpy as unknown as typeof window.open;
    installThirdPartyLinkPrompt();
    (dom.window as unknown as { __daThirdPartyLink: (u: string) => void }).__daThirdPartyLink(
      'https://example.org/x',
    );
    (dom.window.document.querySelector('[data-act="open"]') as HTMLElement).click();
    await new Promise((r) => setTimeout(r, 20));
    expect(openSpy).toHaveBeenCalledWith('https://example.org/x', '_blank', 'noopener,noreferrer');
  });
});
