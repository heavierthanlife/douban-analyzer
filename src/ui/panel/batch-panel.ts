import type { BatchItem, BatchSnapshot, BatchThread } from '../../background/batch.js';
import { escapeHtml } from '../../shared/text.js';
import { sendMsg } from './task-client.js';
import { currentGroupId, currentGroupName, scrapeThreadsFromDom } from './group-scan.js';

/**
 * 批量分析面板（小组主题列表页）。
 *
 * 对着 v2 的功能清单一条条对齐：
 *  - 快捷选择：全选 / 最新 5 / 最新 10 / 热议 5 / 热议 10
 *  - 关键词筛选后「选 5 / 选 10」
 *  - 已分析过的帖子：无新回复自动跳过；有新回复逐条显示差值，可切「重分析/跳过」
 *  - 进度条 + 暂停 / 继续 / 完全停止，切页面回来进度还在
 *  - 完成后摘要 + 去历史 + 失败项一键重试
 */

const SEL_KEY = 'douban_batch_selected';

type View =
  | { kind: 'loading'; message: string }
  | { kind: 'error'; message: string; canRetry: boolean }
  | { kind: 'picker'; items: BatchItem[]; source: 'api' | 'dom'; note?: string }
  | { kind: 'confirm'; items: BatchItem[] }
  | { kind: 'progress'; snap: BatchSnapshot }
  | { kind: 'summary'; snap: BatchSnapshot };

export interface BatchPanelDeps {
  container: HTMLElement;
  toast: (message: string) => void;
  onOpenHistory: () => void;
}

export interface BatchPanelHandle {
  refresh: () => Promise<void>;
  /** 打开面板时同步状态：进行中/已暂停保留进度页不重刷成选楼页 */
  sync: () => Promise<void>;
  /** mount 的 watcher 收到批量广播时转进来 */
  apply: (snap: BatchSnapshot) => void;
  destroy: () => void;
}

const ICON: Record<BatchItem['state'], string> = {
  pending: '⏳',
  running: '🔄',
  done: '✅',
  skipped: '⏭️',
  failed: '❌',
};

