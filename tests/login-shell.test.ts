import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  detectActiveLoginTab,
  extractQrImagePayload,
  isLoginShellUrl,
  mountLoginShell,
  switchDoubanLoginTab,
} from '../src/app/native-ui/login-shell.js';
import { installNativeViews } from '../src/app/native-ui/native-views.js';
import { installDoubanCleaner } from '../src/app/douban-clean.js';

function createDesktopLoginDom(opts?: {
  url?: string;
  withAccountBody?: boolean;
  qrImgSrc?: string;
  expiredQr?: boolean;
}): JSDOM {
  const url = opts?.url ?? 'https://accounts.douban.com/passport/login?redir=https%3A%2F%2Fwww.douban.com%2Fgroup%2F';
  const withBody = opts?.withAccountBody ?? true;
  const qrInner = opts?.expiredQr
    ? '<div class="account-qr-fail"><span>登录失败</span><a href="#" class="btn account-qr-refresh">点击刷新</a></div>'
    : opts?.qrImgSrc
      ? `<img src="${opts.qrImgSrc}" alt="QR Code" />`
      : '加载中...';

  const appHtml = withBody
    ? `
      <div class="login-wrap">
        <div class="login-left"></div>
        <div class="login-right">
          <div class="account-body login-start">
            <div class="account-body-tabs">
              <ul class="tab-start">
                <li class="account-tab-phone on">短信登录／注册</li>
                <li class="account-tab-account">密码登录</li>
              </ul>
              <ul class="tab-quick">
                <li class="account-tab-scan">二维码登录</li>
              </ul>
              <div class="account-tab-switch">
                <div class="account-tab-switch-icon">
                  <a class="quick icon-switch"></a>
                  <a class="start icon-switch"></a>
                </div>
              </div>
            </div>
            <div class="account-tabcon-start">
              <div class="account-form">
                <div class="account-form-3rd">第三方登录</div>
              </div>
            </div>
            <div class="account-tabcon-quick account-quick">
              <div class="account-qr-code">
                <div class="account-qr-scan">${qrInner}</div>
              </div>
            </div>
          </div>
        </div>
      </div>`
    : '';

  const dom = new JSDOM(
    `<!doctype html><html><head><title>登录豆瓣</title></head><body>
      <div id="account">
        <div id="db-nav-sns"></div>
        <div id="app">${appHtml}</div>
      </div>
      <div id="tcaptcha_transform_dy">滑块验证占位</div>
    </body></html>`,
    { url },
  );

  // 模拟豆瓣 React Tab 点击切换行为
  const bindDoubanTabHandlers = (root: Document) => {
    const body = root.querySelector('.account-body');
    if (!body) return;
    const phone = body.querySelector<HTMLElement>('.account-tab-phone');
    const account = body.querySelector<HTMLElement>('.account-tab-account');
    const quick = body.querySelector<HTMLElement>('a.quick.icon-switch');
    const start = body.querySelector<HTMLElement>('a.start.icon-switch');
    phone?.addEventListener('click', () => {
      body.classList.remove('login-quick');
      body.classList.add('login-start');
      phone.classList.add('on');
      account?.classList.remove('on');
    });
    account?.addEventListener('click', () => {
      body.classList.remove('login-quick');
      body.classList.add('login-start');
      account.classList.add('on');
      phone?.classList.remove('on');
    });
    quick?.addEventListener('click', () => {
      body.classList.remove('login-start');
      body.classList.add('login-quick');
    });
    start?.addEventListener('click', () => {
      body.classList.remove('login-quick');
      body.classList.add('login-start');
      phone?.classList.add('on');
      account?.classList.remove('on');
    });
  };
  bindDoubanTabHandlers(dom.window.document);

  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
  (globalThis as unknown as { HTMLElement: unknown }).HTMLElement = dom.window.HTMLElement;
  (globalThis as unknown as { CustomEvent: unknown }).CustomEvent = dom.window.CustomEvent;
  (globalThis as unknown as { MutationObserver: unknown }).MutationObserver = dom.window.MutationObserver;
  return dom;
}

