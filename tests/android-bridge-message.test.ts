/**
 * 原生消息桥（addWebMessageListener）的 JS 侧协议测试。
 *
 * 原生侧由 CI 编译、无法在本机跑 Robolectric；这里把协议里最容易错的部分钉死：
 *  - 带 id 的请求会等 onmessage 对应 id 的回复，多个并发请求不会串
 *  - 单向动作不带 id（不需要原生回复）
 *  - 同步 getter 读宿主注入的状态缓存；setDarkMode/setNativeUiMode 立即更新缓存
 *  - shim 的 chrome.storage.local 通过门面异步读写，且等待 set/remove 的 ack
 */
import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { createBridgeFacade, ensureAndroidBridge, installAppShim, type NativeBridgePort } from '../src/app/shim.js';

interface SentMessage {
  id?: number;
  m: string;
  a: unknown[];
}

function makeRecorder() {
  const sent: SentMessage[] = [];
  const native: NativeBridgePort & { postMessage: (raw: string) => void } = {
    postMessage(raw: string) {
      sent.push(JSON.parse(raw) as SentMessage);
    },
    onmessage: null,
  };
  return { native, sent };
}

function reply(native: NativeBridgePort, payload: Record<string, unknown>): void {
  native.onmessage?.({ data: JSON.stringify(payload) });
}

const origWindow = globalThis.window;
const origDocument = globalThis.document;
const origFetch = globalThis.fetch;
const origChrome = (globalThis as unknown as { chrome?: unknown }).chrome;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
  globalThis.fetch = origFetch;
  (globalThis as unknown as { chrome: unknown }).chrome = origChrome;
});

describe('原生消息桥：请求-回复协议', () => {
  it('storageGet 带 id 发送，按 id 路由回包，多个并发请求不串', async () => {
    const { native, sent } = makeRecorder();
    const bridge = createBridgeFacade(native, {});

    const p1 = bridge.storageGet('["a"]');
    const p2 = bridge.storageGet('null');

    expect(sent).toHaveLength(2);
    expect(sent[0]?.m).toBe('storageGet');
    expect(sent[0]?.a).toEqual(['["a"]']);
    expect(typeof sent[0]?.id).toBe('number');
    expect(typeof sent[1]?.id).toBe('number');
    expect(sent[0]?.id).not.toBe(sent[1]?.id);
    expect(typeof native.onmessage).toBe('function');

    // 故意先回第二个
    reply(native, { id: sent[1]!.id, ok: true, v: '{"b":2}' });
    reply(native, { id: sent[0]!.id, ok: true, v: '{"a":1}' });

    await expect(Promise.resolve(p1)).resolves.toBe('{"a":1}');
    await expect(Promise.resolve(p2)).resolves.toBe('{"b":2}');
  });

  it('storageSet/storageRemove 等待原生 ack 后才 resolve；失败回复会 reject', async () => {
    const { native, sent } = makeRecorder();
    const bridge = createBridgeFacade(native, {});

    const setP = bridge.storageSet('{"k":1}');
    expect(sent[0]).toMatchObject({ m: 'storageSet', a: ['{"k":1}'] });
    reply(native, { id: sent[0]!.id, ok: true });
    await expect(Promise.resolve(setP)).resolves.toBeUndefined();

    const rmP = bridge.storageRemove('["k"]');
    expect(sent[1]).toMatchObject({ m: 'storageRemove', a: ['["k"]'] });
    reply(native, { id: sent[1]!.id, ok: false, error: 'boom' });
    await expect(Promise.resolve(rmP)).rejects.toThrow('boom');
  });

  it('单向动作不带 id；未知回复 id 会被忽略', () => {
    const { native, sent } = makeRecorder();
    const bridge = createBridgeFacade(native, {});

    bridge.setChromeTheme?.('sepia');
    bridge.sendToEngine('{"x":1}');
    bridge.httpStart('r1', 'https://api.example.com/v1', 'POST', '{}', '{}', false);
    bridge.setOverlayOpen?.(true);

    expect(sent.map((m) => m.m)).toEqual(['setChromeTheme', 'sendToEngine', 'httpStart', 'setOverlayOpen']);
    expect(sent.every((m) => m.id === undefined)).toBe(true);

    // 没有对应 pending 的回包不应抛错
    expect(() => reply(native, { id: 99999, ok: true, v: 'x' })).not.toThrow();
    expect(() => reply(native, { id: 99999, ok: false, error: 'x' })).not.toThrow();
  });

  it('同步 getter 读状态缓存，setDarkMode/setNativeUiMode 立即更新缓存', () => {
    const { native, sent } = makeRecorder();
    const state = { darkMode: true, nativeUiMode: false, responsiveMode: false, appVersion: '0.1-beta' };
    const bridge = createBridgeFacade(native, state);

    expect(bridge.getDarkMode?.()).toBe(true);
    expect(bridge.getNativeUiMode?.()).toBe(false);
    expect(bridge.getResponsiveMode?.()).toBe(false);
    expect(bridge.getAppVersion()).toBe('0.1-beta');

    bridge.setDarkMode?.(false);
    bridge.setNativeUiMode?.(true);
    expect(bridge.getDarkMode?.()).toBe(false);
    expect(bridge.getNativeUiMode?.()).toBe(true);
    expect(state.darkMode).toBe(false);
    expect(state.nativeUiMode).toBe(true);
    expect(sent.map((m) => m.m)).toEqual(['setDarkMode', 'setNativeUiMode']);
  });

  it('没有状态缓存时 getAppVersion 回落到 App 版本号，默认准原生/响应式开启', () => {
    const { native } = makeRecorder();
    const bridge = createBridgeFacade(native, {});
    expect(bridge.getAppVersion()).toBe('0.1-beta');
    expect(bridge.getResponsiveMode?.()).toBe(true);
    expect(bridge.getNativeUiMode?.()).toBe(true);
    expect(bridge.getDarkMode?.()).toBe(false);
  });

  it('ensureAndroidBridge 在已有 __DA_ANDROID__ 时直接复用，没有原生端口时返回 undefined', () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;

    expect(ensureAndroidBridge()).toBeUndefined();

    const { native } = makeRecorder();
    (dom.window as unknown as { __DA_NATIVE__?: NativeBridgePort }).__DA_NATIVE__ = native;
    const created = ensureAndroidBridge();
    expect(created).toBeTruthy();
    expect(ensureAndroidBridge()).toBe(created);
  });
});

