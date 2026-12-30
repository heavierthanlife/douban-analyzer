/**
 * 豆瓣网页版在独立 WebView App 里的净化与「紧凑单栏自适应」层。
 *
 * 原则：
 *  1. 只有 accounts.douban.com 下的登录/注册/找回密码页保持官方移动版；
 *     accounts.douban.com/passport/setting（豆瓣设置页）继续走桌面后端 + 本层自适应排版。
 *  2. 藏掉冗余侧边栏（帖子输入回复框下面直接干净结束）、豆瓣自带重合“回顶部”、
 *     占屏幕的小组简介长文默认折成一行。
 *  3. 小组内“加入/申请加入”按钮先保住放到顶部显眼位置，再藏掉侧边栏。
 *  4. 挂载错开的右侧浮控条（⬆️回顶 / 📄触屏选页 / ⬇️到底）。
 */

import { mountQuickNav } from './quick-nav.js';

const CLEAN_STYLE_ID = 'da-app-clean-style';
const RESPONSIVE_STYLE_ID = 'da-app-responsive-style';
const ACCOUNT_STYLE_ID = 'da-app-account-style';
const VIEWPORT_META_ID = 'da-app-viewport-meta';

export function isDoubanLoginPage(loc: Pick<Location, 'hostname' | 'pathname'> = window.location): boolean {
  if (loc.hostname.toLowerCase() !== 'accounts.douban.com') return false;
  const path = loc.pathname.toLowerCase();
  return (
    path.startsWith('/passport/login') ||
    path.startsWith('/accounts/login') ||
    path.startsWith('/passport/register') ||
    path.startsWith('/accounts/register') ||
    path.startsWith('/passport/get_password')
  );
}

export function isDoubanAccountSettingPage(loc: Pick<Location, 'hostname' | 'pathname'> = window.location): boolean {
  return (
    (loc.hostname.toLowerCase() === 'accounts.douban.com' && !isDoubanLoginPage(loc)) ||
    /^\/(?:accounts|settings)(?:\/|$)/i.test(loc.pathname)
  );
}

/** 常驻净化：隐藏广告、下载提示、重合的官方回顶部按钮、无关全站顶栏和底部页脚 */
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
#back-to-top,
.back-to-top,
#gotop,
.gotop,
.return-top,
a[href="#top"],
#footer {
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

