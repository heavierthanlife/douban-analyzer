/**
 * 准原生官方级 UI 渲染与交互引擎（1B + 2ABCDEFG + 3A）。
 *
 * 挂载在 Shadow DOM（#da-native-root）里，隐藏原页面外观但保留原 DOM 与隐藏表单在背后，
 * 遇到发新帖、传多图、验证码、投票或组管时可随时一毫秒切回原网页。
 */

import { escapeHtml } from '../../shared/text.js';
import { openLightbox } from './lightbox.js';
import { setNativeOverlayLock } from '../overlay-lock.js';
import { parseGroupFromDoc, parseGroupThreadsFromDoc, type ParsedGroupPage, type ParsedGroupThread } from './group-parser.js';
import { parseCommentsFromDoc, parseTopicFromDoc, type ParsedTopicComment, type ParsedTopicPage } from './topic-parser.js';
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
const HIDE_ORIG_STYLE_ID = 'da-native-hide-orig';

const HIDE_ORIG_CSS = `
#db-global-nav,
#db-nav-group,
#wrapper,
#footer {
  display: none !important;
}
body {
  margin: 0 !important;
  padding: 0 !important;
  background: transparent !important;
}
`;

const NATIVE_UI_CSS = `
:host {
  all: initial;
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
.nu-wrap.dark {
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
.nu-wrap {
  min-height: 100vh;
  background: var(--nu-bg);
  color: var(--nu-fg);
  padding-bottom: 72px;
  box-sizing: border-box;
}
.nu-sticky {
  position: sticky;
  top: 0;
  z-index: 20;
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
  margin-left: auto;
  background: var(--nu-accent-soft);
  border-color: var(--nu-accent);
  color: var(--nu-accent-fg);
  font-weight: 650;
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
.nu-rich {
  font-size: 14.5px;
  line-height: 1.56;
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
}
.nu-comment.flash {
  background: var(--nu-accent-soft);
}
.nu-comment-body {
  margin: 3px 0 0;
  font-size: 14px;
  line-height: 1.5;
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
.nu-wrap.dark .nu-primary { color: #0e2112; }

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
.nu-wrap.dark .nu-group-join { color: #0e2112; }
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
}
.nu-thread-card:active {
  background: var(--nu-accent-soft);
}
.nu-thread-title {
  font-size: 14px;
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
.nu-dir-search {
  flex: 1;
  min-width: 0;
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
`;

export interface NativeUiController {
  setEnabled: (on: boolean) => void;
  setDark: (dark: boolean) => void;
}

let activeController: NativeUiController | null = null;

function setHideOriginalPage(hide: boolean): void {
  const existing = document.getElementById(HIDE_ORIG_STYLE_ID);
  if (hide && !existing) {
    const s = document.createElement('style');
    s.id = HIDE_ORIG_STYLE_ID;
    s.textContent = HIDE_ORIG_CSS;
    (document.head || document.documentElement).appendChild(s);
  } else if (!hide && existing) {
    existing.remove();
  }
  const aiHost = document.getElementById('douban-ai-analyzer-host');
  if (aiHost) aiHost.classList.toggle('da-hide-trigger', hide);
}

function showMiniToast(shadow: ShadowRoot, msg: string): void {
  shadow.querySelector('.nu-toast')?.remove();
  const el = document.createElement('div');
  el.className = 'nu-toast';
  el.textContent = msg;
  shadow.appendChild(el);
  window.setTimeout(() => el.remove(), 2000);
}

function isDarkPreferred(): boolean {
  const bridge = (window as unknown as { __DA_ANDROID__?: { getDarkMode?: () => boolean } }).__DA_ANDROID__;
  if (bridge?.getDarkMode) return bridge.getDarkMode();
  return document.getElementById('douban-ai-analyzer-host')?.shadowRoot?.querySelector('.da-root')?.classList.contains('dark') === true;
}

function toggleDarkEverywhere(nextDark: boolean): void {
  const bridge = (window as unknown as { __DA_ANDROID__?: { setDarkMode?: (d: boolean) => void } }).__DA_ANDROID__;
  bridge?.setDarkMode?.(nextDark);
  (window as unknown as { __daSyncPanelDark?: (d: boolean) => void }).__daSyncPanelDark?.(nextDark);
  activeController?.setDark(nextDark);
}

