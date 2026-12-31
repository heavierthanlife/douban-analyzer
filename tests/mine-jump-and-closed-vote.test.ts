/**
 * 回归测试：
 *  1. 「我的 → 获赞 / 我被回复」走客户端 #da_cid（与 localStorage 兜底），不向豆瓣发自定义 query；
 *     且缓存里已有第 1 页时，跳楼仍能从末页正确往回翻页找到目标；
 *  2. 「我的 → 我回过的」走 #da_find_mine=1，单页与多页都能定位到我的最新回复楼层且不破坏阅读进度；
 *  3. 回复被管理员关闭的帖子（无回复表单与 input[name="ck"]）仍能从 cookie / 页面链接取 ck 给楼层点赞，
 *     且 0 赞楼层（按钮文案为裸「赞」）的 DOM 点赞校验不再误判失败。
 */
import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { installNativeViews } from '../src/app/native-ui/native-views.js';
import { parseTopicFromDoc, readDoubanCk } from '../src/app/native-ui/topic-parser.js';
import { setWriteGapMs, voteComment } from '../src/app/native-ui/douban-actions.js';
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
  setWriteGapMs(900);
});

function topicPage(
  start: number,
  page: number,
  total: number,
  rows: Array<{ cid: string; uid: string; name?: string; voteHtml?: string }>,
  extra = '',
): string {
  return `<!doctype html><html><body><div id="content">
    <h1>定位与关闭帖测试楼</h1>
    <div class="topic-content"><div class="topic-doc">
      <h3><span class="from">来自: <a href="/people/op1/">楼主</a></span><span class="create-time">2026-12-31 10:00:00</span></h3>
      <div class="topic-richtext"><p>主楼内容</p></div>
    </div></div>
    <ul id="comments">
      ${rows
        .map(
          (r, i) => `<li class="comment-item" data-cid="${r.cid}" id="${r.cid}">
          <div class="user-face"><a href="/people/${r.uid}/"></a></div>
          <div class="reply-doc">
            <div class="bg-img-green"><h4><a href="/people/${r.uid}/">${r.name ?? `用户${start + i + 1}`}</a><span class="pubtime">2026-12-31 11:00</span></h4></div>
            <p class="reply-content">第 ${start + i + 1} 层内容</p>
            ${r.voteHtml ?? ''}
          </div>
        </li>`,
        )
        .join('')}
    </ul>
    <div class="paginator">
      <span class="thispage" data-total-page="${total}">${page}</span>
      ${start + 100 < total * 100 ? `<span class="next"><a href="?start=${start + 100}">后页</a></span>` : ''}
    </div>
    ${extra}
  </div></body></html>`;
}

const focusCids = (shadow: ShadowRoot): string[] =>
  Array.from(shadow.querySelectorAll('.nu-comment.nu-cid-focus')).map((el) => el.getAttribute('data-cid') ?? '');

function boot(html: string, url: string, seed?: (dom: JSDOM) => void): { dom: JSDOM; shadow: ShadowRoot } {
  const dom = new JSDOM(html, { url });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
  seed?.(dom);
  installNativeViews();
  return { dom, shadow: dom.window.document.getElementById('da-native-root')!.shadowRoot! };
}

