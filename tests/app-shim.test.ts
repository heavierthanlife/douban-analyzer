import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  createNativeFetch,
  installAppShim,
  installDownloadInterceptor,
  type AndroidBridgeApi,
} from '../src/app/shim.js';
import {
  installDoubanCleaner,
  isDoubanLoginPage,
  setResponsiveMode,
  simplifyGroupChrome,
} from '../src/app/douban-clean.js';
import { mountQuickNav, parsePaginator, shouldShowQuickNav } from '../src/app/quick-nav.js';

/**
 * Android WebView 垫片测试：
 * 没有真实安卓手机也能把最容易炸的三件事钉死 ——
 *  1. client <-> engine 消息与 Port 通道的双向转发
 *  2. 原生 OkHttp fetch（含 SSE 流式分片 + AbortSignal 取消）
 *  3. 下载拦截与豆瓣引流链接拦截（不误伤正常链接）
 */

function createPairHarness() {
  const clientDom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'https://m.douban.com/group/topic/123/',
  });
  const engineDom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'https://appassets.androidplatform.net/web/app-engine.html',
  });

  const store: Record<string, unknown> = {};
  const downloads: { filename: string; mime: string; base64: string }[] = [];
  const httpCalls: { reqId: string; url: string; method: string; douban: boolean }[] = [];
  const abortedReqs: string[] = [];

  const makeBridge = (who: 'client' | 'engine'): AndroidBridgeApi => ({
    storageGet(keysJson) {
      const parsed = JSON.parse(keysJson) as string | string[] | null;
      if (parsed === null) return JSON.stringify(store);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      const out: Record<string, unknown> = {};
      for (const k of list) if (k in store) out[k] = store[k];
      return JSON.stringify(out);
    },
    storageSet(itemsJson) {
      Object.assign(store, JSON.parse(itemsJson));
    },
    storageRemove(keysJson) {
      for (const k of JSON.parse(keysJson) as string[]) delete store[k];
    },
    sendToEngine(envelopeJson) {
      engineDom.window.__daAppCallbacks?.onMessage?.(envelopeJson);
    },
    sendToClient(_tabId, envelopeJson) {
      clientDom.window.__daAppCallbacks?.onMessage?.(envelopeJson);
    },
    portOpen(portId, name) {
      if (who === 'client') engineDom.window.__daAppCallbacks?.onPortOpen?.(portId, name);
    },
    portPost(portId, from, msgJson) {
      const target = from === 'client' ? engineDom.window : clientDom.window;
      target.__daAppCallbacks?.onPortMessage?.(portId, msgJson);
    },
    portClose(portId, from) {
      const target = from === 'client' ? engineDom.window : clientDom.window;
      target.__daAppCallbacks?.onPortDisconnect?.(portId);
    },
    httpStart(reqId, url, method, _headers, _body, includeDoubanCookies) {
      httpCalls.push({ reqId, url, method, douban: includeDoubanCookies });
    },
    httpAbort(reqId) {
      abortedReqs.push(reqId);
    },
    openOptions() {},
    saveDownload(filename, mime, base64) {
      downloads.push({ filename, mime, base64 });
    },
    notify() {},
    setKeepAlive() {},
    getAppVersion() {
      return '3.8.0';
    },
  });

  return {
    clientWin: clientDom.window,
    engineWin: engineDom.window,
    clientBridge: makeBridge('client'),
    engineBridge: makeBridge('engine'),
    store,
    downloads,
    httpCalls,
    abortedReqs,
  };
}

const origWindow = globalThis.window;
const origDocument = globalThis.document;
const origFetch = globalThis.fetch;
const origChrome = (globalThis as unknown as { chrome?: unknown }).chrome;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
  globalThis.fetch = origFetch;
  (globalThis as unknown as { chrome: unknown }).chrome = origChrome;
});

