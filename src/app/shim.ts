/**
 * Android WebView App 运行时垫片（替代浏览器扩展的 chrome.* API）。
 *
 * 设计原则：
 *  - 业务代码（pipeline / providers / lexicon / ui）一字节不改，全部走标准的 `chrome.*` 和 `fetch`。
 *  - 主 WebView（豆瓣页 & options 页）与后台 Engine WebView（app-engine.html）之间
 *    通过 Android 原生 Kotlin 做消息中继。
 *  - 配置/Key/词典通过 Android 原生持久化（AppBridge.storage*），不依赖特定域名 origin，
 *    所以切换 m.douban.com / www.douban.com / options.html 数据永远互通，清网页缓存也不会丢。
 *  - 外部 AI 请求走 Android 原生 OkHttp（AppBridge.httpStart），彻底解决 WebView CORS 跨域问题，
 *    并用 ReadableStream 包装流式分片，100% 兼容 streamChat()。
 */

export interface AndroidBridgeApi {
  // 存储（原生消息桥是异步的；单测里的旧同步 mock 也兼容，调用方统一 await）
  storageGet(keysJson: string): string | Promise<string>;
  storageSet(itemsJson: string): void | Promise<void>;
  storageRemove(keysJson: string): void | Promise<void>;

  // 消息中继（UI <-> Engine）
  sendToEngine(envelopeJson: string): void;
  sendToClient(tabId: string, envelopeJson: string): void;
  portOpen(portId: string, name: string, source: string): void;
  portPost(portId: string, from: string, msgJson: string): void;
  portClose(portId: string, from: string): void;

  // 原生 HTTP（支持 SSE 流式分片推送）
  httpStart(reqId: string, url: string, method: string, headersJson: string, body: string, includeDoubanCookies: boolean): void;
  httpAbort(reqId: string): void;

  // 原生能力
  openOptions(hash: string): void;
  saveDownload(filename: string, mime: string, base64Data: string): void;
  notify(title: string, message: string): void;
  setKeepAlive(active: boolean, text: string): void;
  getAppVersion(): string;
  getResponsiveMode?(): boolean;
  setDarkMode?(dark: boolean): void;
  getDarkMode?(): boolean;
  getNativeUiMode?(): boolean;
  setNativeUiMode?(on: boolean): void;
  /** 六套主题：网页换主题时通知宿主把标题栏 / 底栏 / 状态栏一起换（App 专用） */
  setChromeTheme?(theme: string): void;
  /** DOMContentLoaded 就绪时提前通知宿主注入脚本，不等图片/外链阻塞 onPageFinished */
  domReady?(): void;
  markEngineReady?(): void;
  /** 极端 CSP 阻断 <script src> 时回退注入白名单内的本地构建脚本 */
  evalAsset?(assetName: string): void;
  /** 原生工作线程直连下载原图并写入系统相册（免除多层 Base64 往返与图床防盗链问题） */
  downloadImage?(reqId: string, url: string): void;
  /** 复制文本到系统剪贴板（WebView 内 navigator.clipboard 常不可用） */
  copyText?(text: string): void;
  /** 拉起系统分享面板（微信 / QQ / 其他） */
  shareText?(title: string, text: string): void;
  /** 透明浮层打开/关闭（回复抽屉 / 灯箱 / AI 面板 / 翻页栅格）：宿主据此接管返回键 */
  setOverlayOpen?(open: boolean): void;
  /** 该层下拉手势是否由 JS 接管（宿主据此关掉 SwipeRefreshLayout） */
  setPullGesture?(on: boolean): void;
  /** 准原生界面已经挂好了：宿主可以把这层淡入显示 */
  contentReady?(): void;
  /** 在 App 内详情层打开链接（设置页点「打开豆列」等） */
  openInApp?(url: string): void;
  /** 用系统默认浏览器打开第三方链接 */
  openExternal?(url: string): void;
}

/** addWebMessageListener 注入的原生对象（window.__DA_NATIVE__） */
export interface NativeBridgePort {
  postMessage(data: string): void;
  onmessage?: ((event: { data?: unknown }) => void) | null;
}

/** 宿主在页面里缓存的同步状态（由 MainActivity 注入/更新） */
export interface AndroidHostState {
  darkMode?: boolean;
  nativeUiMode?: boolean;
  responsiveMode?: boolean;
  appVersion?: string;
}