describe('shim 通过消息门面访问存储', () => {
  function setup(store: Record<string, unknown>) {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://m.douban.com/group/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    const sent: SentMessage[] = [];
    const native: NativeBridgePort = {
      postMessage(raw: string) {
        const msg = JSON.parse(raw) as SentMessage;
        sent.push(msg);
        if (msg.id === undefined) return;
        if (msg.m === 'storageGet') {
          const parsed = JSON.parse(String(msg.a[0])) as string | string[] | null;
          const out: Record<string, unknown> = {};
          if (parsed === null) {
            Object.assign(out, store);
          } else {
            const list = Array.isArray(parsed) ? parsed : [parsed];
            for (const k of list) if (k in store) out[k] = store[k];
          }
          // 异步回复，模拟真实跨进程消息
          queueMicrotask(() => reply(native, { id: msg.id, ok: true, v: JSON.stringify(out) }));
          return;
        }
        if (msg.m === 'storageSet') {
          Object.assign(store, JSON.parse(String(msg.a[0])) as Record<string, unknown>);
          queueMicrotask(() => reply(native, { id: msg.id, ok: true }));
          return;
        }
        if (msg.m === 'storageRemove') {
          for (const k of JSON.parse(String(msg.a[0])) as string[]) delete store[k];
          queueMicrotask(() => reply(native, { id: msg.id, ok: true }));
          return;
        }
        queueMicrotask(() => reply(native, { id: msg.id, ok: true }));
      },
      onmessage: null,
    };
    (dom.window as unknown as { __DA_NATIVE__?: NativeBridgePort }).__DA_NATIVE__ = native;
    (dom.window as unknown as { __DA_HOST_STATE__?: Record<string, unknown> }).__DA_HOST_STATE__ = {
      appVersion: '0.1-beta',
    };
    installAppShim('client');
    return { dom, sent, native };
  }

  it('chrome.storage.local get/set/remove 走消息桥并等待 ack', async () => {
    const store: Record<string, unknown> = { a: 1 };
    const { dom, sent } = setup(store);
    const chromeApi = (globalThis as unknown as { chrome: typeof chrome }).chrome;

    expect((dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__).toBeTruthy();

    await chromeApi.storage.local.set({ b: 2 });
    expect(store.b).toBe(2);
    expect(sent.some((m) => m.m === 'storageSet' && m.id !== undefined)).toBe(true);

    const got = await chromeApi.storage.local.get(['a', 'b']);
    expect(got).toEqual({ a: 1, b: 2 });
    expect(sent.some((m) => m.m === 'storageGet' && m.id !== undefined)).toBe(true);

    await chromeApi.storage.local.remove('a');
    expect(store.a).toBeUndefined();
    expect(sent.some((m) => m.m === 'storageRemove' && m.id !== undefined)).toBe(true);
  });

  it('storage.local.set 会等待原生 ack 后才派发 onChanged（顺序可预期）', async () => {
    const store: Record<string, unknown> = {};
    const { dom } = setup(store);
    const chromeApi = (globalThis as unknown as { chrome: typeof chrome }).chrome;
    const events: Record<string, unknown>[] = [];
    chromeApi.storage.onChanged.addListener((changes) => events.push(changes as Record<string, unknown>));

    await chromeApi.storage.local.set({ theme: 'dark' });
    expect(events).toEqual([{ theme: { newValue: 'dark' } }]);
    expect((dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__).toBeTruthy();
  });
});