/** 紧凑单栏自适应样式：作用于 www.douban.com 与 accounts.douban.com/passport/setting */
const RESPONSIVE_CSS = `
:root {
  --da-c-bg: #f2f3f5;
  --da-c-card: #ffffff;
  --da-c-fg: #1f2328;
  --da-c-muted: #6b7770;
  --da-c-border: #e3e6ea;
  --da-c-accent: #008f17;
  --da-c-soft: rgba(0, 181, 29, 0.1);
}
html.da-app-dark {
  --da-c-bg: #101317;
  --da-c-card: #1b1f24;
  --da-c-fg: #e6e8eb;
  --da-c-muted: #9aa4af;
  --da-c-border: #2c3138;
  --da-c-accent: #4ade80;
  --da-c-soft: rgba(74, 222, 128, 0.14);
}
html, body {
  width: 100% !important;
  max-width: 100% !important;
  /* 只写 clip，别写 hidden：横向裁剪一旦用 hidden，body 会变成滚动容器，
     position:sticky 的工具栏就再也不会常驻（「顶栏跟着滚走」的根因） */
  overflow-x: clip !important;
  margin: 0 !important;
  padding: 0 0 68px 0 !important;
  background: var(--da-c-bg) !important;
  color: var(--da-c-fg) !important;
  font-family: system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif !important;
  -webkit-text-size-adjust: 100%;
}
html.da-app-dark a { color: var(--da-c-accent) !important; }
/* ───────────────── 暗色：把原网页（私信 / 豆瓣设置 / 任何非准原生页）真正压暗 ─────────────────
   以前的暗色只改了 CSS 变量，豆瓣自己写死的 #333 文字、白底卡片完全不认，于是字全融进背景。
   这一层直接对着元素开火，并且用 :where(...) 兜底把正文文字统一提亮。 */
html.da-app-dark {
  color-scheme: dark;
}
html.da-app-dark,
html.da-app-dark body {
  background: #101317 !important;
  color: #e6e8eb !important;
}
html.da-app-dark #wrapper,
html.da-app-dark #content,
html.da-app-dark #app,
html.da-app-dark #root,
html.da-app-dark .article,
html.da-app-dark .grid-16-8,
html.da-app-dark .main,
html.da-app-dark .extra,
html.da-app-dark .aside,
html.da-app-dark table,
html.da-app-dark tbody,
html.da-app-dark tr,
html.da-app-dark td,
html.da-app-dark th,
html.da-app-dark ul,
html.da-app-dark ol,
html.da-app-dark li,
html.da-app-dark dl,
html.da-app-dark dt,
html.da-app-dark dd,
html.da-app-dark form,
html.da-app-dark fieldset,
html.da-app-dark section,
html.da-app-dark article,
html.da-app-dark header,
html.da-app-dark footer,
html.da-app-dark div:not([class*="banner"]) {
  background-color: transparent;
  border-color: #2c3138;
}
/* 卡片 / 列表项 / 弹窗底 */
html.da-app-dark .comment-item,
html.da-app-dark .doumail-list li,
html.da-app-dark .doumail-item,
html.da-app-dark .mail-item,
html.da-app-dark .list-item,
html.da-app-dark .item,
html.da-app-dark .card,
html.da-app-dark .panel,
html.da-app-dark .box,
html.da-app-dark .block,
html.da-app-dark [class*="card"],
html.da-app-dark [class*="Card"],
html.da-app-dark [class*="item"],
html.da-app-dark [class*="Item"] {
  background-color: #1b1f24 !important;
  border-color: #2c3138 !important;
  color: #e6e8eb !important;
}
/* 正文文字兜底：除了链接和按钮内部，一律亮色，绝不再融进背景 */
html.da-app-dark :where(#wrapper, #content, #app, #root)
  :where(p, span, div, li, td, th, dd, dt, h1, h2, h3, h4, h5, h6, strong, em, b, i, small, label, time, pre, code, figcaption)
  :not(a *):not(button *):not(.da-badge):not(.da-chip) {
  color: #e6e8eb !important;
}
html.da-app-dark .doumail-list a,
html.da-app-dark #content a,
html.da-app-dark #app a {
  color: #4ade80 !important;
}
/* 输入框 / 下拉 / 文本域：私信正文、豆瓣设置的填空栏都在这一条里 */
html.da-app-dark input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]),
html.da-app-dark textarea,
html.da-app-dark select {
  background-color: #22262b !important;
  color: #e6e8eb !important;
  border: 1px solid #3a4048 !important;
  border-radius: 8px !important;
}
html.da-app-dark input::placeholder,
html.da-app-dark textarea::placeholder {
  color: #8b95a1 !important;
}
html.da-app-dark input[type="submit"],
html.da-app-dark input[type="button"],
html.da-app-dark button {
  background-color: #262b31 !important;
  color: #e6e8eb !important;
  border: 1px solid #3a4048 !important;
}
html.da-app-dark hr,
html.da-app-dark .line,
html.da-app-dark .sep {
  border-color: #2c3138 !important;
  background-color: #2c3138 !important;
}
html.da-app-dark img {
  background-color: transparent;
}
html.da-app-dark blockquote,
html.da-app-dark .quote {
  background-color: #23272d !important;
  color: #cfd6de !important;
  border-left-color: #3a4048 !important;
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

/* 隐藏输入回复框下方的原页面侧边栏和推荐区（加入按钮已提前搬到主栏） */
.grid-16-8 .aside,
#content .aside,
.topic-hot,
.rec-topics,
.related-topics {
  display: none !important;
}

/* 所有固定 950px / 1040px / 675px 容器全部打平为紧凑全宽 */
#db-nav-group .nav-wrap,
#wrapper,
#content,
.grid-16-8,
.grid-16-8 .article,
.grid-12-12,
.main,
.extra,
.article,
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
  padding: 6px 8px 12px !important;
}
#content {
  padding: 0 !important;
}
#content > h1 {
  font-size: 16.5px !important;
  line-height: 1.35 !important;
  margin: 2px 0 8px !important;
  padding: 0 2px !important;
  color: var(--da-c-fg) !important;
  word-break: break-word !important;
}

/* 被搬过来的“加入/申请加入”与小组简介折叠小条 */
.da-group-actions-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 4px 0 8px;
}
.da-group-actions-bar a,
.da-group-actions-bar button {
  display: inline-flex;
  align-items: center;
  padding: 5px 12px;
  border-radius: 16px;
  font-size: 13px;
  background: #eaf6ec;
  color: #008f17 !important;
  border: 1px solid rgba(0, 181, 29, 0.35);
  text-decoration: none !important;
  font-weight: 600;
}
.da-intro-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  margin: 4px 0 6px;
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px dashed #dce3dc;
  background: #f8faf8;
  color: #5b665e;
  font-size: 12.5px;
  cursor: pointer;
  text-align: left;
}
.da-intro-collapsed {
  display: none !important;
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

/* ── 评论区：头像+昵称合成一行紧凑头，正文占满全宽 ── */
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

/* 我的小组网格 / 探索卡片 */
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

/* 表单与按钮 */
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

/* 豆邮私信 & 豆瓣设置页：按小组微卡片标准统一紧凑排版（#f2f3f5 灰底 + 8px 圆角白卡） */
#db-nav-sns .nav-primary,
#db-nav-sns .nav-search,
#db-nav-sns .nav-logo {
  display: none !important;
}
#db-nav-sns,
#db-nav-sns .nav-secondary {
  background: var(--da-c-card) !important;
  border-bottom: 1px solid var(--da-c-border) !important;
  padding: 6px 8px !important;
  margin-bottom: 6px !important;
}
#db-nav-sns .nav-items ul,
.tabs,
.nav-tabs {
  display: flex !important;
  flex-wrap: nowrap !important;
  overflow-x: auto !important;
  gap: 6px !important;
  margin: 0 0 8px !important;
  padding: 0 !important;
  list-style: none !important;
  scrollbar-width: none;
}
.tabs li,
.nav-tabs li,
#db-nav-sns .nav-items li {
  flex: 0 0 auto !important;
  margin: 0 !important;
}
.tabs a,
.nav-tabs a,
#db-nav-sns .nav-items a {
  display: inline-flex !important;
  align-items: center !important;
  padding: 4px 11px !important;
  border-radius: 14px !important;
  border: 1px solid var(--da-c-border) !important;
  background: var(--da-c-card) !important;
  color: var(--da-c-fg) !important;
  font-size: 12.5px !important;
  line-height: 1.3 !important;
  text-decoration: none !important;
}
.tabs li.on a,
.nav-tabs li.active a {
  background: var(--da-c-soft) !important;
  border-color: var(--da-c-accent) !important;
  color: var(--da-c-accent) !important;
  font-weight: 600 !important;
}

.doumail-list,
table.doumail-list,
table.doumail-list tbody {
  width: 100% !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 5px !important;
}
.doumail-list li,
table.doumail-list tr,
.doumail-bd .item,
.doumail-item {
  width: 100% !important;
  box-sizing: border-box !important;
  display: flex !important;
  flex-wrap: wrap !important;
  align-items: flex-start !important;
  gap: 4px 8px !important;
  padding: 9px 10px !important;
  margin: 0 !important;
  background: var(--da-c-card) !important;
  color: var(--da-c-fg) !important;
  border: 1px solid var(--da-c-border) !important;
  border-radius: 8px !important;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03) !important;
}
table.doumail-list td,
.doumail-list li .content {
  width: auto !important;
  min-width: 0 !important;
  padding: 0 !important;
  border: none !important;
  font-size: 13.5px !important;
  line-height: 1.45 !important;
}
table.doumail-list td.title,
.doumail-list li .title,
.doumail-list li .content {
  flex: 1 1 200px !important;
}
.doumail-list .sender,
.doumail-list .time,
.doumail-bd .date {
  font-size: 11.5px !important;
  color: var(--da-c-muted) !important;
}

.doumail-bd,
.account-wrap,
.settings-wrap,
.passport-setting,
.account-form,
#content .infobox,
.subjectwrap,
.note-container,
.status-item,
.people-profile,
.link2-wrap {
  background: transparent !important;
  border: none !important;
  padding: 0 !important;
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  box-sizing: border-box !important;
}
/* 豆瓣平台内的其它页面（书影音条目/日记/广播/用户主页/link2外链提示）按微卡片统一收口 */
.subjectwrap,
.note-container .note,
.status-item,
.mod,
#content .infobox {
  background: var(--da-c-card) !important;
  border: 1px solid var(--da-c-border) !important;
  border-radius: 10px !important;
  padding: 10px 12px !important;
  margin-bottom: 8px !important;
}
#mainpic {
  float: none !important;
  margin: 0 0 8px 0 !important;
  text-align: center !important;
}
#info {
  max-width: 100% !important;
  font-size: 13px !important;
  line-height: 1.55 !important;
}
table.infobox,
.account-form table,
#content table {
  width: 100% !important;
  border-collapse: separate !important;
  border-spacing: 0 6px !important;
}
#content form table tr,
table.infobox tr,
.passport-setting .item,
.setting-item {
  display: flex !important;
  flex-direction: column !important;
  gap: 4px !important;
  padding: 9px 11px !important;
  margin-bottom: 6px !important;
  background: var(--da-c-card) !important;
  color: var(--da-c-fg) !important;
  border: 1px solid var(--da-c-border) !important;
  border-radius: 8px !important;
  box-sizing: border-box !important;
}
#content form table td,
#content form table th {
  width: 100% !important;
  text-align: left !important;
  padding: 0 !important;
  border: none !important;
  font-size: 13.5px !important;
  line-height: 1.45 !important;
  color: var(--da-c-fg) !important;
}
#content form table th,
.account-form .label {
  font-size: 12px !important;
  color: var(--da-c-muted) !important;
  font-weight: 600 !important;
}
#content input[type="text"],
#content input[type="password"],
#content input[type="email"],
#content textarea,
#content select {
  background: var(--da-c-bg) !important;
  color: var(--da-c-fg) !important;
  border: 1px solid var(--da-c-border) !important;
  border-radius: 8px !important;
  padding: 7px 10px !important;
}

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
`;

