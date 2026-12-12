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
