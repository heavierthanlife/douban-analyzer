/**
 * 第三方链接的确认提示。
 *
 * 产品要求（用户明确）：
 *  - 点第三方链接**不在 App 内跳转、也不另开页面**；
 *  - 当前页弹一句「探测到第三方链接，打开吗？」；
 *  - 选「否」什么都不做；选「是」用**系统默认浏览器**打开，之后的事我们不管。
 *
 * 这个模块只做一件事：挂一个 `window.__daThirdPartyLink(url)`，
 * 宿主拦到非豆瓣链接就调它。文案/交互都在这里，方便测试，也跟准原生界面同风格。
 */

const PROMPT_ROLE = 'third-party-link';

/** 用系统默认浏览器打开（App 里有原生桥；没有桥就退回新标签页） */
export function openInDefaultBrowser(url: string): void {
  const bridge = (window as unknown as { __DA_ANDROID__?: { openExternal?: (u: string) => void } }).__DA_ANDROID__;
  if (bridge?.openExternal) {
    try {
      bridge.openExternal(url);
      return;
    } catch {
      /* 落到下面 */
    }
  }
  try {
    window.open(url, '_blank', 'noopener,noreferrer');
  } catch {
    /* ignore */
  }
}

function isDoubanHost(host: string): boolean {
  return (
    host === 'douban.com' ||
    host.endsWith('.douban.com') ||
    host === 'doubanio.com' ||
    host.endsWith('.doubanio.com')
  );
}

/**
 * 拆豆瓣自己的外链跳板：`/link2/?url=<编码地址>`。
 * 帖子正文里的站外链接大多被包成这样，点下去先到豆瓣中转页、再 302 出站 ——
 * 必须在点击时就认出来，否则页面已经跳走了。
 */
export function unwrapDoubanExternal(href: string): string | null {
  try {
    const u = new URL(href, typeof location !== 'undefined' ? location.href : 'https://www.douban.com/');
    if (!isDoubanHost(u.host.toLowerCase())) return null;
    const path = u.pathname.toLowerCase();
    const redirector =
      path.startsWith('/link2') || path.startsWith('/link/') || path.startsWith('/j/url') || path.startsWith('/redirect');
    if (!redirector) return null;
    const raw = u.searchParams.get('url') ?? u.searchParams.get('target') ?? u.searchParams.get('to');
    if (!raw) return null;
    let target = raw;
    try {
      target = decodeURIComponent(raw);
    } catch {
      /* 保持原样 */
    }
    target = target.trim();
    if (!/^https?:\/\//i.test(target)) return null;
    const inner = new URL(target);
    if (isDoubanHost(inner.host.toLowerCase())) return null;
    return target;
  } catch {
    return null;
  }
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

/** 展示确认提示；返回是否被用户确认 */
export function showThirdPartyPrompt(url: string): Promise<boolean> {
  document.querySelector<HTMLElement>(`[data-da="${PROMPT_ROLE}"]`)?.remove();

  return new Promise((resolve) => {
    const backdrop = document.createElement('div');
    backdrop.dataset['da'] = PROMPT_ROLE;
    backdrop.style.cssText =
      'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.42);display:flex;' +
      'align-items:center;justify-content:center;padding:20px;box-sizing:border-box;' +
      'font:14px/1.5 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif';
    backdrop.innerHTML = `
      <div role="dialog" aria-modal="true" style="
        width:100%;max-width:360px;background:#fff;color:#1f2328;border-radius:14px;
        box-shadow:0 16px 48px rgba(0,0,0,.32);padding:16px;box-sizing:border-box">
        <div style="font-weight:700;font-size:15px;margin-bottom:6px">探测到第三方链接</div>
        <div style="color:#6b7770;font-size:12.5px;word-break:break-all;margin-bottom:14px">${hostOf(url)}</div>
        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button data-act="cancel" style="
            flex:0 0 auto;padding:9px 16px;border-radius:9px;border:1px solid #e3e6ea;
            background:transparent;color:#6b7770;font:600 13px/1 system-ui,sans-serif">取消</button>
          <button data-act="open" style="
            flex:0 0 auto;padding:9px 16px;border-radius:9px;border:1px solid #00b51d;
            background:#00b51d;color:#fff;font:700 13px/1 system-ui,sans-serif">用浏览器打开</button>
        </div>
      </div>`;

    const dark = document.documentElement.classList.contains('da-app-dark');
    const card = backdrop.firstElementChild as HTMLElement | null;
    if (card && dark) {
      card.style.background = '#1b1f24';
      card.style.color = '#e6e8eb';
      const sub = card.children[1] as HTMLElement | undefined;
      if (sub) sub.style.color = '#9aa4af';
    }

    const finish = (ok: boolean): void => {
      backdrop.remove();
      document.removeEventListener('keydown', onKey, true);
      resolve(ok);
    };
    const onKey = (ev: Event): void => {
      const key = (ev as KeyboardEvent).key;
      if (key === 'Escape') {
        ev.stopPropagation();
        finish(false);
      }
    };

    backdrop.addEventListener('click', (ev) => {
      const target = ev.target as HTMLElement;
      if (target === backdrop) {
        finish(false);
        return;
      }
      const act = target.closest<HTMLElement>('[data-act]')?.dataset['act'];
      if (act === 'cancel') finish(false);
      else if (act === 'open') finish(true);
    });
    document.addEventListener('keydown', onKey, true);
    (document.body || document.documentElement).appendChild(backdrop);
  });
}

/**
 * 装上入口：宿主拦到第三方链接时调用 `window.__daThirdPartyLink(url)`。
 * 确认后直接用系统默认浏览器打开。
 */
export function installThirdPartyLinkPrompt(): void {
  const win = window as unknown as { __daThirdPartyLink?: (url: string) => void };
  if (win.__daThirdPartyLink) return;
  win.__daThirdPartyLink = (url: string) => {
    const target = (url ?? '').trim();
    if (!/^https?:\/\//i.test(target)) return;
    void showThirdPartyPrompt(target).then((ok) => {
      if (ok) openInDefaultBrowser(target);
    });
  };
}

/**
 * 拦截页面里的站外链接（桌面扩展用；App 内由原生层接管）。
 *
 * 捕获阶段拦下非豆瓣链接：不转页、不另开，先弹确认；
 * 确认后用新标签页打开，取消则完全无操作。
 */
export function installThirdPartyLinkInterceptor(): void {
  const win = window as unknown as { __daThirdPartyIntercepted?: boolean };
  if (win.__daThirdPartyIntercepted) return;
  win.__daThirdPartyIntercepted = true;

  document.addEventListener(
    'click',
    (ev) => {
      if (ev.defaultPrevented) return;
      const targetEl = ev.target as HTMLElement | null;
      if (!targetEl) return;
      if (targetEl.closest('#douban-ai-analyzer-host, #da-native-root, #da-quick-nav-host')) return;
      const link = targetEl.closest<HTMLAnchorElement>('a[href]');
      if (!link) return;
      const href = link.getAttribute('href') ?? '';
      if (!/^https?:\/\//i.test(href)) return;

      // 外链跳板优先：/link2/?url=… 的真实目标才是要问的那个地址
      const unwrapped = unwrapDoubanExternal(href);
      const target = unwrapped ?? href;
      if (!unwrapped) {
        try {
          if (isDoubanHost(new URL(href).host.toLowerCase())) return;
        } catch {
          return;
        }
      }
      ev.preventDefault();
      ev.stopPropagation();
      void showThirdPartyPrompt(target).then((ok) => {
        if (ok) openInDefaultBrowser(target);
      });
    },
    true,
  );
}