function injectCleanStyle(): void {
  if (document.getElementById(CLEAN_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = CLEAN_STYLE_ID;
  style.textContent = CLEAN_CSS;
  (document.head || document.documentElement).appendChild(style);
}

/**
 * 小组主页简化：
 *  1. 把藏在 .aside 里的“申请加入 / 加入小组 / 退出小组”按钮搬到主栏显眼位置，免得藏掉 .aside 后没法入组
 *  2. 把占半屏的“小组简介”正文折成一行可点开的小灰条（既省空间，答题入组时又能点开看暗号）
 */
export function simplifyGroupChrome(doc: Document = document): void {
  if (!/douban\.com\/group\/[^/]+\/?(?:discussion)?(?:$|\?)/i.test(window.location.href)) return;
  if (/\/group\/(?:topic|search|mine|explore)/i.test(window.location.pathname)) return;

  const article = doc.querySelector<HTMLElement>('.grid-16-8 .article, #content');
  if (!article) return;

  // 1. 提取入组操作按钮（如果主栏上方还没有）
  if (!doc.querySelector('.da-group-actions-bar')) {
    const aside = doc.querySelector('.grid-16-8 .aside');
    const joinBtns = aside
      ? Array.from(
          aside.querySelectorAll<HTMLElement>(
            'a[href*="/join"], a[href*="/quit"], .bn-join, .lnk-join, .group-join a',
          ),
        )
      : [];
    if (joinBtns.length > 0) {
      const bar = doc.createElement('div');
      bar.className = 'da-group-actions-bar';
      for (const orig of joinBtns) {
        const clone = orig.cloneNode(true) as HTMLElement;
        bar.appendChild(clone);
      }
      const h1 = article.querySelector('h1');
      if (h1?.parentElement) {
        h1.insertAdjacentElement('afterend', bar);
      } else {
        article.prepend(bar);
      }
    }
  }

  // 2. 折叠占空间的小组简介 (.group-board)
  const board = doc.querySelector<HTMLElement>('.group-board');
  if (board && !board.dataset['daCollapsed']) {
    board.dataset['daCollapsed'] = '1';
    board.classList.add('da-intro-collapsed');
    const toggle = doc.createElement('button');
    toggle.type = 'button';
    toggle.className = 'da-intro-toggle';
    toggle.textContent = '▶ 小组简介 / 组规（已收起，点击查看）';
    toggle.addEventListener('click', () => {
      const hidden = board.classList.toggle('da-intro-collapsed');
      toggle.textContent = hidden
        ? '▶ 小组简介 / 组规（已收起，点击查看）'
        : '▼ 收起小组简介';
    });
    board.parentElement?.insertBefore(toggle, board);
  }
}

/** 专门针对 accounts.douban.com/passport/setting React SPA 的强制单栏与微卡片样式（置于末尾以压过 SPA 后插样式） */
const ACCOUNT_SETTING_CSS = `
html, body, #app, #root, main, section, header,
[class*="wrap"], [class*="Wrap"], [class*="container"], [class*="Container"],
[class*="layout"], [class*="Layout"], [class*="content"], [class*="Content"],
[class*="main"], [class*="Main"], [class*="body"], [class*="Body"] {
  max-width: 100% !important;
  min-width: 0 !important;
  box-sizing: border-box !important;
}
body {
  background: var(--da-c-bg) !important;
  color: var(--da-c-fg) !important;
  padding: 6px 8px 64px !important;
  margin: 0 !important;
}
[class*="header"], [class*="Header"], [class*="footer"], [class*="Footer"],
[class*="banner"], [class*="Banner"], .nav-logo {
  display: none !important;
}
[class*="layout"], [class*="Layout"], [class*="container"], [class*="Container"] {
  width: 100% !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 8px !important;
  padding: 0 !important;
  margin: 0 !important;
}
aside, [class*="aside"], [class*="Aside"], [class*="sidebar"], [class*="Sidebar"], [class*="menu"], [class*="Menu"] {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  position: static !important;
  display: flex !important;
  flex-direction: row !important;
  flex-wrap: nowrap !important;
  overflow-x: auto !important;
  gap: 6px !important;
  padding: 4px 2px !important;
  background: transparent !important;
  border: none !important;
}
aside a, aside li, [class*="sidebar"] a, [class*="sidebar"] li, [class*="menu"] a, [class*="menu"] li {
  flex: 0 0 auto !important;
  white-space: nowrap !important;
  padding: 5px 12px !important;
  border-radius: 14px !important;
  border: 1px solid var(--da-c-border) !important;
  background: var(--da-c-card) !important;
  color: var(--da-c-fg) !important;
  font-size: 12.5px !important;
  text-decoration: none !important;
  margin: 0 !important;
  list-style: none !important;
}
[class*="card"], [class*="Card"], [class*="section"], [class*="Section"],
[class*="item"], [class*="Item"], [class*="row"], [class*="Row"], form {
  max-width: 100% !important;
  min-width: 0 !important;
  box-sizing: border-box !important;
}
[class*="item"], [class*="Item"], [class*="panel"], [class*="Panel"], [class*="block"], [class*="Block"] {
  background: var(--da-c-card) !important;
  color: var(--da-c-fg) !important;
  border: 1px solid var(--da-c-border) !important;
  border-radius: 8px !important;
  padding: 9px 11px !important;
  margin-bottom: 6px !important;
}
button, input, select, textarea {
  max-width: 100% !important;
  box-sizing: border-box !important;
  font-size: 14px !important;
}
`;

/**
 * 暗色兜底：CSS 只能覆盖猜得到的类名，豆瓣的私信/设置页是各时期不同的结构与内联样式。
 * 这里按计算样式兜一遍 —— 亮背景压暗、深文字提亮、浅边框压暗。
 *
 * 只对「非准原生」页面生效（准原生界面自带完整暗色），并且每个元素只处理一次，
 * 不会在滚动或输入时反复算样式。
 */
const DARKENED_ATTR = 'data-da-darkened';

function parseColor(css: string): [number, number, number, number] | null {
  const m = /rgba?\(([^)]+)\)/.exec(css);
  if (!m) return null;
  const raw = m[1];
  if (!raw) return null;
  const parts = raw
    .split(/[,\s/]+/)
    .map((v) => Number.parseFloat(v))
    .filter((v) => Number.isFinite(v));
  const r = parts[0];
  const g = parts[1];
  const b = parts[2];
  if (r === undefined || g === undefined || b === undefined) return null;
  return [r, g, b, parts[3] ?? 1];
}

function relLuminance(r: number, g: number, b: number): number {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export function darkenOriginalPage(): void {
  const dark = document.documentElement.classList.contains('da-app-dark');
  if (!dark) return;
  // 准原生界面整页接管时，原页面是隐藏的，没必要再算一遍样式
  if (document.getElementById('da-native-root')) return;
  const scope = document.querySelector('#wrapper, #content, #app, #root') ?? document.body;
  if (!scope) return;
  const nodes: HTMLElement[] = [];
  for (const el of Array.from(scope.querySelectorAll<HTMLElement>('*'))) {
    if (nodes.length >= 1200) break;
    if (el.hasAttribute(DARKENED_ATTR)) continue;
    if (el.closest('#douban-ai-analyzer-host, #da-quick-nav-host, #da-native-root')) continue;
    const tag = el.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IMG' || tag === 'SVG' || tag === 'VIDEO' || tag === 'IFRAME') continue;
    nodes.push(el);
  }
  for (const el of nodes) {
    el.setAttribute(DARKENED_ATTR, '1');
    const cs = window.getComputedStyle(el);
    const bg = parseColor(cs.backgroundColor);
    if (bg && bg[3] > 0.35 && relLuminance(bg[0], bg[1], bg[2]) > 0.72) {
      el.style.setProperty('background-color', '#1b1f24', 'important');
    }
    const fg = parseColor(cs.color);
    if (fg && fg[3] > 0.35 && relLuminance(fg[0], fg[1], fg[2]) < 0.5) {
      el.style.setProperty('color', '#e6e8eb', 'important');
    }
    const border = parseColor(cs.borderTopColor);
    if (border && border[3] > 0.35 && relLuminance(border[0], border[1], border[2]) > 0.78) {
      el.style.setProperty('border-color', '#2c3138', 'important');
    }
  }
}

/** 关掉暗色时把我们改过的内联样式撤回，避免切回亮色后还留着深色块 */
export function restoreOriginalPageColors(): void {
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(`[${DARKENED_ATTR}]`))) {
    el.style.removeProperty('background-color');
    el.style.removeProperty('color');
    el.style.removeProperty('border-color');
    el.removeAttribute(DARKENED_ATTR);
  }
}

