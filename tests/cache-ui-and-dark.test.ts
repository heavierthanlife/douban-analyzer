import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { installNativeViews } from '../src/app/native-ui/native-views.js';
import {
  getCacheCap,
  setCacheCap,
  setTopicCacheStorage,
  topicCacheStats,
  writeCachedTopicPage,
  type CacheStorage,
} from '../src/app/native-ui/topic-cache.js';
import { darkenOriginalPage, restoreOriginalPageColors } from '../src/app/douban-clean.js';
import type { ParsedTopicComment } from '../src/app/native-ui/topic-parser.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;
const origFetch = globalThis.fetch;
const origChrome = (globalThis as unknown as { chrome?: unknown }).chrome;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
  globalThis.fetch = origFetch;
  (globalThis as unknown as { chrome?: unknown }).chrome = origChrome;
  setTopicCacheStorage(null);
});

function settle(ms = 30): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/** 内存版缓存存储：测试里不必依赖 JSDOM 的 localStorage 生命周期 */
function memStore(): CacheStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

function stubScrollIntoView(win: JSDOM['window']): void {
  // jsdom 不实现滚动，跳楼相关的断言先把它兜住
  (win.Element.prototype as unknown as { scrollIntoView: () => void }).scrollIntoView = () => undefined;
}

const TOPIC_HTML = (ids: string[], start: number, total: number): string => `<!doctype html><html><body>
  <div id="content">
    <h1>缓存与页码测试楼</h1>
    <div class="topic-content"><div class="topic-doc">
      <h3><span class="from">来自: <a href="/people/op/">楼主</a></span></h3>
      <div class="topic-richtext"><p>主楼</p></div>
    </div></div>
    <ul id="comments">
      ${ids
        .map(
          (cid, i) => `<li class="comment-item" data-cid="${cid}">
          <div class="user-face"><a href="/people/u${i}/"></a></div>
          <div class="reply-doc"><h4><a href="/people/u${i}/">用户${start + i + 1}</a></h4>
          <p class="reply-content">第 ${start + i + 1} 层</p>
          <div class="operation_div"><a class="comment-vote">赞 (${start + i + 1})</a></div></div>
        </li>`,
        )
        .join('')}
    </ul>
    <div class="paginator">
      ${start > 0 ? `<span class="prev"><a href="?start=${start - 100}">前页</a></span>` : ''}
      <span class="thispage" data-total-page="${total}">${Math.floor(start / 100) + 1}</span>
      ${start + 100 < total * 100 ? `<span class="next"><a href="?start=${start + 100}">后页</a></span>` : ''}
    </div>
    <form name="comment_form" action="/group/topic/9/add_comment"><input type="hidden" name="ck" value="k"></form>
  </div>
</body></html>`;

