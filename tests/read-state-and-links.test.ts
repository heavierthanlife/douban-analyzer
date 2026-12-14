import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { installNativeViews } from '../src/app/native-ui/native-views.js';
import { classifyReadState, clearTopicReads, loadTopicReads, markTopicRead } from '../src/app/native-ui/topic-reads.js';
import { resolveDoubanAppUrl, rewriteAppLinks } from '../src/app/douban-clean.js';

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

const GROUP_HTML = `<!doctype html><html><body>
  <div id="group-info"><h1>我离不开音综</h1></div>
  <div class="aside"><a href="/group/728481/join" class="bn-join">加入小组</a></div>
  <table class="olt">
    <tr><td class="title"><a href="/group/topic/901/">讨论楼甲</a></td><td><a href="/people/a/">组长</a></td><td>50</td><td class="time">12-11 10:00</td></tr>
    <tr><td class="title"><a href="/group/topic/902/">讨论楼乙</a></td><td><a href="/people/b/">路人</a></td><td>88</td><td class="time">12-11 11:00</td></tr>
  </table>
</body></html>`;

function bootGroup(seed?: () => void): { dom: JSDOM; shadow: ShadowRoot } {
  const dom = new JSDOM(GROUP_HTML, { url: 'https://www.douban.com/group/728481/' });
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
  seed?.();
  installNativeViews();
  return { dom, shadow: dom.window.document.getElementById('da-native-root')!.shadowRoot! };
}

function pills(shadow: ShadowRoot): string[] {
  return Array.from(shadow.querySelectorAll('.nu-thread-card')).map(
    (card) => card.querySelector('.nu-read-pill')?.textContent ?? '',
  );
}

