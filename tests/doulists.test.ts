import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  currentUserId,
  fetchAvailableDoulists,
  parseDoulists,
} from '../src/app/native-ui/douban-actions.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;
const origFetch = globalThis.fetch;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
  globalThis.fetch = origFetch;
});

describe('收藏夹解析：只认自己的豆列，不拿推荐/关注列表凑数', () => {
  it('解析豆列页里的收藏夹（id + 名字），跳过创建入口', () => {
    // parseDoulists 需要页面自己的 DOMParser
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/doulist/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    const list = parseDoulists(`<!doctype html><html><body>
      <div id="content"><ul>
        <li><a href="/doulist/555/">看剧记录</a></li>
        <li><a href="/doulist/777/">综艺吐槽</a></li>
        <li><a href="/doulist/create">创建豆列</a></li>
        <li><a href="/doulist/555/">看剧记录</a></li>
      </ul></div>
    </body></html>`);
    expect(list).toEqual([
      { id: '555', name: '看剧记录' },
      { id: '777', name: '综艺吐槽' },
    ]);
  });

  it('从顶栏账号入口认出 uid', () => {
    const dom = new JSDOM(`<!doctype html><html><body>
      <div id="db-global-nav"><a href="https://www.douban.com/people/189743633/">我</a></div>
    </body></html>`, { url: 'https://www.douban.com/group/topic/1/' });
    expect(currentUserId(dom.window.document)).toBe('189743633');
  });

  it('私密豆列（条目里带「私密」）会被标记出来，公开的不加标记', () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/doulist/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    const list = parseDoulists(`<!doctype html><html><body><div id="content"><ul>
      <li><a href="/doulist/555/">看剧记录</a><span class="tag">私密</span></li>
      <li><a href="/doulist/777/">综艺吐槽</a></li>
    </ul></div></body></html>`);
    expect(list).toEqual([
      { id: '555', name: '看剧记录', private: true },
      { id: '777', name: '综艺吐槽' },
    ]);
  });
});

describe('可选收藏夹接口：分页拉全、私密也收', () => {
  it('一页装不下时按 total 继续拉，私密豆列带标记', async () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/group/topic/9/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;

    const called: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      called.push(url);
      const payload = url.includes('start=2')
        ? { items: [{ id: '333', name: '私密夹', is_private: true }], total: 3 }
        : { items: [{ id: '111', name: '公开一' }, { id: '222', name: '公开二' }], total: 3 };
      return new Response(JSON.stringify(payload), { status: 200 });
    }) as typeof fetch;

    const list = await fetchAvailableDoulists('9', 'ck1', 2);
    expect(list).toEqual([
      { id: '111', name: '公开一' },
      { id: '222', name: '公开二' },
      { id: '333', name: '私密夹', private: true },
    ]);
    // 第一页满 → 再拉第二页；第二页拿到后 total 已满足，不再多请求
    expect(called).toHaveLength(2);
    expect(called[1]).toContain('start=2');
  });

  it('没有 total 时，按「本页是否满」判断要不要继续', async () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/group/topic/9/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;

    let turn = 0;
    globalThis.fetch = (async () => {
      turn += 1;
      const payload =
        turn === 1
          ? { items: [{ id: '111', name: '公开一' }, { id: '222', name: '公开二' }] }
          : { items: [{ id: '333', name: '私密夹', privacy: 'private' }] };
      return new Response(JSON.stringify(payload), { status: 200 });
    }) as typeof fetch;

    const list = await fetchAvailableDoulists('9', '', 2);
    expect(turn).toBe(2);
    expect(list.at(-1)).toEqual({ id: '333', name: '私密夹', private: true });
  });

  it('接口报错时返回空数组，不抛出（收藏流程还能手动粘链接）', async () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/group/topic/9/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    globalThis.fetch = (async () => {
      throw new Error('network down');
    }) as typeof fetch;
    await expect(fetchAvailableDoulists('9', '', 2)).resolves.toEqual([]);
  });
});

describe('从当前页面里直接找收藏夹', () => {
  it('页面里已有豆列链接时直接用它（不再跨页抓）', async () => {
    const dom = new JSDOM(`<!doctype html><html><body><div id="content"><div id="wrapper">
      <div class="collect-dialog"><a href="/doulist/555/">看剧记录</a><a href="/doulist/777/">综艺吐槽</a></div>
    </div></div></body></html>`, { url: 'https://www.douban.com/group/topic/9/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    const { findDoulistsInPage } = await import('../src/app/native-ui/douban-actions.js');
    expect(findDoulistsInPage(dom.window.document)).toEqual([
      { id: '555', name: '看剧记录' },
      { id: '777', name: '综艺吐槽' },
    ]);
  });

  it('只有内联脚本里的首屏数据时也能解析出来', async () => {
    const dom = new JSDOM(`<!doctype html><html><body><div id="wrapper"></div>
      <script>window.__DATA__ = {"doulists":[{"id":"123456","name":"影视收藏"},{"id":"234567","name":"综艺碎片"}]};</script>
    </body></html>`, { url: 'https://www.douban.com/group/topic/9/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    const { findDoulistsInPage } = await import('../src/app/native-ui/douban-actions.js');
    expect(findDoulistsInPage(dom.window.document)).toEqual([
      { id: '123456', name: '影视收藏' },
      { id: '234567', name: '综艺碎片' },
    ]);
  });

  it('控件描述能说清点了什么（给日志用）', async () => {
    const dom = new JSDOM(`<!doctype html><html><body><a class="lnk-fav" href="/collection/new?x=1">收藏</a></body></html>`,
      { url: 'https://www.douban.com/group/topic/9/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    const { describeControl } = await import('../src/app/native-ui/douban-actions.js');
    const el = dom.window.document.querySelector<HTMLElement>('.lnk-fav')!;
    const text = describeControl(el);
    expect(text).toContain('lnk-fav');
    expect(text).toContain('/collection/new');
    expect(text).toContain('收藏');
  });
});
