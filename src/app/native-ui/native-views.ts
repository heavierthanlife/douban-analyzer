/**
 * 准原生官方级 UI 渲染与交互引擎（1B + 2ABCDEFG + 3A）。
 *
 * 挂载在 Shadow DOM（#da-native-root）里，隐藏原页面外观但保留原 DOM 与隐藏表单在背后，
 * 回帖（含传图、验证码）直接在 App 内完成；确实需要完整表单时仍可一键切回原网页。
 */

import { escapeHtml } from '../../shared/text.js';
import { openLightbox } from './lightbox.js';
import {
  HOT_LIKE_MIN,
  collectTopicGallery,
  computeTopicInsights,
  highlightSearchText,
  matchesTopicSearch,
  speakerKeyOf,
  splitSearchTerms,
} from './topic-stats.js';
import {
  buildTopicExportFilename,
  exportTopicHtml,
  exportTopicMarkdown,
} from './topic-export.js';
import { hasOpenOverlay, resetOverlayLocks, setNativeOverlayLock, setNativePullGesture } from '../overlay-lock.js';
import { attachPullToPrev } from '../pull-pager.js';
import {
  clearActionLog,
  clearCachedUid,
  collectTopic,
  deleteOwnComment,
  currentUserId,
  readCachedUid,
  resolveMyUid,
  fetchAvailableDoulists,
  fetchUserDoulists,
  findDoulistsInPage,
  loadCachedDoulists,
  saveCachedDoulists,
  likeTopic,
  readActionLog,
  readTopicActionState,
  voteComment,
  type DoulistEntry,
} from './douban-actions.js';
import { recordAction } from './douban-actions.js';
import { fetchHtmlViaIframe } from './page-fetch.js';
import { isDoulistDetailUrl, parseDoulistDetail, type DoulistDetail, type DoulistItem } from './doulist-parser.js';
import { isAccountSettingUrl, parseAccountFromDoc, type AccountPage, type AccountRow } from './account-parser.js';
import { accountFormKindOf, parseAccountFormPage, type AccountFormPage } from './account-form-parser.js';
import { isLoginShellUrl, mountLoginShell } from './login-shell.js';
import { realClick, findCommentVoteControl, readOriginalCommentLiked } from './orig-actions.js';
import { DOUBAN_IMAGE_ACCEPT, normalizeReplyImage } from './reply-image.js';
import {
  formatSince,
  shouldRefreshGroupOnResume,
} from './auto-refresh.js';
import {
  THEMES,
  isThemeName,
  readSharedTheme,
  writeSharedTheme,
  readTheme,
  themeById,
  themeIsDark,
  writeTheme,
  themeSurface,
  type ThemeName,
} from './theme.js';
import {
  MINE_KEYS,
  buildMineJson,
  buildMineMarkdown,
  mergeMineItems,
  mineExportFilename,
  readMineCache,
  writeMineCache,
  MINE_CACHE_MAX,
  type DoumailEntry,
  type MineTab,
  type MyDoulist,
  type MyTopicRow,
  type NoticeEntry,
} from './mine-data.js';
import { isMyTopicsUrl, myTopicsKindOf, parseMyTopicsFromDoc } from './my-topics-parser.js';
import {
  classifyNoticeKind,
  countNoticeNodes,
  parseDoumailFromDoc,
  parseDoumailUnread,
  parseMyDoulistsFromDoc,
  parseNotificationsFromDoc,
  parseTopicLink,
} from './notice-parser.js';
import {
  COLLAPSE_CHARS,
  FONT_LABELS,
  readFontScale,
  writeFontScale,
} from './reading-prefs.js';
import {
  WATER_MEDALS,
  WATER_TITLES,
  computeWaterRank,
  waterEntryOf,
} from './water-rank.js';
import {
  fetchPoll,
  fetchQuiz,
  quizVerdict,
  submitPoll,
  submitQuiz,
  type PollState,
  type QuizState,
} from './ceorl.js';
import { parseGroupFromDoc, parseGroupThreadsFromDoc, type ParsedGroupPage, type ParsedGroupThread } from './group-parser.js';
import {
  addCustomGroup,
  dragIndexFrom,
  isCustomGroup,
  moveGroup,
  removeDirectoryGroup,
} from './my-groups.js';
import {
  clearTopicHistory,
  formatAgo,
  historyUrl,
  recordTopicVisit,
  recentTopics,
  updateHistoryFloor,
} from './topic-history.js';
import { appShareUrl, copyText, shareText, shareViaSystem, webShareUrl } from './share-link.js';
import { searchGroups, type GroupSearchHit } from './group-search.js';
import {
  parseCommentsFromDoc,
  parseTopicFromDoc,
  readDoubanCk,
  readTopicPagination,
  REPLY_FORM_SELECTOR,
  type ParsedTopicComment,
  type ParsedTopicPage,
} from './topic-parser.js';
import {
  classifyReadState,
  loadTopicReads,
  markTopicRead,
  type TopicReadState,
} from './topic-reads.js';
import {
  CACHE_CAP_OPTIONS,
  cachedPageStarts,
  clearTopicCache,
  DEFAULT_PAGE_SIZE,
  formatBytes,
  getCacheCap,
  pruneIdleTopics,
  readCachedTopic,
  readCachedTopicFloor,
  setCacheCap,
  topicCacheBytes,
  topicCacheStats,
  writeCachedReadFloor,
  writeCachedTopicPage,
  writeCachedTopicPages,
} from './topic-cache.js';
import {
  applyGroupVisit,
  emptyDirectoryMeta,
  extractGroupIdFromUrl,
  findJoinsUrlFromDoc,
  isGroupDirectoryUrl,
  isGroupJoinsUrl,
  loadDirectoryMeta,
  parseJoinedGroupsFromDoc,
  saveDirectoryMeta,
  sortDirectoryGroups,
  toggleDirectoryPin,
  type DirectoryGroup,
  type GroupDirectoryMeta,
} from './my-groups.js';

const NATIVE_HOST_ID = 'da-native-root';
const RESTORE_ID = 'da-native-restore';
const HIDE_ORIG_STYLE_ID = 'da-native-hide-orig';

const HIDE_ORIG_CSS = `
#db-global-nav,
#db-nav-group,
#footer,
#da-quick-nav-host,
#da-app-clean-style {
  display: none !important;
}
/*
 * #wrapper 绝对不能 display:none。
 * 豆瓣自己的点赞/收藏/上传处理依赖元素布局（offsetWidth、getBoundingClientRect 等），
 * 一旦藏起来，点击就静默失效 —— 这是「点赞点了没反应」的深层原因。
 * 改成挪到视口外但保留布局：用户看不见，页面的 JS 却认为一切正常。
 */
#wrapper {
  position: fixed !important;
  top: 0 !important;
  left: -300vw !important;
  width: 100vw !important;
  min-width: 0 !important;
  max-width: 100vw !important;
  min-height: 100vh !important;
  margin: 0 !important;
  padding: 8px !important;
  overflow: visible !important;
  opacity: 0 !important;
  pointer-events: none !important;
  z-index: -1 !important;
}
/*
 * 兜底：有些页面没有 #wrapper（例如 accounts.douban.com/passport/setting），
 * 只靠上面那条规则藏不住，套壳下面会露出整页原网页。
 * 这里把 body 的直接子节点也挪到视口外 —— 同样保留布局，不用 display:none。
 * 例外：准原生宿主本身、AI 面板宿主、以及脚本/样式节点。
 */
body > *:not(#da-native-root):not(#douban-ai-analyzer-host):not(#da-lightbox-host):not(script):not(style):not(link):not(noscript):not(template) {
  position: fixed !important;
  top: 0 !important;
  left: -300vw !important;
  width: 100vw !important;
  max-width: 100vw !important;
  opacity: 0 !important;
  pointer-events: none !important;
  z-index: -1 !important;
}
/* 平时跳过屏外原网页的布局与绘制，仅在 realClick 触发真实控件点击的瞬间临时解除 */
html:not(.da-orig-probing) #wrapper,
html:not(.da-orig-probing) body > *:not(#da-native-root):not(#douban-ai-analyzer-host):not(#da-lightbox-host):not(script):not(style):not(link):not(noscript):not(template) {
  content-visibility: hidden !important;
}
body {
  margin: 0 !important;
  padding: 0 !important;
  background: transparent !important;
}
/* 让画布跟准原生界面同色，避免最底下露出一条没被覆盖的浅色空白 */
html {
  background: #f2f3f5 !important;
}
html.da-app-dark {
  background: #101317 !important;
}
`;

const NATIVE_UI_CSS = `
:host {
  all: initial;
  /* 宿主绝不能成为滚动容器，否则里面 position:sticky 的工具栏就失效了 */
  overflow: visible;
  /* 基础（明亮）变量：弹层不在 .nu-wrap 里，靠这里兜底；深色/彩色由 .nu-theme-scope 覆盖 */
  --nu-bg: #f2f3f5;
  --nu-card: #ffffff;
  --nu-fg: #1f2328;
  --nu-muted: #6b7770;
  --nu-border: #e3e6ea;
  --nu-accent: #00b51d;
  --nu-accent-fg: #008f17;
  --nu-accent-soft: rgba(0, 181, 29, 0.1);
  --nu-quote-bg: #f3f6f3;
  --nu-warn: #d97706;
  display: block;
  font: 14px/1.55 system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
  color: var(--nu-fg);
  background: var(--nu-bg);
}
.nu-theme-scope.dark {
  --nu-bg: #101317;
  --nu-card: #1b1f24;
  --nu-fg: #e6e8eb;
  --nu-muted: #9aa4af;
  --nu-border: #2c3138;
  --nu-accent: #4ade80;
  --nu-accent-fg: #4ade80;
  --nu-accent-soft: rgba(74, 222, 128, 0.14);
  --nu-quote-bg: #25292d;
}
.nu-theme-scope[data-theme="mint"] {
  --nu-bg: #eaf5ec;
  --nu-card: #ffffff;
  --nu-fg: #1c2b21;
  --nu-muted: #5f7266;
  --nu-border: #d6e8da;
  --nu-accent: #2e963d;
  --nu-accent-fg: #1f7a34;
  --nu-accent-soft: rgba(46, 150, 61, 0.12);
  --nu-quote-bg: #e7f4ea;
}
.nu-theme-scope[data-theme="sepia"] {
  --nu-bg: #f4ecdd;
  --nu-card: #fffcf4;
  --nu-fg: #3a3125;
  --nu-muted: #7c6f5c;
  --nu-border: #e2d5bf;
  --nu-accent: #2f7d43;
  --nu-accent-fg: #1f6b36;
  --nu-accent-soft: rgba(47, 125, 67, 0.12);
  --nu-quote-bg: #f0e7d5;
}
.nu-theme-scope[data-theme="ocean"] {
  --nu-bg: #e9f2f9;
  --nu-card: #ffffff;
  --nu-fg: #1a2a35;
  --nu-muted: #5c7284;
  --nu-border: #d3e2ee;
  --nu-accent: #1f7bb0;
  --nu-accent-fg: #166189;
  --nu-accent-soft: rgba(31, 123, 176, 0.12);
  --nu-quote-bg: #e5f0f8;
}
.nu-theme-scope[data-theme="night"] {
  --nu-bg: #0f1724;
  --nu-card: #182231;
  --nu-fg: #e4ebf5;
  --nu-muted: #93a5bb;
  --nu-border: #29374a;
  --nu-accent: #5aa9e6;
  --nu-accent-fg: #7cc0f5;
  --nu-accent-soft: rgba(90, 169, 230, 0.18);
  --nu-quote-bg: #1e2a3b;
}
.nu-wrap {
  --nu-read: 14.5px;
  --nu-read-sm: 14px;
  --nu-read-title: 14px;
  --nu-read-ratio: 1.56;
  min-height: 100vh;
  background: var(--nu-bg);
  color: var(--nu-fg);
  /* 准原生界面里右下角的浮动 AI 按钮是隐藏的，原来那 72px 纯属浪费，只留一点收尾留白 */
  padding-bottom: 16px;
  box-sizing: border-box;
}
/* 帖子楼有固定底栏，正文要给底栏让出位置，否则最后一层会被压住 */
.nu-wrap.has-bar {
  padding-bottom: calc(84px + env(safe-area-inset-bottom, 0px));
}
.nu-sticky {
  position: sticky;
  top: 0;
  z-index: 20;
  /* 让工具栏在整页滚动时常驻；父级不能是被 overflow 变成的滚动容器 */
  will-change: transform;
  background: var(--nu-card);
  border-bottom: 1px solid var(--nu-border);
  padding: 8px 10px;
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
}
.nu-sticky::-webkit-scrollbar { display: none; }
.nu-search-inline {
  display: flex;
  gap: 6px;
  align-items: center;
  padding: 6px 10px;
  background: var(--nu-card);
  border-bottom: 1px solid var(--nu-border);
}
.nu-search-inline .nu-search-input { flex: 1 1 auto; min-width: 0; }
.nu-search-inline .nu-chip { flex: 0 0 auto; }
.nu-search-panel {
  margin: 6px 10px;
  max-height: 46vh;
  overflow-y: auto;
  border: 1px solid var(--nu-border);
  border-radius: 10px;
  background: var(--nu-card);
  padding: 4px;
}
.nu-search-hit {
  display: flex;
  gap: 8px;
  width: 100%;
  padding: 8px 6px;
  border: none;
  border-bottom: 1px dashed var(--nu-border);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.nu-search-hit:last-child { border-bottom: none; }
.nu-search-floor { flex: 0 0 auto; color: var(--nu-accent-fg); font: 600 12px/1.5 system-ui, sans-serif; }
.nu-search-text { flex: 1; min-width: 0; font-size: 12.5px; color: var(--nu-fg); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nu-rank-list { display: flex; flex-direction: column; gap: 2px; margin: 4px 0 10px; }
.nu-rank-row { font-size: 12.5px; color: var(--nu-fg); }
.nu-search-input {
  width: 100%;
  padding: 9px 11px;
  border: 1px solid var(--nu-border);
  border-radius: 9px;
  background: var(--nu-bg);
  color: var(--nu-fg);
  font: inherit;
  box-sizing: border-box;
}
.nu-bar-row {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
  width: 100%;
}
.nu-group-row {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: 6px;
  width: 100%;
}
.nu-group-row > * {
  min-width: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding-left: 4px;
  padding-right: 4px;
}

.nu-bar-row::-webkit-scrollbar { display: none; }
.nu-group-bar {
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
  overflow: hidden;
}
.nu-topic-sticky {
  position: sticky;
  top: 0;
  z-index: 20;
  will-change: transform;
  background: var(--nu-card);
}
.nu-topic-sticky .nu-sticky {
  position: static;
}
.nu-jump-hint {
  padding: 5px 12px;
  background: var(--nu-accent-soft);
  color: var(--nu-accent-fg);
  font: 500 12px/1.5 system-ui, sans-serif;
  border-bottom: 1px solid var(--nu-border);
}
.nu-update-note {
  margin: 6px 2px;
  padding: 6px 10px;
  border-radius: 8px;
  background: var(--nu-accent-soft);
  color: var(--nu-accent-fg);
  font-size: 12px;
  text-align: center;
}

.nu-chip {
  flex: 0 0 auto;
  border: 1px solid var(--nu-border);
  background: transparent;
  color: var(--nu-muted);
  border-radius: 16px;
  padding: 5px 11px;
  font: 500 12.5px/1.2 system-ui, sans-serif;
  cursor: pointer;
  white-space: nowrap;
}
.nu-chip.on {
  background: var(--nu-accent-soft);
  border-color: var(--nu-accent);
  color: var(--nu-accent-fg);
  font-weight: 600;
}
.nu-chip.ai {
  background: var(--nu-accent-soft);
  border-color: var(--nu-accent);
  color: var(--nu-accent-fg);
  font-weight: 650;
}
/* AI 按钮紧跟筛选条，不再甩到最右边（单手够不着） */
.nu-topic-bar .nu-chip.ai {
  margin-left: 2px;
}
/* 窄屏收紧胶囊，让「全部 / 只看楼主 / 高赞 / 页码 / 主题 / AI」在 360px 宽内一屏排完 */
@media (max-width: 480px) {
  .nu-topic-bar {
    gap: 5px;
    padding: 7px 8px;
  }
  .nu-topic-bar .nu-chip {
    padding: 5px 8px;
    font-size: 12px;
  }
}
.nu-page-chip {
  font-variant-numeric: tabular-nums;
}
.nu-card {
  background: var(--nu-card);
  margin: 6px 8px;
  padding: 11px 12px;
  border-radius: 10px;
  border: 1px solid var(--nu-border);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}
.nu-topic-title {
  margin: 0 0 8px;
  font-size: 16.5px;
  font-weight: 700;
  line-height: 1.38;
  word-break: break-word;
}
.nu-group-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--nu-accent-fg);
  background: var(--nu-accent-soft);
  padding: 2px 9px;
  border-radius: 12px;
  text-decoration: none;
  margin-bottom: 8px;
}
.nu-author-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}
.nu-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  object-fit: cover;
  background: var(--nu-border);
  flex: 0 0 auto;
}
.nu-avatar.sm { width: 24px; height: 24px; }
.nu-author-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.nu-author-name {
  font-size: 13px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nu-op-badge {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 5px;
  background: var(--nu-accent-soft);
  color: var(--nu-accent-fg);
  font-weight: 600;
}
.nu-sub {
  font-size: 11px;
  color: var(--nu-muted);
}
.nu-row-actions {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.nu-floor-num {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--nu-muted);
  font-variant-numeric: tabular-nums;
  margin-left: 2px;
}
.nu-wrap[data-font-size="s"] {
  --nu-read: 13px;
  --nu-read-sm: 12.6px;
  --nu-read-title: 13px;
  --nu-read-ratio: 1.55;
}
.nu-wrap[data-font-size="l"] {
  --nu-read: 16.5px;
  --nu-read-sm: 16px;
  --nu-read-title: 15.6px;
  --nu-read-ratio: 1.7;
}
.nu-clamp {
  position: relative;
  max-height: calc(var(--nu-read-ratio) * 14em);
  overflow: hidden;
}
.nu-clamp::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 3.2em;
  background: linear-gradient(to bottom, rgba(255, 255, 255, 0), var(--nu-card));
  pointer-events: none;
}
.nu-expand {
  margin-top: 6px;
  border: 1px solid var(--nu-border);
  background: var(--nu-card);
  color: var(--nu-accent-fg);
  border-radius: 999px;
  padding: 5px 12px;
  font: 600 12.5px/1.2 system-ui, sans-serif;
  cursor: pointer;
}
.nu-unread-line {
  margin: 10px 12px 4px;
  padding: 5px 10px;
  border-radius: 8px;
  background: var(--nu-accent-soft);
  color: var(--nu-accent-fg);
  font: 600 12px/1.3 system-ui, sans-serif;
  text-align: center;
}
.nu-jump-latest {
  position: fixed;
  right: 16px;
  bottom: 86px;
  z-index: 20;
  border: 1px solid var(--nu-border);
  background: var(--nu-card);
  color: var(--nu-fg);
  border-radius: 999px;
  padding: 9px 14px;
  font: 600 12.5px/1.2 system-ui, sans-serif;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12);
  cursor: pointer;
}
.nu-comment.mine {
  box-shadow: inset 4px 0 0 #f0a020;
  background-image: linear-gradient(90deg, rgba(240, 160, 32, 0.12), rgba(240, 160, 32, 0) 60%);
}
.nu-theme-scope.dark .nu-comment.mine {
  background-image: linear-gradient(90deg, rgba(240, 160, 32, 0.2), rgba(240, 160, 32, 0) 60%);
}
.nu-me-badge {
  display: inline-block;
  margin-left: 5px;
  padding: 1px 6px;
  border-radius: 999px;
  background: #f0a020;
  color: #1f1300;
  font-size: 11px;
  font-style: normal;
  font-weight: 700;
  vertical-align: 1px;
}
.nu-water-badge {
  display: inline-block;
  margin-left: 5px;
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-style: normal;
  font-weight: 650;
  border: 1px solid currentColor;
  vertical-align: 1px;
}
.nu-water-badge.gold {
  color: #8a5a00;
  background: #fff4d6;
  border-color: #e6b422;
}
.nu-water-badge.silver {
  color: #5b6770;
  background: #f1f4f6;
  border-color: #b8c2cc;
}
.nu-water-badge.bronze {
  color: #7a4a1e;
  background: #fbeee1;
  border-color: #c98a4b;
}
.nu-theme-scope.dark .nu-water-badge.gold { color: #ffd66b; background: #3a2a00; }
.nu-theme-scope.dark .nu-water-badge.silver { color: #d7dee6; background: #262c31; }
.nu-theme-scope.dark .nu-water-badge.bronze { color: #ffc38a; background: #33210f; }
.nu-rich {
  font-size: var(--nu-read);
  line-height: var(--nu-read-ratio);
  word-break: break-word;
  overflow-wrap: anywhere;
}
.nu-rich img {
  display: block;
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  margin: 8px 0;
  cursor: zoom-in;
}
.nu-rich a {
  color: var(--nu-accent-fg);
  text-decoration: none;
}
.nu-quote {
  background: var(--nu-quote-bg);
  border-left: 3px solid var(--nu-accent);
  border-radius: 6px;
  padding: 5px 8px;
  margin: 2px 0 6px;
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--nu-muted);
  cursor: pointer;
}
.nu-quote strong { color: var(--nu-fg); font-weight: 600; }
.nu-comment-list {
  padding: 0 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.nu-comment {
  background: var(--nu-card);
  padding: 7px 9px;
  border-radius: 8px;
  border: 1px solid var(--nu-border);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.025);
  transition: background 0.35s ease;
  content-visibility: auto;
  contain-intrinsic-size: auto 88px;
}
.nu-comment.flash {
  background: var(--nu-accent-soft);
}
.nu-comment-body {
  margin: 3px 0 0;
  font-size: var(--nu-read-sm);
  line-height: var(--nu-read-ratio);
  word-break: break-word;
  overflow-wrap: anywhere;
}
.nu-cmt-imgs {
  margin-top: 4px;
}
.nu-comment-body img {
  display: block;
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  margin: 5px 0 0;
  cursor: zoom-in;
}
.nu-comment-body a { color: var(--nu-accent-fg); text-decoration: none; }
.nu-act-btn {
  border: none;
  background: transparent;
  color: var(--nu-muted);
  font: 500 11.5px/1.2 system-ui, sans-serif;
  padding: 2px 5px;
  border-radius: 6px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.nu-act-btn:active { background: var(--nu-accent-soft); }
.nu-act-btn.on { color: var(--nu-accent-fg); font-weight: 650; }
.nu-load-more {
  width: calc(100% - 24px);
  margin: 12px;
  height: 42px;
  border-radius: 10px;
  border: 1px solid var(--nu-border);
  background: var(--nu-card);
  color: var(--nu-fg);
  font: 600 13.5px/1 system-ui, sans-serif;
  cursor: pointer;
}
.nu-load-more[disabled] { opacity: 0.6; }
.nu-list-end {
  text-align: center;
  color: var(--nu-muted);
  font: 500 12px/1.6 system-ui, sans-serif;
  padding: 14px 0 8px;
}
.nu-bottom-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 30;
  background: var(--nu-card);
  border-top: 1px solid var(--nu-border);
  padding: 8px 10px calc(8px + env(safe-area-inset-bottom, 0px));
  display: flex;
  align-items: center;
  gap: 8px;
}
.nu-fake-input {
  flex: 1;
  min-width: 0;
  height: 36px;
  border-radius: 18px;
  border: 1px solid var(--nu-border);
  background: var(--nu-bg);
  color: var(--nu-muted);
  text-align: left;
  padding: 0 14px;
  font: 13.5px/36px system-ui, sans-serif;
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nu-bar-btn {
  flex: 0 0 auto;
  height: 36px;
  padding: 0 10px;
  border-radius: 18px;
  border: 1px solid var(--nu-border);
  background: transparent;
  color: var(--nu-fg);
  font: 500 12.5px/1 system-ui, sans-serif;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.nu-bar-btn.on {
  border-color: var(--nu-accent);
  color: var(--nu-accent-fg);
  background: var(--nu-accent-soft);
}
.nu-reply-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483015;
  background: rgba(0, 0, 0, 0.42);
  display: flex;
  align-items: flex-end;
}
.nu-reply-sheet {
  width: 100%;
  background: var(--nu-card);
  color: var(--nu-fg);
  border-radius: 16px 16px 0 0;
  padding: 12px 14px calc(16px + env(safe-area-inset-bottom, 0px));
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-sizing: border-box;
}
.nu-reply-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  color: var(--nu-muted);
}
.nu-reply-textarea {
  width: 100%;
  min-height: 92px;
  padding: 10px;
  border-radius: 10px;
  border: 1px solid var(--nu-border);
  background: var(--nu-bg);
  color: var(--nu-fg);
  font: 16px/1.55 system-ui, sans-serif;
  box-sizing: border-box;
  resize: vertical;
}
.nu-reply-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.nu-primary {
  border: none;
  border-radius: 18px;
  background: var(--nu-accent);
  color: #fff;
  padding: 8px 18px;
  font: 600 13.5px/1 system-ui, sans-serif;
  cursor: pointer;
}
.nu-theme-scope.dark .nu-primary { color: #0e2112; }

/* ── 小组列表卡片样式 ── */
.nu-group-head {
  background: var(--nu-card);
  padding: 12px;
  border-bottom: 1px solid var(--nu-border);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.nu-group-top {
  display: flex;
  align-items: center;
  gap: 10px;
}
.nu-group-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  object-fit: cover;
  background: var(--nu-border);
  flex: 0 0 auto;
}
.nu-group-title {
  margin: 0;
  font-size: 16.5px;
  font-weight: 700;
}
.nu-group-join {
  flex: 0 0 auto;
  padding: 6px 12px;
  border-radius: 16px;
  background: var(--nu-accent);
  color: #fff;
  text-decoration: none;
  font: 600 12.5px/1 system-ui, sans-serif;
}
.nu-theme-scope.dark .nu-group-join { color: #0e2112; }
.nu-intro-bar {
  border: 1px dashed var(--nu-border);
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 12px;
  color: var(--nu-muted);
  cursor: pointer;
  background: var(--nu-bg);
  text-align: left;
}
.nu-thread-list {
  padding: 6px 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.nu-thread-card {
  display: block;
  background: var(--nu-card);
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--nu-border);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
  text-decoration: none;
  color: inherit;
  content-visibility: auto;
  contain-intrinsic-size: auto 64px;
}
.nu-thread-card:active {
  background: var(--nu-accent-soft);
}
.nu-thread-title {
  font-size: var(--nu-read-title);
  font-weight: 550;
  line-height: 1.32;
  margin-bottom: 4px;
  word-break: break-word;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.nu-tag {
  display: inline-block;
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 4px;
  margin-right: 4px;
  vertical-align: 1px;
  font-weight: 600;
}
.nu-tag.top { background: rgba(217, 119, 6, 0.14); color: var(--nu-warn); }
.nu-tag.elite { background: var(--nu-accent-soft); color: var(--nu-accent-fg); }
.nu-thread-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  line-height: 1.2;
  color: var(--nu-muted);
}
.nu-thread-author {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nu-read-pill {
  flex: 0 0 auto;
  margin-left: 6px;
  padding: 1px 6px;
  border-radius: 8px;
  font: 600 10.5px/1.5 system-ui, sans-serif;
  border: 1px solid var(--nu-border);
  color: var(--nu-muted);
  white-space: nowrap;
}
.nu-read-pill.unread {
  border-color: var(--nu-accent);
  color: var(--nu-accent-fg);
  background: var(--nu-accent-soft);
}
.nu-read-pill.updated {
  border-color: var(--nu-warn);
  color: var(--nu-warn);
  background: rgba(217, 119, 6, 0.12);
}
.nu-read-pill.read {
  opacity: 0.7;
}
.nu-reply-pill {
  flex: 0 0 auto;
  padding: 1px 6px;
  border-radius: 9px;
  background: var(--nu-bg);
  border: 1px solid var(--nu-border);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.nu-toast {
  position: fixed;
  left: 50%;
  bottom: 68px;
  transform: translateX(-50%);
  background: rgba(24, 28, 32, 0.9);
  color: #fff;
  padding: 7px 14px;
  border-radius: 18px;
  font-size: 12.5px;
  z-index: 2147483025;
}

/* ── 我的小组入口目录卡片 ── */
.nu-dir-bar {
  background: var(--nu-card);
  border-bottom: 1px solid var(--nu-border);
  padding: 8px 10px;
  display: flex;
  align-items: center;
  gap: 6px;
  position: sticky;
  top: 0;
  z-index: 20;
}
.nu-dir-bar {
  flex-wrap: wrap;
}
.nu-add-search {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.nu-add-hit {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 4px;
  border-bottom: 1px solid var(--nu-border);
}
.nu-add-hit-info { flex: 1; min-width: 0; }
.nu-dir-search {
  flex: 1 1 180px;
  min-width: 140px;
  height: 32px;
  border-radius: 16px;
  border: 1px solid var(--nu-border);
  background: var(--nu-bg);
  color: var(--nu-fg);
  padding: 0 12px;
  font: 13.5px/1 system-ui, sans-serif;
  outline: none;
}
.nu-dir-card {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--nu-card);
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--nu-border);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}
.nu-dir-main {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: inherit;
}
.nu-dir-icon {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  object-fit: cover;
  background: var(--nu-border);
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}
.nu-dir-info {
  flex: 1;
  min-width: 0;
}
.nu-dir-name {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nu-dir-sub {
  font-size: 11.5px;
  color: var(--nu-muted);
  margin-top: 2px;
}
.nu-dir-pin {
  flex: 0 0 auto;
  height: 28px;
  padding: 0 10px;
  border-radius: 14px;
  border: 1px solid var(--nu-border);
  background: transparent;
  color: var(--nu-muted);
  font: 500 11.5px/1 system-ui, sans-serif;
  cursor: pointer;
}
.nu-dir-pin.on {
  background: var(--nu-accent-soft);
  border-color: var(--nu-accent);
  color: var(--nu-accent-fg);
  font-weight: 650;
}
.nu-pull-hint {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  z-index: 60;
  padding: 8px 12px;
  text-align: center;
  font: 600 12.5px/1.3 system-ui, sans-serif;
  color: var(--nu-accent-fg);
  background: var(--nu-card);
  border-bottom: 1px solid var(--nu-border);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  transform: translateY(-120%);
  transition: transform 0.14s ease, background 0.14s ease;
  pointer-events: none;
}
.nu-pull-hint.ready {
  background: var(--nu-accent-soft);
  font-weight: 700;
}
.nu-pull-hint.dark {
  background: #1b1f24;
  border-bottom-color: #2c3138;
  color: #4ade80;
}
.nu-pull-hint.dark.ready {
  background: rgba(74, 222, 128, 0.14);
}
.nu-page-edge {
  display: block;
  width: calc(100% - 16px);
  margin: 8px;
  padding: 9px 10px;
  border: 1px dashed var(--nu-border);
  border-radius: 9px;
  background: var(--nu-card);
  color: var(--nu-muted);
  font: 500 12.5px/1.3 system-ui, sans-serif;
  text-align: center;
  cursor: pointer;
}
.nu-page-edge.gap {
  border-color: var(--nu-warn);
  color: var(--nu-warn);
}
.nu-quote-text { font-size: var(--nu-read-sm); line-height: var(--nu-read-ratio); }
.nu-quote-more {
  margin-left: 6px;
  border: none;
  background: transparent;
  color: var(--nu-accent-fg);
  font: 600 12px/1.2 system-ui, sans-serif;
  cursor: pointer;
  padding: 2px 0;
}
.nu-quote-thumbs {
  display: flex;
  gap: 6px;
  margin-top: 6px;
  flex-wrap: wrap;
}
.nu-quote-thumb {
  width: 64px;
  height: 64px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid var(--nu-border);
  cursor: zoom-in;
  background: var(--nu-card);
}
.nu-entity {
  margin: 10px 0 0;
  padding: 12px;
  border-radius: 12px;
  background: var(--nu-quote-bg);
  border: 1px solid var(--nu-border);
}
.nu-entity-head {
  font: 600 12px/1.3 system-ui, sans-serif;
  color: var(--nu-muted);
  margin-bottom: 6px;
}
.nu-entity-title {
  font: 600 14.5px/1.5 system-ui, sans-serif;
  color: var(--nu-fg);
  white-space: pre-wrap;
  word-break: break-word;
}
.nu-entity-input {
  width: 100%;
  box-sizing: border-box;
  margin-top: 8px;
  padding: 10px;
  min-height: 62px;
  border-radius: 10px;
  border: 1px solid var(--nu-border);
  background: var(--nu-card);
  color: var(--nu-fg);
  font: 500 14px/1.5 system-ui, sans-serif;
  resize: vertical;
}
.nu-entity-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 8px;
  flex-wrap: wrap;
}
.nu-entity-tip {
  color: var(--nu-muted);
  font: 500 11.5px/1.4 system-ui, sans-serif;
}
.nu-entity-row {
  margin-top: 8px;
  color: var(--nu-fg);
  font: 500 13.5px/1.5 system-ui, sans-serif;
  word-break: break-word;
}
.nu-entity-verdict { margin-left: 6px; font-style: normal; font-weight: 650; }
.nu-entity-verdict.ok { color: #1f9c3a; }
.nu-entity-verdict.bad { color: #d9534f; }
.nu-poll-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  padding: 9px 10px;
  border-radius: 10px;
  background: var(--nu-card);
  border: 1px solid var(--nu-border);
  overflow: hidden;
}
.nu-poll-row.pick { cursor: pointer; }
.nu-poll-row.mine { border-color: #4a9c62; }
.nu-poll-bar {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  background: var(--nu-accent-soft);
  z-index: 0;
}
.nu-poll-label {
  position: relative;
  z-index: 1;
  flex: 1;
  min-width: 0;
  color: var(--nu-fg);
  font: 500 13.5px/1.4 system-ui, sans-serif;
  word-break: break-word;
}
.nu-poll-num {
  position: relative;
  z-index: 1;
  color: var(--nu-muted);
  font: 500 11.5px/1.2 system-ui, sans-serif;
  white-space: nowrap;
}
.nu-joined-badge,
.nu-custom-badge {
  display: inline-block;
  margin-right: 6px;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 10.5px;
  font-style: normal;
  font-weight: 650;
  vertical-align: 1px;
}
.nu-joined-badge {
  color: #1f7a34;
  background: rgba(46, 150, 61, 0.12);
  border: 1px solid rgba(46, 150, 61, 0.35);
}
.nu-custom-badge {
  color: #8a5a00;
  background: #fff4d6;
  border: 1px solid #e6b422;
}
.nu-theme-scope.dark .nu-custom-badge { color: #ffd66b; background: #3a2a00; border-color: #7a5a00; }
.nu-dir-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
}
.nu-drag {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  cursor: grab;
  color: var(--nu-accent-fg);
  background: var(--nu-accent-soft);
  border: 1px solid var(--nu-border);
  font-size: 11.5px;
  font-weight: 650;
  padding: 6px 8px;
  min-height: 30px;
  border-radius: 9px;
  touch-action: none;
  user-select: none;
}
.nu-drag:active { background: var(--nu-accent-soft); cursor: grabbing; }
.nu-dir-del {
  border: 1px solid var(--nu-border);
  background: var(--nu-card);
  color: var(--nu-muted);
  border-radius: 8px;
  width: 26px;
  height: 26px;
  line-height: 1;
  cursor: pointer;
}
.nu-dir-del:active { background: var(--nu-accent-soft); }
.nu-topic-bar {
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
}
.nu-topic-bar::-webkit-scrollbar { display: none; }
.nu-theme-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.nu-theme-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 10px 6px;
  border-radius: 12px;
  border: 1px solid var(--nu-border);
  background: var(--nu-card);
  color: var(--nu-fg);
  font: 600 12.5px/1.2 system-ui, sans-serif;
  cursor: pointer;
}
.nu-theme-item.on {
  border-color: var(--nu-accent);
  box-shadow: inset 0 0 0 1px var(--nu-accent);
}
.nu-theme-swatch {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid var(--nu-border);
  box-shadow: inset 0 0 0 6px currentColor;
}
.nu-theme-name { color: var(--nu-fg); }
.nu-theme-tag {
  padding: 0 6px;
  border-radius: 999px;
  background: var(--nu-accent-soft);
  color: var(--nu-accent-fg);
  font-size: 10.5px;
  font-weight: 650;
}
.nu-more-font {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  flex-wrap: wrap;
}
.nu-more-font-row {
  display: inline-flex;
  gap: 6px;
}
.nu-seg {
  display: inline-flex;
  border: 1px solid var(--nu-border);
  border-radius: 999px;
  overflow: hidden;
  flex: 0 0 auto;
}
.nu-seg .nu-chip.seg {
  border: none;
  border-radius: 0;
  background: transparent;
  padding: 6px 11px;
  font-size: 13px;
}
.nu-seg .nu-chip.seg.on {
  background: var(--nu-accent-soft);
  color: var(--nu-accent-fg);
  font-weight: 650;
}
.nu-refresh-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 10px 12px 2px;
  flex-wrap: wrap;
}
.nu-refresh-btn {
  border: 1px solid var(--nu-border);
  background: var(--nu-card);
  color: var(--nu-fg);
  border-radius: 999px;
  padding: 7px 14px;
  font: 600 13px/1.2 system-ui, sans-serif;
}
.nu-refresh-btn[disabled] { opacity: 0.6; }
.nu-page-short {
  display: block;
  width: calc(100% - 24px);
  margin: 6px 12px;
  padding: 7px 10px;
  border-radius: 9px;
  background: var(--nu-quote-bg);
  border: 1px dashed var(--nu-border);
  color: var(--nu-muted);
  font: 500 11.5px/1.45 system-ui, sans-serif;
  text-align: center;
  cursor: pointer;
}
.nu-page-short[disabled] { opacity: 0.6; cursor: default; }
.nu-page-edge.done {
  border-style: solid;
  border-color: transparent;
  background: transparent;
  color: var(--nu-muted);
  font-size: 11.5px;
  cursor: default;
}
.nu-reply-attach {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 6px 0;
}
.nu-attach-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 12px;
  background: var(--nu-quote-bg);
  border: 1px solid var(--nu-border);
  font: 500 11.5px/1.2 system-ui, sans-serif;
  color: var(--nu-muted);
}
.nu-attach-x {
  border: none;
  background: transparent;
  color: var(--nu-muted);
  font-size: 12px;
  cursor: pointer;
  padding: 0 2px;
}
.nu-captcha {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 8px 0;
  padding: 8px;
  border-radius: 10px;
  background: var(--nu-quote-bg);
  border: 1px solid var(--nu-border);
}
/* 豆瓣的验证码图是一条很宽的横图：让它独占一行、按宽度缩，
   否则它会把同一行里的输入框挤到只剩一个字母宽 */
.nu-captcha-img {
  flex: 1 1 100%;
  width: 100%;
  height: auto;
  max-height: 96px;
  object-fit: contain;
  border-radius: 6px;
  background: #fff;
}
.nu-captcha-row {
  display: flex;
  flex: 1 1 100%;
  align-items: center;
  gap: 8px;
}
.nu-captcha-row .nu-act-btn {
  flex: 0 0 auto;
  white-space: nowrap;
}
.nu-captcha-input {
  flex: 1 1 auto;
  min-width: 0;
  width: 100%;
  box-sizing: border-box;
  border: 1px solid var(--nu-border);
  border-radius: 8px;
  padding: 10px 12px;
  font: 500 16px/1.2 system-ui, sans-serif;
  letter-spacing: 1px;
  background: var(--nu-card);
  color: var(--nu-fg);
}
.nu-resume-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 6px 8px;
  padding: 7px 10px;
  border-radius: 9px;
  background: var(--nu-accent-soft);
  border: 1px solid var(--nu-accent);
  color: var(--nu-accent-fg);
  font: 600 12px/1.3 system-ui, sans-serif;
}
.nu-resume-bar[hidden] {
  display: none;
}
.nu-resume-bar span {
  flex: 1;
  min-width: 0;
}
.nu-sheet-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  background: rgba(0, 0, 0, 0.42);
  display: flex;
  align-items: flex-end;
  animation: nu-fade 0.12s ease;
}
.nu-sheet {
  width: 100%;
  max-height: 72vh;
  display: flex;
  flex-direction: column;
  background: var(--nu-card);
  color: var(--nu-fg);
  border-radius: 14px 14px 0 0;
  border-top: 1px solid var(--nu-border);
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
.nu-sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--nu-border);
  font: 650 13.5px/1.3 system-ui, sans-serif;
}
.nu-sheet-body {
  padding: 10px 12px 14px;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.nu-hot-row {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  width: 100%;
  text-align: left;
  padding: 9px 10px;
  margin-bottom: 6px;
  border-radius: 10px;
  border: 1px solid var(--nu-border);
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.nu-hot-rank {
  flex: 0 0 auto;
  width: 20px;
  height: 20px;
  border-radius: 10px;
  background: var(--nu-accent-soft);
  color: var(--nu-accent-fg);
  font: 700 11.5px/20px system-ui, sans-serif;
  text-align: center;
}
.nu-hot-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.nu-hot-title {
  font: 600 12.5px/1.3 system-ui, sans-serif;
  color: var(--nu-fg);
}
.nu-hot-excerpt {
  font: 400 12px/1.45 system-ui, sans-serif;
  color: var(--nu-muted);
  word-break: break-word;
}
.nu-page-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(52px, 1fr));
  gap: 8px;
}
.nu-page-cell {
  height: 38px;
  border-radius: 8px;
  border: 1px solid var(--nu-border);
  background: transparent;
  color: var(--nu-fg);
  font: 500 14px/1 system-ui, sans-serif;
  cursor: pointer;
}
.nu-page-cell.cached {
  border-color: var(--nu-accent);
}
.nu-page-cell.active {
  background: var(--nu-accent);
  border-color: var(--nu-accent);
  color: #fff;
  font-weight: 700;
}
.nu-sheet-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--nu-border);
  font: 500 12px/1.4 system-ui, sans-serif;
  color: var(--nu-muted);
}
.nu-sheet-hint {
  margin: 10px 0 0;
  font: 400 11.5px/1.5 system-ui, sans-serif;
  color: var(--nu-muted);
}
.nu-act-btn.danger {
  color: #e5534b;
  border-color: rgba(229, 83, 75, 0.4);
}
.nu-cache-kv {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 2px;
  border-bottom: 1px solid var(--nu-border);
  font: 500 12.5px/1.4 system-ui, sans-serif;
}
.nu-cache-kv span:last-child {
  color: var(--nu-accent-fg);
  font-variant-numeric: tabular-nums;
}
.nu-folded-tip {
  margin: 4px 0 2px;
  padding: 6px 9px;
  border-radius: 8px;
  background: var(--nu-quote-bg);
  border: 1px dashed var(--nu-border);
  color: var(--nu-muted);
  font: 500 11.5px/1.4 system-ui, sans-serif;
  cursor: pointer;
}
.nu-cmenu-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.nu-doulist-row.danger {
  color: #e5534b;
  border-color: rgba(229, 83, 75, 0.4);
}
.nu-doulist-manual {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}
.nu-doulist-input {
  flex: 1;
  min-width: 0;
  border: 1px solid var(--nu-border);
  border-radius: 9px;
  padding: 9px 10px;
  font: 500 13px/1.2 system-ui, sans-serif;
  background: var(--nu-card);
  color: var(--nu-fg);
}
.nu-doulist-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.nu-doulist-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 10px 11px;
  border-radius: 10px;
  border: 1px solid var(--nu-border);
  background: transparent;
  color: var(--nu-fg);
  font: 500 13px/1.3 system-ui, sans-serif;
  text-align: left;
  cursor: pointer;
}
.nu-doulist-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nu-doulist-tag {
  flex: 0 0 auto;
  padding: 1px 6px;
  border-radius: 8px;
  background: var(--nu-accent-soft);
  color: var(--nu-accent-fg);
  font: 600 10.5px/1.5 system-ui, sans-serif;
}
.nu-comment.nu-cid-focus {
  outline: 2px solid var(--nu-accent);
  outline-offset: -1px;
  border-radius: 10px;
  transition: outline-color 0.3s ease;
}
.nu-mine-bar {
  display: flex;
  flex-direction: row;
  align-items: stretch;
  gap: 6px;
  overflow: visible;
}
.nu-mine-grid {
  flex: 1 1 auto;
  min-width: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: 30px;
  gap: 4px;
}
.nu-mine-grid .nu-mine-tab {
  width: 100%;
  height: 30px;
  padding: 0 2px;
  font-size: 11px;
}
.nu-mine-side {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 68px;
}
.nu-mine-side .nu-mine-icon { width: 100%; height: 30px; }
.nu-mine-side-row { display: flex; gap: 4px; }
.nu-mine-side-row .nu-mine-icon { flex: 1 1 0; min-width: 0; }

.nu-mine-tabs { display: flex; flex: 1 1 auto; min-width: 0; gap: 4px; }
.nu-mine-tab {
  flex: 1 1 0;
  min-width: 0;
  height: 32px;
  padding: 0 4px;
  border: 1px solid var(--nu-border);
  border-radius: 9px;
  background: transparent;
  color: var(--nu-muted);
  font: 600 11.5px/1 system-ui, sans-serif;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.nu-mine-tab.on {
  background: var(--nu-accent-soft);
  color: var(--nu-accent-fg);
  border-color: transparent;
}
.nu-mine-icon {
  flex: 0 0 auto;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid var(--nu-border);
  border-radius: 9px;
  background: transparent;
  color: var(--nu-fg);
  font: 16px/1 system-ui, sans-serif;
}
.nu-mine-icon:disabled { opacity: 0.55; }
.nu-acc-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
}
.nu-acc-bar::-webkit-scrollbar { display: none; }
.nu-acc-bar .nu-chip { flex: 0 0 auto; }
.nu-acc-title {
  flex: 1 1 auto;
  min-width: 0;
  font: 600 13px/1.4 system-ui, sans-serif;
  color: var(--nu-fg);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.nu-acc-hint {
  margin: 8px 2px 10px;
  font-size: 12px;
  line-height: 1.65;
  color: var(--nu-muted);
}
.nu-acc-form-title { margin: 0 0 6px; font: 600 16px/1.4 system-ui, sans-serif; color: var(--nu-fg); }
.nu-acc-field { margin: 14px 0; }
.nu-acc-input {
  width: 100%;
  margin-top: 6px;
  padding: 10px 12px;
  border: 1px solid var(--nu-border);
  border-radius: 9px;
  background: var(--nu-bg);
  color: var(--nu-fg);
  font: inherit;
  box-sizing: border-box;
}
.nu-acc-submit { width: 100%; margin-top: 16px; }
.nu-acc-note { margin-top: 12px; font-size: 12.5px; color: var(--nu-accent-fg); }
.nu-acc-head { display: flex; align-items: center; gap: 10px; }
.nu-acc-avatar { width: 46px; height: 46px; border-radius: 50%; object-fit: cover; }
.nu-acc-name { font: 600 15px/1.35 system-ui, sans-serif; color: var(--nu-fg); }
.nu-acc-row { align-items: center; }
.nu-acc-label { font-size: 12px; color: var(--nu-muted); }
.nu-acc-value { margin-top: 1px; font: 500 13px/1.4 system-ui, sans-serif; color: var(--nu-fg); word-break: break-all; }
.nu-acc-btn { flex: 0 0 auto; }
.nu-dl-head { display: flex; flex-direction: column; gap: 6px; }
.nu-dl-title { margin: 0; font: 600 16px/1.4 system-ui, sans-serif; color: var(--nu-fg); }
.nu-dl-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 12px;
  color: var(--nu-muted);
}
.nu-dl-meta .nu-sub { font-size: 11.5px; }
.nu-dl-actions { display: flex; gap: 6px; margin-top: 4px; }
.nu-dl-item { align-items: flex-start; }
.nu-dl-abstract {
  margin-top: 3px;
  font-size: 11.5px;
  line-height: 1.6;
  color: var(--nu-muted);
  white-space: pre-wrap;
  word-break: break-word;
}
.nu-dl-more {
  margin-left: 4px;
  padding: 0;
  border: none;
  background: none;
  color: var(--nu-accent-fg);
  font: inherit;
  cursor: pointer;
}
.nu-hl {
  background: rgba(250, 204, 21, 0.36);
  color: inherit;
  border-radius: 3px;
  padding: 0 1px;
}
.nu-filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 6px 12px 2px;
  padding: 7px 11px;
  border-radius: 10px;
  background: var(--nu-accent-soft);
  border: 1px solid var(--nu-border);
  color: var(--nu-fg);
  font: 500 12.5px/1.4 system-ui, sans-serif;
}
.nu-stats-sec {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--nu-border);
}
.nu-stats-sec:first-child { margin-top: 0; padding-top: 0; border-top: none; }
.nu-stats-sec-title {
  font: 600 12.5px/1.4 system-ui, sans-serif;
  color: var(--nu-muted);
  margin-bottom: 6px;
}
.nu-stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.nu-stat-card {
  padding: 8px 6px;
  border-radius: 9px;
  background: var(--nu-quote-bg);
  border: 1px solid var(--nu-border);
  text-align: center;
}
.nu-stat-val {
  font: 700 15px/1.25 system-ui, sans-serif;
  color: var(--nu-fg);
  font-variant-numeric: tabular-nums;
}
.nu-stat-lbl {
  margin-top: 2px;
  font-size: 11px;
  color: var(--nu-muted);
}
.nu-bar-list { display: flex; flex-direction: column; gap: 5px; }
.nu-bar-row {
  display: flex;
  flex-direction: column;
  gap: 3px;
  width: 100%;
  padding: 7px 9px;
  border-radius: 9px;
  border: 1px solid var(--nu-border);
  background: var(--nu-card);
  color: var(--nu-fg);
  text-align: left;
  font: inherit;
  cursor: pointer;
}
.nu-bar-row-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 12.5px;
}
.nu-bar-track {
  height: 5px;
  border-radius: 999px;
  background: var(--nu-quote-bg);
  overflow: hidden;
}
.nu-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--nu-accent);
}
.nu-heat-bars {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 76px;
  padding: 6px 4px 2px;
  border-radius: 9px;
  background: var(--nu-quote-bg);
  border: 1px solid var(--nu-border);
}
.nu-heat-col {
  flex: 1;
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
}
.nu-heat-bar {
  width: 100%;
  min-height: 2px;
  border-radius: 3px 3px 0 0;
  background: var(--nu-accent);
  opacity: 0.85;
}
.nu-heat-axis {
  display: flex;
  justify-content: space-between;
  margin-top: 4px;
  font-size: 11px;
  color: var(--nu-muted);
}
.nu-gallery-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.nu-gallery-tile {
  position: relative;
  aspect-ratio: 1 / 1;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--nu-border);
  background: var(--nu-quote-bg);
}
.nu-gallery-tile img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  cursor: pointer;
}
.nu-gallery-floor {
  position: absolute;
  left: 4px;
  bottom: 4px;
  padding: 1px 6px;
  border-radius: 999px;
  border: none;
  background: rgba(0, 0, 0, 0.65);
  color: #fff;
  font: 600 10.5px/1.4 system-ui, sans-serif;
  cursor: pointer;
}
.nu-jump-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
}
.nu-jump-input {
  flex: 1;
  min-width: 0;
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid var(--nu-border);
  background: var(--nu-card);
  color: var(--nu-fg);
  font: 13px/1.3 system-ui, sans-serif;
}
.nu-mine-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin: 8px 2px 6px;
}
.nu-mine-headline { font: 600 13.5px/1.4 system-ui, sans-serif; color: var(--nu-fg); }
.nu-mine-status {
  margin: 0 2px 8px;
  padding: 6px 10px;
  border-radius: 8px;
  background: var(--nu-accent-soft);
  color: var(--nu-accent-fg);
  font: 12px/1.5 system-ui, sans-serif;
}
.nu-mine-list { display: flex; flex-direction: column; gap: 6px; }
.nu-mine-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 10px;
  border: 1px solid var(--nu-border);
  border-radius: 10px;
  background: var(--nu-card);
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.nu-mine-row:hover { border-color: var(--nu-accent); }
.nu-mine-thumb,
.nu-mine-avatar {
  flex: 0 0 auto;
  width: 38px;
  height: 38px;
  border-radius: 8px;
  object-fit: cover;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--nu-accent-soft);
  font-size: 17px;
}
.nu-mine-avatar { border-radius: 50%; }
.nu-mine-main { flex: 1; min-width: 0; }
.nu-mine-title {
  font: 500 13px/1.45 system-ui, sans-serif;
  color: var(--nu-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
.nu-mine-sub {
  margin-top: 2px;
  font-size: 11.5px;
  color: var(--nu-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nu-mine-go { flex: 0 0 auto; font-size: 11.5px; color: var(--nu-accent-fg); }
.nu-mine-tag {
  margin-left: 6px;
  padding: 0 5px;
  border-radius: 7px;
  background: var(--nu-accent-soft);
  color: var(--nu-accent-fg);
  font: 600 10px/1.6 system-ui, sans-serif;
  font-style: normal;
}
.nu-mine-empty {
  padding: 26px 14px;
  text-align: center;
  color: var(--nu-muted);
  font-size: 12.5px;
  line-height: 1.8;
}
.nu-mine-foot {
  margin: 10px 2px 20px;
  font-size: 11px;
  color: var(--nu-muted);
  line-height: 1.6;
}
.nu-action-log {
  margin-top: 6px;
  max-height: 150px;
  overflow-y: auto;
  border: 1px solid var(--nu-border);
  border-radius: 8px;
  padding: 6px 8px;
}
.nu-action-row {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 4px 0;
  border-bottom: 1px dashed var(--nu-border);
  font: 400 11px/1.4 ui-monospace, monospace;
  color: var(--nu-muted);
  word-break: break-all;
}
.nu-action-row:last-child {
  border-bottom: none;
}
.nu-action-row b {
  color: var(--nu-fg);
  font-weight: 600;
}
.nu-cache-caps {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}
.nu-reply-error {
  margin: 6px 0 0;
  padding: 7px 9px;
  border-radius: 8px;
  background: rgba(217, 119, 6, 0.12);
  color: var(--nu-warn);
  font: 500 12px/1.4 system-ui, sans-serif;
}
`;

export interface NativeUiController {
  setEnabled: (on: boolean) => void;
  setDark: (dark: boolean) => void;
}

interface NativeShellHandle {
  setDark: (d: boolean) => void;
  destroy?: () => void;
}

let activeController: NativeUiController | null = null;

/**
 * 宿主在 document-start 先给页面蒙一层「启动遮罩」（见 MainActivity 的 BOOT_MASK_JS）：
 * 电脑版布局还没被我们接管之前，只看到干净的底色，而不是先闪一下原网页。
 * 我们的壳挂上去（或切回原网页）时把遮罩摘掉。
 */
const BOOT_MASK_ID = 'da-boot-mask';

function clearBootMask(): void {
  document.getElementById(BOOT_MASK_ID)?.remove();
}

function syncNativeHideAi(hide = Boolean(document.getElementById(NATIVE_HOST_ID))): void {
  const aiHost = document.getElementById('douban-ai-analyzer-host');
  if (aiHost) aiHost.classList.toggle('da-hide-trigger', hide);
}

function setHideOriginalPage(hide: boolean): void {
  clearBootMask();
  const existing = document.getElementById(HIDE_ORIG_STYLE_ID);
  if (hide && !existing) {
    const s = document.createElement('style');
    s.id = HIDE_ORIG_STYLE_ID;
    s.textContent = HIDE_ORIG_CSS;
    (document.head || document.documentElement).appendChild(s);
  } else if (!hide && existing) {
    existing.remove();
  }
  syncNativeHideAi(hide);
}

/**
 * 启动耗时打点（写进动作日志，用户「复制动作日志」就能看到）。
 *
 * 为什么要有：用户反馈「进楼白 2~3 秒」，我们只能从代码路径推断，测不出真实毫秒数。
 * 有了这些数字，下一次就能直接判断瓶颈是「注入脚本」「解析页面」还是「渲染 DOM」。
 */
function recordBootTiming(text: string): void {
  recordAction('boot', text);
}

/** 宿主（Kotlin）在 contentReady 时回报「从 onPageStarted 到界面就绪」的毫秒数 */
function installTimingHook(): void {
  (window as unknown as { __daRecordTiming?: (name: string, ms: number, stage?: string) => void }).__daRecordTiming = (
    name: string,
    ms: number,
    stage?: string,
  ) => {
    recordAction('timing', `${name}=${Math.round(ms)}ms${stage ? `(${stage})` : ''}`);
  };
  (window as unknown as { __daBootTiming?: (text: string) => void }).__daBootTiming = recordBootTiming;
}

/** 主题下拉菜单：六套配色，点一套立刻生效 */
function openThemeSheet(
  shadow: ShadowRoot,
  current: ThemeName,
  onPick: (next: ThemeName) => void,
): void {
  shadow.querySelector('.nu-sheet-backdrop')?.remove();
  const backdrop = document.createElement('div');
  backdrop.className = 'nu-sheet-backdrop';
  const close = (): void => {
    backdrop.remove();
    setNativeOverlayLock('sheet', false);
  };
  backdrop.innerHTML = `
    <div class="nu-sheet">
      <div class="nu-sheet-head">
        <span>🎨 主题</span>
        <button class="nu-act-btn" data-t="close">关闭</button>
      </div>
      <div class="nu-sheet-body">
        <div class="nu-theme-grid">
          ${THEMES.map(
            (th) => `<button class="nu-theme-item ${th.id === current ? 'on' : ''}" data-t="pick" data-theme-id="${th.id}">
              <span class="nu-theme-swatch" style="background:${th.swatch};color:${th.swatch}"></span>
              <span class="nu-theme-name">${th.label}</span>
              ${th.isDark ? '<span class="nu-theme-tag">深色</span>' : ''}
            </button>`,
          ).join('')}
        </div>
        <p class="nu-sheet-hint">深色主题会把原网页与 AI 面板一起转暗；浅绿 / 米色 / 海盐只换阅读区配色。</p>
      </div>
    </div>`;
  backdrop.addEventListener('click', (ev) => {
    const el = ev.target as HTMLElement;
    if (el === backdrop || el.closest('[data-t="close"]')) {
      close();
      return;
    }
    const pick = el.closest<HTMLElement>('[data-t="pick"]');
    const next = pick?.dataset['themeId'];
    if (!isThemeName(next)) return;
    close();
    onPick(next);
  });
  applyThemeScope(backdrop, current);
  shadow.appendChild(backdrop);
  setNativeOverlayLock('sheet', true, close);
}

/**
 * 把主题同步给原生壳（标题栏、底栏、状态栏不会自己跟着网页变）。
 *
 * 桥有可能是晚一步才挂上的（或者旧的宿主根本没有这个方法）：这种情况下
 * 现在放弃就意味着一整次启动都停在宿主默认配色上，所以没发出去就稍后补发一次。
 */
function syncChromeTheme(theme: ThemeName): void {
  const send = (): boolean => {
    if (typeof window === 'undefined') return true;
    const bridge = (window as unknown as { __DA_ANDROID__?: { setChromeTheme?: (t: string) => void } }).__DA_ANDROID__;
    if (typeof bridge?.setChromeTheme !== 'function') return false;
    try {
      bridge.setChromeTheme(theme);
      return true;
    } catch {
      return false;
    }
  };
  if (send()) return;
  // 300ms 后再试：这时候桥通常已经注入完成，再发不出去就说明是老宿主，放弃
  const retry = (window as unknown as { setTimeout?: (fn: () => void, ms: number) => number }).setTimeout;
  retry?.(() => {
    send();
  }, 300);
}

/**
 * 画布底色跟着主题走。
 *
 * 原网页被藏掉之后，露出来的画布是 <html> 的背景（HIDE_ORIG_CSS 里写死的浅灰），
 * 浅绿 / 米色 / 海盐三套就会露出一块不随主题变的灰底。这里在每次重绘时同步一次。
 */
let backdropCache: { doc: Document | null; theme: string } = { doc: null, theme: '' };
function syncPageBackdrop(theme: ThemeName): void {
  const doc = typeof document !== 'undefined' ? document : null;
  const el = doc?.documentElement ?? null;
  if (!doc || !el) return;
  // 同一个文档、同一个主题就别重复写 style 与通知面板（避免每次重绘触发全树样式重算）；
  // 换文档（测试 / 重新挂载）或切换主题时同步一次
  if (backdropCache.doc === doc && backdropCache.theme === theme) return;
  backdropCache = { doc, theme };
  (window as unknown as { __daSyncPanelTheme?: (t: ThemeName) => void }).__daSyncPanelTheme?.(theme);
  el.classList.toggle('da-app-dark', themeIsDark(theme));
  // HIDE_ORIG_CSS 里 html 的底色是 !important 的，内联也得带 important 才压得住
  el.style.setProperty('background-color', themeSurface(theme), 'important');
}

/**
 * 注册「主题变了，重绘一次」的钩子。
 *
 * 「我的」「豆瓣设置」「豆列内页」都是常驻 WebView：主题在小组那边改完，
 * 这些层不会重新加载，也就不会自己换色 —— 必须由宿主叫一声。
 * 宿主切主题后会对每个层的 WebView 调 window.__daApplyTheme?.()。
 */
function registerThemeApplier(fn: () => void): void {
  (window as unknown as { __daApplyTheme?: () => void }).__daApplyTheme = fn;
}

/** 给弹层套上和当前界面一致的主题作用域。
 *
 * 弹层（抽屉 / 确认框 / 提示条）是挂到 shadow 根的，不在 .nu-wrap 里，
 * 所以拿不到 .nu-theme-scope 上的主题变量 —— 以前所有抽屉都是「明亮主题」的配色。
 * 建弹层时调一次这个，抽屉就会跟着当前主题走。
 */
function applyThemeScope(el: HTMLElement, theme: ThemeName): void {
  el.classList.add('nu-theme-scope');
  el.dataset['theme'] = theme;
  el.classList.toggle('dark', themeIsDark(theme));
}

/**
 * 滚动到某层。scrollIntoView 在个别环境（老 WebView / 测试环境）不存在，
 * 这里统一兜底成 scrollTo，别让一个跳转把整段逻辑抛崩。
 */
function scrollToEl(el: Element | null, opts: ScrollIntoViewOptions = { block: 'start' }): void {
  if (!el) return;
  const target = el as HTMLElement;
  if (typeof target.scrollIntoView === 'function') {
    target.scrollIntoView(opts);
    return;
  }
  try {
    const top = target.getBoundingClientRect().top + (window.scrollY || 0);
    window.scrollTo?.({ top, behavior: (opts.behavior as ScrollBehavior) ?? 'auto' });
  } catch {
    /* 量不出来就算了，别抛 */
  }
}

function showMiniToast(shadow: ShadowRoot, msg: string): void {
  shadow.querySelector('.nu-toast')?.remove();
  const el = document.createElement('div');
  el.className = 'nu-toast';
  el.textContent = msg;
  shadow.appendChild(el);
  window.setTimeout(() => el.remove(), 2000);
}

/**
 * 统一 HTML 解析入口。
 *
 * 正常 WebView / 浏览器里 `DOMParser` 就是全局的；但测试环境和个别注入时序下全局不一定在，
 * 从 window 上取一次更稳，省得「抓回来的页解析不了」这种很难发现的静默失败。
 */
function parseHtml(html: string): Document {
  const Ctor =
    (window as unknown as { DOMParser?: typeof DOMParser }).DOMParser ??
    (globalThis as unknown as { DOMParser?: typeof DOMParser }).DOMParser;
  if (!Ctor) throw new Error('当前环境没有 DOMParser，无法解析豆瓣页面');
  return new Ctor().parseFromString(html, 'text/html');
}

/** 「我的」页：豆瓣提醒中心（/notice/ 会 302 到 /notification/） */
export function isMinePageUrl(url: string): boolean {
  try {
    const u = new URL(url, 'https://www.douban.com/');
    if (!/(?:^|\.)douban\.com$/i.test(u.hostname)) return false;
    return /^\/(?:notification|reply_notify|request)\/?$/i.test(u.pathname);
  } catch {
    return false;
  }
}

/**
 * 跨 WebView 定位跳转兜底（mine → detail 同源共享 localStorage）。
 *
 * 定位参数不再塞进 HTTP query（会发给豆瓣服务器，可能触发「无权限查看」），
 * 改走客户端 URL hash（#da_cid=... / #da_find_mine=1 / #da_floor=...）；
 * 同时把同一次跳转意图暂存 30 秒，防止豆瓣 302 重定向偶发丢 hash。
 */
const PENDING_JUMP_KEY = 'da_pending_jump_v1';
const PENDING_JUMP_TTL_MS = 30_000;

interface PendingTopicJump {
  topicId: string;
  cid?: string;
  findMine?: boolean;
  floor?: number;
  at: number;
}

function writePendingTopicJump(jump: Omit<PendingTopicJump, 'at'>): void {
  if (!jump.topicId) return;
  try {
    window.localStorage?.setItem(PENDING_JUMP_KEY, JSON.stringify({ ...jump, at: Date.now() }));
  } catch {
    /* ignore */
  }
}

function consumePendingTopicJump(topicId: string): PendingTopicJump | null {
  if (!topicId) return null;
  try {
    const raw = window.localStorage?.getItem(PENDING_JUMP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingTopicJump>;
    const at = typeof parsed.at === 'number' ? parsed.at : 0;
    const expired = !at || Date.now() - at > PENDING_JUMP_TTL_MS;
    if (expired || parsed.topicId === topicId) {
      window.localStorage?.removeItem(PENDING_JUMP_KEY);
    }
    if (expired || parsed.topicId !== topicId) return null;
    return {
      topicId,
      ...(parsed.cid ? { cid: String(parsed.cid) } : {}),
      ...(parsed.findMine ? { findMine: true } : {}),
      ...(typeof parsed.floor === 'number' && parsed.floor > 0 ? { floor: parsed.floor } : {}),
      at,
    };
  } catch {
    return null;
  }
}

/** 解析楼内定位意图：优先读客户端 hash，兼容旧链接里的 query 参数与裸 #<cid> 锚点 */
function parseTopicJumpParams(urlStr: string): {
  cid: string;
  findMine: boolean;
  floor: number;
  jump: boolean;
} {
  let cid = '';
  let findMine = false;
  let floor = 0;
  let jump = false;
  try {
    const u = new URL(urlStr);
    const hashRaw = u.hash.replace(/^#/, '');
    const hashParams = new URLSearchParams(hashRaw);
    const readParam = (k: string): string => hashParams.get(k) ?? u.searchParams.get(k) ?? '';
    cid = readParam('da_cid').replace(/^comment-/, '');
    if (!cid && /^(?:comment-)?\d+$/.test(hashRaw)) {
      cid = hashRaw.replace(/^comment-/, '');
    }
    findMine = readParam('da_find_mine') === '1';
    floor = Number(readParam('da_floor') || '') || 0;
    jump = readParam('da_jump') === '1';
  } catch {
    /* ignore */
  }
  return { cid, findMine, floor, jump };
}

function isDarkPreferred(): boolean {
  const bridge = (window as unknown as { __DA_ANDROID__?: { getDarkMode?: () => boolean } }).__DA_ANDROID__;
  if (bridge?.getDarkMode) return bridge.getDarkMode();
  return document.getElementById('douban-ai-analyzer-host')?.shadowRoot?.querySelector('.da-root')?.classList.contains('dark') === true;
}

function toggleDarkEverywhere(nextDark: boolean): void {
  const bridge = (window as unknown as { __DA_ANDROID__?: { setDarkMode?: (d: boolean) => void } }).__DA_ANDROID__;
  // 原网页那层（html.da-app-dark）必须跟着一起切，否则底部留白与私信/设置页的底色会对不上
  document.documentElement.classList.toggle('da-app-dark', nextDark);
  bridge?.setDarkMode?.(nextDark);
  (window as unknown as { __daSyncPanelDark?: (d: boolean) => void }).__daSyncPanelDark?.(nextDark);
  activeController?.setDark(nextDark);
}

declare const __DA_READER_ONLY__: boolean | undefined;

/*
 * 纯豆瓣浏览器变体判定（必须内联写在 AI 入口的调用点上）：
 *  - esbuild reader 构建把 __DA_READER_ONLY__ 定义为 true，像下面这样内联的表达式会被常量折叠，
 *    AI 入口分支连同「AI 总结 / 批量分析 / 词典」模板字符串一起被 DCE 掉；
 *  - 运行时保留 window.__DA_READER_ONLY__ 判断，方便单测与旧注入方式。
 * 不要抽成函数或模块级变量：esbuild 不会跨函数/变量折叠，AI 字符串会残留在 reader 产物里。
 */

function saveTextDownload(shadow: ShadowRoot, filename: string, mime: string, text: string): void {
  const bridge = (window as unknown as { __DA_ANDROID__?: { saveDownload?: (n: string, m: string, b: string) => void } })
    .__DA_ANDROID__;
  if (bridge?.saveDownload) {
    bridge.saveDownload(filename, mime, toBase64Utf8(text));
    showMiniToast(shadow, `已导出 ${filename}`);
    return;
  }
  try {
    const blob = new Blob([text], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    showMiniToast(shadow, `已导出 ${filename}`);
  } catch {
    showMiniToast(shadow, '导出失败');
  }
}

function openAiPanel(tab: 'panel' | 'history' | 'batch' | 'lexicon' = 'panel'): void {
  if ((typeof __DA_READER_ONLY__ !== 'undefined' && __DA_READER_ONLY__ === true) || Boolean((window as unknown as { __DA_READER_ONLY__?: boolean }).__DA_READER_ONLY__)) return;
  const pick = (): ((t?: 'panel' | 'history' | 'batch' | 'lexicon') => void) | undefined =>
    (window as unknown as { __daOpenPanel?: (t?: 'panel' | 'history' | 'batch' | 'lexicon') => void }).__daOpenPanel;
  const fn = pick();
  if (fn) {
    fn(tab);
    return;
  }
  // AI 面板 bundle 是排在准原生界面之后异步加载的：刚进页面就点的话等半秒再试
  window.setTimeout(() => pick()?.(tab), 500);
}

/**
 * 从一段豆瓣返回的 HTML 里抠出验证码。
 *
 * 豆瓣所有表单的验证码都是同一套隐式字段：一张 `#captcha_image` 图 + 隐藏的 `captcha-id`，
 * 回填时提交 `captcha-solution` / `captcha-id`。验证码是一次性的，所以每次失败都要拿新的。
 */
function extractCaptcha(html: string, baseUrl: string): { image: string; id: string } | null {
  try {
    const doc = parseHtml(html);
    const img = doc.querySelector<HTMLImageElement>(
      '#captcha_image, img[name="captcha_image"], .captcha_block img, img[src*="captcha"]',
    );
    const idInput = doc.querySelector<HTMLInputElement>('input[name="captcha-id"]');
    const src = img?.getAttribute('src') ?? '';
    if (!src || !idInput?.value) return null;
    return { image: new URL(src, baseUrl).toString(), id: idInput.value };
  } catch {
    return null;
  }
}

/**
 * 剥离帖子标题、主楼正文、评论区与侧栏，只保留页面外层提示/错误区域文本，
 * 防止回帖成功后重定向回帖子页时，楼内原有的「该评论已被删除」占位符或网友发言误触发拒绝词匹配。
 */
function extractReplyErrorSurface(html: string): string {
  try {
    const doc = parseHtml(html);
    const root = doc.body?.cloneNode(true) as HTMLElement | undefined;
    if (!root) return html;
    root
      .querySelectorAll(
        'h1, title, script, style, .topic-content, .topic-doc, .topic-richtext, #comments, .topic-reply, .comment-item, .reply-content, .ref-comment, .reply-quote, .aside',
      )
      .forEach((el) => el.remove());
    return root.textContent ?? '';
  } catch {
    return html;
  }
}

/** 挂载准原生帖子视图 */
function renderTopicShell(
  shadow: ShadowRoot,
  initial: ParsedTopicPage,
  switchOriginal: () => void,
): NativeShellHandle {
  const style = document.createElement('style');
  style.textContent = NATIVE_UI_CSS;
  shadow.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = isDarkPreferred() ? 'nu-wrap nu-theme-scope has-bar dark' : 'nu-wrap nu-theme-scope has-bar';
  shadow.appendChild(wrap);

  // 下拉「加载上一页」的提示条单独挂（不参与 paint 的 innerHTML 重绘，否则每帧都会闪）
  const pullHint = document.createElement('div');
  pullHint.className = isDarkPreferred() ? 'nu-pull-hint dark' : 'nu-pull-hint';
  pullHint.textContent = '下拉加载上一页';
  shadow.appendChild(pullHint);

  let destroyed = false;
  const post = { ...initial.post };
  /** 动作执行时再兜底读一次 ck：管理员关闭回复的帖子没有回复表单，要从 cookie / 页面链接取 */
  const activeCk = (): string => post.ck || readDoubanCk(document, post.url);
  const pageSize = Math.max(1, initial.pageSize || DEFAULT_PAGE_SIZE);
  let totalPages = Math.max(1, initial.totalPages || 1);
  /** start → 该页楼层。允许「中间有洞」：用户可能跳着看过几页 */
  const pages = new Map<number, ParsedTopicComment[]>();
  let pagesRev = 0;
  const setPage = (start: number, list: ParsedTopicComment[]): void => {
    pages.set(start, list);
    pagesRev += 1;
  };
  const entryStart = initial.pageStart || 0;
  setPage(entryStart, [...initial.comments]);
  /** 本次会话里已经向豆瓣实拉核实过的页（区分「旧缓存残页」和「豆瓣真少了楼层」） */
  const verifiedPages = new Set<number>([entryStart]);
  /** 向豆瓣核实过、确实没有楼层的页：避免滚动/自动续页反复请求 */
  const emptyPages = new Set<number>();
  /** 正在补拉的残页 start（防并发重复请求） */
  const reloadingPages = new Set<number>();

  type TopicFilter =
    | 'all'
    | 'op'
    | 'mine'
    | 'images'
    | 'hot'
    | { kind: 'author'; authorKey: string; authorName: string };
  let filter: TopicFilter = 'all';
  let replyTo: ParsedTopicComment | null = null;
  let currentReplyClose: (() => void) | null = null;
  let loadingNext = false;
  let loadingPrev = false;
  let restoreFloor = 0;
  let actionTouched = false;
  let likeBusy = false;
  let favBusy = false;
  const voteBusyCids = new Set<string>();
  let cacheEpoch = 0;
  let cacheCleared = false;
  let initialCacheTimer: number | null = null;
  let staleRefreshTimer: number | null = null;
  let savedFloorTimer: number | null = null;
  /**
   * 豆瓣把某些回复标成「已折叠」，但默认**照样展示**——
   * 折叠只是豆瓣的排序倾向，不是删除；用户要能直接读到。
   * 只有自己手动点收起的楼层才进这个集合。
   */
  const foldedCollapsed = new Set<string>();
  /** 正文字号三档（只影响阅读区，按钮不变） */
  let fontScale = readFontScale();
  /** 主题（明 / 暗 / 浅绿 / 米色 / 海盐 / 深蓝） */
  let themeName: ThemeName = readTheme();
  /** 展开过的长文（按 'post' 或楼层 cid 记）——默认只露前 300 字 */
  const expandedTexts = new Set<string>();
  /** 「我」是谁：优先同步取顶栏或缓存，避免进楼必发一次 GET /group/mine 再整楼重绘 */
  let myUid = currentUserId(document) || readCachedUid();
  /**
   * 整楼缓存只读一次。
   *
   * 以前 readFloorMark 和后面的 cachedTopic 各读一次，而 readCachedTopic 是
   * JSON.parse 整个缓存（几 MB）—— 一次进楼就是两遍全量解析，白白多几百毫秒。
   */
  const cachedTopicInit = readCachedTopic(post.topicId);
  /** 上次读到的那一层，用来在列表里画「上次看到这里」 */
  const readFloorMark = cachedTopicInit?.readFloor ?? 0;
  /** 引用块里超过 50 字被折叠的，展开过的记在这里 */
  const quoteExpanded = new Set<string>();

  /** 把一段 HTML 压成纯文本（引用块要拿原文，不能带标签） */
  const plainTextOf = (html: string): string => {
    const div = document.createElement('div');
    div.innerHTML = html;
    return (div.textContent ?? '').replace(/\s+/g, ' ').trim();
  };

  /**
   * 楼层正文的纯文本缓存。
   *
   * bodyBlock 每层都要判断「是否超过 300 字」，而 plainTextOf 要建一个临时 div 解析 HTML ——
   * 每次重绘都跑一遍几百上千次 DOM 解析，是滑动/翻页卡顿的主要来源之一。
   * pages 里的 comment 对象是稳定的，用 WeakMap 按对象缓存即可。
   */
  const commentTextCache = new WeakMap<ParsedTopicComment, string>();
  const commentTextOf = (c: ParsedTopicComment): string => {
    const hit = commentTextCache.get(c);
    if (hit !== undefined) return hit;
    const text = plainTextOf(c.contentHtml);
    commentTextCache.set(c, text);
    return text;
  };

  // ---------- 缓存：先把「上次看过的页」铺回来，能无缝上下刷 ----------
  const cachedTopic = cachedTopicInit;
  if (cachedTopic) {
    totalPages = Math.max(totalPages, cachedTopic.totalPages || 0);
    for (const start of cachedPageStarts(cachedTopic)) {
      if (pages.has(start)) continue;
      const list = cachedTopic.pages[String(start)]?.comments;
      if (list && list.length > 0) setPage(start, [...list]);
    }
    // 7 天内的阅读位置才自动跳回去，太久以前的楼没必要再打断用户
    if (cachedTopic.readFloor > 0 && Date.now() - (cachedTopic.readAt || 0) < 7 * 86_400_000) {
      restoreFloor = cachedTopic.readFloor;
    }
  }
  /*
   * 当前页是最新的（带真实点赞态），覆盖回缓存。
   *
   * 但这里以前是**同步**写：把整楼缓存 JSON.stringify + localStorage.setItem（可能好几 MB），
   * 每次进楼都做一遍，首屏就卡在这儿。现在：
   *  1) 内容跟缓存里一样（条数 + 末条 cid 都一致）就完全不写；
   *  2) 需要写也延后 400ms，让首屏先渲染完。
   */
  {
    const cachedPage = cachedTopic?.pages[String(entryStart)]?.comments;
    const sameShape =
      Array.isArray(cachedPage) &&
      cachedPage.length === initial.comments.length &&
      (initial.comments.length === 0 || cachedPage[cachedPage.length - 1]?.cid === initial.comments[initial.comments.length - 1]?.cid);
    if (!sameShape) {
      const payload = {
        topicId: post.topicId,
        url: post.url,
        title: post.title,
        pageSize,
        totalPages,
        start: entryStart,
        comments: initial.comments,
      };
      const writeEpoch = cacheEpoch;
      initialCacheTimer = window.setTimeout(() => {
        initialCacheTimer = null;
        if (destroyed || cacheCleared || writeEpoch !== cacheEpoch) return;
        writeCachedTopicPage(payload);
      }, 400);
    }
  }

  let cachedFlat: {
    rev: number;
    starts: number[];
    flat: ParsedTopicComment[];
    byCid: Map<string, ParsedTopicComment>;
    waterRank: ReturnType<typeof computeWaterRank>;
    maxFloor: number;
  } | null = null;

  const getFlatState = () => {
    if (cachedFlat && cachedFlat.rev === pagesRev) return cachedFlat;
    const starts = [...pages.keys()].sort((a, b) => a - b);
    const flat: ParsedTopicComment[] = [];
    const byCid = new Map<string, ParsedTopicComment>();
    let maxFloor = 0;
    for (const start of starts) {
      for (const c of pages.get(start) ?? []) {
        if (byCid.has(c.cid)) continue;
        byCid.set(c.cid, c);
        flat.push(c);
        if (c.floor > maxFloor) maxFloor = c.floor;
      }
    }
    const wr = computeWaterRank(flat);
    cachedFlat = { rev: pagesRev, starts, flat, byCid, waterRank: wr, maxFloor };
    return cachedFlat;
  };

  const sortedStarts = (): number[] => getFlatState().starts;
  const minStart = (): number => sortedStarts()[0] ?? entryStart;
  const maxStart = (): number => {
    const starts = sortedStarts();
    return starts.length > 0 ? starts[starts.length - 1]! : entryStart;
  };
  const hasPrevPage = (): boolean => minStart() > 0;
  const hasNextPage = (): boolean => {
    const next = maxStart() + pageSize;
    return next < totalPages * pageSize && !emptyPages.has(next);
  };

  const flatComments = (): ParsedTopicComment[] => getFlatState().flat;
  const commentByCid = (cid: string): ParsedTopicComment | undefined => getFlatState().byCid.get(cid);
  const maxLoadedFloor = (): number => getFlatState().maxFloor;

  /**
   * 「定位阅读」模式：从「我的 → 获赞 / 回复」点进来，URL 带 da_cid。
   *
   * 这种进楼是为了看**某一条**回复，翻页只是去把它找出来 —— 如果把翻页后的最大楼层
   * 记成「读到哪里」，回到小组列表会显示「已读」，把中间几十层直接吞掉。
   * 所以这一次进楼：不写列表读态（seenReplies）、不写阅读位置（readFloor）、
   * 不动历史楼层层数。用户想正常记录，从列表/历史正常进楼即可。
   */
  const urlJump = parseTopicJumpParams(post.url);
  const pendingJump = consumePendingTopicJump(post.topicId);
  const jumpCid = (urlJump.cid || pendingJump?.cid || '').replace(/^comment-/, '');
  const jumpMine = !jumpCid && (urlJump.findMine || Boolean(pendingJump?.findMine));
  const jumpFloor = urlJump.floor || pendingJump?.floor || 0;
  const jumpMode = Boolean(jumpCid) || jumpMine || urlJump.jump;

  /** 把「这栋楼读到第几层」同步到列表读态（只进不退；进楼、翻页、刷新、离开都复用） */
  let lastSyncedSeen = -1;
  const syncTopicRead = (force = false): void => {
    if (jumpMode) return;
    const maxFloor = maxLoadedFloor();
    if (!force && maxFloor <= lastSyncedSeen) return;
    lastSyncedSeen = Math.max(lastSyncedSeen, maxFloor);
    markTopicRead(post.topicId, maxFloor);
  };
  syncTopicRead(true);

  const allImages = (): string[] => [...post.images, ...flatComments().flatMap((c) => c.images)];

  // ---------- 位置锚定与二分楼层探测（有序楼层数组 O(log N) 查找，避免滚动遍历全楼 DOM） ----------
  let commentFloorEls: HTMLElement[] = [];

  const findFirstVisibleFloorEl = (minBottom: number): HTMLElement | null => {
    const els =
      commentFloorEls.length > 0 && commentFloorEls[0]?.isConnected
        ? commentFloorEls
        : Array.from(wrap.querySelectorAll<HTMLElement>('.nu-comment[data-floor]'));
    const n = els.length;
    if (n === 0) return null;
    if (els[0]!.getBoundingClientRect().bottom > minBottom) return els[0]!;
    if (els[n - 1]!.getBoundingClientRect().bottom <= minBottom) return null;
    let lo = 1;
    let hi = n - 1;
    let ans = n - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      if (els[mid]!.getBoundingClientRect().bottom > minBottom) {
        ans = mid;
        hi = mid - 1;
      } else {
        lo = mid + 1;
      }
    }
    return els[ans] ?? null;
  };

  const captureAnchor = (): { floor: number; top: number } | null => {
    const el = findFirstVisibleFloorEl(4);
    if (!el) return null;
    return { floor: Number.parseInt(el.dataset['floor'] ?? '0', 10) || 0, top: el.getBoundingClientRect().top };
  };

  const restoreAnchor = (anchor: { floor: number; top: number } | null): void => {
    if (!anchor || anchor.floor <= 0) return;
    const el = wrap.querySelector<HTMLElement>(`.nu-comment[data-floor="${anchor.floor}"]`);
    if (!el) return;
    const delta = el.getBoundingClientRect().top - anchor.top;
    if (Math.abs(delta) >= 1) window.scrollBy(0, delta);
  };

  // ---------- 主楼互动挂件：填空答题 / 投票 ----------
  // 服务端只给壳，题目/答案/票数要登录态再拉；接口见 ceorl.ts
  const postEntities = post.entities ?? [];
  const quizStates = new Map<string, QuizState>();
  const pollStates = new Map<string, PollState>();
  const quizDraft = new Map<string, string>();
  const pollPicks = new Map<string, Set<string>>();
  const entityErrors = new Set<string>();
  const entityBusy = new Set<string>();
  const entityLoading = new Set<string>();

  const entityOf = (id: string) => postEntities.find((e) => e.id === id) ?? null;

  const percent = (part: number, total: number): string => (total > 0 ? ((part / total) * 100).toFixed(1) : '0.0');

  const quizCardHtml = (id: string): string => {
    const meta = entityOf(id);
    const state = quizStates.get(id);
    const baseTitle = escapeHtml(state?.title || meta?.title || '填空答题');
    if (entityLoading.has(id) && !state) {
      return `<div class="nu-entity"><div class="nu-entity-head">✏️ 填空答题</div><div class="nu-entity-title">${baseTitle}</div><div class="nu-entity-tip">正在读取…</div></div>`;
    }
    if (entityErrors.has(id) && !state) {
      return `<div class="nu-entity"><div class="nu-entity-head">✏️ 填空答题</div><div class="nu-entity-title">${baseTitle}</div>
        <button class="nu-act-btn" data-act="entity-retry" data-eid="${escapeHtml(id)}">读不到答案，点这里重试</button></div>`;
    }
    if (!state) {
      return `<div class="nu-entity"><div class="nu-entity-head">✏️ 填空答题</div><div class="nu-entity-title">${baseTitle}</div></div>`;
    }
    const answered = Boolean(state.postedAnswer);
    const verdict = quizVerdict(state);
    const verdictHtml = answered
      ? verdict === 'correct'
        ? '<span class="nu-entity-verdict ok">✔ 答对了</span>'
        : verdict === 'wrong'
          ? '<span class="nu-entity-verdict bad">✘ 答错了</span>'
          : ''
      : '';
    const answerRows = answered
      ? `<div class="nu-entity-row">我的答案：<b>${escapeHtml(state.postedAnswer)}</b>${verdictHtml}</div>
         ${
           state.correctAnswer
             ? `<div class="nu-entity-row">正确答案：<b>${escapeHtml(state.correctAnswer)}</b></div>`
             : state.hideCorrectAnswer
               ? '<div class="nu-entity-tip">楼主设置了不公开答案</div>'
               : ''
         }`
      : `<textarea class="nu-entity-input" data-entity-input="${escapeHtml(id)}" placeholder="填写后提交，提交就能看答案">${escapeHtml(
          quizDraft.get(id) ?? '',
        )}</textarea>
         <div class="nu-entity-actions">
           <button class="nu-primary" data-act="entity-submit" data-eid="${escapeHtml(id)}" ${
             entityBusy.has(id) ? 'disabled' : ''
           }>${entityBusy.has(id) ? '提交中…' : '提交并看答案'}</button>
           <span class="nu-entity-tip">${state.postedUserCount > 0 ? `${state.postedUserCount} 人参与` : ''}</span>
         </div>`;
    return `<div class="nu-entity">
      <div class="nu-entity-head">✏️ 填空答题${state.postedUserCount > 0 ? ` · ${state.postedUserCount} 人参与` : ''}</div>
      <div class="nu-entity-title">${escapeHtml(state.title || meta?.title || '')}</div>
      ${answerRows}
    </div>`;
  };

  const pollCardHtml = (id: string): string => {
    const meta = entityOf(id);
    const state = pollStates.get(id);
    const title = escapeHtml(state?.title || meta?.title || '投票');
    if (entityLoading.has(id) && !state) {
      return `<div class="nu-entity"><div class="nu-entity-head">🗳 投票</div><div class="nu-entity-title">${title}</div><div class="nu-entity-tip">正在读取…</div></div>`;
    }
    if (entityErrors.has(id) && !state) {
      return `<div class="nu-entity"><div class="nu-entity-head">🗳 投票</div><div class="nu-entity-title">${title}</div>
        <button class="nu-act-btn" data-act="entity-retry" data-eid="${escapeHtml(id)}">读不到投票，点这里重试</button></div>`;
    }
    if (!state || state.options.length === 0) {
      return `<div class="nu-entity"><div class="nu-entity-head">🗳 投票</div><div class="nu-entity-title">${title}</div></div>`;
    }
    const voted = state.options.some((o) => o.isVoted);
    const picks = pollPicks.get(id) ?? new Set<string>();
    const total = state.votedUserCount || state.options.reduce((sum, o) => sum + o.votedUserCount, 0);
    const mode = state.voteLimit === 1 ? 'radio' : 'checkbox';
    const rows = state.options
      .map((o) => {
        const mine = o.isVoted || picks.has(o.id);
        if (voted) {
          return `<div class="nu-poll-row ${mine ? 'mine' : ''}">
            <div class="nu-poll-bar" style="width:${percent(o.votedUserCount, total)}%"></div>
            <span class="nu-poll-label">${escapeHtml(o.title)}${mine ? ' ✓' : ''}${
              state.hasCorrectAnswer ? (o.isCorrect ? ' <i class="nu-entity-verdict ok">正确项</i>' : '') : ''
            }</span>
            <span class="nu-poll-num">${percent(o.votedUserCount, total)}% · ${o.votedUserCount}</span>
          </div>`;
        }
        return `<label class="nu-poll-row pick ${mine ? 'mine' : ''}">
          <input type="${mode}" name="poll-${escapeHtml(id)}" ${mine ? 'checked' : ''} data-poll-opt="${escapeHtml(
            id,
          )}" value="${escapeHtml(o.id)}" />
          <span class="nu-poll-label">${escapeHtml(o.title)}</span>
        </label>`;
      })
      .join('');
    const foot = voted
      ? `<div class="nu-entity-tip">已投票 · ${total} 人参与${state.voteLimit > 1 ? ` · 最多选 ${state.voteLimit} 项` : ''}</div>`
      : `<div class="nu-entity-actions">
           <button class="nu-primary" data-act="entity-vote" data-eid="${escapeHtml(id)}" ${
             picks.size === 0 || entityBusy.has(id) ? 'disabled' : ''
           }>${entityBusy.has(id) ? '提交中…' : picks.size > 0 ? `投这 ${picks.size} 项` : '选择后投票'}</button>
           <span class="nu-entity-tip">${state.voteLimit > 1 ? `最多选 ${state.voteLimit} 项` : '单选'}${
             total > 0 ? ` · ${total} 人参与` : ''
           }</span>
         </div>`;
    return `<div class="nu-entity">
      <div class="nu-entity-head">🗳 投票${total > 0 ? ` · ${total} 人参与` : ''}</div>
      <div class="nu-entity-title">${title}</div>
      ${rows}
      ${foot}
    </div>`;
  };

  const entityHtmlOf = (id: string): string => {
    const meta = entityOf(id);
    if (!meta) return '';
    return meta.type === 'question' ? quizCardHtml(id) : pollCardHtml(id);
  };

  const refreshEntity = (id: string): void => {
    const slot = wrap.querySelector<HTMLElement>(`[data-entity-slot="${id}"]`);
    if (!slot) return;
    const shouldAnchor = (window.scrollY || 0) > 10;
    const anchor = shouldAnchor ? captureAnchor() : null;
    slot.innerHTML = entityHtmlOf(id);
    if (anchor) restoreAnchor(anchor);
  };

  const loadEntity = (id: string): void => {
    const meta = entityOf(id);
    if (!meta) return;
    if (quizStates.has(id) || pollStates.has(id) || entityLoading.has(id)) return;
    entityLoading.add(id);
    refreshEntity(id);
    const done = (ok: boolean): void => {
      entityLoading.delete(id);
      if (!ok) entityErrors.add(id);
      else entityErrors.delete(id);
      refreshEntity(id);
    };
    if (meta.type === 'question') {
      void fetchQuiz(id, activeCk()).then((state) => {
        if (state) quizStates.set(id, state);
        done(Boolean(state));
      });
    } else {
      void fetchPoll(id, activeCk()).then((state) => {
        if (state) pollStates.set(id, state);
        done(Boolean(state));
      });
    }
  };

  /** 投票选项点击：单选只留一个，多选在上限内加减 */
  const togglePollPick = (id: string, optionId: string): void => {
    const state = pollStates.get(id);
    const picks = new Set(pollPicks.get(id) ?? []);
    if (picks.has(optionId)) picks.delete(optionId);
    else {
      const limit = state?.voteLimit ?? 1;
      if (limit === 1) picks.clear();
      else if (picks.size >= limit) {
        showMiniToast(shadow, `最多只能选 ${limit} 项`);
        return;
      }
      picks.add(optionId);
    }
    pollPicks.set(id, picks);
    refreshEntity(id);
  };

  const submitEntityAnswer = (id: string): void => {
    const answer = (quizDraft.get(id) ?? '').trim();
    if (!answer) {
      showMiniToast(shadow, '先填答案');
      return;
    }
    entityBusy.add(id);
    refreshEntity(id);
    void submitQuiz(id, answer, activeCk())
      .then((res) => {
        if (res.ok && res.state) {
          quizStates.set(id, res.state);
          quizDraft.delete(id);
          showMiniToast(shadow, quizVerdict(res.state) === 'correct' ? '答对了' : '已提交，答案在下面');
        } else {
          // 服务端说得比我们准：invalid_parameter / 需要登录 / …
          showMiniToast(shadow, `提交没成功：${res.reason || '稍后再试'}`);
        }
      })
      .finally(() => {
        entityBusy.delete(id);
        refreshEntity(id);
      });
  };

  const submitEntityVote = (id: string): void => {
    const picks = [...(pollPicks.get(id) ?? [])];
    if (picks.length === 0) return;
    entityBusy.add(id);
    refreshEntity(id);
    void submitPoll(id, picks, activeCk())
      .then((res) => {
        if (res.ok && res.state) {
          pollStates.set(id, res.state);
          pollPicks.delete(id);
          showMiniToast(shadow, '投票成功');
        } else {
          showMiniToast(shadow, `投票没成功：${res.reason || '稍后再试'}`);
        }
      })
      .finally(() => {
        entityBusy.delete(id);
        refreshEntity(id);
      });
  };

  // ---------- 刷新最新：底部手动按钮（楼内自动定时刷新已移除） ----------
  let lastRefreshAt = Date.now();
  let refreshingLatest = false;

  /** 只重抓**最后一页**并把新增楼层接在末尾（手动点一次刷一次） */
  const refreshLatest = async (): Promise<void> => {
    if (refreshingLatest) return;
    refreshingLatest = true;
    const anchor = captureAnchor();
    const refreshBtn = wrap.querySelector<HTMLButtonElement>('[data-act="refresh-latest"]');
    if (refreshBtn) {
      refreshBtn.disabled = true;
      refreshBtn.textContent = '刷新中…';
    }
    let lastStart = Math.max(0, (totalPages - 1) * pageSize);
    let added = 0;
    const epoch = cacheEpoch;
    const fetchedPages: Array<{ start: number; list: ParsedTopicComment[] }> = [];
    try {
      /** 把某一页的最新内容拉回来并替换，返回新增条数 */
      const mergePage = async (start: number): Promise<number> => {
        const fresh = await fetchPage(start);
        const before = pages.get(start) ?? [];
        if (fresh.length === 0) return 0;
        const seen = new Set(before.map((c) => c.cid));
        const gains = fresh.filter((c) => !seen.has(c.cid)).length;
        setPage(start, fresh);
        fetchedPages.push({ start, list: fresh });
        return gains;
      };

      // 先补齐缓存里「已经不再是末页、却还停留在旧末页条数（< pageSize）」的残页
      const staleShortStarts = sortedStarts().filter(
        (s) => s < lastStart && (pages.get(s)?.length ?? 0) < pageSize,
      );
      for (const s of staleShortStarts) {
        try {
          added += await mergePage(s);
        } catch {
          // 旧残页补抓失败不应阻断主末页刷新
        }
      }

      added += await mergePage(lastStart);
      // 回复把最后一页撑满时会多出新的一页：那才是最新的，再抓一次
      const newLastStart = Math.max(0, (totalPages - 1) * pageSize);
      if (newLastStart !== lastStart) {
        // 如果刚才的 lastStart 还没满 pageSize，也再补一次，避免跨页瞬间漏掉中间楼层
        if ((pages.get(lastStart)?.length ?? 0) < pageSize) {
          added += await mergePage(lastStart);
        }
        added += await mergePage(newLastStart);
        lastStart = newLastStart;
      }
      syncTopicRead();
      showMiniToast(shadow, added > 0 ? `新增 ${added} 层` : '没有新回复');
    } catch (err) {
      showMiniToast(shadow, `刷新失败：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      persistFetchedPages(fetchedPages, epoch);
      refreshingLatest = false;
      lastRefreshAt = Date.now();
      paint();
      restoreAnchor(anchor);
    }
  };

  /**
   * 正文块：超过 300 字先折起来（CSS 高度截断 + 渐隐），按钮展开。
   * key 用 'post' 或楼层 cid，展开状态记在 expandedTexts 里，翻页/重绘都不丢。
   */
  const bodyBlock = (
    key: string,
    html: string,
    cls: 'nu-rich' | 'nu-comment-body',
    extra = '',
    knownText?: string,
  ): string => {
    const text = knownText ?? plainTextOf(html);
    const long = text.length > COLLAPSE_CHARS;
    const open = expandedTexts.has(key);
    const clamp = long && !open ? ' nu-clamp' : '';
    const body =
      cls === 'nu-rich'
        ? `<div class="nu-rich${clamp}" data-role="op-content"${extra}>${html || '<p class="nu-sub">（无正文内容）</p>'}</div>`
        : `<div class="nu-comment-body${clamp}" data-role="comment-body" data-cid="${escapeHtml(key)}"${extra}>${html}</div>`;
    const btn = long
      ? `<button class="nu-expand" data-act="expand-text" data-key="${escapeHtml(key)}">${
          open ? '收起' : `展开全文（约 ${text.length} 字）`
        }</button>`
      : '';
    return body + btn;
  };

  /** 楼内搜索：常驻一行（输入 + 搜索），结果直接列在下面，不再藏在抽屉里 */
  let searchQuery = '';
  let searchOpen = false;
  let searchHits: ParsedTopicComment[] = [];

  const runSearch = (): void => {
    const terms = splitSearchTerms(searchQuery);
    if (terms.length === 0) {
      searchHits = [];
      searchOpen = false;
      paint();
      return;
    }
    searchHits = flatComments()
      .filter((c) => matchesTopicSearch(c, commentTextOf(c), terms))
      .slice(0, 60);
    searchOpen = true;
    paint();
  };

  const jumpToSearchHit = (cid: string): void => {
    searchOpen = false;
    // 搜索结果来自全楼，命中可能被当前筛选（只看楼主/只看TA 等）隐藏：先恢复全楼再定位
    if (filter !== 'all' && flatComments().some((c) => c.cid === cid)) {
      filter = 'all';
      showMiniToast(shadow, '已恢复全楼以显示该楼层');
    }
    paint();
    const raf =
      window.requestAnimationFrame ?? ((cb: FrameRequestCallback) => window.setTimeout(cb, 16));
    raf(() => {
      const el = wrap.querySelector<HTMLElement>(`.nu-comment[data-cid="${cid}"]`);
      if (!el) return;
      scrollToEl(el, { block: 'center' });
      el.classList.add('nu-cid-focus');
      window.setTimeout(() => el.classList.remove('nu-cid-focus'), 1800);
    });
  };

  /** 本楼水王榜：随 pagesRev 缓存计算（楼没读完时是「截至目前」） */
  let waterRank = getFlatState().waterRank;

  const waterBadge = (c: ParsedTopicComment): string => {
    const hit = waterEntryOf(waterRank, c);
    if (!hit) return '';
    const cls = hit.rank === 1 ? 'gold' : hit.rank === 2 ? 'silver' : 'bronze';
    return `<i class="nu-water-badge ${cls}" title="${WATER_TITLES[hit.rank]} · 本楼 ${hit.count} 条回复">${
      WATER_MEDALS[hit.rank]
    }${hit.rank === 1 ? ' 水王' : ''} ${hit.count}</i>`;
  };

  const opTextPlain = plainTextOf(post.contentHtml);
  let topicShellMounted = false;
  let lastOpBodySig = '';
  let lastTopEdgeHtml = '';
  let lastBottomEdgeHtml = '';
  let lastSearchPanelHtml = '';
  let lastFilterBarHtml = '';

  const computeCommentSig = (c: ParsedTopicComment, byCid: Map<string, ParsedTopicComment>): string => {
    const mine = myUid && c.authorId === myUid ? 1 : 0;
    const w = waterEntryOf(waterRank, c);
    const wKey = w ? `${w.rank}.${w.count}` : '';
    const fold = c.isFolded ? (foldedCollapsed.has(c.cid) ? 2 : 1) : 0;
    const exp = expandedTexts.has(c.cid) ? 1 : 0;
    const qExp = quoteExpanded.has(c.cid) ? 1 : 0;
    const qHas = c.quoteCid && byCid.has(c.quoteCid) ? 1 : 0;
    return `${c.floor}|${mine}|${wKey}|${c.isLiked ? 1 : 0}|${c.likes}|${fold}|${exp}|${qExp}|${qHas}|${c.contentHtml.length}`;
  };

  const syncCommentCardSig = (cid: string): void => {
    const c = commentByCid(cid);
    if (!c) return;
    const card = Array.from(wrap.querySelectorAll<HTMLElement>('.nu-comment[data-cid]')).find(
      (el) => el.dataset['cid'] === cid,
    );
    if (card) card.dataset['rowSig'] = computeCommentSig(c, getFlatState().byCid);
  };

  const paint = (): void => {
    if (destroyed) return;
    const ownerDoc = wrap.ownerDocument;
    if (!ownerDoc) return;
    syncPageBackdrop(themeName);
    const flatState = getFlatState();
    const flatAll = flatState.flat;
    const byCid = flatState.byCid;
    waterRank = flatState.waterRank;
    wrap.dataset['fontSize'] = fontScale;
    wrap.dataset['theme'] = themeName;
    wrap.classList.toggle('dark', themeIsDark(themeName));
    const flat = flatAll;
    let view = flat;
    if (filter === 'op') {
      view = flat.filter((c) => c.isOp);
    } else if (filter === 'mine') {
      view = flat.filter((c) => Boolean(myUid) && c.authorId === myUid);
    } else if (filter === 'images') {
      view = flat.filter((c) => c.images.length > 0);
    } else if (filter === 'hot') {
      view = flat.filter((c) => c.likes >= HOT_LIKE_MIN).sort((a, b) => b.likes - a.likes || a.floor - b.floor);
    } else if (typeof filter === 'object' && filter.kind === 'author') {
      const targetKey = filter.authorKey;
      view = flat.filter((c) => speakerKeyOf(c) === targetKey);
    }

    // 「全部 + 正序」时按页铺开，中间缺页就明确标出缺口，绝不拿相邻页冒充
    const rowList: Array<
      | { kind: 'comment'; comment: ParsedTopicComment }
      | { kind: 'gap'; start: number }
      | { kind: 'short'; start: number; loaded: number; missing: number }
      | { kind: 'unread' }
    > = [];
    let unreadMarked = false;
    if (filter === 'all') {
      let prevStart: number | null = null;
      for (const start of flatState.starts) {
        if (prevStart !== null && start - prevStart > pageSize) {
          for (let gap = prevStart + pageSize; gap < start; gap += pageSize) {
            rowList.push({ kind: 'gap', start: gap });
          }
        }
        const list = pages.get(start) ?? [];
        for (const c of list) {
          if (!unreadMarked && readFloorMark > 0 && c.floor === readFloorMark + 1) {
            rowList.push({ kind: 'unread' });
            unreadMarked = true;
          }
          rowList.push({ kind: 'comment', comment: c });
        }
        const isLastLoadedPage = start + pageSize >= totalPages * pageSize;
        if (!isLastLoadedPage && list.length > 0 && list.length < pageSize) {
          rowList.push({ kind: 'short', start, loaded: list.length, missing: pageSize - list.length });
        }
        prevStart = start;
      }
    } else {
      for (const c of view) rowList.push({ kind: 'comment', comment: c });
    }

    const cachedStarts = flatState.starts;
    const pageStartsAll = (): number[] => {
      const out: number[] = [];
      for (let s = 0; s < totalPages * pageSize; s += pageSize) out.push(s);
      return out;
    };
    const missingStarts = pageStartsAll().filter((s) => !pages.has(s));
    const fullyLoaded = missingStarts.length === 0;
    const olderMissing = missingStarts.filter((s) => s < (cachedStarts[0] ?? 0));
    const prevPageNo = Math.max(1, minStart() / pageSize);
    const nextPageNo = Math.floor(maxStart() / pageSize) + 2;

    const quoteHtml = (c: ParsedTopicComment): string => {
      const quoted = c.quoteCid ? byCid.get(c.quoteCid) : undefined;
      const rawText = quoted ? commentTextOf(quoted) : c.quoteText || '';
      const images = quoted?.images?.length ? quoted.images : [];
      if (!rawText && images.length === 0) return '';
      const author = c.quoteAuthor || (quoted?.authorName ?? '');
      const showAuthor = Boolean(author) && Boolean(rawText);
      const key = c.cid;
      const long = rawText.length > 50;
      const open = quoteExpanded.has(key);
      const shown = !long || open ? rawText : `${rawText.slice(0, 50)}…`;
      const thumbs = images
        .slice(0, 3)
        .map(
          (img) =>
            `<img class="nu-quote-thumb" src="${escapeHtml(img)}" data-da-img="${escapeHtml(img)}" alt="" loading="lazy" decoding="async" />`,
        )
        .join('');
      return `<div class="nu-quote" data-act="jump-quote" data-qauthor="${escapeHtml(author)}" data-qcid="${escapeHtml(
        c.quoteCid ?? '',
      )}" data-qtext="${escapeHtml(rawText.slice(0, 24))}">
        <div class="nu-quote-text">${showAuthor ? `<strong>${escapeHtml(author)}：</strong>` : ''}${escapeHtml(shown)}${
          long
            ? `<button class="nu-quote-more" data-act="quote-more" data-qkey="${escapeHtml(key)}">${open ? '收起' : '展开'}</button>`
            : ''
        }</div>
        ${thumbs ? `<div class="nu-quote-thumbs">${thumbs}</div>` : ''}
      </div>`;
    };

    const commentHtml = (c: ParsedTopicComment): string => `
          <div class="nu-comment${myUid && c.authorId === myUid ? ' mine' : ''}" data-cid="${escapeHtml(
            c.cid,
          )}" data-floor="${c.floor}">
            <div class="nu-author-row" style="margin-bottom:3px">
              ${c.authorAvatar ? `<img class="nu-avatar sm" src="${escapeHtml(c.authorAvatar)}" alt="" loading="lazy" decoding="async" />` : '<div class="nu-avatar sm"></div>'}
              <div class="nu-author-meta">
                <span class="nu-author-name">${escapeHtml(c.authorName)}${c.isOp ? ' <i class="nu-op-badge">楼主</i>' : ''}${
                  myUid && c.authorId === myUid ? '<i class="nu-me-badge">我</i>' : ''
                }${waterBadge(c)}</span>
                <span class="nu-sub">${escapeHtml(c.createdAt)}${c.ipLocation ? ` · ${escapeHtml(c.ipLocation)}` : ''}</span>
              </div>
              <div class="nu-row-actions">
                <button class="nu-act-btn ${c.isLiked ? 'on' : ''}" data-act="vote-comment" data-cid="${escapeHtml(c.cid)}" title="点赞">
                  👍${c.likes > 0 ? ` ${c.likes}` : ''}
                </button>
                <button class="nu-act-btn" data-act="reply-comment" data-cid="${escapeHtml(c.cid)}" title="回复这一楼">💬</button>
                <span class="nu-floor-num">#${c.floor}</span>
              </div>
            </div>
            ${quoteHtml(c)}
            ${
              c.isFolded
                ? `<div class="nu-folded-tip" data-act="unfold" data-cid="${escapeHtml(c.cid)}">${
                    foldedCollapsed.has(c.cid) ? '豆瓣把这条折叠了 · 点击展开' : '豆瓣折叠了这条（内容照常显示） · 点击收起'
                  }</div>`
                : ''
            }
            ${bodyBlock(
              c.cid,
              c.contentHtml,
              'nu-comment-body',
              c.isFolded && foldedCollapsed.has(c.cid) ? ' style="display:none"' : '',
              commentTextOf(c),
            )}
          </div>`;

    if (!topicShellMounted) {
      topicShellMounted = true;
      lastOpBodySig = expandedTexts.has('post') ? '1' : '0';
      lastTopEdgeHtml = '';
      lastBottomEdgeHtml = '';
      lastSearchPanelHtml = '';
      lastFilterBarHtml = '';
      wrap.innerHTML = `
        <div class="nu-topic-sticky">
          ${jumpMode ? '<div class="nu-jump-hint">定位查看中 · 这次进楼不记阅读进度</div>' : ''}
          <div class="nu-sticky nu-topic-bar">
            ${
              (typeof __DA_READER_ONLY__ !== 'undefined' && __DA_READER_ONLY__ === true) || Boolean((window as unknown as { __DA_READER_ONLY__?: boolean }).__DA_READER_ONLY__)
                ? '<button class="nu-chip ai" data-act="stats">📊 统计</button>'
                : '<button class="nu-chip ai" data-act="ai">AI 总结</button>'
            }
            <span data-role="page-chip-slot">${
              totalPages > 1
                ? `<button class="nu-chip nu-page-chip" data-act="page-pick">第 1/${totalPages} 页</button>`
                : ''
            }</span>
            <button class="nu-chip" data-act="share" title="分享这一楼">↗ 分享</button>
            <button class="nu-chip" data-act="font-size" title="正文字号：点开选小 / 中 / 大">Aa ${FONT_LABELS[fontScale]}</button>
            <button class="nu-chip" data-act="theme" title="主题：明暗与多种配色">🎨</button>
            <button class="nu-chip" data-act="more" title="更多：统计 / 图墙 / 筛选 / 导出">⋯</button>
          </div>
        </div>

        <div class="nu-search-inline">
          <input class="nu-search-input" data-role="inline-search" value="${escapeHtml(
            searchQuery,
          )}" placeholder="搜索本楼（空格多词，搜作者/正文 · 已载 ${flat.length} 层）" />
          <button class="nu-chip" data-act="search-run">搜索</button>
          <button class="nu-chip" data-act="search-close" ${searchOpen ? '' : 'hidden'}>收起</button>
        </div>
        <div data-role="search-panel-slot"></div>

        <article class="nu-card">
          ${post.groupName ? `<a class="nu-group-link" href="${escapeHtml(post.groupUrl)}">${escapeHtml(post.groupName)} ›</a>` : ''}
          <h1 class="nu-topic-title">${escapeHtml(post.title)}</h1>
          <div class="nu-author-row">
            ${post.authorAvatar ? `<img class="nu-avatar" src="${escapeHtml(post.authorAvatar)}" alt="" loading="lazy" decoding="async" />` : '<div class="nu-avatar"></div>'}
            <div class="nu-author-meta">
              <span class="nu-author-name">${escapeHtml(post.authorName)} <i class="nu-op-badge">楼主</i></span>
              <span class="nu-sub">${escapeHtml(post.createTime)}${post.ipLocation ? ` · ${escapeHtml(post.ipLocation)}` : ''}</span>
            </div>
          </div>
          <div data-role="op-body-slot">${bodyBlock('post', post.contentHtml, 'nu-rich', '', opTextPlain)}</div>
          ${postEntities
            .map(
              (e) =>
                `<div class="nu-entity-slot" data-entity-slot="${escapeHtml(e.id)}">${entityHtmlOf(e.id)}</div>`,
            )
            .join('')}
        </article>

        <div data-role="top-edge-slot"></div>
        <div data-role="filter-bar-slot"></div>

        <div class="nu-resume-bar" hidden>
          <span data-role="resume-text"></span>
          <button class="nu-act-btn" data-act="resume-top">回到顶部</button>
          <button class="nu-act-btn" data-act="resume-hide">✕</button>
        </div>

        <div class="nu-comment-list" data-role="comments-box"></div>

        <div class="nu-refresh-row">
          <button class="nu-act-btn nu-refresh-btn" data-act="refresh-latest" ${refreshingLatest ? 'disabled' : ''}>${
            refreshingLatest ? '刷新中…' : '↻ 刷新最新'
          }</button>
          <span class="nu-sub" data-role="refreshed-at">${escapeHtml(formatSince(lastRefreshAt, Date.now()))}</span>
        </div>

        <div data-role="bottom-edge-slot"></div>

        <button class="nu-jump-latest" data-act="jump-latest" hidden>↓ 最新</button>

        <div class="nu-bottom-bar">
          <button class="nu-fake-input" data-act="open-reply">${post.canReply ? '写点什么…' : '登录后可回帖'}</button>
          <button class="nu-bar-btn ${post.isLiked ? 'on' : ''}" data-act="like-post">👍 ${post.likeCount || '赞'}</button>
          <button class="nu-bar-btn ${post.isCollected ? 'on' : ''}" data-act="fav-post">${post.isCollected ? '⭐ 已藏' : '☆ 收藏'}</button>
        </div>
      `;
    } else {
      const fontBtn = wrap.querySelector<HTMLElement>('[data-act="font-size"]');
      if (fontBtn) fontBtn.textContent = `Aa ${FONT_LABELS[fontScale]}`;

      const searchInput = wrap.querySelector<HTMLInputElement>('[data-role="inline-search"]');
      if (searchInput) {
        const nextPh = `搜索本楼（空格多词，搜作者/正文 · 已载 ${flat.length} 层）`;
        if (searchInput.placeholder !== nextPh) searchInput.placeholder = nextPh;
        if (shadow.activeElement !== searchInput && searchInput.value !== searchQuery) {
          searchInput.value = searchQuery;
        }
      }
      const searchCloseBtn = wrap.querySelector<HTMLElement>('[data-act="search-close"]');
      if (searchCloseBtn) searchCloseBtn.hidden = !searchOpen;

      const nextOpSig = expandedTexts.has('post') ? '1' : '0';
      if (nextOpSig !== lastOpBodySig) {
        lastOpBodySig = nextOpSig;
        const opSlot = wrap.querySelector<HTMLElement>('[data-role="op-body-slot"]');
        if (opSlot) opSlot.innerHTML = bodyBlock('post', post.contentHtml, 'nu-rich', '', opTextPlain);
      }

      const refreshBtn = wrap.querySelector<HTMLButtonElement>('[data-act="refresh-latest"]');
      if (refreshBtn) {
        refreshBtn.disabled = refreshingLatest;
        refreshBtn.textContent = refreshingLatest ? '刷新中…' : '↻ 刷新最新';
      }
      const refreshedAtEl = wrap.querySelector<HTMLElement>('[data-role="refreshed-at"]');
      if (refreshedAtEl) refreshedAtEl.textContent = formatSince(lastRefreshAt, Date.now());

      const likeBtn = wrap.querySelector<HTMLElement>('[data-act="like-post"]');
      if (likeBtn) {
        likeBtn.classList.toggle('on', post.isLiked);
        likeBtn.textContent = `👍 ${post.likeCount || '赞'}`;
      }
      const favBtn = wrap.querySelector<HTMLElement>('[data-act="fav-post"]');
      if (favBtn) favBtn.textContent = post.isCollected ? '⭐ 已藏' : '☆ 收藏';
    }

    const searchPanelHtml = searchOpen
      ? `<div class="nu-search-panel">${
          searchHits.length === 0
            ? `<span class="nu-sub">已加载的 ${flat.length} 层里没找到「${escapeHtml(searchQuery.trim())}」</span>`
            : searchHits
                .map(
                  (c) => `<button class="nu-search-hit" data-act="search-hit" data-cid="${escapeHtml(c.cid)}">
                    <span class="nu-search-floor">#${c.floor}</span>
                    <span class="nu-search-text">${highlightSearchText(c.authorName, searchQuery)}：${highlightSearchText(
                      commentTextOf(c).slice(0, 64),
                      searchQuery,
                    )}</span>
                  </button>`,
                )
                .join('')
        }</div>`
      : '';
    if (searchPanelHtml !== lastSearchPanelHtml) {
      lastSearchPanelHtml = searchPanelHtml;
      const searchSlot = wrap.querySelector<HTMLElement>('[data-role="search-panel-slot"]');
      if (searchSlot) searchSlot.innerHTML = searchPanelHtml;
    }

    const filterLabel =
      filter === 'all'
        ? ''
        : filter === 'op'
          ? '只看楼主'
          : filter === 'mine'
            ? '只看我'
            : filter === 'images'
              ? '只看含图楼层'
              : filter === 'hot'
                ? '只看高赞（按赞数排序）'
                : `只看 ${filter.authorName}`;
    const filterBarHtml = filterLabel
      ? `<div class="nu-filter-bar">
          <span>正在筛选：<strong>${escapeHtml(filterLabel)}</strong>（共 ${view.length} 层）</span>
          <button class="nu-act-btn" data-act="f-all">恢复全楼</button>
        </div>`
      : '';
    if (filterBarHtml !== lastFilterBarHtml) {
      lastFilterBarHtml = filterBarHtml;
      const fSlot = wrap.querySelector<HTMLElement>('[data-role="filter-bar-slot"]');
      if (fSlot) fSlot.innerHTML = filterBarHtml;
    }

    const topEdgeHtml = hasPrevPage()
      ? `<button class="nu-page-edge" data-act="load-prev" ${loadingPrev ? 'disabled' : ''}>${
          loadingPrev ? '正在加载上一页…' : `↑ 加载第 ${prevPageNo} 页（也可在页面顶部下拉）`
        }</button>`
      : '<div class="nu-page-edge done">已是第 1 页</div>';
    if (topEdgeHtml !== lastTopEdgeHtml) {
      lastTopEdgeHtml = topEdgeHtml;
      const topSlot = wrap.querySelector<HTMLElement>('[data-role="top-edge-slot"]');
      if (topSlot) topSlot.innerHTML = topEdgeHtml;
    }

    const bottomEdgeHtml = fullyLoaded
      ? `<div class="nu-page-edge done">已缓存全部 ${totalPages} 页（${flat.length} 层）· 可无缝上下滚动</div>`
      : hasNextPage()
        ? `<button class="nu-page-edge" data-act="load-more" ${loadingNext ? 'disabled' : ''}>${
            loadingNext ? '正在加载下一页…' : `↓ 加载第 ${nextPageNo} 页（缓存 ${cachedStarts.length}/${totalPages} 页）`
          }</button>`
        : olderMissing.length > 0
          ? `<div class="nu-page-edge done">已缓存 ${cachedStarts.length}/${totalPages} 页（${flat.length} 层）</div>
             <button class="nu-page-edge" data-act="load-gap" data-start="${olderMissing[olderMissing.length - 1]}">↑ 前面还有 ${
               olderMissing.length
             } 页没缓存 · 补第 ${Math.floor((olderMissing[olderMissing.length - 1] ?? 0) / pageSize) + 1} 页</button>`
          : `<div class="nu-page-edge done">已缓存 ${cachedStarts.length}/${totalPages} 页（${flat.length} 层）</div>`;
    if (bottomEdgeHtml !== lastBottomEdgeHtml) {
      lastBottomEdgeHtml = bottomEdgeHtml;
      const bottomSlot = wrap.querySelector<HTMLElement>('[data-role="bottom-edge-slot"]');
      if (bottomSlot) bottomSlot.innerHTML = bottomEdgeHtml;
    }

    // 增量调和楼层 DOM：未变楼层 100% 原地保留（不丢图片解码与布局缓存），仅插入/更新变化节点
    const commentsBox = wrap.querySelector<HTMLElement>('[data-role="comments-box"]');
    if (commentsBox) {
      const existingByKey = new Map<string, HTMLElement>();
      for (const child of Array.from(commentsBox.children)) {
        const el = child as HTMLElement;
        const k = el.dataset['rowKey'];
        if (k) existingByKey.set(k, el);
      }

      const desired: Array<{ key: string; sig: string; render: () => string }> =
        rowList.length === 0
          ? [
              {
                key: '__empty__',
                sig: '1',
                render: () =>
                  '<div class="nu-card" style="text-align:center;color:var(--nu-muted)">当前筛选下没有楼层</div>',
              },
            ]
          : rowList.map((row) => {
              if (row.kind === 'gap') {
                return {
                  key: `gap:${row.start}`,
                  sig: `${pageSize}`,
                  render: () =>
                    `<button class="nu-page-edge gap" data-act="load-gap" data-start="${row.start}">第 ${
                      Math.floor(row.start / pageSize) + 1
                    } 页还没缓存 · 点这里补上</button>`,
                };
              }
              if (row.kind === 'unread') {
                return {
                  key: 'unread',
                  sig: '1',
                  render: () => '<div class="nu-unread-line">↑ 上次看到这里</div>',
                };
              }
              if (row.kind === 'short') {
                const pageNo = Math.floor(row.start / pageSize) + 1;
                const verified = verifiedPages.has(row.start);
                const reloading = reloadingPages.has(row.start);
                return {
                  key: `short:${row.start}`,
                  sig: `${row.loaded}|${row.missing}|${verified ? 1 : 0}|${reloading ? 1 : 0}`,
                  render: () => {
                    const text = reloading
                      ? `正在补全第 ${pageNo} 页（当前 ${row.loaded}/${pageSize} 条）…`
                      : verified
                        ? `本页少了 ${row.missing} 条 · 豆瓣那边已删除或隐藏（所以楼层号会跳）· 点击重试`
                        : `第 ${pageNo} 页旧缓存仅 ${row.loaded}/${pageSize} 条（可能还有新楼未拉取）· 点击补全本页`;
                    return `<button class="nu-page-short" data-act="reload-page" data-start="${row.start}" ${
                      reloading ? 'disabled' : ''
                    }>${text}</button>`;
                  },
                };
              }
              const c = row.comment;
              return {
                key: `c:${c.cid}`,
                sig: computeCommentSig(c, byCid),
                render: () => commentHtml(c),
              };
            });

      const kept = new Set<string>();
      const tpl = ownerDoc.createElement('template');
      let cursor: ChildNode | null = commentsBox.firstChild;

      for (const item of desired) {
        kept.add(item.key);
        const existing = existingByKey.get(item.key);
        if (existing && existing.dataset['rowSig'] === item.sig && existing.parentElement === commentsBox) {
          if (existing === cursor) {
            cursor = existing.nextSibling;
          } else {
            commentsBox.insertBefore(existing, cursor);
          }
          continue;
        }
        tpl.innerHTML = item.render().trim();
        const freshEl = tpl.content.firstElementChild as HTMLElement;
        freshEl.dataset['rowKey'] = item.key;
        freshEl.dataset['rowSig'] = item.sig;
        if (existing && existing.parentElement === commentsBox) {
          if (existing === cursor) {
            commentsBox.replaceChild(freshEl, existing);
            cursor = freshEl.nextSibling;
          } else {
            existing.remove();
            commentsBox.insertBefore(freshEl, cursor);
          }
        } else {
          commentsBox.insertBefore(freshEl, cursor);
        }
      }

      for (const [k, el] of existingByKey) {
        if (!kept.has(k) && el.parentElement === commentsBox) {
          el.remove();
        }
      }

      commentFloorEls = Array.from(commentsBox.querySelectorAll<HTMLElement>('.nu-comment[data-floor]'));
    }

    const pageChipSlot = wrap.querySelector<HTMLElement>('[data-role="page-chip-slot"]');
    if (pageChipSlot) {
      if (totalPages > 1) {
        const existingChip = pageChipSlot.querySelector<HTMLElement>('[data-act="page-pick"]');
        const label = `第 ${visiblePageNo()}/${totalPages} 页`;
        if (existingChip) {
          if (existingChip.textContent !== label) existingChip.textContent = label;
        } else {
          pageChipSlot.innerHTML = `<button class="nu-chip nu-page-chip" data-act="page-pick">${label}</button>`;
        }
      } else if (pageChipSlot.innerHTML !== '') {
        pageChipSlot.innerHTML = '';
      }
    }

    syncJumpLatest();
  };

  // ---------- 抓页 ----------
  const pageUrlOf = (start: number): string => {
    const u = new URL(post.url);
    // 翻页发给豆瓣的 URL 必须干净：剥离一切客户端定位参数与 hash
    u.hash = '';
    u.searchParams.delete('da_cid');
    u.searchParams.delete('da_find_mine');
    u.searchParams.delete('da_floor');
    u.searchParams.delete('da_jump');
    // 容错：若原始 URL 带有豆瓣双问号（?_spm_id=xxx?start=0），把 _spm_id 里的残余问号截干净
    const rawSpm = u.searchParams.get('_spm_id');
    if (rawSpm && rawSpm.includes('?')) u.searchParams.set('_spm_id', rawSpm.split('?')[0]!);
    if (start > 0) u.searchParams.set('start', String(start));
    else u.searchParams.delete('start');
    return u.toString();
  };

  const pageCacheInput = (start: number, list: ParsedTopicComment[]) => ({
    topicId: post.topicId,
    url: post.url,
    title: post.title,
    pageSize,
    totalPages,
    start,
    comments: list,
  });

  /** 批量/单页写缓存：卸载后、删过缓存后、或跨越了删缓存代次的结果一律不落盘 */
  const persistFetchedPages = (
    entries: Array<{ start: number; list: ParsedTopicComment[] }>,
    epoch = cacheEpoch,
  ): void => {
    if (destroyed || cacheCleared || epoch !== cacheEpoch) return;
    const inputs = entries.filter((e) => e.list.length > 0).map((e) => pageCacheInput(e.start, e.list));
    if (inputs.length === 0) return;
    if (inputs.length === 1) writeCachedTopicPage(inputs[0]!);
    else writeCachedTopicPages(inputs);
  };

  const sameComments = (a: ParsedTopicComment[], b: ParsedTopicComment[]): boolean =>
    a.length === b.length &&
    a.every(
      (c, i) =>
        c.cid === b[i]?.cid &&
        c.floor === b[i]?.floor &&
        c.contentHtml === b[i]?.contentHtml &&
        c.likes === b[i]?.likes &&
        c.authorId === b[i]?.authorId,
    );

  const pageRequests = new Map<number, Promise<ParsedTopicComment[]>>();
  const fetchPageOnce = async (start: number): Promise<ParsedTopicComment[]> => {
    if (destroyed) throw new Error('页面已卸载');
    const url = pageUrlOf(start);
    const resp = await fetch(url, { credentials: 'include' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const html = await resp.text();
    const finalUrl = resp.url || url;
    // 会话过期时豆瓣会 200 返回登录页 HTML，不能当成「这一页 0 层」
    if (
      /accounts\.douban\.com|\/passport\/login/i.test(finalUrl) ||
      /<title[^>]*>\s*(?:登录豆瓣|豆瓣\s*-\s*登录)/i.test(html)
    ) {
      throw new Error('登录状态已失效，请重新登录');
    }
    const doc = parseHtml(html);
    // 防止异常页/无权限页把 totalPages 覆写成 1 并污染 emptyPages
    const hasTopicDom = Boolean(doc.querySelector('.topic-content, .topic-doc, #comments, ul.topic-reply'));
    if (!hasTopicDom) {
      if (/没有访问权限|无权限查看|你没有权限访问/.test(html)) {
        throw new Error('当前页面无权限访问');
      }
      throw new Error('未能读取到帖子楼层');
    }
    const list = parseCommentsFromDoc(doc, start, post.authorId, post.authorName, url);
    const pag = readTopicPagination(doc, url);
    if (Number.isFinite(pag.totalPages) && pag.totalPages > 0) totalPages = pag.totalPages;
    verifiedPages.add(start);
    if (list.length > 0) emptyPages.delete(start);
    else emptyPages.add(start);
    return list;
  };

  /** 同一页并发请求合并成一次网络抓取；不同入口（刷新/补页/缓存全楼）共享结果 */
  const fetchPage = (start: number): Promise<ParsedTopicComment[]> => {
    const pending = pageRequests.get(start);
    if (pending) return pending;
    const req = fetchPageOnce(start);
    pageRequests.set(start, req);
    const clear = (): void => {
      if (pageRequests.get(start) === req) pageRequests.delete(start);
    };
    req.then(clear, clear);
    return req;
  };

  /** 找出缓存中「已不再是末页、条数不足一整页、且本轮尚未向豆瓣核实过」的残页 */
  const shortUnverifiedStarts = (): number[] =>
    sortedStarts().filter(
      (s) =>
        s + pageSize < totalPages * pageSize &&
        (pages.get(s)?.length ?? 0) > 0 &&
        (pages.get(s)?.length ?? 0) < pageSize &&
        !verifiedPages.has(s),
    );

  /** 重新拉取某一页并落盘（用于自动补全旧缓存残页，或用户点击残页条手动重试） */
  const reloadShortPage = async (
    start: number,
    manual = false,
    batch?: Array<{ start: number; list: ParsedTopicComment[] }>,
  ): Promise<boolean> => {
    if (start < 0 || reloadingPages.has(start)) return false;
    reloadingPages.add(start);
    const pageNo = Math.floor(start / pageSize) + 1;
    if (manual) paint();
    let changed = false;
    const epoch = cacheEpoch;
    try {
      const before = pages.get(start) ?? [];
      const fresh = await fetchPage(start);
      if (fresh.length > 0) {
        const sameShape = sameComments(before, fresh);
        if (batch) batch.push({ start, list: fresh });
        else persistFetchedPages([{ start, list: fresh }], epoch);
        if (!sameShape) {
          setPage(start, fresh);
          syncTopicRead();
          changed = true;
        }
        if (manual) {
          showMiniToast(
            shadow,
            fresh.length > before.length
              ? `第 ${pageNo} 页已补全（${before.length} → ${fresh.length} 条）`
              : `第 ${pageNo} 页共 ${fresh.length} 条（已与豆瓣同步）`,
          );
        }
      } else if (manual) {
        showMiniToast(shadow, `第 ${pageNo} 页暂未拉到新数据，请稍后再试`);
      }
    } catch {
      if (manual) showMiniToast(shadow, `重新拉取第 ${pageNo} 页失败，请稍后再试`);
    } finally {
      reloadingPages.delete(start);
      const anchor = captureAnchor();
      paint();
      restoreAnchor(anchor);
    }
    return changed;
  };

  const loadPageAt = async (start: number, dir: 'next' | 'prev'): Promise<boolean> => {
    if (start < 0 || pages.has(start)) return false;
    if (emptyPages.has(start)) {
      showMiniToast(shadow, '这一页没有楼层了');
      return false;
    }
    if (dir === 'prev') {
      if (loadingPrev) return false;
      loadingPrev = true;
    } else {
      if (loadingNext) return false;
      loadingNext = true;
    }
    // 往上加载：先记住用户当前看到的那一层，插入后原样停在那里
    const anchor = dir === 'prev' ? captureAnchor() : null;
    if (dir === 'prev') {
      syncPullHint(0, false);
      const prevBtn = wrap.querySelector<HTMLButtonElement>('[data-act="load-prev"]');
      if (prevBtn) {
        prevBtn.disabled = true;
        prevBtn.textContent = '正在加载上一页…';
        // 直接改了按钮 DOM，必须令缓存失效；否则加载失败/空页时 finally.paint() 会命中缓存而让按钮永远卡在 disabled
        lastTopEdgeHtml = '';
      }
    } else {
      const moreBtn = wrap.querySelector<HTMLButtonElement>('[data-act="load-more"]');
      if (moreBtn) {
        moreBtn.disabled = true;
        moreBtn.textContent = '正在加载下一页…';
        lastBottomEdgeHtml = '';
      }
    }
    let ok = false;
    const epoch = cacheEpoch;
    try {
      const list = await fetchPage(start);
      if (destroyed) return false;
      if (list.length > 0) {
        setPage(start, list);
        persistFetchedPages([{ start, list }], epoch);
        syncTopicRead();
        ok = true;
      } else {
        showMiniToast(shadow, '这一页没有楼层了');
      }
    } catch (err) {
      if (destroyed) return false;
      const loginLost = err instanceof Error && /登录/.test(err.message);
      showMiniToast(
        shadow,
        loginLost
          ? err.message
          : dir === 'prev'
            ? '加载上一页失败，请稍后再试'
            : '加载下一页失败，请稍后再试',
      );
    } finally {
      if (dir === 'prev') loadingPrev = false;
      else loadingNext = false;
      if (!destroyed) {
        paint();
        if (anchor) restoreAnchor(anchor);
        syncPullGestureMode();
        // 加载到新页（或 totalPages 涨了）后，顺手把前面已缓存但不足一整页的旧末页残页补全
        if (ok) {
          for (const s of shortUnverifiedStarts()) {
            void reloadShortPage(s, false);
          }
        }
      }
    }
    return ok;
  };

  // ---------- 下拉加载上一页 ----------
  const syncPullHint = (ratio: number, active: boolean): void => {
    const ready = ratio >= 1;
    const prevNo = Math.max(1, minStart() / pageSize);
    pullHint.textContent = ready ? `松手加载第 ${prevNo} 页` : `下拉加载第 ${prevNo} 页`;
    pullHint.classList.toggle('ready', ready);
    pullHint.style.transform = active || ready ? 'translateY(0)' : 'translateY(-120%)';
  };

  const syncPullGestureMode = (): void => {
    // 只有「确实还有上一页」时才关掉原生下拉刷新，没有上一页就照旧能刷新
    setNativePullGesture('topic', hasPrevPage());
  };

  const puller = attachPullToPrev({
    canPull: () => hasPrevPage() && !loadingPrev && !hasOpenOverlay(),
    onProgress: (ratio, active) => syncPullHint(ratio, active),
    onPull: () => {
      const prev = minStart() - pageSize;
      if (prev < 0) return;
      void loadPageAt(prev, 'prev');
    },
  });

  // ---------- 回复抽屉（支持 App 内传图 + 验证码，不再需要切原网页） ----------
  const openReplyDrawer = (): void => {
    const previousClose = currentReplyClose;
    currentReplyClose = null;
    previousClose?.();
    if (!post.canReply) {
      showMiniToast(shadow, '这帖不能回复（未登录或已被禁止回应），刷一下页面再试');
      return;
    }

    const targetReply = replyTo;
    const backdrop = document.createElement('div');
    backdrop.className = 'nu-reply-backdrop';
    let draft = '';
    let files: File[] = [];
    let captcha: { image: string; id: string } | null = post.captchaImage
      ? { image: post.captchaImage, id: post.captchaId }
      : null;
    let captchaValue = '';
    let sending = false;
    let errorText = '';
    let closed = false;

    const renderSheet = (): void => {
      const liveText = backdrop.querySelector<HTMLTextAreaElement>('.nu-reply-textarea');
      if (liveText) draft = liveText.value;
      const liveCap = backdrop.querySelector<HTMLInputElement>('.nu-captcha-input');
      if (liveCap) captchaValue = liveCap.value;

      backdrop.innerHTML = `
      <div class="nu-reply-sheet">
        <div class="nu-reply-head">
          <span>${targetReply ? `回复 #${targetReply.floor} ${escapeHtml(targetReply.authorName)}` : '发表评论'}</span>
          <button class="nu-act-btn" data-r="cancel">关闭</button>
        </div>
        <textarea class="nu-reply-textarea" placeholder="${
          captcha ? '输入验证码后就能发送' : '友善发言…'
        }"></textarea>
        ${
          files.length > 0
            ? `<div class="nu-reply-attach">${files
                .map(
                  (f, idx) =>
                    `<span class="nu-attach-chip">🖼️ ${escapeHtml(f.name.slice(0, 14))}<button class="nu-attach-x" data-r="rm-file" data-idx="${idx}">✕</button></span>`,
                )
                .join('')}</div>`
            : ''
        }
        ${
          captcha
            ? `<div class="nu-captcha">
                <img class="nu-captcha-img" src="${escapeHtml(captcha.image)}" alt="验证码" />
                <div class="nu-captcha-row">
                  <input class="nu-captcha-input" placeholder="输入图中的字母" inputmode="latin" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off" />
                  <button class="nu-act-btn" data-r="reload-captcha">换一张</button>
                </div>
              </div>`
            : ''
        }
        ${errorText ? `<div class="nu-reply-error">${escapeHtml(errorText)}</div>` : ''}
        <div class="nu-reply-foot">
          <button class="nu-act-btn" data-r="pick">🖼️ 添加图片（限 1 张）</button>
          <input type="file" accept="${DOUBAN_IMAGE_ACCEPT}" data-role="file" style="display:none" />
          <button class="nu-primary" data-r="send" ${sending ? 'disabled' : ''}>${sending ? '发送中…' : '发送'}</button>
        </div>
      </div>
    `;
      const ta = backdrop.querySelector<HTMLTextAreaElement>('.nu-reply-textarea');
      if (ta) ta.value = draft;
      const cap = backdrop.querySelector<HTMLInputElement>('.nu-captcha-input');
      if (cap) cap.value = captchaValue;
    };

    /** 验证码出现/换新后把光标放进输入框，省掉一次点击 */
    const focusCaptchaInput = (): void => {
      backdrop.querySelector<HTMLInputElement>('.nu-captcha-input')?.focus();
    };

    const closeReply = (): void => {
      if (closed) return;
      closed = true;
      if (currentReplyClose === closeReply) currentReplyClose = null;
      setNativeOverlayLock('reply', false);
      pullerStateRestore();
      backdrop.remove();
    };

    const pullerStateRestore = (): void => {
      // 弹窗关掉以后下拉手势照常可用（它本身就是「加载上一页」）
      syncPullGestureMode();
    };

    const send = (): void => {
      if (sending) return;
      const text = (backdrop.querySelector<HTMLTextAreaElement>('.nu-reply-textarea')?.value ?? draft).trim();
      draft = text;
      if (!text && files.length === 0) {
        errorText = '写点什么再发吧';
        renderSheet();
        return;
      }
      sending = true;
      errorText = '';
      renderSheet();

      void (async () => {
        // 实测（在真实浏览器里用 CDP 抓的）：豆瓣**没有单独的上传接口**，
        // 图片是随 `add_comment` 一次性以 multipart 提交，字段名就是表单里 file 输入的 name：
        //   fields: ck=… , rv_comment=… , img=[File …] , start=0
        // 之前我们发的是 `file`，所以服务端把图丢掉、只剩文字。
        const imageState: 'none' | 'attached' | 'failed' = files.length > 0 ? 'attached' : 'none';

        const res = await submitReply({
          text,
          files: imageState === 'attached' ? files : [],
          captcha,
          captchaSolution: captcha ? captchaValue.trim() : '',
          refCid: targetReply?.cid ?? '',
        });
        if (closed || destroyed) return;
        sending = false;

        if (res.ok) {
          closeReply();
          if (replyTo === targetReply) replyTo = null;
          post.captchaImage = '';
          post.captchaId = '';
          showMiniToast(
            shadow,
            imageState === 'attached'
              ? text
                ? '已发送（含图片）'
                : '已发送（只发图片）'
              : '已发送',
          );
          void refreshAfterPost(text, files.length > 0);
          return;
        }
        if (res.kind === 'captcha') {
          captcha = res.captcha;
          post.captchaImage = res.captcha.image;
          post.captchaId = res.captcha.id;
          captchaValue = '';
          errorText = '豆瓣要求输入验证码';
          renderSheet();
          focusCaptchaInput();
          showMiniToast(shadow, '请输入验证码');
          return;
        }
        errorText = res.reason;
        renderSheet();
      })();
    };

    backdrop.addEventListener('click', (ev) => {
      const target = ev.target as HTMLElement;
      if (target === backdrop) {
        closeReply();
        return;
      }
      const act = target.closest<HTMLElement>('[data-r]')?.dataset['r'];
      if (act === 'cancel') {
        closeReply();
      } else if (act === 'pick') {
        backdrop.querySelector<HTMLInputElement>('input[data-role="file"]')?.click();
      } else if (act === 'rm-file') {
        const idx = Number.parseInt(target.closest<HTMLElement>('[data-r="rm-file"]')?.dataset['idx'] ?? '', 10);
        if (Number.isFinite(idx)) files = files.filter((_, i) => i !== idx);
        renderSheet();
      } else if (act === 'reload-captcha') {
        const previousCaptcha = captcha;
        captcha = null;
        captchaValue = '';
        renderSheet();
        void refreshCaptcha().then((next) => {
          if (closed || destroyed) return;
          if (next) {
            captcha = next;
            post.captchaImage = next.image;
            post.captchaId = next.id;
            captchaValue = '';
            renderSheet();
            focusCaptchaInput();
          } else {
            captcha = previousCaptcha;
            renderSheet();
            showMiniToast(shadow, '验证码刷新失败，请稍后重试');
          }
        });
      } else if (act === 'send') {
        send();
      }
    });

    backdrop.addEventListener('change', (ev) => {
      const input = ev.target as HTMLInputElement;
      if (input.getAttribute('data-role') !== 'file') return;
      const picked = Array.from(input.files ?? []);
      input.value = '';
      if (picked.length === 0) return;
      // 豆瓣规则：楼层回复只能带 1 张图（主楼才可以复数）
      // 而且服务端只认 jpg/png/gif/bmp —— webp/heic 会被静默丢掉，必须当场拦下
      const norm = normalizeReplyImage(picked[0]!);
      if (!norm.ok) {
        errorText = norm.reason;
        renderSheet();
        showMiniToast(shadow, norm.reason);
        return;
      }
      files = [norm.file];
      errorText = '';
      renderSheet();
    });

    applyThemeScope(backdrop, themeName);
    shadow.appendChild(backdrop);
    renderSheet();
    setNativeOverlayLock('reply', true, closeReply);
    currentReplyClose = closeReply;
    backdrop.querySelector<HTMLTextAreaElement>('.nu-reply-textarea')?.focus();
  };

  /**
   * 发完贴后就地刷新最远那一页（新回复总是加在最后一页）。
   * 顺便核对新楼层里到底有没有图 —— 有图才敢说图发出去了。
   */
  const refreshAfterPost = async (postedText = '', expectImage = false): Promise<void> => {
    if (destroyed) return;
    const target = maxStart();
    const epoch = cacheEpoch;
    try {
      let list = await fetchPage(target);
      if (destroyed) return;
      const fetchedPages: Array<{ start: number; list: ParsedTopicComment[] }> = [];
      if (list.length > 0) {
        setPage(target, list);
        fetchedPages.push({ start: target, list });
      }
      // 回复可能把末页撑满并多出新的一页：新回复在新末页，必须再抓一次
      const latestStart = Math.max(0, (totalPages - 1) * pageSize);
      if (latestStart !== target) {
        const latest = await fetchPage(latestStart);
        if (destroyed) return;
        if (latest.length > 0) {
          setPage(latestStart, latest);
          fetchedPages.push({ start: latestStart, list: latest });
          list = latest;
        }
      }
      persistFetchedPages(fetchedPages, epoch);
      if (fetchedPages.length > 0) {
        syncTopicRead();
        paint();
      }
      if (expectImage) {
        // 带图发送后必须回读确认：新楼层里真的出现了 <img>。
        // 有文字就按文字认领那一条；只发图没文字时只能看最新那层是不是我发的。
        const probe = postedText.trim().slice(0, 12);
        const reversed = [...list].reverse();
        const mine = probe
          ? reversed.find((c) => c.contentHtml.includes(probe))
          : myUid
            ? reversed.find((c) => c.authorId === myUid)
            : reversed[0];
        showMiniToast(shadow, mine?.images.length ? '图片已随回复发出' : '刷新后没看到图片，这次可能只发出去了文字');
      }
    } catch {
      /* 刷新失败不打断阅读，用户下拉或重进即可 */
    }
  };

  /** 重新拉一次「发帖页」拿新验证码（豆瓣验证码是一次性的） */
  const refreshCaptcha = async (): Promise<{ image: string; id: string } | null> => {
    try {
      const resp = await fetch(post.url, { credentials: 'include' });
      const html = await resp.text();
      return extractCaptcha(html, post.url);
    } catch {
      return null;
    }
  };

  /** 真正发出去：优先复用原页面表单的字段；有图就走 multipart，验证码按豆瓣的 captcha-* 字段回填 */
  async function submitReply(payload: {
    text: string;
    files: File[];
    captcha: { image: string; id: string } | null;
    captchaSolution: string;
    refCid: string;
  }): Promise<
    | { ok: true }
    | { ok: false; kind: 'captcha'; captcha: { image: string; id: string } }
    | { ok: false; kind: 'error'; reason: string }
  > {
    const form = document.querySelector<HTMLFormElement>(REPLY_FORM_SELECTOR);
    const action = form?.getAttribute('action')
      ? new URL(form.getAttribute('action')!, post.url).toString()
      : post.replyAction;

    const fields = new Map<string, string>();
    if (form) {
      try {
        new FormData(form).forEach((value, key) => {
          if (typeof value === 'string') fields.set(key, value);
        });
      } catch {
        /* 表单不可枚举时退回手工字段 */
      }
    }
    const ck = activeCk();
    if (!fields.has('ck') && ck) fields.set('ck', ck);
    fields.set('rv_comment', payload.text);
    if (!fields.has('start')) fields.set('start', '0');
    if (!fields.has('submit_btn')) fields.set('submit_btn', '发送');
    if (payload.refCid && !payload.refCid.startsWith('f-')) fields.set('ref_cid', payload.refCid);
    if (payload.captcha) {
      fields.set('captcha-id', payload.captcha.id);
      fields.set('captcha-solution', payload.captchaSolution);
    }

    try {
      let body: BodyInit;
      if (payload.files.length > 0) {
        const fd = new FormData();
        for (const [k, v] of fields) fd.set(k, v);
        // 图片字段名沿用原页面自己的 file 输入；拿不到表单就退回豆瓣实测的 img
        // （以前退回 file，服务端不认，图被静默丢掉只剩文字）
        const fileField =
          form?.querySelector<HTMLInputElement>('input[type="file"]')?.getAttribute('name')?.trim() || 'img';
        for (const f of payload.files) fd.append(fileField, f, f.name || 'image.jpg');
        body = fd;
      } else {
        body = new URLSearchParams([...fields.entries()]).toString();
      }

      const resp = await fetch(action, {
        method: 'POST',
        credentials: 'include',
        ...(payload.files.length > 0
          ? {}
          : { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }),
        body,
      });
      const html = await resp.text();

      // 豆瓣回帖成功时会 302 跳回 /group/topic/<id>/...（不再停在 /add_comment）；
      // 跳回后的整页可能带楼内「该评论已被删除」或底部表单验证码，必须先认出已回到帖子页，不能当拒绝处理。
      const finalUrl = resp.url || '';
      const redirectedToTopic =
        resp.ok &&
        Boolean(resp.redirected) &&
        /\/group\/topic\/\d+\/?(?:[?#]|$)/.test(finalUrl) &&
        !/\/add_comment/.test(finalUrl);
      if (redirectedToTopic) return { ok: true };

      const nextCaptcha = extractCaptcha(html, action);
      if (nextCaptcha) return { ok: false, kind: 'captcha', captcha: nextCaptcha };
      if (!resp.ok) return { ok: false, kind: 'error', reason: `发送失败（HTTP ${resp.status}）` };

      const errorSurface = extractReplyErrorSurface(html);
      const blocked = errorSurface.match(
        /(没有权限|禁止回应|已被删除|请不要|太频繁|需要登录|输入的验证码不正确)/,
      );
      if (blocked?.[1]) return { ok: false, kind: 'error', reason: `豆瓣拒绝：${blocked[1]}` };

      // 没走重定向（或代理垫片拿不到 resp.url）时，看页面里是否有帖子/评论回显；
      // 但明确跳到登录页/风控页时不能算成功。
      const blockedRedirect =
        Boolean(resp.redirected) && /accounts\.douban\.com|\/passport\/login|\/misc\/sorry/i.test(finalUrl);
      if (!blockedRedirect && (resp.redirected || /comment-item|reply-content|topic-content/.test(html))) {
        return { ok: true };
      }
      return { ok: false, kind: 'error', reason: '豆瓣没有确认发送成功，稍等几秒再发一次' };
    } catch (err) {
      return { ok: false, kind: 'error', reason: `发送失败：${err instanceof Error ? err.message : String(err)}` };
    }
  }

  // ---------- 页码：跟着滚动实时变化，点开可跳页 ----------
  const visiblePageNo = (): number => {
    const floor = detectTopFloor();
    return Math.min(totalPages, Math.max(1, Math.ceil((floor || 1) / pageSize)));
  };

  const syncPageChip = (): void => {
    const chip = wrap.querySelector<HTMLElement>('[data-act="page-pick"]');
    if (!chip) return;
    const next = `第 ${visiblePageNo()}/${totalPages} 页`;
    if (chip.textContent !== next) chip.textContent = next;
  };

  let activeDoulistPicker: ((value: string | null) => void) | null = null;
  const closeSheets = (): void => {
    if (activeDoulistPicker) {
      const finish = activeDoulistPicker;
      activeDoulistPicker = null;
      finish(null);
    }
    shadow.querySelector('.nu-sheet-backdrop')?.remove();
    setNativeOverlayLock('sheet', false);
  };

  /** 通用小抽屉：从底部弹出，不覆盖楼层本身（高赞、跳页都用它） */
  const openSheet = (title: string, bodyHtml: string): HTMLElement => {
    closeSheets();
    const backdrop = document.createElement('div');
    backdrop.className = 'nu-sheet-backdrop';
    backdrop.innerHTML = `
      <div class="nu-sheet">
        <div class="nu-sheet-head">
          <span>${escapeHtml(title)}</span>
          <button class="nu-act-btn" data-sheet="close">关闭</button>
        </div>
        <div class="nu-sheet-body">${bodyHtml}</div>
      </div>`;
    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop || (ev.target as HTMLElement).closest('[data-sheet="close"]')) closeSheets();
    });
    applyThemeScope(backdrop, themeName);
    shadow.appendChild(backdrop);
    setNativeOverlayLock('sheet', true, closeSheets);
    return backdrop.querySelector<HTMLElement>('.nu-sheet-body')!;
  };

  /** 字号抽屉：小 / 中 / 大 直接选，不再循环点击 */
  const openFontSheet = (): void => {
    const body = openSheet(
      '正文字号（只影响正文）',
      `<div class="nu-doulist">
        ${(['s', 'm', 'l'] as const)
          .map(
            (k) =>
              `<button class="nu-doulist-row" data-font="${k}">${FONT_LABELS[k]}${
                fontScale === k ? '<span class="nu-doulist-tag">当前</span>' : ''
              }</button>`,
          )
          .join('')}
      </div>`,
    );
    body.addEventListener('click', (ev) => {
      const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-font]');
      const k = el?.dataset['font'];
      if (k !== 's' && k !== 'm' && k !== 'l') return;
      fontScale = k;
      writeFontScale(k);
      closeSheets();
      paint();
      showMiniToast(shadow, `正文字号：${FONT_LABELS[k]}`);
    });
  };

  /** 分享抽屉：官方格式的 App 链接 / 网页链接 / 标题+链接 / 系统分享 */
  const openShareSheet = (): void => {
        const appUrl = appShareUrl(post.topicId);
        const webUrl = webShareUrl(post.topicId);
        const body = openSheet(
          '分享这一楼',
          `<div class="nu-doulist">
             <button class="nu-doulist-row" data-share="app">📎 复制 App 链接（官方格式，App 里能开）</button>
             <button class="nu-doulist-row" data-share="web">🔗 复制网页链接</button>
             <button class="nu-doulist-row" data-share="text">📝 复制标题 + 链接</button>
             <button class="nu-doulist-row" data-share="system">📤 系统分享（微信 / QQ）</button>
           </div>
           <p class="nu-sheet-hint">${escapeHtml(appUrl)}</p>`,
        );
        body.addEventListener('click', (sheetEv) => {
          const btn = (sheetEv.target as HTMLElement).closest<HTMLElement>('[data-share]');
          if (!btn) return;
          const kind = btn.dataset['share'];
          const textAll = shareText(post.title, appUrl, post.groupName);
          const done = (label: string): void => {
            if (!body.isConnected) return;
            closeSheets();
            showMiniToast(shadow, label);
          };
          if (kind === 'app') {
            void copyText(appUrl).then((ok) => done(ok ? '已复制 App 链接' : '复制失败，可长按上面的链接'));
          } else if (kind === 'web') {
            void copyText(webUrl).then((ok) => done(ok ? '已复制网页链接' : '复制失败'));
          } else if (kind === 'text') {
            void copyText(textAll).then((ok) => done(ok ? '已复制标题 + 链接' : '复制失败'));
          } else if (kind === 'system') {
            if (shareViaSystem(post.title, textAll)) done('已打开系统分享');
            else {
              void copyText(textAll).then((ok) =>
                done(ok ? '没有系统分享，已复制到剪贴板' : '没有系统分享，复制也失败了'),
              );
            }
          }
        });
  };

  /** 一键把本楼尚未缓存的页补全（用于统计仪表盘与离线导出前拉全楼） */
  let cacheAllTask: Promise<{ fetched: number; failed: number }> | null = null;
  const cacheAllMissingPages = (
    onProgress?: (done: number, total: number) => void,
  ): Promise<{ fetched: number; failed: number }> => {
    // 已在补全时复用同一个任务，避免第二次点击立即返回 0、把抽屉误重开
    if (cacheAllTask) return cacheAllTask;
    const task = (async () => {
      const epoch = cacheEpoch;
      let fetched = 0;
      let failed = 0;
      const missing: number[] = [];
      for (let s = 0; s < totalPages * pageSize; s += pageSize) {
        if (!pages.has(s) && !emptyPages.has(s)) missing.push(s);
      }
      if (missing.length === 0) return { fetched, failed };
      const entries: Array<{ start: number; list: ParsedTopicComment[] }> = [];
      try {
        for (let i = 0; i < missing.length; i += 1) {
          if (destroyed) break;
          const s = missing[i]!;
          onProgress?.(i, missing.length);
          try {
            const list = await fetchPage(s);
            if (list.length > 0) {
              setPage(s, list);
              entries.push({ start: s, list });
              fetched += 1;
            } else {
              failed += 1;
            }
          } catch {
            failed += 1;
          }
        }
        onProgress?.(missing.length, missing.length);
        persistFetchedPages(entries, epoch);
        if (fetched > 0 && !destroyed) {
          syncTopicRead();
          paint();
        }
      } finally {
        cacheAllTask = null;
      }
      return { fetched, failed };
    })();
    cacheAllTask = task;
    return task;
  };

  /** 跳到指定楼层号（若该层所在页未加载则自动拉取） */
  const jumpToFloorNumber = (targetFloor: number): void => {
    const n = Math.floor(targetFloor);
    if (!Number.isFinite(n) || n <= 0) {
      showMiniToast(shadow, '请输入有效的楼层号');
      return;
    }
    if (filter !== 'all') {
      filter = 'all';
      paint();
    }
    const focusFloor = (): boolean => {
      const exact = wrap.querySelector<HTMLElement>(`.nu-comment[data-floor="${n}"]`);
      if (exact) {
        flashComment(exact);
        return true;
      }
      const near = flatComments().find((c) => c.floor >= n);
      if (near) {
        const el = wrap.querySelector<HTMLElement>(`.nu-comment[data-cid="${near.cid}"]`);
        if (el) {
          flashComment(el);
          return true;
        }
      }
      return false;
    };
    if (focusFloor()) return;
    const start = Math.max(0, Math.floor((n - 1) / pageSize) * pageSize);
    if (start >= totalPages * pageSize) {
      showMiniToast(shadow, `本楼目前共 ${totalPages} 页，没有 #${n} 楼`);
      return;
    }
    showMiniToast(shadow, `正在加载第 ${Math.floor(start / pageSize) + 1} 页…`);
    void loadPageAt(start, start < minStart() ? 'prev' : 'next').then((ok) => {
      if (!ok || !focusFloor()) showMiniToast(shadow, `没找到 #${n} 楼`);
    });
  };

  /** 📊 本楼统计仪表盘（纯本地零 AI：概览 + 完整水王榜 Top20 + 热度时间线 + IP 属地，点作者直筛「只看 TA」） */
  const openStatsSheet = (): void => {
    const flat = flatComments();
    const loadedPages = sortedStarts().length;
    const ins = computeTopicInsights(post, flat, {
      loadedPages,
      totalPages,
      textOf: commentTextOf,
    });
    const missingCount = Math.max(0, totalPages - loadedPages);
    const speakerRows =
      ins.topSpeakers.length === 0
        ? '<span class="nu-sub">暂无发言数据</span>'
        : ins.topSpeakers
            .map((s, idx) => {
              const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`;
              const barPct = ins.topSpeakers[0]?.count ? Math.max(6, Math.round((s.count / ins.topSpeakers[0].count) * 100)) : 0;
              return `<button class="nu-bar-row" data-stat-author="${escapeHtml(s.authorKey)}" data-stat-name="${escapeHtml(
                s.authorName,
              )}">
                <div class="nu-bar-row-top">
                  <span>${medal} <strong>${escapeHtml(s.authorName)}</strong>${s.isOp ? ' <i class="nu-op-badge">楼主</i>' : ''}</span>
                  <span class="nu-sub">${s.count} 层 · ${s.sharePct}%${s.totalLikes > 0 ? ` · 👍${s.totalLikes}` : ''}</span>
                </div>
                <div class="nu-bar-track"><div class="nu-bar-fill" style="width:${barPct}%"></div></div>
              </button>`;
            })
            .join('');

    const heatHtml =
      ins.heatBuckets.length === 0
        ? '<span class="nu-sub">暂无时间戳数据</span>'
        : `<div class="nu-heat-bars">${ins.heatBuckets
            .map(
              (b) =>
                `<div class="nu-heat-col" title="${escapeHtml(b.label)} · ${b.count} 层"><div class="nu-heat-bar" style="height:${b.pct}%"></div></div>`,
            )
            .join('')}</div>
           <div class="nu-heat-axis">
             <span>${escapeHtml(ins.heatBuckets[0]?.label ?? '')}</span>
             <span>按${ins.heatGranularity === 'day' ? '天' : '小时'} · 峰值 ${Math.max(
               ...ins.heatBuckets.map((b) => b.count),
             )} 层</span>
             <span>${escapeHtml(ins.heatBuckets[ins.heatBuckets.length - 1]?.label ?? '')}</span>
           </div>`;

    const ipHtml =
      ins.ipLocations.length === 0
        ? '<span class="nu-sub">本楼未记录 IP 属地</span>'
        : ins.ipLocations
            .map(
              (ip) => `<div class="nu-bar-row" style="cursor:default">
                <div class="nu-bar-row-top">
                  <span>${escapeHtml(ip.location)}</span>
                  <span class="nu-sub">${ip.count} 层 · ${ip.sharePct}%</span>
                </div>
                <div class="nu-bar-track"><div class="nu-bar-fill" style="width:${Math.max(4, Math.round(ip.sharePct))}%"></div></div>
              </div>`,
            )
            .join('');

    const body = openSheet(
      `📊 本楼统计（${ins.loadedPages}/${ins.totalPages} 页 · ${ins.loadedFloors} 层）`,
      `${
        missingCount > 0
          ? `<div style="margin-bottom:8px;display:flex;align-items:center;justify-content:space-between;gap:8px">
               <span class="nu-sub">当前按已加载的 ${ins.loadedPages}/${ins.totalPages} 页统计</span>
               <button class="nu-act-btn" data-stat-act="cache-all">⚡ 缓存全楼（余 ${missingCount} 页）</button>
             </div>`
          : `<div class="nu-sub" style="margin-bottom:8px">已覆盖全部 ${ins.totalPages} 页 · 讨论跨度 ${escapeHtml(ins.spanLabel)}</div>`
      }
      <div class="nu-stats-sec">
        <div class="nu-stats-grid">
          <div class="nu-stat-card"><div class="nu-stat-val">${ins.uniqueSpeakers}</div><div class="nu-stat-lbl">发言人数</div></div>
          <div class="nu-stat-card"><div class="nu-stat-val">${ins.opFloors}</div><div class="nu-stat-lbl">楼主回复</div></div>
          <div class="nu-stat-card"><div class="nu-stat-val">${ins.totalImages}</div><div class="nu-stat-lbl">全楼图片（${ins.imageFloors}层）</div></div>
          <div class="nu-stat-card"><div class="nu-stat-val">${ins.totalLikes}</div><div class="nu-stat-lbl">累计获赞（最高${ins.maxLikes}）</div></div>
          <div class="nu-stat-card"><div class="nu-stat-val">${ins.longFloors}</div><div class="nu-stat-lbl">长评（≥200字）</div></div>
          <div class="nu-stat-card"><div class="nu-stat-val">${escapeHtml(ins.spanLabel)}</div><div class="nu-stat-lbl">讨论跨度</div></div>
        </div>
      </div>
      <div class="nu-stats-sec">
        <div class="nu-stats-sec-title">🏆 水王榜 Top 20（点任意作者 → 只看 TA）</div>
        <div class="nu-bar-list">${speakerRows}</div>
      </div>
      <div class="nu-stats-sec">
        <div class="nu-stats-sec-title">📈 讨论热度时间线</div>
        ${heatHtml}
      </div>
      <div class="nu-stats-sec">
        <div class="nu-stats-sec-title">📍 IP 属地分布</div>
        <div class="nu-bar-list">${ipHtml}</div>
      </div>`,
    );

    body.addEventListener('click', (ev) => {
      const target = ev.target as HTMLElement;
      const cacheBtn = target.closest<HTMLButtonElement>('[data-stat-act="cache-all"]');
      if (cacheBtn) {
        cacheBtn.disabled = true;
        void cacheAllMissingPages((done, total) => {
          cacheBtn.textContent = `缓存中 ${done}/${total}…`;
        }).then((res) => {
          if (res.failed > 0) showMiniToast(shadow, `有 ${res.failed} 页没缓存成功，可稍后重试`);
          // 用户中途关掉抽屉时不要把抽屉又弹回来
          if (body.isConnected) openStatsSheet();
        });
        return;
      }
      const authorRow = target.closest<HTMLElement>('[data-stat-author]');
      if (authorRow?.dataset['statAuthor']) {
        filter = {
          kind: 'author',
          authorKey: authorRow.dataset['statAuthor'],
          authorName: authorRow.dataset['statName'] || 'TA',
        };
        closeSheets();
        paint();
        showMiniToast(shadow, `已筛选：只看 ${filter.authorName}`);
      }
    });
  };

  /** 🖼️ 本楼图墙：按楼层顺序平铺全楼图片，点图开灯箱、点楼层角标跳回该层 */
  const openGallerySheet = (): void => {
    const items = collectTopicGallery(post, flatComments(), commentTextOf);
    if (items.length === 0) {
      showMiniToast(shadow, '已加载楼层里还没有图片');
      return;
    }
    const srcs = items.map((i) => i.src);
    const tileHtml = (it: (typeof items)[number], idx: number): string => `<div class="nu-gallery-tile">
          <img src="${escapeHtml(it.src)}" data-gal-idx="${idx}" alt="" loading="lazy" decoding="async" />
          <button class="nu-gallery-floor" data-gal-floor="${it.floor}" data-gal-cid="${escapeHtml(it.cid)}">${
            it.floor === 0 ? '主楼' : `#${it.floor}`
          }</button>
        </div>`;
    // 大图墙先渲染第一批，剩余按需追加，避免一次生成几百个节点/字符串
    const GALLERY_BATCH = 60;
    let rendered = Math.min(GALLERY_BATCH, items.length);
    const body = openSheet(
      `🖼️ 本楼图墙（共 ${items.length} 张）`,
      `<div class="nu-gallery-grid">${items.slice(0, rendered).map(tileHtml).join('')}</div>
       ${
         rendered < items.length
           ? `<button class="nu-act-btn" data-gal-more style="margin-top:10px">加载更多图片（剩余 ${items.length - rendered} 张）</button>`
           : ''
       }`,
    );
    body.addEventListener('click', (ev) => {
      const target = ev.target as HTMLElement;
      const moreBtn = target.closest<HTMLElement>('[data-gal-more]');
      if (moreBtn) {
        const gridEl = body.querySelector('.nu-gallery-grid');
        if (gridEl) {
          gridEl.insertAdjacentHTML('beforeend', items.slice(rendered, rendered + GALLERY_BATCH).map(tileHtml).join(''));
        }
        rendered = Math.min(items.length, rendered + GALLERY_BATCH);
        if (rendered >= items.length) moreBtn.remove();
        else moreBtn.textContent = `加载更多图片（剩余 ${items.length - rendered} 张）`;
        return;
      }
      const floorBtn = target.closest<HTMLElement>('[data-gal-floor]');
      if (floorBtn) {
        const floor = Number.parseInt(floorBtn.dataset['galFloor'] ?? '0', 10) || 0;
        const cid = floorBtn.dataset['galCid'] ?? '';
        closeSheets();
        if (floor === 0) {
          window.scrollTo?.({ top: 0, behavior: 'smooth' });
        } else if (!jumpToComment(cid)) {
          jumpToFloorNumber(floor);
        }
        return;
      }
      const img = target.closest<HTMLElement>('[data-gal-idx]');
      if (img) {
        const idx = Number.parseInt(img.dataset['galIdx'] ?? '0', 10) || 0;
        openLightbox(srcs, idx);
      }
    });
  };

  /** 📥 离线导出抽屉：Markdown / 单文件 HTML / 复制 Markdown（方便留档或发外部 AI） */
  const openExportSheet = (): void => {
    const loadedPages = sortedStarts().length;
    const loadedCount = flatComments().length;
    const missingCount = Math.max(0, totalPages - loadedPages);
    const body = openSheet(
      '📥 离线导出整楼',
      `<div class="nu-sub" style="margin-bottom:8px">当前已加载 ${loadedPages}/${totalPages} 页（共 ${loadedCount} 层，不含 AI 依赖）</div>
       ${
         missingCount > 0
           ? `<div style="margin-bottom:10px"><button class="nu-doulist-row" data-exp="cache-all">⚡ 先缓存全楼再导出（补齐剩余 ${missingCount} 页）</button></div>`
           : ''
       }
       <div class="nu-doulist">
         <button class="nu-doulist-row" data-exp="md">📄 导出 Markdown（.md，适合笔记 / 发外部 AI）</button>
         <button class="nu-doulist-row" data-exp="html">🌐 导出单文件离线网页（.html，自带筛选离线可读）</button>
         <button class="nu-doulist-row" data-exp="copy-md">📋 复制 Markdown 到剪贴板</button>
       </div>`,
    );
    body.addEventListener('click', (ev) => {
      const btn = (ev.target as HTMLElement).closest<HTMLButtonElement>('[data-exp]');
      if (!btn) return;
      const kind = btn.dataset['exp'];
      if (kind === 'cache-all') {
        btn.disabled = true;
        void cacheAllMissingPages((done, total) => {
          btn.textContent = `⚡ 正在缓存全楼 ${done}/${total}…`;
        }).then((res) => {
          if (res.failed > 0) showMiniToast(shadow, `有 ${res.failed} 页没缓存成功，可稍后重试`);
          if (body.isConnected) openExportSheet();
        });
        return;
      }
      const flat = flatComments();
      const opts = { loadedPages: sortedStarts().length, totalPages };
      if (kind === 'md') {
        const md = exportTopicMarkdown(post, flat, opts);
        saveTextDownload(shadow, buildTopicExportFilename(post, 'md'), 'text/markdown;charset=utf-8', md);
        closeSheets();
      } else if (kind === 'html') {
        const html = exportTopicHtml(post, flat, opts);
        saveTextDownload(shadow, buildTopicExportFilename(post, 'html'), 'text/html;charset=utf-8', html);
        closeSheets();
      } else if (kind === 'copy-md') {
        const md = exportTopicMarkdown(post, flat, opts);
        void copyText(md).then((ok) => {
          if (body.isConnected) closeSheets();
          showMiniToast(shadow, ok ? `已复制整楼 Markdown（${flat.length} 层）` : '复制失败，可改用导出 .md 文件');
        });
      }
    });
  };

  /** 「更多」抽屉：本楼统计 / 图墙 / 高赞 / 导出 / 跳楼 / 增强筛选 */
  const openMoreSheet = (): void => {
    const imgCount = collectTopicGallery(post, flatComments(), commentTextOf).length;
    const activeAuthorName = typeof filter === 'object' && filter.kind === 'author' ? filter.authorName : '';
    const body = openSheet(
      '更多',
      `<div class="nu-doulist">
         <button class="nu-doulist-row" data-more="stats">📊 本楼统计仪表盘（水王榜 Top20 / 热度 / IP）</button>
         <button class="nu-doulist-row" data-more="gallery">🖼️ 本楼图墙（已载 ${imgCount} 张图）</button>
         <button class="nu-doulist-row" data-more="hot">🔥 高赞 Top5（只在抽屉里看排名）</button>
         <button class="nu-doulist-row" data-more="export">📥 离线导出（Markdown / 单文件 HTML / 复制）</button>
       </div>
       <div class="nu-more-font">
         <span class="nu-sheet-hint">跳转指定楼层</span>
         <div class="nu-jump-row">
           <input class="nu-jump-input" type="number" min="1" inputmode="numeric" data-role="jump-floor-input" placeholder="输入楼层号，如 350" />
           <button class="nu-chip" data-more="jump-floor">跳楼</button>
         </div>
       </div>
       <div class="nu-more-font">
         <span class="nu-sheet-hint">本楼水王前三（点名字只看 TA）</span>
         <div class="nu-rank-list">${
           waterRank.size === 0
             ? '<span class="nu-sub">还不够统计（每人至少 2 条）</span>'
             : [...waterRank.entries()]
                 .sort((a, b) => a[1].rank - b[1].rank)
                 .map(
                   ([key, e]) =>
                     `<button class="nu-rank-row" style="border:none;background:none;padding:2px 0;text-align:left;cursor:pointer;color:inherit;font:inherit" data-more="only-author" data-akey="${escapeHtml(
                       key,
                     )}" data-aname="${escapeHtml(e.name)}">${WATER_MEDALS[e.rank]} ${escapeHtml(e.name)}<span class="nu-sub"> · ${
                       e.count
                     } 条</span></button>`,
                 )
                 .join('')
         }</div>
       </div>
       <div class="nu-more-font">
         <span class="nu-sheet-hint">楼层筛选</span>
         <span class="nu-more-font-row">
           <button class="nu-chip ${filter === 'all' ? 'on' : ''}" data-more="filter" data-filter="all">全楼</button>
           <button class="nu-chip ${filter === 'op' ? 'on' : ''}" data-more="filter" data-filter="op">只看楼主</button>
           <button class="nu-chip ${filter === 'mine' ? 'on' : ''}" data-more="filter" data-filter="mine">只看我</button>
           <button class="nu-chip ${filter === 'images' ? 'on' : ''}" data-more="filter" data-filter="images">只看含图</button>
           <button class="nu-chip ${filter === 'hot' ? 'on' : ''}" data-more="filter" data-filter="hot">只看高赞</button>
           ${
             activeAuthorName
               ? `<button class="nu-chip on" data-more="filter" data-filter="all">只看 ${escapeHtml(activeAuthorName)} ✕</button>`
               : ''
           }
         </span>
       </div>`,
    );
    body.addEventListener('click', (sheetEv) => {
      const btn = (sheetEv.target as HTMLElement).closest<HTMLElement>('[data-more]');
      if (!btn) return;
      const kind = btn.dataset['more'];
      if (kind === 'stats') {
        closeSheets();
        openStatsSheet();
      } else if (kind === 'gallery') {
        closeSheets();
        openGallerySheet();
      } else if (kind === 'hot') {
        closeSheets();
        openHotSheet();
      } else if (kind === 'export') {
        closeSheets();
        openExportSheet();
      } else if (kind === 'jump-floor') {
        const input = body.querySelector<HTMLInputElement>('[data-role="jump-floor-input"]');
        const num = Number.parseInt(input?.value ?? '', 10);
        closeSheets();
        jumpToFloorNumber(num);
      } else if (kind === 'only-author') {
        const rawKey = btn.dataset['akey'] ?? '';
        const name = btn.dataset['aname'] ?? 'TA';
        const hit = flatComments().find((c) => ((c.authorId ?? '').trim() || (c.authorName ?? '').trim()) === rawKey);
        const authorKey = hit
          ? speakerKeyOf(hit)
          : rawKey.startsWith('id:') || rawKey.startsWith('name:')
            ? rawKey
            : `name:${name}`;
        filter = { kind: 'author', authorKey, authorName: name };
        closeSheets();
        paint();
      } else if (kind === 'filter') {
        const want = btn.dataset['filter'];
        filter =
          want === 'op' || want === 'mine' || want === 'images' || want === 'hot' ? want : 'all';
        closeSheets();
        paint();
      }
    });
  };

  const excerptOf = (html: string, max = 46): string => {
    const text = html
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return text.length > max ? `${text.slice(0, max)}…` : text;
  };

  /**
   * 滚动定位到目标楼层并避让顶部吸顶工具条。
   *
   * 之前无脑执行 scrollIntoView({block:'start'}) + scrollBy(0, -88)：
   * 当目标靠近页面末尾（距底不足一屏）时，scrollIntoView 只能停在 maxScrollY（楼层原本已经在可视区内），
   * 紧接着的 scrollBy(0, -88) 会反向把页面向上拉 88px，反而把目标楼层往下推出底栏 / 地平线外！
   * 现在只在「top < pad」（确实会被顶部工具条遮住）时才回调 `top - pad`。
   */
  const alignBelowSticky = (el: HTMLElement, fallbackPad = 54): void => {
    scrollToEl(el, { block: 'start' });
    const stickyEl = wrap.querySelector<HTMLElement>('.nu-topic-sticky');
    const stickyBottom = stickyEl ? Math.max(0, stickyEl.getBoundingClientRect().bottom) : 0;
    const pad = stickyBottom > 0 ? stickyBottom + 6 : fallbackPad;
    const top = el.getBoundingClientRect().top;
    if (top < pad) window.scrollBy(0, top - pad);
  };

  const flashComment = (el: HTMLElement): void => {
    alignBelowSticky(el, 52);
    el.classList.add('flash');
    window.setTimeout(() => el.classList.remove('flash'), 1500);
  };

  const jumpToComment = (cid: string): boolean => {
    let el = wrap.querySelector<HTMLElement>(`.nu-comment[data-cid="${cid}"]`);
    if (!el && filter !== 'all' && flatComments().some((c) => c.cid === cid)) {
      // 目标楼层其实已加载，只是被筛选隐藏了：恢复全楼后再定位，别误报「不在已缓存页」
      filter = 'all';
      paint();
      el = wrap.querySelector<HTMLElement>(`.nu-comment[data-cid="${cid}"]`);
      if (el) showMiniToast(shadow, '已恢复全楼以显示该楼层');
    }
    if (!el) return false;
    flashComment(el);
    return true;
  };

  const goToPage = (pageNo: number): void => {
    const start = Math.max(0, (pageNo - 1) * pageSize);
    const first = pages.get(start)?.[0];
    if (first && jumpToComment(first.cid)) return;
    const dir: 'next' | 'prev' = start < minStart() ? 'prev' : 'next';
    void loadPageAt(start, dir).then((ok) => {
      if (!ok) {
        showMiniToast(shadow, '这一页没加载成功，可下拉重试');
        return;
      }
      const target = pages.get(start)?.[0];
      if (target) {
        const raf = window.requestAnimationFrame ?? ((cb: FrameRequestCallback) => window.setTimeout(cb, 16));
        raf(() => jumpToComment(target.cid));
      }
    });
  };

  /** 🔥 高赞前 5：只在抽屉里看排名，绝不替换楼层本来的顺序 */
  const openHotSheet = (): void => {
    const top = flatComments()
      .filter((c) => c.likes >= HOT_LIKE_MIN)
      .sort((a, b) => b.likes - a.likes)
      .slice(0, 5);
    if (top.length === 0) {
      showMiniToast(shadow, '这楼还没有被赞过的楼层');
      return;
    }
    const body = top
      .map(
        (c, idx) => `<button class="nu-hot-row" data-sheet="goto" data-cid="${escapeHtml(c.cid)}">
          <span class="nu-hot-rank">${idx + 1}</span>
          <span class="nu-hot-main">
            <span class="nu-hot-title">#${c.floor} ${escapeHtml(c.authorName)} · 👍 ${c.likes}</span>
            <span class="nu-hot-excerpt">${escapeHtml(excerptOf(c.contentHtml))}</span>
          </span>
        </button>`,
      )
      .join('');
    const sheetBody = openSheet('🔥 高赞前 5（楼层顺序不变）', body);
    sheetBody.addEventListener('click', (ev) => {
      const row = (ev.target as HTMLElement).closest<HTMLElement>('[data-sheet="goto"]');
      if (!row) return;
      const cid = row.dataset['cid'] ?? '';
      closeSheets();
      if (!jumpToComment(cid)) showMiniToast(shadow, '该楼层不在已缓存页中');
    });
  };

  /**
   * 收藏夹选择器。
   *
   * 豆瓣的收藏接口实测要求 `doulist_id`（不带就返回 `can't collect to doulist`），
   * 所以收藏第一次必须让用户选一个豆列；选过之后记住，下次默认它。
   */
  const DOULIST_KEY = 'da_fav_doulist_v1';
  const pickDoulist = (list: DoulistEntry[], remembered: string): Promise<string | null> =>
    new Promise((resolve) => {
      const previousPicker = activeDoulistPicker;
      activeDoulistPicker = null;
      previousPicker?.(null);
      shadow.querySelector('.nu-sheet-backdrop[data-role="doulist"]')?.remove();
      const backdrop = document.createElement('div');
      backdrop.className = 'nu-sheet-backdrop';
      backdrop.dataset['role'] = 'doulist';
      let settled = false;
      const done = (value: string | null): void => {
        if (settled) return;
        settled = true;
        if (activeDoulistPicker === done) activeDoulistPicker = null;
        setNativeOverlayLock('sheet', false);
        backdrop.remove();
        resolve(value);
      };
      activeDoulistPicker = done;
      backdrop.innerHTML = `
        <div class="nu-sheet">
          <div class="nu-sheet-head">
            <span>收藏到哪个收藏夹</span>
            <button class="nu-act-btn" data-dlist="cancel">取消</button>
          </div>
          <div class="nu-sheet-body">
            ${
              list.length > 0
                ? `<div class="nu-doulist-list">
              ${list
                .map(
                  (d) => `<button class="nu-doulist-row" data-dlist="pick" data-id="${escapeHtml(d.id)}">
                    <span class="nu-doulist-name">${escapeHtml(d.name)}</span>
                    ${d.private ? '<span class="nu-doulist-tag">🔒 私密</span>' : ''}
                    ${d.id === remembered ? '<span class="nu-doulist-tag">上次用</span>' : ''}
                  </button>`,
                )
                .join('')}
            </div>`
                : ''
            }
            <p class="nu-sheet-hint">${
              list.length > 0
                ? '选过一次会记住；想换收藏夹，取消收藏后再点收藏即可。'
                : '没自动读到你的收藏夹。把你的豆列链接粘在下面也一样能收藏（只需一次，会记住）。'
            }</p>
            ${
              list.length === 0
                ? `<div class="nu-doulist-manual">
                     <input class="nu-doulist-input" data-role="doulist-manual" placeholder="粘贴豆列链接或 ID，如 /doulist/12345/" />
                     <button class="nu-act-btn" data-dlist="manual">用这个</button>
                   </div>`
                : ''
            }
          </div>
        </div>`;
      backdrop.addEventListener('click', (ev) => {
        const el = ev.target as HTMLElement;
        if (el === backdrop) {
          done(null);
          return;
        }
        const act = el.closest<HTMLElement>('[data-dlist]')?.dataset['dlist'];
        if (act === 'cancel') done(null);
        else if (act === 'pick') done(el.closest<HTMLElement>('[data-id]')?.dataset['id'] ?? null);
        else if (act === 'manual') {
          const raw = backdrop.querySelector<HTMLInputElement>('[data-role="doulist-manual"]')?.value ?? '';
          const id = (raw.match(/(\d{4,})/) ?? [])[1] ?? '';
          if (id) done(id);
          else showMiniToast(shadow, '没认出豆列 ID，请粘贴形如 /doulist/12345/ 的链接');
        }
      });
      applyThemeScope(backdrop, themeName);
    shadow.appendChild(backdrop);
      setNativeOverlayLock('sheet', true, () => done(null));
    });

  const openPageSheet = (): void => {
    const loadedPages = new Set(sortedStarts().map((s) => Math.floor(s / pageSize) + 1));
    const current = visiblePageNo();
    const cells = Array.from({ length: totalPages }, (_, i) => i + 1)
      .map(
        (p) =>
          `<button class="nu-page-cell ${p === current ? 'active' : ''} ${loadedPages.has(p) ? 'cached' : ''}"
             data-sheet="page" data-page="${p}">${p}</button>`,
      )
      .join('');
    const sheetBody = openSheet(
      `跳转页码（当前第 ${current}/${totalPages} 页 · 已缓存 ${loadedPages.size} 页）`,
      `<div class="nu-page-grid">${cells}</div>
       <div class="nu-sheet-foot">
         <span>本楼缓存 ${formatBytes(topicCacheBytes(post.topicId))}</span>
         <button class="nu-act-btn" data-sheet="drop-cache">🗑 删掉本楼缓存</button>
       </div>`,
    );
    sheetBody.addEventListener('click', (ev) => {
      const target = ev.target as HTMLElement;
      if (target.closest('[data-sheet="drop-cache"]')) {
        clearTopicCache(post.topicId);
        // 让在途/延迟的缓存写入全部失效，并取消尚未落盘的初始写入
        cacheEpoch += 1;
        cacheCleared = true;
        if (initialCacheTimer !== null) {
          window.clearTimeout(initialCacheTimer);
          initialCacheTimer = null;
        }
        closeSheets();
        showMiniToast(shadow, '已删掉本楼缓存（当前已读的楼层仍在页面上）');
        return;
      }
      const cell = target.closest<HTMLElement>('[data-sheet="page"]');
      if (!cell) return;
      const pageNo = Number.parseInt(cell.dataset['page'] ?? '', 10);
      closeSheets();
      if (Number.isFinite(pageNo) && pageNo > 0) goToPage(pageNo);
    });
  };

  /** 离底部还远时露出「↓ 最新」（由下方统一滚动帧回调驱动） */
  const syncJumpLatest = (): void => {
    const btn = wrap.querySelector<HTMLElement>('[data-act="jump-latest"]');
    if (!btn) return;
    const sh = document.documentElement?.scrollHeight ?? 0;
    const nearBottom = (window.scrollY || 0) + (window.innerHeight || 0) >= sh - 600;
    if (btn.hidden !== nearBottom) btn.hidden = nearBottom;
  };

  // 投票选项：单选/多选都由我们自己管（重绘后仍保留选择）
  wrap.addEventListener('input', (ev) => {
    const el = ev.target as HTMLInputElement;
    if (el.getAttribute('data-role') !== 'inline-search') return;
    searchQuery = el.value;
  });

  wrap.addEventListener('click', (ev) => {
    const opt = (ev.target as HTMLElement).closest<HTMLInputElement>('[data-poll-opt]');
    if (!opt) return;
    ev.preventDefault();
    const eid = opt.dataset['pollOpt'] ?? '';
    if (eid) togglePollPick(eid, opt.value);
  });

  // 填空草稿：重绘（比如加载下一页）后不丢
  wrap.addEventListener('input', (ev) => {
    const el = ev.target as HTMLTextAreaElement;
    if (!el?.matches?.('[data-entity-input]')) return;
    quizDraft.set(el.dataset['entityInput'] ?? '', el.value);
  });

  wrap.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement;
    const img = target.closest<HTMLImageElement>('img[data-da-img]');
    if (img) {
      ev.preventDefault();
      const url = img.getAttribute('data-da-img') || img.src;
      const imgs = allImages();
      const idx = imgs.indexOf(url);
      // 表情/图标或引用缩略图可能不在 images 列表里：只单独预览这张，绝不能钳到 0 打开第一张无关实拍图
      if (idx >= 0) openLightbox(imgs, idx);
      else if (url) openLightbox([url], 0);
      return;
    }

    const actEl = target.closest<HTMLElement>('[data-act]');
    if (!actEl) return;
    const act = actEl.dataset['act'];

    switch (act) {
      case 'f-all':
        filter = 'all';
        paint();
        break;
      case 'f-op':
        filter = 'op';
        paint();
        break;
      case 'hot-top5':
        openHotSheet();
        break;
      case 'unfold': {
        const cid = actEl.dataset['cid'] ?? '';
        if (!cid) break;
        const collapsed = !foldedCollapsed.has(cid);
        if (collapsed) foldedCollapsed.add(cid);
        else foldedCollapsed.delete(cid);
        actEl.textContent = collapsed
          ? '豆瓣把这条折叠了 · 点击展开'
          : '豆瓣折叠了这条（内容照常显示） · 点击收起';
        const card = actEl.closest<HTMLElement>('.nu-comment');
        const bodyEl = card?.querySelector<HTMLElement>('[data-role="comment-body"]');
        if (bodyEl) bodyEl.style.display = collapsed ? 'none' : '';
        syncCommentCardSig(cid);
        break;
      }
      case 'more':
        openMoreSheet();
        break;
      case 'theme':
        openThemeSheet(shadow, themeName, (next) => {
          const wasDark = themeIsDark(themeName);
          themeName = next;
          writeTheme(themeName);
          void writeSharedTheme(themeName);
          syncChromeTheme(themeName);
          const nowDark = themeIsDark(themeName);
          // 明暗边界变了才去动原网页 / AI 面板，浅色系之间互相切换不折腾
          if (wasDark !== nowDark) toggleDarkEverywhere(nowDark);
          paint();
          showMiniToast(shadow, `主题：${themeById(themeName).label}`);
        });
        break;
      case 'share':
        openShareSheet();
        break;
      case 'font-size':
        openFontSheet();
        break;
      case 'expand-text': {
        const key = actEl.dataset['key'] ?? '';
        if (!key) break;
        const wasOpen = expandedTexts.has(key);
        const anchor = wasOpen ? captureAnchor() : null;
        if (wasOpen) expandedTexts.delete(key);
        else expandedTexts.add(key);
        const openNow = !wasOpen;
        if (key === 'post') {
          lastOpBodySig = openNow ? '1' : '0';
          const opBody = wrap.querySelector<HTMLElement>('[data-role="op-content"]');
          if (opBody) opBody.classList.toggle('nu-clamp', !openNow);
          actEl.textContent = openNow ? '收起' : `展开全文（约 ${opTextPlain.length} 字）`;
        } else {
          const card = actEl.closest<HTMLElement>('.nu-comment');
          const cBody = card?.querySelector<HTMLElement>('[data-role="comment-body"]');
          const item = commentByCid(key);
          const len = item ? commentTextOf(item).length : 0;
          if (cBody) cBody.classList.toggle('nu-clamp', !openNow);
          actEl.textContent = openNow ? '收起' : `展开全文（约 ${len} 字）`;
          syncCommentCardSig(key);
        }
        if (anchor) restoreAnchor(anchor);
        break;
      }
      case 'jump-latest': {
        const lastStart = Math.max(0, (totalPages - 1) * pageSize);
        const go = (): void => {
          const list = flatComments();
          const last = list[list.length - 1];
          const el = last ? wrap.querySelector<HTMLElement>(`.nu-comment[data-cid="${last.cid}"]`) : null;
          if (el) scrollToEl(el, { behavior: 'smooth', block: 'end' });
          else window.scrollTo({ top: document.documentElement?.scrollHeight ?? 0, behavior: 'smooth' });
        };
        if (pages.has(lastStart)) go();
        else void loadPageAt(lastStart, 'next').then(() => go());
        break;
      }
      case 'search-run':
        runSearch();
        break;
      case 'search-close':
        searchOpen = false;
        paint();
        break;
      case 'search-hit': {
        const cid = actEl.dataset['cid'] ?? '';
        if (cid) jumpToSearchHit(cid);
        break;
      }
      case 'refresh-latest':
        void refreshLatest();
        break;
      case 'entity-retry': {
        const eid = actEl.dataset['eid'] ?? '';
        if (eid) {
          entityErrors.delete(eid);
          loadEntity(eid);
        }
        break;
      }
      case 'entity-submit': {
        const eid = actEl.dataset['eid'] ?? '';
        if (eid) submitEntityAnswer(eid);
        break;
      }
      case 'entity-vote': {
        const eid = actEl.dataset['eid'] ?? '';
        if (eid) submitEntityVote(eid);
        break;
      }
      case 'quote-more': {
        const key = actEl.dataset['qkey'] ?? '';
        if (!key) break;
        if (quoteExpanded.has(key)) quoteExpanded.delete(key);
        else quoteExpanded.add(key);
        const box = actEl.closest<HTMLElement>('.nu-quote');
        const quotedText = box?.querySelector<HTMLElement>('.nu-quote-text');
        const qcid = box?.dataset['qcid'] ?? '';
        const target = qcid ? commentByCid(qcid) : undefined;
        // 被引用楼层还没加载时用发帖时抓到的 quoteText 展开；否则按钮点了没反应
        const owner = commentByCid(key);
        const full = target ? commentTextOf(target) : owner?.quoteText || '';
        if (box && quotedText && full) {
          const open = quoteExpanded.has(key);
          const author = box.dataset['qauthor'] ?? '';
          quotedText.innerHTML = `${author && full ? `<strong>${escapeHtml(author)}：</strong>` : ''}${escapeHtml(
            open ? full : `${full.slice(0, 50)}…`,
          )}<button class="nu-quote-more" data-act="quote-more" data-qkey="${escapeHtml(key)}">${open ? '收起' : '展开'}</button>`;
        }
        syncCommentCardSig(key);
        break;
      }
      case 'page-pick':
        openPageSheet();
        break;
      case 'dark':
        toggleDarkEverywhere(!wrap.classList.contains('dark'));
        break;
      case 'stats':
        openStatsSheet();
        break;
      case 'ai':
        openAiPanel('panel');
        break;
      case 'orig':
        saveReadFloor();
        puller.detach();
        setNativePullGesture('topic', false);
        switchOriginal();
        break;
      case 'open-reply':
        replyTo = null;
        openReplyDrawer();
        break;
      case 'reply-comment': {
        const cid = actEl.dataset['cid'] ?? '';
        replyTo = commentByCid(cid) ?? null;
        openReplyDrawer();
        break;
      }
      case 'vote-comment': {
        const cid = actEl.dataset['cid'] ?? '';
        const item = commentByCid(cid);
        if (!item) break;
        if (voteBusyCids.has(cid)) break;
        voteBusyCids.add(cid);
        actionTouched = true;
        const nextLiked = !item.isLiked;
        const applyVote = (liked: boolean, count?: number | null): void => {
          item.isLiked = liked;
          item.likes = count ?? Math.max(0, item.likes + (liked ? 1 : -1));
          const btn = Array.from(wrap.querySelectorAll<HTMLElement>('[data-act="vote-comment"]')).find(
            (b) => b.dataset['cid'] === cid,
          );
          if (btn) {
            btn.classList.toggle('on', item.isLiked);
            btn.textContent = `👍${item.likes > 0 ? ` ${item.likes}` : ''}`;
            syncCommentCardSig(cid);
          } else {
            paint();
          }
        };
        const countOf = (el: HTMLElement | null): number | null => {
          if (!el) return null;
          const text = (el.textContent ?? '').trim();
          const m = text.match(/(\d+)/);
          if (m?.[1]) return Number.parseInt(m[1], 10);
          // 0 赞时豆瓣按钮文字是裸「赞」（没有数字），返回 0 而不是 null，否则 0→1 / 1→0 永远判失败
          if (/赞|投票/.test(text)) return 0;
          return null;
        };

        void (async () => {
          const origBtn = findCommentVoteControl(cid);
          if (!origBtn) {
            // 常见情况：滚到后面的分页楼层，这些楼层是抓下来的、不在当前 DOM 里，
            // 页面上根本没有可点的按钮 —— 直接走接口，别在这里卡住。
            recordAction('vote-dom-miss', `cid=${cid} 当前 DOM 里没有这一层（多页阅读的常态）`);
          }
          if (origBtn) {
            const beforeCount = countOf(origBtn);
            const beforeLiked = readOriginalCommentLiked(cid);
            realClick(origBtn);
            await new Promise((r) => window.setTimeout(r, 700));

            const afterBtn = findCommentVoteControl(cid);
            const afterCount = countOf(afterBtn);
            const likesNow = readOriginalCommentLiked(cid);
            // 只记计数变化，不再记录「页面发了什么请求」（侦察器已移除，省掉每个请求一次 localStorage 写）
            recordAction(
              `vote-dom ${cid}`,
              `before=${beforeCount ?? '-'} after=${afterCount ?? '-'} liked=${String(beforeLiked)}->${String(likesNow)}`,
            );

            if (
              afterCount !== null &&
              beforeCount !== null &&
              (nextLiked ? afterCount > beforeCount : afterCount < beforeCount)
            ) {
              applyVote(nextLiked, afterCount);
              return;
            }
            if (likesNow === nextLiked && beforeLiked !== nextLiked) {
              applyVote(nextLiked, afterCount ?? undefined);
              return;
            }
          }

          // 兜底走移动接口（多页楼层 & 管理员关闭回复的帖子都靠这条路，ck 需从 cookie/页面兜底取）
          const res = await voteComment(post.topicId, cid, activeCk(), nextLiked);
          if (res.ok) {
            applyVote(nextLiked, res.voteCount);
            return;
          }
          showMiniToast(
            shadow,
            res.reason
              ? `点赞没成功：${res.reason}`
              : origBtn
                ? '豆瓣页面没有响应这次点赞（可在「🗄️ 缓存 → 动作日志」看详情）'
                : '点赞没成功，请稍后再试',
          );
        })()
          .catch((err: unknown) => {
            showMiniToast(shadow, `点赞出错：${err instanceof Error ? err.message : String(err)}`);
          })
          .finally(() => {
            voteBusyCids.delete(cid);
          });
        break;
      }
      case 'like-post': {
        const nextLiked = !post.isLiked;
        if (likeBusy) break;
        likeBusy = true;
        actionTouched = true;
        const applyLike = (liked: boolean, count?: number): void => {
          post.isLiked = liked;
          post.likeCount = count ?? Math.max(0, post.likeCount + (liked ? 1 : -1));
          const btn = wrap.querySelector<HTMLElement>('[data-act="like-post"]');
          if (btn) {
            btn.classList.toggle('on', post.isLiked);
            btn.textContent = `👍 ${post.likeCount || '赞'}`;
          } else {
            paint();
          }
        };
        void (async () => {
          // 1) 先点原页面：豆瓣的赞走它自己的接口，参数不用我们猜
          const control = document.querySelector<HTMLElement>(
            '.action-react .react-btn, .topic-opt .lnk-like, a[data-type="like"]',
          );
          const before = post.likeCount;
          if (control) {
            realClick(control);
            await new Promise((r) => window.setTimeout(r, 450));
            const state = await readTopicActionState(post.topicId);
            const moved = state
              ? state.reacted === nextLiked ||
                (nextLiked ? state.reactionCount > before : state.reactionCount < before)
              : false;
            if (state && moved) {
              applyLike(nextLiked, state.reactionCount);
              return;
            }
          }
          // 2) 原页面没反应 → 接口探测（几种 body 依次试，仍然靠回读校验）
          const res = await likeTopic(post.topicId, activeCk(), nextLiked);
          if (res.ok) {
            applyLike(nextLiked, res.state?.reactionCount ?? undefined);
            return;
          }
          showMiniToast(shadow, `点赞没成功：${res.reason}`);
        })()
          .catch((err: unknown) => {
            // 任何意外都要让用户看见，不能静默失败
            showMiniToast(shadow, `点赞出错：${err instanceof Error ? err.message : String(err)}`);
          })
          .finally(() => {
            likeBusy = false;
          });
        break;
      }
      case 'fav-post': {
        const nextCollected = !post.isCollected;
        if (favBusy) break;
        favBusy = true;
        actionTouched = true;
        const syncFavButton = (): void => {
          const btn = wrap.querySelector<HTMLElement>('[data-act="fav-post"]');
          if (btn) btn.textContent = post.isCollected ? '⭐ 已藏' : '☆ 收藏';
        };
        const applyCollected = (collected: boolean, note = ''): void => {
          post.isCollected = collected;
          syncFavButton();
          if (note) showMiniToast(shadow, note);
        };

        void (async () => {
          // 取消收藏：直接走 /uncollect
          if (!nextCollected) {
            const res = await collectTopic(post.topicId, activeCk(), false);
            if (res.ok) {
              applyCollected(res.state?.isCollected ?? false, res.reason);
              return;
            }
            showMiniToast(shadow, `取消收藏没成功：${res.reason}`);
            return;
          }

          // 收藏：接口要求 doulist_id，先问「收藏到哪」
          const remembered = (() => {
            try {
              return window.localStorage.getItem(DOULIST_KEY) ?? '';
            } catch {
              return '';
            }
          })();

          // 豆瓣页面自己点收藏时请求的就是 available_doulists（日志实锤 200），
          // 我们直接复用它拿收藏夹列表；不再点页面按钮、也不承接网页弹层
          // （那个弹层在选完豆列后会再弹“收藏理由”，点不掉）。
          const mergeDoulists = (base: DoulistEntry[], extra: DoulistEntry[]): DoulistEntry[] => {
            const seen = new Set(base.map((d) => d.id));
            const out = [...base];
            for (const d of extra) {
              if (seen.has(d.id)) continue;
              seen.add(d.id);
              out.push(d);
            }
            return out;
          };

          let doulists: DoulistEntry[] = await fetchAvailableDoulists(post.topicId, activeCk());
          if (doulists.length === 0) doulists = await loadCachedDoulists();

          // 接口只给公开豆列时，再从当前页面自己的数据里补私密豆列（纯 DOM 解析，不发请求）
          if (!doulists.some((d) => d.private)) {
            const inPage = findDoulistsInPage();
            if (inPage.length > 0) {
              doulists = mergeDoulists(doulists, inPage);
              recordAction('doulists-in-page', `found=${inPage.length} private=${inPage.filter((d) => d.private).length}`);
            }
          }
          if (doulists.length === 0) {
            // 兜底：跨页抓（iframe，等异步渲染）
            doulists = await fetchUserDoulists();
          }
          if (doulists.length > 0) {
            recordAction('doulists-ui', `found=${doulists.length} private=${doulists.filter((d) => d.private).length}`);
            void saveCachedDoulists(doulists, post.topicId);
          }

          // 有列表就直接选；没列表时选择器会出示手动粘贴入口（保证当天能收藏）
          const picked = await pickDoulist(doulists, remembered);
          if (!picked) return;
          try {
            window.localStorage.setItem(DOULIST_KEY, picked);
          } catch {
            /* ignore */
          }
          const res = await collectTopic(post.topicId, activeCk(), true, picked);
          if (res.ok) {
            applyCollected(true, res.reason);
            return;
          }
          // 记住的豆列失效（比如被删）就清掉，别让它一直坏下去
          if (/can't collect to doulist|doulist/i.test(res.reason)) {
            try {
              window.localStorage.removeItem(DOULIST_KEY);
            } catch {
              /* ignore */
            }
          }
          showMiniToast(shadow, `收藏没成功：${res.reason}`);
        })()
          .catch((err: unknown) => {
            showMiniToast(shadow, `收藏出错：${err instanceof Error ? err.message : String(err)}`);
          })
          .finally(() => {
            favBusy = false;
          });
        break;
      }
      case 'jump-quote': {
        const qcid = actEl.dataset['qcid'] ?? '';
        const qtext = actEl.dataset['qtext'] ?? '';
        // 先按 cid O(1) 定位：只发图没打字的楼层没有文字可匹配，只能靠 cid
        const hit =
          (qcid ? commentByCid(qcid) : undefined) ??
          (qtext ? flatComments().find((c) => c.contentHtml.includes(qtext.slice(0, 12))) : undefined);
        if (hit) {
          const el = wrap.querySelector<HTMLElement>(`.nu-comment[data-cid="${hit.cid}"]`);
          if (el) {
            scrollToEl(el, { behavior: 'smooth', block: 'center' });
            el.classList.add('flash');
            window.setTimeout(() => el.classList.remove('flash'), 1500);
            break;
          }
        }
        showMiniToast(shadow, '被引用的楼层不在已缓存的页里，往下翻或下拉加载一下再点');
        break;
      }
      case 'load-more': {
        if (loadingNext || !hasNextPage()) break;
        void loadPageAt(maxStart() + pageSize, 'next');
        break;
      }
      case 'load-prev': {
        if (loadingPrev || !hasPrevPage()) break;
        void loadPageAt(minStart() - pageSize, 'prev');
        break;
      }
      case 'resume-top': {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        (wrap.querySelector('.nu-resume-bar') as HTMLElement | null)?.setAttribute('hidden', '');
        break;
      }
      case 'resume-hide': {
        (wrap.querySelector('.nu-resume-bar') as HTMLElement | null)?.setAttribute('hidden', '');
        break;
      }
      case 'load-gap': {
        const start = Number.parseInt(actEl.dataset['start'] ?? '', 10);
        if (!Number.isFinite(start) || start < 0) break;
        void loadPageAt(start, 'prev');
        break;
      }
      case 'reload-page': {
        const start = Number.parseInt(actEl.dataset['start'] ?? '', 10);
        if (!Number.isFinite(start) || start < 0) break;
        void reloadShortPage(start, true);
        break;
      }
    }
  });

  // ---------- 长按自己的楼层：可删除 ----------
  // （myUid 优先同步取过；只有缓存也没有时才异步查一次）
  if (!myUid) {
    void resolveMyUid().then((uid) => {
      if (!uid || uid === myUid) return;
      myUid = uid;
      paint();
    });
  }
  /**
   * 长按弹菜单的阈值。
   *
   * 原来 520ms + 12px 容差，稍微按久一点就弹，而且和「页首往下拉加载上一页」抢手势。
   * 现在 1.5 秒、容差收到 8px，并且页面一开始滚动就取消 —— 拖动页面绝不会误弹。
   */
  const LONG_PRESS_MS = 1_500;
  const PRESS_TOLERANCE = 8;
  let pressTimer: number | null = null;
  let pressStart: { x: number; y: number } | null = null;

  const cancelPress = (): void => {
    if (pressTimer !== null) {
      window.clearTimeout(pressTimer);
      pressTimer = null;
    }
    pressStart = null;
  };

  const openCommentMenu = (cid: string): void => {
    const item = commentByCid(cid);
    if (!item) return;
    /*
     * 归属判定：只认两种硬证据。
     *
     *  1) 作者 id 与「我」一致；
     *  2) 原页面在这条评论下**真的**渲染了删除入口（remove_comment / lnk-delete）。
     *
     * 以前还有第三条「认不出我是谁就放开」，加上 `[class*="delete"]` 这种宽匹配，
     * 结果别人楼层长按也会出现「删除这条回复」—— 既是误导，也容易误删。
     * 现在宁可少给一个按钮：认不出来的楼层只给「复制」。
     */
    const probe = document.querySelector<HTMLElement>(
      `#comments [data-cid="${cid}"], #comments [id="${cid}"], #comments li[id="comment-${cid}"]`,
    );
    const hasSelfDelete = Boolean(
      probe?.querySelector('a[href*="remove_comment"], a.lnk-delete, [class*="comment-actions"] a[href*="delete"]'),
    );
    const uidMatched = Boolean(myUid) && Boolean(item.authorId) && item.authorId === myUid;
    const mine = uidMatched || hasSelfDelete;
    recordAction(
      'delete-probe',
      `cid=${cid} myUid=${myUid || '(unknown)'} authorId=${item.authorId || '(none)'} domDelete=${hasSelfDelete} allow=${mine}`,
    );
    shadow.querySelector('.nu-sheet-backdrop')?.remove();
    const backdrop = document.createElement('div');
    backdrop.className = 'nu-sheet-backdrop';
    const close = (): void => {
      backdrop.remove();
      setNativeOverlayLock('sheet', false);
    };
    backdrop.innerHTML = `
      <div class="nu-sheet">
        <div class="nu-sheet-head">
          <span>#${item.floor} ${escapeHtml(item.authorName)}</span>
          <button class="nu-act-btn" data-cmenu="close">关闭</button>
        </div>
        <div class="nu-sheet-body">
          <div class="nu-cmenu-actions">
            <button class="nu-doulist-row" data-cmenu="only-author">👤 只看 TA 的发言</button>
            <button class="nu-doulist-row" data-cmenu="copy">复制楼层正文</button>
            ${
              mine
                ? '<button class="nu-doulist-row danger" data-cmenu="delete" data-cid="' + escapeHtml(cid) + '">删除这条回复</button>'
                : ''
            }
          </div>
          ${mine ? '' : '<p class="nu-sheet-hint">只有你自己发的回复能删掉。</p>'}
        </div>
      </div>`;
    backdrop.addEventListener('click', (ev) => {
      const el = ev.target as HTMLElement;
      if (el === backdrop) {
        close();
        return;
      }
      const act = el.closest<HTMLElement>('[data-cmenu]')?.dataset['cmenu'];
      if (act === 'close') close();
      else if (act === 'only-author') {
        filter = {
          kind: 'author',
          authorKey: speakerKeyOf(item),
          authorName: item.authorName || 'TA',
        };
        close();
        paint();
        showMiniToast(shadow, `已筛选：只看 ${filter.authorName}`);
      } else if (act === 'copy') {
        const text = item.contentHtml.replace(/<[^>]+>/g, '').trim();
        void navigator.clipboard
          ?.writeText(text)
          .then(() => showMiniToast(shadow, '已复制'))
          .catch(() => showMiniToast(shadow, '这个环境不支持复制'));
        close();
      } else if (act === 'delete') {
        const target = el.closest<HTMLElement>('[data-cid]')?.dataset['cid'] ?? '';
        close();
        void deleteOwnComment(post.topicId, target, activeCk()).then((res) => {
          if (res.ok) {
            // 立刻从本地列表摘掉并重绘：不等服务端缓存，界面马上就有反馈
            for (const [start, list] of pages) {
              const kept = list.filter((c) => c.cid !== target);
              if (kept.length !== list.length) setPage(start, kept);
            }
            paint();
            showMiniToast(shadow, res.alreadyGone ? '这条回复已经不在了' : '已删除');
            // 后台再对一次服务端（有缓存滞后也不影响界面）
            void refreshAfterPost();
            return;
          }
          showMiniToast(shadow, `删除没成功：${res.reason}`);
        });
      }
    });
    applyThemeScope(backdrop, themeName);
    shadow.appendChild(backdrop);
    setNativeOverlayLock('sheet', true, close);
  };

  wrap.addEventListener(
    'touchstart',
    (ev) => {
      const el = (ev.target as HTMLElement).closest<HTMLElement>('.nu-comment[data-cid]');
      if (!el) return;
      const cid = el.dataset['cid'] ?? '';
      if (!cid) return;
      const touch = (ev as TouchEvent).touches[0];
      // 先清掉上一次的计时器，再落新的起点 ——
      // 反过来的话 cancelPress() 会把刚落下的 pressStart 又清成 null，
      // 于是「手指一动就取消」永远不会生效（以前就是这么误触的）。
      cancelPress();
      pressStart = { x: touch?.clientX ?? 0, y: touch?.clientY ?? 0 };
      pressTimer = window.setTimeout(() => {
        pressTimer = null;
        openCommentMenu(cid);
      }, LONG_PRESS_MS);
    },
    { passive: true },
  );
  wrap.addEventListener(
    'touchmove',
    (ev) => {
      if (pressTimer === null || !pressStart) return;
      const touch = (ev as TouchEvent).touches[0];
      if (!touch) return;
      if (
        Math.abs(touch.clientX - pressStart.x) > PRESS_TOLERANCE ||
        Math.abs(touch.clientY - pressStart.y) > PRESS_TOLERANCE
      ) {
        cancelPress();
      }
    },
    { passive: true },
  );
  wrap.addEventListener('touchend', cancelPress, { passive: true });
  wrap.addEventListener('touchcancel', cancelPress, { passive: true });

  // 点链接离开本楼前先把「读到第几层」落到缓存里，回来直接跳回这一层
  wrap.addEventListener(
    'click',
    (ev) => {
      if ((ev.target as HTMLElement).closest('a[href]')) saveReadFloor();
    },
    true,
  );

  let lastSavedFloor = 0;
  const saveReadFloor = (): void => {
    // 定位阅读（从通知点进来）不写进度，也不动「上次看到这里」的分界位置
    if (jumpMode || destroyed || cacheCleared) return;
    const floor = detectTopFloor();
    if (floor > 0 && floor !== lastSavedFloor) {
      lastSavedFloor = floor;
      writeCachedReadFloor(post.topicId, floor);
      updateHistoryFloor(post.topicId, floor);
    }
    syncTopicRead();
  };

  const detectTopFloor = (): number => {
    const el = findFirstVisibleFloorEl(48);
    return el ? Number.parseInt(el.dataset['floor'] ?? '0', 10) || 0 : 0;
  };

  // ---------- 滚动三合一：单帧 rAF 合流 + 二分楼层定位 + 自动续页 + 35B 微键记忆楼层 ----------
  const scheduleFrame =
    window.requestAnimationFrame?.bind(window) ??
    ((cb: FrameRequestCallback) => window.setTimeout(() => cb(Date.now()), 16));
  let scrollFramePending = false;
  let autoLoadTimer: number | null = null;

  const onTopicScroll = (): void => {
    if (!wrap.isConnected) {
      window.removeEventListener('scroll', onTopicScroll);
      return;
    }
    if (pressTimer !== null) cancelPress();
    if (!scrollFramePending) {
      scrollFramePending = true;
      scheduleFrame(() => {
        scrollFramePending = false;
        if (!wrap.isConnected) return;
        syncJumpLatest();
        syncPageChip();
      });
    }
    if (savedFloorTimer !== null) window.clearTimeout(savedFloorTimer);
    savedFloorTimer = window.setTimeout(() => {
      savedFloorTimer = null;
      saveReadFloor();
    }, 600);

    if (autoLoadTimer !== null) window.clearTimeout(autoLoadTimer);
    autoLoadTimer = window.setTimeout(() => {
      autoLoadTimer = null;
      if (loadingNext || loadingPrev || filter !== 'all') return;
      if (!hasNextPage()) return;
      const docEl = document.documentElement;
      const nearBottom = (window.scrollY || 0) + window.innerHeight >= docEl.scrollHeight - 900;
      if (nearBottom) void loadPageAt(maxStart() + pageSize, 'next');
    }, 180);
  };
  window.addEventListener('scroll', onTopicScroll, { passive: true });

  const onTopicVisibilityChange = (): void => {
    if (!wrap.isConnected) {
      document.removeEventListener('visibilitychange', onTopicVisibilityChange);
      return;
    }
    if (document.visibilityState === 'hidden') saveReadFloor();
  };
  document.addEventListener('visibilitychange', onTopicVisibilityChange);

  const onTopicPageHide = (ev: PageTransitionEvent): void => {
    cancelPress();
    if (destroyed) return;
    saveReadFloor();
    if (ev.persisted) return;
    window.removeEventListener('scroll', onTopicScroll);
    document.removeEventListener('visibilitychange', onTopicVisibilityChange);
    puller.detach();
    setNativePullGesture('topic', false);
  };
  window.addEventListener('pagehide', onTopicPageHide);

  registerThemeApplier(() => {
    themeName = readTheme();
    paint();
  });
  paint();
  syncPullGestureMode();
  syncChromeTheme(themeName);
  for (const e of postEntities) loadEntity(e.id);
  // 设置页可能刚换过主题：进楼时对齐一次
  void readSharedTheme().then((shared) => {
    if (destroyed) return;
    if (!shared || shared === themeName) return;
    themeName = shared;
    writeTheme(shared);
    paint();
  });

  /**
   * 最后一页永远重抓。
   *
   * 楼是按页增长的：新回复都加在**最后一页**，而最后一页往往早就在缓存里了，
   * 于是「缓存过的楼层都显示、最新的十层不显示」——刷新也只刷新第 1 页。
   * 这里进楼就在后台把最后一页重新抓一遍并合并，最新楼层立刻补上。
   */
  const lastStart = Math.max(0, (totalPages - 1) * pageSize);
  if (lastStart !== entryStart && pages.has(lastStart)) {
    void (async () => {
      const epoch = cacheEpoch;
      try {
        const fresh = await fetchPage(lastStart);
        if (destroyed) return;
        if (fresh.length === 0) return;
        const before = pages.get(lastStart) ?? [];
        const changed = fresh.length !== before.length;
        setPage(lastStart, fresh);
        persistFetchedPages([{ start: lastStart, list: fresh }], epoch);
        syncTopicRead();
        if (changed) {
          const anchor = captureAnchor();
          paint();
          restoreAnchor(anchor);
        }
      } catch {
        /* 后台补抓失败不影响阅读，用户下拉即可 */
      }
    })();
  }

  /**
   * 缓存残页自动补全：
   *  1. **高优（不截断）**：所有已不再是末页、但缓存条数 < pageSize 的页（典型场景：上次看到 513 层时
   *     第 6 页还是末页只缓存了 13 条，后来楼涨到 600+ 层有了第 7 页，如果按距第 1 页距离 `.slice(0, 2)`
   *     只补第 2、3 页，第 6 页就会一直卡在 13 条、从 513 直接跳 600 并误报「豆瓣删了 87 条」）。
   *     这类残页进楼立刻全部后台补抓。
   *  2. **低优（延后 1.2s，最多 2 页）**：离当前页最近的满页，用来捕捉豆瓣删楼引起的中间页前移。
   */
  const shortStarts = shortUnverifiedStarts();
  if (shortStarts.length > 0) {
    void (async () => {
      const batch: Array<{ start: number; list: ParsedTopicComment[] }> = [];
      const batchEpoch = cacheEpoch;
      for (const start of shortStarts) {
        if (destroyed) break;
        await reloadShortPage(start, false, batch);
      }
      persistFetchedPages(batch, batchEpoch);
    })();
  }

  const shortStartSet = new Set(shortStarts);
  const staleTargets = sortedStarts()
    .filter((s) => s !== entryStart && !shortStartSet.has(s) && !verifiedPages.has(s))
    .sort((a, b) => Math.abs(a - entryStart) - Math.abs(b - entryStart))
    .slice(0, 2);
  if (staleTargets.length > 0) {
    // 延后 1.2s 再补：先把首屏渲染完，别和首屏抢带宽
    staleRefreshTimer = window.setTimeout(() => {
      staleRefreshTimer = null;
    void (async () => {
      if (destroyed) return;
      const epoch = cacheEpoch;
      let changed = false;
      const fetchedPages: Array<{ start: number; list: ParsedTopicComment[] }> = [];
      for (const start of staleTargets) {
        if (destroyed) break;
        try {
          const fresh = await fetchPage(start);
          if (destroyed) return;
          if (fresh.length === 0) continue;
          fetchedPages.push({ start, list: fresh });
          const before = pages.get(start) ?? [];
          const sameShape = sameComments(before, fresh);
          if (sameShape) continue;
          setPage(start, fresh);
          changed = true;
        } catch {
          /* 单页失败不影响其它页，用户下拉即可重试 */
        }
      }
      persistFetchedPages(fetchedPages, epoch);
      if (!changed || destroyed) return;
      syncTopicRead();
      const anchor = captureAnchor();
      paint();
      restoreAnchor(anchor);
    })();
    }, 1200);
  }

  /**
   * 收藏/点赞的真值以豆瓣接口为准。
   *
   * 网页里的「已收藏」类名经常是渲染时的旧状态（我们又是通过接口操作的），
   * 所以进楼时拉一次真值，只就地改按钮，不做整页重绘（免得打断阅读位置）。
   */
  void readTopicActionState(post.topicId).then((state) => {
    if (!state || actionTouched || destroyed || !wrap.isConnected) return;
    let changed = false;
    if (state.isCollected !== post.isCollected) {
      post.isCollected = state.isCollected;
      changed = true;
    }
    if (Number.isFinite(state.reactionCount) && state.reactionCount !== post.likeCount) {
      post.likeCount = state.reactionCount;
      changed = true;
    }
    if (state.reacted !== null && state.reacted !== post.isLiked) {
      post.isLiked = state.reacted;
      changed = true;
    }
    if (!changed) return;
    const favBtn = wrap.querySelector<HTMLElement>('[data-act="fav-post"]');
    if (favBtn) favBtn.textContent = post.isCollected ? '⭐ 已藏' : '☆ 收藏';
    const likeBtn = wrap.querySelector<HTMLElement>('[data-act="like-post"]');
    if (likeBtn) {
      likeBtn.classList.toggle('on', post.isLiked);
      likeBtn.textContent = `👍 ${post.likeCount || '赞'}`;
    }
  });

  // 历史条目会带 #da_floor=N（兼容旧 ?da_floor=N）：这一层优先于缓存里的阅读位置
  if (jumpFloor > 0) restoreFloor = jumpFloor;

  /**
   * 从「我的 → 获赞 / 我被回复 / 我回过的」点进来的楼层定位：
   *  - 获赞 / 我被回复：带 cid，按 cid 定位（不依赖会漂移的楼层号）；
   *  - 我回过的：豆瓣列表不给 cid，按当前账号 uid 从末页往前找最新一条自己的回复并高亮定位。
   */
  if (jumpCid || jumpMine) {
    showMiniToast(shadow, jumpMine ? '定位你的回复：这次进楼不记阅读进度' : '只看这一条：这次进楼不记阅读进度');
    const reveal = (el: HTMLElement): void => {
      const targetCid = el.dataset['cid'] ?? '';
      alignBelowSticky(el, 88);
      el.classList.add('nu-cid-focus');
      window.setTimeout(() => el.classList.remove('nu-cid-focus'), 1800);
      // 若上方楼层图片异步撑开或刚补抓完导致目标被推离视口顶/底，260ms 后再按最新位置轻校一次（若用户自己已手动触屏则放弃）
      let userTouched = false;
      const onTouch = (): void => {
        userTouched = true;
      };
      wrap.addEventListener('touchstart', onTouch, { once: true, passive: true });
      window.setTimeout(() => {
        wrap.removeEventListener('touchstart', onTouch);
        if (userTouched || destroyed || !wrap.isConnected || wrap.ownerDocument !== document) return;
        const freshEl = targetCid ? wrap.querySelector<HTMLElement>(`.nu-comment[data-cid="${targetCid}"]`) : el;
        if (!freshEl) return;
        const rect = freshEl.getBoundingClientRect();
        const stickyEl = wrap.querySelector<HTMLElement>('.nu-topic-sticky');
        const stickyBottom = stickyEl ? Math.max(0, stickyEl.getBoundingClientRect().bottom) : 0;
        const minTop = stickyBottom > 0 ? stickyBottom + 6 : 88;
        const viewH = window.innerHeight || 0;
        if (rect.top < minTop - 12 || (viewH > 0 && rect.top > viewH - 120)) {
          alignBelowSticky(freshEl, 88);
        }
      }, 260);
    };

    const revealComment = (hit: ParsedTopicComment | null | undefined): boolean => {
      if (!hit) return false;
      const el = wrap.querySelector<HTMLElement>(`.nu-comment[data-cid="${hit.cid}"]`);
      if (!el) return false;
      reveal(el);
      return true;
    };

    const jumpToCid = async (): Promise<void> => {
      const findByCid = (): ParsedTopicComment | undefined =>
        flatComments().find((c) => c.cid.replace(/^comment-/, '') === jumpCid);
      if (revealComment(findByCid())) return;

      // 以前用 minStart() - pageSize 往前找，只要缓存里有第 1 页（start=0），minStart() 就是 0，
      // hasPrevPage() 直接返回 false 导致根本不往回翻！这里改成显式候选页队列：
      //  1) 若入口带 start > 0（删楼可能让目标漂移 1~2 页），先探邻近页；
      //  2) 再从末页逐页往前扫，最多发 16 次网络请求。
      const attempted = new Set<number>();
      let budget = 16;
      const probeStart = async (s: number): Promise<'found' | 'miss' | 'stop'> => {
        if (destroyed) return 'stop';
        if (s < 0 || attempted.has(s)) return 'miss';
        attempted.add(s);
        if (pages.has(s)) return revealComment(findByCid()) ? 'found' : 'miss';
        if (emptyPages.has(s) || budget <= 0) return 'miss';
        budget -= 1;
        const ok = await loadPageAt(s, s < minStart() ? 'prev' : 'next');
        if (destroyed) return 'stop';
        if (!ok) return 'stop';
        return revealComment(findByCid()) ? 'found' : 'miss';
      };

      if (entryStart > 0) {
        const maxS = Math.max(0, (totalPages - 1) * pageSize);
        for (const s of [
          entryStart - pageSize,
          entryStart + pageSize,
          entryStart - 2 * pageSize,
          entryStart + 2 * pageSize,
        ]) {
          if (s < 0 || s > maxS) continue;
          const r = await probeStart(s);
          if (r === 'found' || r === 'stop') return;
        }
      }

      let tail = Math.max(0, (totalPages - 1) * pageSize);
      const tailRes = await probeStart(tail);
      if (tailRes === 'found' || tailRes === 'stop') return;
      // 拉完末页后 totalPages 可能增长，先把新长出来的真正末页扫掉
      const refreshedTail = Math.max(0, (totalPages - 1) * pageSize);
      if (refreshedTail > tail) {
        for (let s = refreshedTail; s > tail && budget > 0; s -= pageSize) {
          const r = await probeStart(s);
          if (r === 'found' || r === 'stop') return;
        }
        tail = refreshedTail;
      }
      for (let s = tail - pageSize; s >= 0 && budget > 0; s -= pageSize) {
        const r = await probeStart(s);
        if (r === 'found' || r === 'stop') return;
      }
      if (!destroyed) showMiniToast(shadow, '没找到这条回复，可能已被删除，或楼层太靠前');
    };

    const jumpToMine = async (): Promise<void> => {
      if (!myUid) {
        const resolved = await resolveMyUid(document);
        if (destroyed) return;
        if (resolved) {
          myUid = resolved;
          paint();
        }
      }
      if (!myUid) {
        if (!destroyed) showMiniToast(shadow, '未能识别当前账号，无法定位你的回复');
        return;
      }
      const latestMineIn = (start: number): ParsedTopicComment | null => {
        const list = pages.get(start) ?? [];
        for (let i = list.length - 1; i >= 0; i -= 1) {
          const c = list[i];
          if (c && c.authorId === myUid) return c;
        }
        return null;
      };
      if (totalPages <= 1) {
        if (revealComment(latestMineIn(entryStart))) return;
      }
      const attempted = new Set<number>();
      let budget = 16;
      const probePageForMine = async (s: number): Promise<'found' | 'miss' | 'stop'> => {
        if (destroyed) return 'stop';
        if (s < 0 || attempted.has(s)) return 'miss';
        attempted.add(s);
        if (!pages.has(s)) {
          if (emptyPages.has(s) || budget <= 0) return 'miss';
          budget -= 1;
          const ok = await loadPageAt(s, s < minStart() ? 'prev' : 'next');
          if (destroyed) return 'stop';
          if (!ok) return 'stop';
        }
        return revealComment(latestMineIn(s)) ? 'found' : 'miss';
      };
      let tail = Math.max(0, (totalPages - 1) * pageSize);
      const tailRes = await probePageForMine(tail);
      if (tailRes === 'found' || tailRes === 'stop') return;
      const refreshedTail = Math.max(0, (totalPages - 1) * pageSize);
      if (refreshedTail > tail) {
        for (let s = refreshedTail; s > tail && budget > 0; s -= pageSize) {
          const r = await probePageForMine(s);
          if (r === 'found' || r === 'stop') return;
        }
        tail = refreshedTail;
      }
      for (let s = tail - pageSize; s >= 0 && budget > 0; s -= pageSize) {
        const r = await probePageForMine(s);
        if (r === 'found' || r === 'stop') return;
      }
      // 兜底：若楼很长超过 16 页，但更早的已缓存/首屏页里有我的回复，至少跳到其中最新的一层
      for (const s of [...sortedStarts()].reverse()) {
        if (revealComment(latestMineIn(s))) return;
      }
      if (!destroyed) showMiniToast(shadow, '没找到你的回复，可能已被删除，或楼层太靠前');
    };

    const raf2 =
      window.requestAnimationFrame ?? ((cb: FrameRequestCallback) => window.setTimeout(cb, 16));
    raf2(() => {
      void (jumpCid ? jumpToCid() : jumpToMine());
    });
  }

  // ---------- 恢复上次阅读位置（必要时先把那一页补下来） ----------
  // 注意：从「我的 → 获赞 / 回复」点进来时（jumpCid）**不能**跳回上次阅读位置，
  // 否则那个定位会把用户拽回老地方，看起来就像「跳转没生效」。
  if (restoreFloor > 0 && !jumpMode) {
    const targetFloor = restoreFloor;
    const jump = (): boolean => {
      const el = wrap.querySelector<HTMLElement>(`.nu-comment[data-floor="${targetFloor}"]`);
      if (!el) return false;
      alignBelowSticky(el, 52);
      return true;
    };
    const scheduleRealign = (): void => {
      window.setTimeout(() => {
        if (destroyed || !wrap.isConnected) return;
        const el = wrap.querySelector<HTMLElement>(`.nu-comment[data-floor="${targetFloor}"]`);
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const stickyEl = wrap.querySelector<HTMLElement>('.nu-topic-sticky');
        const stickyBottom = stickyEl ? Math.max(0, stickyEl.getBoundingClientRect().bottom) : 0;
        const minTop = stickyBottom > 0 ? stickyBottom + 6 : 52;
        const viewH = window.innerHeight || 0;
        if (rect.top < minTop - 12 || (viewH > 0 && rect.top > viewH - 120)) alignBelowSticky(el, 52);
      }, 260);
    };
    const jumpAndAlign = (): boolean => {
      if (!jump()) return false;
      scheduleRealign();
      return true;
    };
    const showResumeBar = (): void => {
      const bar = wrap.querySelector<HTMLElement>('.nu-resume-bar');
      const text = bar?.querySelector<HTMLElement>('[data-role="resume-text"]');
      if (!bar) return;
      if (text) text.textContent = `上次读到 #${targetFloor}`;
      bar.removeAttribute('hidden');
    };
    const raf = window.requestAnimationFrame ?? ((cb: FrameRequestCallback) => window.setTimeout(cb, 16));
    raf(() => {
      if (jumpAndAlign()) {
        showResumeBar();
        showMiniToast(shadow, `已回到上次阅读位置 #${targetFloor}`);
        return;
      }
      // 目标楼层所在页可能没缓存，也可能入口页在目标页之后：直接按楼层算目标页，
      // 缺页时向后/向前补齐（不再只往后补 4 页）
      void (async () => {
        const targetStart = Math.max(0, Math.floor((targetFloor - 1) / pageSize) * pageSize);
        for (let i = 0; i < 8; i += 1) {
          if (destroyed) return;
          if (jumpAndAlign()) {
            showResumeBar();
            showMiniToast(shadow, `已回到上次阅读位置 #${targetFloor}`);
            return;
          }
          if (!pages.has(targetStart) && !emptyPages.has(targetStart)) {
            const ok = await loadPageAt(targetStart, targetStart < minStart() ? 'prev' : 'next');
            if (!ok) break;
            continue;
          }
          if (maxLoadedFloor() < targetFloor && hasNextPage()) {
            const ok = await loadPageAt(maxStart() + pageSize, 'next');
            if (!ok) break;
            continue;
          }
          if (minStart() > 0) {
            const ok = await loadPageAt(minStart() - pageSize, 'prev');
            if (!ok) break;
            continue;
          }
          break;
        }
        if (!destroyed) showMiniToast(shadow, `上次读到 #${targetFloor}，往下翻可继续`);
      })();
    });
  }

  /**
   * 顶栏刷新按钮在楼内 = 把缓存里的页全部铺出来。
   *
   * 不再整页重载：重载会丢当前页、丢滚动位置，而用户多半只想看「我缓存过的那些页」。
   * 缓存里有洞也不怕 —— 页面上的「第 N 页还没缓存」按钮照旧能单独补。
   */
  const loadAllCached = (): void => {
    const cached = readCachedTopic(post.topicId);
    if (!cached) {
      showMiniToast(shadow, '这栋楼还没有缓存');
      return;
    }
    totalPages = Math.max(totalPages, cached.totalPages || 0);
    const starts = cachedPageStarts(cached);
    let added = 0;
    for (const start of starts) {
      if (pages.has(start)) continue;
      const list = cached.pages[String(start)]?.comments;
      if (list && list.length > 0) {
        setPage(start, [...list]);
        added += 1;
      }
    }
    if (added === 0) {
      showMiniToast(shadow, `缓存里的 ${starts.length} 页都已经在页面上了`);
      return;
    }
    const anchor = captureAnchor();
    paint();
    restoreAnchor(anchor);
    showMiniToast(shadow, `已载入 ${added} 页缓存（缓存共 ${starts.length} 页）`);
  };
  (window as unknown as { __daLoadAllCached?: () => void }).__daLoadAllCached = loadAllCached;

  const destroy = (): void => {
    if (destroyed) return;
    destroyed = true;
    try {
      currentReplyClose?.();
    } catch {
      /* ignore */
    }
    currentReplyClose = null;
    if (activeDoulistPicker) {
      const finishPicker = activeDoulistPicker;
      activeDoulistPicker = null;
      try {
        finishPicker(null);
      } catch {
        /* ignore */
      }
    }
    window.removeEventListener('scroll', onTopicScroll);
    document.removeEventListener('visibilitychange', onTopicVisibilityChange);
    window.removeEventListener('pagehide', onTopicPageHide);
    puller.detach();
    setNativePullGesture('topic', false);
    for (const t of [savedFloorTimer, autoLoadTimer, pressTimer, initialCacheTimer, staleRefreshTimer]) {
      if (t !== null) window.clearTimeout(t);
    }
    savedFloorTimer = null;
    autoLoadTimer = null;
    pressTimer = null;
    initialCacheTimer = null;
    staleRefreshTimer = null;
    delete (window as unknown as { __daLoadAllCached?: () => void }).__daLoadAllCached;
    delete (window as unknown as { __daApplyTheme?: () => void }).__daApplyTheme;
    delete (window as unknown as { __daGroupResume?: () => void }).__daGroupResume;
  };

  return {
    setDark: (dark: boolean) => {
      wrap.classList.toggle('dark', dark);
      pullHint.classList.toggle('dark', dark);
      paint();
    },
    destroy,
  };
}

/** 挂载准原生小组列表视图 */
function renderGroupShell(
  shadow: ShadowRoot,
  initial: ParsedGroupPage,
  switchOriginal: () => void,
): NativeShellHandle {
  const style = document.createElement('style');
  style.textContent = NATIVE_UI_CSS;
  shadow.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = isDarkPreferred() ? 'nu-wrap nu-theme-scope dark' : 'nu-wrap nu-theme-scope';
  shadow.appendChild(wrap);

  let destroyed = false;
  const threads: ParsedGroupThread[] = [...initial.threads];
  let nextPageUrl = initial.nextPageUrl;
  let loadingMore = false;
  let hasLoadedExtraPages = false;
  let introOpen = false;
  let refreshingGroup = false;
  let lastGroupRefreshAt = 0;

  let reads: TopicReadState = loadTopicReads();

  /** 加在「N 回复」旁边的小标记：未读 / 已读 / +N 新回复 */
  const readPill = (topicId: string, replies: number): string => {
    const state = classifyReadState(reads[topicId], replies);
    if (state.kind === 'unread') return '<span class="nu-read-pill unread" title="还没看过这楼">未读</span>';
    if (state.kind === 'updated') {
      return `<span class="nu-read-pill updated" title="上次看时只有 ${
        reads[topicId]?.seenReplies ?? 0
      } 条回复">+${state.fresh} 新</span>`;
    }
    return '<span class="nu-read-pill read" title="看过了，没有新回复">已读</span>';
  };

  /** 一条帖子卡片（翻页追加时复用同一份 HTML，避免两处渲染走样） */
  const cardHtml = (t: ParsedGroupThread): string => `
          <a class="nu-thread-card" href="${escapeHtml(t.url)}" data-gact="open-thread" data-tid="${escapeHtml(t.topicId)}" data-replies="${t.replies}">
            <div class="nu-thread-title">
              ${t.isTop ? '<span class="nu-tag top">置顶</span>' : ''}
              ${t.isElite ? '<span class="nu-tag elite">精</span>' : ''}
              ${escapeHtml(t.title)}
            </div>
            <div class="nu-thread-meta">
              <span class="nu-thread-author">${escapeHtml(t.authorName || '组员')}${t.lastReply ? ` · ${escapeHtml(t.lastReply)}` : ''}</span>
              <span class="nu-reply-pill">${t.replies > 0 ? `${t.replies} 回复` : '0 回复'}</span>
              ${readPill(t.topicId, t.replies)}
            </div>
          </a>`;

  const footHtml = (): string => {
    if (loadingMore) return '<button class="nu-load-more" data-gact="load-more" disabled>正在加载更多帖子…</button>';
    if (!nextPageUrl) return `<div class="nu-list-end">已经到底了 · 共 ${threads.length} 条</div>`;
    return `<button class="nu-load-more" data-gact="load-more">加载更多帖子（已显示 ${threads.length} 条）</button>`;
  };

  const refreshFoot = (): void => {
    const foot = wrap.querySelector('.nu-list-foot');
    if (foot) foot.innerHTML = footHtml();
  };

  /** 只往列表尾巴上追加，不重绘整页 —— 否则滚动位置会被拉回顶部 */
  const appendCards = (fresh: ParsedGroupThread[]): void => {
    const list = wrap.querySelector('.nu-thread-list');
    if (!list || fresh.length === 0) return;
    const visibleAdd = eliteOnly ? fresh.filter((t) => t.isElite) : fresh;
    list.insertAdjacentHTML('beforeend', visibleAdd.map(cardHtml).join(''));
  };

  let emptyPages = 0;
  /** 只看精华（加精的帖子） */
  let eliteOnly = false;
  const shownThreads = (): ParsedGroupThread[] => (eliteOnly ? threads.filter((t) => t.isElite) : threads);

  /**
   * 往后翻一页。豆丁页脚只给数字页码、不给 next 链接，
   * 早期实现因此永远停在第一页（每页 30 条之后再也翻不到）。
   */
  const loadMore = async (): Promise<void> => {
    if (!nextPageUrl || loadingMore || destroyed) return;
    loadingMore = true;
    refreshFoot();
    try {
      // 空页（整页都是重复置顶帖）时接着翻下一页；用循环而不是递归，loadingMore 只在最外层复位
      let guard = 0;
      while (nextPageUrl && guard < 4 && !destroyed) {
        guard += 1;
        const targetUrl = nextPageUrl;
        let resp: Response;
        try {
          resp = await fetch(targetUrl, { credentials: 'include' });
        } catch {
          showMiniToast(shadow, '加载更多失败，稍后再试');
          return;
        }
        if (!resp.ok) {
          // 保留 nextPageUrl，让用户/自动翻页可重试
          showMiniToast(shadow, `加载更多失败（HTTP ${resp.status}），稍后再试`);
          return;
        }
        const html = await resp.text();
        if (destroyed) return;
        const doc = parseHtml(html);
        const page = parseGroupFromDoc(doc, targetUrl);
        const more = page?.threads ?? parseGroupThreadsFromDoc(doc, targetUrl);
        const seen = new Set(threads.map((x) => x.topicId));
        const fresh = more.filter((x) => !seen.has(x.topicId));
        for (const x of fresh) threads.push(x);
        if (fresh.length > 0) hasLoadedExtraPages = true;
        nextPageUrl = page ? page.nextPageUrl : null;
        appendCards(fresh);
        if (fresh.length === 0 && nextPageUrl) {
          emptyPages += 1;
          if (emptyPages > 3) {
            nextPageUrl = null;
            return;
          }
          continue;
        }
        emptyPages = 0;
        return;
      }
    } finally {
      loadingMore = false;
      if (!destroyed) {
        refreshFoot();
        armAutoLoad();
      }
    }
  };

  /** 滚到列表底部就自动翻页；不支持 IntersectionObserver 时保留按钮手动点 */
  let observer: IntersectionObserver | null = null;
  const armAutoLoad = (): void => {
    if (destroyed) return;
    if (typeof IntersectionObserver === 'undefined') return;
    observer?.disconnect();
    const btn = wrap.querySelector<HTMLElement>('[data-gact="load-more"]');
    if (!btn) return;
    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMore();
      },
      { rootMargin: '320px 0px' },
    );
    observer.observe(btn);
  };

  let themeName: ThemeName = readTheme();

  const paint = (): void => {
    if (destroyed) return;
    syncPageBackdrop(themeName);
    wrap.dataset['theme'] = themeName;
    wrap.classList.toggle('dark', themeIsDark(themeName));
    const h = initial.header;
    wrap.innerHTML = `
      <div class="nu-group-head">
        <div class="nu-group-top">
          ${h.icon ? `<img class="nu-group-icon" src="${escapeHtml(h.icon)}" alt="" />` : ''}
          <div style="flex:1;min-width:0">
            <h1 class="nu-group-title">${escapeHtml(h.groupName)}</h1>
            ${h.memberText ? `<div class="nu-sub">${escapeHtml(h.memberText)}</div>` : ''}
          </div>
          ${h.joinUrl ? `<a class="nu-group-join" href="${escapeHtml(h.joinUrl)}">${escapeHtml(h.joinText || '加入小组')}</a>` : ''}
        </div>
        ${
          h.introText
            ? `<button class="nu-intro-bar" data-gact="toggle-intro">${
                introOpen ? `▼ ${escapeHtml(h.introText)}` : '▶ 小组简介 / 组规（已收起，点击查看）'
              }</button>`
            : ''
        }
      </div>

      <div class="nu-sticky nu-group-bar">
        ${
          h.tabs.length > 0
            ? `<div class="nu-group-row">
                ${h.tabs
                  .map(
                    (t) =>
                      `<a class="nu-chip ${t.active ? 'on' : ''}" href="${escapeHtml(
                        t.url,
                      )}" style="text-decoration:none">${escapeHtml(t.label)}</a>`,
                  )
                  .join('')}
                ${
                  h.newTopicUrl
                    ? `<a class="nu-chip" href="${escapeHtml(h.newTopicUrl)}" style="text-decoration:none">✏️ 发帖</a>`
                    : ''
                }
              </div>`
            : ''
        }
        <div class="nu-group-row">
          ${
            h.tabs.length === 0 && h.newTopicUrl
              ? `<a class="nu-chip" href="${escapeHtml(h.newTopicUrl)}" style="text-decoration:none">✏️ 发帖</a>`
              : ''
          }
          <button class="nu-chip ${eliteOnly ? 'on' : ''}" data-gact="elite" title="只看加精的帖子">✨ 精华</button>
          ${initial.isSpecificGroup && !((typeof __DA_READER_ONLY__ !== 'undefined' && __DA_READER_ONLY__ === true) || Boolean((window as unknown as { __DA_READER_ONLY__?: boolean }).__DA_READER_ONLY__)) ? '<button class="nu-chip" data-gact="lexicon">📖 词典</button>' : ''}
          ${initial.isSpecificGroup && !((typeof __DA_READER_ONLY__ !== 'undefined' && __DA_READER_ONLY__ === true) || Boolean((window as unknown as { __DA_READER_ONLY__?: boolean }).__DA_READER_ONLY__)) ? '<button class="nu-chip ai" data-gact="batch">批量分析</button>' : ''}
          <button class="nu-chip" data-gact="theme" title="主题">🎨 ${themeById(themeName).label}</button>
        </div>
      </div>

      <div class="nu-thread-list">${shownThreads().map(cardHtml).join('')}</div>
      <div class="nu-list-foot">${footHtml()}</div>
    `;
    armAutoLoad();
  };

  wrap.addEventListener('click', (ev) => {
    const actEl = (ev.target as HTMLElement).closest<HTMLElement>('[data-gact]');
    if (!actEl) return;
    const act = actEl.dataset['gact'];
    if (act === 'toggle-intro') {
      introOpen = !introOpen;
      paint();
    } else if (act === 'elite') {
      eliteOnly = !eliteOnly;
      paint();
      if (eliteOnly && shownThreads().length === 0) showMiniToast(shadow, '这页没有加精的帖子');
    } else if (act === 'theme') {
      openThemeSheet(shadow, themeName, (next) => {
        const wasDark = themeIsDark(themeName);
        themeName = next;
        writeTheme(themeName);
        void writeSharedTheme(themeName);
        syncChromeTheme(themeName);
        if (wasDark !== themeIsDark(themeName)) toggleDarkEverywhere(themeIsDark(themeName));
        paint();
      });
    } else if (act === 'batch') {
      openAiPanel('batch');
    } else if (act === 'lexicon') {
      openAiPanel('lexicon');
    } else if (act === 'orig') {
      switchOriginal();
    } else if (act === 'open-thread') {
      // 记「这楼我看到第几条回复了」，回到列表就能显示 已读 / +N 新
      const tid = actEl.dataset['tid'] ?? '';
      const replies = Number.parseInt(actEl.dataset['replies'] ?? '0', 10) || 0;
      if (tid) {
        reads = markTopicRead(tid, replies, Date.now(), reads);
      }
      return;
    } else if (act === 'load-more') {
      loadMore();
    }
  });

  /** 返回组列表时先把「已读 / +N 新」徽标就地对齐（不依赖网络） */
  const syncReadPills = (): void => {
    reads = loadTopicReads();
    const list = wrap.querySelector('.nu-thread-list');
    if (!list) return;
    const domById = new Map<string, HTMLElement>();
    for (const el of Array.from(list.querySelectorAll<HTMLElement>('.nu-thread-card[data-tid]'))) {
      const tid = el.dataset['tid'];
      if (tid) domById.set(tid, el);
    }
    for (const t of threads) {
      const card = domById.get(t.topicId);
      if (!card) continue;
      const state = classifyReadState(reads[t.topicId], t.replies);
      const nextText = state.kind === 'unread' ? '未读' : state.kind === 'updated' ? `+${state.fresh} 新` : '已读';
      const pill = card.querySelector<HTMLElement>('.nu-read-pill');
      if (!pill) continue;
      if (pill.textContent === nextText && pill.classList.contains(state.kind)) continue;
      pill.className = `nu-read-pill ${state.kind}`;
      pill.textContent = nextText;
      pill.title =
        state.kind === 'unread'
          ? '还没看过这楼'
          : state.kind === 'updated'
            ? `上次看时只有 ${reads[t.topicId]?.seenReplies ?? 0} 条回复`
            : '看过了，没有新回复';
    }
  };

  /** 记录当前屏幕第一栋可见楼的屏幕坐标，刷新后锚定回同一栋楼 */
  const captureGroupAnchors = (): Array<{ tid: string; top: number }> => {
    if ((window.scrollY || 0) <= 4) return [];
    const out: Array<{ tid: string; top: number }> = [];
    for (const el of Array.from(wrap.querySelectorAll<HTMLElement>('.nu-thread-card[data-tid]'))) {
      const rect = el.getBoundingClientRect();
      if (rect.bottom > 48) {
        const tid = el.dataset['tid'] ?? '';
        if (tid) out.push({ tid, top: rect.top });
        if (out.length >= 4) break;
      }
    }
    return out;
  };

  const restoreGroupAnchor = (anchors: Array<{ tid: string; top: number }>): void => {
    if (anchors.length === 0) return;
    const byTid = new Map<string, HTMLElement>();
    for (const el of Array.from(wrap.querySelectorAll<HTMLElement>('.nu-thread-card[data-tid]'))) {
      const tid = el.dataset['tid'];
      if (tid) byTid.set(tid, el);
    }
    for (const anchor of anchors) {
      const el = byTid.get(anchor.tid);
      if (!el) continue;
      const delta = el.getBoundingClientRect().top - anchor.top;
      if (Math.abs(delta) >= 1) window.scrollBy(0, delta);
      return;
    }
  };

  const makeCardEl = (t: ParsedGroupThread): HTMLElement => {
    const tpl = document.createElement('template');
    tpl.innerHTML = cardHtml(t).trim();
    return tpl.content.firstElementChild as HTMLElement;
  };

  /** 用重新 GET 到的首页帖子去更新列表：只重绘变化行，保住滚动锚点 */
  /** 刷新后如果真有楼涨了回复数，给一条会自己消失的软提示（不打扰阅读） */
  const showUpdateNote = (n: number): void => {
    wrap.querySelector('.nu-update-note')?.remove();
    if (n <= 0) return;
    const note = document.createElement('div');
    note.className = 'nu-update-note';
    note.textContent = `刚刚更新：${n} 栋楼有新回复`;
    const foot = wrap.querySelector('.nu-list-foot');
    if (foot?.parentElement) foot.parentElement.insertBefore(note, foot);
    window.setTimeout(() => note.remove(), 8000);
  };

  const applyFreshThreads = (freshPage: ParsedGroupPage): void => {
    const list = wrap.querySelector('.nu-thread-list');
    if (!list) return;
    const anchors = captureGroupAnchors();

    reads = loadTopicReads();
    const prevById = new Map<string, ParsedGroupThread>();
    for (const t of threads) prevById.set(t.topicId, t);

    // 数一下这次刷新到底有几栋楼涨了回复数（只用来做软提示）
    let grown = 0;
    for (const t of freshPage.threads) {
      const prev = prevById.get(t.topicId);
      if (prev && t.replies > prev.replies) grown += 1;
    }

    const freshIds = new Set(freshPage.threads.map((t) => t.topicId));
    const nextThreads: ParsedGroupThread[] = [
      ...freshPage.threads,
      ...threads.filter((t) => !freshIds.has(t.topicId)),
    ];
    const visibleNext = eliteOnly ? nextThreads.filter((t) => t.isElite) : nextThreads;

    const domById = new Map<string, HTMLElement>();
    for (const el of Array.from(list.querySelectorAll<HTMLElement>('.nu-thread-card[data-tid]'))) {
      const tid = el.dataset['tid'];
      if (tid) domById.set(tid, el);
    }

    let cursor: ChildNode | null = list.firstChild;
    for (const t of visibleNext) {
      const prev = prevById.get(t.topicId);
      const existingEl = domById.get(t.topicId);
      const unchanged =
        Boolean(prev && existingEl) &&
        prev!.title === t.title &&
        prev!.authorName === t.authorName &&
        prev!.lastReply === t.lastReply &&
        prev!.replies === t.replies &&
        prev!.isTop === t.isTop &&
        prev!.isElite === t.isElite &&
        prev!.url === t.url;

      let node: HTMLElement;
      if (unchanged && existingEl) {
        const pill = existingEl.querySelector<HTMLElement>('.nu-read-pill');
        const state = classifyReadState(reads[t.topicId], t.replies);
        const nextText = state.kind === 'unread' ? '未读' : state.kind === 'updated' ? `+${state.fresh} 新` : '已读';
        if (pill && (pill.textContent !== nextText || !pill.classList.contains(state.kind))) {
          pill.className = `nu-read-pill ${state.kind}`;
          pill.textContent = nextText;
          pill.title =
            state.kind === 'unread'
              ? '还没看过这楼'
              : state.kind === 'updated'
                ? `上次看时只有 ${reads[t.topicId]?.seenReplies ?? 0} 条回复`
                : '看过了，没有新回复';
        }
        node = existingEl;
      } else {
        node = makeCardEl(t);
        if (existingEl) {
          if (cursor === existingEl) cursor = existingEl.nextSibling;
          list.replaceChild(node, existingEl);
          domById.set(t.topicId, node);
        }
      }

      if (node === cursor) {
        cursor = node.nextSibling;
      } else {
        list.insertBefore(node, cursor);
      }
    }

    const keepSet = new Set(visibleNext.map((t) => t.topicId));
    for (const [tid, el] of domById) {
      if (!keepSet.has(tid) && el.parentElement === list) el.remove();
    }

    threads.length = 0;
    threads.push(...nextThreads);
    if (grown > 0) showUpdateNote(grown);
    if (!hasLoadedExtraPages) {
      nextPageUrl = freshPage.nextPageUrl;
    }
    refreshFoot();
    armAutoLoad();
    restoreGroupAnchor(anchors);
  };

  /** 事件驱动：从楼里/其它 Tab/后台回到组列表时，拉一次最新讨论列表（失败静默） */
  /** 排一个 500ms 后的刷新：只有真的停在列表上才发请求 */
  let resumePending: number | null = null;

  const scheduleGroupRefresh = (): void => {
    if (destroyed || !wrap.isConnected) return;
    syncReadPills();
    if (resumePending !== null) return;
    resumePending = window.setTimeout(() => {
      resumePending = null;
      if (!wrap.isConnected || refreshingGroup) return;
      const now = Date.now();
      if (!shouldRefreshGroupOnResume(lastGroupRefreshAt, now, false)) return;
      void refreshGroupOnResume();
    }, 500);
  };

  const refreshGroupOnResume = async (): Promise<void> => {
    if (destroyed || !wrap.isConnected) return;
    syncReadPills();
    const now = Date.now();
    if (!shouldRefreshGroupOnResume(lastGroupRefreshAt, now, refreshingGroup)) return;
    refreshingGroup = true;
    lastGroupRefreshAt = now;
    try {
      const groupUrl = window.location.href;
      const resp = await fetch(groupUrl, { credentials: 'include' });
      if (!resp.ok || !wrap.isConnected) return;
      const html = await resp.text();
      if (!wrap.isConnected) return;
      const doc = parseHtml(html);
      const fresh = parseGroupFromDoc(doc, groupUrl);
      if (!fresh || fresh.threads.length === 0) return;
      applyFreshThreads(fresh);
    } catch {
      /* 返回列表时的后台刷新失败静默，不打断浏览 */
    } finally {
      refreshingGroup = false;
    }
  };

  registerThemeApplier(() => {
    themeName = readTheme();
    paint();
  });
  paint();
  armAutoLoad();
  syncChromeTheme(themeName);
  void readSharedTheme().then((shared) => {
    if (destroyed) return;
    if (!shared || shared === themeName) return;
    themeName = shared;
    writeTheme(shared);
    paint();
  });

  (window as unknown as { __daGroupResume?: () => void }).__daGroupResume = () => {
    scheduleGroupRefresh();
  };
  const onGroupVisibility = (): void => {
    if (!wrap.isConnected) {
      document.removeEventListener('visibilitychange', onGroupVisibility);
      return;
    }
    if (document.visibilityState === 'visible') scheduleGroupRefresh();
  };
  const onGroupPageShow = (ev: PageTransitionEvent): void => {
    if (!wrap.isConnected) {
      window.removeEventListener('pageshow', onGroupPageShow);
      return;
    }
    if (ev.persisted) scheduleGroupRefresh();
  };
  document.addEventListener('visibilitychange', onGroupVisibility);
  window.addEventListener('pageshow', onGroupPageShow);

  const destroy = (): void => {
    if (destroyed) return;
    destroyed = true;
    observer?.disconnect();
    observer = null;
    if (resumePending !== null) {
      window.clearTimeout(resumePending);
      resumePending = null;
    }
    document.removeEventListener('visibilitychange', onGroupVisibility);
    window.removeEventListener('pageshow', onGroupPageShow);
    delete (window as unknown as { __daGroupResume?: () => void }).__daGroupResume;
  };

  return {
    setDark: (dark: boolean) => {
      wrap.classList.toggle('dark', dark);
      paint();
    },
    destroy,
  };
}

/** 挂载准原生「我的小组」目录页（替代原「我的小组讨论」，按置顶 + 访问频率 + 最近访问排序） */
function renderMyGroupsShell(
  shadow: ShadowRoot,
  initialGroups: DirectoryGroup[],
  currentUrl: string,
  switchOriginal: () => void,
): NativeShellHandle {
  const style = document.createElement('style');
  style.textContent = NATIVE_UI_CSS;
  shadow.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = isDarkPreferred() ? 'nu-wrap nu-theme-scope dark' : 'nu-wrap nu-theme-scope';
  shadow.appendChild(wrap);

  let destroyed = false;
  const isOnJoins = isGroupJoinsUrl(currentUrl);
  let groups: DirectoryGroup[] = isOnJoins ? [...initialGroups] : [];
  let meta: GroupDirectoryMeta = emptyDirectoryMeta();
  let metaDirty = false;
  let query = '';
  let loadingMine = !isOnJoins || Boolean(document.querySelector('.paginator .next a[href]'));

  /** 已加入 + 自定义 合并后的完整列表（拖动时也要用它查组信息） */
  const mergedGroups = (): DirectoryGroup[] => {
    const out = [...groups];
    for (const g of meta.customGroups ?? []) {
      if (!out.some((x) => x.groupId === g.groupId)) out.push(g);
    }
    return out;
  };

  let themeName: ThemeName = readTheme();
  let dirShellMounted = false;

  const dirCardHtml = (
    g: DirectoryGroup & { visitCount: number; pinned: boolean },
    custom: boolean,
    joined: boolean,
  ): string => {
    const removable = !joined;
    const subParts = [
      g.visitCount > 0 ? `常逛 ${g.visitCount} 次` : '',
      g.membersText ? `${g.membersText} 成员` : '',
    ].filter(Boolean);
    return `
      <div class="nu-dir-card" data-gid="${escapeHtml(g.groupId)}">
        <a class="nu-dir-main" href="${escapeHtml(g.url)}">
          ${
            g.icon
              ? `<img class="nu-dir-icon" src="${escapeHtml(g.icon)}" alt="" loading="lazy" decoding="async" />`
              : `<div class="nu-dir-icon">💬</div>`
          }
          <div class="nu-dir-info">
            <div class="nu-dir-name">${escapeHtml(g.name)}${custom ? '<i class="nu-custom-badge">自定义</i>' : ''}</div>
            <div class="nu-dir-sub">${joined ? '<i class="nu-joined-badge">已加入</i>' : ''}${escapeHtml(
              subParts.join(' · ') || '点击进入小组',
            )}</div>
          </div>
        </a>
        <div class="nu-dir-actions">
          ${removable ? `<span class="nu-drag" data-drag="${escapeHtml(g.groupId)}" title="按住拖动排序">⣿ 拖</span>` : ''}
          <button class="nu-dir-pin ${g.pinned ? 'on' : ''}" data-mact="pin" data-gid="${escapeHtml(g.groupId)}" title="${g.pinned ? '取消置顶' : '置顶该小组'}">
            ${g.pinned ? '📌 已置顶' : '置顶'}
          </button>
          ${
            removable
              ? `<button class="nu-dir-del" data-mact="remove" data-gid="${escapeHtml(g.groupId)}" title="从列表移除（不影响豆瓣上的加入状态）">✕</button>`
              : ''
          }
        </div>
      </div>`;
  };

  const paint = (): void => {
    if (destroyed) return;
    const ownerDoc = wrap.ownerDocument;
    if (!ownerDoc) return;
    syncPageBackdrop(themeName);
    wrap.dataset['theme'] = themeName;
    wrap.classList.toggle('dark', themeIsDark(themeName));
    const joinedIds = new Set(groups.map((g) => g.groupId));
    const merged = mergedGroups();
    const sorted = loadingMine && groups.length === 0 ? [] : sortDirectoryGroups(merged, meta);
    const q = query.trim().toLowerCase();
    const visible = q ? sorted.filter((g) => g.name.toLowerCase().includes(q)) : sorted;
    const placeholder = sorted.length > 0 ? `筛选我的小组（共 ${sorted.length} 个）…` : '筛选我的小组…';
    const syncingVisible = loadingMine && groups.length > 0;

    if (!dirShellMounted) {
      dirShellMounted = true;
      wrap.innerHTML = `
        <div class="nu-dir-bar">
          <input class="nu-dir-search" data-role="dir-search" placeholder="${escapeHtml(placeholder)}" value="${escapeHtml(query)}" />
          <span class="nu-chip" data-role="dir-sync" style="opacity:.75;cursor:default" ${syncingVisible ? '' : 'hidden'}>同步中…</span>
          <button class="nu-chip" data-mact="add">＋ 添加</button>
          <button class="nu-chip" data-mact="history">🕘 最近</button>
          <button class="nu-chip" data-mact="cache">🗄️ 缓存</button>
          <button class="nu-chip" data-mact="theme" title="主题">🎨 ${themeById(themeName).label}</button>
          <button class="nu-chip" data-mact="orig">原网页</button>
        </div>
        <div class="nu-thread-list" data-role="dir-list"></div>
      `;
    } else {
      // 保留同一 <input data-role="dir-search"> 节点：绝不打断中文拼音输入法候选词组合态，也不丢失指针拖拽锁
      const input = wrap.querySelector<HTMLInputElement>('[data-role="dir-search"]');
      if (input) {
        if (input.placeholder !== placeholder) input.placeholder = placeholder;
        if (shadow.activeElement !== input && input.value !== query) input.value = query;
      }
      const syncPill = wrap.querySelector<HTMLElement>('[data-role="dir-sync"]');
      if (syncPill) syncPill.hidden = !syncingVisible;
      const themeBtn = wrap.querySelector<HTMLElement>('[data-mact="theme"]');
      if (themeBtn) themeBtn.textContent = `🎨 ${themeById(themeName).label}`;
    }

    const listEl = wrap.querySelector<HTMLElement>('[data-role="dir-list"]');
    if (!listEl) return;

    if (visible.length === 0) {
      const msg = loadingMine ? '正在读取加入的全部小组…' : '没有匹配的小组';
      listEl.innerHTML = `<div class="nu-card" style="text-align:center;color:var(--nu-muted)">${msg}</div>`;
      return;
    }

    const existingByGid = new Map<string, HTMLElement>();
    for (const child of Array.from(listEl.children)) {
      const el = child as HTMLElement;
      const gid = el.dataset['gid'];
      if (gid) existingByGid.set(gid, el);
      else el.remove();
    }

    const kept = new Set<string>();
    const tpl = ownerDoc.createElement('template');
    let cursor: ChildNode | null = listEl.firstChild;

    for (const g of visible) {
      const custom = isCustomGroup(meta, g.groupId);
      const joined = joinedIds.has(g.groupId);
      const sig = `${g.name}|${g.url}|${g.icon}|${g.membersText}|${g.visitCount}|${g.pinned ? 1 : 0}|${custom ? 1 : 0}|${joined ? 1 : 0}`;
      kept.add(g.groupId);
      const existing = existingByGid.get(g.groupId);
      if (existing && existing.dataset['dirSig'] === sig && existing.parentElement === listEl) {
        if (existing === cursor) {
          cursor = existing.nextSibling;
        } else {
          listEl.insertBefore(existing, cursor);
        }
        continue;
      }
      tpl.innerHTML = dirCardHtml(g, custom, joined).trim();
      const freshCard = tpl.content.firstElementChild as HTMLElement;
      freshCard.dataset['dirSig'] = sig;
      if (existing && existing.parentElement === listEl) {
        if (existing === cursor) {
          listEl.replaceChild(freshCard, existing);
          cursor = freshCard.nextSibling;
        } else {
          existing.remove();
          listEl.insertBefore(freshCard, cursor);
        }
      } else {
        listEl.insertBefore(freshCard, cursor);
      }
    }

    for (const [gid, el] of existingByGid) {
      if (!kept.has(gid) && el.parentElement === listEl) el.remove();
    }
  };

  wrap.addEventListener('input', (ev) => {
    const el = ev.target as HTMLElement;
    if (el.getAttribute('data-role') === 'dir-search') {
      query = (el as HTMLInputElement).value;
      paint();
    }
  });

  wrap.addEventListener('click', (ev) => {
    const actEl = (ev.target as HTMLElement).closest<HTMLElement>('[data-mact]');
    if (!actEl) return;
    const act = actEl.dataset['mact'];
    if (act === 'theme') {
      openThemeSheet(shadow, themeName, (next) => {
        const wasDark = themeIsDark(themeName);
        themeName = next;
        writeTheme(themeName);
        void writeSharedTheme(themeName);
        syncChromeTheme(themeName);
        if (wasDark !== themeIsDark(themeName)) toggleDarkEverywhere(themeIsDark(themeName));
        paint();
      });
    } else if (act === 'orig') {
      switchOriginal();
    } else if (act === 'pin') {
      const gid = actEl.dataset['gid'] ?? '';
      if (!gid) return;
      meta = toggleDirectoryPin(meta, gid, groups);
      metaDirty = true;
      void saveDirectoryMeta(meta);
      paint();
    } else if (act === 'remove') {
      const gid = actEl.dataset['gid'] ?? '';
      if (!gid) return;
      const joinedNow = groups.some((g) => g.groupId === gid);
      if (joinedNow) {
        showMiniToast(shadow, '这是你加入的小组，要移除请先去豆瓣退出');
        return;
      }
      meta = removeDirectoryGroup(meta, gid);
      metaDirty = true;
      void saveDirectoryMeta(meta);
      paint();
      showMiniToast(shadow, '已从列表移除（豆瓣上的加入状态没变）');
    } else if (act === 'add') {
      openAddDialog();
    } else if (act === 'history') {
      openHistorySheet();
    } else if (act === 'cache') {
      openCacheSheet();
    }
  });

  // ---- 自定义组拖动排序（用 pointer 事件，手机和桌面都能用） ----
  let dragGid = '';

  const dragIndexAt = (clientY: number): number => {
    const rows = [...wrap.querySelectorAll<HTMLElement>('[data-drag]')];
    const rects = rows.map((row) => {
      const box = row.closest<HTMLElement>('.nu-dir-card')?.getBoundingClientRect();
      return { top: box?.top ?? 0, height: box?.height ?? 0 };
    });
    return dragIndexFrom(rects, clientY);
  };

  const repaintKeepScroll = (): void => {
    const y = window.scrollY || 0;
    paint();
    try {
      window.scrollTo?.(0, y);
    } catch {
      /* 测试环境没有 scrollTo */
    }
  };

  wrap.addEventListener('pointerdown', (ev) => {
    const handle = (ev.target as HTMLElement).closest<HTMLElement>('[data-drag]');
    if (!handle) return;
    const gid = handle.dataset['drag'] ?? '';
    if (!gid) return;
    dragGid = gid;
    ev.preventDefault?.();
    handle.setPointerCapture?.(ev.pointerId);
  });

  let dragMoveRaf: number | null = null;
  let pendingDragY = 0;
  const scheduleDragFrame =
    window.requestAnimationFrame?.bind(window) ??
    ((cb: FrameRequestCallback) => window.setTimeout(() => cb(Date.now()), 16));

  const applyDragAt = (clientY: number): void => {
    if (!dragGid) return;
    const order = (meta.customOrder ?? []).filter((id) => isCustomGroup(meta, id));
    const from = order.indexOf(dragGid);
    const to = dragIndexAt(clientY);
    if (to < 0) return;
    const moving = mergedGroups().find((g) => g.groupId === dragGid);
    if (!moving) return;
    if (from === to && isCustomGroup(meta, dragGid)) return;
    meta = moveGroup(meta, moving, to);
    repaintKeepScroll();
  };

  wrap.addEventListener('pointermove', (ev) => {
    if (!dragGid) return;
    pendingDragY = ev.clientY;
    if (dragMoveRaf !== null) return;
    dragMoveRaf = scheduleDragFrame(() => {
      dragMoveRaf = null;
      applyDragAt(pendingDragY);
    });
  });

  const endDrag = (): void => {
    if (!dragGid) return;
    if (dragMoveRaf !== null) {
      applyDragAt(pendingDragY);
      dragMoveRaf = null;
    }
    dragGid = '';
    metaDirty = true;
    void saveDirectoryMeta(meta);
    repaintKeepScroll();
  };
  wrap.addEventListener('pointerup', endDrag);
  wrap.addEventListener('pointercancel', endDrag);

  /**
   * 添加小组：按名字模糊搜索豆瓣的小组，点正确的那一个加进来。
   * 搜索结果自带名字/图标/人数，所以选中后不用再抓一次组页。
   */
  const openAddDialog = (): void => {
    shadow.querySelector('.nu-sheet-backdrop')?.remove();
    const backdrop = document.createElement('div');
    backdrop.className = 'nu-sheet-backdrop';
    const close = (): void => {
      backdrop.remove();
      setNativeOverlayLock('sheet', false);
    };
    let hits: GroupSearchHit[] = [];
    let keyword = '';
    let busy = false;
    let msg = '';

    const render = (): void => {
      backdrop.innerHTML = `
        <div class="nu-sheet">
          <div class="nu-sheet-head">
            <span>＋ 添加小组</span>
            <button class="nu-act-btn" data-a="close">关闭</button>
          </div>
          <div class="nu-sheet-body">
            <div class="nu-add-search">
              <input class="nu-dir-search" data-role="add-input" placeholder="输入小组名字，比如：音综" value="${escapeHtml(keyword)}" />
              <button class="nu-primary" data-a="search" ${busy ? 'disabled' : ''}>${busy ? '搜索中…' : '搜索'}</button>
            </div>
            <p class="nu-sheet-hint">按名字搜豆瓣小组，点结果里的「添加」把它固定到列表。你已加入的组会自动同步，不用在这里加。</p>
            ${
              hits.length === 0
                ? ''
                : hits
                    .map((h) => {
                      const already = isCustomGroup(meta, h.groupId);
                      return `<div class="nu-add-hit">
                        ${
                          h.icon
                            ? `<img class="nu-dir-icon" src="${escapeHtml(h.icon)}" alt="" />`
                            : '<div class="nu-dir-icon">💬</div>'
                        }
                        <div class="nu-add-hit-info">
                          <div class="nu-dir-name">${escapeHtml(h.name)}</div>
                          <div class="nu-dir-sub">${escapeHtml([h.membersText, h.groupId].filter(Boolean).join(' · '))}</div>
                        </div>
                        <button class="nu-act-btn ${already ? 'on' : ''}" data-a="pick" data-gid="${escapeHtml(h.groupId)}" ${
                          already ? 'disabled' : ''
                        }>${already ? '已在列表' : '添加'}</button>
                      </div>`;
                    })
                    .join('')
            }
            <p class="nu-sheet-hint" data-role="add-msg">${escapeHtml(msg)}</p>
          </div>
        </div>`;
      const input = backdrop.querySelector<HTMLInputElement>('[data-role="add-input"]');
      if (input) {
        input.focus();
        input.setSelectionRange(keyword.length, keyword.length);
      }
    };

    const doSearch = async (): Promise<void> => {
      if (!keyword.trim() || busy) return;
      busy = true;
      msg = '';
      render();
      try {
        hits = await searchGroups(keyword);
        msg = hits.length === 0 ? '没搜到，换个关键词试试' : '';
      } catch (err) {
        hits = [];
        msg = `搜索失败：${err instanceof Error ? err.message : String(err)}`;
      } finally {
        busy = false;
        render();
      }
    };

    render();
    backdrop.addEventListener('input', (ev) => {
      const el = ev.target as HTMLInputElement;
      if (el.getAttribute('data-role') === 'add-input') keyword = el.value;
    });
    backdrop.addEventListener('keydown', (ev) => {
      if ((ev as KeyboardEvent).key === 'Enter') void doSearch();
    });
    backdrop.addEventListener('click', (ev) => {
      const el = ev.target as HTMLElement;
      if (el === backdrop || el.closest('[data-a="close"]')) close();
      else if (el.closest('[data-a="search"]')) void doSearch();
      else if (el.closest('[data-a="pick"]')) {
        const gid = el.closest<HTMLElement>('[data-a="pick"]')?.dataset['gid'] ?? '';
        const hit = hits.find((h) => h.groupId === gid);
        if (!hit) return;
        if (isCustomGroup(meta, gid)) {
          msg = '这个组已经在列表里了';
          render();
          return;
        }
        meta = addCustomGroup(meta, {
          groupId: hit.groupId,
          name: hit.name,
          url: hit.url,
          icon: hit.icon,
          membersText: hit.membersText,
        });
        metaDirty = true;
        void saveDirectoryMeta(meta);
        paint();
        close();
        showMiniToast(shadow, `已添加「${hit.name}」`);
      }
    });
    applyThemeScope(backdrop, themeName);
    shadow.appendChild(backdrop);
    setNativeOverlayLock('sheet', true, close);
    backdrop.querySelector<HTMLInputElement>('[data-role="add-input"]')?.focus();
  };

  /** 最近看过：一周内进过的帖子，点条目带楼层直接跳回上次读到的地方 */
  const openHistorySheet = (): void => {
    shadow.querySelector('.nu-sheet-backdrop')?.remove();
    const backdrop = document.createElement('div');
    backdrop.className = 'nu-sheet-backdrop';
    const close = (): void => {
      backdrop.remove();
      setNativeOverlayLock('sheet', false);
    };
    const render = (): void => {
      const list = recentTopics(Date.now(), 60);
      backdrop.innerHTML = `
        <div class="nu-sheet">
          <div class="nu-sheet-head">
            <span>🕘 最近看过（7 天）</span>
            <button class="nu-act-btn" data-h="close">关闭</button>
          </div>
          <div class="nu-sheet-body">
            ${
              list.length === 0
                ? '<p class="nu-sheet-hint">还没有记录。进过的楼会出现在这里，一周后自动过期。</p>'
                : list
                    .map(
                      (e) => `<a class="nu-doulist-row" href="${escapeHtml(historyUrl(e))}">
                        <span style="flex:1;min-width:0">
                          <span style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(
                            e.title || `话题 ${e.topicId}`,
                          )}</span>
                          <span class="nu-sub">${escapeHtml(
                            [e.groupName, formatAgo(e.at, Date.now()), e.lastFloor > 0 ? `读到 #${e.lastFloor}` : '']
                              .filter(Boolean)
                              .join(' · '),
                          )}</span>
                        </span>
                      </a>`,
                    )
                    .join('')
            }
            <div class="nu-sheet-foot">
              <button class="nu-act-btn danger" data-h="clear">清空记录</button>
            </div>
          </div>
        </div>`;
    };
    render();
    backdrop.addEventListener('click', (ev) => {
      const el = ev.target as HTMLElement;
      if (el === backdrop || el.closest('[data-h="close"]')) close();
      else if (el.closest('[data-h="clear"]')) {
        clearTopicHistory();
        render();
        showMiniToast(shadow, '已清空最近看过');
      }
    });
    applyThemeScope(backdrop, themeName);
    shadow.appendChild(backdrop);
    setNativeOverlayLock('sheet', true, close);
  };

  /** 阅读缓存的总览 / 上限 / 手动清理（只在页面上下文里才读得到 localStorage） */
  const openCacheSheet = (): void => {
    shadow.querySelector('.nu-sheet-backdrop')?.remove();
    const backdrop = document.createElement('div');
    backdrop.className = 'nu-sheet-backdrop';
    const close = (): void => {
      backdrop.remove();
      setNativeOverlayLock('sheet', false);
    };
    const renderBody = (): void => {
      const stats = topicCacheStats();
      const cap = getCacheCap();
      backdrop.innerHTML = `
        <div class="nu-sheet">
          <div class="nu-sheet-head">
            <span>🗄️ 阅读缓存</span>
            <button class="nu-act-btn" data-cact="close">关闭</button>
          </div>
          <div class="nu-sheet-body">
            <div class="nu-cache-kv"><span>已缓存楼数</span><span>${stats.topics} 栋</span></div>
            <div class="nu-cache-kv"><span>占用空间</span><span>${formatBytes(stats.bytes)}</span></div>
            <div class="nu-cache-kv"><span>上限</span><span>${formatBytes(cap)}</span></div>
            <div class="nu-cache-caps">
              ${CACHE_CAP_OPTIONS.map(
                (bytes) =>
                  `<button class="nu-chip ${bytes === cap ? 'on' : ''}" data-cact="cap" data-bytes="${bytes}">${formatBytes(bytes)}</button>`,
              ).join('')}
            </div>
            <p class="nu-sheet-hint">超出上限会按「最久没读」自动淘汰。清空只删缓存，不动分析历史。</p>
            <div class="nu-sheet-foot">
              <button class="nu-act-btn" data-cact="idle">清理 30 天未读</button>
              <button class="nu-act-btn danger" data-cact="clear">🗑 清空全部缓存</button>
            </div>
            <p class="nu-sheet-hint" style="margin-top:14px">最近的动作请求（点赞/收藏没生效时，把它复制给维护者）</p>
            <div class="nu-action-log">${
              readActionLog()
                .slice(-6)
                .reverse()
                .map((entry) => `<div class="nu-action-row"><b>${escapeHtml(entry.action)}</b><span>${escapeHtml(entry.detail)}</span></div>`)
                .join('') || '<div class="nu-action-row"><span>还没有记录</span></div>'
            }</div>
            <div class="nu-sheet-foot">
              <button class="nu-act-btn" data-cact="copy-log">复制动作日志</button>
              <button class="nu-act-btn" data-cact="clear-log">清空日志</button>
            </div>
          </div>
        </div>`;
    };
    renderBody();
    backdrop.addEventListener('click', (ev) => {
      const target = ev.target as HTMLElement;
      if (target === backdrop) {
        close();
        return;
      }
      const actEl2 = target.closest<HTMLElement>('[data-cact]');
      const cact = actEl2?.dataset['cact'];
      if (cact === 'close') close();
      else if (cact === 'cap') {
        const bytes = Number.parseInt(actEl2?.dataset['bytes'] ?? '', 10);
        if (Number.isFinite(bytes)) {
          setCacheCap(bytes);
          renderBody();
        }
      } else if (cact === 'idle') {
        const removed = pruneIdleTopics(30);
        renderBody();
        showMiniToast(shadow, removed > 0 ? `已清理 ${removed} 栋久未阅读的缓存` : '没有超过 30 天未读的缓存');
      } else if (cact === 'clear') {
        clearTopicCache();
        renderBody();
        showMiniToast(shadow, '阅读缓存已清空');
      } else if (cact === 'clear-log') {
        clearActionLog();
        renderBody();
      } else if (cact === 'copy-log') {
        const text = readActionLog()
          .map((e) => `${new Date(e.at).toLocaleString('zh-CN')} ${e.action} => ${e.detail}`)
          .join('\n');
        void (navigator.clipboard?.writeText(text) ?? Promise.reject(new Error('no clipboard')))
          .then(() => showMiniToast(shadow, '动作日志已复制'))
          .catch(() => showMiniToast(shadow, '这个环境不支持复制，请截图这一段'));
      }
    });
    applyThemeScope(backdrop, themeName);
    shadow.appendChild(backdrop);
    setNativeOverlayLock('sheet', true, close);
  };

  registerThemeApplier(() => {
    themeName = readTheme();
    paint();
  });
  paint();

  void readSharedTheme().then((shared) => {
    if (destroyed) return;
    if (!shared || shared === themeName) return;
    themeName = shared;
    writeTheme(shared);
    syncChromeTheme(themeName);
    paint();
  });
  syncChromeTheme(themeName);

  const metaPromise = loadDirectoryMeta().then((loaded) => {
    if (destroyed) return loaded;
    if (!metaDirty) {
      meta = loaded;
      if (!isOnJoins && groups.length === 0 && loaded.cachedGroups?.length) {
        groups = [...loaded.cachedGroups];
      }
    } else if (!meta.cachedGroups?.length && loaded.cachedGroups?.length) {
      meta = { ...meta, cachedGroups: loaded.cachedGroups };
    }
    paint();
    return loaded;
  });

  // 只要不是已经在 /joins 页，或 /joins 页还有下一页，就后台拉取完整的 /group/people/<id>/joins 全部分页
  // （/group/、/group/mine 与 /group/people/<id>/ 上只展示少量示例/常逛组，绝不能直接当成完整列表）
  if (loadingMine) {
    void (async () => {
      try {
        const collected: DirectoryGroup[] = [];
        const seen = new Set<string>();
        const visitedUrls = new Set<string>();
        const addMany = (list: DirectoryGroup[]): void => {
          for (const g of list) {
            if (seen.has(g.groupId)) continue;
            seen.add(g.groupId);
            collected.push(g);
          }
        };

        const ParserCtor = (window as unknown as { DOMParser?: typeof DOMParser }).DOMParser ?? DOMParser;
        let doc: Document = document;
        let pageUrl = currentUrl;

        if (isOnJoins) {
          visitedUrls.add(currentUrl);
          addMany(initialGroups);
        } else {
          let joinsUrl = findJoinsUrlFromDoc(document, currentUrl);
          let mineDoc: Document | null = null;
          let minePageUrl = '';

          if (!joinsUrl) {
            const mineResp = await fetch('https://www.douban.com/group/mine', { credentials: 'include' });
            if (destroyed) return;
            minePageUrl = mineResp.url || 'https://www.douban.com/group/mine';
            mineDoc = new ParserCtor().parseFromString(await mineResp.text(), 'text/html');
            if (destroyed) return;
            joinsUrl = findJoinsUrlFromDoc(mineDoc, minePageUrl);
          }

          if (joinsUrl) {
            visitedUrls.add(joinsUrl);
            const jr = await fetch(joinsUrl, { credentials: 'include' });
            if (destroyed) return;
            pageUrl = jr.url || joinsUrl;
            visitedUrls.add(pageUrl);
            doc = new ParserCtor().parseFromString(await jr.text(), 'text/html');
            if (destroyed) return;
            addMany(parseJoinedGroupsFromDoc(doc, pageUrl));
          }

          if (collected.length === 0 && mineDoc) {
            doc = mineDoc;
            pageUrl = minePageUrl;
            addMany(parseJoinedGroupsFromDoc(doc, pageUrl));
          }
        }

        // 最多跟 10 页，覆盖 200+ 已加入小组
        for (let p = 0; p < 10; p += 1) {
          if (destroyed) return;
          const nextHref = doc
            .querySelector<HTMLAnchorElement>('.paginator .next a[href], link[rel="next"][href]')
            ?.getAttribute('href');
          if (!nextHref) break;
          const nextUrl = new URL(nextHref, pageUrl).toString();
          if (visitedUrls.has(nextUrl)) break;
          visitedUrls.add(nextUrl);
          const nr = await fetch(nextUrl, { credentials: 'include' });
          if (destroyed) return;
          pageUrl = nr.url || nextUrl;
          doc = new ParserCtor().parseFromString(await nr.text(), 'text/html');
          if (destroyed) return;
          const before = collected.length;
          addMany(parseJoinedGroupsFromDoc(doc, pageUrl));
          if (collected.length === before) break;
        }

        if (collected.length > 0) {
          if (destroyed) return;
          groups = collected;
          await metaPromise;
          if (destroyed) return;
          meta = { ...meta, cachedGroups: collected };
          void saveDirectoryMeta(meta);
        } else if (groups.length === 0 && initialGroups.length > 0) {
          groups = [...initialGroups];
        }
      } catch {
        if (groups.length === 0 && initialGroups.length > 0) {
          groups = [...initialGroups];
        }
      } finally {
        loadingMine = false;
        if (!destroyed) paint();
      }
    })();
  } else {
    void metaPromise.then((loaded) => {
      if (destroyed) return;
      if (groups.length > 0) {
        meta = { ...(metaDirty ? meta : loaded), cachedGroups: groups };
        void saveDirectoryMeta(meta);
      }
    });
  }

  return {
    setDark: (dark: boolean) => {
      wrap.classList.toggle('dark', dark);
      paint();
    },
    destroy: () => {
      destroyed = true;
    },
  };
}


/* ───────────────────────── 「我的」：豆列 / 获赞 / 收到回复 ───────────────────────── */

/** 通知页地址（/notice/ 会 302 到这里，直接用它） */
const NOTICE_PAGE_URL = 'https://www.douban.com/notification/';
/** 「我的」页自动刷新的冷却：来回切 Tab 不重复请求 */
const MINE_SYNC_COOLDOWN_MS = 60_000;
const MINE_SYNC_AT_KEY = 'da_mine_last_sync_v1';

function toBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  // 分块转换：逐字节 += 在几千层导出（几百 KB）时会明显卡主线程；一次性展开又可能爆调用栈
  const chunks: string[] = [];
  const STEP = 16_384;
  for (let i = 0; i < bytes.length; i += STEP) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + STEP)));
  }
  return btoa(chunks.join(''));
}

/**
 * 挂载准原生「我的」视图：把豆列清单 / 获赞 / 收到回复放在一页里。
 *
 * 取数（全部实测过，见 notice-parser.ts 文件头）：
 *  - 通知：当前页若就是 /notification/ 直接解析 DOM（0 请求）；否则 iframe 抓一次。
 *  - 豆列：从页面「已创建 N」链接拿到 uid，iframe 抓 /people/<uid>/doulists/all。
 *  - 通知页没有时间字段 → 用「本机第一次抓到的时刻」当排序/清理依据。
 */
function renderMineShell(shadow: ShadowRoot, switchOriginal: () => void): NativeShellHandle {
  const style = document.createElement('style');
  style.textContent = NATIVE_UI_CSS;
  shadow.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = 'nu-wrap nu-theme-scope';
  shadow.appendChild(wrap);

  let destroyed = false;
  let tab: MineTab = 'doulists';
  let doulists: MyDoulist[] = readMineCache<MyDoulist>(MINE_KEYS.doulists)?.items ?? [];
  let likes: NoticeEntry[] = readMineCache<NoticeEntry>(MINE_KEYS.likes)?.items ?? [];
  let replies: NoticeEntry[] = readMineCache<NoticeEntry>(MINE_KEYS.replies)?.items ?? [];
  // 迁移历史误分类：旧版把「评论有了1条新的回应」归进 likes，这里按当前规则自动挪回 replies
  {
    const fixedLikes: NoticeEntry[] = [];
    const migratedReplies: NoticeEntry[] = [];
    for (const item of likes) {
      if (classifyNoticeKind(item.excerpt || item.actionText) === 'reply') {
        migratedReplies.push({ ...item, kind: 'reply', actionText: '回复了你' });
      } else {
        fixedLikes.push(item);
      }
    }
    if (migratedReplies.length > 0) {
      likes = fixedLikes;
      replies = mergeMineItems(replies, migratedReplies, (n) => n.discoveredAt || n.at || 0);
      writeMineCache(MINE_KEYS.likes, likes);
      writeMineCache(MINE_KEYS.replies, replies);
    }
  }
  let dms: DoumailEntry[] = readMineCache<DoumailEntry>(MINE_KEYS.dm)?.items ?? [];
  let dmUnread = 0;
  let dmLoaded = dms.length > 0;
  let dmBusy = false;
  let publishRows: MyTopicRow[] = readMineCache<MyTopicRow>(MINE_KEYS.publish)?.items ?? [];
  let replyRows: MyTopicRow[] = readMineCache<MyTopicRow>(MINE_KEYS.reply)?.items ?? [];
  let publishLoaded = publishRows.length > 0;
  let replyLoaded = replyRows.length > 0;
  const topicsBusyKinds = new Set<'publish' | 'reply'>();
  const syncedAt: Partial<Record<MineTab, number>> = {
    doulists: readMineCache(MINE_KEYS.doulists)?.updatedAt || 0,
    likes: readMineCache(MINE_KEYS.likes)?.updatedAt || 0,
    replies: readMineCache(MINE_KEYS.replies)?.updatedAt || 0,
  };
  let busy = false;
  let status = '';
  let themeName: ThemeName = readTheme();
  let lastSync = 0;

  const noticeAt = (n: NoticeEntry): number => n.discoveredAt || n.at || 0;

  /** 从当前页面直接拿 uid（页面上有「已创建 N」链接时最快） */
  const uidFromPage = (doc: Document = document): string => {
    const link =
      doc.querySelector<HTMLAnchorElement>('a[href*="/doulists/all"]') ??
      doc.querySelector<HTMLAnchorElement>('a[href*="/doulists"]');
    const fromLink = /\/people\/([^/?#]+)\/doulists/.exec(link?.getAttribute('href') ?? '')?.[1] ?? '';
    if (fromLink) return fromLink;
    const nav = doc.querySelector<HTMLAnchorElement>('#db-global-nav a[href*="/people/"]');
    return /\/people\/([^/?#]+)/.exec(nav?.getAttribute('href') ?? '')?.[1] ?? '';
  };

  /**
   * 「我的」页在 /notification/ 上，这个页面**没有**任何 /people/<uid> 链接
   * （顶栏的账号入口指向 accounts.douban.com），所以不能只看当前页：
   *   1. 当前页有「已创建 N」链接就用它；
   *   2. 否则问 resolveMyUid（顶栏 → /group/mine 重定向 → 上次缓存）；
   *   3. 还不行就抓一次 /doulist/ 首页，那里有「已创建 N」链接。
   */
  const resolveUid = async (): Promise<string> => {
    const fromPage = uidFromPage();
    if (fromPage) return fromPage;
    try {
      const uid = await resolveMyUid(document);
      if (uid && uid !== 'mine') return uid;
    } catch {
      /* 继续兜底 */
    }
    const html = await fetchHtmlViaIframe('https://www.douban.com/doulist/', 9000, 700);
    if (!html) return '';
    return uidFromPage(parseHtml(html));
  };

  /** 通知：当前页有就解析当前页，没有就 iframe 抓一次 */
  const readNotices = async (): Promise<NoticeEntry[]> => {
    if (countNoticeNodes(document) > 0) {
      return parseNotificationsFromDoc(document, window.location.href, { now: Date.now() });
    }
    const html = await fetchHtmlViaIframe(NOTICE_PAGE_URL, 9000, 500);
    if (!html) return [];
    return parseNotificationsFromDoc(parseHtml(html), NOTICE_PAGE_URL, { now: Date.now() });
  };

  /** 豆列：/people/<uid>/doulists/all（本人登录态可见私密） */
  const readDoulists = async (): Promise<MyDoulist[]> => {
    if (/\/doulists\//.test(window.location.pathname)) {
      return parseMyDoulistsFromDoc(document, window.location.href);
    }
    const uid = await resolveUid();
    if (!uid) {
      recordAction('mine-doulists', 'no-uid');
      return [];
    }
    const url = `https://www.douban.com/people/${uid}/doulists/all`;
    const html = await fetchHtmlViaIframe(url, 9000, 500);
    if (!html) {
      recordAction('mine-doulists', `iframe-empty ${url}`);
      return [];
    }
    const list = parseMyDoulistsFromDoc(parseHtml(html), url);
    recordAction('mine-doulists', `uid=${uid} found=${list.length}`);
    return list;
  };

  /** 私信列表（/doumail/）；会话内容仍用豆瓣原页面，这里只取列表 */
  const readDoumail = async (): Promise<DoumailEntry[]> => {
    if (/\/doumail/.test(window.location.pathname)) {
      dmUnread = parseDoumailUnread(document);
      return parseDoumailFromDoc(document, window.location.href);
    }
    const html = await fetchHtmlViaIframe('https://www.douban.com/doumail/', 9000, 500);
    if (!html) {
      recordAction('mine-dm', 'iframe-empty');
      return [];
    }
    const doc = parseHtml(html);
    dmUnread = parseDoumailUnread(doc);
    const list = parseDoumailFromDoc(doc, 'https://www.douban.com/doumail/');
    recordAction('mine-dm', `found=${list.length} unread=${dmUnread}`);
    return list;
  };

  /** 私信段按需加载：第一次切到这段才去抓，进「我的」时不白跑一个请求 */
  const loadDm = async (manual = false): Promise<void> => {
    if (dmBusy || destroyed) return;
    dmBusy = true;
    paint();
    const now = Date.now();
    try {
      const fresh = await readDoumail();
      if (destroyed) return;
      dmLoaded = true; // 空列表也算读过了，避免每次切 Tab 都重复请求
      if (fresh.length > 0) {
        // 私信是完整快照且顺序由豆瓣给定，不合并去重，直接替换
        dms = fresh.slice(0, MINE_CACHE_MAX);
        syncedAt.dm = now;
        writeMineCache(MINE_KEYS.dm, dms, now);
      }
      status = fresh.length > 0 ? `私信 ${dms.length} 条${dmUnread > 0 ? ` · ${dmUnread} 未读` : ''}` : '这次没读到私信列表';
      if (manual) showMiniToast(shadow, status);
    } catch (err) {
      status = `私信读取失败：${err instanceof Error ? err.message : String(err)}`;
      if (manual) showMiniToast(shadow, status);
    } finally {
      dmBusy = false;
      if (!destroyed) paint();
    }
  };

  /** 「我发起的 / 我回复过的」：uid 一律动态取（绝不硬编码，别人装也能查到自己的） */
  const readMyTopics = async (kind: 'publish' | 'reply'): Promise<MyTopicRow[]> => {
    if (isMyTopicsUrl(window.location.href) && myTopicsKindOf(window.location.href) === kind) {
      return parseMyTopicsFromDoc(document, window.location.href);
    }
    const uid = await resolveUid();
    if (!uid) {
      recordAction('mine-topics', 'no-uid');
      return [];
    }
    const url = `https://www.douban.com/group/people/${uid}/${kind}`;
    const html = await fetchHtmlViaIframe(url, 9000, 500);
    if (!html) {
      recordAction('mine-topics', `iframe-empty kind=${kind} uid=${uid}`);
      return [];
    }
    const list = parseMyTopicsFromDoc(parseHtml(html), url);
    recordAction('mine-topics', `kind=${kind} uid=${uid} found=${list.length}`);
    return list;
  };

  /** 这两段按需加载：第一次切过去才抓 */
  const loadTopics = async (kind: 'publish' | 'reply', manual = false): Promise<void> => {
    if (topicsBusyKinds.has(kind) || destroyed) return;
    topicsBusyKinds.add(kind);
    paint();
    const now = Date.now();
    try {
      const rows = await readMyTopics(kind);
      if (destroyed) return;
      if (kind === 'publish') publishLoaded = true;
      else replyLoaded = true; // 空列表也算读过
      if (rows.length > 0) {
        const trimmed = rows.slice(0, MINE_CACHE_MAX);
        if (kind === 'publish') {
          publishRows = trimmed;
          writeMineCache(MINE_KEYS.publish, publishRows, now);
          syncedAt.publish = now;
        } else {
          replyRows = trimmed;
          writeMineCache(MINE_KEYS.reply, replyRows, now);
          syncedAt.reply = now;
        }
      }
      status =
        rows.length > 0
          ? `${kind === 'publish' ? '我发的帖' : '我回过的帖'} ${rows.length} 条`
          : '这次没读到列表';
      if (manual) showMiniToast(shadow, status);
    } catch (err) {
      status = `读取失败：${err instanceof Error ? err.message : String(err)}`;
      if (manual) showMiniToast(shadow, status);
    } finally {
      topicsBusyKinds.delete(kind);
      if (!destroyed) paint();
    }
  };

  const refresh = async (manual = false): Promise<void> => {
    if (busy || destroyed) return;
    busy = true;
    status = '正在读取…';
    paint();
    const now = Date.now();
    try {
      const notices = await readNotices();
      if (destroyed) return;
      const freshLikes = notices.filter((n) => n.kind === 'like');
      const freshReplies = notices.filter((n) => n.kind === 'reply');
      if (notices.length > 0) {
        likes = mergeMineItems(likes, freshLikes, noticeAt);
        replies = mergeMineItems(replies, freshReplies, noticeAt);
        syncedAt.likes = now;
        syncedAt.replies = now;
        writeMineCache(MINE_KEYS.likes, likes, now);
        writeMineCache(MINE_KEYS.replies, replies, now);
      }

      if (tab === 'dm') await loadDm();
      if (tab === 'publish') await loadTopics('publish');
      if (tab === 'reply') await loadTopics('reply');
      if (destroyed) return;

      const freshDoulists = await readDoulists();
      if (destroyed) return;
      if (freshDoulists.length > 0) {
        // 豆列是完整清单：以这次抓到的为准，旧缓存里已删除的豆列自然消失
        doulists = freshDoulists;
        syncedAt.doulists = now;
        writeMineCache(MINE_KEYS.doulists, doulists, now);
      }

      try {
        window.localStorage?.setItem(MINE_SYNC_AT_KEY, String(now));
        lastSync = now;
      } catch {
        /* ignore */
      }
      if (notices.length === 0 && freshDoulists.length === 0) {
        status = '这次没读到内容：可能被豆瓣限流了，过一会儿再刷新。';
      } else {
        status = `已更新 · 豆列 ${doulists.length} · 获赞 ${likes.length} · 回复 ${replies.length}`;
      }
      if (manual) showMiniToast(shadow, status);
    } catch (err) {
      status = `读取失败：${err instanceof Error ? err.message : String(err)}`;
      if (manual) showMiniToast(shadow, status);
    } finally {
      busy = false;
      // 原地重绘：保住滚动位置，不整页重载
      const y = window.scrollY || 0;
      if (!destroyed) {
        paint();
      }
      try {
        window.scrollTo?.(0, y);
      } catch {
        /* 测试环境没有 scrollTo */
      }
    }
  };

  const exportCache = (format: 'md' | 'json'): void => {
    const input = { doulists, likes, replies, dms, publish: publishRows, reply: replyRows, syncedAt };
    const text = format === 'md' ? buildMineMarkdown(input) : buildMineJson(input);
    const name = mineExportFilename(format);
    const mime = format === 'md' ? 'text/markdown;charset=utf-8' : 'application/json;charset=utf-8';
    const bridge = (window as unknown as { __DA_ANDROID__?: { saveDownload?: (n: string, m: string, b: string) => void } })
      .__DA_ANDROID__;
    if (bridge?.saveDownload) {
      bridge.saveDownload(name, mime, toBase64Utf8(text));
      showMiniToast(shadow, `已导出 ${name}`);
      return;
    }
    try {
      const blob = new Blob([text], { type: mime });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      showMiniToast(shadow, `已导出 ${name}`);
    } catch {
      showMiniToast(shadow, '导出失败');
    }
  };

  const openInApp = (url: string): void => {
    const bridge = (window as unknown as { __DA_ANDROID__?: { openInApp?: (u: string) => void } }).__DA_ANDROID__;
    if (bridge?.openInApp) {
      bridge.openInApp(url);
      return;
    }
    window.location.href = url;
  };

  const openNotice = (n: NoticeEntry): void => {
    if (!n.url && !n.topicId) {
      showMiniToast(shadow, '这条通知没有帖子链接');
      return;
    }
    try {
      // 豆瓣通知链接经常出现两个问号（?_spm_id=xxx?start=1000#6875990360），
      // 并且实测豆瓣小组帖缺少 `_spm_id` 会直接返回「没有访问权限」！
      // 这里用 parseTopicLink 拆出 topicId / spmId / start / cid 后规范拼成单问号 URL（保留 _spm_id 与 start），
      // 定位参数放进客户端 hash（#da_cid=...）并写短时 localStorage 兜底。
      const parsed = n.url ? parseTopicLink(n.url) : {};
      const tid = n.topicId || parsed.topicId || '';
      const cid = (n.cid || parsed.cid || '').replace(/^comment-/, '');
      const start = parsed.start;
      const spmId = parsed.spmId || '';
      if (tid) {
        const u = new URL(`https://www.douban.com/group/topic/${tid}/`);
        if (spmId) u.searchParams.set('_spm_id', spmId);
        if (typeof start === 'number' && start > 0) u.searchParams.set('start', String(start));
        if (cid) {
          u.hash = `da_cid=${encodeURIComponent(cid)}`;
          writePendingTopicJump({ topicId: tid, cid });
        }
        openInApp(u.toString());
        return;
      }
      const u = new URL(n.url ?? '');
      u.hash = '';
      if (cid) u.hash = `da_cid=${encodeURIComponent(cid)}`;
      openInApp(u.toString());
    } catch {
      openInApp(n.url ?? '');
    }
  };

  const openDoulist = (d: MyDoulist): void => {
    openInApp(d.url || `https://www.douban.com/doulist/${d.id}/`);
  };

  /** 「⋯」抽屉：导出 / 切原网页（工具条只留三段 + 刷新 + 更多，不再横向溢出） */
  const openMineSheet = (): void => {
    shadow.querySelector('.nu-mine-sheet-backdrop')?.remove();
    const backdrop = document.createElement('div');
    backdrop.className = 'nu-sheet-backdrop nu-mine-sheet-backdrop';
    backdrop.innerHTML = `
      <div class="nu-sheet">
        <div class="nu-sheet-head">
          <span>更多</span>
          <button class="nu-act-btn" data-mine="close-sheet">关闭</button>
        </div>
        <div class="nu-sheet-body">
          <div class="nu-doulist">
            <button class="nu-doulist-row" data-mine="export-md">📄 导出 Markdown</button>
            <button class="nu-doulist-row" data-mine="export-json">🧾 导出 JSON</button>
            <button class="nu-doulist-row" data-mine="orig">🌐 切到原网页</button>
          </div>
          <p class="nu-sheet-hint">缓存每类最多 200 条，超过只删最旧的；少于等于 50 条永不删。</p>
        </div>
      </div>`;
    const close = (): void => {
      backdrop.remove();
      setNativeOverlayLock('sheet', false);
    };
    backdrop.addEventListener('click', (ev) => {
      const el = ev.target as HTMLElement;
      if (el === backdrop || el.closest('[data-mine="close-sheet"]')) {
        close();
        return;
      }
      const hit = el.closest<HTMLElement>('[data-mine]');
      const act = hit?.dataset['mine'];
      if (act === 'export-md' || act === 'export-json') {
        close();
        exportCache(act === 'export-md' ? 'md' : 'json');
      } else if (act === 'orig') {
        close();
        switchOriginal();
      }
    });
    applyThemeScope(backdrop, themeName);
    shadow.appendChild(backdrop);
    setNativeOverlayLock('sheet', true, close);
  };

  const rowsHtml = (): string => {
    if (tab === 'doulists') {
      if (doulists.length === 0) {
        return `<div class="nu-mine-empty">还没有读到豆列。<br />进任意帖子点一次「⭐ 收藏」时也会顺手记下你的收藏夹；也可以点上面的「↻ 刷新」重试。</div>`;
      }
      return doulists
        .map(
          (d) => `<button class="nu-mine-row" data-mine="open-doulist" data-id="${escapeHtml(d.id)}">
            ${
              d.cover
                ? `<img class="nu-mine-thumb" src="${escapeHtml(d.cover)}" alt="" loading="lazy" />`
                : '<div class="nu-mine-thumb">📚</div>'
            }
            <div class="nu-mine-main">
              <div class="nu-mine-title">${escapeHtml(d.name)}${
                d.private ? '<i class="nu-mine-tag">🔒 私密</i>' : ''
              }</div>
              <div class="nu-mine-sub">${escapeHtml(
                [
                  d.followers,
                  typeof d.marked === 'number' && typeof d.count === 'number' ? `${d.marked}/${d.count} 条` : '',
                  d.updatedAt ? `${d.updatedAt} 更新` : '',
                ]
                  .filter(Boolean)
                  .join(' · ') || `#${d.id}`,
              )}</div>
            </div>
            <span class="nu-mine-go">打开 ›</span>
          </button>`,
        )
        .join('');
    }

    if (tab === 'dm') {
      if (dms.length === 0) {
        return `<div class="nu-mine-empty">${
          dmBusy ? '正在读取私信…' : '还没有读到私信列表。'
        }<br />点上面的「↻ 刷新」可以再读一次；打开一条会话后可以直接在豆瓣页面里回复。</div>`;
      }
      return dms
        .map(
          (d) => `<button class="nu-mine-row" data-mine="open-dm" data-id="${escapeHtml(d.id)}">
            ${
              d.avatar
                ? `<img class="nu-mine-avatar" src="${escapeHtml(d.avatar)}" alt="" loading="lazy" />`
                : '<div class="nu-mine-avatar">✉️</div>'
            }
            <div class="nu-mine-main">
              <div class="nu-mine-title">${escapeHtml(d.name)}：${escapeHtml(d.excerpt || '（没有文字）')}</div>
              <div class="nu-mine-sub">${escapeHtml(d.createdAt || '')}</div>
            </div>
            <span class="nu-mine-go">回复 ›</span>
          </button>`,
        )
        .join('');
    }

    if (tab === 'publish' || tab === 'reply') {
      const rows = tab === 'publish' ? publishRows : replyRows;
      if (rows.length === 0) {
        return `<div class="nu-mine-empty">${
          topicsBusyKinds.has(tab) ? '正在读取…' : `还没有读到${tab === 'publish' ? '你发起的帖子' : '你回复过的帖子'}。`
        }<br />点上面的「↻ 刷新」可以再读一次。</div>`;
      }
      return rows
        .map(
          (t) => `<button class="nu-mine-row" data-mine="open-topic" data-tab="${tab}" data-url="${escapeHtml(t.url)}">
            <div class="nu-mine-main">
              <div class="nu-mine-title">${escapeHtml(t.title)}</div>
              <div class="nu-mine-sub">${escapeHtml(
                [t.groupName, t.replies > 0 ? `${t.replies} 回复` : '', t.lastReply].filter(Boolean).join(' · '),
              )}</div>
            </div>
            <span class="nu-mine-go">去看 ›</span>
          </button>`,
        )
        .join('');
    }

    const list = tab === 'likes' ? likes : replies;
    if (list.length === 0) {
      return `<div class="nu-mine-empty">${
        tab === 'likes' ? '还没有读到获赞提醒。' : '还没有读到回复提醒。'
      }<br />豆瓣的提醒页只保留最近几条，早期的不会出现；点「↻ 刷新」可以再读一次。</div>`;
    }
    return list
      .map(
        (n, i) => `<button class="nu-mine-row" data-mine="open-notice" data-tab="${tab}" data-i="${i}">
          ${
            n.actorAvatar
              ? `<img class="nu-mine-avatar" src="${escapeHtml(n.actorAvatar)}" alt="" loading="lazy" />`
              : `<div class="nu-mine-avatar">${n.kind === 'like' ? '👍' : '💬'}</div>`
          }
          <div class="nu-mine-main">
            <div class="nu-mine-title">${escapeHtml(n.excerpt || n.actionText)}</div>
            <div class="nu-mine-sub">${escapeHtml(
              [n.topicTitle ? `《${n.topicTitle}》` : '', n.createdAt || '最近'].filter(Boolean).join(' · '),
            )}</div>
          </div>
          <span class="nu-mine-go">去看 ›</span>
        </button>`,
      )
      .join('');
  };

  const paint = (): void => {
    if (destroyed) return;
    syncPageBackdrop(themeName);
    wrap.dataset['theme'] = themeName;
    wrap.classList.toggle('dark', themeIsDark(themeName));
    const syncText = (k: MineTab): string => {
      const at = syncedAt[k] ?? 0;
      return at > 0 ? `${Math.max(1, Math.round((Date.now() - at) / 60000))} 分钟前` : '未同步';
    };
    const list =
      tab === 'likes'
        ? likes
        : tab === 'replies'
          ? replies
          : tab === 'dm'
            ? dms
            : tab === 'publish'
              ? publishRows
              : tab === 'reply'
                ? replyRows
                : doulists;
    wrap.innerHTML = `
      <div class="nu-sticky nu-mine-bar">
        <div class="nu-mine-grid">
          <button class="nu-mine-tab ${tab === 'likes' ? 'on' : ''}" data-mine="tab" data-tab="likes" title="赞了我的回应">获赞 ${
            likes.length
          }</button>
          <button class="nu-mine-tab ${tab === 'dm' ? 'on' : ''}" data-mine="tab" data-tab="dm" title="我的私信">私信 ${
            dms.length
          }</button>
          <button class="nu-mine-tab ${tab === 'doulists' ? 'on' : ''}" data-mine="tab" data-tab="doulists">豆列 ${
            doulists.length
          }</button>
          <button class="nu-mine-tab ${tab === 'publish' ? 'on' : ''}" data-mine="tab" data-tab="publish" title="我发起的帖子">我发的 ${
            publishRows.length
          }</button>
          <button class="nu-mine-tab ${tab === 'reply' ? 'on' : ''}" data-mine="tab" data-tab="reply" title="我回复过的帖子">我回过的 ${
            replyRows.length
          }</button>
          <button class="nu-mine-tab ${tab === 'replies' ? 'on' : ''}" data-mine="tab" data-tab="replies" title="回复了我">我被回复 ${
            replies.length
          }</button>
        </div>
        <div class="nu-mine-side">
          <button class="nu-mine-icon" data-mine="refresh" ${busy || topicsBusyKinds.size > 0 || dmBusy ? 'disabled' : ''} title="${
            busy || topicsBusyKinds.size > 0 || dmBusy ? '刷新中…' : '重新读取'
          }">↻</button>
          <div class="nu-mine-side-row">
            <button class="nu-mine-icon" data-mine="account" title="账号设置">⚙</button>
            <button class="nu-mine-icon" data-mine="more" title="导出 / 原网页">⋯</button>
          </div>
        </div>
      </div>

      <div class="nu-mine-head">
        <span class="nu-mine-headline">${
          tab === 'doulists'
            ? '我创建的豆列'
            : tab === 'likes'
              ? '赞了我的回应'
              : tab === 'replies'
                ? '回复了我'
                : tab === 'dm'
                  ? `我的私信${dmUnread > 0 ? `（${dmUnread} 未读）` : ''}`
                  : tab === 'publish'
                    ? '我发起的帖子'
                    : '我回复过的帖子'
        }</span>
        <span class="nu-sub">同步：${syncText(tab)} · 共 ${list.length} 条</span>
      </div>
      ${status ? `<div class="nu-mine-status">${escapeHtml(status)}</div>` : ''}
      <div class="nu-thread-list nu-mine-list">${rowsHtml()}</div>
      <div class="nu-mine-foot">缓存最多 200 条/类，超过时只删最旧的；少于 50 条永不删。可导出 Markdown / JSON。</div>
    `;
  };

  wrap.addEventListener('click', (ev) => {
    const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-mine]');
    if (!el) return;
    const act = el.dataset['mine'];
    if (act === 'tab') {
      const next = el.dataset['tab'];
      if (
        next === 'doulists' ||
        next === 'likes' ||
        next === 'replies' ||
        next === 'dm' ||
        next === 'publish' ||
        next === 'reply'
      ) {
        tab = next;
        paint();
        if (tab === 'dm' && !dmLoaded) void loadDm();
        if (tab === 'publish' && !publishLoaded) void loadTopics('publish');
        if (tab === 'reply' && !replyLoaded) void loadTopics('reply');
      }
    } else if (act === 'refresh') {
      void refresh(true);
    } else if (act === 'more') {
      openMineSheet();
    } else if (act === 'export-md') {
      exportCache('md');
    } else if (act === 'export-json') {
      exportCache('json');
    } else if (act === 'orig') {
      switchOriginal();
    } else if (act === 'open-doulist') {
      const id = el.dataset['id'] ?? '';
      const hit = doulists.find((d) => d.id === id);
      if (hit) openDoulist(hit);
    } else if (act === 'account') {
      openInApp('https://www.douban.com/accounts/');
    } else if (act === 'open-topic') {
      const url = el.dataset['url'] ?? '';
      if (!url) return;
      if (el.dataset['tab'] === 'reply') {
        try {
          const parsed = parseTopicLink(url);
          const tid = parsed.topicId || '';
          const u = new URL(tid ? `https://www.douban.com/group/topic/${tid}/` : url);
          // 必须保留原链接里的 _spm_id，否则受限小组帖会直接返回「没有访问权限」
          if (parsed.spmId) u.searchParams.set('_spm_id', parsed.spmId);
          u.hash = 'da_find_mine=1';
          if (tid) writePendingTopicJump({ topicId: tid, findMine: true });
          openInApp(u.toString());
          return;
        } catch {
          /* 回退原 URL */
        }
      }
      openInApp(url);
    } else if (act === 'open-dm') {
      const id = el.dataset['id'] ?? '';
      if (id) openInApp(`https://www.douban.com/doumail/${id}/`);
    } else if (act === 'open-notice') {
      const t = el.dataset['tab'] === 'likes' ? likes : replies;
      const i = Number.parseInt(el.dataset['i'] ?? '', 10);
      const hit = Number.isFinite(i) ? t[i] : undefined;
      if (hit) openNotice(hit);
    }
  });

  registerThemeApplier(() => {
    themeName = readTheme();
    paint();
  });
  paint();
  syncChromeTheme(themeName);
  void readSharedTheme().then((shared) => {
    if (destroyed) return;
    if (!shared || shared === themeName) return;
    themeName = shared;
    writeTheme(shared);
    paint();
  });

  // 兜底：抓不到「我创建的豆列」时，至少把收藏时记下的收藏夹列出来（和 AI 设置页同一份）
  if (doulists.length === 0) {
    void loadCachedDoulists().then((cached) => {
      if (destroyed) return;
      if (doulists.length > 0 || cached.length === 0) return;
      doulists = cached.map((d) => ({
        id: d.id,
        name: d.name,
        url: `https://www.douban.com/doulist/${d.id}/`,
        ...(d.private ? { private: true } : {}),
      }));
      paint();
    });
  }

  // 进「我的」时自动刷一次（冷却 60s，来回切 Tab 不重复请求）
  try {
    lastSync = Number(window.localStorage?.getItem(MINE_SYNC_AT_KEY) ?? '0') || 0;
  } catch {
    lastSync = 0;
  }
  if (Date.now() - lastSync >= MINE_SYNC_COOLDOWN_MS) void refresh(false);
  else status = '刚同步过，下拉或点「↻ 刷新」可再读一次。';

  // 宿主每次切回「我的」Tab 调一次（冷却由 lastSync 控制，避免来回切重复请求）
  (window as unknown as { __daMineResume?: () => void }).__daMineResume = () => {
    if (destroyed) return;
    if (Date.now() - lastSync >= MINE_SYNC_COOLDOWN_MS) void refresh(false);
  };

  return {
    setDark: (dark: boolean) => {
      wrap.classList.toggle('dark', dark);
      paint();
    },
    destroy: () => {
      destroyed = true;
      delete (window as unknown as { __daMineResume?: () => void }).__daMineResume;
      delete (window as unknown as { __daApplyTheme?: () => void }).__daApplyTheme;
    },
  };
}


/* ───────────────────────── 豆列内页：只读套壳（管理仍回原网页） ───────────────────────── */

/**
 * 豆列内页准原生壳。
 *
 * 只做「看」：标题 + 作者 + 创建/更新时间 + 条目列表（标题、来源、作者、摘要、缩略图）。
 * 管理动作（修改、添加内容、推荐）一律走原网页 —— 那些按钮背后是豆瓣的弹窗与上传逻辑，
 * 重写等于把能用的东西做坏。
 */
function renderDoulistShell(
  shadow: ShadowRoot,
  detail: DoulistDetail,
  switchOriginal: () => void,
): NativeShellHandle {
  const style = document.createElement('style');
  style.textContent = NATIVE_UI_CSS;
  shadow.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = isDarkPreferred() ? 'nu-wrap nu-theme-scope has-bar dark' : 'nu-wrap nu-theme-scope has-bar';
  shadow.appendChild(wrap);

  let themeName: ThemeName = readTheme();
  let destroyed = false;
  /** 展开过摘要的条目（按 url 记，重绘不丢） */
  const expanded = new Set<string>();

  const openInApp = (url: string): void => {
    const bridge = (window as unknown as { __DA_ANDROID__?: { openInApp?: (u: string) => void } }).__DA_ANDROID__;
    if (bridge?.openInApp) {
      bridge.openInApp(url);
      return;
    }
    window.location.href = url;
  };

  const itemHtml = (it: DoulistItem): string => {
    const long = (it.abstract ?? '').length > 120;
    const open = expanded.has(it.url);
    const shown = long && !open ? `${(it.abstract ?? '').slice(0, 120)}…` : (it.abstract ?? '');
    const meta = [it.source, it.authorName].filter(Boolean).join(' · ');
    return `<div class="nu-mine-row nu-dl-item" data-dl="open" data-url="${escapeHtml(it.url)}" role="button" tabindex="0">
      ${
        it.cover
          ? `<img class="nu-mine-thumb" src="${escapeHtml(it.cover)}" alt="" loading="lazy" />`
          : '<div class="nu-mine-thumb">📄</div>'
      }
      <div class="nu-mine-main">
        <div class="nu-mine-title">${escapeHtml(it.title)}</div>
        ${meta ? `<div class="nu-mine-sub">${escapeHtml(meta)}</div>` : ''}
        ${
          shown
            ? `<div class="nu-dl-abstract">${escapeHtml(shown)}${
                long
                  ? `<button class="nu-dl-more" data-dl="more" data-url="${escapeHtml(it.url)}">${
                      open ? '收起' : '展开'
                    }</button>`
                  : ''
              }</div>`
            : ''
        }
      </div>
      <span class="nu-mine-go">去读 ›</span>
    </div>`;
  };

  const paint = (): void => {
    if (destroyed) return;
    syncPageBackdrop(themeName);
    wrap.dataset['theme'] = themeName;
    wrap.classList.toggle('dark', themeIsDark(themeName));
    const d = detail;
    wrap.innerHTML = `
      <div class="nu-sticky nu-mine-bar">
        <div class="nu-mine-tabs">
          <button class="nu-mine-tab on" data-dl="noop">共 ${d.total} 条</button>
        </div>
        <button class="nu-mine-icon" data-dl="refresh" title="刷新">↻</button>
        <button class="nu-mine-icon" data-dl="orig" title="原网页（管理/添加内容）">⋯</button>
      </div>

      <article class="nu-card nu-dl-head">
        <h1 class="nu-dl-title">${escapeHtml(d.title)}</h1>
        <div class="nu-dl-meta">
          ${d.authorAvatar ? `<img class="nu-avatar sm" src="${escapeHtml(d.authorAvatar)}" alt="" />` : ''}
          <span>${escapeHtml(d.authorName || '豆列作者')}</span>
          ${d.createdText ? `<span class="nu-sub">· ${escapeHtml(d.createdText)} 创建</span>` : ''}
          ${d.updatedText ? `<span class="nu-sub">· ${escapeHtml(d.updatedText)} 更新</span>` : ''}
        </div>
        <div class="nu-dl-actions">
          <button class="nu-act-btn" data-dl="orig">管理 / 添加内容（原网页）</button>
        </div>
      </article>

      <div class="nu-thread-list nu-mine-list">
        ${
          d.items.length === 0
            ? '<div class="nu-mine-empty">这个豆列还没有内容。</div>'
            : d.items.map(itemHtml).join('')
        }
      </div>
      <div class="nu-mine-foot">只读视图：管理、添加内容、推荐都请点「原网页」。共 ${d.items.length} 条已读入。</div>
    `;
  };

  wrap.addEventListener('click', (ev) => {
    const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-dl]');
    if (!el) return;
    const act = el.dataset['dl'];
    if (act === 'open') {
      const url = el.dataset['url'] ?? '';
      if (url) openInApp(url);
    } else if (act === 'more') {
      ev.stopPropagation();
      const url = el.dataset['url'] ?? '';
      if (!url) return;
      if (expanded.has(url)) expanded.delete(url);
      else expanded.add(url);
      const anchor = wrap.scrollTop;
      paint();
      wrap.scrollTop = anchor;
    } else if (act === 'refresh') {
      window.location.reload();
    } else if (act === 'orig') {
      switchOriginal();
    }
  });

  registerThemeApplier(() => {
    themeName = readTheme();
    paint();
  });
  paint();
  syncChromeTheme(themeName);
  void readSharedTheme().then((shared) => {
    if (destroyed) return;
    if (!shared || shared === themeName) return;
    themeName = shared;
    writeTheme(shared);
    paint();
  });

  return {
    setDark: (dark: boolean) => {
      wrap.classList.toggle('dark', dark);
      paint();
    },
    destroy: () => {
      destroyed = true;
      delete (window as unknown as { __daApplyTheme?: () => void }).__daApplyTheme;
    },
  };
}


/* ───────────────────────── 豆瓣设置：只读套壳（表单仍在原网页） ───────────────────────── */

/**
 * 账号设置页准原生壳。
 *
 * 只读：把 12 行账号信息（头像 / 昵称 / 密码 / 域名 / 常居地 / 家乡 / 生日 / 邮箱 / 手机号 / 第三方）
 * 排成卡片，点「修改」跳到对应页面；表单本身（上传头像、下拉、验证码）仍在豆瓣原页面完成。
 */
function renderAccountShell(
  shadow: ShadowRoot,
  page: AccountPage,
  switchOriginal: () => void,
): NativeShellHandle {
  const style = document.createElement('style');
  style.textContent = NATIVE_UI_CSS;
  shadow.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = isDarkPreferred() ? 'nu-wrap nu-theme-scope dark' : 'nu-wrap nu-theme-scope';
  shadow.appendChild(wrap);

  let themeName: ThemeName = readTheme();
  let destroyed = false;

  const openInApp = (url: string): void => {
    const bridge = (window as unknown as { __DA_ANDROID__?: { openInApp?: (u: string) => void } }).__DA_ANDROID__;
    if (bridge?.openInApp) {
      bridge.openInApp(url);
      return;
    }
    window.location.href = url;
  };

  const rowHtml = (r: AccountRow): string => {
    // 能直接跳的链接给「修改」，只能原网页操作的（javascript:）也给一个按钮触发切原网页
    const primary = r.actions.find((a) => /^https?:/i.test(a.href));
    const label = primary?.text || (r.actions.length > 0 ? r.actions[0]!.text : '修改');
    return `<div class="nu-mine-row nu-acc-row">
      <div class="nu-mine-main">
        <div class="nu-acc-label">${escapeHtml(r.label)}</div>
        ${r.value ? `<div class="nu-acc-value">${escapeHtml(r.value)}</div>` : ''}
      </div>
      <button class="nu-act-btn nu-acc-btn" data-acc="act" data-href="${escapeHtml(
        primary?.href ?? '',
      )}">${escapeHtml(label)}</button>
    </div>`;
  };

  const paint = (): void => {
    if (destroyed) return;
    syncPageBackdrop(themeName);
    wrap.dataset['theme'] = themeName;
    wrap.classList.toggle('dark', themeIsDark(themeName));
    wrap.innerHTML = `
      <div class="nu-sticky nu-acc-bar">
        <span class="nu-acc-title">账号设置 · ${page.rows.length} 项</span>
        <button class="nu-chip" data-acc="refresh" title="刷新">↻ 刷新</button>
        <button class="nu-chip" data-acc="orig" title="原网页（更换头像 / 城市这类需要弹窗的操作）">原网页</button>
      </div>

      <article class="nu-card nu-acc-head">
        ${page.avatar ? `<img class="nu-acc-avatar" src="${escapeHtml(page.avatar)}" alt="" loading="lazy" />` : ''}
        <div class="nu-mine-main">
          <div class="nu-acc-name">${escapeHtml(page.nickname)}</div>
          <div class="nu-sub">每一项点右侧按钮即可修改；密码、邮箱、手机号都在 App 内完成</div>
        </div>
      </article>

      <p class="nu-acc-hint">
        只有「更换头像 / 常居地 / 家乡 / 生日」这类需要弹窗或上传的，才会临时切到原网页
        —— 操作完点顶栏「准原生」就切回来。
      </p>

      <div class="nu-thread-list nu-mine-list">
        ${page.rows.map(rowHtml).join('')}
      </div>
    `;
  };

  wrap.addEventListener('click', (ev) => {
    const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-acc]');
    if (!el) return;
    const act = el.dataset['acc'];
    if (act === 'act') {
      const href = el.dataset['href'] ?? '';
      if (/^https?:/i.test(href)) openInApp(href);
      else switchOriginal();
    } else if (act === 'refresh') {
      window.location.reload();
    } else if (act === 'orig') {
      switchOriginal();
    }
  });

  registerThemeApplier(() => {
    themeName = readTheme();
    paint();
  });
  paint();
  syncChromeTheme(themeName);
  void readSharedTheme().then((shared) => {
    if (destroyed) return;
    if (!shared || shared === themeName) return;
    themeName = shared;
    writeTheme(shared);
    paint();
  });

  return {
    setDark: (dark: boolean) => {
      wrap.classList.toggle('dark', dark);
      paint();
    },
    destroy: () => {
      destroyed = true;
      delete (window as unknown as { __daApplyTheme?: () => void }).__daApplyTheme;
    },
  };
}


/* ───────────────────────── 账号子页面：表单套壳（提交仍交给豆瓣自己） ───────────────────────── */

/**
 * 改密码 / 解绑邮箱 / 换绑手机 的准原生表单壳。
 *
 * 提交时把值写回原页面 DOM 的 input，再点页面自己的提交按钮：
 * 校验、跳转、错误提示全部由豆瓣处理，我们只负责「长得像 App」。
 */
function renderAccountFormShell(
  shadow: ShadowRoot,
  page: AccountFormPage,
  backToSettings: () => void,
): NativeShellHandle {
  const style = document.createElement('style');
  style.textContent = NATIVE_UI_CSS;
  shadow.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = isDarkPreferred() ? 'nu-wrap nu-theme-scope dark' : 'nu-wrap nu-theme-scope';
  shadow.appendChild(wrap);

  let themeName: ThemeName = readTheme();
  let busy = false;
  let note = '';
  let destroyed = false;
  let submitTimer: number | null = null;
  const fieldValues = new Map<string, string>();

  /** 用「页面自己的」Event 构造器：跨环境用 Node 的 Event 会抛类型错误 */
  const fireEvent = (target: HTMLElement, type: string): void => {
    try {
      const Ctor = (window as unknown as { Event?: typeof Event }).Event ?? Event;
      target.dispatchEvent(new Ctor(type, { bubbles: true }));
    } catch {
      /* 事件派发失败不影响写值 */
    }
  };

  const captureValues = (): void => {
    for (const input of Array.from(wrap.querySelectorAll<HTMLInputElement>('[data-field]'))) {
      const name = input.dataset['field'];
      if (name) fieldValues.set(name, input.value);
    }
  };

  const applyValues = (): void => {
    captureValues();
    let applied = 0;
    for (const field of page.fields) {
      const input = wrap.querySelector<HTMLInputElement>(`[data-field="${field.name}"]`);
      const target = document.querySelector<HTMLInputElement>(`input[name="${field.name}"]`);
      if (!input || !target) continue;
      target.value = fieldValues.get(field.name) ?? input.value;
      fireEvent(target, 'input');
      fireEvent(target, 'change');
      applied += 1;
    }
    if (applied === 0) note = '没找到对应的输入框，建议在原网页里操作。';
  };

  const submit = (): void => {
    if (busy) return;
    applyValues();
    const btn = document.querySelector<HTMLElement>(page.submitSelector);
    if (!btn) {
      note = '没找到原页面的提交按钮，建议在原网页里操作。';
      paint();
      return;
    }
    busy = true;
    note = '正在提交…';
    paint();
    btn.click();
    // 提交后看页面自己给出的结果
    submitTimer = window.setTimeout(() => {
      submitTimer = null;
      if (destroyed) return;
      busy = false;
      const bodyText = (document.body?.innerText ?? '').replace(/\s+/g, ' ');
      const bad = /(错误|失败|不正确|不能|请输入|无效|已锁定|too many)/.exec(bodyText);
      const good = /(成功|已更新|已解绑|已修改|完成)/.exec(bodyText);
      note = bad ? `豆瓣返回：${(bad[0] ?? '').slice(0, 20)}` : good ? '已提交' : '已提交，若没变化可在原网页确认结果';
      paint();
      showMiniToast(shadow, note);
    }, 1400);
  };

  const paint = (): void => {
    if (destroyed) return;
    captureValues();
    syncPageBackdrop(themeName);
    wrap.dataset['theme'] = themeName;
    wrap.classList.toggle('dark', themeIsDark(themeName));
    wrap.innerHTML = `
      <div class="nu-sticky nu-acc-bar">
        <button class="nu-chip" data-af="back">‹ 返回</button>
        <button class="nu-chip" data-af="submit" ${busy ? 'disabled' : ''}>${escapeHtml(page.submitText)}</button>
      </div>
      <article class="nu-card">
        <h1 class="nu-acc-form-title">${escapeHtml(page.title)}</h1>
        <p class="nu-sub">${escapeHtml(page.hint)}</p>
        ${page.fields
          .map(
            (f) => `<div class="nu-acc-field">
              <label class="nu-acc-label" for="af-${escapeHtml(f.name)}">${escapeHtml(f.label)}</label>
              <input class="nu-acc-input" id="af-${escapeHtml(f.name)}" data-field="${escapeHtml(
                f.name,
              )}" type="${f.type}" placeholder="${escapeHtml(f.placeholder)}" autocomplete="off" />
            </div>`,
          )
          .join('')}
        ${note ? `<div class="nu-acc-note">${escapeHtml(note)}</div>` : ''}
        <button class="nu-primary nu-acc-submit" data-af="submit" ${busy ? 'disabled' : ''}>${escapeHtml(
          busy ? '提交中…' : page.submitText,
        )}</button>
      </article>
    `;
    // 重绘后按本地状态回填，校验失败/主题切换不该清空用户已输入的内容
    for (const field of page.fields) {
      const input = wrap.querySelector<HTMLInputElement>(`[data-field="${field.name}"]`);
      if (input) input.value = fieldValues.get(field.name) ?? '';
    }
  };

  wrap.addEventListener('input', (ev) => {
    const el = ev.target as HTMLInputElement;
    const name = el?.dataset?.['field'];
    if (name) fieldValues.set(name, el.value);
  });

  wrap.addEventListener('click', (ev) => {
    const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-af]');
    if (!el) return;
    if (el.dataset['af'] === 'submit') submit();
    else if (el.dataset['af'] === 'back') backToSettings();
  });

  registerThemeApplier(() => {
    themeName = readTheme();
    paint();
  });
  paint();
  syncChromeTheme(themeName);
  void readSharedTheme().then((shared) => {
    if (destroyed) return;
    if (!shared || shared === themeName) return;
    themeName = shared;
    writeTheme(shared);
    paint();
  });

  return {
    setDark: (dark: boolean) => {
      wrap.classList.toggle('dark', dark);
      paint();
    },
    destroy: () => {
      destroyed = true;
      if (submitTimer !== null) {
        window.clearTimeout(submitTimer);
        submitTimer = null;
      }
      delete (window as unknown as { __daApplyTheme?: () => void }).__daApplyTheme;
    },
  };
}

function recordVisitOnce(group: { groupId: string; name?: string; icon?: string; url?: string }): void {
  if (!group.groupId) return;
  const win = window as unknown as { __daRecordedGroupVisit?: string };
  if (win.__daRecordedGroupVisit === group.groupId) return;
  win.__daRecordedGroupVisit = group.groupId;
  void loadDirectoryMeta()
    .then((meta) => saveDirectoryMeta(applyGroupVisit(meta, group)))
    .catch(() => {
      /* ignore */
    });
}

export function installNativeViews(): NativeUiController {
  installTimingHook();
  let enabled = (() => {
    const bridge = (window as unknown as { __DA_ANDROID__?: { getNativeUiMode?: () => boolean } }).__DA_ANDROID__;
    return bridge?.getNativeUiMode ? bridge.getNativeUiMode() : true;
  })();

  let viewShell: NativeShellHandle | null = null;
  /** 用户在本页点过「原网页」：只有这一页暂停准原生，不切全局模式 */
  let localOriginalUrl = '';

  const removeRestoreButton = (): void => {
    document.getElementById(RESTORE_ID)?.remove();
  };

  const showRestoreButton = (): void => {
    removeRestoreButton();
    const btn = document.createElement('button');
    btn.id = RESTORE_ID;
    btn.type = 'button';
    btn.textContent = '恢复准原生界面';
    btn.style.cssText =
      'position:fixed;right:12px;bottom:18px;z-index:2147483000;padding:8px 12px;border-radius:999px;' +
      'border:1px solid rgba(0,0,0,.15);background:#fff;color:#1f2328;' +
      'font:600 13px/1.2 system-ui,-apple-system,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.18);';
    btn.addEventListener('click', () => {
      btn.remove();
      localOriginalUrl = '';
      mountIfMatch();
    });
    document.body.appendChild(btn);
  };

  const teardownShell = (): void => {
    viewShell?.destroy?.();
    document.getElementById(NATIVE_HOST_ID)?.remove();
    setHideOriginalPage(false);
    clearBootMask();
    viewShell = null;
    setNativePullGesture('topic', false);
    delete (window as unknown as { __daGroupResume?: () => void }).__daGroupResume;
    delete (window as unknown as { __daLoadAllCached?: () => void }).__daLoadAllCached;
    delete (window as unknown as { __daApplyTheme?: () => void }).__daApplyTheme;
    resetOverlayLocks();
  };

  const unmount = (): void => {
    const had = Boolean(document.getElementById(NATIVE_HOST_ID)) || Boolean(viewShell);
    teardownShell();
    removeRestoreButton();
    // 原网页模式下「页首上滑进上一页」的接管方要据此重新登记
    if (had) {
      const Ctor =
        (window as unknown as { CustomEvent?: typeof CustomEvent }).CustomEvent ??
        (globalThis as unknown as { CustomEvent?: typeof CustomEvent }).CustomEvent;
      if (Ctor) window.dispatchEvent(new Ctor('da:native-ui-changed'));
    }
  };

  const mountIfMatch = (): void => {
    if (!enabled) {
      unmount();
      return;
    }
    // 先摘启动遮罩：body 还 visibility:hidden 时量出来的尺寸全是 0，
    // 楼层/滚动位置的测量会失准，所以要在渲染之前摘。
    clearBootMask();
    if (document.getElementById(NATIVE_HOST_ID)) return;
    if (localOriginalUrl && localOriginalUrl === window.location.href) return;

    const href = window.location.href;
    if (/\/(?:passport\/login|accounts\/(?:login|logout))/i.test(href)) {
      clearCachedUid();
    }
    // 登录页（accounts.douban.com/passport/login）：原位准原生包裹美化（短信/密码/扫码），绝不隐藏 body 兄弟以免遮挡滑块验证
    if (isLoginShellUrl(href)) {
      if (viewShell) return;
      viewShell = mountLoginShell(() => {
        viewShell?.destroy?.();
        viewShell = null;
      });
      return;
    }
    const isTopic = /\/group\/topic\/\d+/.test(href);
    const isDirectory = !isTopic && isGroupDirectoryUrl(href);
    // 「我的」：提醒 / 回应过的 / 请求 三个页都归这一个视图
    const isMine = !isTopic && isMinePageUrl(href);
    // 豆列内页（/doulist/<id>/）：从「我的 → 豆列」点进来的就是这里
    const isDoulist = !isTopic && isDoulistDetailUrl(href);
    // 豆瓣设置（accounts.douban.com/passport/setting）：只读套壳，表单仍回原网页
    const isAccount = !isTopic && isAccountSettingUrl(href);
    // 账号子页面（改密码 / 解绑邮箱 / 换绑手机）：用原生表单壳，提交仍交给豆瓣
    const accountFormKind = !isTopic ? accountFormKindOf(href) : null;

    const topicData = isTopic ? parseTopicFromDoc(document, href) : null;
    const dirGroups = isDirectory ? parseJoinedGroupsFromDoc(document, href) : null;
    const groupData =
      !topicData && !isDirectory && !isMine && !isDoulist && /\/group\/[^/]+/i.test(href)
        ? parseGroupFromDoc(document, href)
        : null;
    const doulistData = isDoulist ? parseDoulistDetail(document, href) : null;
    const accountData = isAccount ? parseAccountFromDoc(document, href) : null;
    const accountForm = accountFormKind ? parseAccountFormPage(document, accountFormKind) : null;

    // URL 命中某个壳但解析失败时（反爬/登录页/改版），绝不能落进小组壳拿 null 去渲染；
    // 直接退回原网页，由宿主 6 秒兜底也不会卡白屏
    let parsedKind: 'topic' | 'mine' | 'doulist' | 'account' | 'form' | 'groups' | 'group' | null;
    if (isTopic) parsedKind = topicData ? 'topic' : null;
    else if (isMine) parsedKind = 'mine';
    else if (isDoulist) parsedKind = doulistData ? 'doulist' : null;
    else if (isAccount) parsedKind = accountData ? 'account' : null;
    else if (accountFormKind) parsedKind = accountForm ? 'form' : null;
    else if (isDirectory) parsedKind = 'groups';
    else parsedKind = groupData ? 'group' : null;

    if (!parsedKind) {
      unmount();
      return;
    }

    if (topicData) {
      const spmId = parseTopicLink(topicData.post.url).spmId;
      // 记一条「最近看过」：优先读 ~35B 轻量进度微键，避免首屏挂载前重复反序列化数 MB 整帖缓存
      recordTopicVisit({
        topicId: topicData.post.topicId,
        title: topicData.post.title,
        groupName: topicData.post.groupName,
        groupUrl: topicData.post.groupUrl,
        ...(spmId ? { spmId } : {}),
        lastFloor: readCachedTopicFloor(topicData.post.topicId),
      });
    }

    if (topicData && topicData.post.groupUrl) {
      const gid = extractGroupIdFromUrl(topicData.post.groupUrl);
      if (gid) {
        recordVisitOnce({
          groupId: gid,
          name: topicData.post.groupName,
          url: topicData.post.groupUrl,
        });
      }
    } else if (parsedKind === 'group' && groupData && groupData.isSpecificGroup) {
      const gid = groupData.header.groupId || extractGroupIdFromUrl(href);
      if (gid) {
        recordVisitOnce({
          groupId: gid,
          name: groupData.header.groupName,
          icon: groupData.header.icon,
          url: `https://www.douban.com/group/${gid}/`,
        });
      }
    }

    const host = document.createElement('div');
    host.id = NATIVE_HOST_ID;
    const shadow = host.attachShadow({ mode: 'open' });

    const switchOriginal = (): void => {
      enabled = false;
      unmount();
      const bridge = (window as unknown as { __DA_ANDROID__?: { setNativeUiMode?: (on: boolean) => void } }).__DA_ANDROID__;
      bridge?.setNativeUiMode?.(false);
    };

    /**
     * 只收起「这一页」的准原生界面，不动全局模式。
     *
     * 豆列页 / 账号设置页的「原网页」以前调全局 switchOriginal，会把整个 App 切成原网页，
     * 连小组 tab 也变 —— 用户回到小组还得手动切回来。这里只卸掉本页的壳，
     * 重新进入这一页时会自动重新挂上。
     */
    const showOriginalLocal = (): void => {
      const had = Boolean(document.getElementById(NATIVE_HOST_ID)) || Boolean(viewShell);
      localOriginalUrl = window.location.href;
      teardownShell();
      showRestoreButton();
      if (had) {
        const Ctor =
          (window as unknown as { CustomEvent?: typeof CustomEvent }).CustomEvent ??
          (globalThis as unknown as { CustomEvent?: typeof CustomEvent }).CustomEvent;
        if (Ctor) window.dispatchEvent(new Ctor('da:native-ui-changed'));
      }
    };

    try {
      viewShell =
        parsedKind === 'topic' && topicData
          ? renderTopicShell(shadow, topicData, switchOriginal)
          : parsedKind === 'mine'
            ? renderMineShell(shadow, switchOriginal)
            : parsedKind === 'doulist' && doulistData
              ? renderDoulistShell(shadow, doulistData, showOriginalLocal)
              : parsedKind === 'account' && accountData
                ? renderAccountShell(shadow, accountData, showOriginalLocal)
                : parsedKind === 'form' && accountForm && accountFormKind
                  ? renderAccountFormShell(shadow, accountForm, () => {
                      // 「返回」＝回到账号设置页
                      window.location.href = 'https://accounts.douban.com/passport/setting';
                    })
                  : parsedKind === 'groups'
                    ? renderMyGroupsShell(shadow, dirGroups ?? [], href, switchOriginal)
                    : parsedKind === 'group' && groupData
                      ? renderGroupShell(shadow, groupData, switchOriginal)
                      : null;
      if (!viewShell) {
        unmount();
        return;
      }
      setHideOriginalPage(true);
      document.body.prepend(host);
    } catch (err) {
      try {
        console.warn('[da-native-views] mount failed', err);
      } catch {
        /* ignore */
      }
      unmount();
    }
  };

  mountIfMatch();

  const ctrl: NativeUiController = {
    setEnabled: (on: boolean) => {
      const wasEnabled = enabled;
      enabled = on;
      if (on) {
        // 全局从「原网页」切回「准原生」时清掉本页的局部退出标记；其它层重复发 true 不动它
        if (!wasEnabled) localOriginalUrl = '';
        mountIfMatch();
      } else {
        localOriginalUrl = '';
        unmount();
      }
    },
    setDark: (dark: boolean) => {
      viewShell?.setDark(dark);
    },
  };
  activeController = ctrl;
  (window as unknown as { __daSetNativeUi?: (on: boolean) => void }).__daSetNativeUi = ctrl.setEnabled;
  (window as unknown as { __daSyncNativeHideAi?: () => void }).__daSyncNativeHideAi = () => {
    syncNativeHideAi();
  };
  const prevSetNativeDark = (window as unknown as { __daSetNativeDark?: (d: boolean) => void }).__daSetNativeDark;
  (window as unknown as { __daSetNativeDark?: (d: boolean) => void }).__daSetNativeDark = (dark: boolean) => {
    prevSetNativeDark?.(dark);
    ctrl.setDark(dark);
  };

  return ctrl;
}
