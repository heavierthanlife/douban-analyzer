/**
 * 从「我的 → 获赞 / 回复」点进来：带 da_cid 定位到那条回复，
 * 但这次进楼的翻页与定位**不记**阅读进度（不写 seenReplies、不写 readFloor）。
 */
import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { installNativeViews } from '../src/app/native-ui/native-views.js';
import { loadTopicReads } from '../src/app/native-ui/topic-reads.js';
import { readCachedTopic, writeCachedReadFloor, writeCachedTopicPage } from '../src/app/native-ui/topic-cache.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;
const origChrome = (globalThis as unknown as { chrome?: unknown }).chrome;
const origFetch = globalThis.fetch;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
  (globalThis as unknown as { chrome?: unknown }).chrome = origChrome;
  globalThis.fetch = origFetch;
});

/** 和真实帖子页同构：带 paginator，楼层 cid 可控 */
function topicPage(start: number, page: number, total: number, ids: string[]): string {
  return `<!doctype html><html><body><div id="content">
    <h1>定位测试楼</h1>
    <div class="topic-content"><div class="topic-doc">
      <h3><span class="from">来自: <a href="/people/op1/">楼主</a></span><span class="create-time">2026-12-11 10:00:00</span></h3>
      <div class="topic-richtext"><p>主楼</p></div>
    </div></div>
    <ul id="comments">
      ${ids
        .map(
          (cid, i) => `<li class="comment-item" data-cid="${cid}">
          <div class="user-face"><a href="/people/u${i}/"></a></div>
          <div class="reply-doc">
            <div class="bg-img-green"><h4><a href="/people/u${i}/">用户${start + i + 1}</a><span class="pubtime">2026-12-11 11:00</span></h4></div>
            <p class="reply-content">第 ${start + i + 1} 层内容</p>
          </div>
        </li>`,
        )
        .join('')}
    </ul>
    <div class="paginator">
      <span class="thispage" data-total-page="${total}">${page}</span>
      ${start + 100 < total * 100 ? `<span class="next"><a href="?start=${start + 100}">后页</a></span>` : ''}
    </div>
  </div></body></html>`;
}

/**
 * 先建 JSDOM 窗口、再执行 seed（写缓存），最后挂载。
 * 注意：writeCachedTopicPage 依赖 window.localStorage，必须在窗口建好之后调用。
 */
function bootWith(html: string, url: string, seed?: () => void): { dom: JSDOM; shadow: ShadowRoot } {
  const dom = new JSDOM(html, { url });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
  seed?.();
  installNativeViews();
  return { dom, shadow: dom.window.document.getElementById('da-native-root')!.shadowRoot! };
}

function boot(html: string, url: string): { dom: JSDOM; shadow: ShadowRoot } {
  const dom = new JSDOM(html, { url });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
  const storage = new Map<string, unknown>();
  (globalThis as unknown as { chrome: unknown }).chrome = {
    storage: {
      local: {
        get: async (keys: string[]) =>
          Object.fromEntries(keys.filter((k) => storage.has(k)).map((k) => [k, storage.get(k)])),
        set: async (items: Record<string, unknown>) => {
          for (const [k, v] of Object.entries(items)) storage.set(k, v);
        },
      },
    },
  };
  installNativeViews();
  return { dom, shadow: dom.window.document.getElementById('da-native-root')!.shadowRoot! };
}

const focusCids = (shadow: ShadowRoot): string[] =>
  Array.from(shadow.querySelectorAll('.nu-comment.nu-cid-focus')).map((el) => el.getAttribute('data-cid') ?? '');