describe('login-shell 豆瓣登录页准原生包裹层', () => {
  afterEach(() => {
    delete (globalThis as unknown as { chrome?: unknown }).chrome;
    vi.restoreAllMocks();
  });

  it('isLoginShellUrl 仅命中登录路径，绝不误伤设置页/注册页/找回密码页', () => {
    expect(isLoginShellUrl('https://accounts.douban.com/passport/login')).toBe(true);
    expect(isLoginShellUrl('https://accounts.douban.com/passport/login?source=group')).toBe(true);
    expect(isLoginShellUrl('https://accounts.douban.com/accounts/login')).toBe(true);

    expect(isLoginShellUrl('https://accounts.douban.com/passport/setting')).toBe(false);
    expect(isLoginShellUrl('https://accounts.douban.com/passport/register')).toBe(false);
    expect(isLoginShellUrl('https://accounts.douban.com/passport/get_password')).toBe(false);
    expect(isLoginShellUrl('https://www.douban.com/group/')).toBe(false);
    expect(isLoginShellUrl('not a url')).toBe(false);
  });

  it('挂壳不隐藏 body 兄弟节点（保护滑块验证），外挂在 #app 之外，并隐藏第三方登录', () => {
    const dom = createDesktopLoginDom();
    const doc = dom.window.document;

    const ctrl = installNativeViews();

    expect(doc.documentElement.classList.contains('da-login-skinned')).toBe(true);
    expect(doc.getElementById('da-login-viewport')?.getAttribute('name')).toBe('viewport');
    const styleText = doc.getElementById('da-login-skin-style')?.textContent ?? '';
    expect(styleText).toContain('.account-form-3rd');
    expect(styleText).toContain('display: none !important');
    // 绝不挂载隐藏原网页全局规则（否则腾讯滑块验证 #tcaptcha_transform_dy 会被藏掉）
    expect(doc.getElementById('da-native-hide-orig')).toBeNull();
    expect(doc.getElementById('da-native-root')).toBeNull();
    expect(doc.getElementById('tcaptcha_transform_dy')).toBeTruthy();

    // 顶栏与扫码助手卡片位于 #app 外部，不污染 React 子树
    const appEl = doc.getElementById('app')!;
    const chromeEl = doc.getElementById('da-login-chrome')!;
    const qrToolsEl = doc.getElementById('da-login-qr-tools')!;
    expect(appEl.contains(chromeEl)).toBe(false);
    expect(appEl.contains(qrToolsEl)).toBe(false);
    expect(chromeEl.nextElementSibling).toBe(appEl);
    expect(appEl.nextElementSibling).toBe(qrToolsEl);

    // 切回原网页（全局关闭）干净卸载
    ctrl.setEnabled(false);
    expect(doc.documentElement.classList.contains('da-login-skinned')).toBe(false);
    expect(doc.getElementById('da-login-chrome')).toBeNull();
    expect(doc.getElementById('da-login-qr-tools')).toBeNull();
    expect(doc.getElementById('da-login-skin-style')).toBeNull();
    expect(doc.getElementById('da-login-viewport')).toBeNull();

    // 重新打开准原生能正常恢复
    ctrl.setEnabled(true);
    expect(doc.documentElement.classList.contains('da-login-skinned')).toBe(true);
    expect(doc.getElementById('da-login-chrome')).toBeTruthy();
  });

  it('三段切换按钮精准驱动豆瓣桌面 SPA（短信验证码 / 账号密码 / 扫码登录）并联动扫码助手显隐', () => {
    const dom = createDesktopLoginDom({
      qrImgSrc: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    });
    const doc = dom.window.document;
    const handle = mountLoginShell(() => {});

    const phoneBtn = doc.querySelector<HTMLButtonElement>('[data-ltab="phone"]')!;
    const accountBtn = doc.querySelector<HTMLButtonElement>('[data-ltab="account"]')!;
    const qrBtn = doc.querySelector<HTMLButtonElement>('[data-ltab="qr"]')!;
    const qrTools = doc.getElementById('da-login-qr-tools')!;

    expect(detectActiveLoginTab(doc)).toBe('phone');
    expect(qrTools.hidden).toBe(true);

    // 切到账号密码
    accountBtn.click();
    expect(detectActiveLoginTab(doc)).toBe('account');
    expect(accountBtn.classList.contains('on')).toBe(true);
    expect(qrTools.hidden).toBe(true);

    // 切到扫码登录
    qrBtn.click();
    expect(detectActiveLoginTab(doc)).toBe('qr');
    expect(qrBtn.classList.contains('on')).toBe(true);
    expect(qrTools.hidden).toBe(false);

    // 从扫码登录直接切回密码登录（一步到位）
    accountBtn.click();
    expect(detectActiveLoginTab(doc)).toBe('account');
    expect(accountBtn.classList.contains('on')).toBe(true);
    expect(qrTools.hidden).toBe(true);

    // 再切回短信验证码
    phoneBtn.click();
    expect(detectActiveLoginTab(doc)).toBe('phone');
    expect(phoneBtn.classList.contains('on')).toBe(true);

    handle.destroy();
  });

  it('React 尚未挂载前点击 Tab 会暂存并在 .account-body 出现后自动切换', async () => {
    const dom = createDesktopLoginDom({ withAccountBody: false });
    const doc = dom.window.document;
    const handle = mountLoginShell(() => {});

    const loading = doc.querySelector<HTMLElement>('[data-role="loading"]')!;
    expect(loading.hidden).toBe(false);

    // React 还没渲染好就先点了「扫码登录」
    doc.querySelector<HTMLButtonElement>('[data-ltab="qr"]')!.click();
    expect(switchDoubanLoginTab('qr', doc)).toBe(false);

    // 模拟异步 React 挂载 .account-body
    let qrClicked = false;
    const app = doc.getElementById('app')!;
    app.innerHTML = `
      <div class="login-wrap"><div class="login-right">
        <div class="account-body login-start">
          <div class="account-body-tabs">
            <ul class="tab-start"><li class="account-tab-phone on"></li><li class="account-tab-account"></li></ul>
            <div class="account-tab-switch"><div class="account-tab-switch-icon"><a class="quick icon-switch"></a></div></div>
          </div>
        </div>
      </div></div>
    `;
    const body = app.querySelector('.account-body')!;
    app.querySelector('a.quick.icon-switch')!.addEventListener('click', () => {
      qrClicked = true;
      body.classList.remove('login-start');
      body.classList.add('login-quick');
    });

    await new Promise((r) => setTimeout(r, 80));
    expect(qrClicked).toBe(true);
    expect(loading.hidden).toBe(true);
    expect(doc.getElementById('da-login-qr-tools')!.hidden).toBe(false);
    handle.destroy();
  });

  it('扫码助手支持一键存相册（data URI 走 saveDownload，https URL 走 downloadImage）与刷新二维码', () => {
    const sampleB64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const dom = createDesktopLoginDom({ qrImgSrc: `data:image/png;base64,${sampleB64}` });
    const doc = dom.window.document;
    const saveDownload = vi.fn();
    const downloadImage = vi.fn();
    (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
      saveDownload,
      downloadImage,
    };

    const handle = mountLoginShell(() => {});
    doc.querySelector<HTMLButtonElement>('[data-ltab="qr"]')!.click();

    // 1. data:image/png;base64 存相册
    doc.querySelector<HTMLButtonElement>('[data-lqact="save"]')!.click();
    expect(saveDownload).toHaveBeenCalledTimes(1);
    expect(saveDownload.mock.calls[0]?.[1]).toBe('image/png');
    expect(saveDownload.mock.calls[0]?.[2]).toBe(sampleB64);

    // 2. https 远程二维码走原生 downloadImage
    const img = doc.querySelector<HTMLImageElement>('.account-qr-scan img')!;
    img.setAttribute('src', 'https://accounts.douban.com/j/qr/abc.png');
    expect(extractQrImagePayload(img)).toEqual({ kind: 'url', url: 'https://accounts.douban.com/j/qr/abc.png' });
    doc.querySelector<HTMLButtonElement>('[data-lqact="save"]')!.click();
    expect(downloadImage).toHaveBeenCalledTimes(1);
    expect(downloadImage.mock.calls[0]?.[1]).toBe('https://accounts.douban.com/j/qr/abc.png');

    // 3. 二维码尚未加载时不报错并提示用户
    img.remove();
    doc.querySelector<HTMLButtonElement>('[data-lqact="save"]')!.click();
    const status = doc.querySelector<HTMLElement>('[data-role="qr-status"]')!;
    expect(status.hidden).toBe(false);
    expect(status.textContent).toContain('还没加载完成');

    handle.destroy();
  });

  it('二维码过期时点击刷新优先触发豆瓣原生的 .account-qr-refresh', () => {
    const dom = createDesktopLoginDom({ expiredQr: true });
    const doc = dom.window.document;
    let refreshed = false;
    doc.querySelector('.account-qr-refresh')!.addEventListener('click', () => {
      refreshed = true;
    });

    const handle = mountLoginShell(() => {});
    doc.querySelector<HTMLButtonElement>('[data-ltab="qr"]')!.click();
    doc.querySelector<HTMLButtonElement>('[data-lqact="refresh"]')!.click();
    expect(refreshed).toBe(true);
    handle.destroy();
  });

  it('跨源同步共享主题并在点选主题后通知宿主同步原生壳配色', async () => {
    const dom = createDesktopLoginDom();
    const doc = dom.window.document;
    const setChromeTheme = vi.fn();
    const setDarkMode = vi.fn();
    (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
      setChromeTheme,
      setDarkMode,
    };
    const stored: Record<string, unknown> = { da_theme_v1: 'mint' };
    (globalThis as unknown as { chrome?: unknown }).chrome = {
      storage: {
        local: {
          get: vi.fn(async () => ({ ...stored })),
          set: vi.fn(async (items: Record<string, unknown>) => {
            Object.assign(stored, items);
          }),
        },
      },
    };

    const handle = mountLoginShell(() => {});
    await new Promise((r) => setTimeout(r, 10));
    expect(doc.documentElement.getAttribute('data-da-login-theme')).toBe('mint');

    // 点开主题栏并切换到「深蓝」
    doc.querySelector<HTMLButtonElement>('[data-lact="theme"]')!.click();
    doc.querySelector<HTMLButtonElement>('[data-ltheme="night"]')!.click();
    expect(doc.documentElement.getAttribute('data-da-login-theme')).toBe('night');
    expect(setChromeTheme).toHaveBeenCalledWith('night');
    expect(setDarkMode).toHaveBeenCalledWith(true);
    expect(stored['da_theme_v1']).toBe('night');

    // 点「原网页」按钮只回调本地关闭
    const onOrig = vi.fn();
    handle.destroy();
    const h2 = mountLoginShell(onOrig);
    doc.querySelector<HTMLButtonElement>('[data-lact="orig"]')!.click();
    expect(onOrig).toHaveBeenCalledTimes(1);
    h2.destroy();
  });

  it('深色主题下原网页净化器整页跳过登录页，不会给二维码白底写入内联深色样式', () => {
    const dom = createDesktopLoginDom({
      qrImgSrc: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    });
    const doc = dom.window.document;
    (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
      getNativeUiMode: () => true,
      getDarkMode: () => true,
      getResponsiveMode: () => true,
    };
    installNativeViews();
    installDoubanCleaner();

    expect(doc.documentElement.classList.contains('da-app-dark')).toBe(false);
    expect(doc.querySelector('[data-da-darkened]')).toBeNull();
    expect(doc.getElementById('da-app-clean-style')).toBeNull();
    expect(doc.getElementById('da-app-responsive-style')).toBeNull();

    // 登录页自己的暗色主题仍由 login-shell 负责
    expect(doc.documentElement.getAttribute('data-da-login-theme')).toBe('dark');
    expect(doc.getElementById('da-login-skin-style')).toBeTruthy();
  });

  it('Android 宿主与 reader 变体契约：登录页走桌面 UA、离开登录页立刻刷 Cookie、双版本共用', () => {
    const routerKt = readFileSync(
      resolve(process.cwd(), 'android/app/src/main/java/com/douban/aianalyzer/DoubanRouter.kt'),
      'utf8',
    );
    const mainKt = readFileSync(
      resolve(process.cwd(), 'android/app/src/main/java/com/douban/aianalyzer/MainActivity.kt'),
      'utf8',
    );
    const readerEntry = readFileSync(resolve(process.cwd(), 'src/app/client-reader.ts'), 'utf8');

    // DoubanRouter.needsMobileUa 不包含 /passport/login 与 /accounts/login
    const needsMobileBlock = routerKt.slice(routerKt.indexOf('fun needsMobileUa'));
    expect(needsMobileBlock).toContain('/passport/register');
    expect(needsMobileBlock).toContain('/passport/get_password');
    expect(needsMobileBlock).not.toContain('path.startsWith("/passport/login")');
    expect(needsMobileBlock).not.toContain('path.startsWith("/accounts/login")');

    // MainActivity desiredUaFor 使用 needsMobileUa，且离开登录页立刻 flush Cookie
    expect(mainKt).toContain('DoubanRouter.needsMobileUa(url)');
    expect(mainKt).toContain('wasLoginByLayer[layer] == true && !isLoginNow');
    expect(mainKt).toContain('CookieManager.getInstance().flush()');

    // reader 变体同样挂载 installNativeViews，自动获得登录页包裹美化
    expect(readerEntry).toContain('installNativeViews()');
  });
});
