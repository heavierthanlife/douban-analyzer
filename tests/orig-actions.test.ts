import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  actionEndpointCandidates,
  clickOriginalAndVerify,
  findCollectControl,
  findCommentVoteControl,
  findOriginalCommentNode,
  findTopicLikeControl,
  postDoubanAction,
  readOriginalCommentLiked,
  readOriginalTopicState,
  sameCid,
} from '../src/app/native-ui/orig-actions.js';
import { installNativeViews } from '../src/app/native-ui/native-views.js';
import { setWriteGapMs } from '../src/app/native-ui/douban-actions.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;
const origFetch = globalThis.fetch;
const origChrome = (globalThis as unknown as { chrome?: unknown }).chrome;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
  globalThis.fetch = origFetch;
  (globalThis as unknown as { chrome?: unknown }).chrome = origChrome;
});

function setDoc(html: string, url = 'https://www.douban.com/group/topic/999/'): JSDOM {
  const dom = new JSDOM(html, { url });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
  return dom;
}

beforeEach(() => { setWriteGapMs(0); });

describe('点赞/收藏控件定位：不再依赖单一类名', () => {
  it('cid 容忍 comment- 前缀，data-cid 与 id 两种写法都能命中', () => {
    expect(sameCid('comment-123', '123')).toBe(true);
    expect(sameCid('123', '123')).toBe(true);
    expect(sameCid('124', '123')).toBe(false);

    const dom = setDoc(`<!doctype html><html><body><div id="content"><ul id="comments">
      <li class="comment-item" data-cid="aaa-111"><div class="operation_div"><a class="comment-vote">赞 (2)</a></div></li>
      <li class="comment-item" id="222"><div class="operation_div"><a class="lnk-vote">赞</a></div></li>
      <li class="comment-item" id="comment-333"><div class="operation_div"><span>已赞</span></div></li>
    </ul></div></body></html>`);
    const doc = dom.window.document;

    expect(findOriginalCommentNode('aaa-111', doc)?.getAttribute('data-cid')).toBe('aaa-111');
    expect(findOriginalCommentNode('222', doc)?.getAttribute('id')).toBe('222');
    expect(findOriginalCommentNode('333', doc)?.getAttribute('id')).toBe('comment-333');

    expect(findCommentVoteControl('aaa-111', doc)?.textContent).toContain('赞 (2)');
    expect(findCommentVoteControl('222', doc)?.className).toBe('lnk-vote');
    // 只有「已赞」文字、没有可点节点的层：认出来但不当按钮
    expect(findCommentVoteControl('333', doc)?.textContent).toContain('已赞');
  });

  it('收藏控件：类名、href、纯文字三条路都能找到，且跳过我们自己的浮层', () => {
    const byClass = setDoc(
      `<!doctype html><html><body><div id="content"><a class="lnk-fav">收藏</a></div></body></html>`,
    );
    expect(findCollectControl(byClass.window.document)?.className).toBe('lnk-fav');

    const byHref = setDoc(
      `<!doctype html><html><body><div id="content"><a href="/collection/new?target=1">收起来</a></div></body></html>`,
    );
    expect(findCollectControl(byHref.window.document)?.getAttribute('href')).toContain('/collection/new');

    const byText = setDoc(
      `<!doctype html><html><body><div id="content"><div class="topic-opt">
        <span><a href="javascript:;">收藏</a></span>
      </div></div></body></html>`,
    );
    expect(findCollectControl(byText.window.document)?.textContent).toBe('收藏');

    // 只有我们自己的浮层里有「收藏」，不能误认
    const onlyOurs = setDoc(
      `<!doctype html><html><body><div id="douban-ai-analyzer-host"><a>收藏</a></div><div id="content"></div></body></html>`,
    );
    expect(findCollectControl(onlyOurs.window.document)).toBeNull();
  });

  it('楼赞控件能被找到，未点赞/已点赞状态读得出来', () => {
    const doc = setDoc(
      `<!doctype html><html><body><div id="content"><div class="action-react">
        <a class="react-btn">赞 <span class="react-num">18</span></a>
      </div></div></body></html>`,
    ).window.document;
    const el = findTopicLikeControl(doc);
    expect(el?.className).toBe('react-btn');
    expect(readOriginalTopicState('like', doc)).toBe(false);

    el!.className = 'react-btn active';
    expect(readOriginalTopicState('like', doc)).toBe(true);
  });
});