function openAiPanel(tab: 'panel' | 'history' | 'batch' | 'lexicon' = 'panel'): void {
  const fn = (window as unknown as { __daOpenPanel?: (t?: 'panel' | 'history' | 'batch' | 'lexicon') => void }).__daOpenPanel;
  fn?.(tab);
}

/** 挂载准原生帖子视图 */
function renderTopicShell(
  shadow: ShadowRoot,
  initial: ParsedTopicPage,
  switchOriginal: () => void,
): { setDark: (d: boolean) => void } {
  const style = document.createElement('style');
  style.textContent = NATIVE_UI_CSS;
  shadow.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = isDarkPreferred() ? 'nu-wrap dark' : 'nu-wrap';
  shadow.appendChild(wrap);

  let post = { ...initial.post };
  let allComments: ParsedTopicComment[] = [...initial.comments];
  let nextPageUrl = initial.nextPageUrl;
  let loadedPages = 1;
  let filter: 'all' | 'op' | 'hot' = 'all';
  let sortOrder: 'asc' | 'desc' = 'asc';
  let replyTo: ParsedTopicComment | null = null;
  let loadingMore = false;

  const readStateKey = `da_topic_read_v1:${post.topicId}`;
  interface TopicReadState {
    url: string;
    comments: ParsedTopicComment[];
    nextPageUrl: string | null;
    loadedPages: number;
    filter: 'all' | 'op' | 'hot';
    sortOrder: 'asc' | 'desc';
    topFloor: number;
    scrollY: number;
    at: number;
  }

  const detectTopFloor = (): number => {
    const nodes = Array.from(wrap.querySelectorAll<HTMLElement>('.nu-comment[data-floor]'));
    for (const el of nodes) {
      const rect = el.getBoundingClientRect();
      if (rect.bottom > 48) {
        return Number.parseInt(el.dataset['floor'] ?? '0', 10) || 0;
      }
    }
    return 0;
  };

  const saveReadState = (): void => {
    try {
      const state: TopicReadState = {
        url: post.url,
        comments: allComments.slice(0, 500),
        nextPageUrl,
        loadedPages,
        filter,
        sortOrder,
        topFloor: detectTopFloor(),
        scrollY: Math.round(window.scrollY || 0),
        at: Date.now(),
      };
      sessionStorage.setItem(readStateKey, JSON.stringify(state));
    } catch {
      /* sessionStorage 配额满时忽略，不影响阅读 */
    }
  };

  let restoredTarget: { topFloor: number; scrollY: number } | null = null;
  try {
    const raw = sessionStorage.getItem(readStateKey);
    if (raw) {
      const saved = JSON.parse(raw) as TopicReadState;
      const freshEnough = Date.now() - (saved.at || 0) < 2 * 3600_000;
      const sameEntryUrl = saved.url === post.url;
      if (freshEnough && sameEntryUrl && Array.isArray(saved.comments) && saved.comments.length >= allComments.length) {
        // 用当前页面最新刷到的第一页评论合并点赞等状态，保留已加载的后续分页楼层
        const freshMap = new Map(allComments.map((c) => [c.cid, c]));
        allComments = saved.comments.map((c) => freshMap.get(c.cid) ?? c);
        nextPageUrl = saved.nextPageUrl ?? nextPageUrl;
        loadedPages = Math.max(1, saved.loadedPages || 1);
        if (saved.filter === 'all' || saved.filter === 'op' || saved.filter === 'hot') filter = saved.filter;
        if (saved.sortOrder === 'asc' || saved.sortOrder === 'desc') sortOrder = saved.sortOrder;
        if (saved.topFloor > 0 || saved.scrollY > 40) {
          restoredTarget = { topFloor: saved.topFloor || 0, scrollY: saved.scrollY || 0 };
        }
      }
    }
  } catch {
    /* ignore */
  }

  const allImages = (): string[] => [
    ...post.images,
    ...allComments.flatMap((c) => c.images),
  ];

  const paint = (): void => {
    let list = [...allComments];
    if (filter === 'op') {
      list = list.filter((c) => c.isOp);
    } else if (filter === 'hot') {
      list = list.filter((c) => c.likes > 0).sort((a, b) => b.likes - a.likes);
    }
    if (sortOrder === 'desc' && filter !== 'hot') {
      list.reverse();
    }

    const darkIcon = wrap.classList.contains('dark') ? '☀️' : '🌙';
    wrap.innerHTML = `
      <div class="nu-sticky">
        <button class="nu-chip ${filter === 'all' ? 'on' : ''}" data-act="f-all">全部 (${allComments.length})</button>
        <button class="nu-chip ${filter === 'op' ? 'on' : ''}" data-act="f-op">只看楼主</button>
        <button class="nu-chip ${filter === 'hot' ? 'on' : ''}" data-act="f-hot">高赞</button>
        <button class="nu-chip" data-act="sort">${sortOrder === 'asc' ? '正序 ↑' : '倒序 ↓'}</button>
        <button class="nu-chip" data-act="dark">${darkIcon}</button>
        <button class="nu-chip ai" data-act="ai">🤖 AI 总结</button>
      </div>

      <article class="nu-card">
        ${post.groupName ? `<a class="nu-group-link" href="${escapeHtml(post.groupUrl)}">${escapeHtml(post.groupName)} ›</a>` : ''}
        <h1 class="nu-topic-title">${escapeHtml(post.title)}</h1>
        <div class="nu-author-row">
          ${post.authorAvatar ? `<img class="nu-avatar" src="${escapeHtml(post.authorAvatar)}" alt="" />` : '<div class="nu-avatar"></div>'}
          <div class="nu-author-meta">
            <span class="nu-author-name">${escapeHtml(post.authorName)} <i class="nu-op-badge">楼主</i></span>
            <span class="nu-sub">${escapeHtml(post.createTime)}${post.ipLocation ? ` · ${escapeHtml(post.ipLocation)}` : ''}</span>
          </div>
        </div>
        <div class="nu-rich" data-role="op-content">${post.contentHtml || '<p class="nu-sub">（无正文内容）</p>'}</div>
      </article>

      <div class="nu-comment-list" data-role="comments-box">
        ${
          list.length === 0
            ? '<div class="nu-card" style="text-align:center;color:var(--nu-muted)">当前筛选下没有楼层</div>'
            : list
                .map(
                  (c) => `
          <div class="nu-comment" data-cid="${escapeHtml(c.cid)}" data-floor="${c.floor}">
            <div class="nu-author-row" style="margin-bottom:3px">
              ${c.authorAvatar ? `<img class="nu-avatar sm" src="${escapeHtml(c.authorAvatar)}" alt="" />` : '<div class="nu-avatar sm"></div>'}
              <div class="nu-author-meta">
                <span class="nu-author-name">${escapeHtml(c.authorName)}${c.isOp ? ' <i class="nu-op-badge">楼主</i>' : ''}</span>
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
            ${
              c.quoteText
                ? `<div class="nu-quote" data-act="jump-quote" data-qauthor="${escapeHtml(c.quoteAuthor)}" data-qtext="${escapeHtml(c.quoteText.slice(0, 24))}">
                    ${c.quoteAuthor ? `<strong>${escapeHtml(c.quoteAuthor)}：</strong>` : ''}${escapeHtml(c.quoteText)}
                  </div>`
                : ''
            }
            <div class="nu-comment-body">${c.contentHtml}</div>
          </div>`,
                )
                .join('')
        }
      </div>

      ${
        nextPageUrl
          ? `<button class="nu-load-more" data-act="load-more" ${loadingMore ? 'disabled' : ''}>${
              loadingMore ? '正在加载下一页…' : `加载下一页评论（当前第 ${initial.currentPage + loadedPages - 1}/${initial.totalPages} 页）`
            }</button>`
          : `<div style="text-align:center;padding:12px;font-size:12px;color:var(--nu-muted)">已加载到当前最后一页（共 ${allComments.length} 条）</div>`
      }

      <div class="nu-bottom-bar">
        <button class="nu-fake-input" data-act="open-reply">${post.canReply ? '写点什么…' : '登录后可回帖'}</button>
        <button class="nu-bar-btn ${post.isLiked ? 'on' : ''}" data-act="like-post">👍 ${post.likeCount || '赞'}</button>
        <button class="nu-bar-btn ${post.isCollected ? 'on' : ''}" data-act="fav-post">${post.isCollected ? '⭐ 已藏' : '☆ 收藏'}</button>
        <button class="nu-bar-btn" data-act="orig">原网页</button>
      </div>
    `;
  };

  const openReplyDrawer = (): void => {
    shadow.querySelector('.nu-reply-backdrop')?.remove();
    if (!post.canReply) {
      showMiniToast(shadow, '当前未登录或本帖已禁止回复，切原网页可看详情');
      return;
    }

    const backdrop = document.createElement('div');
    backdrop.className = 'nu-reply-backdrop';
    backdrop.innerHTML = `
      <div class="nu-reply-sheet">
        <div class="nu-reply-head">
          <span>${replyTo ? `回复 #${replyTo.floor} ${escapeHtml(replyTo.authorName)}` : '发表评论'}</span>
          <button class="nu-act-btn" data-r="to-orig">🖼️ 传图/验证码用原网页</button>
        </div>
        <textarea class="nu-reply-textarea" placeholder="${post.hasCaptcha ? '检测到可能需要验证码，建议点右上角用原网页回复' : '友善发言…'}"></textarea>
        <div class="nu-reply-foot">
          <button class="nu-act-btn" data-r="cancel">取消</button>
          <button class="nu-primary" data-r="send">发送</button>
        </div>
      </div>
    `;

    const textarea = backdrop.querySelector<HTMLTextAreaElement>('.nu-reply-textarea')!;
    const sendBtn = backdrop.querySelector<HTMLButtonElement>('[data-r="send"]')!;
    const closeReply = (): void => {
      setNativeOverlayLock('reply', false);
      backdrop.remove();
    };

    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop) {
        closeReply();
        return;
      }
      const act = (ev.target as HTMLElement).closest<HTMLElement>('[data-r]')?.dataset['r'];
      if (act === 'cancel') closeReply();
      else if (act === 'to-orig') {
        closeReply();
        switchOriginal();
      } else if (act === 'send') {
        const text = textarea.value.trim();
        if (!text) return;
        sendBtn.disabled = true;
        sendBtn.textContent = '发送中…';
        void submitReplyViaForm(text, replyTo?.cid ?? '').then((res) => {
          if (res.ok) {
            closeReply();
            replyTo = null;
            showMiniToast(shadow, '已发送，正在刷新评论');
            window.location.reload();
          } else {
            sendBtn.disabled = false;
            sendBtn.textContent = '发送';
            showMiniToast(shadow, res.reason);
          }
        });
      }
    });

    shadow.appendChild(backdrop);
    setNativeOverlayLock('reply', true);
    textarea.focus();
  };

  async function submitReplyViaForm(commentText: string, refCid: string): Promise<{ ok: boolean; reason: string }> {
    if (!post.ck) return { ok: false, reason: '未拿到登录令牌，请切「原网页」回复' };
    try {
      const formData = new URLSearchParams();
      formData.set('ck', post.ck);
      formData.set('rv_comment', commentText);
      formData.set('start', '0');
      formData.set('submit_btn', '发送');
      if (refCid && !refCid.startsWith('f-')) {
        formData.set('ref_cid', refCid);
      }
      const resp = await fetch(post.replyAction, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData.toString(),
      });
      const html = await resp.text();
      if (/captcha|验证码|请输入下图中的字符/i.test(html)) {
        return { ok: false, reason: '需要输入验证码，请点上方「用原网页」提交' };
      }
      if (!resp.ok) return { ok: false, reason: `发送失败（${resp.status}），可切原网页重试` };
      return { ok: true, reason: '' };
    } catch (err) {
      return { ok: false, reason: `发送失败：${err instanceof Error ? err.message : String(err)}` };
    }
  }

  wrap.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement;
    const img = target.closest<HTMLImageElement>('img[data-da-img]');
    if (img) {
      ev.preventDefault();
      const url = img.getAttribute('data-da-img') || img.src;
      const imgs = allImages();
      const idx = Math.max(0, imgs.indexOf(url));
      openLightbox(imgs, idx);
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
      case 'f-hot':
        filter = 'hot';
        paint();
        break;
      case 'sort':
        sortOrder = sortOrder === 'asc' ? 'desc' : 'asc';
        paint();
        break;
      case 'dark':
        toggleDarkEverywhere(!wrap.classList.contains('dark'));
        break;
      case 'ai':
        openAiPanel('panel');
        break;
      case 'orig':
        switchOriginal();
        break;
      case 'open-reply':
        replyTo = null;
        openReplyDrawer();
        break;
      case 'reply-comment': {
        const cid = actEl.dataset['cid'] ?? '';
        replyTo = allComments.find((c) => c.cid === cid) ?? null;
        openReplyDrawer();
        break;
      }
      case 'vote-comment': {
        const cid = actEl.dataset['cid'] ?? '';
        const item = allComments.find((c) => c.cid === cid);
        if (!item) break;
        const origBtn = document.querySelector<HTMLElement>(
          `#comments .comment-item[data-cid="${cid}"] .comment-vote, #comments [data-cid="${cid}"].comment-vote`,
        );
        if (origBtn) {
          origBtn.click();
          item.isLiked = !item.isLiked;
          item.likes += item.isLiked ? 1 : -1;
          paint();
        } else {
          showMiniToast(shadow, '未登录或当前不可赞，切原网页可操作');
        }
        break;
      }
      case 'like-post': {
        const origLike = document.querySelector<HTMLElement>('.action-react .react-btn, .topic-opt .lnk-like');
        if (origLike) {
          origLike.click();
          post.isLiked = !post.isLiked;
          post.likeCount += post.isLiked ? 1 : -1;
          paint();
        } else {
          showMiniToast(shadow, '未找到点赞按钮，切原网页可操作');
        }
        break;
      }
      case 'fav-post': {
        const origFav = document.querySelector<HTMLElement>('.fav-add, .action-collect .collect-btn');
        if (origFav) {
          origFav.click();
          post.isCollected = !post.isCollected;
          paint();
        } else {
          showMiniToast(shadow, '未找到收藏按钮，切原网页可操作');
        }
        break;
      }
      case 'jump-quote': {
        const qtext = actEl.dataset['qtext'] ?? '';
        if (!qtext) break;
        const hit = allComments.find((c) => c.contentHtml.includes(qtext.slice(0, 12)));
        if (hit) {
          const el = wrap.querySelector<HTMLElement>(`.nu-comment[data-cid="${hit.cid}"]`);
          el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el?.classList.add('flash');
          window.setTimeout(() => el?.classList.remove('flash'), 1500);
        } else {
          showMiniToast(shadow, '被引用的楼层不在当前已加载页中');
        }
        break;
      }
      case 'load-more': {
        if (!nextPageUrl || loadingMore) break;
        loadingMore = true;
        paint();
        const targetUrl = nextPageUrl;
        void fetch(targetUrl, { credentials: 'include' })
          .then((r) => r.text())
          .then((html) => {
            const doc = new DOMParser().parseFromString(html, 'text/html');
            const u = new URL(targetUrl);
            const start = Math.max(0, Number.parseInt(u.searchParams.get('start') ?? '0', 10) || 0);
            const more = parseCommentsFromDoc(doc, start, post.authorId, post.authorName, targetUrl);
            const seen = new Set(allComments.map((c) => c.cid));
            for (const m of more) {
              if (!seen.has(m.cid)) allComments.push(m);
            }
            const nextHref = doc.querySelector<HTMLAnchorElement>('.paginator .next a[href]')?.getAttribute('href');
            nextPageUrl = nextHref ? new URL(nextHref, targetUrl).toString() : null;
            loadedPages += 1;
            saveReadState();
          })
          .catch(() => showMiniToast(shadow, '加载下一页失败'))
          .finally(() => {
            loadingMore = false;
            paint();
          });
        break;
      }
    }
  });

  // 点链接离开本楼前立刻存一次阅读楼层，返回时直接恢复到那一页和那一楼
  wrap.addEventListener('click', (ev) => {
    const link = (ev.target as HTMLElement).closest<HTMLAnchorElement>('a[href]');
    if (link) saveReadState();
  }, true);

  let scrollSaveTimer: number | null = null;
  window.addEventListener('scroll', () => {
    if (scrollSaveTimer !== null) window.clearTimeout(scrollSaveTimer);
    scrollSaveTimer = window.setTimeout(() => {
      scrollSaveTimer = null;
      saveReadState();
    }, 300);
  }, { passive: true });
  window.addEventListener('pagehide', saveReadState);

  paint();

  if (restoredTarget) {
    const target = restoredTarget;
    const raf = window.requestAnimationFrame ?? ((cb: FrameRequestCallback) => window.setTimeout(cb, 16));
    raf(() => {
      if (target.topFloor > 0) {
        const el = wrap.querySelector<HTMLElement>(`.nu-comment[data-floor="${target.topFloor}"]`);
        if (el) {
          el.scrollIntoView({ block: 'start' });
          window.scrollBy(0, -52);
          return;
        }
      }
      if (target.scrollY > 0) window.scrollTo(0, target.scrollY);
    });
  }

  return {
    setDark: (dark: boolean) => {
      wrap.classList.toggle('dark', dark);
      paint();
    },
  };
}

