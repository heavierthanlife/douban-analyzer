/**
 * 豆瓣网页版（特别是 m.douban.com 触屏版）在独立 WebView App 里的净化与增强层。
 *
 * 目标非常克制：
 *  - 干掉“打开豆瓣 App”引流横幅、下载弹窗、跳端 scheme
 *  - 不破坏任何小组发帖/回帖/点赞/收藏/豆邮/设置操作
 *  - 尽量把被触屏版故意折叠的长主楼或正文展开，方便直接阅读
 */

const CLEAN_STYLE_ID = 'da-app-clean-style';

const CLEAN_CSS = `
/* 隐藏各种引导下载官方 App 的横幅与悬浮条 */
.TalionNav-static .btn-download,
.TalionNav-static [href*="douban.com/to_app"],
.TalionNav-static [href*="itunes.apple.com"],
.download-app,
.open-in-app,
.open-app,
.app-banner,
.bottom-download,
.footer-app-banner,
.talion-download,
.promote-download,
.card-download,
[data-open-app],
a[href^="douban://"],
a[href*="douban.com/doubanapp"],
#dale_group_topic_bottom_super_banner,
#dale_group_home_top_right,
.ad-banner,
.mobile-ad {
  display: none !important;
}

/* 触屏版有时用遮罩截断主楼正文，逼人点“打开 App 阅读全文” */
.note-content.collapsed,
.topic-content.collapsed,
.rich-content.collapsed,
.article-content.collapsed {
  max-height: none !important;
  overflow: visible !important;
  -webkit-line-clamp: unset !important;
}

/* 给页面底部留一点喘息空间，避免右下角悬浮 AI 按钮刚好压住最后一条评论的点赞键 */
body {
  padding-bottom: 84px !important;
}
`;

function injectStyle(): void {
  if (document.getElementById(CLEAN_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = CLEAN_STYLE_ID;
  style.textContent = CLEAN_CSS;
  (document.head || document.documentElement).appendChild(style);
}

function hideAppBanners(root: ParentNode = document): void {
  const candidates = root.querySelectorAll<HTMLElement>(
    'a, button, div[class*="banner"], div[class*="download"], div[class*="open-app"]',
  );
  for (const el of candidates) {
    if (el.closest('#douban-ai-analyzer-host')) continue;
    const href = el.getAttribute('href') ?? '';
    if (/^douban:\/\//i.test(href) || /doubanapp|to_app|redirect_url=douban/i.test(href)) {
      // 只隐藏专门引流的按钮/横幅，避免误伤包裹大块内容的外层容器
      if (el.tagName === 'A' || el.tagName === 'BUTTON' || el.textContent!.trim().length < 40) {
        el.style.setProperty('display', 'none', 'important');
      }
      continue;
    }
    const text = (el.textContent ?? '').replace(/\s+/g, '');
    if (
      text.length > 0 &&
      text.length <= 24 &&
      /^(打开豆瓣App|App内打开|下载豆瓣|立即下载|App内查看全部.*)$/i.test(text)
    ) {
      el.style.setProperty('display', 'none', 'important');
    }
  }
}

export function installDoubanCleaner(): void {
  injectStyle();
  hideAppBanners(document);

  // 拦住页面里任何试图跳豆瓣官方 App 的点击
  document.addEventListener(
    'click',
    (ev) => {
      const target = ev.target as HTMLElement | null;
      if (!target || target.closest('#douban-ai-analyzer-host')) return;
      const link = target.closest<HTMLAnchorElement>('a[href]');
      if (!link) return;
      const href = link.getAttribute('href') ?? '';
      if (/^douban:\/\//i.test(href) || /\/doubanapp\/|\/to_app/i.test(href)) {
        ev.preventDefault();
        ev.stopPropagation();
      }
    },
    true,
  );

  // 触屏版动态渲染出“打开 App”遮罩时再清一次
  const Observer = window.MutationObserver ?? (globalThis as { MutationObserver?: typeof MutationObserver }).MutationObserver;
  if (!Observer) return;
  let timer: number | null = null;
  const obs = new Observer(() => {
    if (!document.getElementById(CLEAN_STYLE_ID)) injectStyle();
    if (timer !== null) return;
    timer = window.setTimeout(() => {
      timer = null;
      hideAppBanners(document);
    }, 250);
  });
  obs.observe(document.documentElement, { childList: true, subtree: true });
}