describe('点完必须回读校验，绝不假装成功', () => {
  it('状态真的翻转才算成功；控件没反应要如实报错', () => {
    const dom = setDoc(
      `<!doctype html><html><body><div id="comments"><li class="comment-item" id="5">
        <a class="comment-vote">赞 (1)</a></li></div></body></html>`,
    );
    const doc = dom.window.document;
    const btn = findCommentVoteControl('5', doc)!;

    // 模拟豆瓣的成功行为：点完把类名改成 voted
    btn.addEventListener('click', () => btn.classList.add('voted'));
    let state = readOriginalCommentLiked('5', doc);
    expect(state).toBe(false);
    const ok = clickOriginalAndVerify(btn, () => readOriginalCommentLiked('5', doc), true);
    expect(ok.ok).toBe(true);
    expect(ok.changed).toBe(true);

    // 换一个点了没反应的控件
    const deadDom = setDoc(
      `<!doctype html><html><body><div id="comments"><li class="comment-item" id="6">
        <a class="comment-vote">赞 (1)</a></li></div></body></html>`,
    );
    const deadBtn = findCommentVoteControl('6', deadDom.window.document)!;
    const fail = clickOriginalAndVerify(deadBtn, () => readOriginalCommentLiked('6', deadDom.window.document), true);
    expect(fail.ok).toBe(false);
    expect(fail.reason).toContain('没有接受');

    // 找不到控件时也不能说成功
    expect(clickOriginalAndVerify(null, () => null, true).ok).toBe(false);
  });

  it('原页面没有控件时走 AJAX 端点，只有明确 ok 才认', async () => {
    const urls = actionEndpointCandidates('topic-fav', { topicId: '999' });
    expect(urls[0]).toBe('https://www.douban.com/j/group/topic/999/collections');

    const calls: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      calls.push(String(input));
      return new Response('{"r":1}', { status: 200 });
    }) as typeof fetch;
    const bad = await postDoubanAction(urls, 'ck');
    expect(bad.ok).toBe(false);
    expect(calls.length).toBe(urls.length);

    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/collections')) return new Response('{"r":0}', { status: 200 });
      return new Response('nope', { status: 200 });
    }) as typeof fetch;
    const good = await postDoubanAction(urls, 'ck');
    expect(good.ok).toBe(true);
    expect(good.endpoint).toContain('/collections');
  });
});