declare global {
  interface Window {
    __DA_ANDROID__?: AndroidBridgeApi;
    __DA_NATIVE__?: NativeBridgePort;
    __DA_HOST_STATE__?: AndroidHostState;
    __daAppCallbacks?: {
      onMessage?: (envelopeJson: string) => void;
      onReply?: (reqId: string, payloadJson: string) => void;
      onPortOpen?: (portId: string, name: string) => void;
      onPortMessage?: (portId: string, msgJson: string) => void;
      onPortDisconnect?: (portId: string) => void;
      onHttpHead?: (reqId: string, status: number, headersJson: string, finalUrl?: string, redirected?: boolean) => void;
      onHttpChunk?: (reqId: string, base64Chunk: string) => void;
      onHttpDone?: (reqId: string, error: string) => void;
      onHttpComplete?: (
        reqId: string,
        status: number,
        headersJson: string,
        base64Body: string,
        finalUrl?: string,
        redirected?: boolean,
      ) => void;
      onDownloadDone?: (reqId: string, ok: boolean, error: string) => void;
    };
  }
}

interface BridgeReply {
  id?: unknown;
  ok?: boolean;
  v?: unknown;
  error?: string;
}

/**
 * 把原生消息桥（postMessage / onmessage）包装成旧的 window.__DA_ANDROID__ 门面。
 *
 * 同步 getter（getDarkMode/getNativeUiMode/getResponsiveMode/getAppVersion）读宿主
 * 在 content-app.js 执行前注入的 __DA_HOST_STATE__ 缓存；其余动作是单向 postMessage，
 * storageGet/storageSet/storageRemove 走带 id 的请求-回复。
 */
