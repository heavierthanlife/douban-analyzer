import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { deleteOwnComment, readCommentState, setWriteGapMs } from '../src/app/native-ui/douban-actions.js';
import { parseCommentsFromDoc } from '../src/app/native-ui/topic-parser.js';

const origFetch = globalThis.fetch;
const origWindow = globalThis.window;
const origDocument = globalThis.document;

afterEach(() => {
  globalThis.fetch = origFetch;
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
});

function bootDom(): void {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/group/topic/9/' });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
}

beforeEach(() => { setWriteGapMs(0); });

describe('删除自己的回复', () => {
  it('打到 dbapi 记录的 remove_comment 端点（带 cid/ck），并用回读 is_deleted 确认', async () => {
    bootDom();
    const calls: Array<{ url: string; body: string }> = [];
    let deleted = false;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const body = String(init?.body ?? '');
      calls.push({ url, body });
      if (url.includes('/comment/777888') && (init?.method ?? 'GET') === 'GET') {
        return new Response(JSON.stringify({ comment: { id: '777888', vote_count: 0, is_deleted: deleted } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/remove_comment')) {
        deleted = true;
        return new Response('{"r":0}', { status: 200 });
      }
      return new Response('{}', { status: 404 });
    }) as typeof fetch;

    const res = await deleteOwnComment('999', 'comment-777888', 'ck1');
    expect(res.ok).toBe(true);

    const remove = calls.find((c) => c.url.includes('/remove_comment'));
    expect(remove?.url).toContain('https://www.douban.com/j/group/topic/999/remove_comment');
    // cid 只留数字（容忍 comment- 前缀），并带上 ck
    expect(remove?.url).toContain('cid=777888');
    expect(remove?.body).toContain('cid=777888');
    expect(remove?.body).toContain('ck=ck1');
    expect(remove?.body).toContain('submit=');
  });

  it('豆瓣明确回 {"r":0} 就算成功 —— 哪怕评论真值还在缓存里显示存在', async () => {
    bootDom();
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/comment/777888') && (init?.method ?? 'GET') === 'GET') {
        // 模拟服务端缓存滞后：刚删完回读仍然说没删
        return new Response(JSON.stringify({ comment: { id: '777888', is_deleted: false } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response('{"r":0}', { status: 200 });
    }) as typeof fetch;

    const res = await deleteOwnComment('999', '777888', 'ck1');
    expect(res.ok).toBe(true);
  });

  it('回 {"r":1,"msg":"回复不存在"} 也算成功（本来就不在了）', async () => {
    bootDom();
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/comment/777888') && (init?.method ?? 'GET') === 'GET') {
        return new Response(JSON.stringify({ comment: { id: '777888', is_deleted: true } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ r: 1, msg: '回复不存在' }), { status: 200 });
    }) as typeof fetch;

    const res = await deleteOwnComment('999', '777888', 'ck1');
    expect(res.ok).toBe(true);
    expect(res.alreadyGone).toBe(true);
  });

  it('豆瓣拒绝且回读仍在 → 才算失败', async () => {
    bootDom();
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/comment/777888') && (init?.method ?? 'GET') === 'GET') {
        return new Response(JSON.stringify({ comment: { id: '777888', is_deleted: false } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ r: 1, msg: '没有权限' }), { status: 200 });
    }) as typeof fetch;

    const res = await deleteOwnComment('999', '777888', 'ck1');
    expect(res.ok).toBe(false);
    expect(res.reason).toBeTruthy();
  });

  it('真值里 is_deleted 为真时 readCommentState 能读出来', async () => {
    bootDom();
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ comment: { id: '1', is_deleted: true, vote_count: 0 } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;
    expect((await readCommentState('999', '1')).isDeleted).toBe(true);
  });
});

describe('折叠评论的识别', () => {
  it('带 folded 类名或折叠提示的楼层会被标记 isFolded', () => {
    const dom = new JSDOM(`<!doctype html><html><body><div id="content"><ul id="comments">
      <li class="comment-item folded" data-cid="a1"><div class="reply-doc"><h4><a href="/people/u/">u</a></h4>
        <p class="reply-content">被折叠的内容</p></div></li>
      <li class="comment-item" data-cid="a2"><div class="reply-doc"><h4><a href="/people/u/">u</a></h4>
        <div class="folded-tip">该回复已被折叠</div>
        <p class="reply-content">正文</p></div></li>
      <li class="comment-item" data-cid="a3"><div class="reply-doc"><h4><a href="/people/u/">u</a></h4>
        <p class="reply-content">正常回复</p></div></li>
    </ul></div></body></html>`);
    const list = parseCommentsFromDoc(dom.window.document, 0, 'op', 'op', 'https://www.douban.com/group/topic/9/');
    expect(list[0]?.isFolded).toBe(true);
    expect(list[1]?.isFolded).toBe(true);
    expect(list[2]?.isFolded).toBeUndefined();
  });
});

