import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { adoptCollectDialog, resetAdoptedDialogs, watchForPageDialog } from '../src/app/native-ui/page-dialog.js';
import { handFileToPageUploader } from '../src/app/native-ui/reply-image.js';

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

describe('发图：交给网页自己的上传器，并且只在确认挂上后才算发图成功', () => {
  /** jsdom 只接受真正的 FileList，这里给目标 input 打一个「什么都能塞」的 setter */
  function allowFileAssignment(input: HTMLInputElement, files: File[]): void {
    let stored: unknown = files;
    Object.defineProperty(input, 'files', {
      configurable: true,
      get: () => stored,
      set: (v: unknown) => {
        stored = v;
      },
    });
  }

  function stubDataTransfer(dom: JSDOM): void {
    class FakeDataTransfer {
      private list: File[] = [];
      readonly items = {
        add: (file: File) => {
          this.list.push(file);
        },
      };
      get files(): File[] {
        return this.list;
      }
    }
    (dom.window as unknown as { DataTransfer: unknown }).DataTransfer = FakeDataTransfer;
  }

  it('页面把图片挂到表单上（多出图片字段）时才算 attached', async () => {
    const dom = boot(`<!doctype html><html><body>
      <div id="wrapper">
        <form name="comment_form" action="/group/topic/9/add_comment">
          <input type="hidden" name="ck" value="k" />
          <textarea name="rv_comment"></textarea>
          <input type="file" name="file" />
        </form>
      </div>
    </body></html>`);
    stubDataTransfer(dom);
    const doc = dom.window.document;
    const input = doc.querySelector<HTMLInputElement>('input[type=file]')!;
    allowFileAssignment(input, []);

    // 模拟豆瓣自己的上传器：收到 change 后异步把图片 id 写进隐藏域
    input.addEventListener('change', () => {
      setTimeout(() => {
        const hidden = doc.createElement('input');
        hidden.type = 'hidden';
        hidden.name = 'photo_id';
        hidden.value = '7654321';
        doc.querySelector('form')!.appendChild(hidden);
      }, 30);
    });

    const result = await handFileToPageUploader([new File(['x'], 'a.png', { type: 'image/png' })], doc, 1200);
    expect(result.attached).toBe(true);
    expect(result.fieldNames).toContain('photo_id');
    expect(result.form?.getAttribute('name')).toBe('comment_form');
  });

  it('页面根本不上传时如实失败，不假装成功', async () => {
    const dom = boot(`<!doctype html><html><body>
      <div id="wrapper"><form name="comment_form"><textarea name="rv_comment"></textarea><input type="file" name="file" /></form></div>
    </body></html>`);
    stubDataTransfer(dom);
    const doc = dom.window.document;
    allowFileAssignment(doc.querySelector<HTMLInputElement>('input[type=file]')!, []);
    const result = await handFileToPageUploader([new File(['x'], 'a.png', { type: 'image/png' })], doc, 300);
    expect(result.attached).toBe(false);
    expect(result.reason).toContain('没有回传图片字段');
  });

  it('没有上传入口 / 环境不支持 DataTransfer 时也如实失败', async () => {
    const noInput = boot(`<!doctype html><html><body><div id="wrapper"><form name="comment_form"><textarea name="rv_comment"></textarea></form></div></body></html>`);
    const r1 = await handFileToPageUploader([new File(['x'], 'a.png')], noInput.window.document, 100);
    expect(r1.attached).toBe(false);
    expect(r1.reason).toContain('没有图片上传入口');

    const noDt = boot(`<!doctype html><html><body><div id="wrapper"><form name="comment_form"><textarea name="rv_comment"></textarea><input type="file" name="file" /></form></div></body></html>`);
    delete (noDt.window as unknown as { DataTransfer?: unknown }).DataTransfer;
    const r2 = await handFileToPageUploader([new File(['x'], 'a.png')], noDt.window.document, 100);
    expect(r2.attached).toBe(false);
    expect(r2.reason).toContain('不支持');
  });
});

describe('发图：file 输入被藏起来时先点「图片」按钮再上传', () => {
  it('点开触发器后出现的 file 输入同样能用来上传', async () => {
    const dom = boot(`<!doctype html><html><body>
      <div id="wrapper">
        <form name="comment_form" action="/group/topic/9/add_comment">
          <input type="hidden" name="ck" value="k" />
          <textarea name="rv_comment"></textarea>
          <a class="add-photo">添加图片</a>
        </form>
      </div>
    </body></html>`);
    class FakeDataTransfer {
      private list: File[] = [];
      readonly items = {
        add: (file: File) => {
          this.list.push(file);
        },
      };
      get files(): File[] {
        return this.list;
      }
    }
    (dom.window as unknown as { DataTransfer: unknown }).DataTransfer = FakeDataTransfer;

    const doc = dom.window.document;
    // 点「添加图片」才会插入隐藏 file 输入，并把图片 id 回写到表单
    doc.querySelector('.add-photo')!.addEventListener('click', (ev) => {
      ev.preventDefault();
      const form = doc.querySelector('form')!;
      const input = doc.createElement('input');
      input.type = 'file';
      input.name = 'file';
      let stored: unknown = [];
      Object.defineProperty(input, 'files', { configurable: true, get: () => stored, set: (v) => (stored = v) });
      input.addEventListener('change', () => {
        setTimeout(() => {
          const hidden = doc.createElement('input');
          hidden.type = 'hidden';
          hidden.name = 'photo_id';
          hidden.value = '12345';
          form.appendChild(hidden);
        }, 30);
      });
      form.appendChild(input);
    });

    const result = await handFileToPageUploader([new File(['x'], 'b.png', { type: 'image/png' })], doc, 1500);
    expect(result.attached).toBe(true);
    expect(result.fieldNames).toContain('photo_id');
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