function shortTitle(title: string, max = 30): string {
  const t = title.trim();
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

export function createBatchPanel(deps: BatchPanelDeps): BatchPanelHandle {
  const { container } = deps;
  let view: View = { kind: 'loading', message: '正在读取本组帖子…' };
  let selected = new Set<string>();
  let keyword = '';
  let destroyed = false;

  function loadSelection(): Set<string> {
    try {
      const raw = sessionStorage.getItem(SEL_KEY);
      const arr = raw ? (JSON.parse(raw) as unknown) : [];
      return new Set(Array.isArray(arr) ? arr.map(String) : []);
    } catch {
      return new Set();
    }
  }

  function saveSelection(): void {
    try {
      sessionStorage.setItem(SEL_KEY, JSON.stringify([...selected]));
    } catch {
      /* 隐私模式下 sessionStorage 可能不可用 */
    }
  }

  selected = loadSelection();

  // ───────────────────────── 渲染 ─────────────────────────

  let ticker: number | null = null;

  function syncTicker(): void {
    const running = view.kind === 'progress' && view.snap.phase === 'running';
    if (running && ticker === null) {
      ticker = window.setInterval(() => {
        if (!destroyed && view.kind === 'progress' && view.snap.phase === 'running') {
          renderProgress(view.snap);
        }
      }, 1000);
    } else if (!running && ticker !== null) {
      window.clearInterval(ticker);
      ticker = null;
    }
  }

  function render(): void {
    if (destroyed) return;
    syncTicker();
    switch (view.kind) {
      case 'loading':
        container.innerHTML = `<div class="da-batch-loading"><div class="da-spinner"></div>${escapeHtml(view.message)}</div>`;
        return;
      case 'error':
        container.innerHTML = `
          <div class="da-error">${escapeHtml(view.message)}</div>
          <div class="da-actions">
            ${view.canRetry ? '<button class="da-action" data-batch-action="refresh">重新读取</button>' : ''}
            <button class="da-action ghost" data-batch-action="open-history">看历史</button>
          </div>`;
        return;
      case 'picker':
        renderPicker(view);
        return;
      case 'confirm':
        renderConfirm(view);
        return;
      case 'progress':
        renderProgress(view.snap);
        return;
      case 'summary':
        renderSummary(view.snap);
        return;
    }
    syncTicker();
  }

  function itemRow(item: BatchItem, checked: boolean): string {
    const analyzed =
      item.prevTotal === null
        ? '<i class="da-badge ai">未分析</i>'
        : `<i class="da-badge">已分析 ${item.prevTotal}层</i>`;
    const diff =
      item.prevTotal !== null && item.diff > 0
        ? `<i class="da-badge manual">+${item.diff}</i>`
        : item.prevTotal !== null
          ? '<i class="da-badge">无新回复</i>'
          : '';
    // 去掉年份前缀如 "2026-"，让时间在手机上紧凑不占地方
    const compactTime = item.lastReply ? item.lastReply.replace(/^\d{4}-/, '') : '';
    return `<label class="da-batch-row">
      <input type="checkbox" class="da-batch-check" data-id="${escapeHtml(item.topicId)}" ${checked ? 'checked' : ''} />
      <span class="da-batch-main">
        <span class="da-batch-title" title="${escapeHtml(item.title)}">${escapeHtml(shortTitle(item.title, 54))}</span>
        <span class="da-batch-sub">
          <span class="da-batch-meta">${item.replies ? `${item.replies}回复` : ''}${
            compactTime ? `${item.replies ? ' · ' : ''}${escapeHtml(compactTime)}` : ''
          }</span>
          ${analyzed}${diff}
        </span>
      </span>
    </label>`;
  }

  function renderPicker(v: Extract<View, { kind: 'picker' }>): void {
    const items = v.items;
    const selCount = items.filter((i) => selected.has(i.topicId)).length;
    const unchanged = items.filter((i) => i.prevTotal !== null && i.diff <= 0).length;
    const changed = items.filter((i) => i.prevTotal !== null && i.diff > 0).length;
    const analyzedCount = items.filter((i) => i.prevTotal !== null).length;

    container.innerHTML = `
      <div class="da-batch-head">
        <strong>🎵 非常好音综组，使我摸鱼之魂旋转</strong>
        <span class="da-muted">${items.length} 条 · 来源：${v.source === 'api' ? '豆瓣接口' : '页面抓取'}</span>
      </div>
      <div class="da-batch-quick">
        <button class="da-mini" data-batch-action="all">全选</button>
        <button class="da-mini" data-batch-action="recent5">最新 5</button>
        <button class="da-mini" data-batch-action="recent10">最新 10</button>
        <button class="da-mini" data-batch-action="hot5">热议 5</button>
        <button class="da-mini" data-batch-action="hot10">热议 10</button>
        <!-- 只把「已分析过、又有新回复」的楼勾上：跑的时候只把新楼层送进模型 -->
        <button class="da-mini" data-batch-action="incremental" ${changed ? '' : 'disabled'}>🔁 只增量${changed ? ` ${changed}` : ''}</button>
        <!-- 清空跟快捷选择放一起：以前压在长列表底下，要滚到底才够得着 -->
        <button class="da-mini soft-warn" data-batch-action="clear">清空</button>
      </div>
      <div class="da-batch-kw">
        <input class="da-input" data-role="kw" placeholder="关键词，如 闲聊楼 / 直播楼" value="${escapeHtml(keyword)}" />
        <button class="da-mini" data-batch-action="kw5">选 5</button>
        <button class="da-mini" data-batch-action="kw10">选 10</button>
      </div>
      ${v.note ? `<div class="da-caveat">${escapeHtml(v.note)}</div>` : ''}
      <div class="da-batch-summary da-muted">
        已选 <strong data-role="sel-count">${selCount}</strong> / ${items.length}
        ${analyzedCount ? ` · ${analyzedCount} 条已分析过` : ''}
        ${changed ? ` · <span class="da-batch-new">${changed} 条有新回复（只增量跑新楼层）</span>` : ''}
        ${unchanged ? ` · ${unchanged} 条无新回复（自动跳过）` : ''}
      </div>
      <div class="da-batch-list">${items.map((i) => itemRow(i, selected.has(i.topicId))).join('')}</div>
      <div class="da-batch-actions da-batch-sticky">
        <span class="da-batch-summary da-muted" style="margin:0">已选 <strong data-role="sel-count">${selCount}</strong> / ${items.length}</span>
        <span style="flex:1"></span>
        <button class="da-action" data-batch-action="start">🚀 开始分析</button>
      </div>`;
  }

  function renderConfirm(v: Extract<View, { kind: 'confirm' }>): void {
    const list = v.items;
    const fresh = list.filter((i) => i.prevTotal === null);
    const changed = list.filter((i) => i.prevTotal !== null && i.diff > 0);
    const toRun = fresh.length + changed.filter((i) => selected.has(i.topicId)).length;

    container.innerHTML = `
      <div class="da-batch-head">
        <strong>📊 确认分析范围</strong>
        <span class="da-muted">点一行可切「重分析 / 跳过」</span>
      </div>
      ${
        fresh.length
          ? `<div class="da-batch-fresh">🆕 ${fresh.length} 条从没分析过，直接分析</div>`
          : ''
      }
      <div class="da-batch-confirm">
        ${changed
          .map(
            (i) => `<button class="da-batch-confirm-row ${selected.has(i.topicId) ? 'on' : 'off'}" data-batch-action="toggle" data-id="${escapeHtml(i.topicId)}">
              <span class="da-batch-title">${escapeHtml(shortTitle(i.title, 26))}</span>
              <span class="da-batch-new">+${i.diff} 新回复</span>
              <span class="da-batch-toggle">${selected.has(i.topicId) ? `🔁 增量 +${i.diff}` : '⏭️ 跳过'}</span>
            </button>`,
          )
          .join('')}
      </div>
      <div class="da-caveat">
        有新回复的楼走<b>增量</b>：只把上次分析之后的新楼层送进模型，不是从头重跑。
      </div>
      <div class="da-batch-actions">
        <button class="da-mini" data-batch-action="back">← 返回</button>
        <span style="flex:1"></span>
        <button class="da-action" data-batch-action="confirm-start" ${toRun ? '' : 'disabled'}>🚀 分析 ${toRun} 条</button>
      </div>`;
  }

  function renderProgress(snap: BatchSnapshot): void {
    const elapsed =
      snap.currentSince && snap.phase === 'running'
        ? Math.max(0, Math.round((Date.now() - snap.currentSince) / 1000))
        : 0;
    const total = snap.items.length;
    const finished = snap.doneCount + snap.failedCount + snap.skippedCount;
    const pct = total ? Math.round((finished / total) * 100) : 0;
    const running = snap.items.find((i) => i.state === 'running');
    const rows = snap.items
      .filter((i) => i.state !== 'pending' || i === running)
      .slice(-14)
      .map(
        (i) => `<div class="da-batch-prog-row ${i.state}">
          <span>${ICON[i.state]} ${escapeHtml(shortTitle(i.title, 24))}</span>
          <span class="da-muted">${i.state === 'done' ? `${i.total ?? ''} 层` : i.state === 'failed' ? escapeHtml(i.error ?? '') : ''}</span>
        </div>`,
      )
      .join('');

    container.innerHTML = `
      <div class="da-batch-head">
        <strong>🎵 非常好音综组，使我摸鱼之魂旋转</strong>
        <span class="da-muted">${snap.phase === 'paused' ? '已暂停' : snap.phase === 'running' ? '进行中' : snap.phase}</span>
      </div>
      <div class="da-bar"><i style="width:${pct}%"></i></div>
      <div class="da-batch-summary">
        <strong>${finished}</strong> / ${total} · 成功 ${snap.doneCount} · 失败 ${snap.failedCount} · 跳过 ${snap.skippedCount}
      </div>
      <div class="da-batch-status">${escapeHtml(snap.message)}${
        elapsed > 0 ? ` <span class="da-muted">· 这一帖已用 ${elapsed}s</span>` : ''
      }</div>
      <div class="da-batch-prog">${rows}</div>
      <div class="da-batch-actions">
        ${
          snap.phase === 'paused'
            ? '<button class="da-mini" data-batch-action="resume">▶️ 继续</button>'
            : '<button class="da-mini" data-batch-action="pause">⏸️ 暂停</button>'
        }
        <button class="da-mini" data-batch-action="stop">⏹️ 完全停止</button>
        <span style="flex:1"></span>
        <button class="da-mini" data-batch-action="open-history">📜 历史</button>
      </div>
      <div class="da-caveat">关掉这个小窗也没关系：任务在后台跑，再点开还在（只有「⏹️ 完全停止」会真的停）。</div>`;
  }

  function renderSummary(snap: BatchSnapshot): void {
    const failed = snap.items.filter((i) => i.state === 'failed');
    container.innerHTML = `
      <div class="da-batch-head">
        <strong>${snap.phase === 'done' ? '🎉 批量完成' : '⏹️ 已停止'}</strong>
        <span class="da-muted">${snap.groupName || ''}</span>
      </div>
      <div class="da-batch-summary">
        成功 <strong>${snap.doneCount}</strong> · 失败 ${snap.failedCount} · 跳过 ${snap.skippedCount} · 共 ${snap.items.length}
      </div>
      ${
        failed.length
          ? `<div class="da-batch-prog">${failed
              .slice(0, 8)
              .map(
                (i) =>
                  `<div class="da-batch-prog-row failed"><span>❌ ${escapeHtml(shortTitle(i.title, 24))}</span><span class="da-muted">${escapeHtml(i.error ?? '')}</span></div>`,
              )
              .join('')}</div>`
          : ''
      }
      <div class="da-batch-actions">
        <button class="da-action" data-batch-action="open-history">📜 查看历史</button>
        ${failed.length ? '<button class="da-mini" data-batch-action="retry">🔄 重试失败项</button>' : ''}
        <button class="da-mini" data-batch-action="refresh">🔄 返回选择</button>
      </div>`;
  }

  // ───────────────────────── 数据 ─────────────────────────

  async function refresh(): Promise<void> {
    view = { kind: 'loading', message: '正在读取本组帖子…' };
    render();
    const groupId = currentGroupId();
    let threads: BatchThread[] = [];
    let source: 'api' | 'dom' = 'dom';
    let note = '';
    if (groupId) {
      try {
        const res = await sendMsg<{ threads: BatchThread[]; error?: string }>({
          type: 'batch:threads',
          groupId,
          limit: 100,
        });
        if (res.threads?.length) {
          threads = res.threads.map((t) => ({
            ...t,
            url: t.url || `https://www.douban.com/group/topic/${t.topicId}/`,
          }));
          source = 'api';
        } else if (res.error) {
          note = `接口读取失败（${res.error}），已改用页面抓取`;
        }
      } catch (err) {
        note = `接口读取失败（${err instanceof Error ? err.message : String(err)}），已改用页面抓取`;
      }
    }
    if (threads.length < 3) {
      const dom = scrapeThreadsFromDom(60);
      if (dom.length > threads.length) {
        threads = dom;
        source = 'dom';
      }
    }

    if (threads.length === 0) {
      view = {
        kind: 'error',
        message: '没有在这个页面上找到帖子链接。请确认你在小组的主题列表页（不是帖子详情页），必要时刷新一下。',
        canRetry: true,
      };
      render();
      return;
    }

    try {
      const plan = await sendMsg<{ items: BatchItem[] }>({
        type: 'batch:plan',
        groupId: groupId || 'unknown',
        threads,
      });
      const items = plan.items ?? [];
      // 默认勾选：没分析过的 + 有新回复的
      for (const item of items) {
        if (item.prevTotal === null || item.diff > 0) selected.add(item.topicId);
      }
      selected = new Set([...selected].filter((id) => items.some((i) => i.topicId === id)));
      saveSelection();
      view = { kind: 'picker', items, source, note: note || undefined };
      render();
    } catch (err) {
      view = {
        kind: 'error',
        message: `读取历史对照失败：${err instanceof Error ? err.message : String(err)}`,
        canRetry: true,
      };
      render();
    }
  }

  async function restore(): Promise<void> {
    try {
      const res = await sendMsg<{ batch: BatchSnapshot | null }>({ type: 'batch:state' });
      const snap = res.batch;
      if (!snap) return;
      if (snap.phase === 'running' || snap.phase === 'paused') {
        view = { kind: 'progress', snap };
        render();
      } else if (snap.phase === 'done' || snap.phase === 'stopped') {
        view = { kind: 'summary', snap };
        render();
      }
    } catch {
      /* 没有批量记录就用 picker */
    }
  }

  async function startSelected(): Promise<void> {
    const items = view.kind === 'picker' || view.kind === 'confirm' ? view.items : [];
    const chosen = items.filter((i) => selected.has(i.topicId));
    if (chosen.length === 0) {
      deps.toast('先勾选要分析的帖子');
      return;
    }
    try {
      const res = await sendMsg<{ batch: BatchSnapshot }>({
        type: 'batch:start',
        groupId: currentGroupId() || 'unknown',
        groupName: currentGroupName(),
        threads: chosen.map(({ topicId, url, title, replies, lastReply }) => ({
          topicId,
          url,
          title,
          replies,
          lastReply,
        })),
      });
      view = { kind: 'progress', snap: res.batch };
      render();
    } catch (err) {
      deps.toast(err instanceof Error ? err.message : String(err));
    }
  }

  // ───────────────────────── 交互 ─────────────────────────

  const onClick = (ev: Event): void => {
    const target = (ev.target as HTMLElement | null)?.closest<HTMLElement>('[data-batch-action]');
    if (!target) return;
    const action = target.dataset['batchAction'];
    const id = target.dataset['id'] ?? '';
    if (action) ev.stopPropagation();
    switch (action) {
      case 'refresh':
        void refresh();
        break;
      case 'open-history':
        deps.onOpenHistory();
        break;
      case 'all': {
        const items = view.kind === 'picker' ? view.items : [];
        selected = new Set(items.map((i) => i.topicId));
        saveSelection();
        render();
        break;
      }
      case 'recent5':
      case 'recent10': {
        const items = view.kind === 'picker' ? view.items : [];
        const n = action === 'recent5' ? 5 : 10;
        const sorted = [...items].sort((a, b) => (b.lastReply ?? '').localeCompare(a.lastReply ?? ''));
        selected = new Set(sorted.slice(0, n).map((i) => i.topicId));
        saveSelection();
        render();
        break;
      }
      case 'hot5':
      case 'hot10': {
        const items = view.kind === 'picker' ? view.items : [];
        const n = action === 'hot5' ? 5 : 10;
        const sorted = [...items].sort((a, b) => b.replies - a.replies);
        selected = new Set(sorted.slice(0, n).map((i) => i.topicId));
        saveSelection();
        render();
        break;
      }
      case 'kw5':
      case 'kw10': {
        const items = view.kind === 'picker' ? view.items : [];
        const n = action === 'kw5' ? 5 : 10;
        const kw = keyword.trim();
        if (!kw) {
          deps.toast('先输入关键词');
          break;
        }
        const hits = items.filter((i) => i.title.includes(kw));
        if (hits.length === 0) {
          deps.toast(`没有标题含「${kw}」的帖子`);
          break;
        }
        selected = new Set(hits.slice(0, n).map((i) => i.topicId));
        saveSelection();
        render();
        break;
      }
      case 'incremental': {
        // 只勾「已分析过、又有新回复」的楼：跑的时候走增量，只把新楼层送进模型
        const items = view.kind === 'picker' ? view.items : [];
        const picked = items.filter((i) => i.prevTotal !== null && i.diff > 0);
        if (picked.length === 0) {
          deps.toast('没有「已分析 + 有新回复」的楼；没分析过的请用「最新 5 / 全选」');
          break;
        }
        selected = new Set(picked.map((i) => i.topicId));
        saveSelection();
        render();
        break;
      }
      case 'clear':
        selected = new Set();
        saveSelection();
        render();
        break;
      case 'start': {
        const items = view.kind === 'picker' ? view.items : [];
        const chosen = items.filter((i) => selected.has(i.topicId));
        if (chosen.length === 0) {
          deps.toast('先勾选要分析的帖子');
          return;
        }
        const changed = chosen.filter((i) => i.prevTotal !== null && i.diff > 0);
        if (changed.length > 0) {
          view = { kind: 'confirm', items };
          render();
          return;
        }
        void startSelected();
        break;
      }
      case 'toggle': {
        if (selected.has(id)) selected.delete(id);
        else selected.add(id);
        saveSelection();
        render();
        break;
      }
      case 'confirm-start':
        void startSelected();
        break;
      case 'back': {
        const items = view.kind === 'confirm' ? view.items : [];
        view = { kind: 'picker', items, source: 'api' };
        render();
        break;
      }
      case 'pause':
        void sendMsg({ type: 'batch:pause' }).then(() => undefined, () => undefined);
        break;
      case 'resume':
        void sendMsg({ type: 'batch:resume' }).then(() => undefined, () => undefined);
        break;
      case 'stop':
        void sendMsg({ type: 'batch:stop' }).then(() => undefined, () => undefined);
        break;
      case 'retry':
        void sendMsg<{ batch: BatchSnapshot }>({ type: 'batch:retryFailed' }).then(
          (res) => {
            if (res.batch) {
              view = { kind: 'progress', snap: res.batch };
              render();
            }
          },
          (err) => deps.toast(err instanceof Error ? err.message : String(err)),
        );
        break;
    }
  };

  const onInput = (ev: Event): void => {
    const el = ev.target as HTMLElement | null;
    if (el?.getAttribute('data-role') === 'kw') {
      keyword = (el as HTMLInputElement).value;
    }
  };

  const onChange = (ev: Event): void => {
    const el = ev.target as HTMLInputElement | null;
    if (!el?.classList.contains('da-batch-check')) return;
    const id = el.dataset['id'] ?? '';
    if (!id) return;
    if (el.checked) selected.add(id);
    else selected.delete(id);
    saveSelection();
    container.querySelectorAll('[data-role="sel-count"]').forEach((el) => {
      el.textContent = String(selected.size);
    });
  };

  container.addEventListener('click', onClick);
  container.addEventListener('input', onInput);
  container.addEventListener('change', onChange);

  void restore().then(() => {
    if (view.kind === 'loading') return refresh();
    return undefined;
  });

  return {
    refresh,
    sync: async () => {
      try {
        const res = await sendMsg<{ batch: BatchSnapshot | null }>({ type: 'batch:state' });
        const snap = res.batch;
        if (snap && (snap.phase === 'running' || snap.phase === 'paused')) {
          view = { kind: 'progress', snap };
          render();
          return;
        }
        if (snap && (snap.phase === 'done' || snap.phase === 'stopped') && (view.kind === 'progress' || view.kind === 'loading')) {
          view = { kind: 'summary', snap };
          render();
          return;
        }
      } catch {
        /* 读不到状态则按当前 view 兜底 */
      }
      if (view.kind === 'loading' || view.kind === 'error') {
        await refresh();
      }
    },
    apply: (snap) => {
      if (snap.phase === 'running' || snap.phase === 'paused') {
        view = { kind: 'progress', snap };
      } else if (snap.phase === 'done' || snap.phase === 'stopped') {
        view = { kind: 'summary', snap };
      }
      render();
    },
    destroy: () => {
      destroyed = true;
      if (ticker !== null) window.clearInterval(ticker);
      container.removeEventListener('click', onClick);
      container.removeEventListener('input', onInput);
      container.removeEventListener('change', onChange);
    },
  };
}
