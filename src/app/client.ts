import { installAppShim } from './shim.js';
import { installDoubanCleaner } from './douban-clean.js';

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

  // 等 shim 就绪后再加载原有 content script（挂载 AI 面板、响应 douban:fetch）
  await import('../content.js');
}

void bootClient();
