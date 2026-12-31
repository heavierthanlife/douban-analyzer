import { afterEach, describe, expect, it, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import { openLightbox, saveCurrentImage } from '../src/app/native-ui/lightbox.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;
const origFetch = globalThis.fetch;

function setup(): { dom: JSDOM; doc: Document } {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'https://www.douban.com/group/topic/1/',
  });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
  return { dom, doc: dom.window.document };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
  globalThis.fetch = origFetch;
});

describe('灯箱交互打磨', () => {
  it('图片加载失败时展示占位与重试按钮，重试后隐藏占位', () => {
    const { dom, doc } = setup();
    openLightbox(['https://img.example/a.jpg'], 0);
    const sr = doc.getElementById('da-lightbox-host')!.shadowRoot!;
    const img = sr.querySelector<HTMLImageElement>('[data-role="img"]')!;
    const fallback = sr.querySelector<HTMLElement>('[data-role="fallback"]')!;
    expect(fallback.hidden).toBe(true);

    img.dispatchEvent(new dom.window.Event('error'));
    expect(fallback.hidden).toBe(false);
    expect(fallback.textContent).toContain('图片加载失败');

    sr.querySelector<HTMLElement>('[data-act="retry"]')!.click();
    expect(fallback.hidden).toBe(true);
    expect(img.src).toContain('https://img.example/a.jpg');
  });

  it('touchcancel 会复位手势过渡状态，避免 transition 永久为 none', () => {
    const { dom, doc } = setup();
    openLightbox(['https://img.example/a.jpg'], 0);
    const sr = doc.getElementById('da-lightbox-host')!.shadowRoot!;
    const stage = sr.querySelector<HTMLElement>('[data-role="stage"]')!;
    const img = sr.querySelector<HTMLImageElement>('[data-role="img"]')!;

    const start = new dom.window.Event('touchstart', { bubbles: true });
    Object.defineProperty(start, 'touches', { value: [{ clientX: 12, clientY: 12 }] });
    stage.dispatchEvent(start);
    expect(img.style.transition).toBe('none');

    stage.dispatchEvent(new dom.window.Event('touchcancel', { bubbles: true }));
    expect(img.style.transition).toContain('transform 0.18s');
  });

  it('翻到下一张图时，保存按钮文案立即复位，不残留上一张的「已保存」', () => {
    const { doc } = setup();
    openLightbox(['https://img.example/1.jpg', 'https://img.example/2.jpg'], 0);
    const sr = doc.getElementById('da-lightbox-host')!.shadowRoot!;
    const saveBtn = sr.querySelector<HTMLButtonElement>('[data-act="save"]')!;
    saveBtn.textContent = '已保存';
    sr.querySelector<HTMLElement>('[data-act="next"]')!.click();
    expect(saveBtn.textContent).toBe('保存原图');
    expect(sr.querySelector<HTMLElement>('[data-role="count"]')!.textContent).toBe('2 / 2');
    // 合成 click 不应误关灯箱（这里用 click 直接验证桌面端兜底仍正常）
    const img = sr.querySelector<HTMLImageElement>('[data-role="img"]')!;
    img.click();
    expect(doc.getElementById('da-lightbox-host')).toBeNull();
  });

  it('保存中翻到下一张：旧图完成回调不会把下一张按钮标成「已保存」', async () => {
    const { dom, doc } = setup();
    let reqId = '';
    const cb: { onDownloadDone?: (id: string, ok: boolean, error: string) => void } = {};
    (dom.window as unknown as { __daAppCallbacks?: unknown }).__daAppCallbacks = cb;
    (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
      downloadImage: (id: string) => {
        reqId = id;
      },
    };
    openLightbox(['https://img.example/1.jpg', 'https://img.example/2.jpg'], 0);
    const sr = doc.getElementById('da-lightbox-host')!.shadowRoot!;
    const saveBtn = sr.querySelector<HTMLButtonElement>('[data-act="save"]')!;
    saveBtn.click();
    expect(saveBtn.textContent).toBe('保存中…');

    sr.querySelector<HTMLElement>('[data-act="next"]')!.click();
    expect(saveBtn.textContent).toBe('保存原图');
    expect(saveBtn.disabled).toBe(false);

    // 旧图（第 1 张）的保存现在才完成
    cb.onDownloadDone?.(reqId, true, '');
    await Promise.resolve();
    await Promise.resolve();
    expect(saveBtn.textContent).toBe('保存原图');
  });

  it('非原生 fetch 挂起时 12 秒超时结束等待并恢复按钮，错误文案可区分', async () => {
    vi.useFakeTimers();
    const { doc } = setup();
    globalThis.fetch = (() => new Promise<Response>(() => {})) as typeof fetch;
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const btn = doc.createElement('button');
    btn.textContent = '保存原图';
    doc.body.appendChild(btn);

    const p = saveCurrentImage('https://img.example/hang.jpg', btn);
    await vi.advanceTimersByTimeAsync(12_100);
    await p;
    expect(btn.textContent).toBe('保存超时');
    expect(btn.title).toContain('请求超时');
    expect(btn.disabled).toBe(true);
    expect(warn).toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1_600);
    expect(btn.textContent).toBe('保存原图');
    expect(btn.disabled).toBe(false);
  });

  it('原生直连下载保存后保留其他模块已装的 onDownloadDone 回调', async () => {
    const { dom, doc } = setup();
    const seen: string[] = [];
    const cb: { onDownloadDone?: (id: string, ok: boolean, error: string) => void } = {
      onDownloadDone: (id) => seen.push(id),
    };
    (dom.window as unknown as { __daAppCallbacks?: unknown }).__daAppCallbacks = cb;
    (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
      downloadImage: (id: string) => {
        cb.onDownloadDone?.(id, true, '');
      },
    };
    const btn = doc.createElement('button');
    btn.textContent = '保存原图';
    doc.body.appendChild(btn);

    await saveCurrentImage('https://img.example/a.jpg', btn);
    expect(btn.textContent).toBe('已保存');

    // 无关的下载事件仍会转发给之前装好的 handler
    cb.onDownloadDone?.('other_mod_request', true, '');
    expect(seen).toEqual(['other_mod_request']);
    // 我们自己的迟到事件（超时后被清理）不打扰别人的 handler
    cb.onDownloadDone?.('dl_stale', true, '');
    expect(seen).toEqual(['other_mod_request']);
  });
});