function boot(html: string, url: string): { dom: JSDOM; shadow: ShadowRoot } {
  const dom = new JSDOM(html, { url });
  stubScrollIntoView(dom.window);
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

function comment(floor: number): ParsedTopicComment {
  return {
    cid: `c${floor}`,
    floor,
    authorName: `用户${floor}`,
    authorId: `u${floor}`,
    authorAvatar: '',
    isOp: false,
    createdAt: '',
    ipLocation: '',
    contentHtml: `<p>第 ${floor} 层</p>`,
    images: [],
    likes: 0,
    isLiked: false,
    quoteAuthor: '',
    quoteText: '',
  };
}

describe('帖子楼：页码跟手 + 跳页不产生新历史', () => {
  it('整座楼缓存过之后，滚动到第 2 页的范围时页码胶囊实时变成 2/2', async () => {
    // 两页都缓存好，进楼即整楼铺开
    writeCachedTopicPage({
      topicId: '9',
      url: 'https://www.douban.com/group/topic/9/',
      title: '缓存与页码测试楼',
      pageSize: 100,
      totalPages: 2,
      start: 0,
      comments: [comment(1), comment(2)],
    });
    writeCachedTopicPage({
      topicId: '9',
      url: 'https://www.douban.com/group/topic/9/',
      title: '缓存与页码测试楼',
      pageSize: 100,
      totalPages: 2,
      start: 100,
      comments: [comment(101), comment(102)],
    });

    const { dom, shadow } = boot(TOPIC_HTML(['c1', 'c2'], 0, 2), 'https://www.douban.com/group/topic/9/');
    expect(shadow.querySelectorAll('.nu-comment').length).toBeGreaterThanOrEqual(4);

    const chip = () => shadow.querySelector('[data-act="page-pick"]')?.textContent ?? '';
    expect(chip()).toContain('第 1/2 页');

    // 造一个「已经滚到第 101 层」的视口：前两页的楼层都在视口上方，101 层贴着顶部
    for (const el of Array.from(shadow.querySelectorAll<HTMLElement>('.nu-comment[data-floor]'))) {
      const floor = Number.parseInt(el.dataset['floor'] ?? '0', 10);
      const top = (floor - 101) * 60;
      el.getBoundingClientRect = () =>
        ({ top, bottom: top + 40, left: 0, right: 0, width: 0, height: 40, x: 0, y: top }) as DOMRect;
    }
    dom.window.dispatchEvent(new dom.window.Event('scroll'));
    await settle(180);

    expect(chip()).toContain('第 2/2 页');
  });

  it('点页码胶囊弹出页码网格，点某一页是「滚过去」而不是再加载一个网页', async () => {
    const { dom, shadow } = boot(TOPIC_HTML(['c1', 'c2'], 0, 2), 'https://www.douban.com/group/topic/9/');
    const hrefBefore = dom.window.location.href;

    shadow.querySelector<HTMLElement>('[data-act="page-pick"]')?.click();
    const cells = shadow.querySelectorAll('.nu-page-cell');
    expect(cells).toHaveLength(2);
    expect(shadow.querySelector('.nu-sheet')?.textContent).toContain('已缓存 1 页');

    // 第 2 页还没缓存：点它会去抓，但绝不动 location（否则返回键会退到上一页而不是回组里）
    globalThis.fetch = (async () => new Response(TOPIC_HTML(['c101'], 100, 2), { status: 200 })) as typeof fetch;
    (shadow.querySelectorAll('.nu-page-cell')[1] as HTMLElement).click();
    await settle(40);

    expect(dom.window.location.href).toBe(hrefBefore);
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(3);
  });

  it('跳页抽屉里能只删掉本楼缓存，不动其它楼', async () => {
    writeCachedTopicPage({
      topicId: 'other',
      url: 'https://www.douban.com/group/topic/other/',
      title: '另一栋楼',
      pageSize: 100,
      totalPages: 1,
      start: 0,
      comments: [comment(1)],
    });
    const { shadow } = boot(TOPIC_HTML(['c1'], 0, 2), 'https://www.douban.com/group/topic/9/');
    // 进楼写回缓存是延后 400ms 的（不卡首屏），等它落盘
    await settle(500);
    expect(topicCacheStats().topics).toBeGreaterThanOrEqual(2);

    shadow.querySelector<HTMLElement>('[data-act="page-pick"]')?.click();
    (shadow.querySelector('[data-sheet="drop-cache"]') as HTMLElement | null)?.click();
    await settle(10);

    const stats = topicCacheStats();
    expect(stats.topics).toBe(1);
    expect(shadow.querySelector('.nu-sheet')).toBeNull();
  });
});

describe('阅读缓存设置：上限可调、可手动清', () => {
  it('目录页的「🗄️ 缓存」抽屉能改上限并清空', async () => {
    const { shadow } = boot(
      `<!doctype html><html><body><div id="content"><div class="group-list"><ul>
        <li><div class="title"><a href="https://www.douban.com/group/111/">吃瓜组</a></div></li>
      </ul></div></div></body></html>`,
      'https://www.douban.com/group/mine',
    );

    // 先塞一栋楼的缓存，抽屉里要能看到占用
    writeCachedTopicPage({
      topicId: 'x1',
      url: 'https://www.douban.com/group/topic/x1/',
      title: '楼',
      pageSize: 100,
      totalPages: 1,
      start: 0,
      comments: [comment(1)],
    });

    shadow.querySelector<HTMLElement>('[data-mact="cache"]')?.click();
    const sheet = shadow.querySelector('.nu-sheet');
    expect(sheet?.textContent).toContain('已缓存楼数');
    expect(sheet?.textContent).toContain('占用空间');

    // 切到 8 MB
    const capBtn = shadow.querySelector<HTMLElement>('[data-cact="cap"][data-bytes="8000000"]');
    expect(capBtn).toBeTruthy();
    capBtn!.click();
    expect(getCacheCap()).toBe(8_000_000);

    // 清空
    (shadow.querySelector('[data-cact="clear"]') as HTMLElement | null)?.click();
    expect(topicCacheStats().topics).toBe(0);
    setCacheCap(4_000_000);
  });
});

describe('暗色：原网页（私信 / 豆瓣设置）真的压得下去', () => {
  it('样式表里有针对输入框、正文、卡片的暗色规则', async () => {
    const fs = await import('node:fs');
    const src = fs.readFileSync(new URL('../src/app/douban-clean.ts', import.meta.url), 'utf8');
    expect(src).toMatch(/html\.da-app-dark textarea/);
    expect(src).toMatch(/html\.da-app-dark input:not\(\[type="checkbox"\]\)/);
    expect(src).toMatch(/html\.da-app-dark :where\(#wrapper, #content, #app, #root\)/);
  });

  it('白底深字的卡片会被计算样式兜底压暗，切回亮色能还原', () => {
    const dom = new JSDOM(
      `<!doctype html><html class="da-app-dark"><body>
        <div id="content"><div id="card" style="background:#ffffff;color:#333333;border:1px solid #eeeeee">私信正文</div></div>
      </body></html>`,
      { url: 'https://www.douban.com/doumail/' },
    );
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;

    darkenOriginalPage();
    const card = dom.window.document.getElementById('card')!;
    expect(card.style.backgroundColor).toBe('rgb(27, 31, 36)');
    expect(card.style.color).toBe('rgb(230, 232, 235)');

    dom.window.document.documentElement.classList.remove('da-app-dark');
    restoreOriginalPageColors();
    expect(card.style.backgroundColor).toBe('');
    expect(card.style.color).toBe('');
  });

  it('准原生界面接管时不再重复算样式（原页面已隐藏）', () => {
    const dom = new JSDOM(
      `<!doctype html><html class="da-app-dark"><body><div id="da-native-root"></div>
        <div id="content"><div id="card" style="background:#ffffff">x</div></div></body></html>`,
      { url: 'https://www.douban.com/group/111/' },
    );
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    darkenOriginalPage();
    // 没被我们改过：还是原来那条内联白底
    expect(dom.window.document.getElementById('card')!.style.backgroundColor).toBe('rgb(255, 255, 255)');
  });
});

beforeEach(() => {
  setTopicCacheStorage(memStore());
});
