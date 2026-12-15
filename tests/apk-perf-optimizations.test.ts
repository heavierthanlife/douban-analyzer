import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  clearTopicCache,
  readCachedTopic,
  readCachedTopicFloor,
  setTopicCacheStorage,
  topicCacheKey,
  topicReadPosKey,
  writeCachedReadFloor,
  writeCachedTopicPage,
  type CacheStorage,
} from '../src/app/native-ui/topic-cache.js';
import { appendLog, readLogs } from '../src/background/logs.js';
import { TaskRegistry } from '../src/background/tasks.js';
import { installNativeViews } from '../src/app/native-ui/native-views.js';
import { createNativeFetch, type AndroidBridgeApi } from '../src/app/shim.js';
import { fetchHtmlViaIframe } from '../src/app/native-ui/page-fetch.js';
import { ensurePanelLoaded } from '../src/app/client.js';
import { buildDoubanImageFallbacks, saveCurrentImage } from '../src/app/native-ui/lightbox.js';
import { installThirdPartyLinkInterceptor } from '../src/app/native-ui/third-party-links.js';
import type { StorageLike } from '../src/background/storage.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;
const origFetch = globalThis.fetch;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
  globalThis.fetch = origFetch;
  setTopicCacheStorage(null);
});

describe('APK 丝滑度专项回归：阅读进度拆键、日志去抖、增量 DOM 与输入法不断词', () => {
  it('writeCachedReadFloor 只写 ~35B 微键，零重写大体积楼层缓存，且读取/清理完全一致', () => {
    const map = new Map<string, string>();
    const writes: string[] = [];
    const gets: string[] = [];
    const store: CacheStorage = {
      getItem: (k) => {
        gets.push(k);
        return map.get(k) ?? null;
      },
      setItem: (k, v) => {
        writes.push(k);
        map.set(k, v);
      },
      removeItem: (k) => {
        map.delete(k);
      },
      get length() {
        return map.size;
      },
      key: (i) => [...map.keys()][i] ?? null,
    };
    setTopicCacheStorage(store);

    writeCachedTopicPage({
      topicId: '5001',
      url: 'https://www.douban.com/group/topic/5001/',
      title: '长帖缓存测试',
      pageSize: 100,
      totalPages: 5,
      start: 0,
      comments: [
        {
          cid: 'c1',
          floor: 1,
          authorName: '甲',
          authorId: 'u1',
          authorAvatar: '',
          isOp: false,
          createdAt: '2026-12-14',
          ipLocation: '北京',
          contentHtml: '<p>正文</p>',
          images: [],
          likes: 3,
          isLiked: false,
          quoteAuthor: '',
          quoteText: '',
        },
      ],
      at: 1000,
    });

    writes.length = 0;
    writeCachedReadFloor('5001', 42, 2000);
    // 绝不触碰主页面缓存键
    expect(writes).toEqual([topicReadPosKey('5001')]);
    expect(map.get(topicReadPosKey('5001'))!.length).toBeLessThan(64);

    // 轻量读取楼层号：甚至不触发主缓存 getItem
    gets.length = 0;
    expect(readCachedTopicFloor('5001')).toBe(42);
    expect(gets).toEqual([topicReadPosKey('5001')]);

    // 完整读取自动合并最新 readFloor
    const merged = readCachedTopic('5001');
    expect(merged?.readFloor).toBe(42);
    expect(merged?.readAt).toBe(2000);
    expect(Object.keys(merged?.pages ?? {})).toEqual(['0']);

    clearTopicCache('5001');
    expect(readCachedTopic('5001')).toBeNull();
    expect(map.has(topicReadPosKey('5001'))).toBe(false);
    expect(map.has(topicCacheKey('5001'))).toBe(false);
  });

  it('appendLog 同一月份只触发一次全库扫描清理，且高并发写入串行不丢条', async () => {
    const bag: Record<string, unknown> = {
      'analysisLog_2025-01': [{ id: 'stale', time: 1, level: 'info', step: 'old' }],
    };
    let fullDumpCount = 0;
    const storage: StorageLike = {
      async get(keys) {
        if (keys === null) {
          fullDumpCount += 1;
          return { ...bag };
        }
        const list = Array.isArray(keys) ? keys : [keys];
        const out: Record<string, unknown> = {};
        for (const k of list) if (k in bag) out[k] = bag[k];
        return out;
      },
      async set(items) {
        Object.assign(bag, items);
      },
    };

    const fixedNow = Date.parse('2026-12-14T10:00:00Z');
    await Promise.all(
      Array.from({ length: 8 }, (_, idx) =>
        appendLog(
          { storage, now: () => fixedNow + idx },
          { level: 'info', step: 'map', detail: `seg-${idx}` },
        ),
      ),
    );

    // 8 次并发写日志：只做过 1 次 storage.get(null) 旧月清理，且 8 条全部落盘不丢失
    expect(fullDumpCount).toBe(1);
    expect(bag['analysisLog_2025-01']).toEqual([]);
    const logs = await readLogs({ storage });
    expect(logs).toHaveLength(8);
  });

  it('TaskRegistry 流式「合并中…已生成」进度原地更新末尾项，不挤占前置阶段记录', async () => {
    const bag: Record<string, unknown> = {};
    const storage: StorageLike = {
      get: async () => ({ ...bag }),
      set: async (items) => {
        Object.assign(bag, items);
      },
    };
    const reg = new TaskRegistry({ storage, persistDelayMs: 50 });
    const { snapshot } = reg.create({ topicId: '1', url: 'https://www.douban.com/group/topic/1/' });

    await reg.run(snapshot.id, async (ctl) => {
      ctl.progress({ stage: 'fetch-topic', message: '读取话题信息…', percent: 5 });
      ctl.progress({ stage: 'fetch-comments', message: '抓取楼层 100/100', percent: 35 });
      for (let i = 1; i <= 15; i += 1) {
        ctl.progress({ stage: 'reduce', message: `合并中…已生成 ${i * 50} 字`, percent: 90 });
      }
      return { ok: true };
    });

    const done = reg.get(snapshot.id)!;
    expect(done.trail).toEqual(['读取话题信息…', '抓取楼层 100/100', '合并中…已生成 750 字']);
  });

  it('准原生帖子楼：长评展开、折叠开关与加载下一页均保留既有楼层 DOM 实例不重建', async () => {
    const longBody = '长评内容测试'.repeat(80);
    const makeHtml = (start: number, cid: string, uid: string, name: string, text: string, folded = false) => `<!doctype html><html><body>
      <div id="content">
        <h1>增量 DOM 测试帖</h1>
        <div class="topic-content"><div class="topic-doc">
          <h3><span class="from">来自: <a href="/people/op/">楼主</a></span></h3>
          <div class="topic-richtext"><p>主楼正文</p></div>
        </div></div>
        <ul id="comments">
          <li class="comment-item ${folded ? 'folded' : ''}" data-cid="${cid}">
            <div class="user-face"><a href="/people/${uid}/"><img src="https://img9.doubanio.com/icon/${uid}.jpg" /></a></div>
            <div class="reply-doc"><h4><a href="/people/${uid}/">${name}</a></h4>
              <p class="reply-content">${text}</p>
            </div>
          </li>
        </ul>
        <div class="paginator">
          <span class="thispage" data-total-page="2">${start === 0 ? 1 : 2}</span>
          ${start === 0 ? '<span class="next"><a href="?start=100">后页</a></span>' : ''}
        </div>
        <form name="comment_form" action="/group/topic/88/add_comment"><input type="hidden" name="ck" value="k"></form>
      </div>
    </body></html>`;

    const dom = new JSDOM(makeHtml(0, 'c1', 'u1', '路人甲', longBody), { url: 'https://www.douban.com/group/topic/88/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    globalThis.fetch = (async () =>
      new Response(makeHtml(100, 'c101', 'u2', '路人乙', '第二页新楼层'), { status: 200 })) as typeof fetch;

    installNativeViews();
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    const articleBefore = shadow.querySelector('article.nu-card')!;
    const firstCommentBefore = shadow.querySelector('.nu-comment[data-cid="c1"]')!;
    const avatarImg = firstCommentBefore.querySelector('img.nu-avatar')!;
    expect(avatarImg.getAttribute('loading')).toBe('lazy');
    expect(avatarImg.getAttribute('decoding')).toBe('async');

    // 1. 展开 >300 字长评：原地切换 .nu-clamp，节点本身不被销毁
    const expandBtn = firstCommentBefore.querySelector<HTMLElement>('[data-act="expand-text"]')!;
    expect(expandBtn).toBeTruthy();
    expandBtn.click();
    expect(shadow.querySelector('.nu-comment[data-cid="c1"]')).toBe(firstCommentBefore);
    expect(firstCommentBefore.querySelector('[data-role="comment-body"]')?.classList.contains('nu-clamp')).toBe(false);

    // 2. 加载第 2 页：第 1 页的 .nu-comment 与主楼 <article> 引用保持完全同一 DOM 实例
    shadow.querySelector<HTMLElement>('[data-act="load-more"]')!.click();
    await new Promise((r) => setTimeout(r, 30));
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(2);
    expect(shadow.querySelector('article.nu-card')).toBe(articleBefore);
    expect(shadow.querySelector('.nu-comment[data-cid="c1"]')).toBe(firstCommentBefore);
  });

  it('我的小组目录：连续输入搜索词过滤时 <input> 实例保持不变，不打断中文拼音输入法', () => {
    const html = `<!doctype html><html><body><div id="content"><div class="group-list"><ul>
      <li><div class="title"><a href="https://www.douban.com/group/111/">我离不开音综</a></div></li>
      <li><div class="title"><a href="https://www.douban.com/group/222/">国产剧讨论组</a></div></li>
    </ul></div></div></body></html>`;
    const dom = new JSDOM(html, { url: 'https://www.douban.com/group/people/u1/joins' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;

    installNativeViews();
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    const inputBefore = shadow.querySelector<HTMLInputElement>('[data-role="dir-search"]')!;
    expect(shadow.querySelectorAll('.nu-dir-card')).toHaveLength(2);

    inputBefore.value = '音综';
    inputBefore.dispatchEvent(new dom.window.Event('input', { bubbles: true }));

    const inputAfter = shadow.querySelector<HTMLInputElement>('[data-role="dir-search"]')!;
    expect(inputAfter).toBe(inputBefore);
    expect(shadow.querySelectorAll('.nu-dir-card')).toHaveLength(1);
    expect(shadow.querySelector('.nu-dir-name')?.textContent).toContain('我离不开音综');
  });

  it('createNativeFetch 支持 onHttpComplete 单次直出并剥离内部 X-DA-Native-Doc 标记头', async () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    let capturedHeaders = '';
    const bridge = {
      httpStart: (reqId: string, _url: string, _method: string, headersJson: string) => {
        capturedHeaders = headersJson;
        const b64 = Buffer.from('<html><body>ok-single-shot</body></html>', 'utf8').toString('base64');
        dom.window.__daAppCallbacks?.onHttpComplete?.(reqId, 200, '{"content-type":"text/html"}', b64);
      },
      httpAbort: () => {},
    } as unknown as AndroidBridgeApi;

    const nfetch = createNativeFetch(bridge, (_url, init) => {
      const h = new Headers(init?.headers);
      return h.get('x-da-native-doc') === '1';
    });
    const resp = await nfetch('https://www.douban.com/notification/', {
      headers: { 'X-DA-Native-Doc': '1', 'Sec-Fetch-Mode': 'navigate' },
    });
    expect(resp.status).toBe(200);
    expect(await resp.text()).toContain('ok-single-shot');
    expect(capturedHeaders.toLowerCase()).not.toContain('x-da-native-doc');
    expect(capturedHeaders.toLowerCase()).toContain('sec-fetch-mode');
  });

  it('createNativeFetch：回传 finalUrl/redirected、204/304 不抛 TypeError，且仅对 stream:true POST 带 x-da-stream', async () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    const seenHeaders: Record<string, string>[] = [];
    let mode: 'redirect' | 'no-content' | 'stream' | 'normal-post' = 'redirect';
    const bridge = {
      httpStart: (reqId: string, _url: string, _method: string, headersJson: string) => {
        seenHeaders.push(JSON.parse(headersJson) as Record<string, string>);
        if (mode === 'redirect') {
          const b64 = Buffer.from('<html>sorry</html>', 'utf8').toString('base64');
          dom.window.__daAppCallbacks?.onHttpComplete?.(
            reqId,
            200,
            '{"content-type":"text/html"}',
            b64,
            'https://www.douban.com/misc/sorry?original-url=x',
            true,
          );
        } else if (mode === 'no-content') {
          dom.window.__daAppCallbacks?.onHttpComplete?.(reqId, 204, '{}', '', 'https://www.douban.com/ping', false);
        } else {
          const b64 = Buffer.from('{"ok":true}', 'utf8').toString('base64');
          dom.window.__daAppCallbacks?.onHttpComplete?.(reqId, 200, '{"content-type":"application/json"}', b64);
        }
      },
      httpAbort: () => {},
    } as unknown as AndroidBridgeApi;

    const nfetch = createNativeFetch(bridge, () => true);

    mode = 'redirect';
    const r1 = await nfetch('https://www.douban.com/notification/');
    expect(r1.url).toContain('/misc/sorry');
    expect(r1.redirected).toBe(true);

    mode = 'no-content';
    const r2 = await nfetch('https://www.douban.com/ping');
    expect(r2.status).toBe(204);

    mode = 'stream';
    await nfetch('https://api.example.com/v1/chat/completions', {
      method: 'POST',
      body: JSON.stringify({ model: 'm', stream: true }),
    });
    expect(seenHeaders[2]?.['x-da-stream']).toBe('1');

    mode = 'normal-post';
    await nfetch('https://api.example.com/v1/chat/completions', {
      method: 'POST',
      body: JSON.stringify({ model: 'm', stream: false }),
    });
    expect(seenHeaders[3]?.['x-da-stream']).toBeUndefined();
  });

  it('page-fetch：原生桥遇到 /misc/sorry 重定向或登录拦截页时返回 null 并回退 iframe；正常正文不建 iframe', async () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = { httpStart: () => {} };

    const validHtml = `<!doctype html><html><head><title>我的提醒</title></head><body><div class="notify-mod">${'正文'.repeat(120)}</div></body></html>`;
    const sorryHtml = `<!doctype html><html><head><title>禁止访问</title></head><body><div>检测到有异常请求${'x'.repeat(220)}</div></body></html>`;

    // 1) 正常 HTML：直接命中原生桥，不插入 iframe
    globalThis.fetch = (async () => {
      const r = new Response(validHtml, { status: 200 });
      Object.defineProperty(r, 'url', { value: 'https://www.douban.com/notification/' });
      return r;
    }) as typeof fetch;
    const gotOk = await fetchHtmlViaIframe('https://www.douban.com/notification/', 1000, 10);
    expect(gotOk).toContain('notify-mod');
    expect(dom.window.document.querySelector('iframe')).toBeNull();

    // 2) 重定向到 /misc/sorry：必须判为拦截并尝试回退 iframe（jsdom 不执行 iframe 加载，手动派发 error 结束）
    globalThis.fetch = (async () => {
      const r = new Response(sorryHtml, { status: 200 });
      Object.defineProperty(r, 'url', { value: 'https://www.douban.com/misc/sorry' });
      return r;
    }) as typeof fetch;
    const p = fetchHtmlViaIframe('https://www.douban.com/notification/', 500, 10);
    await new Promise((r) => setTimeout(r, 20));
    const frame = dom.window.document.querySelector('iframe');
    expect(frame).not.toBeNull();
    frame!.dispatchEvent(new dom.window.Event('error'));
    expect(await p).toBeNull();
  });

  it('翻页请求失败或返回空页时，加载按钮必须恢复可点击，不能卡死在 disabled', async () => {
    const pageHtml = `<!doctype html><html><body><div id="content">
      <h1>翻页恢复测试</h1>
      <div class="topic-content"><div class="topic-doc">
        <h3><span class="from">来自: <a href="/people/op/">楼主</a></span></h3>
        <div class="topic-richtext"><p>主楼</p></div>
      </div></div>
      <ul id="comments">
        <li class="comment-item" data-cid="c101">
          <div class="reply-doc"><h4><a href="/people/u1/">甲</a></h4><p class="reply-content">101楼</p></div>
        </li>
      </ul>
      <div class="paginator">
        <span class="prev"><a href="?start=0">前页</a></span>
        <span class="thispage" data-total-page="3">2</span>
        <span class="next"><a href="?start=200">后页</a></span>
      </div>
      <form name="comment_form" action="/group/topic/91/add_comment"><input type="hidden" name="ck" value="k"></form>
    </div></body></html>`;

    const dom = new JSDOM(pageHtml, { url: 'https://www.douban.com/group/topic/91/?start=100' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    globalThis.fetch = (async () => {
      throw new Error('network down');
    }) as typeof fetch;

    installNativeViews();
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;

    // 下一页失败 -> 恢复可点
    shadow.querySelector<HTMLButtonElement>('[data-act="load-more"]')!.click();
    await new Promise((r) => setTimeout(r, 40));
    const moreBtn = shadow.querySelector<HTMLButtonElement>('[data-act="load-more"]')!;
    expect(moreBtn.disabled).toBe(false);
    expect(moreBtn.textContent).toContain('加载第 3 页');

    // 上一页失败 -> 恢复可点
    shadow.querySelector<HTMLButtonElement>('[data-act="load-prev"]')!.click();
    await new Promise((r) => setTimeout(r, 40));
    const prevBtn = shadow.querySelector<HTMLButtonElement>('[data-act="load-prev"]')!;
    expect(prevBtn.disabled).toBe(false);
    expect(prevBtn.textContent).toContain('加载第 1 页');
  });

  it('删楼导致同一 cid 楼层号前移时，增量 DOM 必须更新 #楼层 与 data-floor', async () => {
    const makePage = (ids: string[]) => `<!doctype html><html><body><div id="content">
      <h1>楼层号更新测试</h1>
      <div class="topic-content"><div class="topic-doc">
        <h3><span class="from">来自: <a href="/people/op/">楼主</a></span></h3>
        <div class="topic-richtext"><p>主楼</p></div>
      </div></div>
      <ul id="comments">
        ${ids
          .map(
            (cid) => `<li class="comment-item" data-cid="${cid}">
              <div class="reply-doc"><h4><a href="/people/u1/">甲</a></h4><p class="reply-content">同一条正文</p></div>
            </li>`,
          )
          .join('')}
      </ul>
      <div class="paginator"><span class="thispage" data-total-page="1">1</span></div>
      <form name="comment_form" action="/group/topic/92/add_comment"><input type="hidden" name="ck" value="k"></form>
    </div></body></html>`;

    const dom = new JSDOM(makePage(['c1', 'c2']), { url: 'https://www.douban.com/group/topic/92/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    // 点击「刷新最新」时，如果前面删了 c1 导致 c2 前移，但 refreshLatest 是保留 before + 追加新增；
    // 这里直接模拟重进后进楼刷新末页（totalPages=2 进第 1 页，缓存有第 2 页 [c101, c102]，后台重抓第 2 页变成 [c102]）
    const p1 = makePage(['c1']).replace('data-total-page="1">1', 'data-total-page="2">1');
    const p2AfterDelete = makePage(['c102']).replace('data-total-page="1">1', 'data-total-page="2">2');

    const map = new Map<string, string>();
    setTopicCacheStorage({
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, v),
      removeItem: (k) => map.delete(k),
      get length() {
        return map.size;
      },
      key: (i) => [...map.keys()][i] ?? null,
    });
    writeCachedTopicPage({
      topicId: '92',
      url: 'https://www.douban.com/group/topic/92/',
      title: '楼层号更新测试',
      pageSize: 100,
      totalPages: 2,
      start: 100,
      comments: [
        {
          cid: 'c101',
          floor: 101,
          authorName: '甲',
          authorId: 'u1',
          authorAvatar: '',
          isOp: false,
          createdAt: '',
          ipLocation: '',
          contentHtml: '<p>将被删</p>',
          images: [],
          likes: 0,
          isLiked: false,
          quoteAuthor: '',
          quoteText: '',
        },
        {
          cid: 'c102',
          floor: 102,
          authorName: '甲',
          authorId: 'u1',
          authorAvatar: '',
          isOp: false,
          createdAt: '',
          ipLocation: '',
          contentHtml: '<p>同一条正文</p>',
          images: [],
          likes: 0,
          isLiked: false,
          quoteAuthor: '',
          quoteText: '',
        },
      ],
    });

    const dom2 = new JSDOM(p1, { url: 'https://www.douban.com/group/topic/92/' });
    (globalThis as unknown as { window: unknown }).window = dom2.window;
    (globalThis as unknown as { document: unknown }).document = dom2.window.document;
    globalThis.fetch = (async () => new Response(p2AfterDelete, { status: 200 })) as typeof fetch;

    installNativeViews();
    const shadow = dom2.window.document.getElementById('da-native-root')!.shadowRoot!;
    // 首帧缓存里 c102 是 102 楼
    expect(shadow.querySelector('.nu-comment[data-cid="c102"]')?.getAttribute('data-floor')).toBe('102');
    // 后台末页重抓完成后，c101 被删，c102 前移为 101 楼
    await new Promise((r) => setTimeout(r, 60));
    const updatedCard = shadow.querySelector('.nu-comment[data-cid="c102"]')!;
    expect(updatedCard.getAttribute('data-floor')).toBe('101');
    expect(updatedCard.textContent).toContain('#101');
  });

  it('ensurePanelLoaded：script.onerror 走 evalAsset 时等待面板真正就绪，超时失败后允许重试', async () => {
    const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', {
      url: 'https://www.douban.com/group/topic/93/',
    });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;

    let evalCalls = 0;
    let shouldSucceed = false;
    (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
      evalAsset: (name: string) => {
        evalCalls += 1;
        expect(name).toBe('content-panel.js');
        if (shouldSucceed) {
          dom.window.setTimeout(() => {
            (dom.window as unknown as { __DA_PANEL_READY__?: boolean }).__DA_PANEL_READY__ = true;
            dom.window.dispatchEvent(new dom.window.CustomEvent('da:panel-ready'));
          }, 30);
        }
      },
    };

    // 1) 第一次失败超时：返回 false 且清空缓存 promise，允许后续重试
    const p1 = ensurePanelLoaded(120);
    const s1 = dom.window.document.querySelector('script')!;
    s1.dispatchEvent(new dom.window.Event('error'));
    expect(await p1).toBe(false);
    expect(evalCalls).toBe(1);

    // 2) 第二次重试：evalAsset 异步 30ms 后触发 da:panel-ready，resolve(true) 时已就绪
    shouldSucceed = true;
    const p2 = ensurePanelLoaded(500);
    const s2 = dom.window.document.querySelector('script')!;
    s2.dispatchEvent(new dom.window.Event('error'));
    expect(await p2).toBe(true);
    expect((dom.window as unknown as { __DA_PANEL_READY__?: boolean }).__DA_PANEL_READY__).toBe(true);
    expect(evalCalls).toBe(2);
  });
});

describe('原图查看与下载防盗链修复回归', () => {
  it('createNativeFetch 对 *.doubanio.com 图床自动标记豆瓣上下文（携带 Referer/UA 避免 418 防盗链）', async () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    const calls: { url: string; douban: boolean }[] = [];
    const bridge = {
      httpStart: (reqId: string, url: string, _method: string, _headers: string, _body: string, isDouban: boolean) => {
        calls.push({ url, douban: isDouban });
        dom.window.__daAppCallbacks?.onHttpComplete?.(reqId, 200, '{"content-type":"image/jpeg"}', 'AA==');
      },
      httpAbort: () => {},
    } as unknown as AndroidBridgeApi;

    const nfetch = createNativeFetch(bridge, () => true);
    await nfetch('https://img9.doubanio.com/view/group_topic/l/public/p756805546.jpg');
    await nfetch('https://nenya.doubanio.com/view/group_topic/l/public/p756805546.jpg?sa_cv=1&sa_ct=2');
    await nfetch('https://api.deepseek.com/v1/chat/completions');

    expect(calls).toEqual([
      { url: 'https://img9.doubanio.com/view/group_topic/l/public/p756805546.jpg', douban: true },
      { url: 'https://nenya.doubanio.com/view/group_topic/l/public/p756805546.jpg?sa_cv=1&sa_ct=2', douban: true },
      { url: 'https://api.deepseek.com/v1/chat/completions', douban: false },
    ]);
  });

  it('buildDoubanImageFallbacks 自动剥离过期签名参数并生成 img9/img1 备选域名', () => {
    const list = buildDoubanImageFallbacks(
      'https://nenya.doubanio.com/view/group_topic/l/public/p756805546.jpg?sa_cv=abc&sa_ct=6b1cc23d',
    );
    expect(list).toEqual([
      'https://nenya.doubanio.com/view/group_topic/l/public/p756805546.jpg?sa_cv=abc&sa_ct=6b1cc23d',
      'https://img9.doubanio.com/view/group_topic/l/public/p756805546.jpg',
      'https://img1.doubanio.com/view/group_topic/l/public/p756805546.jpg',
    ]);
  });

  it('saveCurrentImage 优先走原生 downloadImage 直连相册通道；无该接口时支持 nenya 403 自动降级 img9', async () => {
    const dom = new JSDOM('<!doctype html><html><body><button id="b1">保存原图</button><button id="b2">保存原图</button></body></html>', {
      url: 'https://www.douban.com/group/topic/1/',
    });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;

    let nativeDownloadedUrl = '';
    (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
      downloadImage: (reqId: string, u: string) => {
        nativeDownloadedUrl = u;
        dom.window.__daAppCallbacks?.onDownloadDone?.(reqId, true, '');
      },
    };
    const btn1 = dom.window.document.getElementById('b1') as HTMLButtonElement;
    await saveCurrentImage('https://img9.doubanio.com/view/group_topic/l/public/p1.jpg', btn1);
    expect(nativeDownloadedUrl).toBe('https://img9.doubanio.com/view/group_topic/l/public/p1.jpg');
    expect(btn1.textContent).toBe('已保存');

    const saved: { name: string; mime: string }[] = [];
    (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
      saveDownload: (name: string, mime: string) => saved.push({ name, mime }),
    };
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const u = String(input);
      if (u.includes('nenya.doubanio.com')) {
        return new Response('', { status: 403 });
      }
      return new Response(new Uint8Array([0xff, 0xd8, 0xff]), {
        status: 200,
        headers: { 'content-type': 'image/jpeg' },
      });
    }) as typeof fetch;

    const btn2 = dom.window.document.getElementById('b2') as HTMLButtonElement;
    await saveCurrentImage('https://nenya.doubanio.com/view/group_topic/l/public/p756805546.jpg?sa_cv=1&sa_ct=2', btn2);
    expect(btn2.textContent).toBe('已保存');
    expect(saved).toHaveLength(1);
    expect(saved[0]?.mime).toBe('image/jpeg');
    expect(saved[0]?.name).toMatch(/^douban-img-\d+\.jpg$/);
  });

  it('原网页外链拦截器不把 *.doubanio.com 原图链接误判为站外第三方链接', () => {
    const dom = new JSDOM(
      `<!doctype html><html><body><a id="raw-img" href="https://img9.doubanio.com/view/group_topic/l/public/p756805546.jpg">查看原图</a></body></html>`,
      { url: 'https://www.douban.com/group/topic/9/' },
    );
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    installThirdPartyLinkInterceptor();

    const ev = new dom.window.MouseEvent('click', { bubbles: true, cancelable: true });
    dom.window.document.getElementById('raw-img')!.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(false);
    expect(dom.window.document.querySelector('[data-da="third-party-link"]')).toBeNull();
  });
});