describe('引用的解析', () => {
  it('引用块上的 data-ref-cid 会被记成 quoteCid（只发图的楼层只能靠它定位）', () => {
    const dom = new JSDOM(`<!doctype html><html><body><div id="content"><ul id="comments">
      <li class="comment-item" data-cid="img1"><div class="reply-doc">
        <h4><a href="/people/u1/">发图的</a></h4>
        <p class="reply-content"><img src="https://img.example/only.png" /></p>
      </div></li>
      <li class="comment-item" data-cid="q1"><div class="reply-doc">
        <h4><a href="/people/u2/">引用的</a></h4>
        <div class="reply-quote"><div class="reply-quote-content" data-ref-cid="img1" data-author-id="u1">
          <span class="all">[图片]</span></div></div>
        <p class="reply-content">楼上那张图</p>
      </div></li>
    </ul></div></body></html>`);
    const list = parseCommentsFromDoc(dom.window.document, 0, 'op', 'op', 'https://www.douban.com/group/topic/9/');
    expect(list[1]?.quoteCid).toBe('img1');
    // 只发图的楼层自己没有文字，正文里只有图片
    expect(list[0]?.quoteText ?? '').toBe('');
    expect(list[0]?.images.length).toBe(1);
  });
});

describe('认出「我」：不能把楼主当成自己', () => {
  it('优先取顶栏账号入口，而不是正文里的作者链接', async () => {
    const dom = new JSDOM(`<!doctype html><html><body>
      <div id="db-global-nav"><div class="nav-user-account"><a href="https://www.douban.com/people/me123/">我</a></div></div>
      <div id="content"><div class="topic-content"><a href="/people/op999/">楼主</a></div></div>
    </body></html>`, { url: 'https://www.douban.com/group/topic/9/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    const { currentUserId } = await import('../src/app/native-ui/douban-actions.js');
    expect(currentUserId(dom.window.document)).toBe('me123');
  });

  it('没有顶栏账号入口时返回空（交给「页面是否有删除入口」兜底），绝不返回楼主', async () => {
    const dom = new JSDOM(`<!doctype html><html><body>
      <div id="content"><div class="topic-content"><a href="/people/op999/">楼主</a></div></div>
    </body></html>`, { url: 'https://www.douban.com/group/topic/9/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    const { currentUserId } = await import('../src/app/native-ui/douban-actions.js');
    expect(currentUserId(dom.window.document)).toBe('');
  });
});

describe('「记录最近请求」要合并原生层观察到的写请求', () => {
  it('原生桥给出 POST 时会被写进动作日志（页面侦察器抓不到也能拿到）', async () => {
    const dom = new JSDOM(
      `<!doctype html><html><body><div id="content"><div class="group-list"><ul>
        <li><div class="title"><a href="https://www.douban.com/group/111/">吃瓜组</a></div></li>
      </ul></div></div></body></html>`,
      { url: 'https://www.douban.com/group/mine' },
    );
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    (globalThis as unknown as { chrome: unknown }).chrome = {
      storage: { local: { get: async () => ({}), set: async () => undefined, remove: async () => undefined } },
    };
    (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
      recentRequests: () => JSON.stringify(['POST https://www.douban.com/j/group/topic/9/upload']),
      setOverlayOpen: () => undefined,
      setPullGesture: () => undefined,
    };

    const { installNativeViews } = await import('../src/app/native-ui/native-views.js');
    const { readActionLog, clearActionLog } = await import('../src/app/native-ui/douban-actions.js');
    clearActionLog();
    installNativeViews();
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;

    shadow.querySelector<HTMLElement>('[data-mact="cache"]')!.click();
    (shadow.querySelector('[data-cact="snapshot"]') as HTMLElement | null)?.click();

    const lines = readActionLog().map((e) => `${e.action} ${e.detail}`);
    expect(lines.join('\n')).toContain('/j/group/topic/9/upload');
  });
});

describe('认出「我」的多路兜底', () => {
  it('顶栏没有账号入口时，用 /group/mine 的重定向地址认出 uid', async () => {
    const dom = new JSDOM('<!doctype html><html><body><div id="content"></div></body></html>', {
      url: 'https://www.douban.com/group/topic/9/',
    });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    const seen: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      seen.push(url);
      // 豆瓣把 /group/mine 302 到 /group/people/<uid>/joins
      return new Response('ok', { status: 200, headers: {} }) as Response;
    }) as typeof fetch;
    // jsdom 的 Response 没有 url，这里补一个
    globalThis.fetch = (async () => {
      const res = new Response('ok', { status: 200 });
      Object.defineProperty(res, 'url', { value: 'https://www.douban.com/group/people/888777/joins' });
      return res;
    }) as typeof fetch;

    const { resolveMyUid } = await import('../src/app/native-ui/douban-actions.js');
    expect(await resolveMyUid(dom.window.document)).toBe('888777');
  });

  it('全都拿不到时返回空，调用方据此放行删除并由豆瓣裁决', async () => {
    const dom = new JSDOM('<!doctype html><html><body><div id="content"></div></body></html>', {
      url: 'https://www.douban.com/group/topic/9/',
    });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    try {
      dom.window.localStorage.clear();
    } catch {
      /* ignore */
    }
    globalThis.fetch = (async () => new Response('nope', { status: 500 })) as typeof fetch;
    const { resolveMyUid } = await import('../src/app/native-ui/douban-actions.js');
    expect(await resolveMyUid(dom.window.document)).toBe('');
  });
});