describe('App Shim：消息、Port、存储', () => {
  it('client 发 sendMessage，engine 收到后异步回包，client 拿到完整结果', async () => {
    const h = createPairHarness();

    // 在 engine 上下文装 shim 并注册监听
    (globalThis as unknown as { window: unknown }).window = h.engineWin;
    installAppShim('engine', h.engineBridge);
    const engineChrome = (globalThis as unknown as { chrome: typeof chrome }).chrome;
    engineChrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      const m = msg as { ping?: string };
      if (m.ping === 'hello') {
        setTimeout(() => sendResponse({ ok: true, echo: 'world' }), 5);
        return true;
      }
      return false;
    });

    // 在 client 上下文装 shim 并发消息
    (globalThis as unknown as { window: unknown }).window = h.clientWin;
    installAppShim('client', h.clientBridge);
    const clientChrome = (globalThis as unknown as { chrome: typeof chrome }).chrome;
    const reply = await clientChrome.runtime.sendMessage({ ping: 'hello' });
    expect(reply).toEqual({ ok: true, echo: 'world' });
  });

  it('Port 双向推流和断开正常传递', () => {
    const h = createPairHarness();
    const receivedOnClient: unknown[] = [];
    const receivedOnEngine: unknown[] = [];

    (globalThis as unknown as { window: unknown }).window = h.engineWin;
    installAppShim('engine', h.engineBridge);
    const engineChrome = (globalThis as unknown as { chrome: typeof chrome }).chrome;
    engineChrome.runtime.onConnect.addListener((port) => {
      port.onMessage.addListener((m) => {
        receivedOnEngine.push(m);
        port.postMessage({ progress: 50 });
      });
    });

    (globalThis as unknown as { window: unknown }).window = h.clientWin;
    installAppShim('client', h.clientBridge);
    const clientChrome = (globalThis as unknown as { chrome: typeof chrome }).chrome;
    const port = clientChrome.runtime.connect({ name: 'watch' });
    port.onMessage.addListener((m) => receivedOnClient.push(m));
    port.postMessage({ topicId: '506' });

    expect(receivedOnEngine).toEqual([{ topicId: '506' }]);
    expect(receivedOnClient).toEqual([{ progress: 50 }]);
  });

  it('storage.local 跨 client 和 engine 互通（不随页面 origin 隔离）', async () => {
    const h = createPairHarness();
    (globalThis as unknown as { window: unknown }).window = h.clientWin;
    installAppShim('client', h.clientBridge);
    const clientChrome = (globalThis as unknown as { chrome: typeof chrome }).chrome;
    await clientChrome.storage.local.set({ apiKey: 'test-123' });

    (globalThis as unknown as { window: unknown }).window = h.engineWin;
    installAppShim('engine', h.engineBridge);
    const engineChrome = (globalThis as unknown as { chrome: typeof chrome }).chrome;
    const got = await engineChrome.storage.local.get('apiKey');
    expect(got).toEqual({ apiKey: 'test-123' });
  });

  it('storage.local.remove 会派发只带 oldValue 的 onChanged，并支持 removeListener', async () => {
    const h = createPairHarness();
    (globalThis as unknown as { window: unknown }).window = h.clientWin;
    installAppShim('client', h.clientBridge);
    const clientChrome = (globalThis as unknown as { chrome: typeof chrome }).chrome;
    const events: Array<{ changes: Record<string, { newValue?: unknown; oldValue?: unknown }>; area: string }> = [];
    const listener = (
      changes: Record<string, { newValue?: unknown; oldValue?: unknown }>,
      area: string,
    ) => {
      events.push({ changes, area });
    };
    clientChrome.storage.onChanged.addListener(listener);

    await clientChrome.storage.local.set({ da_theme_v1: 'dark', keep: 1 });
    events.length = 0;
    await clientChrome.storage.local.remove('da_theme_v1');
    expect(events).toHaveLength(1);
    expect(events[0]?.area).toBe('local');
    const change = events[0]?.changes['da_theme_v1'];
    expect(change?.oldValue).toBe('dark');
    expect(change && 'newValue' in change).toBe(false);

    clientChrome.storage.onChanged.removeListener(listener);
    await clientChrome.storage.local.remove('keep');
    expect(events).toHaveLength(1);
  });
});

