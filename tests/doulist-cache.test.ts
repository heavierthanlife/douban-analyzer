import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  fetchAvailableDoulists,
  loadCachedDoulists,
  saveCachedDoulists,
} from '../src/app/native-ui/douban-actions.js';

const origFetch = globalThis.fetch;
const origWindow = globalThis.window;
const origDocument = globalThis.document;
const origChrome = (globalThis as unknown as { chrome?: unknown }).chrome;

afterEach(() => {
  globalThis.fetch = origFetch;
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
  (globalThis as unknown as { chrome?: unknown }).chrome = origChrome;
});

function boot(): JSDOM {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/group/topic/9/' });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
  const store = new Map<string, unknown>();
  (globalThis as unknown as { chrome: unknown }).chrome = {
    storage: {
      local: {
        get: async (keys: string[]) => Object.fromEntries(keys.filter((k) => store.has(k)).map((k) => [k, store.get(k)])),
        set: async (items: Record<string, unknown>) => {
          for (const [k, v] of Object.entries(items)) store.set(k, v);
        },
        remove: async (keys: string[]) => {
          for (const k of keys) store.delete(k);
        },
      },
    },
  };
  return dom;
}

describe('我的豆列：用豆瓣页面自己的 available_doulists，并缓存给设置页用', () => {
  it('从 available_doulists 拿到豆列（id + 名字）并写进缓存', async () => {
    boot();
    const seen: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      seen.push(url);
      return new Response(
        JSON.stringify({
          total: 2,
          items: [
            { id: '555', name: '看剧记录' },
            { id: '777', name: '综艺吐槽' },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }) as typeof fetch;

    const list = await fetchAvailableDoulists('999', 'ck1');
    expect(list).toEqual([
      { id: '555', name: '看剧记录' },
      { id: '777', name: '综艺吐槽' },
    ]);
    // 必须打到页面自己用的那个接口，并带上 ck
    expect(seen[0]).toContain('/group/topic/999/available_doulists');
    expect(seen[0]).toContain('ck=ck1');

    // 缓存能被设置页读到
    expect(await loadCachedDoulists()).toEqual(list);
  });

  it('接口失败时返回空数组，不会编造豆列', async () => {
    boot();
    globalThis.fetch = (async () => new Response('{}', { status: 403 })) as typeof fetch;
    expect(await fetchAvailableDoulists('999', 'ck')).toEqual([]);
    expect(await loadCachedDoulists()).toEqual([]);
  });

  it('缓存的读写是幂等的（重复保存以最新为准）', async () => {
    boot();
    await saveCachedDoulists([{ id: '1', name: '旧' }]);
    await saveCachedDoulists([{ id: '2', name: '新' }]);
    expect(await loadCachedDoulists()).toEqual([{ id: '2', name: '新' }]);
  });
});
