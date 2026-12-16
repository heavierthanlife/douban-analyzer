import { installAppShim } from './shim.js';
import { installDoubanCleaner } from './douban-clean.js';
import { installNativeViews } from './native-ui/native-views.js';
import { installOriginalPullPager } from './original-pull-pager.js';
import { installThirdPartyLinkPrompt } from './native-ui/third-party-links.js';
import { installBackHandler } from './overlay-lock.js';

declare global {
  interface Window {
    __DA_CLIENT_BOOTED__?: boolean;
    __DA_READER_ONLY__?: boolean;
  }
}

/**
 * 纯豆瓣浏览器（reader 变体）注入入口。
 *
 * 与含 AI 的 `client.ts` 彻底隔离：
 *  - 零 AI 面板 / 零 `content-panel.js` / 零 `engineWebView` 通信
 *  - 只保留准原生阅读、内置离线统计仪表盘、图墙、增强筛选、离线导出与回帖/互动能力
 */
async function bootReaderClient(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (window.__DA_CLIENT_BOOTED__) return;
  window.__DA_CLIENT_BOOTED__ = true;
  window.__DA_READER_ONLY__ = true;

  const t0 = performance.now();
  const marks: string[] = [];
  const mark = (name: string): void => {
    marks.push(`${name}=${Math.round(performance.now() - t0)}`);
  };

  installAppShim('client');
  mark('shim');
  installBackHandler();
  installThirdPartyLinkPrompt();

  installNativeViews();
  mark('native');
  (window as unknown as { __DA_ANDROID__?: { contentReady?: () => void } }).__DA_ANDROID__?.contentReady?.();
  mark('ready');
  (window as unknown as { __daBootTiming?: (t: string) => void }).__daBootTiming?.(marks.join(' '));

  installDoubanCleaner();
  installOriginalPullPager();
}

void bootReaderClient();