describe('原生 OkHttp Fetch（SSE 流式分片与 Abort）', () => {
  it('能把原生推过来的 chunk 组合成标准 ReadableStream 供流式消费', async () => {
    const h = createPairHarness();
    (globalThis as unknown as { window: unknown }).window = h.engineWin;
    const nativeFetch = createNativeFetch(h.engineBridge, () => true);

    const promise = nativeFetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      body: '{"stream":true}',
    });

    expect(h.httpCalls).toHaveLength(1);
    const call = h.httpCalls[0]!;
    expect(call.douban).toBe(false);

    const cb = h.engineWin.__daAppCallbacks!;
    cb.onHttpHead?.(call.reqId, 200, JSON.stringify({ 'content-type': 'text/event-stream' }));
    const resp = await promise;
    expect(resp.status).toBe(200);

    cb.onHttpChunk?.(call.reqId, btoa('data: {"a":1}\n\n'));
    cb.onHttpChunk?.(call.reqId, btoa('data: [DONE]\n\n'));
    cb.onHttpDone?.(call.reqId, '');

    const text = await resp.text();
    expect(text).toBe('data: {"a":1}\n\ndata: [DONE]\n\n');
  });

  it('访问豆瓣接口时自动标记 includeDoubanCookies=true', () => {
    const h = createPairHarness();
    (globalThis as unknown as { window: unknown }).window = h.engineWin;
    const nativeFetch = createNativeFetch(h.engineBridge, () => true);
    void nativeFetch('https://m.douban.com/rexxar/api/v2/group/topic/1/comments');
    expect(h.httpCalls[0]?.douban).toBe(true);
  });

  it('AbortSignal 取消时立即通知原生 httpAbort 并拒绝 Promise', async () => {
    const h = createPairHarness();
    (globalThis as unknown as { window: unknown }).window = h.engineWin;
    const nativeFetch = createNativeFetch(h.engineBridge, () => true);
    const ac = new AbortController();

    const p = nativeFetch('https://api.deepseek.com/v1', { signal: ac.signal });
    const reqId = h.httpCalls[0]!.reqId;
    ac.abort();

    await expect(p).rejects.toThrow();
    expect(h.abortedReqs).toEqual([reqId]);
  });
});

