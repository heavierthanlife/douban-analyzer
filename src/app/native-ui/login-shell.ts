/**
 * 豆瓣登录页（accounts.douban.com/passport/login）准原生包裹层。
 *
 * 设计原则：
 *  1. Android 宿主已把登录页切回 Desktop UA，豆瓣官方桌面 React SPA 天生同时提供
 *     「短信验证码 / 账号密码 / 二维码扫码」三种登录方式。
 *  2. 绝不隐藏 document.body 兄弟节点、绝不重写登录提交接口：
 *     腾讯滑块验证码（window.TencentCaptcha）、国际区号弹层（.ui-dialog-container）
 *     与异常设备二次校验全部 100% 走豆瓣官方原逻辑，避免滑块被遮或触发风控失败。
 *  3. 我们的顶部栏、三段切换栏与扫码助手全部挂在 React 根节点 #app 外部，不侵入 React 子树；
 *     同时支持全部 6 套主题、跨源读取共享主题、一键把带白边二维码存进系统相册给官方豆瓣 App 扫。
 */

import {
  THEMES,
  readSharedTheme,
  readTheme,
  themeById,
  themeIsDark,
  themeSurface,
  writeSharedTheme,
  writeTheme,
  type ThemeName,
} from './theme.js';

export type LoginTabMode = 'phone' | 'account' | 'qr';

export interface LoginShellHandle {
  setDark: (dark: boolean) => void;
  destroy: () => void;
}

const SKIN_CLASS = 'da-login-skinned';
const THEME_ATTR = 'data-da-login-theme';
const STYLE_ID = 'da-login-skin-style';
const VIEWPORT_ID = 'da-login-viewport';
const CHROME_ID = 'da-login-chrome';
const QR_TOOLS_ID = 'da-login-qr-tools';

/** 判断是否为需要包裹美化的豆瓣登录页（仅登录页，不含设置/注册/找回密码） */
export function isLoginShellUrl(url: string): boolean {
  try {
    const u = new URL(url, 'https://accounts.douban.com/');
    if (u.hostname.toLowerCase() !== 'accounts.douban.com') return false;
    const p = u.pathname.toLowerCase();
    return p.startsWith('/passport/login') || p.startsWith('/accounts/login');
  } catch {
    return false;
  }
}

/** 读取当前豆瓣 React 登录组件实际激活的 Tab */
export function detectActiveLoginTab(root: ParentNode = document): LoginTabMode {
  const body = root.querySelector('.account-body');
  if (!body) return 'phone';
  if (body.classList.contains('login-quick')) return 'qr';
  const accountTab = body.querySelector('.account-tab-account');
  if (accountTab?.classList.contains('on')) return 'account';
  return 'phone';
}

/** 驱动豆瓣官方桌面 React SPA 切换到对应登录方式 */
export function switchDoubanLoginTab(mode: LoginTabMode, root: ParentNode = document): boolean {
  const body = root.querySelector('.account-body');
  if (!body) return false;

  if (mode === 'qr') {
    if (body.classList.contains('login-quick')) return true;
    const btn = body.querySelector<HTMLElement>('a.quick.icon-switch, .account-tab-switch-icon .quick');
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  }

  if (mode === 'account') {
    const tab = body.querySelector<HTMLElement>('li.account-tab-account, .account-tab-account');
    if (tab) {
      tab.click();
      return true;
    }
    return false;
  }

  // mode === 'phone'
  const phoneTab = body.querySelector<HTMLElement>('li.account-tab-phone, .account-tab-phone');
  if (phoneTab) {
    phoneTab.click();
    return true;
  }
  const backStart = body.querySelector<HTMLElement>('a.start.icon-switch, .account-tab-switch-icon .start');
  if (backStart) {
    backStart.click();
    return true;
  }
  return false;
}

export type QrExportPayload =
  | { kind: 'base64'; base64: string; mime: string }
  | { kind: 'url'; url: string };

/**
 * 从二维码 <img> 提取可保存的数据：
 * 优先在离屏 canvas 上补 28px 纯白静区（避免深色背景或贴边导致豆瓣 App 扫不出来），
 * canvas 不可用或跨域污染时，回退解析 data:image/... 或返回原图 URL 走原生直连下载。
 */
