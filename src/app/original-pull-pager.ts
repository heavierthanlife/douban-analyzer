/**
 * 原网页模式下的「页首继续上滑 = 上一页」。
 *
 * 准原生视图关掉时页面就是豆瓣原版，这里只做一件事：把「已经在页首还继续下拉」
 * 从「刷新整页」改成「进上一页」，和准原生视图保持同一套直觉。
 * 没有上一页时完全不拦截，照旧可以下拉刷新。
 */

import { attachPullToPrev } from './pull-pager.js';
import { setNativePullGesture } from './overlay-lock.js';

const TOPIC_RE = /\/group\/topic\/\d+/i;
const NATIVE_HOST_ID = 'da-native-root';

function prevHrefOf(doc: Document, baseUrl: string): string {
  const anchor = doc.querySelector<HTMLAnchorElement>('.paginator .prev a[href], #content .paginator .prev a[href]');
  const href = anchor?.getAttribute('href') ?? '';
  if (!href) return '';
  try {
    return new URL(href, baseUrl).toString();
  } catch {
    return '';
  }
}

function nativeShellMounted(): boolean {
  return Boolean(document.getElementById(NATIVE_HOST_ID));
}

export function installOriginalPullPager(): void {
  if (!TOPIC_RE.test(window.location.href)) return;
  const win = window as unknown as { __daOriginalPullInstalled?: boolean };
  if (win.__daOriginalPullInstalled) return;
  win.__daOriginalPullInstalled = true;

  const handle = attachPullToPrev({
    canPull: () => !nativeShellMounted() && Boolean(prevHrefOf(document, window.location.href)),
    onPull: () => {
      const href = prevHrefOf(document, window.location.href);
      if (href) window.location.href = href;
    },
  });

  const syncPullGesture = (): void => {
    setNativePullGesture('original', !nativeShellMounted() && Boolean(prevHrefOf(document, window.location.href)));
  };

  syncPullGesture();
  // 准原生视图挂上 / 切回原网页时重新交还下拉手势
  window.addEventListener('da:native-ui-changed', syncPullGesture);

  window.addEventListener(
    'pagehide',
    () => {
      handle.detach();
      setNativePullGesture('original', false);
    },
    { once: true },
  );
}
