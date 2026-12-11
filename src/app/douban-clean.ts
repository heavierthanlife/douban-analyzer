/**
 * 豆瓣网页版在独立 WebView App 里的净化与「紧凑单栏自适应」层。
 *
 * 原则：
 *  1. accounts.douban.com（登录/短信/滑块页）在 Mobile UA 下原生就是好用的竖屏页，
 *     绝不注入桌面自适应样式破坏它！
 *  2. www.douban.com 拿到完整服务端 HTML（有回帖/豆邮/设置），再用这套样式
 *     把桌面固定宽和左缩进彻底打平，同时干掉冗余网页顶栏，把屏幕还给内容。
 *  3. 用户随时可以从 App 顶栏按钮热切回「电脑原版」。
 */

const CLEAN_STYLE_ID = 'da-app-clean-style';
const RESPONSIVE_STYLE_ID = 'da-app-responsive-style';
const VIEWPORT_META_ID = 'da-app-viewport-meta';

function isAccountsLoginHost(loc: Location = window.location): boolean {
  return loc.hostname.toLowerCase() === 'accounts.douban.com';
}

/** 常驻净化：隐藏广告、下载客户端提示、无关的全局顶栏 */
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

/* 隐藏全站黑色顶栏（已有原生底栏管小组/私信/设置） */
#db-global-nav {
  display: none !important;
}

/* 给右下角 AI 浮动按钮留少量底边空间 */
body {
  padding-bottom: 68px !important;
}
`;

/** 紧凑单栏自适应样式：作用于 www.douban.com 桌面版页面 */
const RESPONSIVE_CSS = `
html, body {
  width: 100% !important;
  max-width: 100% !important;
  overflow-x: hidden !important;
  margin: 0 !important;
  padding: 0 0 68px 0 !important;
  background: #ffffff !important;
  -webkit-text-size-adjust: 100%;
}

/* 隐藏占 76px 高的网页大绿导航头（App 顶栏已有搜索与切换，底栏已有小组） */
#db-nav-group .nav-primary,
#db-nav-group .nav-logo,
#db-nav-group .nav-search {
  display: none !important;
}
#db-nav-group {
  margin-bottom: 4px !important;
  background: transparent !important;
  border-bottom: 1px solid #eef0f2 !important;
}
#db-nav-group .nav-secondary {
  padding: 4px 10px !important;
}
#db-nav-group .nav-items ul {
  display: flex !important;
  flex-wrap: wrap !important;
  gap: 6px 14px !important;
  margin: 0 !important;
  padding: 0 !important;
}
#db-nav-group .nav-items li {
  margin: 0 !important;
  font-size: 13px !important;
  line-height: 28px !important;
}

/* 所有固定 950px / 1040px / 675px 容器全部打平为紧凑全宽 */
#db-nav-group .nav-wrap,
#wrapper,
#content,
#footer,
.grid-16-8,
.grid-16-8 .article,
.grid-16-8 .aside,
.grid-12-12,
.main,
.extra,
.article,
.aside,
.topic-content,
.topic-doc,
.topic-richtext,
#comments,
.comment-item,
.reply-doc,
.group-cards,
.group-list,
.doumail-list,
.account-wrap,
.settings-wrap {
  width: 100% !important;
  min-width: 0 !important;
  max-width: 100% !important;
  float: none !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
  box-sizing: border-box !important;
}

#wrapper {
  padding: 6px 10px 12px !important;
}
#content {
  padding: 0 !important;
}
#content > h1 {
  font-size: 18px !important;
  line-height: 1.4 !important;
  margin: 4px 0 10px !important;
  padding: 0 !important;
  word-break: break-word !important;
}

/* ── 核心紧凑优化：消除主楼 & 回帖的左头像 60px 大缩进，让文字占满 100% 屏幕宽 ── */
.topic-content .user-face,
#comments .comment-item .user-face {
  float: none !important;
  width: auto !important;
  height: auto !important;
  margin: 0 8px 4px 0 !important;
  display: inline-block !important;
  vertical-align: middle !important;
}
.topic-content .user-face img,
#comments .comment-item .user-face img {
  width: 24px !important;
  height: 24px !important;
  border-radius: 50% !important;
  vertical-align: middle !important;
}

.topic-doc {
  margin: 0 !important;
  padding: 0 !important;
}
.topic-doc h3 {
  display: inline !important;
  background: transparent !important;
  padding: 0 !important;
  font-size: 13px !important;
  line-height: 1.4 !important;
  height: auto !important;
}
.topic-doc .topic-richtext {
  margin-top: 10px !important;
  font-size: 15px !important;
  line-height: 1.65 !important;
  color: #1f2328 !important;
  word-break: break-word !important;
  overflow-wrap: anywhere !important;
}

/* 主帖底部点赞 / 收藏 / 转发操作栏紧凑排列 */
.topic-opt,
.action-react,
.sns-bar {
  display: flex !important;
  flex-wrap: wrap !important;
  align-items: center !important;
  gap: 8px 12px !important;
  margin: 10px 0 !important;
  padding: 8px 0 !important;
}