describe('获赞 / 我被回复：hash 定位、本地兜底与缓存存在时的回溯翻页', () => {
  it('#da_cid 定位翻页时向豆瓣发出的请求不含 da_cid 与 hash，且已缓存第 1 页时仍能从末页往回找到倒数第 2 页', async () => {
    const page1 = topicPage(0, 1, 3, [{ cid: '101', uid: 'u1' }]);
    const page2 = topicPage(100, 2, 3, [{ cid: '201', uid: 'u2' }, { cid: '202', uid: 'u3' }]);
    const page3 = topicPage(200, 3, 3, [{ cid: '301', uid: 'u4' }]);
    const fetched: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      fetched.push(url);
      if (url.includes('start=200')) return new Response(page3, { status: 200 });
      if (url.includes('start=100')) return new Response(page2, { status: 200 });
      return new Response(page1, { status: 200 });
    }) as typeof fetch;

    const { shadow } = boot(page1, 'https://www.douban.com/group/topic/951/?_spm_id=MTg5NzQzNjMz#da_cid=202');
    await new Promise((r) => setTimeout(r, 150));

    expect(focusCids(shadow)).toEqual(['202']);
    // 翻页请求必须保留 _spm_id 且绝不把 da_cid 或 #hash 发给豆瓣
    const pageFetches = fetched.filter((u) => u.includes('/group/topic/951/'));
    expect(pageFetches.some((u) => u.includes('start=200'))).toBe(true);
    expect(pageFetches.some((u) => u.includes('start=100'))).toBe(true);
    for (const u of pageFetches) {
      expect(u).toContain('_spm_id=MTg5NzQzNjMz');
      expect(u).not.toContain('da_cid');
      expect(u).not.toContain('#');
    }
    expect(loadTopicReads()['951']).toBeUndefined();
  });

  it('入口链接带豆瓣双问号（?_spm_id=xxx?start=0）时，翻页请求自动截净 _spm_id 不带残余问号', async () => {
    const page1 = topicPage(0, 1, 2, [{ cid: '101', uid: 'u1' }]);
    const page2 = topicPage(100, 2, 2, [{ cid: '202', uid: 'u2' }]);
    const fetched: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      fetched.push(url);
      return new Response(url.includes('start=100') ? page2 : page1, { status: 200 });
    }) as typeof fetch;

    const { shadow } = boot(page1, 'https://www.douban.com/group/topic/955/?_spm_id=MTg5NzQzNjMz?start=0#da_cid=202');
    await new Promise((r) => setTimeout(r, 120));

    expect(focusCids(shadow)).toEqual(['202']);
    const pageFetch = fetched.find((u) => u.includes('/group/topic/955/') && u.includes('start=100'));
    expect(pageFetch).toBe('https://www.douban.com/group/topic/955/?_spm_id=MTg5NzQzNjMz&start=100');
  });

  it('302 重定向丢掉 hash 时，da_pending_jump_v1 兜底仍能定位并只消费一次', async () => {
    const html = topicPage(0, 1, 1, [
      { cid: '501', uid: 'u1' },
      { cid: '502', uid: 'u2' },
    ]);
    globalThis.fetch = (async () => new Response(html, { status: 200 })) as typeof fetch;

    const { dom, shadow } = boot(html, 'https://www.douban.com/group/topic/952/', (d) => {
      d.window.localStorage.setItem(
        'da_pending_jump_v1',
        JSON.stringify({ topicId: '952', cid: '502', at: Date.now() }),
      );
    });
    await new Promise((r) => setTimeout(r, 80));

    expect(focusCids(shadow)).toEqual(['502']);
    expect(dom.window.localStorage.getItem('da_pending_jump_v1')).toBeNull();
  });
});

describe('我回过的：#da_find_mine=1 自动定位到我的最新回复楼层', () => {
  it('多页帖子从末页往前扫描，定位到我的最新回复（而非旧楼层/上次阅读位置）且不记阅读进度', async () => {
    const page1 = topicPage(0, 1, 3, [
      { cid: '101', uid: 'me_uid', name: '我' },
      { cid: '102', uid: 'other1' },
    ]);
    const page2 = topicPage(100, 2, 3, [
      { cid: '201', uid: 'other2' },
      { cid: '202', uid: 'me_uid', name: '我' },
      { cid: '203', uid: 'other3' },
    ]);
    const page3 = topicPage(200, 3, 3, [{ cid: '301', uid: 'other4' }]);
    const fetched: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      fetched.push(url);
      if (url.includes('start=200')) return new Response(page3, { status: 200 });
      if (url.includes('start=100')) return new Response(page2, { status: 200 });
      return new Response(page1, { status: 200 });
    }) as typeof fetch;

    const { shadow } = boot(page1, 'https://www.douban.com/group/topic/953/#da_find_mine=1', (d) => {
      d.window.localStorage.setItem('da_my_uid_v1', 'me_uid');
      writeCachedTopicPage({
        topicId: '953',
        url: 'https://www.douban.com/group/topic/953/',
        title: '定位与关闭帖测试楼',
        pageSize: 100,
        totalPages: 3,
        start: 0,
        comments: [],
      });
      writeCachedReadFloor('953', 1);
    });
    await new Promise((r) => setTimeout(r, 150));

    // 命中的是第 2 页上我最新的回复 #202，而不是第 1 页的旧回复 #101
    expect(focusCids(shadow)).toEqual(['202']);
    // 不会弹出「上次读到」把用户拽回老位置，也不写已读进度
    expect(shadow.querySelector('.nu-resume-bar')?.hasAttribute('hidden')).toBe(true);
    expect(loadTopicReads()['953']).toBeUndefined();
    expect(readCachedTopic('953')?.readFloor).toBe(1);
    for (const u of fetched) {
      expect(u).not.toContain('da_find_mine');
    }
  });
});

