import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { collectTopic, likeTopic, readTopicActionState, setWriteGapMs, voteComment } from '../src/app/native-ui/douban-actions.js';

const origFetch = globalThis.fetch;
const origWindow = globalThis.window;
const origDocument = globalThis.document;

afterEach(() => {
  globalThis.fetch = origFetch;
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
});

interface Call {
  url: string;
  method: string;
  body: string;
}

/**
 * 造一个假的 rexxar：状态存在 `state` 里，POST 改状态，GET 读状态。
 * 用真接口的语义（is_collected / reactions_count / vote_count）来模拟。
 */
function fakeRexxar(init: { collected?: boolean; reactions?: number; voted?: number; acceptPost?: boolean; commentVoteUrl?: string }) {
  const state = {
    collected: init.collected ?? false,
    reactions: init.reactions ?? 0,
    /** 我自己有没有赞过：与总赞数是两回事 */
    reacted: false,
    voted: init.voted ?? 0,
    acceptPost: init.acceptPost ?? true,
    commentVoteUrl: init.commentVoteUrl ?? '',
  };
  const calls: Call[] = [];

  globalThis.fetch = (async (input: RequestInfo | URL, init2?: RequestInit) => {
    const url = String(input);
    const method = (init2?.method ?? 'GET').toUpperCase();
    calls.push({ url, method, body: String(init2?.body ?? '') });

    if (method === 'GET') {
      if (/\/group\/topic\/\d+$/.test(url)) {
        return new Response(
          JSON.stringify({ is_collected: state.collected, reactions_count: state.reactions, reaction_type: state.reacted ? 1 : 0 }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      // 评论真值：GET /rexxar/api/v2/group/topic/<tid>/comment/<cid>
      if (/\/group\/topic\/\d+\/comment\/[^/]+$/.test(url)) {
        return new Response(JSON.stringify({ comment: { id: '777888', vote_count: state.voted } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (/\/comment\/[^/]+$/.test(url)) {
        return new Response(JSON.stringify({ vote_count: state.voted, is_voted: state.voted > 0 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response('{}', { status: 404 });
    }

    if (!state.acceptPost) return new Response(JSON.stringify({ code: 103, msg: 'need_login' }), { status: 403 });

    const body = String(init2?.body ?? '');
    if (/\/collect$/.test(url)) {
      // 实测：不带 doulist_id 会返回 400 can't collect to doulist
      if (!body.includes('doulist_id=')) {
        return new Response(JSON.stringify({ code: 400, msg: "can't collect to doulist" }), { status: 400 });
      }
      state.collected = true;
    } else if (/\/uncollect$/.test(url)) {
      state.collected = false;
    } else if (/\/comment\/[^/]+\/react$/.test(url)) {
      // 实测：楼层赞就是这个接口（和楼赞同一套反应系统），参数同样是 reaction_type
      if (!body.includes('reaction_type=')) {
        return new Response(JSON.stringify({ code: 400, msg: 'required_parameter_is_missing' }), { status: 400 });
      }
      if (body.includes('reaction_type=0')) state.voted = Math.max(0, state.voted - 1);
      else state.voted += 1;
    } else if (/\/react$/.test(url)) {
      // 实测：必须带 reaction_type，空 body 会 required_parameter_is_missing
      if (!body.includes('reaction_type=')) {
        return new Response(JSON.stringify({ code: 400, msg: 'required_parameter_is_missing' }), { status: 400 });
      }
      if (body.includes('reaction_type=0')) {
        state.reactions = Math.max(0, state.reactions - (state.reacted ? 1 : 0));
        state.reacted = false;
      } else {
        state.reactions += state.reacted ? 0 : 1;
        state.reacted = true;
      }
    } else if (/\/vote$/.test(url)) {
      // 只有被指定的那条候选真的生效
      if (state.commentVoteUrl && url === state.commentVoteUrl) state.voted += 1;
      else if (!state.commentVoteUrl) {
        return new Response(JSON.stringify({ r: 1 }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
    } else if (/\/unvote$/.test(url)) {
      if (state.commentVoteUrl && url === state.commentVoteUrl.replace('/vote', '/unvote')) {
        state.voted = Math.max(0, state.voted - 1);
      } else if (!state.commentVoteUrl) {
        return new Response(JSON.stringify({ r: 1 }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
    } else {
      return new Response(JSON.stringify({ code: 404, msg: 'traversal_error' }), { status: 404 });
    }

    return new Response(
      JSON.stringify({ r: 0, vote_count: state.voted, reaction_type: state.reacted ? '1' : '0' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }) as typeof fetch;

  return { state, calls };
}

beforeEach(() => { setWriteGapMs(0); });

describe('赞 / 收藏 走豆瓣 rexxar 接口，且回读真值校验', () => {
  it('收藏：打得中 /collect，并且 GET 确认 is_collected 变 true 才算成功', async () => {
    const fake = fakeRexxar({ collected: false });
    const res = await collectTopic('999', 'ck1', true, '42');
    expect(res.ok).toBe(true);
    expect(res.state?.isCollected).toBe(true);
    expect(fake.calls.some((c) => c.url.endsWith('/group/topic/999/collect') && c.method === 'POST')).toBe(true);
    // 必须带 ck 与 doulist_id（实测不带 doulist_id 会被豆瓣拒）
    const collectCall = fake.calls.find((c) => c.url.endsWith('/collect'));
    expect(collectCall?.body).toContain('ck=ck1');
    expect(collectCall?.body).toContain('doulist_id=42');
    // 而且真的做了回读
    expect(fake.calls.filter((c) => c.method === 'GET').length).toBeGreaterThanOrEqual(2);
  });

  it('没有收藏夹就不发请求，直接告诉界面「先选收藏夹」', async () => {
    const fake = fakeRexxar({ collected: false });
    const res = await collectTopic('999', 'ck1', true);
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('need-doulist');
    expect(fake.calls.some((c) => c.url.endsWith('/collect'))).toBe(false);
  });

  it('取消收藏：走 /uncollect，真值回到 false', async () => {
    const fake = fakeRexxar({ collected: true });
    const res = await collectTopic('999', 'ck1', false);
    expect(res.ok).toBe(true);
    expect(res.state?.isCollected).toBe(false);
    expect(fake.calls.some((c) => c.url.endsWith('/group/topic/999/uncollect'))).toBe(true);
  });

  it('接口说 OK 但真值没变 → 不能假装成功（上一版就是这里骗人）', async () => {
    // acceptPost 为 false 时服务器直接 403 need_login；这里再造一个「受理但没生效」的
    const calls: Call[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init2?: RequestInit) => {
      const url = String(input);
      const method = (init2?.method ?? 'GET').toUpperCase();
      calls.push({ url, method, body: String(init2?.body ?? '') });
      if (method === 'GET') {
        return new Response(JSON.stringify({ is_collected: false, reactions_count: 0 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ r: 0 }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }) as typeof fetch;

    const res = await collectTopic('999', 'ck1', true, '42');
    expect(res.ok).toBe(false);
    expect(res.reason).toContain('没有确认收藏成功');
  });

  it('接口受理了、但回读这次没拿到 → 不误报失败（verified:false）', async () => {
    const calls: Call[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init2?: RequestInit) => {
      const url = String(input);
      const method = (init2?.method ?? 'GET').toUpperCase();
      calls.push({ url, method, body: String(init2?.body ?? '') });
      if (method === 'POST') {
        return new Response(JSON.stringify({ r: 0 }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      // 回读被限流/403：原来这里会报「豆瓣没有确认收藏成功」，其实收藏已经生效了
      return new Response('<html>403 Forbidden</html>', { status: 403 });
    }) as typeof fetch;

    const res = await collectTopic('999', 'ck1', true, '42');
    expect(res.ok).toBe(true);
    expect(res.verified).toBe(false);
    expect(res.reason).toContain('没回读确认');
    expect(calls.some((c) => c.method === 'POST' && c.url.endsWith('/collect'))).toBe(true);
  });

  it('赞楼：/react 必须带 reaction_type（实测空 body 会 required_parameter_is_missing）', async () => {
    const fake = fakeRexxar({ reactions: 4 });
    const up = await likeTopic('999', 'ck1', true);
    expect(up.ok).toBe(true);
    expect(up.state?.reactionCount).toBe(5);
    expect(fake.calls.find((c) => /\/react$/.test(c.url) && c.method === 'POST')?.body).toContain('reaction_type=1');

    // 取消赞没有 /unreact 路由，改用 /react + reaction_type=0
    const down = await likeTopic('999', 'ck1', false);
    expect(down.ok).toBe(true);
    expect(down.state?.reactionCount).toBe(4);
    expect(fake.calls.filter((c) => /\/unreact$/.test(c.url))).toHaveLength(0);
    expect(fake.calls.some((c) => /\/react$/.test(c.url) && c.body.includes('reaction_type=0'))).toBe(true);
  });

  it('需要登录时如实报 need_login，不是弹「已收藏」', async () => {
    fakeRexxar({ collected: false, acceptPost: false });
    const res = await collectTopic('999', '', true);
    expect(res.ok).toBe(false);
    expect(res.reason).toBeTruthy();
  });

  it('楼层赞：打到 comment/react 且必须带 reaction_type，赞数回读校验', async () => {
    const fake = fakeRexxar({ voted: 3 });
    const up = await voteComment('999', '777888', 'ck1', true);
    expect(up.ok).toBe(true);
    expect(up.voteCount).toBe(4);
    const call = fake.calls.find((c) => c.url.endsWith('/group/topic/999/comment/777888/react'));
    expect(call).toBeTruthy();
    expect(call?.body).toContain('reaction_type=1');

    const down = await voteComment('999', '777888', 'ck1', false);
    expect(down.ok).toBe(true);
    expect(down.voteCount).toBe(3);
    expect(
      fake.calls.some((c) => c.url.endsWith('/group/topic/999/comment/777888/react') && c.body.includes('reaction_type=0')),
    ).toBe(true);
  });

  it('接口说成功但赞数没变 → 判失败（绝不假装）', async () => {
    // acceptPost=false 时所有写接口都 403；赞数不会变
    const fake = fakeRexxar({ voted: 3, acceptPost: false });
    const res = await voteComment('999', '777888', 'ck1', true);
    expect(res.ok).toBe(false);
    expect(res.reason).toBeTruthy();
    expect(fake.state.voted).toBe(3);
  });

  it('真值读不到时不猜状态', async () => {
    globalThis.fetch = (async () => new Response('nope', { status: 500 })) as typeof fetch;
    expect(await readTopicActionState('999')).toBeNull();
    const res = await collectTopic('999', 'ck', true);
    expect(res.ok).toBe(false);
  });
});

describe('帖子页按钮文案与常驻工具栏', () => {
  it('「全部」改成不带数字的「看全楼」，高赞按钮不再带火苗和前五', async () => {
    const dom = new JSDOM(
      `<!doctype html><html><body><div id="content">
        <h1>文案楼</h1>
        <div class="topic-content"><div class="topic-doc"><h3><span class="from"><a href="/people/op/">楼主</a></span></h3>
        <div class="topic-richtext"><p>主楼</p></div></div></div>
        <ul id="comments"><li class="comment-item" id="1"><div class="reply-doc"><h4><a href="/people/u/">用户</a></h4>
        <p class="reply-content">一楼</p></div></li></ul>
        <form name="comment_form" action="/group/topic/9/add_comment"><input type="hidden" name="ck" value="k"></form>
      </div></body></html>`,
      { url: 'https://www.douban.com/group/topic/9/' },
    );
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    (globalThis as unknown as { chrome: unknown }).chrome = {
      storage: { local: { get: async () => ({}), set: async () => undefined } },
    };
    const { installNativeViews } = await import('../src/app/native-ui/native-views.js');
    installNativeViews();
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;

    // 工具栏：AI / 页码 / 分享 / 字号 / 主题 / 更多；筛选与高赞收进「更多」
    expect(shadow.querySelector('[data-act="f-all"]')).toBeNull();
    expect(shadow.querySelector('[data-act="hot-top5"]')).toBeNull();
    shadow.querySelector<HTMLElement>('[data-act="more"]')!.click();
    expect(shadow.querySelector('[data-more="filter"][data-filter="all"]')?.textContent).toBe('全楼');
    expect(shadow.querySelector('[data-more="hot"]')?.textContent).toContain('高赞');
    // AI 按钮不再被 margin-left:auto 甩到最右
    const css = [...shadow.querySelectorAll('style')].map((s) => s.textContent).join('\n');
    expect(css).toMatch(/\.nu-chip\.ai\s*\{[^}]*\}/);
    expect(css).not.toMatch(/\.nu-chip\.ai\s*\{[^}]*margin-left:\s*auto/);
  });

  it('#wrapper 不再用 overflow-x:hidden（那会把 body 变成滚动容器、sticky 失效）', async () => {
    const fs = await import('node:fs');
    const css = fs.readFileSync(new URL('../src/app/douban-clean.ts', import.meta.url), 'utf8');
    expect(css).toMatch(/overflow-x:\s*clip !important/);
    expect(css).not.toMatch(/html, body \{[^}]*overflow-x:\s*hidden/);
  });
});
