import { installAppShim } from './shim.js';

/**
 * Android App「AI 设置」Tab 入口（等价于扩展的 options.html）。
 */
async function bootOptions(): Promise<void> {
  installAppShim('client');

  // 给手机 WebView 补一点紧凑边距和触控尺寸优化
  const mobileStyle = document.createElement('style');
  mobileStyle.textContent = `
    @media (max-width: 600px) {
      body { padding: 14px 12px 48px !important; }
      .card { padding: 14px 12px !important; }
      header.top h1 { font-size: 16px !important; }
      input[type="text"], input[type="password"], input[type="number"], select {
        font-size: 16px !important;
      }
      button { min-height: 40px; }
      .pv-list { max-height: 300px !important; }
    }
  `;
  document.head.appendChild(mobileStyle);

  await import('../pages/options.js');
}

void bootOptions();