/** 挂载准原生小组列表视图 */
function renderGroupShell(
  shadow: ShadowRoot,
  initial: ParsedGroupPage,
  switchOriginal: () => void,
): { setDark: (d: boolean) => void } {
  const style = document.createElement('style');
  style.textContent = NATIVE_UI_CSS;
  shadow.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = isDarkPreferred() ? 'nu-wrap dark' : 'nu-wrap';
  shadow.appendChild(wrap);

  const threads: ParsedGroupThread[] = [...initial.threads];
  let nextPageUrl = initial.nextPageUrl;
  let loadingMore = false;
  let introOpen = false;

  const paint = (): void => {
    const h = initial.header;
    const darkIcon = wrap.classList.contains('dark') ? '☀️' : '🌙';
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

      <div class="nu-sticky">
        ${h.tabs
          .map(
            (t) =>
              `<a class="nu-chip ${t.active ? 'on' : ''}" href="${escapeHtml(t.url)}" style="text-decoration:none">${escapeHtml(t.label)}</a>`,
          )
          .join('')}
        ${h.newTopicUrl ? `<a class="nu-chip" href="${escapeHtml(h.newTopicUrl)}" style="text-decoration:none">✏️ 发帖</a>` : ''}
        ${initial.isSpecificGroup ? '<button class="nu-chip" data-gact="lexicon">📖 词典</button>' : ''}
        ${initial.isSpecificGroup ? '<button class="nu-chip ai" data-gact="batch">🎵 批量分析</button>' : ''}
        <button class="nu-chip" data-gact="dark">${darkIcon}</button>
        <button class="nu-chip" data-gact="orig">原网页</button>
      </div>

      <div class="nu-thread-list">
        ${threads
          .map(
            (t) => `
          <a class="nu-thread-card" href="${escapeHtml(t.url)}">
            <div class="nu-thread-title">
              ${t.isTop ? '<span class="nu-tag top">置顶</span>' : ''}
              ${t.isElite ? '<span class="nu-tag elite">精</span>' : ''}
              ${escapeHtml(t.title)}
            </div>
            <div class="nu-thread-meta">
              <span class="nu-thread-author">${escapeHtml(t.authorName || '组员')}${t.lastReply ? ` · ${escapeHtml(t.lastReply)}` : ''}</span>
              <span class="nu-reply-pill">${t.replies > 0 ? `${t.replies} 回复` : '0 回复'}</span>
            </div>
          </a>`,
          )
          .join('')}
      </div>

      ${
        nextPageUrl
          ? `<button class="nu-load-more" data-gact="load-more" ${loadingMore ? 'disabled' : ''}>${
              loadingMore ? '正在加载更多帖子…' : '加载更多帖子'
            }</button>`
          : ''
      }
    `;
  };

  wrap.addEventListener('click', (ev) => {
    const actEl = (ev.target as HTMLElement).closest<HTMLElement>('[data-gact]');
    if (!actEl) return;
    const act = actEl.dataset['gact'];
    if (act === 'toggle-intro') {
      introOpen = !introOpen;
      paint();
    } else if (act === 'dark') {
      toggleDarkEverywhere(!wrap.classList.contains('dark'));
    } else if (act === 'batch') {
      openAiPanel('batch');
    } else if (act === 'lexicon') {
      openAiPanel('lexicon');
    } else if (act === 'orig') {
      switchOriginal();
    } else if (act === 'load-more' && nextPageUrl && !loadingMore) {
      loadingMore = true;
      paint();
      const targetUrl = nextPageUrl;
      void fetch(targetUrl, { credentials: 'include' })
        .then((r) => r.text())
        .then((html) => {
          const doc = new DOMParser().parseFromString(html, 'text/html');
          const more = parseGroupThreadsFromDoc(doc, targetUrl);
          const seen = new Set(threads.map((t) => t.topicId));
          for (const t of more) if (!seen.has(t.topicId)) threads.push(t);
          const nextHref = doc.querySelector<HTMLAnchorElement>('.paginator .next a[href]')?.getAttribute('href');
          nextPageUrl = nextHref ? new URL(nextHref, targetUrl).toString() : null;
        })
        .catch(() => showMiniToast(shadow, '加载失败'))
        .finally(() => {
          loadingMore = false;
          paint();
        });
    }
  });

  paint();
  return {
    setDark: (dark: boolean) => {
      wrap.classList.toggle('dark', dark);
      paint();
    },
  };
}

/** 挂载准原生「我的小组」目录页（替代原「我的小组讨论」，按置顶 + 访问频率 + 最近访问排序） */
function renderMyGroupsShell(
  shadow: ShadowRoot,
  initialGroups: DirectoryGroup[],
  currentUrl: string,
  switchOriginal: () => void,
): { setDark: (d: boolean) => void } {
  const style = document.createElement('style');
  style.textContent = NATIVE_UI_CSS;
  shadow.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = isDarkPreferred() ? 'nu-wrap dark' : 'nu-wrap';
  shadow.appendChild(wrap);

  const isOnJoins = isGroupJoinsUrl(currentUrl);
  let groups: DirectoryGroup[] = isOnJoins ? [...initialGroups] : [];
  let meta: GroupDirectoryMeta = emptyDirectoryMeta();
  let query = '';
  let loadingMine = !isOnJoins || Boolean(document.querySelector('.paginator .next a[href]'));

  const paint = (): void => {
    const sorted = loadingMine && groups.length === 0 ? [] : sortDirectoryGroups(groups, meta);
    const q = query.trim().toLowerCase();
    const visible = q ? sorted.filter((g) => g.name.toLowerCase().includes(q)) : sorted;
    const darkIcon = wrap.classList.contains('dark') ? '☀️' : '🌙';
    const placeholder = sorted.length > 0 ? `筛选我的小组（共 ${sorted.length} 个）…` : '筛选我的小组…';

    wrap.innerHTML = `
      <div class="nu-dir-bar">
        <input class="nu-dir-search" data-role="dir-search" placeholder="${escapeHtml(placeholder)}" value="${escapeHtml(query)}" />
        ${loadingMine && groups.length > 0 ? '<span class="nu-chip" style="opacity:.75;cursor:default">同步中…</span>' : ''}
        <button class="nu-chip" data-mact="dark">${darkIcon}</button>
        <button class="nu-chip" data-mact="orig">原网页</button>
      </div>
      <div class="nu-thread-list">
        ${
          visible.length === 0
            ? `<div class="nu-card" style="text-align:center;color:var(--nu-muted)">${
                loadingMine ? '正在读取加入的全部小组…' : '没有匹配的小组'
              }</div>`
            : visible
                .map((g) => {
                  const subParts = [
                    g.visitCount > 0 ? `常逛 ${g.visitCount} 次` : '',
                    g.membersText ? `${g.membersText} 成员` : '',
                  ].filter(Boolean);
                  return `
            <div class="nu-dir-card">
              <a class="nu-dir-main" href="${escapeHtml(g.url)}">
                ${
                  g.icon
                    ? `<img class="nu-dir-icon" src="${escapeHtml(g.icon)}" alt="" />`
                    : `<div class="nu-dir-icon">💬</div>`
                }
                <div class="nu-dir-info">
                  <div class="nu-dir-name">${escapeHtml(g.name)}</div>
                  <div class="nu-dir-sub">${escapeHtml(subParts.join(' · ') || '点击进入小组')}</div>
                </div>
              </a>
              <button class="nu-dir-pin ${g.pinned ? 'on' : ''}" data-mact="pin" data-gid="${escapeHtml(g.groupId)}" title="${g.pinned ? '取消置顶' : '置顶该小组'}">
                ${g.pinned ? '📌 已置顶' : '置顶'}
              </button>
            </div>`;
                })
                .join('')
        }
      </div>
    `;

    // 保留搜索输入焦点
    const input = wrap.querySelector<HTMLInputElement>('[data-role="dir-search"]');
    if (input && query) {
      input.focus();
      input.setSelectionRange(query.length, query.length);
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
    if (act === 'dark') {
      toggleDarkEverywhere(!wrap.classList.contains('dark'));
    } else if (act === 'orig') {
      switchOriginal();
    } else if (act === 'pin') {
      const gid = actEl.dataset['gid'] ?? '';
      if (!gid) return;
      meta = toggleDirectoryPin(meta, gid, groups);
      void saveDirectoryMeta(meta);
      paint();
    }
  });

  paint();

  const metaPromise = loadDirectoryMeta().then((loaded) => {
    meta = loaded;
    if (!isOnJoins && groups.length === 0 && loaded.cachedGroups?.length) {
      groups = [...loaded.cachedGroups];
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
            minePageUrl = mineResp.url || 'https://www.douban.com/group/mine';
            mineDoc = new ParserCtor().parseFromString(await mineResp.text(), 'text/html');
            joinsUrl = findJoinsUrlFromDoc(mineDoc, minePageUrl);
          }

          if (joinsUrl) {
            visitedUrls.add(joinsUrl);
            const jr = await fetch(joinsUrl, { credentials: 'include' });
            pageUrl = jr.url || joinsUrl;
            visitedUrls.add(pageUrl);
            doc = new ParserCtor().parseFromString(await jr.text(), 'text/html');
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
          const nextHref = doc
            .querySelector<HTMLAnchorElement>('.paginator .next a[href], link[rel="next"][href]')
            ?.getAttribute('href');
          if (!nextHref) break;
          const nextUrl = new URL(nextHref, pageUrl).toString();
          if (visitedUrls.has(nextUrl)) break;
          visitedUrls.add(nextUrl);
          const nr = await fetch(nextUrl, { credentials: 'include' });
          pageUrl = nr.url || nextUrl;
          doc = new ParserCtor().parseFromString(await nr.text(), 'text/html');
          const before = collected.length;
          addMany(parseJoinedGroupsFromDoc(doc, pageUrl));
          if (collected.length === before) break;
        }

        if (collected.length > 0) {
          groups = collected;
          await metaPromise;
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
        paint();
      }
    })();
  } else {
    void metaPromise.then((loaded) => {
      if (groups.length > 0) {
        meta = { ...loaded, cachedGroups: groups };
        void saveDirectoryMeta(meta);
      }
    });
  }

  return {
    setDark: (dark: boolean) => {
      wrap.classList.toggle('dark', dark);
      paint();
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
  let enabled = (() => {
    const bridge = (window as unknown as { __DA_ANDROID__?: { getNativeUiMode?: () => boolean } }).__DA_ANDROID__;
    return bridge?.getNativeUiMode ? bridge.getNativeUiMode() : true;
  })();

  let viewShell: { setDark: (d: boolean) => void } | null = null;

  const unmount = (): void => {
    document.getElementById(NATIVE_HOST_ID)?.remove();
    setHideOriginalPage(false);
    viewShell = null;
  };

  const mountIfMatch = (): void => {
    if (!enabled) {
      unmount();
      return;
    }
    if (document.getElementById(NATIVE_HOST_ID)) return;

    const href = window.location.href;
    const isTopic = /\/group\/topic\/\d+/.test(href);
    const isDirectory = !isTopic && isGroupDirectoryUrl(href);

    const topicData = isTopic ? parseTopicFromDoc(document, href) : null;
    const dirGroups = isDirectory ? parseJoinedGroupsFromDoc(document, href) : null;
    const groupData =
      !topicData && !isDirectory && /\/group\/[^/]+/i.test(href) ? parseGroupFromDoc(document, href) : null;

    if (topicData && topicData.post.groupUrl) {
      const gid = extractGroupIdFromUrl(topicData.post.groupUrl);
      if (gid) {
        recordVisitOnce({
          groupId: gid,
          name: topicData.post.groupName,
          url: topicData.post.groupUrl,
        });
      }
    } else if (groupData && groupData.isSpecificGroup) {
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

    if (!topicData && !isDirectory && !groupData) {
      unmount();
      return;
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

    viewShell = topicData
      ? renderTopicShell(shadow, topicData, switchOriginal)
      : isDirectory
        ? renderMyGroupsShell(shadow, dirGroups ?? [], href, switchOriginal)
        : renderGroupShell(shadow, groupData!, switchOriginal);

    setHideOriginalPage(true);
    document.body.prepend(host);
  };

  mountIfMatch();

  const ctrl: NativeUiController = {
    setEnabled: (on: boolean) => {
      enabled = on;
      if (on) mountIfMatch();
      else unmount();
    },
    setDark: (dark: boolean) => {
      viewShell?.setDark(dark);
    },
  };
  activeController = ctrl;
  (window as unknown as { __daSetNativeUi?: (on: boolean) => void }).__daSetNativeUi = ctrl.setEnabled;
  (window as unknown as { __daSetNativeDark?: (d: boolean) => void }).__daSetNativeDark = ctrl.setDark;

  return ctrl;
}