describe('下载拦截与豆瓣网页净化', () => {
  it('拦截 blob: a[download].click() 并转交原生保存', async () => {
    const h = createPairHarness();
    (globalThis as unknown as { window: unknown }).window = h.clientWin;
    (globalThis as unknown as { document: unknown }).document = h.clientWin.document;

    let seq = 0;
    h.clientWin.URL.createObjectURL = () => `blob:test/${++seq}`;
    h.clientWin.URL.revokeObjectURL = () => {};

    installDownloadInterceptor(h.clientBridge);
    const blob = new Blob(['{"ok":true}'], { type: 'application/json' });
    const url = h.clientWin.URL.createObjectURL(blob);
    const a = h.clientWin.document.createElement('a');
    a.href = url;
    a.download = 'history.json';
    a.click();

    await new Promise((r) => setTimeout(r, 40));
    expect(h.downloads).toHaveLength(1);
    expect(h.downloads[0]?.filename).toBe('history.json');
    expect(atob(h.downloads[0]!.base64)).toBe('{"ok":true}');
  });

  it('douban:// 链接被改写成可打开的网页地址（不再是点了没反应），拆不出来的才拦掉', () => {
    const dom = new JSDOM(
      `<!doctype html><html><head></head><body>
        <a id="app-link" href="douban://douban.com/group/topic/1">打开豆瓣App</a>
        <a id="dispatch-link" href="https://www.douban.com/doubanapp/dispatch?uri=%2Fgroup%2Ftopic%2F2">dispatch</a>
        <a id="broken-link" href="https://www.douban.com/doubanapp/dispatch">拆不出来</a>
        <a id="topic-link" href="/group/topic/123/">正常帖子</a>
      </body></html>`,
      { url: 'https://m.douban.com/group/1/' },
    );
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;

    installDoubanCleaner();

    const appLink = dom.window.document.getElementById('app-link') as HTMLAnchorElement;
    const dispatchLink = dom.window.document.getElementById('dispatch-link') as HTMLAnchorElement;
    const brokenLink = dom.window.document.getElementById('broken-link') as HTMLAnchorElement;
    const topicLink = dom.window.document.getElementById('topic-link') as HTMLAnchorElement;

    // 安装时就改写好了：点下去会真的打开那一页
    expect(appLink.getAttribute('href')).toBe('https://www.douban.com/group/topic/1');
    expect(dispatchLink.getAttribute('href')).toBe('https://www.douban.com/group/topic/2');

    const appEv = new dom.window.MouseEvent('click', { bubbles: true, cancelable: true });
    appLink.dispatchEvent(appEv);
    expect(appEv.defaultPrevented).toBe(false);

    const topicEv = new dom.window.MouseEvent('click', { bubbles: true, cancelable: true });
    topicLink.dispatchEvent(topicEv);
    expect(topicEv.defaultPrevented).toBe(false);

    // 参数缺失、还原不出真实地址的，才继续拦住（避免跳到豆瓣首页或错误页）
    const brokenEv = new dom.window.MouseEvent('click', { bubbles: true, cancelable: true });
    brokenLink.dispatchEvent(brokenEv);
    expect(brokenEv.defaultPrevented).toBe(true);
  });

  it('自适应排版模式可动态开关 viewport 与单栏 CSS（供顶栏切换用）', () => {
    const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', {
      url: 'https://www.douban.com/group/topic/123/',
    });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;

    setResponsiveMode(true);
    expect(dom.window.document.getElementById('da-app-viewport-meta')).toBeTruthy();
    expect(dom.window.document.getElementById('da-app-responsive-style')).toBeTruthy();

    setResponsiveMode(false);
    expect(dom.window.document.getElementById('da-app-viewport-meta')).toBeNull();
    expect(dom.window.document.getElementById('da-app-responsive-style')).toBeNull();
  });

  it('登录路径保持官方移动版，而 /passport/setting 设置页继续走自适应排版', () => {
    expect(isDoubanLoginPage({ hostname: 'accounts.douban.com', pathname: '/passport/login' })).toBe(true);
    expect(isDoubanLoginPage({ hostname: 'accounts.douban.com', pathname: '/passport/setting' })).toBe(false);

    const loginDom = new JSDOM('<!doctype html><html><head></head><body></body></html>', {
      url: 'https://accounts.douban.com/passport/login',
    });
    (globalThis as unknown as { window: unknown }).window = loginDom.window;
    (globalThis as unknown as { document: unknown }).document = loginDom.window.document;
    installDoubanCleaner();
    expect(loginDom.window.document.getElementById('da-app-clean-style')).toBeNull();

    const settingDom = new JSDOM('<!doctype html><html><head></head><body></body></html>', {
      url: 'https://accounts.douban.com/passport/setting',
    });
    (globalThis as unknown as { window: unknown }).window = settingDom.window;
    (globalThis as unknown as { document: unknown }).document = settingDom.window.document;
    installDoubanCleaner();
    expect(settingDom.window.document.getElementById('da-app-responsive-style')).toBeTruthy();
  });

  it('小组主页保留加入小组按钮到主栏，同时折叠小组简介成一行', () => {
    const dom = new JSDOM(
      `<!doctype html><html><head></head><body>
        <div id="content">
          <div class="grid-16-8">
            <div class="article">
              <h1>测试小组</h1>
              <div class="group-board">很长的小组简介与组规内容</div>
            </div>
            <div class="aside">
              <a href="/group/12345/join" class="bn-join">申请加入小组</a>
            </div>
          </div>
        </div>
      </body></html>`,
      { url: 'https://www.douban.com/group/12345/' },
    );
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;

    simplifyGroupChrome(dom.window.document);
    const bar = dom.window.document.querySelector('.da-group-actions-bar');
    expect(bar?.textContent).toContain('申请加入小组');

    const board = dom.window.document.querySelector('.group-board') as HTMLElement;
    const toggle = dom.window.document.querySelector('.da-intro-toggle') as HTMLButtonElement;
    expect(board.classList.contains('da-intro-collapsed')).toBe(true);
    expect(toggle.textContent).toContain('点击查看');
    toggle.click();
    expect(board.classList.contains('da-intro-collapsed')).toBe(false);
  });

  it('parsePaginator 自动识别帖子(100步长)与小组(25步长)翻页并保留查询参数', () => {
    const topicDom = new JSDOM(
      `<div class="paginator">
        <span class="prev"><a href="?start=0">&lt;前页</a></span>
        <a href="?start=0">1</a>
        <span class="thispage" data-total-page="12">2</span>
        <a href="?start=200">3</a>
        <span class="next"><a href="?start=200">后页&gt;</a></span>
      </div>`,
    );
    const tInfo = parsePaginator(topicDom.window.document, 'https://www.douban.com/group/topic/999/?start=100');
    expect(tInfo?.currentPage).toBe(2);
    expect(tInfo?.totalPages).toBe(12);
    expect(tInfo?.step).toBe(100);
    expect(tInfo?.pageUrl(1)).toBe('https://www.douban.com/group/topic/999/?start=0');
    expect(tInfo?.pageUrl(8)).toBe('https://www.douban.com/group/topic/999/?start=700');

    const searchDom = new JSDOM(
      `<div class="paginator">
        <span class="thispage">1</span>
        <a href="?cat=1013&q=test&start=20">2</a>
        <a href="?cat=1013&q=test&start=80">5</a>
      </div>`,
    );
    const sInfo = parsePaginator(searchDom.window.document, 'https://www.douban.com/group/search?cat=1013&q=test');
    expect(sInfo?.step).toBe(20);
    expect(sInfo?.totalPages).toBe(5);
    expect(sInfo?.pageUrl(3)).toBe('https://www.douban.com/group/search?cat=1013&q=test&start=40');
  });

  it('mountQuickNav 挂出回顶/到底/选页胶囊，点击页码弹出触屏翻页网格且让 AI 按钮暂避', () => {
    const dom = new JSDOM(
      `<!doctype html><html><body>
        <div id="douban-ai-analyzer-host"></div>
        <div class="paginator">
          <span class="thispage" data-total-page="6">2</span>
          <a href="?start=0">1</a>
          <a href="?start=200">3</a>
        </div>
      </body></html>`,
      { url: 'https://www.douban.com/group/topic/999/?start=100' },
    );
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;

    mountQuickNav(dom.window.document);
    const aiHost = dom.window.document.getElementById('douban-ai-analyzer-host') as HTMLElement;
    const host = dom.window.document.getElementById('da-quick-nav-host');
    const shadow = host?.shadowRoot;
    expect(shadow?.querySelectorAll('.qn-btn')).toHaveLength(3);
    const pageBtn = shadow?.querySelector('.qn-page') as HTMLButtonElement;
    expect(pageBtn.textContent).toBe('2/6');

    pageBtn.click();
    expect(shadow?.querySelectorAll('.qn-cell')).toHaveLength(6);
    expect(shadow?.querySelector('.qn-cell.active')?.textContent).toBe('2');
    // 弹出翻页面板时 AI 按钮暂避（不再挡住第 5 / 10 页）
    expect(aiHost.style.visibility).toBe('hidden');

    (shadow?.querySelector('.qn-close') as HTMLButtonElement).click();
    expect(aiHost.style.visibility).toBe('');
  });

  it('豆邮私信页、豆瓣设置页与我的小组目录不挂载快捷跳楼/翻页胶囊', () => {
    expect(shouldShowQuickNav('https://www.douban.com/doumail/')).toBe(false);
    expect(shouldShowQuickNav('https://www.douban.com/doumail/12345/')).toBe(false);
    expect(shouldShowQuickNav('https://www.douban.com/group/mine')).toBe(false);
    expect(shouldShowQuickNav('https://www.douban.com/group/people/123/joins')).toBe(false);
    expect(shouldShowQuickNav('https://accounts.douban.com/passport/setting')).toBe(false);
    expect(shouldShowQuickNav('https://www.douban.com/group/728481/')).toBe(true);
    expect(shouldShowQuickNav('https://www.douban.com/group/topic/999/')).toBe(true);
  });
});