describe('楼列表：已读 / 未读 / 有新回复', () => {
  it('没看过的标「未读」，看过且没新回复标「已读」，比上次多了标「+N 新」', () => {
    expect(classifyReadState(undefined, 12)).toEqual({ kind: 'unread', fresh: 0 });
    expect(classifyReadState({ seenReplies: 12, at: 1 }, 12)).toEqual({ kind: 'read', fresh: 0 });
    expect(classifyReadState({ seenReplies: 12, at: 1 }, 20)).toEqual({ kind: 'updated', fresh: 8 });
    // 楼被删了回复（或数字抖动）不能出现负数
    expect(classifyReadState({ seenReplies: 20, at: 1 }, 12)).toEqual({ kind: 'read', fresh: 0 });
  });

  it('列表卡片在「N 回复」旁边显示标记，点开某楼后它变成已读', () => {
    clearTopicReads();
    const first = bootGroup();
    expect(pills(first.shadow)).toEqual(['未读', '未读']);

    // 点开「讨论楼甲」（列表显示 50 回复）→ 记一笔已读
    first.shadow.querySelector<HTMLAnchorElement>('.nu-thread-card[data-tid="901"]')?.click();
    expect(loadTopicReads()['901']?.seenReplies).toBe(50);

    // 重新进组：901 已读，902 仍是未读
    first.dom.window.document.getElementById('da-native-root')!.remove();
    installNativeViews();
    const again = first.dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    expect(pills(again)).toEqual(['已读', '未读']);
  });

  it('回复数比上次多时显示「+N 新」', () => {
    // 必须在 JSDOM 建好之后再写记录：缓存落在该页面的 localStorage 里
    const { shadow } = bootGroup(() => {
      clearTopicReads();
      markTopicRead('901', 40, Date.now());
    });
    // 列表里 901 现在是 50 回复，上次看到 40 → +10 新
    expect(pills(shadow)[0]).toBe('+10 新');
    expect(pills(shadow)[1]).toBe('未读');
  });

  it('markTopicRead 只进不退：点击大卡片后再打开第 1 页不会把 seenReplies 降回去', () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/group/728481/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    clearTopicReads();
    let state = markTopicRead('901', 250, 1000);
    state = markTopicRead('901', 100, 2000, state);
    expect(state['901']?.seenReplies).toBe(250);
    expect(state['901']?.at).toBe(2000);
    state = markTopicRead('901', 265, 3000, state);
    expect(state['901']?.seenReplies).toBe(265);
  });

  it('不经列表直接进楼（历史/引用/原网页入口）也会按最大楼层记入读态，刷新最新后同步跟涨', async () => {
    const topicHtml = (count: number) => {
      const items = Array.from({ length: count }, (_, i) =>
        `<li class="comment-item" data-cid="c${i + 1}"><div class="reply-doc"><h4><a href="/people/u${i}/">用户${i}</a><span class="pubtime">2026-12-11 10:00</span></h4><p class="reply-content">第 ${i + 1} 层</p></div></li>`,
      ).join('');
      return `<!doctype html><html><body>
        <div id="content"><h1>测试楼</h1><div class="topic-content"><div class="topic-doc"><h3><span class="from">来自:<a href="/people/op/">楼主</a></span></h3><div class="topic-richtext"><p>正文</p></div></div></div>
        <ul id="comments" class="topic-reply">${items}</ul></div>
      </body></html>`;
    };

    const dom = new JSDOM(topicHtml(5), { url: 'https://www.douban.com/group/topic/901/' });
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
    globalThis.fetch = (async () => new Response(topicHtml(8), { status: 200 })) as typeof fetch;

    clearTopicReads();
    installNativeViews();
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    // 进楼即登记：加载到 5 层 → seenReplies = 5
    expect(loadTopicReads()['901']?.seenReplies).toBe(5);

    // 楼内点击「↻ 刷新最新」拉到 8 层 → seenReplies 跟涨到 8
    shadow.querySelector<HTMLElement>('[data-act="refresh-latest"]')?.click();
    await new Promise((r) => setTimeout(r, 60));
    expect(loadTopicReads()['901']?.seenReplies).toBe(8);
  });

  it('返回组列表时事件驱动刷新：只重绘变化行、保住首屏楼锚点、失败静默', async () => {
    const updatedGroupHtml = `<!doctype html><html><body>
      <div id="group-info"><h1>我离不开音综</h1></div>
      <div class="aside"><a href="/group/728481/join" class="bn-join">加入小组</a></div>
      <table class="olt">
        <tr><td class="title"><a href="/group/topic/903/">新顶上来的讨论</a></td><td><a href="/people/c/">新人</a></td><td>2</td><td class="time">12-11 12:00</td></tr>
        <tr><td class="title"><a href="/group/topic/901/">讨论楼甲</a></td><td><a href="/people/a/">组长</a></td><td>50</td><td class="time">12-11 10:00</td></tr>
        <tr><td class="title"><a href="/group/topic/902/">讨论楼乙</a></td><td><a href="/people/b/">路人</a></td><td>92</td><td class="time">12-11 11:30</td></tr>
      </table>
    </body></html>`;

    let fetchMode: 'ok' | 'fail' = 'ok';
    globalThis.fetch = (async () => {
      if (fetchMode === 'fail') throw new Error('network down');
      return new Response(updatedGroupHtml, { status: 200 });
    }) as typeof fetch;

    const { dom, shadow } = bootGroup(() => {
      clearTopicReads();
    });
    const card901Before = shadow.querySelector('.nu-thread-card[data-tid="901"]');
    const card902Before = shadow.querySelector('.nu-thread-card[data-tid="902"]');
    expect(pills(shadow)).toEqual(['未读', '未读']);

    // 模拟已滚动到 902 并从 901 读完回来
    Object.defineProperty(dom.window, 'scrollY', { value: 240, configurable: true });
    let scrollByDeltaY = 0;
    dom.window.scrollBy = ((_x: number, y: number) => {
      scrollByDeltaY += y;
    }) as typeof dom.window.scrollBy;

    // 假定 901 在屏幕上方移出，902 是当前可见第一栋楼；903 插入列表后把 902 往下推了 80px
    const origRect = dom.window.HTMLElement.prototype.getBoundingClientRect;
    dom.window.HTMLElement.prototype.getBoundingClientRect = function () {
      const tid = this.dataset?.['tid'];
      const shifted = Boolean(shadow.querySelector('.nu-thread-card[data-tid="903"]'));
      if (tid === '901') return { top: -40, bottom: 20, left: 0, right: 300, width: 300, height: 60, x: 0, y: -40, toJSON() {} };
      if (tid === '902') {
        const top = shifted ? 140 : 60;
        return { top, bottom: top + 60, left: 0, right: 300, width: 300, height: 60, x: 0, y: top, toJSON() {} };
      }
      return origRect.call(this);
    };

    markTopicRead('901', 50, Date.now());
    // 触发返回组列表事件（现在要停留 500ms 才发请求）
    (dom.window as unknown as { __daGroupResume?: () => void }).__daGroupResume?.();
    await new Promise((r) => setTimeout(r, 700));

    // 新帖 903 插入，901 字段未变复用原节点并更新为「已读」，902 回复数变了重建并显示 92 回复
    const cards = Array.from(shadow.querySelectorAll('.nu-thread-card'));
    expect(cards.map((c) => c.getAttribute('data-tid'))).toEqual(['903', '901', '902']);
    expect(shadow.querySelector('.nu-thread-card[data-tid="901"]')).toBe(card901Before);
    expect(shadow.querySelector('.nu-thread-card[data-tid="902"]')).not.toBe(card902Before);
    expect(pills(shadow)).toEqual(['未读', '已读', '未读']);
    expect(shadow.querySelector('.nu-thread-card[data-tid="902"] .nu-reply-pill')?.textContent).toBe('92 回复');
    expect(scrollByDeltaY).toBe(80);

    // 失败静默：过冷却期后切网络失败，列表不丢、不弹报错
    fetchMode = 'fail';
    const origNow = Date.now;
    Date.now = () => origNow() + 6_000;
    try {
      (dom.window as unknown as { __daGroupResume?: () => void }).__daGroupResume?.();
      await new Promise((r) => setTimeout(r, 700));
      expect(shadow.querySelectorAll('.nu-thread-card')).toHaveLength(3);
      expect(shadow.querySelector('.nu-mini-toast')).toBeNull();
    } finally {
      Date.now = origNow;
      dom.window.HTMLElement.prototype.getBoundingClientRect = origRect;
    }
  });
});