describe('帖子页三连：赞楼 / 收藏 / 楼层赞 在 App 内真的生效', () => {
  const TOPIC = `<!doctype html><html><body>
    <div id="content">
      <h1>动作联调楼</h1>
      <div class="topic-content"><div class="topic-doc">
        <h3><span class="from">来自: <a href="/people/op/">楼主</a></span></h3>
        <div class="topic-richtext"><p>主楼</p></div>
      </div>
      <div class="action-react"><a class="react-btn">赞 <span class="react-num">18</span></a></div>
      <div class="topic-opt"><a class="lnk-fav">收藏</a></div>
      </div>
      <ul id="comments">
        <li class="comment-item" id="777888">
          <div class="user-face"><a href="/people/u1/"></a></div>
          <div class="reply-doc"><h4><a href="/people/u1/">用户一</a></h4>
          <p class="reply-content">第 1 层</p>
          <div class="operation_div"><a class="comment-vote">赞 (3)</a></div></div>
        </li>
      </ul>
      <form name="comment_form" action="/group/topic/999/add_comment"><input type="hidden" name="ck" value="ck999"></form>
    </div>
  </body></html>`;

  interface FakeState {
    collected: boolean;
    reactions: number;
    /** 我有没有赞过（与总赞数分开） */
    reacted: boolean;
    voted: number;
  }
  const calls: string[] = [];

  /** 造一个豆瓣 rexxar 假服务：GET 读状态、POST 改状态，语义与真接口一致 */
  function mockRexxar(state: FakeState): void {
    globalThis.fetch = (async (input: RequestInfo | URL, init2?: RequestInit) => {
      const url = String(input);
      const method = (init2?.method ?? 'GET').toUpperCase();
      const body = String(init2?.body ?? '');
      if (method === 'GET') {
        calls.push(`GET ${url}`);
        if (url.includes('/available_doulists')) {
          return new Response(
            JSON.stringify({
              items: [
                { id: '555', name: '看剧记录' },
                { id: '777', name: '综艺吐槽' },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (/\/group\/topic\/\d+$/.test(url)) {
          return new Response(
            JSON.stringify({ is_collected: state.collected, reactions_count: state.reactions, reaction_type: state.reacted ? 1 : 0 }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (/\/group\/topic\/\d+\/comment\/[^/]+$/.test(url)) {
          return new Response(JSON.stringify({ comment: { id: '777888', vote_count: state.voted } }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response('{}', { status: 404 });
      }
      calls.push(`POST ${url}`);
      if (/\/collect$/.test(url)) state.collected = true;
      else if (/\/uncollect$/.test(url)) state.collected = false;
      else if (/\/comment\/[^/]+\/react$/.test(url)) {
        if (body.includes('reaction_type=0')) state.voted = Math.max(0, state.voted - 1);
        else state.voted += 1;
      }
      else if (/\/react$/.test(url)) {
        state.reactions += state.reacted ? 0 : 1;
        state.reacted = true;
      } else if (/\/unreact$/.test(url)) {
        state.reactions = Math.max(0, state.reactions - (state.reacted ? 1 : 0));
        state.reacted = false;
      }

      return new Response(JSON.stringify({ r: 0 }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }) as typeof fetch;
  }

  function boot(): ShadowRoot {
    calls.length = 0;
    const dom = setDoc(TOPIC);
    (globalThis as unknown as { chrome: unknown }).chrome = {
      storage: { local: { get: async () => ({}), set: async () => undefined } },
    };
    installNativeViews();
    return dom.window.document.getElementById('da-native-root')!.shadowRoot!;
  }

  const settle = (ms = 40) => new Promise((r) => setTimeout(r, ms));
  /** 轮询等待某个条件成立（新的动作流程里有 DOM 点击 + 观察窗口，时间不固定） */
  const waitFor = async (pred: () => boolean, timeoutMs = 5000): Promise<boolean> => {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (pred()) return true;
      await settle(100);
    }
    return pred();
  };

  it('楼层赞：页面没有这一层时直接走 comment/react，赞数 +1', { timeout: 20000 }, async () => {
    const state = { collected: false, reactions: 0, reacted: false, voted: 3 };
    mockRexxar(state);
    const shadow = boot();

    shadow.querySelector<HTMLElement>('[data-act="vote-comment"]')!.click();
    await settle(1100);

    expect(
      calls.some((c) => c.includes('/group/topic/999/comment/777888/react')),
    ).toBe(true);
    expect(state.voted).toBe(4);
    const btn = shadow.querySelector<HTMLElement>('[data-act="vote-comment"]');
    expect(btn?.className).toContain('on');
    expect(btn?.textContent).toContain('4');

    // 再点一次是取消：候选里的 /unvote 命中
    btn!.click();
    expect(await waitFor(() => state.voted === 3, 6000)).toBe(true);
  });

  it('收藏：先选收藏夹，再带 doulist_id 收藏；再点一次取消', { timeout: 20000 }, async () => {
    const state = { collected: false, reactions: 0, reacted: false, voted: 0 };
    mockRexxar(state);
    // 豆列页：假的「我的收藏夹」
    const baseFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init2?: RequestInit) => {
      const url = String(input);
      if (url.includes('/people/') && url.includes('doulists')) {
        return new Response(
          `<!doctype html><html><body><div id="content">
            <a href="/doulist/555/">看剧记录</a>
            <a href="/doulist/777/">综艺吐槽</a>
          </div></body></html>`,
          { status: 200, headers: { 'Content-Type': 'text/html' } },
        );
      }
      return baseFetch(input, init2);
    }) as typeof fetch;

    const shadow = boot();

    shadow.querySelector<HTMLElement>('[data-act="fav-post"]')!.click();
    expect(await waitFor(() => shadow.querySelectorAll('.nu-doulist-row').length > 0, 6000)).toBe(true);
    // 弹出收藏夹选择器
    const rows = shadow.querySelectorAll('.nu-doulist-row');
    expect(rows).toHaveLength(2);
    expect(rows[0]?.textContent).toContain('看剧记录');

    (rows[0] as HTMLElement).click();
    expect(await waitFor(() => calls.some((c) => c.endsWith('/group/topic/999/collect')), 4000)).toBe(true);

    const collectCall = calls.find((c) => c.startsWith('POST') && c.endsWith('/group/topic/999/collect'));
    expect(collectCall).toBeTruthy();
    expect(state.collected).toBe(true);
    expect(shadow.querySelector('[data-act="fav-post"]')?.textContent).toContain('已藏');

    // 再点一次 = 取消收藏
    shadow.querySelector<HTMLElement>('[data-act="fav-post"]')!.click();
    expect(await waitFor(() => calls.some((c) => c.endsWith('/group/topic/999/uncollect')), 6000)).toBe(true);
    expect(state.collected).toBe(false);
    expect(shadow.querySelector('[data-act="fav-post"]')?.textContent).not.toContain('已藏');
  });

  it('赞楼：走 /react，赞数取回读值而不是本地瞎加', { timeout: 20000 }, async () => {
    const state = { collected: false, reactions: 18, reacted: false, voted: 0 };
    mockRexxar(state);
    const shadow = boot();

    shadow.querySelector<HTMLElement>('[data-act="like-post"]')!.click();
    // 先点原页面、等 450ms 校验，再退到接口探测
    await settle(900);
    expect(calls.some((c) => c.endsWith('/group/topic/999/react'))).toBe(true);
    expect(shadow.querySelector('[data-act="like-post"]')?.textContent).toContain('19');
  });
});

describe('收藏控件不能被「赞」的诱饵骗到', () => {
  it('类名同时带 lnk-fav 的反应按钮（赞/已赞）必须排除', () => {
    const dom = setDoc(`<!doctype html><html><body><div id="content">
      <div class="topic-opt">
        <a class="comment-vote lnk-fav lnk-reaction" href="javascript:void(0);">已赞(1)</a>
        <a class="collect-btn" href="javascript:void(0);">收藏</a>
      </div>
    </div></body></html>`);
    const el = findCollectControl(dom.window.document);
    // 必须选中「收藏」，而不是那个 lnk-fav 的赞
    expect(el?.textContent).toBe('收藏');
    expect(el?.className).toBe('collect-btn');
  });

  it('页面上只有赞按钮时返回 null，而不是把赞当成收藏', () => {
    const dom = setDoc(`<!doctype html><html><body><div id="content">
      <div class="action-react"><a class="comment-vote lnk-fav lnk-reaction" href="javascript:void(0);">赞</a></div>
    </div></body></html>`);
    expect(findCollectControl(dom.window.document)).toBeNull();
  });
});
