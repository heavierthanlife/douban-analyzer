import { mountPanel, type PanelHandle } from './ui/panel/mount.js';
import { installBackHandler } from './app/overlay-lock.js';
import { installThirdPartyLinkInterceptor, installThirdPartyLinkPrompt } from './app/native-ui/third-party-links.js';
import { currentGroupId, currentGroupName, extractTopicPostDate, matchGroupSlug } from './ui/panel/group-scan.js';
import { sendMsg } from './ui/panel/task-client.js';

/**
 * content script：只做三件事
 *  1. 判断当前页面类型（帖子详情 / 小组主题列表）
 *  2. 挂面板（Shadow DOM）
 *  3. 代后台发豆瓣请求（带登录态）、转发快捷键
 *
 * 抓取、分析、存储、任务调度全部在 background —— 这样关掉面板、
 * 切到别的页面都不会打断分析。
 */

const TOPIC_RE = /douban\.com\/group\/topic\/(\d+)/;

type PageKind = { mode: 'topic'; topicId: string; url: string } | { mode: 'group'; url: string } | null;

function currentPage(): PageKind {
  const href = window.location.href;
  const topic = href.match(TOPIC_RE);
  if (topic?.[1]) {
    return { mode: 'topic', topicId: topic[1], url: `https://www.douban.com/group/topic/${topic[1]}/` };
  }
  if (/douban\.com\/group\//i.test(href) && matchGroupSlug(href)) {
    return { mode: 'group', url: href };
  }
  return null;
}

function pageTitle(): string {
  const raw = document.title.replace(/\s*\(豆瓣\)\s*$/, '').trim();
  return raw || '豆瓣话题';
}

let handle: PanelHandle | null = null;
let mountedFor = '';

function ensureMounted(): void {
  const page = currentPage();
  if (!page) {
    handle?.destroy();
    handle = null;
    mountedFor = '';
    return;
  }
  const key = page.mode === 'topic' ? `topic:${page.topicId}` : `group:${window.location.pathname}`;
  if (handle && mountedFor === key) return;
  handle?.destroy();
  handle = mountPanel({
    mode: page.mode,
    topicId: page.mode === 'topic' ? page.topicId : undefined,
    url: page.url,
    title: pageTitle(),
    postDate: page.mode === 'topic' ? extractTopicPostDate() : '',
  });
  mountedFor = key;
}

ensureMounted();

// 原生返回键的第一站：先关掉顶层浮层（回复抽屉 / 灯箱 / 抽屉 / 引用卡片），没有可关的才让网页回退
installBackHandler();