function syncAccountSettingStyle(enabled: boolean): void {
  const existing = document.getElementById(ACCOUNT_STYLE_ID);
  if (enabled && isDoubanAccountSettingPage()) {
    const style = existing ?? document.createElement('style');
    style.id = ACCOUNT_STYLE_ID;
    style.textContent = ACCOUNT_SETTING_CSS;
    // 总是挂到末尾，压过 React/SPA 动态注入的桌面样式
    (document.body || document.documentElement).appendChild(style);

    // 兜底：把 SPA 内联写死 width > 360px / minWidth > 300px 的容器压平
    for (const el of Array.from(document.querySelectorAll<HTMLElement>('[style*="width"]'))) {
      if (el.closest('#douban-ai-analyzer-host') || el.closest('#da-quick-nav-host')) continue;
      el.style.maxWidth = '100%';
      el.style.minWidth = '0';
      if (/^\d{3,}px$/.test(el.style.width) && Number.parseInt(el.style.width, 10) > 340) {
        el.style.width = '100%';
      }
    }
  } else {
    existing?.remove();
  }
}

/** 开关手机单栏自适应排版（登录页永远保持官方移动版） */
export function setResponsiveMode(enabled: boolean): void {
  const existingMeta = document.getElementById(VIEWPORT_META_ID);
  const existingStyle = document.getElementById(RESPONSIVE_STYLE_ID);

  const shouldApply = enabled && !isDoubanLoginPage();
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
    syncAccountSettingStyle(true);
  } else {
    existingMeta?.remove();
    existingStyle?.remove();
    syncAccountSettingStyle(false);
  }
}