export function createBridgeFacade(native: NativeBridgePort, state: AndroidHostState): AndroidBridgeApi {
  const pending = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>();
  let seq = 0;
  let bound = false;

  const onNativeMessage = (event: { data?: unknown }): void => {
    let payload: BridgeReply;
    try {
      payload = JSON.parse(String(event?.data ?? '')) as BridgeReply;
    } catch {
      return;
    }
    const id = typeof payload.id === 'number' ? payload.id : Number(payload.id);
    const waiter = pending.get(id);
    if (!waiter) return;
    pending.delete(id);
    if (payload.ok === false) waiter.reject(new Error(payload.error || '原生桥调用失败'));
    else waiter.resolve(payload.v);
  };

  const bind = (): void => {
    if (bound) return;
    bound = true;
    try {
      native.onmessage = onNativeMessage;
    } catch {
      /* 忽略 */
    }
  };

  const request = (method: string, args: unknown[]): Promise<unknown> =>
    new Promise((resolve, reject) => {
      bind();
      const id = ++seq;
      pending.set(id, { resolve, reject });
      try {
        native.postMessage(JSON.stringify({ id, m: method, a: args }));
      } catch (err) {
        pending.delete(id);
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    });

  const send = (method: string, args: unknown[]): void => {
    try {
      native.postMessage(JSON.stringify({ m: method, a: args }));
    } catch {
      /* 页面退出时对象可能已被回收 */
    }
  };

  return {
    storageGet: (keysJson) =>
      request('storageGet', [keysJson]).then((v) => (typeof v === 'string' ? v : '')),
    storageSet: (itemsJson) => request('storageSet', [itemsJson]).then(() => undefined),
    storageRemove: (keysJson) => request('storageRemove', [keysJson]).then(() => undefined),

    sendToEngine: (envelopeJson) => send('sendToEngine', [envelopeJson]),
    sendToClient: (tabId, envelopeJson) => send('sendToClient', [tabId, envelopeJson]),
    portOpen: (portId, name, source) => send('portOpen', [portId, name, source]),
    portPost: (portId, from, msgJson) => send('portPost', [portId, from, msgJson]),
    portClose: (portId, from) => send('portClose', [portId, from]),

    httpStart: (reqId, url, method, headersJson, body, includeDoubanCookies) =>
      send('httpStart', [reqId, url, method, headersJson, body, includeDoubanCookies]),
    httpAbort: (reqId) => send('httpAbort', [reqId]),

    openOptions: (hash) => send('openOptions', [hash]),
    saveDownload: (filename, mime, base64Data) => send('saveDownload', [filename, mime, base64Data]),
    notify: (title, message) => send('notify', [title, message]),
    setKeepAlive: (active, text) => send('setKeepAlive', [active, text]),
    getAppVersion: () => state.appVersion || '0.1-beta',
    getResponsiveMode: () => state.responsiveMode !== false,
    setDarkMode: (dark) => {
      state.darkMode = Boolean(dark);
      send('setDarkMode', [Boolean(dark)]);
    },
    getDarkMode: () => state.darkMode === true,
    getNativeUiMode: () => state.nativeUiMode !== false,
    setNativeUiMode: (on) => {
      state.nativeUiMode = Boolean(on);
      send('setNativeUiMode', [Boolean(on)]);
    },
    setChromeTheme: (theme) => send('setChromeTheme', [theme]),
    domReady: () => send('domReady', []),
    markEngineReady: () => send('markEngineReady', []),
    evalAsset: (assetName) => send('evalAsset', [assetName]),
    downloadImage: (reqId, url) => send('downloadImage', [reqId, url]),
    copyText: (text) => send('copyText', [text]),
    shareText: (title, text) => send('shareText', [title, text]),
    setOverlayOpen: (open) => send('setOverlayOpen', [open]),
    setPullGesture: (on) => send('setPullGesture', [on]),
    contentReady: () => send('contentReady', []),
    openInApp: (url) => send('openInApp', [url]),
    openExternal: (url) => send('openExternal', [url]),
  };
}

/** App 页面启动时取桥：已有 __DA_ANDROID__（单测 mock/旧页面）就用它，否则从消息端口建门面 */
export function ensureAndroidBridge(): AndroidBridgeApi | undefined {
  if (typeof window === 'undefined') return undefined;
  // 只在主 frame 建门面；原生侧也会用 isMainFrame 再校验一次（双保险）
  try {
    if (window.top !== window) return undefined;
  } catch {
    return undefined;
  }
  if (window.__DA_ANDROID__) return window.__DA_ANDROID__;
  const native = window.__DA_NATIVE__;
  if (!native) return undefined;
  const state = (window.__DA_HOST_STATE__ ??= {});
  window.__DA_ANDROID__ = createBridgeFacade(native, state);
  return window.__DA_ANDROID__;
}

export type ShimRole = 'client' | 'engine';

interface MsgListener {
  (msg: unknown, sender: unknown, sendResponse: (res?: unknown) => void): boolean | void;
}
interface PortListener {
  (port: FakePort): void;
}

interface FakePort {
  name: string;
  sender: { tab?: { id: number; url: string } };
  onMessage: { addListener: (fn: (msg: unknown) => void) => void };
  onDisconnect: { addListener: (fn: () => void) => void };
  postMessage: (msg: unknown) => void;
  disconnect: () => void;
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

/** 将原生 OkHttp 包装为标准 Web Fetch，支持 AbortSignal、非流式单次交付与 SSE 流式 ReadableStream */
export function createNativeFetch(
  bridge: AndroidBridgeApi,
  nativeFetchUrls: (url: string, init?: RequestInit) => boolean,
): typeof fetch {
  const origFetch = globalThis.fetch.bind(globalThis);
  const pending = new Map<
    string,
    {
      resolve: (res: Response) => void;
      reject: (err: Error) => void;
      controller?: ReadableStreamDefaultController<Uint8Array>;
      cleanup?: () => void;
      settled: boolean;
    }
  >();

  const buildResponse = (
    body: BodyInit | null,
    status: number,
    headersObj: Record<string, string>,
    finalUrl?: string,
    redirected?: boolean,
  ): Response => {
    const nullBodyStatus = status === 101 || status === 204 || status === 205 || status === 304;
    const resp = new Response(nullBodyStatus ? null : body, { status, headers: headersObj });
    if (finalUrl) {
      try {
        Object.defineProperty(resp, 'url', { value: finalUrl, configurable: true });
      } catch {
        /* 忽略只读属性异常 */
      }
    }
    if (typeof redirected === 'boolean') {
      try {
        Object.defineProperty(resp, 'redirected', { value: redirected, configurable: true });
      } catch {
        /* 忽略 */
      }
    }
    return resp;
  };

  const cb = (window.__daAppCallbacks ??= {});
  cb.onHttpHead = (reqId, status, headersJson, finalUrl, redirected) => {
    const item = pending.get(reqId);
    if (!item || item.settled) return;
    item.settled = true;

    let headersObj: Record<string, string> = {};
    try {
      headersObj = JSON.parse(headersJson || '{}') as Record<string, string>;
    } catch {
      /* 忽略 */
    }

    const nullBodyStatus = status === 101 || status === 204 || status === 205 || status === 304;
    if (nullBodyStatus) {
      pending.delete(reqId);
      item.cleanup?.();
      item.resolve(buildResponse(null, status, headersObj, finalUrl, redirected));
      return;
    }

    const stream = new ReadableStream<Uint8Array>({
      start(ctrl) {
        item.controller = ctrl;
      },
      cancel() {
        bridge.httpAbort(reqId);
        pending.delete(reqId);
        item.cleanup?.();
      },
    });
    item.resolve(buildResponse(stream, status, headersObj, finalUrl, redirected));
  };

  cb.onHttpChunk = (reqId, b64) => {
    const item = pending.get(reqId);
    if (!item?.controller || !b64) return;
    try {
      item.controller.enqueue(base64ToBytes(b64));
    } catch {
      /* 流已关闭 */
    }
  };

  cb.onHttpDone = (reqId, error) => {
    const item = pending.get(reqId);
    if (!item) return;
    pending.delete(reqId);
    item.cleanup?.();
    if (error) {
      const err = new Error(error);
      if (!item.settled) {
        item.settled = true;
        item.reject(err);
      } else {
        try {
          item.controller?.error(err);
        } catch {
          /* 忽略 */
        }
      }
      return;
    }
    if (!item.settled) {
      item.settled = true;
      item.reject(new Error('空响应'));
      return;
    }
    try {
      item.controller?.close();
    } catch {
      /* 忽略 */
    }
  };

  cb.onHttpComplete = (reqId, status, headersJson, b64, finalUrl, redirected) => {
    const item = pending.get(reqId);
    if (!item || item.settled) return;
    pending.delete(reqId);
    item.cleanup?.();
    item.settled = true;
    let headersObj: Record<string, string> = {};
    try {
      headersObj = JSON.parse(headersJson || '{}') as Record<string, string>;
    } catch {
      /* 忽略 */
    }
    const bodyBytes = b64 ? base64ToBytes(b64) : new Uint8Array(0);
    item.resolve(buildResponse(bodyBytes as BodyInit, status, headersObj, finalUrl, redirected));
  };

  return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (!nativeFetchUrls(url, init)) {
      return origFetch(input, init);
    }

    const reqId = `http_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
    const hdrs = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
    hdrs.delete('x-da-native-doc');
    const headerObj: Record<string, string> = {};
    hdrs.forEach((v, k) => {
      headerObj[k] = v;
    });

    let bodyStr = '';
    if (typeof init?.body === 'string') {
      bodyStr = init.body;
    } else if (init?.body instanceof URLSearchParams) {
      bodyStr = init.body.toString();
    }

    // 显式告知原生桥本次为 AI 流式请求（AppBridge 会剥离该内部头再发出），
    // 兼容部分第三方中转站响应头不标 text/event-stream 的情况。
    if (method === 'POST' && /"stream"\s*:\s*true\b/.test(bodyStr) && !('x-da-stream' in headerObj)) {
      headerObj['x-da-stream'] = '1';
    }

    const isDouban = /^https?:\/\/([^/]+\.)?(?:douban|doubanio)\.com(\/|$)/i.test(url);

    return new Promise<Response>((resolve, reject) => {
      if (init?.signal?.aborted) {
        reject(new DOMException('The operation was aborted.', 'AbortError'));
        return;
      }

      const onAbort = (): void => {
        const item = pending.get(reqId);
        if (!item) return;
        pending.delete(reqId);
        item.cleanup?.();
        bridge.httpAbort(reqId);
        const err = new DOMException('The operation was aborted.', 'AbortError');
        if (!item.settled) {
          item.settled = true;
          reject(err);
        } else {
          try {
            item.controller?.error(err);
          } catch {
            /* 忽略 */
          }
        }
      };
      const cleanup = (): void => {
        init?.signal?.removeEventListener('abort', onAbort);
      };
      pending.set(reqId, { resolve, reject, cleanup, settled: false });
      init?.signal?.addEventListener('abort', onAbort, { once: true });

      try {
        bridge.httpStart(reqId, url, method, JSON.stringify(headerObj), bodyStr, isDouban);
      } catch (err) {
        pending.delete(reqId);
        cleanup();
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    });
  };
}

/** 安装 blob: 下载拦截，使页面内 `a[download].click()` 直接保存进手机下载目录 */
export function installDownloadInterceptor(bridge: AndroidBridgeApi): void {
  const Anchor = window.HTMLAnchorElement ?? (globalThis as { HTMLAnchorElement?: typeof HTMLAnchorElement }).HTMLAnchorElement;
  const UrlCtor = window.URL ?? globalThis.URL;
  if (!Anchor || !UrlCtor) return;

  const blobs = new Map<string, Blob>();
  const origCreate = UrlCtor.createObjectURL?.bind(UrlCtor);
  const origRevoke = UrlCtor.revokeObjectURL?.bind(UrlCtor);

  if (origCreate) {
    UrlCtor.createObjectURL = (obj: Blob | MediaSource): string => {
      const url = origCreate(obj);
      if (obj instanceof Blob) blobs.set(url, obj);
      return url;
    };
  }
  if (origRevoke) {
    UrlCtor.revokeObjectURL = (url: string): void => {
      blobs.delete(url);
      origRevoke(url);
    };
  }

  const origClick = Anchor.prototype.click;
  Anchor.prototype.click = function (this: HTMLAnchorElement): void {
    const filename = this.download;
    const href = this.href;
    if (filename && href && href.startsWith('blob:')) {
      const blob = blobs.get(href);
      if (blob) {
        void blob.arrayBuffer().then((buf) => {
          const b64 = bytesToBase64(new Uint8Array(buf));
          bridge.saveDownload(filename, blob.type || 'application/octet-stream', b64);
        });
        return;
      }
    }
    origClick.call(this);
  };
}

/** 安装虚拟 chrome.* 运行时 */
export function installAppShim(role: ShimRole, bridgeInput?: AndroidBridgeApi): void {
  const maybeBridge = bridgeInput ?? ensureAndroidBridge();
  if (!maybeBridge) return;
  const bridge: AndroidBridgeApi = maybeBridge;

  const cb = (window.__daAppCallbacks ??= {});

  // 1. Fetch 接管：
  //    - engine 端：所有外部 http(s)（含豆瓣 rexxar/页面 和 AI 供应商）均走 OkHttp
  //    - client 端：非同源请求（如 options 页点测试连接/拉取模型列表）走 OkHttp，避免 CORS
  globalThis.fetch = createNativeFetch(bridge, (url, init) => {
    if (!/^https?:\/\//i.test(url)) return false;
    if (role === 'engine') return true;
    if (init?.headers) {
      const h = new Headers(init.headers);
      if (h.get('x-da-native-doc') === '1') return true;
    }
    try {
      return new URL(url).origin !== window.location.origin;
    } catch {
      return false;
    }
  });

  if (role === 'client') {
    installDownloadInterceptor(bridge);
  }

  // 2. 存储监听与实现
  type StorageChange = { newValue?: unknown; oldValue?: unknown };
  const storageListeners: ((changes: Record<string, StorageChange>, area: string) => void)[] = [];
  const storageLocal = {
    async get(keys?: string | string[] | null): Promise<Record<string, unknown>> {
      const arg = keys === undefined || keys === null ? 'null' : JSON.stringify(keys);
      try {
        const raw = await bridge.storageGet(arg);
        return JSON.parse(raw || '{}') as Record<string, unknown>;
      } catch {
        return {};
      }
    },
    async set(items: Record<string, unknown>): Promise<void> {
      await bridge.storageSet(JSON.stringify(items));
      const changes: Record<string, StorageChange> = {};
      for (const [k, v] of Object.entries(items)) changes[k] = { newValue: v };
      for (const fn of storageListeners) {
        try {
          fn(changes, 'local');
        } catch {
          /* 忽略 */
        }
      }
    },
    async remove(keys: string | string[]): Promise<void> {
      const list = Array.isArray(keys) ? keys : [keys];
      // 真实 chrome.storage.local.remove 会派发只带 oldValue 的 onChanged；
      // Android 垫片之前不派发，导致删除主题/位置键后监听者收不到通知
      let old: Record<string, unknown> = {};
      try {
        old = JSON.parse((await bridge.storageGet(JSON.stringify(list))) || '{}') as Record<string, unknown>;
      } catch {
        old = {};
      }
      await bridge.storageRemove(JSON.stringify(list));
      const changes: Record<string, StorageChange> = {};
      for (const k of list) {
        if (k in old) changes[k] = { oldValue: old[k] };
      }
      if (Object.keys(changes).length === 0) return;
      for (const fn of storageListeners) {
        try {
          fn(changes, 'local');
        } catch {
          /* 忽略 */
        }
      }
    },
  };

  const clientRole = (): 'main' | 'detail' | 'options' | 'mine' => {
    const r = (window as unknown as { __DA_ROLE__?: string }).__DA_ROLE__;
    if (r === 'detail' || r === 'options' || r === 'main' || r === 'mine') return r;
    return window.location.pathname.endsWith('/options.html') ? 'options' : 'main';
  };
  // 3. 运行时消息与 Port 通道
  const msgListeners: MsgListener[] = [];
  const portConnectListeners: PortListener[] = [];
  const pendingReplies = new Map<string, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();

  const ports = new Map<
    string,
    {
      port: FakePort;
      msgCbs: ((msg: unknown) => void)[];
      dcCbs: (() => void)[];
    }
  >();

  function makePort(portId: string, name: string, sourceUrl = ''): FakePort {
    const msgCbs: ((msg: unknown) => void)[] = [];
    const dcCbs: (() => void)[] = [];
    const port: FakePort = {
      name,
      sender: { tab: { id: 1, url: sourceUrl || window.location.href } },
      onMessage: { addListener: (fn) => msgCbs.push(fn) },
      onDisconnect: { addListener: (fn) => dcCbs.push(fn) },
      postMessage: (msg) => {
        bridge.portPost(portId, role, JSON.stringify(msg));
      },
      disconnect: () => {
        if (!ports.has(portId)) return;
        ports.delete(portId);
        bridge.portClose(portId, role);
        for (const fn of dcCbs) {
          try {
            fn();
          } catch {
            /* 忽略 */
          }
        }
      },
    };
    ports.set(portId, { port, msgCbs, dcCbs });
    return port;
  }

  cb.onMessage = (envelopeJson) => {
    let env: { reqId?: string; tabId?: string; msg?: unknown; res?: unknown };
    try {
      env = JSON.parse(envelopeJson) as { reqId?: string; tabId?: string; msg?: unknown; res?: unknown };
    } catch {
      return;
    }
    // 透传管道：带 res 且不带 msg 的包就是对端发回来的响应，直接交由 onReply 处理
    if ('res' in env && !('msg' in env) && env.reqId) {
      cb.onReply?.(env.reqId, envelopeJson);
      return;
    }
    const { reqId, tabId, msg } = env;
    const reply = (res: unknown): void => {
      if (!reqId) return;
      const payload = JSON.stringify({ reqId, res });
      if (role === 'engine') {
        bridge.sendToClient(tabId ?? 'main', payload);
      } else {
        bridge.sendToEngine(payload);
      }
    };
    const senderTabId = tabId === 'options' ? 2 : tabId === 'detail' ? 3 : tabId === 'mine' ? 4 : 1;
    const sender = { tab: { id: senderTabId, url: window.location.href } };
    for (const fn of msgListeners) {
      try {
        fn(msg, sender, reply);
      } catch (err) {
        if (reqId) reply({ ok: false, error: err instanceof Error ? err.message : String(err) });
      }
    }
  };

  cb.onReply = (reqId, payloadJson) => {
    const p = pendingReplies.get(reqId);
    if (!p) return;
    pendingReplies.delete(reqId);
    try {
      const parsed = JSON.parse(payloadJson) as { res?: unknown };
      p.resolve(parsed.res);
    } catch (err) {
      p.reject(err instanceof Error ? err : new Error(String(err)));
    }
  };

  cb.onPortOpen = (portId, name) => {
    const port = makePort(portId, name);
    for (const fn of portConnectListeners) {
      try {
        fn(port);
      } catch {
        /* 忽略 */
      }
    }
  };

  cb.onPortMessage = (portId, msgJson) => {
    const entry = ports.get(portId);
    if (!entry) return;
    try {
      const msg = JSON.parse(msgJson) as unknown;
      for (const fn of entry.msgCbs) fn(msg);
    } catch {
      /* 忽略 */
    }
  };

  cb.onPortDisconnect = (portId) => {
    const entry = ports.get(portId);
    if (!entry) return;
    ports.delete(portId);
    for (const fn of entry.dcCbs) {
      try {
        fn();
      } catch {
        /* 忽略 */
      }
    }
  };

  const version = (() => {
    try {
      return bridge.getAppVersion() || '3.8.0';
    } catch {
      return '3.8.0';
    }
  })();

  const fakeChrome = {
    runtime: {
      lastError: null as { message: string } | null,
      getManifest: () => ({ version, name: '音综组摸鱼器' }),
      getURL: (path: string) => `https://appassets.androidplatform.net/web/${path.replace(/^\/+/, '')}`,
      openOptionsPage: async () => {
        bridge.openOptions('');
      },
      sendMessage: (msg: unknown) => {
        const reqId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const source = clientRole();
        return new Promise((resolve, reject) => {
          const timer = window.setTimeout(() => {
            if (pendingReplies.delete(reqId)) reject(new Error('内部通信超时'));
          }, 60_000);
          pendingReplies.set(reqId, {
            resolve: (v) => {
              window.clearTimeout(timer);
              resolve(v);
            },
            reject: (e) => {
              window.clearTimeout(timer);
              reject(e);
            },
          });
          bridge.sendToEngine(JSON.stringify({ reqId, tabId: source, msg }));
        });
      },
      connect: (connectInfo?: { name?: string }) => {
        const portId = `port_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const name = connectInfo?.name ?? '';
        const source = clientRole();
        const port = makePort(portId, name);
        bridge.portOpen(portId, name, source);
        return port;
      },
      onMessage: { addListener: (fn: MsgListener) => msgListeners.push(fn) },
      onConnect: { addListener: (fn: PortListener) => portConnectListeners.push(fn) },
      onInstalled: { addListener: () => {} },
      onStartup: { addListener: () => {} },
    },
    storage: {
      local: storageLocal,
      onChanged: {
        addListener: (fn: (c: Record<string, StorageChange>, a: string) => void) => {
          storageListeners.push(fn);
        },
        removeListener: (fn: (c: Record<string, StorageChange>, a: string) => void) => {
          const i = storageListeners.indexOf(fn);
          if (i >= 0) storageListeners.splice(i, 1);
        },
      },
    },
    tabs: {
      query: async () => [{ id: 1, url: window.location.href }],
      create: async (opts: { url?: string }) => {
        const u = opts.url ?? '';
        const hashIdx = u.indexOf('#');
        const hash = hashIdx >= 0 ? u.slice(hashIdx + 1) : '';
        if (u.includes('options.html')) bridge.openOptions(hash);
        return { id: 2, url: u };
      },
      sendMessage: (tabId: number, msg: unknown) => {
        const reqId = `tab_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const targetRole = tabId === 2 ? 'options' : tabId === 3 ? 'detail' : tabId === 4 ? 'mine' : 'main';
        return new Promise((resolve, reject) => {
          const timer = window.setTimeout(() => {
            if (pendingReplies.delete(reqId)) reject(new Error('页面无响应'));
          }, 35_000);
          pendingReplies.set(reqId, {
            resolve: (v) => {
              window.clearTimeout(timer);
              resolve(v);
            },
            reject: (e) => {
              window.clearTimeout(timer);
              reject(e);
            },
          });
          bridge.sendToClient(targetRole, JSON.stringify({ reqId, msg }));
        });
      },
    },
    permissions: {
      contains: async () => true,
      request: async () => true,
    },
    downloads: {
      download: async (opts: { url?: string; filename?: string }) => {
        const url = opts.url ?? '';
        const filename = opts.filename ?? 'backup.json';
        if (url.startsWith('data:')) {
          const comma = url.indexOf(',');
          if (comma > 0) {
            const meta = url.slice(5, comma);
            const raw = url.slice(comma + 1);
            const mime = meta.split(';')[0] || 'application/octet-stream';
            const b64 = meta.includes(';base64')
              ? raw
              : bytesToBase64(new TextEncoder().encode(decodeURIComponent(raw)));
            bridge.saveDownload(filename, mime, b64);
          }
        }
        return 1;
      },
    },
    notifications: {
      create: async (opts: { title?: string; message?: string }) => {
        bridge.notify(opts.title ?? '音综组摸鱼器', opts.message ?? '');
        return '1';
      },
    },
    contextMenus: {
      removeAll: (cb?: () => void) => cb?.(),
      create: () => {},
      onClicked: { addListener: () => {} },
    },
    commands: {
      onCommand: { addListener: () => {} },
    },
    action: {
      setBadgeText: async () => {},
      setBadgeBackgroundColor: async () => {},
    },
    i18n: {
      getMessage: (s: string) => s,
    },
  };

  (globalThis as unknown as { chrome: unknown }).chrome = fakeChrome;
}
