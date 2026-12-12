import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { currentUserId, parseDoulists } from '../src/app/native-ui/douban-actions.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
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
