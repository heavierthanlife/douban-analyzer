import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { adoptCollectDialog, resetAdoptedDialogs, watchForPageDialog } from '../src/app/native-ui/page-dialog.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
});

function boot(html: string, url = 'https://www.douban.com/group/topic/9/'): JSDOM {
  const dom = new JSDOM(html, { url });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
  return dom;
}

describe('页面弹层承接：收藏夹这类弹窗要能在 App 里真的操作', () => {
  it('点击后新弹出的浮层会被搬到 body 并抬到最上层', async () => {
    const dom = boot(`<!doctype html><html><body>
      <div id="content">
        <div id="wrapper"><div class="topic-opt"><a class="lnk-fav">收藏</a></div></div>
      </div>
    </body></html>`);
    const doc = dom.window.document;

    const watching = watchForPageDialog(800);
    // 模拟豆瓣在自己的容器里插一个「选收藏夹」弹层（真站点常把弹层塞在 #wrapper 里）
    const dialog = doc.createElement('div');
    dialog.className = 'collection-dialog';
    dialog.innerHTML = '<h3>选择收藏夹</h3><button>确定</button>';
    doc.getElementById('wrapper')!.appendChild(dialog);

    const adopted = await watching;
    expect(adopted).toBe(dialog);
    expect(doc.body.contains(adopted!)).toBe(true);
    expect(adopted!.classList.contains('da-adopted-dialog')).toBe(true);
    expect(adopted!.style.zIndex).toBe('2147482000');
    expect(adopted!.style.position).toBe('fixed');

    resetAdoptedDialogs();
  });

  it('打开前就存在的浮层不算这次弹出的；没有弹层就返回 null', async () => {
    const dom = boot(`<!doctype html><html><body>
      <div id="content"><div id="wrapper">
        <div class="old-dialog"><button>旧弹层</button></div>
      </div></div>
    </body></html>`);
    const doc = dom.window.document;
    // 旧弹层不在 body 直接子节点也要能识别为「已存在」
    const existing = doc.querySelector('.old-dialog')!;
    expect(existing).toBeTruthy();

    const adopted = await watchForPageDialog(120);
    expect(adopted).toBeNull();
    expect(existing.classList.contains('da-adopted-dialog')).toBe(false);
  });

  it('整屏遮罩不会被当成弹层搬上来', async () => {
    const dom = boot(`<!doctype html><html><body><div id="content"><div id="wrapper"></div></div></body></html>`);
    const doc = dom.window.document;
    // jsdom 没有布局，这里把尺寸打桩成满屏
    const mask = doc.createElement('div');
    mask.className = 'mask-overlay';
    mask.innerHTML = '<button>点我</button>';
    mask.getBoundingClientRect = () =>
      ({ width: 400, height: 800, top: 0, left: 0, right: 400, bottom: 800, x: 0, y: 0 }) as DOMRect;
    globalThis.window.innerWidth = 400;
    globalThis.window.innerHeight = 800;

    const watching = watchForPageDialog(200);
    doc.body.appendChild(mask);
    expect(await watching).toBeNull();
  });
});

describe('收藏夹弹层：豆瓣是「预渲染 + 只切显示」，不发任何请求', () => {
  it('页面里本来就有的收藏夹弹层会被接到界面上（不再等新节点）', () => {
    const dom = boot(`<!doctype html><html><body><div id="content"><div id="wrapper">
      <div class="collect-dialog" style="display:none">
        <h3>收藏到豆列</h3>
        <ul>
          <li><a href="/doulist/555/">看剧记录</a></li>
          <li><a href="/doulist/777/">综艺吐槽</a></li>
        </ul>
        <button>确定</button>
      </div>
    </div></div></body></html>`);
    const doc = dom.window.document;

    const adopted = adoptCollectDialog(doc);
    expect(adopted).toBeTruthy();
    expect(doc.body.contains(adopted!)).toBe(true);
    expect(adopted!.classList.contains('da-adopted-dialog')).toBe(true);
    expect(adopted!.textContent).toContain('收藏到豆列');

    resetAdoptedDialogs();
  });

  it('普通区块里出现「收藏」两个字不会被误当成弹层搬上来', () => {
    const dom = boot(`<!doctype html><html><body><div id="content"><div id="wrapper">
      <div class="topic-opt"><a class="lnk-fav">收藏</a></div>
    </div></div></body></html>`);
    expect(adoptCollectDialog(dom.window.document)).toBeNull();
  });
});

