import { installAppShim } from './shim.js';
import { chromeStorage, loadConfig, saveConfig } from '../background/storage.js';
import { buildFreePresetPatch } from '../providers/free-preset.js';

/**
 * Android App 的后台 Engine WebView 入口。
 *
 * 必须用动态 import('../background/index.js')：
 * ES module 静态 import 会在当前文件代码运行前被提升执行，
 * 而 background/index.ts 顶层就会立刻调用 chrome.runtime.onMessage / onConnect。
 */
async function bootEngine(): Promise<void> {
  // 先装虚拟 chrome.* 与 OkHttp 版 fetch（同时把原生消息端口包成 __DA_ANDROID__ 门面）
  installAppShim('engine');
  const bridge = window.__DA_ANDROID__;
  if (!bridge) {
    console.warn('[da-app-engine] missing __DA_ANDROID__ bridge');
    return;
  }

  // 2. 启动原有 background 主引擎（不改一行业务逻辑）
  const { tasks, batch } = await import('../background/index.js');

  // 通知原生宿主：Engine 的 onMessage / onConnect 已就绪，可以把排队的客户端消息冲刷过来了
  bridge.markEngineReady?.();

  // 3. 补齐浏览器扩展 onInstalled 的首次预置逻辑（不抢占首页跳转设置页）
  try {
    const storage = chromeStorage();
    const raw = await storage.get(['installedAt', 'freePresetDismissed']);
    if (!raw['installedAt']) {
      await storage.set({ installedAt: Date.now(), freePresetDismissed: false });
      const config = await loadConfig(storage);
      const patch = buildFreePresetPatch(config, true);
      if (patch) await saveConfig(patch, storage);
    }
  } catch {
    /* 预置失败不影响启动 */
  }

  // 4. 前台服务保活同步：状态去重 + 运行期文案 1000ms 节流，避免流式生成时高频触发系统通知 IPC
  let lastKeepAliveActive = false;
  let lastKeepAliveMsg = '';
  let lastKeepAliveAt = 0;
  let keepAliveTimer: number | null = null;

  const flushKeepAlive = (activeNow: boolean, msg: string): void => {
    if (keepAliveTimer !== null) {
      window.clearTimeout(keepAliveTimer);
      keepAliveTimer = null;
    }
    lastKeepAliveActive = activeNow;
    lastKeepAliveMsg = msg;
    lastKeepAliveAt = Date.now();
    bridge.setKeepAlive(activeNow, msg);
  };

  const syncKeepAlive = (): void => {
    const active = tasks.list().filter((t) => t.state === 'running' || t.state === 'paused' || t.state === 'queued');
    const batchSnap = batch.snapshot();
    const batchRunning = batchSnap?.phase === 'running' || batchSnap?.phase === 'paused';
    if (active.length > 0 || batchRunning) {
      const top = active[0];
      const msg = batchRunning
        ? `批量分析 ${batchSnap?.doneCount ?? 0}/${batchSnap?.items.length ?? 0}`
        : top?.message || '正在分析豆瓣帖子…';
      if (!lastKeepAliveActive) {
        flushKeepAlive(true, msg);
        return;
      }
      if (msg === lastKeepAliveMsg) return;
      const elapsed = Date.now() - lastKeepAliveAt;
      if (elapsed >= 1000) {
        flushKeepAlive(true, msg);
      } else if (keepAliveTimer === null) {
        keepAliveTimer = window.setTimeout(() => {
          keepAliveTimer = null;
          syncKeepAlive();
        }, 1000 - elapsed);
      }
    } else {
      if (keepAliveTimer !== null) {
        window.clearTimeout(keepAliveTimer);
        keepAliveTimer = null;
      }
      if (lastKeepAliveActive) {
        flushKeepAlive(false, '');
      }
    }
  };

  tasks.subscribe(syncKeepAlive);
  batch.subscribe(syncKeepAlive);
  syncKeepAlive();
}

void bootEngine();
