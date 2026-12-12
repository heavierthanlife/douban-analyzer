import { installAppShim } from './shim.js';
import { installDoubanCleaner } from './douban-clean.js';
import { installNativeViews } from './native-ui/native-views.js';
import { installOriginalPullPager } from './original-pull-pager.js';
import { installNetworkSpy } from './native-ui/net-spy.js';
import { installThirdPartyLinkPrompt } from './native-ui/third-party-links.js';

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
  // 先装侦察器：后面「楼层赞 / 选收藏夹」要靠它学到豆瓣页面真正请求的接口
  installNetworkSpy();
  // 第三方链接：不在 App 内跳转/另开，先问一句再交给系统浏览器
  installThirdPartyLinkPrompt();
  installDoubanCleaner();

  // 等 shim 与面板宿就绪后再接管准原生视图，确保 AI 入口按钮完美融合不闪烁
  await import('../content.js');
  installNativeViews();
  // 准原生视图关掉时（原网页模式）也要能「页首继续上滑进上一页」
  installOriginalPullPager();

  // 告诉宿主「这一层已经画好了」：宿主会把它从透明淡入，避免先闪一下电脑版
  (window as unknown as { __DA_ANDROID__?: { contentReady?: () => void } }).__DA_ANDROID__?.contentReady?.();
}

void bootClient();