export function extractQrImagePayload(img: HTMLImageElement | null): QrExportPayload | null {
  if (!img) return null;
  const src = (img.getAttribute('src') || img.src || '').trim();
  if (!src) return null;

  // 1. 尝试带白边静区重绘到离屏 Canvas（必须等图片真正加载完，否则会画出一张空白二维码）
  try {
    const doc = img.ownerDocument;
    const w = img.naturalWidth || img.width || 240;
    const h = img.naturalHeight || img.height || 240;
    if (doc && w > 0 && h > 0 && img.complete !== false && img.naturalWidth > 0) {
      const targetQr = Math.max(260, Math.min(480, Math.max(w, h)));
      const pad = 28;
      const canvas = doc.createElement('canvas');
      canvas.width = targetQr + pad * 2;
      canvas.height = targetQr + pad * 2;
      const ctx = canvas.getContext?.('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, pad, pad, targetQr, targetQr);
        const dataUrl = canvas.toDataURL('image/png');
        const m = dataUrl.match(/^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i);
        if (m?.[1] && m[2]) {
          return { kind: 'base64', mime: m[1], base64: m[2] };
        }
      }
    }
  } catch {
    // 跨域 canvas 或无 canvas 环境下走下方回退
  }

  // 2. data URI 直出
  const dataMatch = src.match(/^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i);
  if (dataMatch?.[1] && dataMatch[2]) {
    return { kind: 'base64', mime: dataMatch[1], base64: dataMatch[2] };
  }

  // 3. 远程 URL 交给原生 downloadImage 直存相册
  if (/^https?:\/\//i.test(src)) {
    return { kind: 'url', url: src };
  }

  return null;
}

