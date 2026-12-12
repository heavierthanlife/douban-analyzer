/**
 * 用隐藏 iframe 抓同源页面 HTML。
 *
 * 为什么不用 fetch：豆瓣对 `fetch` 请求某些 HTML 页面（比如 `/people/<uid>/doulists`）
 * 会直接回 **403**（XHR 特征被拦），但同一个地址用**文档导航**打开却是正常的。
 * iframe 导航走的是文档请求，带上完整 cookie 与浏览器头，同源还能直接读 contentDocument。
 *
 * 用完立刻移除，不影响页面；失败/超时返回 null，绝不抛错。
 */

const IFRAME_CLASS = 'da-hidden-fetch-frame';

export function fetchHtmlViaIframe(url: string, timeoutMs = 6000, settleMs = 600): Promise<string | null> {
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
      // 豆瓣很多列表是 onload 之后再异步渲染的，立刻读会读到空壳；
      // 等一小会儿再序列化，拿到的是渲染后的 DOM。
      window.setTimeout(() => {
        try {
          const doc = iframe.contentDocument;
          if (!doc) {
            finish(null);
            return;
          }
          const html = doc.documentElement?.outerHTML ?? doc.body?.innerHTML ?? null;
          // 有些拦截页只有一行字，交给上层判断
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

/** 清理可能残留的抓取用 iframe（切换页面/关闭时调用） */
export function removeFetchFrames(): void {
  for (const el of Array.from(document.querySelectorAll(`iframe.${IFRAME_CLASS}`))) el.remove();
}