/* ── 评论区：每层头像+昵称合成一行紧凑头，正文占满全宽 ── */
#comments {
  margin-top: 6px !important;
}
#comments .comment-item {
  display: block !important;
  padding: 10px 0 !important;
  border-bottom: 1px solid #eef0f2 !important;
}
#comments .comment-item .reply-doc {
  padding: 0 !important;
}
#comments .comment-item .bg-img-green {
  display: inline-block !important;
  background: transparent !important;
  padding: 0 !important;
  margin-bottom: 4px !important;
  vertical-align: middle !important;
}
#comments .comment-item .bg-img-green h4 {
  font-size: 13px !important;
  margin: 0 !important;
  display: inline !important;
}
#comments .reply-content {
  margin: 4px 0 6px !important;
  font-size: 14.5px !important;
  line-height: 1.6 !important;
  color: #1f2328 !important;
  word-break: break-word !important;
  overflow-wrap: anywhere !important;
}
#comments .reply-quote {
  margin: 4px 0 6px !important;
  padding: 6px 10px !important;
  font-size: 13px !important;
  background: #f6f8f6 !important;
  border-left: 3px solid #cfe0cf !important;
  border-radius: 4px !important;
}
#comments .operation_div {
  display: flex !important;
  flex-wrap: wrap !important;
  justify-content: flex-end !important;
  gap: 12px !important;
  font-size: 12.5px !important;
}

/* 图片 / 视频 / 代码 / 内联宽元素全部受屏宽约束，绝不横溢 */
#content img,
.topic-richtext img,
.reply-content img,
.topic-figure img,
pre,
code,
table {
  max-width: 100% !important;
  box-sizing: border-box !important;
}
#content img,
.topic-richtext img,
.reply-content img,
.topic-figure img {
  height: auto !important;
}
pre {
  white-space: pre-wrap !important;
  word-break: break-word !important;
}
[style*="width"] {
  max-width: 100% !important;
}

/* ── 小组帖子列表 (.olt)：紧凑双行卡片 ── */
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
  gap: 2px 10px !important;
  padding: 8px 2px !important;
  border-bottom: 1px solid #eef0f2 !important;
}
table.olt td {
  display: inline-block !important;
  width: auto !important;
  padding: 0 !important;
  border: none !important;
  font-size: 12px !important;
  color: #6b7770 !important;
}
table.olt td.title {
  display: block !important;
  width: 100% !important;
  flex: 0 0 100% !important;
  font-size: 14.5px !important;
  line-height: 1.45 !important;
  margin-bottom: 2px !important;
}
table.olt td.title a {
  color: #1f2328 !important;
  font-weight: 500 !important;
}

/* 我的小组网格 / 探索卡片：改两列或流式换行 */
.group-list ul,
.group-cards {
  display: grid !important;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)) !important;
  gap: 10px !important;
}
.group-list li,
.group-cards .group-card {
  width: auto !important;
  float: none !important;
  margin: 0 !important;
}

/* ── 小组信息头 & 侧边栏（保留加入/发新帖按钮，顺排到下方） ── */
.group-board,
#group-info {
  padding: 8px !important;
  margin-bottom: 8px !important;
}
.grid-16-8 .aside {
  margin-top: 14px !important;
  padding-top: 10px !important;
  border-top: 1px dashed #e2e6e2 !important;
}

/* ── 表单与按钮：防 iOS/Android 自动缩放 + 好点 ── */
textarea,
input[type="text"],
input[type="password"],
input[type="email"],
select {
  max-width: 100% !important;
  box-sizing: border-box !important;
  font-size: 15.5px !important;
}
textarea {
  width: 100% !important;
}
.comment-form .submit-btn,
input[type="submit"],
.bn-flat input,
.btn-submit {
  min-height: 36px !important;
  padding: 5px 14px !important;
  font-size: 14px !important;
}

/* ── 豆邮私信 & 豆瓣设置表格 ── */
.doumail-list li,
.doumail-bd,
table.doumail-list {
  width: 100% !important;
  display: block !important;
}
table.doumail-list tr {
  display: flex !important;
  flex-wrap: wrap !important;
  gap: 4px 10px !important;
  padding: 8px 2px !important;
  border-bottom: 1px solid #eef0f2 !important;
}
table.doumail-list td {
  width: auto !important;
  padding: 0 !important;
  border: none !important;
}

/* 豆瓣账号设置页面的两栏表格改上下堆叠 */
table.infobox,
.account-form table,
#content table {
  width: 100% !important;
}
#content form table tr {
  display: flex !important;
  flex-direction: column !important;
  padding: 6px 0 !important;
}
#content form table td,
#content form table th {
  width: 100% !important;
  text-align: left !important;
  padding: 2px 0 !important;
}

/* 翻页器换行且好点 */
.paginator {
  display: flex !important;
  flex-wrap: wrap !important;
  justify-content: center !important;
  gap: 5px !important;
  padding: 10px 0 !important;
}
.paginator a,
.paginator span.thispage {
  padding: 5px 9px !important;
  font-size: 13.5px !important;
}

/* App 模式下让 AI 悬浮按钮更紧凑，不挡下方最后一条回复 */
#douban-ai-analyzer-host {
  --da-btn-compact: 1;
}
`;

function injectCleanStyle(): void {
  if (document.getElementById(CLEAN_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = CLEAN_STYLE_ID;
  style.textContent = CLEAN_CSS;
  (document.head || document.documentElement).appendChild(style);
}

/** 开关手机单栏自适应排版（accounts 登录域永远保持官方移动版） */
export function setResponsiveMode(enabled: boolean): void {
  const existingMeta = document.getElementById(VIEWPORT_META_ID);
  const existingStyle = document.getElementById(RESPONSIVE_STYLE_ID);

  const shouldApply = enabled && !isAccountsLoginHost();
  if (shouldApply) {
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
  // 登录域保持原生移动端面貌，只拦截跳端不改其排版
  if (!isAccountsLoginHost()) {
    injectCleanStyle();
    hideAppBanners(document);
  }

  const bridge = (window as unknown as { __DA_ANDROID__?: { getResponsiveMode?: () => boolean } }).__DA_ANDROID__;
  const initialResponsive = bridge?.getResponsiveMode ? bridge.getResponsiveMode() : true;
  setResponsiveMode(initialResponsive);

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

  if (isAccountsLoginHost()) return;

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