describe('从通知点进来：定位到那条回复，但不记进度', () => {
  it('目标在本页时直接定位，且不写 seenReplies / readFloor', async () => {
    const html = topicPage(0, 1, 1, ['c1', 'c2', 'c3', 'c4', 'c5']);
    globalThis.fetch = (async () => new Response(html, { status: 200 })) as typeof fetch;

    const { dom } = boot(html, 'https://www.douban.com/group/topic/901/?da_cid=c3');
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    await new Promise((r) => setTimeout(r, 60));

    // 定位到了第 3 层并高亮
    expect(focusCids(shadow)).toEqual(['c3']);
    // 但这次进楼不算「读过」：列表徽标不会变成已读
    expect(loadTopicReads()['901']).toBeUndefined();
    // 也不写阅读位置（分界线不动）
    expect(readCachedTopic('901')?.readFloor ?? 0).toBe(0);
    // 有明确提示（顶部提示条 + toast），用户知道这次不记
    expect(shadow.textContent).toContain('不记阅读进度');
    const hint = shadow.querySelector<HTMLElement>('.nu-jump-hint')!;
    const stickyWrap = shadow.querySelector<HTMLElement>('.nu-topic-sticky')!;
    const bar = shadow.querySelector<HTMLElement>('.nu-topic-bar')!;
    expect(hint.textContent).toContain('定位查看中');
    // 提示条与工具条收在同一个 sticky 容器里上下堆叠，不再各占 top:0 互相重合
    expect(stickyWrap.contains(hint)).toBe(true);
    expect(stickyWrap.contains(bar)).toBe(true);
    expect(hint.nextElementSibling).toBe(bar);
  });

  it('目标在后面的页时先翻页再定位，翻页同样不记进度', async () => {
    const page1 = topicPage(0, 1, 2, ['a1', 'a2']);
    const page2 = topicPage(100, 2, 2, ['b1', 'b2']);
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      return new Response(url.includes('start=100') ? page2 : page1, { status: 200 });
    }) as typeof fetch;

    const { dom } = boot(page1, 'https://www.douban.com/group/topic/902/?start=0&da_cid=b2');
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    await new Promise((r) => setTimeout(r, 120));

    expect(focusCids(shadow)).toEqual(['b2']);
    expect(loadTopicReads()['902']).toBeUndefined();
    expect(readCachedTopic('902')?.readFloor ?? 0).toBe(0);
  });

  it('正常进楼（没有 da_cid）仍然照常记进度', async () => {
    const html = topicPage(0, 1, 1, ['c1', 'c2', 'c3']);
    globalThis.fetch = (async () => new Response(html, { status: 200 })) as typeof fetch;

    boot(html, 'https://www.douban.com/group/topic/903/');
    await new Promise((r) => setTimeout(r, 40));

    expect(loadTopicReads()['903']?.seenReplies).toBe(3);
  });
});

describe('长楼：先跳到最后一页找（近期回复都在那儿）', () => {
  it('目标在末页时，不用一页页翻就能定位', async () => {
    const page1 = topicPage(0, 1, 3, ['a1', 'a2']);
    const page2 = topicPage(100, 2, 3, ['b1', 'b2']);
    const page3 = topicPage(200, 3, 3, ['c1', 'c2']);
    const fetched: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      fetched.push(url);
      if (url.includes('start=200')) return new Response(page3, { status: 200 });
      if (url.includes('start=100')) return new Response(page2, { status: 200 });
      return new Response(page1, { status: 200 });
    }) as typeof fetch;

    const { dom } = boot(page1, 'https://www.douban.com/group/topic/906/?da_cid=c2');
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    await new Promise((r) => setTimeout(r, 120));

    expect(focusCids(shadow)).toEqual(['c2']);
    // 直接跳末页：请求里有 start=200，但没走中间那页
    expect(fetched.some((u) => u.includes('start=200'))).toBe(true);
    expect(fetched.some((u) => u.includes('start=100'))).toBe(false);
  });
});

describe('定位阅读与「上次阅读位置」不能打架', () => {
  it('带 da_cid 进楼时不跳到上次读书的位置，也不弹「上次读到」', async () => {
    const html = topicPage(0, 1, 1, ['c1', 'c2', 'c3', 'c4', 'c5']);
    globalThis.fetch = (async () => new Response(html, { status: 200 })) as typeof fetch;

    // 先给这栋楼留下「上次读到第 3 层」的缓存（必须在窗口建好之后写）
    const { shadow } = bootWith(html, 'https://www.douban.com/group/topic/904/?da_cid=c3', () => {
      writeCachedTopicPage({
        topicId: '904',
        url: 'https://www.douban.com/group/topic/904/',
        title: '定位测试楼',
        pageSize: 100,
        totalPages: 1,
        start: 0,
        comments: [],
      });
      writeCachedReadFloor('904', 3);
    });
    expect(readCachedTopic('904')?.readFloor).toBe(3);
    await new Promise((r) => setTimeout(r, 80));

    // 目标层被高亮（定位生效）
    expect(focusCids(shadow)).toEqual(['c3']);
    // 「上次读到 #3」的恢复条没有弹出来（否则就是被拽回老位置）
    expect(shadow.querySelector('.nu-resume-bar')?.hasAttribute('hidden')).toBe(true);
  });

});

