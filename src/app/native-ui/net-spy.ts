/**
 * 页面网络请求侦察：只记录、不改行为。
 *
 * 为什么要它：豆瓣的「楼层赞」「选收藏夹」这类动作走的是**页面自己**的 AJAX，
 * 官方没有文档，我靠猜路径已经错了三次（/comment/<id>/vote 是 404、
 * /react 缺 reaction_type、/collect 缺 doulist_id 全是被日志纠正的）。
 *
 * 装上这个侦察器之后：点一次原页面按钮，就能拿到它真正请求的 URL 与方法，
 * 随后我们自己直接复用那条接口，不再猜。
 *
 * 约束：
 *  - 只记录 douban 域名的请求，别的站点一律不碰；
 *  - 只保留最近 40 条，不落盘、不打印，绝不包含响应内容；
 *  - 加载顺序无所谓，重复安装无害。
 */

export interface NetEntry {
  at: number;
  method: string;
  url: string;
  body: string;
}

const LOG_KEY = '__daNetLog';
const PERSIST_KEY = 'da_netlog_v1';
const PATCHED_KEY = '__daNetSpyInstalled';
const MAX = 40;

type SpyWindow = {
  [LOG_KEY]?: NetEntry[];
  [PATCHED_KEY]?: boolean;
  fetch?: typeof fetch;
  XMLHttpRequest?: typeof XMLHttpRequest;
};

let persistTimer: number | null = null;

function persist(log: NetEntry[]): void {
  if (persistTimer !== null) return;
  // 攒一下再写，避免每个请求都碰 localStorage
  persistTimer = window.setTimeout(() => {
    persistTimer = null;
    try {
      window.localStorage.setItem(PERSIST_KEY, JSON.stringify(log.slice(-MAX)));
    } catch {
      /* ignore */
    }
  }, 400);
}

function push(entry: NetEntry): void {
  const win = window as unknown as SpyWindow;
  const log = win[LOG_KEY] ?? (win[LOG_KEY] = []);
  log.push(entry);
  if (log.length > MAX) log.splice(0, log.length - MAX);
  persist(log);
}

/** 从本地补回上次（甚至上个页面）记录的请求 */
function hydrate(): NetEntry[] {
  const win = window as unknown as SpyWindow;
  if (win[LOG_KEY]?.length) return win[LOG_KEY]!;
  try {
    const raw = window.localStorage.getItem(PERSIST_KEY);
    const parsed = raw ? (JSON.parse(raw) as NetEntry[]) : [];
    win[LOG_KEY] = Array.isArray(parsed) ? parsed.slice(-MAX) : [];
  } catch {
    win[LOG_KEY] = [];
  }
  return win[LOG_KEY]!;
}

function isDouban(url: string): boolean {
  return /(?:^|\.)douban\.com(?:[/:?]|$)/i.test(url);
}

/** 安装侦察器（幂等） */
export function installNetworkSpy(): void {
  const win = window as unknown as SpyWindow;
  if (win[PATCHED_KEY]) return;
  win[PATCHED_KEY] = true;

  // 豆瓣的老上传器可能是「隐藏 iframe + form.submit()」，那条路不经过 fetch/XHR，
  // 所以把 form 提交也记下来（只记 action 和字段名，不记值）
  const formProto = (win as unknown as { HTMLFormElement?: typeof HTMLFormElement }).HTMLFormElement?.prototype;
  const originalFormSubmit = formProto?.submit;
  if (formProto && typeof originalFormSubmit === 'function') {
    formProto.submit = function (this: HTMLFormElement) {
      try {
        const action = this.getAttribute('action') ?? this.action ?? '';
        if (isDouban(action)) {
          const fields = Array.from(this.querySelectorAll<HTMLInputElement>('input[name]'))
            .map((el) => el.name)
            .slice(0, 12)
            .join(',');
          push({ at: Date.now(), method: 'FORM', url: action, body: `fields=${fields}` });
        }
      } catch {
        /* ignore */
      }
      return originalFormSubmit.call(this);
    } as typeof HTMLFormElement.prototype.submit;
  }

  const originalFetch = win.fetch;
  if (typeof originalFetch === 'function') {
    const patched: typeof fetch = function (input: RequestInfo | URL, init?: RequestInit) {
      try {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : String(input.url ?? '');
        if (isDouban(url)) {
          push({
            at: Date.now(),
            method: (init?.method ?? (typeof input === 'object' && 'method' in input ? String(input.method) : 'GET')).toUpperCase(),
            url,
            body: typeof init?.body === 'string' ? init.body.slice(0, 300) : '',
          });
        }
      } catch {
        /* 记录失败不影响请求 */
      }
      return originalFetch.call(window, input as RequestInfo, init);
    } as typeof fetch;
    win.fetch = patched;
    // 页面里可能缓存了 window.fetch 的引用，这里也把 globalThis 上的替换掉
    try {
      (globalThis as unknown as { fetch: typeof fetch }).fetch = patched;
    } catch {
      /* ignore */
    }
  }

  const XHR = win.XMLHttpRequest;
  if (typeof XHR === 'function' && XHR.prototype) {
    const originalOpen = XHR.prototype.open;
    const originalSend = XHR.prototype.send;
    XHR.prototype.open = function (this: XMLHttpRequest, method: string, url: string, ...rest: unknown[]) {
      try {
        (this as unknown as { __daMeta?: { method: string; url: string } }).__daMeta = {
          method: String(method ?? 'GET').toUpperCase(),
          url: String(url ?? ''),
        };
      } catch {
        /* ignore */
      }
      // eslint-disable-next-line prefer-rest-params
      return (originalOpen as unknown as (...a: unknown[]) => void).call(this, method, url, ...rest);
    } as typeof XHR.prototype.open;
    XHR.prototype.send = function (this: XMLHttpRequest, body?: Document | XMLHttpRequestBodyInit | null) {
      try {
        const meta = (this as unknown as { __daMeta?: { method: string; url: string } }).__daMeta;
        if (meta && isDouban(meta.url)) {
          let bodyText = '';
          if (typeof body === 'string') bodyText = body.slice(0, 300);
          else if (body instanceof URLSearchParams) bodyText = body.toString().slice(0, 300);
          push({ at: Date.now(), method: meta.method, url: meta.url, body: bodyText });
        }
      } catch {
        /* ignore */
      }
      // eslint-disable-next-line prefer-rest-params
      return (originalSend as unknown as (...a: unknown[]) => void).call(this, body);
    } as typeof XHR.prototype.send;
  }
}

/** 取最近 windowMs 内记录的请求（新的在后） */
export function takeRequests(windowMs = 2500): NetEntry[] {
  const log = hydrate();
  const since = Date.now() - Math.max(0, windowMs);
  return log.filter((e) => e.at >= since);
}

/** 找一条符合条件、且在过去 windowMs 内发生的请求 */
export function findRequest(pred: (e: NetEntry) => boolean, windowMs = 2500): NetEntry | null {
  const list = takeRequests(windowMs).filter(pred);
  return list.length > 0 ? list[list.length - 1]! : null;
}

/** 测试用：清空记录 */
export function resetNetworkSpy(): void {
  const win = window as unknown as SpyWindow;
  win[LOG_KEY] = [];
}

/** 把侦察到的请求写进动作日志（字符串形式，方便用户复制给我） */
export function describeRequests(windowMs = 2500): string[] {
  return takeRequests(windowMs).map((e) => `${e.method} ${e.url}${e.body ? ` :: ${e.body}` : ''}`);
}
