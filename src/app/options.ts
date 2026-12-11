import { installAppShim } from './shim.js';

/**
 * Android App「AI 设置」Tab 入口（等价于扩展的 options.html）。
 */
async function bootOptions(): Promise<void> {
  installAppShim('client');
  await import('../pages/options.js');
}

void bootOptions();
