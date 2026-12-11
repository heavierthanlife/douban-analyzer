/**
 * 豆瓣网页版在独立 WebView App 里的净化与「手机单栏自适应」层。
 *
 * 背景：实测豆瓣触屏版（m.douban.com）和 Mobile UA 下：
 *  - 帖子里不吐回帖，只显示不可点击的“打开豆瓣 App 参与互动”
 *  - 私信（m.douban.com/doumail/）直接 404
 *  - 账号设置页只剩一行“用 App 打开看更多精彩内容”
 *
 * 所以 App 全程走 www.douban.com + 桌面 UA 拿到完整 HTML 和交互，
 * 再靠这里的自适应 CSS 把桌面 1040px 固定宽改成适合手机竖屏阅读的单栏排版。
 * 用户随时可以从顶栏一键热切回“电脑原版”缩放视图。
 */

const CLEAN_STYLE_ID = 'da-app-clean-style';
const RESPONSIVE_STYLE_ID = 'da-app-responsive-style';
const VIEWPORT_META_ID = 'da-app-viewport-meta';

/** 常驻净化：隐藏广告、下载客户端提示、无关的全球导航（保留账号区），不影响任何小组/私信/设置操作 */
const CLEAN_CSS = `
.top-nav-doubanapp,
.lnk-doubanapp,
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
[id^="dale_"],
.ad-banner,
.mobile-ad,
#footer .fleft,
#footer .fright a[href*="doubanapp"] {
  display: none !important;
}

/* 保留个人登录入口与私信提示，隐藏顶栏的“读书/电影/音乐/同城/豆品/FM”等无关入口 */
#db-global-nav .global-nav-items {
  display: none !important;
}

/* 给右下角悬浮 AI 按钮留出喘息空间 */
body {
  padding-bottom: 84px !important;
}
`;

/** 手机单栏自适应样式：作用于 www.douban.com 桌面版页面 */
const RESPONSIVE_CSS = `
html, body {
  max-width: 100% !important;
  overflow-x: hidden !important;
  -webkit-text-size-adjust: 100%;
}

/* 去掉桌面版写死的 1040px / 950px / 675px 宽度 */
#db-global-nav,
#db-nav-group,
#db-nav-group .nav-wrap,
#db-nav-group .nav-primary,
#wrapper,
#content,
#footer,
.grid-16-8,
.grid-16-8 .article,
.grid-16-8 .aside,
.grid-12-12,
.main,
.extra {
  width: 100% !important;
  min-width: 0 !important;
  max-width: 100% !important;
  float: none !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
  padding-left: 10px !important;
  padding-right: 10px !important;
  box-sizing: border-box !important;
}

#db-global-nav .bd,
#db-nav-group .nav-wrap {
  padding-left: 8px !important;
  padding-right: 8px !important;
}

#db-nav-group .nav-search {
  float: none !important;
  width: 100% !important;
  margin: 6px 0 !important;
  position: static !important;
}

#db-nav-group .nav-search .inp {
  width: calc(100% - 46px) !important;
  max-width: 100% !important;
}

#db-nav-group .nav-search input[type="text"],
#db-nav-group .nav-search input {
  width: 100% !important;
  font-size: 15px !important;
}

#db-nav-group .nav-items ul {
  display: flex !important;
  flex-wrap: wrap !important;
  gap: 8px 12px !important;
}

/* 主帖标题与正文 */
h1 {
  font-size: 20px !important;
  line-height: 1.45 !important;
  word-break: break-word !important;
}

.topic-doc,
.topic-content,
.topic-richtext {
  width: 100% !important;
  max-width: 100% !important;
  margin-left: 0 !important;
  padding-left: 0 !important;
  font-size: 15.5px !important;
  line-height: 1.7 !important;
  word-break: break-word !important;
  overflow-wrap: anywhere !important;
}

/* 图片与附件绝不撑出横向滚动条 */
#content img,
.topic-richtext img,
.reply-content img,
.topic-figure img {
  max-width: 100% !important;
  height: auto !important;
}

/* 评论区每层布局改成适合窄屏的流式排布 */
#comments {
  width: 100% !important;
}
#comments .comment-item {
  display: flex !important;
  gap: 10px !important;
  padding: 12px 0 !important;
  border-bottom: 1px solid #eef0f2 !important;
}
#comments .comment-item .user-face {
  float: none !important;
  flex: 0 0 36px !important;
  width: 36px !important;
  margin: 0 !important;
}
#comments .comment-item .user-face img {
  width: 36px !important;
  height: 36px !important;
  border-radius: 50% !important;
}
#comments .comment-item .reply-doc {
  float: none !important;
  flex: 1 1 auto !important;
  min-width: 0 !important;
  width: auto !important;
  margin: 0 !important;
}
#comments .reply-content {
  font-size: 15px !important;
  line-height: 1.65 !important;
  word-break: break-word !important;
  overflow-wrap: anywhere !important;
}
#comments .reply-quote {
  margin: 6px 0 !important;
  padding: 6px 10px !important;
  font-size: 13.5px !important;
}
#comments .operation_div,
.topic-opt,
.action-react {
  display: flex !important;
  flex-wrap: wrap !important;
  gap: 8px 14px !important;
  align-items: center !important;
}
#comments .operation_div a,
.topic-opt a,
.fav-add,
.like-btn {
  padding: 4px 6px !important;
  font-size: 13px !important;
}

/* 小组帖子列表表格 (.olt)：改成卡片式两行，不把标题挤成一列一个字 */
table.olt,
table.olt tbody {
  display: block !important;
  width: 100% !important;
}
table.olt tr.th {
  display: none !important;
}
table.olt tr {
  display: flex !important;
  flex-wrap: wrap !important;
  align-items: baseline !important;
  gap: 4px 10px !important;
  padding: 10px 4px !important;
  border-bottom: 1px solid #eceef0 !important;
}
table.olt td {
  display: inline-block !important;
  width: auto !important;
  padding: 0 !important;
  border: none !important;
  font-size: 12.5px !important;
  color: #666 !important;
}
table.olt td.title {
  display: block !important;
  width: 100% !important;
  flex: 0 0 100% !important;
  font-size: 15px !important;
  line-height: 1.5 !important;
  margin-bottom: 4px !important;
}
table.olt td.title a {
  color: #1f2328 !important;
  font-weight: 500 !important;
}

/* 评论框、发帖框、豆邮回复框与豆瓣设置表单 */
textarea,
input[type="text"],
input[type="password"],
input[type="email"],
select {
  max-width: 100% !important;
  box-sizing: border-box !important;
  font-size: 16px !important;
}
textarea {
  width: 100% !important;
}
.comment-form .submit-btn,
input[type="submit"],
.bn-flat input,
.btn-submit {
  min-height: 38px !important;
  padding: 6px 16px !important;
  font-size: 14px !important;
}

/* 小组侧边栏（含申请加入/发帖/组规）折到主内容下方，不隐藏 */
.grid-16-8 .aside {
  margin-top: 18px !important;
  padding-top: 12px !important;
  border-top: 1px dashed #e2e6e2 !important;
}

/* 私信列表 / 设置页表格 */
.doumail-list li,
.doumail-bd,
.account-form {
  width: 100% !important;
  max-width: 100% !important;
  box-sizing: border-box !important;
}

/* 翻页器允许换行并放大触控区 */
.paginator {
  display: flex !important;
  flex-wrap: wrap !important;
  justify-content: center !important;
  gap: 6px !important;
  padding: 12px 0 !important;
}
.paginator a,
.paginator span.thispage {
  padding: 6px 10px !important;
  font-size: 14px !important;
}
`;