const LOGIN_SHELL_CSS = `
html.${SKIN_CLASS} {
  --dl-bg: #f2f3f5;
  --dl-card: #ffffff;
  --dl-fg: #1f2328;
  --dl-muted: #6b7770;
  --dl-border: #e3e6ea;
  --dl-input-bg: #f6f7f9;
  --dl-btn-idle: #e5e8ec;
  --dl-accent: #00b51d;
  --dl-accent-fg: #008f17;
  --dl-accent-soft: rgba(0, 181, 29, 0.12);
  --dl-danger: #e5484d;
  background: var(--dl-bg) !important;
  color: var(--dl-fg) !important;
  min-height: 100%;
  -webkit-text-size-adjust: 100%;
}
html.${SKIN_CLASS}[${THEME_ATTR}="dark"] {
  --dl-bg: #101317;
  --dl-card: #1b1f24;
  --dl-fg: #e6e8eb;
  --dl-muted: #9aa4af;
  --dl-border: #2c3138;
  --dl-input-bg: #252a31;
  --dl-btn-idle: #2d333b;
  --dl-accent: #2ea043;
  --dl-accent-fg: #4ade80;
  --dl-accent-soft: rgba(74, 222, 128, 0.16);
  --dl-danger: #f87171;
}
html.${SKIN_CLASS}[${THEME_ATTR}="mint"] {
  --dl-bg: #eaf5ec;
  --dl-card: #ffffff;
  --dl-fg: #1c2b21;
  --dl-muted: #5f7266;
  --dl-border: #d6e8da;
  --dl-input-bg: #f3faf5;
  --dl-btn-idle: #ddece0;
  --dl-accent: #2e963d;
  --dl-accent-fg: #1f7a34;
  --dl-accent-soft: rgba(46, 150, 61, 0.13);
}
html.${SKIN_CLASS}[${THEME_ATTR}="sepia"] {
  --dl-bg: #f4ecdd;
  --dl-card: #fffcf4;
  --dl-fg: #3a3125;
  --dl-muted: #7c6f5c;
  --dl-border: #e2d5bf;
  --dl-input-bg: #f6efe1;
  --dl-btn-idle: #e9decb;
  --dl-accent: #2f7d43;
  --dl-accent-fg: #1f6b36;
  --dl-accent-soft: rgba(47, 125, 67, 0.13);
}
html.${SKIN_CLASS}[${THEME_ATTR}="ocean"] {
  --dl-bg: #e9f2f9;
  --dl-card: #ffffff;
  --dl-fg: #1a2a35;
  --dl-muted: #5c7284;
  --dl-border: #d3e2ee;
  --dl-input-bg: #f2f7fb;
  --dl-btn-idle: #dce8f2;
  --dl-accent: #1f7bb0;
  --dl-accent-fg: #166189;
  --dl-accent-soft: rgba(31, 123, 176, 0.13);
}
html.${SKIN_CLASS}[${THEME_ATTR}="night"] {
  --dl-bg: #0f1724;
  --dl-card: #182231;
  --dl-fg: #e4ebf5;
  --dl-muted: #93a5bb;
  --dl-border: #29374a;
  --dl-input-bg: #202d40;
  --dl-btn-idle: #26354a;
  --dl-accent: #2f80c8;
  --dl-accent-fg: #7cc0f5;
  --dl-accent-soft: rgba(90, 169, 230, 0.18);
  --dl-danger: #f87171;
}

html.${SKIN_CLASS} body {
  background: var(--dl-bg) !important;
  color: var(--dl-fg) !important;
  font-family: system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif !important;
  margin: 0 !important;
  padding: 0 0 36px !important;
  min-height: 100vh !important;
  overflow-x: hidden !important;
  box-sizing: border-box !important;
}

/* 隐藏桌面版顶栏、左侧 App 推广图、第三方登录（按要求暂不做） */
html.${SKIN_CLASS} #db-nav-sns,
html.${SKIN_CLASS} .login-left,
html.${SKIN_CLASS} .account-form-3rd,
html.${SKIN_CLASS} .account-qr-link {
  display: none !important;
}

/* 原生顶栏 + 三段切换壳（位于 React #app 外部） */
#${CHROME_ID} {
  max-width: 440px;
  margin: 0 auto;
  padding: 12px 14px 10px;
  box-sizing: border-box;
  font-family: system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
  color: var(--dl-fg);
}
#${CHROME_ID} .dl-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}
#${CHROME_ID} .dl-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
#${CHROME_ID} .dl-logo {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--dl-accent);
  color: #ffffff;
  font-size: 15px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
#${CHROME_ID} .dl-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--dl-fg);
  line-height: 1.2;
}
#${CHROME_ID} .dl-head-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
#${CHROME_ID} .dl-pill {
  appearance: none;
  border: 1px solid var(--dl-border);
  background: var(--dl-card);
  color: var(--dl-fg);
  border-radius: 999px;
  padding: 5px 10px;
  font-size: 12.5px;
  line-height: 1.2;
  cursor: pointer;
}
#${CHROME_ID} .dl-theme-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
  padding: 10px;
  border-radius: 12px;
  background: var(--dl-card);
  border: 1px solid var(--dl-border);
}
#${CHROME_ID} .dl-theme-bar[hidden] {
  display: none !important;
}
#${CHROME_ID} .dl-theme-opt {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid var(--dl-border);
  background: transparent;
  color: var(--dl-fg);
  font-size: 12.5px;
  cursor: pointer;
}
#${CHROME_ID} .dl-theme-opt.on {
  border-color: var(--dl-accent);
  background: var(--dl-accent-soft);
  color: var(--dl-accent-fg);
  font-weight: 600;
}
#${CHROME_ID} .dl-swatch {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  border: 1px solid rgba(128, 128, 128, 0.35);
  flex-shrink: 0;
}
#${CHROME_ID} .dl-seg {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  padding: 4px;
  border-radius: 14px;
  background: var(--dl-card);
  border: 1px solid var(--dl-border);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}
#${CHROME_ID} .dl-seg-btn {
  appearance: none;
  border: none;
  border-radius: 10px;
  padding: 9px 6px;
  font-size: 14px;
  font-weight: 500;
  color: var(--dl-muted);
  background: transparent;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}
#${CHROME_ID} .dl-seg-btn.on {
  background: var(--dl-accent-soft);
  color: var(--dl-accent-fg);
  font-weight: 700;
}
#${CHROME_ID} .dl-loading {
  margin-top: 12px;
  padding: 28px 16px;
  text-align: center;
  border-radius: 16px;
  background: var(--dl-card);
  border: 1px solid var(--dl-border);
  color: var(--dl-muted);
  font-size: 14px;
}
#${CHROME_ID} .dl-loading[hidden] {
  display: none !important;
}

/* 重排豆瓣桌面登录容器为移动端卡片 */
html.${SKIN_CLASS} #account {
  width: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
}
html.${SKIN_CLASS} .login-wrap {
  width: 100% !important;
  max-width: 440px !important;
  margin: 0 auto !important;
  padding: 0 14px !important;
  box-sizing: border-box !important;
}
html.${SKIN_CLASS} .login-right {
  display: block !important;
  position: static !important;
  left: auto !important;
  margin: 0 !important;
  width: 100% !important;
  background: var(--dl-card) !important;
  border: 1px solid var(--dl-border) !important;
  border-radius: 16px !important;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05) !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
}
html.${SKIN_CLASS} .account-body {
  width: 100% !important;
  max-width: none !important;
  min-height: 0 !important;
  background: transparent !important;
  color: var(--dl-fg) !important;
  padding: 18px 18px 20px !important;
  box-sizing: border-box !important;
  overflow: visible !important;
}

/* 保留原版 tab DOM 供程序点击，但视觉隐藏改由上方三段切换接管 */
html.${SKIN_CLASS} .account-body-tabs {
  position: absolute !important;
  width: 1px !important;
  height: 1px !important;
  overflow: hidden !important;
  opacity: 0 !important;
  pointer-events: none !important;
  margin: 0 !important;
  padding: 0 !important;
}

/* 表单字段与输入框 */
html.${SKIN_CLASS} .account-form {
  width: 100% !important;
  position: relative !important;
}
html.${SKIN_CLASS} .account-form-tips {
  color: var(--dl-muted) !important;
  font-size: 12.5px !important;
  line-height: 1.5 !important;
  margin: 0 0 14px !important;
}
html.${SKIN_CLASS} .account-form-tips a,
html.${SKIN_CLASS} .account-form-ft a,
html.${SKIN_CLASS} .account-form-link a {
  color: var(--dl-accent-fg) !important;
  text-decoration: none !important;
}
html.${SKIN_CLASS} .account-form-error {
  position: static !important;
  margin: 0 0 10px !important;
  font-size: 13px !important;
  line-height: 1.45 !important;
}
html.${SKIN_CLASS} .account-form-error .fatal-msg {
  color: var(--dl-danger) !important;
}
html.${SKIN_CLASS} .account-form-error .info-msg {
  color: var(--dl-accent-fg) !important;
}
html.${SKIN_CLASS} .account-form-raw,
html.${SKIN_CLASS} .account-form-field {
  width: 100% !important;
  margin: 0 0 12px !important;
  position: relative !important;
  box-sizing: border-box !important;
}
html.${SKIN_CLASS} .account-form-raw .account-form-field {
  margin-bottom: 0 !important;
}
html.${SKIN_CLASS} .account-form-input,
html.${SKIN_CLASS} .global-phone-input-phone {
  display: block !important;
  width: 100% !important;
  height: 46px !important;
  line-height: 22px !important;
  font-size: 16px !important;
  color: var(--dl-fg) !important;
  background: var(--dl-input-bg) !important;
  border: 1px solid var(--dl-border) !important;
  border-radius: 12px !important;
  padding: 11px 14px !important;
  box-sizing: border-box !important;
  margin: 0 !important;
  outline: none !important;
}
html.${SKIN_CLASS} .account-form-input:focus,
html.${SKIN_CLASS} .global-phone-input-phone:focus {
  border-color: var(--dl-accent) !important;
}
html.${SKIN_CLASS} .account-form-input::placeholder,
html.${SKIN_CLASS} .global-phone-input-phone::placeholder {
  color: var(--dl-muted) !important;
  opacity: 0.78 !important;
}

/* 国际区号 + 手机号输入框 */
html.${SKIN_CLASS} .global-phone-input-input {
  border: none !important;
  background: transparent !important;
  position: relative !important;
  width: 100% !important;
}
html.${SKIN_CLASS} .global-phone-input-phone {
  padding-left: 72px !important;
  padding-right: 38px !important;
}
html.${SKIN_CLASS} .global-phone-input-area {
  position: absolute !important;
  left: 12px !important;
  top: 0 !important;
  bottom: 0 !important;
  line-height: 46px !important;
  font-size: 15px !important;
  font-weight: 600 !important;
  color: var(--dl-fg) !important;
  padding-right: 12px !important;
  background-image: none !important;
  z-index: 3 !important;
}
html.${SKIN_CLASS} .global-phone-input-area:after {
  top: 12px !important;
  height: 22px !important;
  border-right: 1px solid var(--dl-border) !important;
}

/* 验证码行 */
html.${SKIN_CLASS} .account-form-codes {
  line-height: normal !important;
  color: var(--dl-fg) !important;
}
html.${SKIN_CLASS} .account-form-codes .account-form-input {
  padding-right: 120px !important;
}
html.${SKIN_CLASS} .account-form-codes .account-form-field-code {
  position: absolute !important;
  right: 4px !important;
  top: 0 !important;
  height: 46px !important;
  line-height: 46px !important;
  padding: 0 10px !important;
}
html.${SKIN_CLASS} .account-form-codes .account-form-field-code a {
  color: var(--dl-accent-fg) !important;
  font-size: 14px !important;
  font-weight: 600 !important;
  text-decoration: none !important;
}
html.${SKIN_CLASS} .account-form-codes .account-form-field-code em {
  color: var(--dl-muted) !important;
  font-size: 13px !important;
}

/* 密码行（眼睛图标 + 找回密码） */
html.${SKIN_CLASS} .account-form-field-password .account-form-input {
  padding-right: 98px !important;
}
html.${SKIN_CLASS} .account-form-field a.fwd-link {
  position: absolute !important;
  right: 10px !important;
  top: 0 !important;
  line-height: 46px !important;
  font-size: 13px !important;
  color: var(--dl-muted) !important;
  text-decoration: none !important;
  padding: 0 4px !important;
}
html.${SKIN_CLASS} .account-form-field .icon.clear-input,
html.${SKIN_CLASS} .account-form-field .icon.openpwd {
  top: 50% !important;
  transform: translateY(-50%) !important;
}

/* 登录主按钮 */
html.${SKIN_CLASS} .account-form-field-submit {
  width: 100% !important;
  margin: 0 !important;
  padding: 6px 0 0 !important;
}
html.${SKIN_CLASS} .account-form-field-submit .btn {
  display: block !important;
  width: 100% !important;
  height: 46px !important;
  line-height: 46px !important;
  border-radius: 12px !important;
  font-size: 16px !important;
  font-weight: 600 !important;
  text-align: center !important;
  text-decoration: none !important;
  background: var(--dl-btn-idle) !important;
  color: var(--dl-muted) !important;
  border: none !important;
  box-sizing: border-box !important;
}
html.${SKIN_CLASS} .account-form-field-submit .btn.btn-active {
  background: var(--dl-accent) !important;
  color: #ffffff !important;
}

/* 表单底部链接（收不到验证码 / 海外手机登录 / 账号密码登录） */
html.${SKIN_CLASS} .account-form-ft {
  margin-top: 12px !important;
}
html.${SKIN_CLASS} .account-form-ft p {
  margin: 0 !important;
  text-align: right !important;
  font-size: 13px !important;
}

/* 二维码登录区域：永远保留纯白二维码静区，深色主题也不影响扫码识别 */
html.${SKIN_CLASS} .account-qr-code {
  margin-top: 4px !important;
  text-align: center !important;
}
html.${SKIN_CLASS} .account-qr-scan {
  width: 204px !important;
  height: 204px !important;
  margin: 8px auto 14px !important;
  padding: 14px !important;
  border-radius: 14px !important;
  background: #ffffff !important;
  border: 1px solid rgba(0, 0, 0, 0.08) !important;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08) !important;
  box-sizing: border-box !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  color: #555555 !important;
  font-size: 14px !important;
}
html.${SKIN_CLASS} .account-qr-scan img {
  display: block !important;
  width: 100% !important;
  height: 100% !important;
  object-fit: contain !important;
}
html.${SKIN_CLASS} .account-qr-fail {
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 10px !important;
  color: #333333 !important;
}
html.${SKIN_CLASS} .account-qr-fail .account-qr-refresh {
  display: inline-block !important;
  padding: 6px 14px !important;
  border-radius: 999px !important;
  background: var(--dl-accent) !important;
  color: #ffffff !important;
  font-size: 13px !important;
  text-decoration: none !important;
}
html.${SKIN_CLASS} .account-qr-text {
  color: var(--dl-muted) !important;
  font-size: 13px !important;
  line-height: 1.55 !important;
  margin: 0 !important;
}
html.${SKIN_CLASS} .account-qr-text a {
  color: var(--dl-accent-fg) !important;
  text-decoration: none !important;
}
html.${SKIN_CLASS} .account-qr-success {
  padding: 18px 8px !important;
  text-align: center !important;
  color: var(--dl-fg) !important;
}
html.${SKIN_CLASS} .account-qr-success-hd {
  font-size: 18px !important;
  font-weight: 700 !important;
  color: var(--dl-accent-fg) !important;
  margin-bottom: 8px !important;
}
html.${SKIN_CLASS} .account-qr-success-bd-text {
  font-size: 14px !important;
  color: var(--dl-muted) !important;
  margin-bottom: 12px !important;
}
html.${SKIN_CLASS} .account-qr-success-bd-link a {
  color: var(--dl-accent-fg) !important;
  font-size: 13.5px !important;
  text-decoration: none !important;
}

/* 国际区号选择弹窗适配移动端与六套主题 */
html.${SKIN_CLASS} .ui-dialog-container {
  max-width: 92vw !important;
  box-sizing: border-box !important;
}
html.${SKIN_CLASS} .ui-dialog-panel {
  background: var(--dl-card) !important;
  color: var(--dl-fg) !important;
  border-radius: 14px !important;
  border: 1px solid var(--dl-border) !important;
  max-width: 92vw !important;
}
html.${SKIN_CLASS} .ui-dialog-panel-title {
  color: var(--dl-fg) !important;
  border-bottom-color: var(--dl-border) !important;
}
html.${SKIN_CLASS} .global-phone-input-country-item {
  color: var(--dl-fg) !important;
  border-bottom-color: var(--dl-border) !important;
}
html.${SKIN_CLASS} .global-phone-input-country-item.selected {
  color: var(--dl-accent-fg) !important;
}

/* 扫码登录专属助手卡片（位于 React #app 外部） */
#${QR_TOOLS_ID} {
  max-width: 440px;
  margin: 12px auto 0;
  padding: 0 14px;
  box-sizing: border-box;
  font-family: system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
}
#${QR_TOOLS_ID}[hidden] {
  display: none !important;
}
#${QR_TOOLS_ID} .dl-qr-card {
  background: var(--dl-card);
  border: 1px solid var(--dl-border);
  border-radius: 16px;
  padding: 14px 16px;
  color: var(--dl-fg);
}
#${QR_TOOLS_ID} .dl-qr-actions {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}
#${QR_TOOLS_ID} .dl-qr-btn {
  appearance: none;
  flex: 1;
  height: 42px;
  border-radius: 11px;
  border: 1px solid var(--dl-border);
  background: var(--dl-input-bg);
  color: var(--dl-fg);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
#${QR_TOOLS_ID} .dl-qr-btn.primary {
  flex: 1.6;
  border-color: transparent;
  background: var(--dl-accent);
  color: #ffffff;
}
#${QR_TOOLS_ID} .dl-qr-status {
  margin: 0 0 10px;
  font-size: 12.5px;
  color: var(--dl-accent-fg);
  line-height: 1.45;
}
#${QR_TOOLS_ID} .dl-qr-status[hidden] {
  display: none !important;
}
#${QR_TOOLS_ID} .dl-qr-steps {
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--dl-muted);
}
#${QR_TOOLS_ID} .dl-qr-steps li + li {
  margin-top: 3px;
}
`;

