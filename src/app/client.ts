import { installAppShim } from './shim.js';
import { installDoubanCleaner } from './douban-clean.js';
import { installNativeViews } from './native-ui/native-views.js';
import { installOriginalPullPager } from './original-pull-pager.js';

declare global {
  interface Window {
    __DA_CLIENT_BOOTED__?: boolean;
  }
}

/**
 * Android WebView 注入豆瓣页面的总入口（代替 content.js）。
 *
 * onPageFinished 在重定向或回退时可能连续触发多次，必须做幂等守卫。
 */
async function bootClient(): Promise<void> {
  if (window.__DA_CLIENT_BOOTED__) return;
  window.__DA_CLIENT_BOOTED__ = true;

  installAppShim('client');
  installDoubanCleaner();

  // 等 shim 与面板宿就绪后再接管准原生视图，确保 AI 入口按钮完美融合不闪烁
  await import('../content.js');
  installNativeViews();
  // 准原生视图关掉时（原网页模式）也要能「页首继续上滑进上一页」
  installOriginalPullPager();
}

void bootClient();