/**
 * 把「豆瓣 App 专用链接」还原成能在 WebView 里直接打开的普通网页地址。
 *
 * 豆瓣的这类链接有好几种马甲：
 *  - douban://douban.com/group/topic/123
 *  - doubanapp/dispatch?uri=%2Fgroup%2Ftopic%2F123&...
 *  - https://www.douban.com/doubanapp/dispatch?url=https%3A%2F%2F...
 * 以前这些链接在 App 里点下去要么毫无反应、要么被直接吞掉，现在统一还原。
 */
export function resolveDoubanAppUrl(raw: string): string | null {
  const href = (raw ?? '').trim();
  if (!href) return null;

  const toWww = (path: string): string => {
    let p = path.trim();
    if (!p.startsWith('/')) p = `/${p}`;
    // 书影音在独立子域，其余都在 www
    const host = /^\/(?:movie|book|music|game|tv)\//i.test(p) ? 'movie.douban.com' : 'www.douban.com';
    if (/^\/(?:movie)\//i.test(p)) return `https://movie.douban.com${p}`;
    if (/^\/(?:book)\//i.test(p)) return `https://book.douban.com${p}`;
    if (/^\/(?:music)\//i.test(p)) return `https://music.douban.com${p}`;
    return `https://${host}${p}`;
  };

  // 1) douban:// 协议
  const scheme = /^douban:\/\/(.*)$/i.exec(href);
  if (scheme) {
    let rest = (scheme[1] ?? '').replace(/^\/+/, '');
    rest = rest.replace(/^douban\.com\//i, '');
    rest = rest.replace(/^www\.douban\.com\//i, '');
    if (!rest) return null;
    if (/^https?:\/\//i.test(rest)) return rest;
    return toWww(rest);
  }

  // 2) /doubanapp/dispatch?uri=... 或 ?url=...
  if (/\/doubanapp\//i.test(href)) {
    let parsed: URL;
    try {
      parsed = new URL(href, 'https://www.douban.com/');
    } catch {
      return null;
    }
    const uri = parsed.searchParams.get('uri') ?? '';
    const target = parsed.searchParams.get('url') ?? parsed.searchParams.get('target') ?? '';
    if (uri) {
      const decoded = (() => {
        try {
          return decodeURIComponent(uri);
        } catch {
          return uri;
        }
      })();
      if (/^https?:\/\//i.test(decoded)) return decoded;
      return toWww(decoded);
    }
    if (target) {
      const decoded = (() => {
        try {
          return decodeURIComponent(target);
        } catch {
          return target;
        }
      })();
      if (/^https?:\/\//i.test(decoded)) return decoded;
      if (decoded.startsWith('/')) return toWww(decoded);
    }
    return null;
  }

  return null;
}

/**
 * 就地修正页面里的链接，让它们在 WebView 里点了真的有反应：
 *  1. `target=_blank` → 同窗口（否则 WebView 会把「开新窗口」的导航直接丢掉）；
 *  2. douban:// 与 dispatch?uri= 链接 → 改写成普通网页地址。
 */
export function rewriteAppLinks(root: ParentNode = document): number {
  let changed = 0;
  for (const a of Array.from(root.querySelectorAll<HTMLAnchorElement>('a[href]'))) {
    if (a.closest('#douban-ai-analyzer-host, #da-quick-nav-host, #da-native-root')) continue;
    if (a.getAttribute('data-da-link-fixed') === '1') continue;
    const href = a.getAttribute('href') ?? '';

    if (a.target && a.target !== '_self') {
      a.removeAttribute('target');
      changed += 1;
    }

    if (/^(?:douban:|https?:\/\/[^/]*douban\.com\/doubanapp\/)/i.test(href)) {
      const fixed = resolveDoubanAppUrl(href);
      if (fixed) {
        a.setAttribute('href', fixed);
        changed += 1;
      }
    }
    a.setAttribute('data-da-link-fixed', '1');
  }
  return changed;
}

function hideAppBanners(root: ParentNode = document): void {
  const candidates = root.querySelectorAll<HTMLElement>(
    'a, button, div[class*="banner"], div[class*="download"], div[class*="open-app"]',
  );
  for (const el of candidates) {
    if (el.closest('#douban-ai-analyzer-host, #da-quick-nav-host, #da-native-root')) continue;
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
  // 登录页由 login-shell 接管（自带六套主题与卡片样式）：这里整页跳过。
  // 否则深色主题下 darkenOriginalPage 会给二维码白底写上内联深色 !important，破坏扫码。
  if (isDoubanLoginPage()) return;
  const isNativeActive = (): boolean => Boolean(document.getElementById('da-native-root'));

  const bridge = (window as unknown as {
    __DA_ANDROID__?: { getResponsiveMode?: () => boolean; getDarkMode?: () => boolean };
  }).__DA_ANDROID__;
  const syncCleanDark = (dark: boolean): void => {
    document.documentElement.classList.toggle('da-app-dark', dark);
    if (dark) {
      darkenOriginalPage();
    } else {
      restoreOriginalPageColors();
    }
  };
  if (bridge?.getDarkMode) syncCleanDark(bridge.getDarkMode());
  const prevDarkSetter = (window as unknown as { __daSetNativeDark?: (d: boolean) => void }).__daSetNativeDark;
  (window as unknown as { __daSetNativeDark?: (d: boolean) => void }).__daSetNativeDark = (dark: boolean) => {
    syncCleanDark(dark);
    prevDarkSetter?.(dark);
  };

  const initialResponsive = bridge?.getResponsiveMode ? bridge.getResponsiveMode() : true;
  setResponsiveMode(initialResponsive);

  (window as unknown as { __daSetResponsive?: (on: boolean) => void }).__daSetResponsive = setResponsiveMode;

  document.addEventListener(
    'click',
    (ev) => {
      const target = ev.target as HTMLElement | null;
      if (!target || target.closest('#douban-ai-analyzer-host, #da-quick-nav-host, #da-native-root')) return;
      const link = target.closest<HTMLAnchorElement>('a[href]');
      if (!link) return;
      const href = link.getAttribute('href') ?? '';
      if (/^douban:\/\//i.test(href) || /\/doubanapp\/|\/to_app/i.test(href)) {
        const resolved = resolveDoubanAppUrl(href);
        ev.preventDefault();
        ev.stopPropagation();
        if (resolved) window.location.href = resolved;
      }
    },
    true,
  );

  let observerInstalled = false;
  const activateOriginalCleaner = (): void => {
    if (isNativeActive() || isDoubanLoginPage()) return;
    injectCleanStyle();
    hideAppBanners(document);
    rewriteAppLinks(document);
    simplifyGroupChrome(document);
    syncAccountSettingStyle(true);
    mountQuickNav(document);
    window.setTimeout(() => darkenOriginalPage(), 300);

    if (observerInstalled) return;
    const Observer =
      window.MutationObserver ?? (globalThis as { MutationObserver?: typeof MutationObserver }).MutationObserver;
    if (!Observer) return;
    observerInstalled = true;
    let timer: number | null = null;
    const obs = new Observer(() => {
      if (isNativeActive()) return;
      if (!document.getElementById(CLEAN_STYLE_ID)) injectCleanStyle();
      if (timer !== null) return;
      timer = window.setTimeout(() => {
        timer = null;
        if (isNativeActive()) return;
        hideAppBanners(document);
        rewriteAppLinks(document);
        simplifyGroupChrome(document);
        syncAccountSettingStyle(true);
        mountQuickNav(document);
        darkenOriginalPage();
      }, 250);
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  };

  // 准原生界面接管时跳过整页广告扫描与全局 MutationObserver；切回原网页模式时按需激活
  activateOriginalCleaner();
  window.addEventListener('da:native-ui-changed', () => {
    if (!isNativeActive()) activateOriginalCleaner();
  });
}