interface LoginAndroidBridge {
  getDarkMode?: () => boolean;
  setDarkMode?: (dark: boolean) => void;
  setChromeTheme?: (theme: string) => void;
  saveDownload?: (filename: string, mime: string, base64Data: string) => void;
  downloadImage?: (reqId: string, url: string) => void;
}

function getBridge(): LoginAndroidBridge | undefined {
  return (window as unknown as { __DA_ANDROID__?: LoginAndroidBridge }).__DA_ANDROID__;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function mountLoginShell(onShowOriginal: () => void): LoginShellHandle {
  const doc = document;
  const html = doc.documentElement;
  let destroyed = false;
  let pendingTab: LoginTabMode | null = null;
  let refreshTimer: number | null = null;

  // 1. 补移动端 viewport（桌面登录页原 HTML 无 viewport meta）
  const existingViewport = doc.querySelector('meta[name="viewport"]');
  let injectedViewport: HTMLMetaElement | null = null;
  if (!existingViewport) {
    injectedViewport = doc.createElement('meta');
    injectedViewport.id = VIEWPORT_ID;
    injectedViewport.name = 'viewport';
    injectedViewport.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
    (doc.head || html).appendChild(injectedViewport);
  }

  // 2. 注入样式表并打开皮肤开关
  let styleEl = doc.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = doc.createElement('style');
    styleEl.id = STYLE_ID;
    styleEl.textContent = LOGIN_SHELL_CSS;
    (doc.head || html).appendChild(styleEl);
  }
  html.classList.add(SKIN_CLASS);

  // 3. 挂载位于 React #app 外部的顶栏 + 三段切换壳
  doc.getElementById(CHROME_ID)?.remove();
  const chromeEl = doc.createElement('div');
  chromeEl.id = CHROME_ID;
  chromeEl.innerHTML = `
    <div class="dl-head">
      <div class="dl-brand">
        <span class="dl-logo">豆</span>
        <span class="dl-title">登录豆瓣</span>
      </div>
      <div class="dl-head-actions">
        <button type="button" class="dl-pill" data-lact="theme">🎨 明亮</button>
        <button type="button" class="dl-pill" data-lact="orig">原网页</button>
      </div>
    </div>
    <div class="dl-theme-bar" data-role="theme-bar" hidden>
      ${THEMES.map(
        (t) =>
          `<button type="button" class="dl-theme-opt" data-ltheme="${t.id}"><span class="dl-swatch" style="background:${t.swatch}"></span>${escapeHtml(
            t.label,
          )}</button>`,
      ).join('')}
    </div>
    <div class="dl-seg" role="tablist" aria-label="登录方式">
      <button type="button" class="dl-seg-btn on" role="tab" data-ltab="phone">短信验证码</button>
      <button type="button" class="dl-seg-btn" role="tab" data-ltab="account">账号密码</button>
      <button type="button" class="dl-seg-btn" role="tab" data-ltab="qr">扫码登录</button>
    </div>
    <div class="dl-loading" data-role="loading">正在载入豆瓣登录组件…</div>
  `;

  // 4. 挂载位于 React #app 外部的扫码助手卡片（仅扫码 Tab 露出）
  doc.getElementById(QR_TOOLS_ID)?.remove();
  const qrToolsEl = doc.createElement('div');
  qrToolsEl.id = QR_TOOLS_ID;
  qrToolsEl.hidden = true;
  qrToolsEl.innerHTML = `
    <div class="dl-qr-card">
      <div class="dl-qr-actions">
        <button type="button" class="dl-qr-btn primary" data-lqact="save">💾 保存二维码到相册</button>
        <button type="button" class="dl-qr-btn" data-lqact="refresh">↻ 刷新</button>
      </div>
      <p class="dl-qr-status" data-role="qr-status" hidden></p>
      <ul class="dl-qr-steps">
        <li>① 点上方「保存二维码到相册」（或直接截屏）</li>
        <li>② 打开官方豆瓣 App → 扫一扫 → 选相册里的二维码</li>
        <li>③ 在官方 App 点「确认登录」，切回本 App 即自动跳转</li>
      </ul>
    </div>
  `;

  const appRoot = doc.getElementById('app');
  if (appRoot?.parentNode) {
    appRoot.parentNode.insertBefore(chromeEl, appRoot);
    appRoot.parentNode.insertBefore(qrToolsEl, appRoot.nextSibling);
  } else {
    doc.body.prepend(chromeEl);
    doc.body.appendChild(qrToolsEl);
  }

  // 5. 主题应用与跨源共享同步
  let currentTheme: ThemeName = (() => {
    const local = readTheme();
    if (local !== 'light') return local;
    const hasLocal = (() => {
      try {
        return Boolean(window.localStorage?.getItem('da_theme_v1'));
      } catch {
        return false;
      }
    })();
    if (!hasLocal && getBridge()?.getDarkMode?.()) return 'dark';
    return local;
  })();

  const applyTheme = (theme: ThemeName, persist = false): void => {
    if (destroyed) return;
    currentTheme = theme;
    const def = themeById(theme);
    html.setAttribute(THEME_ATTR, theme);
    html.style.colorScheme = def.isDark ? 'dark' : 'light';
    html.style.backgroundColor = themeSurface(theme);
    const themeBtn = chromeEl.querySelector<HTMLButtonElement>('[data-lact="theme"]');
    if (themeBtn) themeBtn.textContent = `🎨 ${def.label}`;
    for (const opt of Array.from(chromeEl.querySelectorAll<HTMLButtonElement>('[data-ltheme]'))) {
      opt.classList.toggle('on', opt.dataset['ltheme'] === theme);
    }
    if (persist) {
      writeTheme(theme);
      void writeSharedTheme(theme);
      const bridge = getBridge();
      bridge?.setChromeTheme?.(theme);
      bridge?.setDarkMode?.(themeIsDark(theme));
    }
  };

  applyTheme(currentTheme, false);
  // accounts.douban.com 与 www.douban.com 不同源，必须读共享存储同步主站已选的主题
  void readSharedTheme().then((shared) => {
    if (!destroyed && shared && shared !== currentTheme) {
      applyTheme(shared, false);
      writeTheme(shared);
    }
  });

  // 6. 与豆瓣 React SPA 状态同步
  const setQrStatus = (msg: string): void => {
    const el = qrToolsEl.querySelector<HTMLElement>('[data-role="qr-status"]');
    if (!el) return;
    el.textContent = msg;
    el.hidden = !msg;
  };

  const syncFromDoubanDom = (): void => {
    if (destroyed) return;
    const hasAccountBody = Boolean(doc.querySelector('.account-body'));
    const loadingEl = chromeEl.querySelector<HTMLElement>('[data-role="loading"]');
    if (loadingEl) loadingEl.hidden = hasAccountBody;

    if (hasAccountBody && pendingTab) {
      const target = pendingTab;
      pendingTab = null;
      switchDoubanLoginTab(target, doc);
    }

    const active: LoginTabMode = hasAccountBody ? detectActiveLoginTab(doc) : pendingTab ?? 'phone';
    for (const btn of Array.from(chromeEl.querySelectorAll<HTMLButtonElement>('[data-ltab]'))) {
      const on = btn.dataset['ltab'] === active;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    }
    qrToolsEl.hidden = !hasAccountBody || active !== 'qr';
    if (active !== 'qr') setQrStatus('');
  };

  const saveQrCodeToGallery = (): void => {
    const img = doc.querySelector<HTMLImageElement>('.account-qr-scan img');
    const payload = extractQrImagePayload(img);
    if (!payload) {
      setQrStatus('二维码还没加载完成，请稍等片刻或点击「刷新」重试');
      return;
    }

    const filename = `douban-login-qr-${Date.now()}.png`;
    const bridge = getBridge();

    if (payload.kind === 'base64') {
      if (typeof bridge?.saveDownload === 'function') {
        bridge.saveDownload(filename, payload.mime, payload.base64);
        setQrStatus('已保存到相册（Pictures/DoubanAI），现在去官方豆瓣 App 扫一扫选相册即可');
        return;
      }
      // 浏览器兜底下载
      try {
        const a = doc.createElement('a');
        a.href = `data:${payload.mime};base64,${payload.base64}`;
        a.download = filename;
        a.click();
        setQrStatus('已触发二维码图片下载');
      } catch {
        setQrStatus('当前环境不支持直接保存，请直接截屏给官方豆瓣 App 扫码');
      }
      return;
    }

    // payload.kind === 'url'
    if (typeof bridge?.downloadImage === 'function') {
      const reqId = `qr_${Date.now()}`;
      bridge.downloadImage(reqId, payload.url);
      setQrStatus('正在保存到相册，保存后去官方豆瓣 App 扫一扫选相册即可');
      return;
    }
    setQrStatus('当前环境无法自动存图，请直接截屏给官方豆瓣 App 扫码');
  };

  const refreshQrCode = (): void => {
    const expiredRefresh = doc.querySelector<HTMLElement>('.account-qr-refresh');
    if (expiredRefresh) {
      expiredRefresh.click();
      setQrStatus('正在重新获取二维码…');
      return;
    }
    // 未过期但用户手动点刷新：切回普通态再切回扫码态触发重新生码
    const backStart = doc.querySelector<HTMLElement>('a.start.icon-switch, .account-tab-switch-icon .start');
    if (backStart) {
      backStart.click();
      if (refreshTimer !== null) window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        refreshTimer = null;
        if (destroyed) return;
        switchDoubanLoginTab('qr', doc);
        syncFromDoubanDom();
        // 切回扫码态后再提示，避免被中间的 Tab 状态同步立刻清空
        setQrStatus('正在刷新二维码…');
      }, 60);
    }
  };

  // 7. 绑定交互事件
  chromeEl.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement | null;
    if (!target) return;

    const actBtn = target.closest<HTMLElement>('[data-lact]');
    if (actBtn) {
      const act = actBtn.dataset['lact'];
      if (act === 'theme') {
        const bar = chromeEl.querySelector<HTMLElement>('[data-role="theme-bar"]');
        if (bar) bar.hidden = !bar.hidden;
      } else if (act === 'orig') {
        onShowOriginal();
      }
      return;
    }

    const themeOpt = target.closest<HTMLElement>('[data-ltheme]');
    if (themeOpt) {
      const next = themeOpt.dataset['ltheme'] as ThemeName;
      applyTheme(next, true);
      const bar = chromeEl.querySelector<HTMLElement>('[data-role="theme-bar"]');
      if (bar) bar.hidden = true;
      return;
    }

    const tabBtn = target.closest<HTMLElement>('[data-ltab]');
    if (tabBtn) {
      const mode = tabBtn.dataset['ltab'] as LoginTabMode;
      if (switchDoubanLoginTab(mode, doc)) {
        pendingTab = null;
      } else {
        pendingTab = mode;
      }
      syncFromDoubanDom();
    }
  });

  qrToolsEl.addEventListener('click', (ev) => {
    const btn = (ev.target as HTMLElement | null)?.closest<HTMLElement>('[data-lqact]');
    if (!btn) return;
    if (btn.dataset['lqact'] === 'save') {
      saveQrCodeToGallery();
    } else if (btn.dataset['lqact'] === 'refresh') {
      refreshQrCode();
    }
  });

  // 8. 监听 React 异步挂载与 Tab 切换（只在 #app 内观察；rAF 合流避免输入时每个 class 变更都同步扫 DOM）
  const Observer =
    window.MutationObserver ?? (globalThis as { MutationObserver?: typeof MutationObserver }).MutationObserver;
  let observer: MutationObserver | null = null;
  let syncQueued = false;
  const scheduleSync = (): void => {
    if (destroyed || syncQueued) return;
    syncQueued = true;
    const raf =
      window.requestAnimationFrame ??
      ((cb: FrameRequestCallback) => window.setTimeout(() => cb(Date.now()), 16));
    raf(() => {
      syncQueued = false;
      syncFromDoubanDom();
    });
  };
  if (Observer) {
    observer = new Observer(() => {
      scheduleSync();
    });
    const observeTarget = appRoot ?? doc.body;
    observer.observe(observeTarget, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    });
  }

  syncFromDoubanDom();

  return {
    setDark: (dark: boolean) => {
      if (themeIsDark(currentTheme) === dark) return;
      applyTheme(dark ? 'dark' : 'light', false);
    },
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      if (refreshTimer !== null) {
        window.clearTimeout(refreshTimer);
        refreshTimer = null;
      }
      observer?.disconnect();
      observer = null;
      html.classList.remove(SKIN_CLASS);
      html.removeAttribute(THEME_ATTR);
      html.style.removeProperty('background-color');
      html.style.removeProperty('color-scheme');
      doc.getElementById(STYLE_ID)?.remove();
      if (injectedViewport) doc.getElementById(VIEWPORT_ID)?.remove();
      doc.getElementById(CHROME_ID)?.remove();
      doc.getElementById(QR_TOOLS_ID)?.remove();
    },
  };
}