function injectCleanStyle(): void {
  if (document.getElementById(CLEAN_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = CLEAN_STYLE_ID;
  style.textContent = CLEAN_CSS;
  (document.head || document.documentElement).appendChild(style);
}

/** 开关手机单栏自适应排版（支持顶栏按钮实时热切换，无需刷新） */
export function setResponsiveMode(enabled: boolean): void {
  const existingMeta = document.getElementById(VIEWPORT_META_ID);
  const existingStyle = document.getElementById(RESPONSIVE_STYLE_ID);

  if (enabled) {
    if (!existingMeta && document.head) {
      const meta = document.createElement('meta');
      meta.id = VIEWPORT_META_ID;
      meta.name = 'viewport';
      meta.content = 'width=device-width, initial-scale=1.0, maximum-scale=3.0, user-scalable=yes';
      document.head.appendChild(meta);
    }
    if (!existingStyle) {
      const style = document.createElement('style');
      style.id = RESPONSIVE_STYLE_ID;
      style.textContent = RESPONSIVE_CSS;
      (document.head || document.documentElement).appendChild(style);
    }
  } else {
    existingMeta?.remove();
    existingStyle?.remove();
  }
}

function hideAppBanners(root: ParentNode = document): void {
  const candidates = root.querySelectorAll<HTMLElement>(
    'a, button, div[class*="banner"], div[class*="download"], div[class*="open-app"]',
  );
  for (const el of candidates) {
    if (el.closest('#douban-ai-analyzer-host')) continue;
    const href = el.getAttribute('href') ?? '';
    if (/^douban:\/\//i.test(href) || /doubanapp|to_app|redirect_url=douban/i.test(href)) {
      if (el.tagName === 'A' || el.tagName === 'BUTTON' || (el.textContent?.trim().length ?? 0) < 40) {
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
  injectCleanStyle();
  hideAppBanners(document);

  const bridge = (window as unknown as { __DA_ANDROID__?: { getResponsiveMode?: () => boolean } }).__DA_ANDROID__;
  const initialResponsive = bridge?.getResponsiveMode ? bridge.getResponsiveMode() : true;
  setResponsiveMode(initialResponsive);

  // 暴露给原生 MainActivity 顶栏按钮调用，毫秒级热切换
  (window as unknown as { __daSetResponsive?: (on: boolean) => void }).__daSetResponsive = setResponsiveMode;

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

  const Observer = window.MutationObserver ?? (globalThis as { MutationObserver?: typeof MutationObserver }).MutationObserver;
  if (!Observer) return;
  let timer: number | null = null;
  const obs = new Observer(() => {
    if (!document.getElementById(CLEAN_STYLE_ID)) injectCleanStyle();
    if (timer !== null) return;
    timer = window.setTimeout(() => {
      timer = null;
      hideAppBanners(document);
    }, 250);
  });
  obs.observe(document.documentElement, { childList: true, subtree: true });
}
