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
  const bridge = window.__DA_ANDROID__;
  if (!bridge) {
    console.warn('[da-app-engine] missing __DA_ANDROID__ bridge');
    return;
  }

  // 1. 先安装虚拟 chrome.* 与 OkHttp 版 fetch
  installAppShim('engine', bridge);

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

  // 4. 前台服务保活同步：有分析或批量任务在跑就通知原生拉起状态栏通知，
  //    切到微信等后台也不会被系统杀死网络请求
  const syncKeepAlive = (): void => {
    const active = tasks.list().filter((t) => t.state === 'running' || t.state === 'paused' || t.state === 'queued');
    const batchSnap = batch.snapshot();
    const batchRunning = batchSnap?.phase === 'running' || batchSnap?.phase === 'paused';
    if (active.length > 0 || batchRunning) {
      const top = active[0];
      const msg = batchRunning
        ? `批量分析 ${batchSnap?.doneCount ?? 0}/${batchSnap?.items.length ?? 0}`
        : top?.message || '正在分析豆瓣帖子…';
      bridge.setKeepAlive(true, msg);
    } else {
      bridge.setKeepAlive(false, '');
    }
  };

  tasks.subscribe(syncKeepAlive);
  batch.subscribe(syncKeepAlive);
  syncKeepAlive();
}

void bootEngine();