describe('管理员关闭回复的帖子：ck 兜底与楼层点赞恢复', () => {
  it('无回复表单且无 input[name="ck"] 时，从 cookie 或退出链接读取 ck', () => {
    const closedHtml = topicPage(
      0,
      1,
      1,
      [{ cid: '801', uid: 'u1' }],
      '<div id="db-global-nav"><a href="https://www.douban.com/accounts/logout?source=group&ck=LinkCk99">退出</a></div>',
    );
    const dom1 = new JSDOM(closedHtml, { url: 'https://www.douban.com/group/topic/960/' });
    const parsed1 = parseTopicFromDoc(dom1.window.document, 'https://www.douban.com/group/topic/960/');
    expect(parsed1?.post.canReply).toBe(false);
    expect(parsed1?.post.ck).toBe('LinkCk99');

    const noLinkHtml = topicPage(0, 1, 1, [{ cid: '802', uid: 'u1' }]);
    const dom2 = new JSDOM(noLinkHtml, { url: 'https://www.douban.com/group/topic/961/' });
    dom2.window.document.cookie = 'ck="CookieCk88"';
    expect(readDoubanCk(dom2.window.document, 'https://www.douban.com/group/topic/961/')).toBe('CookieCk88');
  });

  it('管理员关闭回复的帖子（原页面无 .comment-vote 且无回复表单）点楼层赞走 comment/react 且携带 cookie 里的 ck 成功 +1', async () => {
    setWriteGapMs(0);
    let voted = 2;
    let reaction = 0;
    const postedBodies: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method ?? 'GET').toUpperCase();
      if (url.includes('/comment/8801/react') && method === 'POST') {
        const body = String(init?.body ?? '');
        postedBodies.push(body);
        if (!body.includes('ck=ClosedCk77')) {
          return new Response(JSON.stringify({ code: 403, msg: 'invalid_ck' }), { status: 403 });
        }
        voted = 3;
        reaction = 1;
        return new Response(JSON.stringify({ r: 0, vote_count: voted, reaction_type: reaction }), { status: 200 });
      }
      if (url.includes('/comment/8801') && method === 'GET') {
        return new Response(JSON.stringify({ vote_count: voted, reaction_type: reaction }), { status: 200 });
      }
      if (url.includes('/rexxar/api/v2/group/topic/962')) {
        return new Response(JSON.stringify({ is_collected: false, reactions_count: 0 }), { status: 200 });
      }
      return new Response('', { status: 200 });
    }) as typeof fetch;

    const closedHtml = topicPage(0, 1, 1, [{ cid: '8801', uid: 'u1' }]);
    const { shadow } = boot(closedHtml, 'https://www.douban.com/group/topic/962/', (d) => {
      d.window.document.cookie = 'ck="ClosedCk77"';
    });
    const btn = shadow.querySelector<HTMLElement>('[data-act="vote-comment"][data-cid="8801"]')!;
    btn.click();
    await new Promise((r) => setTimeout(r, 80));

    expect(postedBodies).toHaveLength(1);
    expect(postedBodies[0]).toContain('ck=ClosedCk77');
    expect(postedBodies[0]).toContain('reaction_type=1');
    expect(btn.classList.contains('on')).toBe(true);
    expect(btn.textContent?.trim()).toBe('👍 3');
  });

  it('0 赞楼层（原页面按钮文案为裸「赞」）点击原页面变为「赞 (1)」时直接判成功，不再误判为失败', async () => {
    setWriteGapMs(0);
    let apiCalled = false;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/comment/8802/react')) apiCalled = true;
      return new Response(JSON.stringify({ is_collected: false, reactions_count: 0 }), { status: 200 });
    }) as typeof fetch;

    const html = topicPage(0, 1, 1, [
      {
        cid: '8802',
        uid: 'u1',
        voteHtml: '<div class="operation_div"><a class="comment-vote" href="javascript:void(0);">赞</a></div>',
      },
    ]);
    const { dom, shadow } = boot(html, 'https://www.douban.com/group/topic/963/');
    const origBtn = dom.window.document.querySelector<HTMLElement>('.comment-vote')!;
    origBtn.addEventListener('click', () => {
      origBtn.textContent = '赞 (1)';
      origBtn.classList.add('voted');
    });

    const btn = shadow.querySelector<HTMLElement>('[data-act="vote-comment"][data-cid="8802"]')!;
    btn.click();
    await new Promise((r) => setTimeout(r, 800));

    expect(apiCalled).toBe(false);
    expect(btn.classList.contains('on')).toBe(true);
    expect(btn.textContent?.trim()).toBe('👍 1');
  });

  it('voteComment 在回读缓存滞后时，若 POST 成功且响应体明确返回 reaction_type=1 仍判成功', async () => {
    setWriteGapMs(0);
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method ?? 'GET').toUpperCase();
      if (url.includes('/react') && method === 'POST') {
        return new Response(JSON.stringify({ vote_count: 5, reaction_type: 1 }), { status: 200 });
      }
      // 模拟 GET 回读缓存滞后：依然返回旧值
      return new Response(JSON.stringify({ vote_count: 4, reaction_type: 0 }), { status: 200 });
    }) as typeof fetch;

    const res = await voteComment('964', '8803', 'ck_ok', true);
    expect(res.ok).toBe(true);
    expect(res.voteCount).toBe(5);
  });
});