describe('楼内顶栏刷新 = 载入全楼缓存', () => {
  it('缓存里的页先自动铺好；再点刷新会说「都已经在页面上」，不重复请求', async () => {
    const page1 = topicPage(0, 1, 2, ['a1', 'a2']);
    const page2 = topicPage(100, 2, 2, ['b1']);
    const fetched: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      fetched.push(url);
      return new Response(url.includes('start=100') ? page2 : page1, { status: 200 });
    }) as typeof fetch;

    // 预置第 2 页缓存（必须在窗口建好之后写）
    const { dom, shadow } = bootWith(page1, 'https://www.douban.com/group/topic/907/', () => {
    writeCachedTopicPage({
      topicId: '907',
      url: 'https://www.douban.com/group/topic/907/',
      title: '缓存测试楼',
      pageSize: 100,
      totalPages: 2,
      start: 100,
      comments: [
        {
          cid: 'b1',
          floor: 101,
          authorName: '乙',
          authorId: 'u2',
          authorAvatar: '',
          isOp: false,
          createdAt: '2026-12-11 11:00',
          ipLocation: '',
          contentHtml: '缓存页内容',
          images: [],
          likes: 0,
          isLiked: false,
          quoteAuthor: '',
          quoteText: '',
        },
      ],
    });
    });

    expect(readCachedTopic('907')?.pages['100']?.comments?.length).toBe(1);
    await new Promise((r) => setTimeout(r, 80));

    // 进楼就把缓存页铺出来了（这是既有行为）
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(3);
    expect(shadow.textContent).toContain('缓存页内容');

    const before = fetched.length;
    (dom.window as unknown as { __daLoadAllCached?: () => void }).__daLoadAllCached?.();
    // 已经不缺页：不重复发请求，并且明说一句
    expect(fetched.length).toBe(before);
    expect(shadow.textContent).toContain('都已经在页面上了');
  });
});

describe('靠近底部的楼层：不盲目向下推 88px（不会掉到地平线下方）', () => {
  it('scrollIntoView 后目标 top 已经在工具条下方（top >= pad）时，不再额外 scrollBy(-88)', async () => {
    const html = topicPage(0, 1, 1, ['c1', 'c2', 'c3']);
    globalThis.fetch = (async () => new Response(html, { status: 200 })) as typeof fetch;

    const dom = new JSDOM(html, { url: 'https://www.douban.com/group/topic/908/?da_cid=c3' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;

    let scrollByCalls = 0;
    dom.window.scrollBy = (() => {
      scrollByCalls += 1;
    }) as typeof dom.window.scrollBy;

    const origRect = dom.window.HTMLElement.prototype.getBoundingClientRect;
    dom.window.HTMLElement.prototype.getBoundingClientRect = function () {
      if (this.dataset?.['cid'] === 'c3') {
        // 模拟目标在页面最底部：scrollIntoView 停在 maxScrollY 时，top=320 已在可视区内
        return { top: 320, bottom: 420, left: 0, right: 300, width: 300, height: 100, x: 0, y: 320, toJSON() {} };
      }
      if (this.classList?.contains('nu-topic-sticky')) {
        return { top: 0, bottom: 80, left: 0, right: 300, width: 300, height: 80, x: 0, y: 0, toJSON() {} };
      }
      return origRect.call(this);
    };

    try {
      installNativeViews();
      await new Promise((r) => setTimeout(r, 80));
      const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
      expect(focusCids(shadow)).toEqual(['c3']);
      expect(scrollByCalls).toBe(0);
    } finally {
      dom.window.HTMLElement.prototype.getBoundingClientRect = origRect;
    }
  });
});
