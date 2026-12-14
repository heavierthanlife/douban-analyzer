import { installAppShim } from './shim.js';
import { installDoubanCleaner } from './douban-clean.js';
import { installNativeViews } from './native-ui/native-views.js';
import { installOriginalPullPager } from './original-pull-pager.js';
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

  // 从「页面导航开始」到各阶段的耗时（performance.now 起点就是导航开始）
  const t0 = performance.now();
  const marks: string[] = [];
  const mark = (name: string): void => {
    marks.push(`${name}=${Math.round(performance.now() - t0)}`);
  };
  const flush = (): void => {
    (window as unknown as { __daBootTiming?: (t: string) => void }).__daBootTiming?.(marks.join(' '));
  };

  installAppShim('client');
  mark('shim');
  // 第三方链接：不在 App 内跳转/另开，先问一句再交给系统浏览器
  installThirdPartyLinkPrompt();
  installDoubanCleaner();

  /*
   * 顺序很关键：先把准原生界面渲染出来并通知宿主淡入，AI 面板（单独 300KB+）挪到最后异步加载。
   *
   * 以前是 `await import('../content.js')` 在 installNativeViews 之前 ——
   * 每次进楼 / 进账号页都要先下载解析并执行整个面板 bundle，页面就白着，
   * 这正是「空白两三秒」的最大头。面板晚几百毫秒到不影响使用（点 AI 时会再等一下）。
   */
  installNativeViews();
  mark('native');
  (window as unknown as { __DA_ANDROID__?: { contentReady?: () => void } }).__DA_ANDROID__?.contentReady?.();
  mark('ready');
  flush();
  // 准原生视图关掉时（原网页模式）也要能「页首继续上滑进上一页」
  installOriginalPullPager();

  void import('../content.js')
    .then(() => {
      // 面板异步加载完后，再把准原生页面的「隐藏右下角浮动 AI 按钮」与主题对齐一次
      (window as unknown as { __daSyncNativeHideAi?: () => void }).__daSyncNativeHideAi?.();
    })
    .catch(() => {
      /* 面板加载失败不影响准原生界面 */
    });
}

void bootClient();
