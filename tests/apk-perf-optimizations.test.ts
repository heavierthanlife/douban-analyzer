import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  clearTopicCache,
  readCachedTopic,
  readCachedTopicFloor,
  setTopicCacheStorage,
  topicCacheKey,
  topicReadPosKey,
  writeCachedReadFloor,
  writeCachedTopicPage,
  type CacheStorage,
} from '../src/app/native-ui/topic-cache.js';
import { appendLog, readLogs } from '../src/background/logs.js';
import { TaskRegistry } from '../src/background/tasks.js';
import { installNativeViews } from '../src/app/native-ui/native-views.js';
import { createNativeFetch, type AndroidBridgeApi } from '../src/app/shim.js';
import type { StorageLike } from '../src/background/storage.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;
const origFetch = globalThis.fetch;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
  globalThis.fetch = origFetch;
  setTopicCacheStorage(null);
});

describe('APK 丝滑度专项回归：阅读进度拆键、日志去抖、增量 DOM 与输入法不断词', () => {
  it('writeCachedReadFloor 只写 ~35B 微键，零重写大体积楼层缓存，且读取/清理完全一致', () => {
    const map = new Map<string, string>();
    const writes: string[] = [];
    const gets: string[] = [];
    const store: CacheStorage = {
      getItem: (k) => {
        gets.push(k);
        return map.get(k) ?? null;
      },
      setItem: (k, v) => {
        writes.push(k);
        map.set(k, v);
      },
      removeItem: (k) => {
        map.delete(k);
      },
      get length() {
        return map.size;
      },
      key: (i) => [...map.keys()][i] ?? null,
    };
    setTopicCacheStorage(store);

    writeCachedTopicPage({
      topicId: '5001',
      url: 'https://www.douban.com/group/topic/5001/',
      title: '长帖缓存测试',
      pageSize: 100,
      totalPages: 5,
      start: 0,
      comments: [
        {
          cid: 'c1',
          floor: 1,
          authorName: '甲',
          authorId: 'u1',
          authorAvatar: '',
          isOp: false,
          createdAt: '2026-12-14',
          ipLocation: '北京',
          contentHtml: '<p>正文</p>',
          images: [],
          likes: 3,
          isLiked: false,
          quoteAuthor: '',
          quoteText: '',
        },
      ],
      at: 1000,
    });

    writes.length = 0;
    writeCachedReadFloor('5001', 42, 2000);
    // 绝不触碰主页面缓存键
    expect(writes).toEqual([topicReadPosKey('5001')]);
    expect(map.get(topicReadPosKey('5001'))!.length).toBeLessThan(64);

    // 轻量读取楼层号：甚至不触发主缓存 getItem
    gets.length = 0;
    expect(readCachedTopicFloor('5001')).toBe(42);
    expect(gets).toEqual([topicReadPosKey('5001')]);

    // 完整读取自动合并最新 readFloor
    const merged = readCachedTopic('5001');
    expect(merged?.readFloor).toBe(42);
    expect(merged?.readAt).toBe(2000);
    expect(Object.keys(merged?.pages ?? {})).toEqual(['0']);

    clearTopicCache('5001');
    expect(readCachedTopic('5001')).toBeNull();
    expect(map.has(topicReadPosKey('5001'))).toBe(false);
    expect(map.has(topicCacheKey('5001'))).toBe(false);
  });

  it('appendLog 同一月份只触发一次全库扫描清理，且高并发写入串行不丢条', async () => {
    const bag: Record<string, unknown> = {
      'analysisLog_2025-01': [{ id: 'stale', time: 1, level: 'info', step: 'old' }],
    };
    let fullDumpCount = 0;
    const storage: StorageLike = {
      async get(keys) {
        if (keys === null) {
          fullDumpCount += 1;
          return { ...bag };
        }
        const list = Array.isArray(keys) ? keys : [keys];
        const out: Record<string, unknown> = {};
        for (const k of list) if (k in bag) out[k] = bag[k];
        return out;
      },
      async set(items) {
        Object.assign(bag, items);
      },
    };

    const fixedNow = Date.parse('2026-12-14T10:00:00Z');
    await Promise.all(
      Array.from({ length: 8 }, (_, idx) =>
        appendLog(
          { storage, now: () => fixedNow + idx },
          { level: 'info', step: 'map', detail: `seg-${idx}` },
        ),
      ),
    );

    // 8 次并发写日志：只做过 1 次 storage.get(null) 旧月清理，且 8 条全部落盘不丢失
    expect(fullDumpCount).toBe(1);
    expect(bag['analysisLog_2025-01']).toEqual([]);
    const logs = await readLogs({ storage });
    expect(logs).toHaveLength(8);
  });

  it('TaskRegistry 流式「合并中…已生成」进度原地更新末尾项，不挤占前置阶段记录', async () => {
    const bag: Record<string, unknown> = {};
    const storage: StorageLike = {
      get: async () => ({ ...bag }),
      set: async (items) => {
        Object.assign(bag, items);
      },
    };
    const reg = new TaskRegistry({ storage, persistDelayMs: 50 });
    const { snapshot } = reg.create({ topicId: '1', url: 'https://www.douban.com/group/topic/1/' });

    await reg.run(snapshot.id, async (ctl) => {
      ctl.progress({ stage: 'fetch-topic', message: '读取话题信息…', percent: 5 });
      ctl.progress({ stage: 'fetch-comments', message: '抓取楼层 100/100', percent: 35 });
      for (let i = 1; i <= 15; i += 1) {
        ctl.progress({ stage: 'reduce', message: `合并中…已生成 ${i * 50} 字`, percent: 90 });
      }
      return { ok: true };
    });

    const done = reg.get(snapshot.id)!;
    expect(done.trail).toEqual(['读取话题信息…', '抓取楼层 100/100', '合并中…已生成 750 字']);
  });

  it('准原生帖子楼：长评展开、折叠开关与加载下一页均保留既有楼层 DOM 实例不重建', async () => {
    const longBody = '长评内容测试'.repeat(80);
    const makeHtml = (start: number, cid: string, uid: string, name: string, text: string, folded = false) => `<!doctype html><html><body>
      <div id="content">
        <h1>增量 DOM 测试帖</h1>
        <div class="topic-content"><div class="topic-doc">
          <h3><span class="from">来自: <a href="/people/op/">楼主</a></span></h3>
          <div class="topic-richtext"><p>主楼正文</p></div>
        </div></div>
        <ul id="comments">
          <li class="comment-item ${folded ? 'folded' : ''}" data-cid="${cid}">
            <div class="user-face"><a href="/people/${uid}/"><img src="https://img9.doubanio.com/icon/${uid}.jpg" /></a></div>
            <div class="reply-doc"><h4><a href="/people/${uid}/">${name}</a></h4>
              <p class="reply-content">${text}</p>
            </div>
          </li>
        </ul>
        <div class="paginator">
          <span class="thispage" data-total-page="2">${start === 0 ? 1 : 2}</span>
          ${start === 0 ? '<span class="next"><a href="?start=100">后页</a></span>' : ''}
        </div>
        <form name="comment_form" action="/group/topic/88/add_comment"><input type="hidden" name="ck" value="k"></form>
      </div>
    </body></html>`;

    const dom = new JSDOM(makeHtml(0, 'c1', 'u1', '路人甲', longBody), { url: 'https://www.douban.com/group/topic/88/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    globalThis.fetch = (async () =>
      new Response(makeHtml(100, 'c101', 'u2', '路人乙', '第二页新楼层'), { status: 200 })) as typeof fetch;

    installNativeViews();
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    const articleBefore = shadow.querySelector('article.nu-card')!;
    const firstCommentBefore = shadow.querySelector('.nu-comment[data-cid="c1"]')!;
    const avatarImg = firstCommentBefore.querySelector('img.nu-avatar')!;
    expect(avatarImg.getAttribute('loading')).toBe('lazy');
    expect(avatarImg.getAttribute('decoding')).toBe('async');

    // 1. 展开 >300 字长评：原地切换 .nu-clamp，节点本身不被销毁
    const expandBtn = firstCommentBefore.querySelector<HTMLElement>('[data-act="expand-text"]')!;
    expect(expandBtn).toBeTruthy();
    expandBtn.click();
    expect(shadow.querySelector('.nu-comment[data-cid="c1"]')).toBe(firstCommentBefore);
    expect(firstCommentBefore.querySelector('[data-role="comment-body"]')?.classList.contains('nu-clamp')).toBe(false);

    // 2. 加载第 2 页：第 1 页的 .nu-comment 与主楼 <article> 引用保持完全同一 DOM 实例
    shadow.querySelector<HTMLElement>('[data-act="load-more"]')!.click();
    await new Promise((r) => setTimeout(r, 30));
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(2);
    expect(shadow.querySelector('article.nu-card')).toBe(articleBefore);
    expect(shadow.querySelector('.nu-comment[data-cid="c1"]')).toBe(firstCommentBefore);
  });

  it('我的小组目录：连续输入搜索词过滤时 <input> 实例保持不变，不打断中文拼音输入法', () => {
    const html = `<!doctype html><html><body><div id="content"><div class="group-list"><ul>
      <li><div class="title"><a href="https://www.douban.com/group/111/">我离不开音综</a></div></li>
      <li><div class="title"><a href="https://www.douban.com/group/222/">国产剧讨论组</a></div></li>
    </ul></div></div></body></html>`;
    const dom = new JSDOM(html, { url: 'https://www.douban.com/group/people/u1/joins' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;

    installNativeViews();
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    const inputBefore = shadow.querySelector<HTMLInputElement>('[data-role="dir-search"]')!;
    expect(shadow.querySelectorAll('.nu-dir-card')).toHaveLength(2);

    inputBefore.value = '音综';
    inputBefore.dispatchEvent(new dom.window.Event('input', { bubbles: true }));

    const inputAfter = shadow.querySelector<HTMLInputElement>('[data-role="dir-search"]')!;
    expect(inputAfter).toBe(inputBefore);
    expect(shadow.querySelectorAll('.nu-dir-card')).toHaveLength(1);
    expect(shadow.querySelector('.nu-dir-name')?.textContent).toContain('我离不开音综');
  });

  it('createNativeFetch 支持 onHttpComplete 单次直出并剥离内部 X-DA-Native-Doc 标记头', async () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    let capturedHeaders = '';
    const bridge = {
      httpStart: (reqId: string, _url: string, _method: string, headersJson: string) => {
        capturedHeaders = headersJson;
        const b64 = Buffer.from('<html><body>ok-single-shot</body></html>', 'utf8').toString('base64');
        dom.window.__daAppCallbacks?.onHttpComplete?.(reqId, 200, '{"content-type":"text/html"}', b64);
      },
      httpAbort: () => {},
    } as unknown as AndroidBridgeApi;

    const nfetch = createNativeFetch(bridge, (_url, init) => {
      const h = new Headers(init?.headers);
      return h.get('x-da-native-doc') === '1';
    });
    const resp = await nfetch('https://www.douban.com/notification/', {
      headers: { 'X-DA-Native-Doc': '1', 'Sec-Fetch-Mode': 'navigate' },
    });
    expect(resp.status).toBe(200);
    expect(await resp.text()).toContain('ok-single-shot');
    expect(capturedHeaders.toLowerCase()).not.toContain('x-da-native-doc');
    expect(capturedHeaders.toLowerCase()).toContain('sec-fetch-mode');
  });
});
