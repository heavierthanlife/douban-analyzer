import { installAppShim } from './shim.js';
import { installDoubanCleaner } from './douban-clean.js';
import { installNativeViews } from './native-ui/native-views.js';
import { installOriginalPullPager } from './original-pull-pager.js';
import { installThirdPartyLinkPrompt } from './native-ui/third-party-links.js';
import { installBackHandler } from './overlay-lock.js';

declare global {
  interface Window {
    __DA_CLIENT_BOOTED__?: boolean;
  }
}

type PanelTab = 'panel' | 'history' | 'batch' | 'lexicon';

type ClientPanelWindow = Window & {
  __daOpenPanel?: (tab?: PanelTab) => void;
  __daTriggerAnalysis?: () => void;
  __daSyncNativeHideAi?: () => void;
  __daBootTiming?: (t: string) => void;
  __DA_ASSET_VER__?: string;
};

let panelLoadPromise: Promise<void> | null = null;

/**
 * 按需懒加载独立拆包的 AI 面板 bundle（content-panel.js）。
 *
 * 准原生模式下首屏不再解析/挂载 300KB+ 的面板代码与大段 CSS，
 * 只在用户点击「AI 总结 / 批量分析 / 词典」或切到原网页模式时才从本地同源路径秒级拉起。
 */
function ensurePanelLoaded(): Promise<void> {
  if (document.getElementById('douban-ai-analyzer-host')) {
    return Promise.resolve();
  }
  if (panelLoadPromise) return panelLoadPromise;

  panelLoadPromise = new Promise<void>((resolve) => {
    let settled = false;
    const finish = (): void => {
      if (settled) return;
      settled = true;
      (window as ClientPanelWindow).__daSyncNativeHideAi?.();
      resolve();
    };
    const ver = (window as ClientPanelWindow).__DA_ASSET_VER__;
    const script = document.createElement('script');
    script.src = ver ? `/__da_assets__/web/content-panel.js?v=${encodeURIComponent(ver)}` : '/__da_assets__/web/content-panel.js';
    script.async = true;
    script.onload = () => finish();
    script.onerror = () => {
      script.remove();
      try {
        window.__DA_ANDROID__?.evalAsset?.('content-panel.js');
      } catch {
        /* ignore */
      }
      window.setTimeout(finish, 0);
    };
    (document.head || document.documentElement).appendChild(script);
  });
  return panelLoadPromise;
}

function installPanelLazyStubs(): void {
  const win = window as ClientPanelWindow;
  const stubOpen = (tab: PanelTab = 'panel'): void => {
    void ensurePanelLoaded().then(() => {
      if (win.__daOpenPanel && win.__daOpenPanel !== stubOpen) {
        win.__daOpenPanel(tab);
      }
    });
  };
  const stubTrigger = (): void => {
    void ensurePanelLoaded().then(() => {
      if (win.__daTriggerAnalysis && win.__daTriggerAnalysis !== stubTrigger) {
        win.__daTriggerAnalysis();
      }
    });
  };
  if (!win.__daOpenPanel) win.__daOpenPanel = stubOpen;
  if (!win.__daTriggerAnalysis) win.__daTriggerAnalysis = stubTrigger;

  // 面板尚未挂载时兜底响应后台指令与页面级 douban:fetch
  chrome.runtime.onMessage.addListener(
    (msg: { type?: string; url?: string; target?: PanelTab }, _sender, sendResponse) => {
      if (document.getElementById('douban-ai-analyzer-host')) return;
      if (msg?.type === 'trigger-analysis') {
        stubTrigger();
        sendResponse({ ok: true });
        return;
      }
      if (msg?.type === 'panel:open') {
        stubOpen(msg.target ?? 'panel');
        sendResponse({ ok: true });
        return;
      }
      if (msg?.type === 'douban:fetch' && msg.url) {
        void (async () => {
          try {
            const resp = await fetch(msg.url as string, {
              credentials: 'include',
              signal: AbortSignal.timeout(30_000),
            });
            sendResponse({ ok: true, status: resp.status, body: await resp.text() });
          } catch (err) {
            sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) });
          }
        })();
        return true;
      }
    },
  );
}

/**
 * Android WebView 注入豆瓣页面的总入口（代替 content.js）。
 *
 * onPageFinished 在重定向或回退时可能连续触发多次，必须做幂等守卫。
 */
async function bootClient(): Promise<void> {
  if (window.__DA_CLIENT_BOOTED__) return;
  window.__DA_CLIENT_BOOTED__ = true;

  const t0 = performance.now();
  const marks: string[] = [];
  const mark = (name: string): void => {
    marks.push(`${name}=${Math.round(performance.now() - t0)}`);
  };
  const flush = (): void => {
    (window as ClientPanelWindow).__daBootTiming?.(marks.join(' '));
  };

  installAppShim('client');
  mark('shim');
  // 物理返回键浮层栈（灯箱 / 回复抽屉 / 底部抽屉）：无需等待 AI 面板即可生效
  installBackHandler();
  // 第三方链接：不在 App 内跳转/另开，先问一句再交给系统浏览器
  installThirdPartyLinkPrompt();
  installPanelLazyStubs();

  // 先挂载准原生视图，再运行原网页净化器：
  // 准原生已接管（#da-native-root 存在）时，净化器可直接跳过上千次 getComputedStyle 与全树扫描！
  installNativeViews();
  mark('native');
  (window as unknown as { __DA_ANDROID__?: { contentReady?: () => void } }).__DA_ANDROID__?.contentReady?.();
  mark('ready');
  flush();

  installDoubanCleaner();
  installOriginalPullPager();

  const syncPanelForOriginalMode = (): void => {
    if (!document.getElementById('da-native-root')) {
      window.setTimeout(() => {
        if (!document.getElementById('da-native-root')) void ensurePanelLoaded();
      }, 120);
    }
  };
  syncPanelForOriginalMode();
  window.addEventListener('da:native-ui-changed', syncPanelForOriginalMode);
}

void bootClient();
