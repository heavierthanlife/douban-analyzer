import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { installNativeViews } from '../src/app/native-ui/native-views.js';
import { classifyReadState, clearTopicReads, loadTopicReads, markTopicRead } from '../src/app/native-ui/topic-reads.js';
import { resolveDoubanAppUrl, rewriteAppLinks } from '../src/app/douban-clean.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;
const origChrome = (globalThis as unknown as { chrome?: unknown }).chrome;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
  (globalThis as unknown as { chrome?: unknown }).chrome = origChrome;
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