describe('豆瓣 App 链接还原', () => {
  it('douban:// 与 doubanapp/dispatch 都能拆成真正的网页地址', () => {
    expect(resolveDoubanAppUrl('douban://douban.com/group/topic/123')).toBe('https://www.douban.com/group/topic/123');
    expect(resolveDoubanAppUrl('douban://group/topic/123/')).toBe('https://www.douban.com/group/topic/123/');
    expect(resolveDoubanAppUrl('https://www.douban.com/doubanapp/dispatch?uri=%2Fgroup%2Ftopic%2F456')).toBe(
      'https://www.douban.com/group/topic/456',
    );
    expect(
      resolveDoubanAppUrl('https://www.douban.com/doubanapp/dispatch?url=https%3A%2F%2Fmovie.douban.com%2Fsubject%2F1%2F'),
    ).toBe('https://movie.douban.com/subject/1/');
    expect(resolveDoubanAppUrl('douban://douban.com/movie/subject/9/')).toBe('https://movie.douban.com/movie/subject/9/');
    expect(resolveDoubanAppUrl('https://www.douban.com/group/111/')).toBeNull();
    expect(resolveDoubanAppUrl('douban://')).toBeNull();
  });

  it('页面里的 target=_blank 与 App 链接会被就地改写成可直接打开的地址', () => {
    const dom = new JSDOM(`<!doctype html><html><body>
      <div id="content">
        <a id="blank" href="https://example.com/a" target="_blank">第三方</a>
        <a id="app" href="douban://douban.com/group/topic/789">App 跳转</a>
        <a id="dispatch" href="https://www.douban.com/doubanapp/dispatch?uri=%2Fgroup%2Ftopic%2F321">dispatch</a>
        <a id="plain" href="https://example.com/b">普通</a>
      </div>
    </body></html>`);
    const doc = dom.window.document;
    const changed = rewriteAppLinks(doc);
    expect(changed).toBeGreaterThanOrEqual(3);

    expect(doc.getElementById('blank')?.getAttribute('target')).toBeNull();
    expect(doc.getElementById('app')?.getAttribute('href')).toBe('https://www.douban.com/group/topic/789');
    expect(doc.getElementById('dispatch')?.getAttribute('href')).toBe('https://www.douban.com/group/topic/321');
    expect(doc.getElementById('plain')?.getAttribute('href')).toBe('https://example.com/b');

    // 幂等：再跑一遍不重复改
    expect(rewriteAppLinks(doc)).toBe(0);
  });
});

describe('组内「只看精华」', () => {
  const ELITE_HTML = `<!doctype html><html><body>
    <div id="group-info"><h1>我离不开音综</h1></div>
    <table class="olt">
      <tr><td class="title"><a href="/group/topic/901/">普通楼</a></td><td><a href="/people/a/">甲</a></td><td>10</td><td class="time">12-11 10:00</td></tr>
      <tr><td class="title"><a href="/group/topic/902/">加精楼</a><span class="elite">精</span></td><td><a href="/people/b/">乙</a></td><td>20</td><td class="time">12-11 11:00</td></tr>
    </table>
  </body></html>`;

  it('点「只看精华」只留下加精的楼，再点恢复全部', () => {
    const dom = new JSDOM(ELITE_HTML, { url: 'https://www.douban.com/group/728481/' });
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
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;

    const tids = (): string[] =>
      Array.from(shadow.querySelectorAll('.nu-thread-card')).map((el) => el.getAttribute('data-tid') ?? '');
    expect(tids()).toEqual(['901', '902']);

    shadow.querySelector<HTMLElement>('[data-gact="elite"]')!.click();
    expect(tids()).toEqual(['902']);
    expect(shadow.querySelector<HTMLElement>('[data-gact="elite"]')!.classList.contains('on')).toBe(true);

    shadow.querySelector<HTMLElement>('[data-gact="elite"]')!.click();
    expect(tids()).toEqual(['901', '902']);
  });
});

describe('组内工具栏：网格等分，不溢出', () => {
  it('没有分类 tabs 时只渲染工具那一行，按钮齐全且不再横向溢出', () => {
    const { shadow } = bootGroup();
    // GROUP_HTML 里没有 .group-cate/tabs，也不该凭空造一行空导航
    expect(shadow.querySelectorAll('.nu-group-row')).toHaveLength(1);
    const row = shadow.querySelector<HTMLElement>('.nu-group-row')!;
    for (const act of ['elite', 'theme']) {
      expect(row.querySelector(`[data-gact="${act}"]`)).toBeTruthy();
    }
    // 「原网页」已删：顶栏的准原生切换按钮已经能切回去
    expect(shadow.querySelector('[data-gact="orig"]')).toBeNull();
    // 工具栏容器不再允许横向溢出（以前「原网页」会被裁掉一半）
    expect(shadow.querySelector('.nu-group-bar')).toBeTruthy();
  });
});
