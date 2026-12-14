/**
 * 抓取同源豆瓣 HTML 页面。
 *
 * 1. **Android 原生直通（首选）**：当存在原生 OkHttp 桥（`window.__DA_ANDROID__.httpStart`）时，
 *    通过 `X-DA-Native-Doc: 1` 走原生 OkHttp 并附带完整浏览器文档导航请求头
 *    （`Sec-Fetch-Dest: document` / `Sec-Fetch-Mode: navigate` + `CookieManager` 登录态），
 *    既绕过浏览器 XHR `Sec-Fetch-Mode: cors` 触发的 403，又彻底省去创建隐藏 `<iframe>` 加载整套外链脚本/样式表的沉重开销。
 * 2. **隐藏 iframe 兜底**：扩展环境或原生直连未拿到有效正文时，退回同源文档 iframe 抓取。
 *
 * 失败/超时返回 null，绝不抛错。
 */

const IFRAME_CLASS = 'da-hidden-fetch-frame';

/** 判断原生 OkHttp 拉回来的页面是不是风控/登录拦截页（是则回退同源 iframe） */
function isBlockedDoubanDoc(finalUrl: string, html: string): boolean {
  if (/\/misc\/sorry|accounts\.douban\.com|\/passport\/login/i.test(finalUrl)) return true;
  if (/检测到有异常请求|sec\.douban\.com\/?[^"'<>]*challenge/i.test(html)) return true;
  if (/<title[^>]*>\s*(?:登录豆瓣|豆瓣\s*-\s*登录|禁止访问)\s*<\/title>/i.test(html)) return true;
  if (/action=["'][^"']*\/misc\/sorry/i.test(html) || /accounts\.douban\.com\/j\/mobile\/login/i.test(html)) {
    return true;
  }
  return false;
}

async function tryFetchHtmlViaNativeBridge(url: string, timeoutMs: number): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const bridge = (window as unknown as { __DA_ANDROID__?: { httpStart?: unknown } }).__DA_ANDROID__;
  if (typeof bridge?.httpStart !== 'function') return null;
  try {
    const resp = await fetch(url, {
      method: 'GET',
      credentials: 'include',
      signal: AbortSignal.timeout(Math.max(800, timeoutMs)),
      headers: {
        'X-DA-Native-Doc': '1',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'same-origin',
        'Upgrade-Insecure-Requests': '1',
      },
    });
    if (!resp.ok) return null;
    const html = await resp.text();
    if (!html || html.length <= 200) return null;
    if (isBlockedDoubanDoc(resp.url || '', html)) return null;
    return html;
  } catch {
    return null;
  }
}

export async function fetchHtmlViaIframe(url: string, timeoutMs = 6000, settleMs = 600): Promise<string | null> {
  const nativeHtml = await tryFetchHtmlViaNativeBridge(url, timeoutMs);
  if (nativeHtml) return nativeHtml;

  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve(null);
      return;
    }
    let settled = false;
    const iframe = document.createElement('iframe');
    iframe.className = IFRAME_CLASS;
    iframe.setAttribute('aria-hidden', 'true');
    iframe.setAttribute('tabindex', '-1');
    iframe.style.cssText = 'position:fixed;left:-300vw;top:0;width:2px;height:2px;opacity:0;pointer-events:none;border:0';

    const finish = (html: string | null): void => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      try {
        iframe.remove();
      } catch {
        /* ignore */
      }
      resolve(html);
    };

    const timer = window.setTimeout(() => finish(null), Math.max(500, timeoutMs));
    iframe.onload = () => {
      window.setTimeout(() => {
        try {
          const doc = iframe.contentDocument;
          if (!doc) {
            finish(null);
            return;
          }
          const html = doc.documentElement?.outerHTML ?? doc.body?.innerHTML ?? null;
          finish(html && html.length > 200 ? html : null);
        } catch {
          finish(null);
        }
      }, Math.max(0, settleMs));
    };
    iframe.onerror = () => finish(null);
    try {
      iframe.src = url;
      (document.body || document.documentElement).appendChild(iframe);
    } catch {
      finish(null);
    }
  });
}