// 桌面扩展：点站外链接先确认，再交给浏览器新标签打开（App 内由原生层接管，避免双弹框）
if (typeof (window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ === 'undefined') {
  installThirdPartyLinkPrompt();
  installThirdPartyLinkInterceptor();
}

// 供 App 准原生界面上的「🤖 AI 总结 / 批量分析」按钮直接拉起面板
(window as unknown as { __daOpenPanel?: (tab?: 'panel' | 'history' | 'batch' | 'lexicon') => void }).__daOpenPanel = (
  tab = 'panel',
) => {
  ensureMounted();
  handle?.open(tab);
};
(window as unknown as { __daTriggerAnalysis?: () => void }).__daTriggerAnalysis = () => {
  ensureMounted();
  handle?.trigger();
};
(window as unknown as { __DA_PANEL_READY__?: boolean }).__DA_PANEL_READY__ = true;
{
  const Ctor =
    (window as unknown as { CustomEvent?: typeof CustomEvent }).CustomEvent ??
    (globalThis as unknown as { CustomEvent?: typeof CustomEvent }).CustomEvent;
  if (Ctor) window.dispatchEvent(new Ctor('da:panel-ready'));
}

// 移动端 / SPA 场景下页面可能替换 body 或移除宿主：只观察顶层子节点（不加 subtree:true，避免整页任何小改动都触发）
let observedBody: HTMLElement | null = null;
const observer = new MutationObserver(() => {
  if (document.body && document.body !== observedBody) {
    observedBody = document.body;
    observer.observe(observedBody, { childList: true });
  }
  if (!document.getElementById('douban-ai-analyzer-host')) ensureMounted();
});
observer.observe(document.documentElement, { childList: true });
if (document.body) {
  observedBody = document.body;
  observer.observe(observedBody, { childList: true });
}

// 豆瓣小组列表页 URL 变更检测：Android WebView 走整页导航与 history 事件，无需 1.5s 定时轮询
let lastHref = window.location.href;
const checkHrefChange = (): void => {
  if (window.location.href === lastHref) return;
  lastHref = window.location.href;
  ensureMounted();
};
window.addEventListener('popstate', checkHrefChange);
window.addEventListener('hashchange', checkHrefChange);
if (typeof (window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ === 'undefined') {
  window.setInterval(checkHrefChange, 1500);
}

/** 右键「加入本组代号词典」用：话题页要问后台这个帖属于哪个组 */
async function resolveSelectionGroup(): Promise<{ groupId: string; groupName: string } | null> {
  const page = currentPage();
  if (!page) return null;
  if (page.mode === 'group') {
    const groupId = currentGroupId();
    return groupId ? { groupId, groupName: currentGroupName() } : null;
  }
  try {
    const res = await sendMsg<{ groupId?: string; groupName?: string }>({
      type: 'topic:group',
      topicId: page.topicId,
    });
    const groupId = res?.groupId ?? '';
    return groupId ? { groupId, groupName: res?.groupName ?? '' } : null;
  } catch {
    return null;
  }
}

chrome.runtime.onMessage.addListener((msg: { type?: string; url?: string; target?: string; text?: string }, _sender, sendResponse) => {
  if (msg?.type === 'trigger-analysis') {
    ensureMounted();
    handle?.trigger();
    sendResponse({ ok: true });
    return;
  }

  // 右键菜单选了文字 → 直接收进本组词典（confirmed）
  if (msg?.type === 'da:selection-add') {
    const text = String(msg.text ?? '').trim().slice(0, 20);
    if (!text) {
      sendResponse({ ok: false, error: '没有选中文字' });
      return;
    }
    void (async () => {
      ensureMounted();
      const group = await resolveSelectionGroup();
      if (!group) {
        handle?.toast('加入词典失败：只在小组页或话题页可用');
        sendResponse({ ok: false, error: 'not a group page' });
        return;
      }
      try {
        await sendMsg({
          type: 'lexicon:add',
          groupId: group.groupId,
          groupName: group.groupName,
          canonical: text,
          aliases: [],
        });
        handle?.toast(`已加入本组词典：${text}`);
        sendResponse({ ok: true });
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        handle?.toast(`加入词典失败：${reason}`);
        sendResponse({ ok: false, error: reason });
      }
    })();
    return true; // 异步响应
  }

  const openTarget = (msg as { type?: string; target?: string })?.type === 'panel:open'
    ? ((msg as { target?: 'panel' | 'history' | 'batch' | 'lexicon' }).target ?? 'panel')
    : null;
  if (openTarget) {
    ensureMounted();
    handle?.open(openTarget);
    sendResponse({ ok: true });
    return;
  }

  // 豆瓣接口要求登录态。让请求从页面上下文发出：
  // 同源/同站，浏览器会自动带上 SameSite=Lax 的登录 cookie，
  // 而 service worker 跨站发起时很可能带不上，于是 403 need_permission。
  if (msg?.type === 'douban:fetch' && msg.url) {
    void (async () => {
      try {
        const resp = await fetch(msg.url as string, {
          credentials: 'include',
          signal: AbortSignal.timeout(30_000),
        });
        sendResponse({ ok: true, status: resp.status, body: await resp.text() });
      } catch (err) {
        sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) });
      }
    })();
    return true; // 异步响应
  }
});
