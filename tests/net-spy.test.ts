import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { describeRequests, findRequest, installNetworkSpy, resetNetworkSpy, takeRequests } from '../src/app/native-ui/net-spy.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;
const origFetch = globalThis.fetch;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
  globalThis.fetch = origFetch;
});

function boot(): JSDOM {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/group/topic/9/' });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
  return dom;
}

describe('网络侦察：只记录豆瓣域名，不改请求行为', () => {
  it('记录 fetch 与 XHR 的豆瓣请求，忽略第三方域名', async () => {
    const dom = boot();
    const seen: string[] = [];
    (dom.window as unknown as { fetch: typeof fetch }).fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      seen.push(`${String(input)} ${init?.method ?? 'GET'}`);
      return new Response('ok', { status: 200 });
    }) as typeof fetch;
    globalThis.fetch = (dom.window as unknown as { fetch: typeof fetch }).fetch;
    installNetworkSpy();
    resetNetworkSpy();

    await dom.window.fetch('https://m.douban.com/rexxar/api/v2/group/topic/9/react', {
      method: 'POST',
      body: 'ck=1&reaction_type=1',
    });
    await dom.window.fetch('https://example.com/elsewhere', { method: 'POST' });

    const log = takeRequests(5000);
    expect(log).toHaveLength(1);
    expect(log[0]?.url).toContain('m.douban.com');
    expect(log[0]?.method).toBe('POST');
    expect(log[0]?.body).toContain('reaction_type=1');
    // 原请求照常发出
    expect(seen.some((s) => s.includes('example.com'))).toBe(true);
  });

  it('能按条件找到「页面自己发过的那个请求」，供后续复用', async () => {
    const dom = boot();
    (dom.window as unknown as { fetch: typeof fetch }).fetch = (async () => new Response('{}', { status: 200 })) as typeof fetch;
    globalThis.fetch = (dom.window as unknown as { fetch: typeof fetch }).fetch;
    installNetworkSpy();
    resetNetworkSpy();

    await dom.window.fetch('https://www.douban.com/j/group/topic/9/comment/777/vote', { method: 'POST', body: 'ck=1' });

    const hit = findRequest((e) => e.url.includes('777') && /vote/.test(e.url), 5000);
    expect(hit?.url).toContain('/comment/777/vote');
    expect(describeRequests(5000).join(' ')).toContain('/comment/777/vote');
  });
});
