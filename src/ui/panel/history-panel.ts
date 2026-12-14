import type { AnalysisResult, AliasTable, Stats } from '../../shared/types.js';
import { escapeHtml } from '../../shared/text.js';
import { matchesSearch, initialsOf, type AbbrMap } from '../../shared/pinyin.js';
import type { AnalyzePayload } from './render.js';
import { sendMsg } from './task-client.js';
import { setNativeOverlayLock } from '../../app/overlay-lock.js';

/**
 * 历史记录 + 分析日志（v2 的两块都补回来，并且补上 v2 没有的拼音搜索）。
 *
 * v2 的搜索是「30 个手写缩写 + nbnhhsh 在线 API」，不联网就只剩 30 个词。
 * 这里直接用内置拼音首字母表：任意中文都能用 zj / zs / wyb 这类缩写搜到，
 * 离线可用、不依赖第三方接口。
 */

interface HistoryRow {
  topicId: string;
  title: string;
  url: string;
  groupId: string;
  groupName: string;
  analyzedAt: number;
  total: number;
  headline: string;
  mode: 'chat' | 'event' | 'mixed';
  topicCount: number;
  topEntities: string[];
  hotComments: string[];
  highlights: string[];
  postDate?: string;
}

interface HistoryEntryLite {
  topicId: string;
  url: string;
  title: string;
  analyzedAt: number;
  total: number;
  stats: Stats;
  result: AnalysisResult;
  aliases: AliasTable;
  postDate?: string;
  topLiked?: { floor: number; authorName: string; text: string; likes: number }[];
  calls?: number;
  tokens?: { prompt: number; completion: number };
  costCny?: number;
  warnings?: string[];
  citations?: { id: string; floor: number; authorName: string; text: string }[];
  provider?: { id: string; model: string; label?: string };
}

interface LogRow {
  id: string;
  time: number;
  level: 'info' | 'warn' | 'error';
  step: string;
  topicId?: string;
  title?: string;
  detail?: string;
}

export interface HistoryPanelDeps {
  shadow: ShadowRoot;
  /** 抽屉挂载点（必须是 .da-root，否则 .dark 变量覆盖不到抽屉） */
  container?: HTMLElement;
  onOpen: (payload: AnalyzePayload) => void;
  currentTopicId: string;
  toast: (message: string) => void;
  /** 删除/导入后通知外面刷新历史按钮角标 */
  onDataChanged?: () => void;
  /** 删掉的正好是当前面板正在展示的那条：让外面回到该页的初始状态 */
  onEntryDeleted?: (topicId: string) => void;
}

const MODE_LABEL: Record<HistoryRow['mode'], string> = {
  chat: '闲聊',
  event: '事件',
  mixed: '混合',
};

const ABBR: AbbrMap = {
  zj: '张杰',
  zs: '周深',
  ych: '演唱会',
  yz: '音综',
  lj: '浪姐',
  pg: '披哥',
  gs: '歌手',
};

function fmt(ts: number): string {
  if (!ts) return '';
  const d = new Date(ts);
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function fmtShort(ts: number): string {
  if (!ts) return '';
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** 关键词去冒号后缀：「周深: 新歌」→「周深」 */
function cleanKeyword(raw: string): string {
  return raw.split(/[：:]/)[0]?.trim() ?? '';
}

function triggerDownload(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const ZERO_STATS: Stats = {
  total: 0,
  declaredTotal: 0,
  topicCommentsCount: 0,
  authors: 0,
  topSpeakers: [],
  top5Share: 0,
  startAt: '',
  endAt: '',
  spanHours: 0,
  avgIntervalMinutes: 0,
  charsTotal: 0,
  avgChars: 0,
  medianChars: 0,
  shortCount: 0,
  repeatCount: 0,
  noiseCount: 0,
  questionCount: 0,
  linkCount: 0,
  photoComments: 0,
  foldedCount: 0,
  likesSum: 0,
  withLikes: 0,
  maxLikes: 0,
  p50Likes: 0,
  p90Likes: 0,
  zeroLikeRate: 0,
  ipDistribution: [],
  heat: [],
};

/** 老版本/迁移来的记录可能缺字段：补齐再渲染，避免"点了没反应" */
function safeStats(stats: Partial<Stats> | undefined): Stats {
  return { ...ZERO_STATS, ...(stats ?? {}) };
}

export function openHistoryPanel(deps: HistoryPanelDeps): { close: () => void } {
  const backdrop = document.createElement('div');
  backdrop.className = 'da-drawer-backdrop';
  backdrop.innerHTML = `<section class="da-drawer" role="dialog" aria-label="历史记录">
    <header class="da-drawer-head">
      <div>
        <div class="da-drawer-title" data-role="title">📜 历史记录</div>
        <div class="da-drawer-sub" data-role="sub">读取中…</div>
      </div>
      <button class="da-icon" data-act="close" title="关闭">✕</button>
    </header>
    <div class="da-drawer-toolbar">
      <input class="da-input" data-role="search" placeholder="搜索标题 / 总结 / 关键词，支持拼音缩写（zj）" />
      <button class="da-mini" data-act="mode-history" data-role="tab-history">历史</button>
      <button class="da-mini" data-act="mode-logs" data-role="tab-logs">📊 日志</button>
    </div>
    <div class="da-history-actions" data-role="actions">
      <label class="da-mini" style="display:flex;align-items:center;gap:4px">
        <input type="checkbox" class="da-check" data-act="select-all" /> 全选
      </label>
      <button class="da-mini" data-act="export-selected">📤 导出选中</button>
      <button class="da-mini" data-act="export-all">📤 导出全部</button>
      <button class="da-mini" data-act="import">📥 导入</button>
      <button class="da-mini" data-act="export-json" title="导出原始 JSON">🧾 JSON</button>
      <button class="da-mini" data-act="backup-now" title="立刻备份到下载目录">💾 备份</button>
    </div>
    <div class="da-drawer-body" data-role="body"></div>
  </section>`;
  (deps.container ?? deps.shadow).appendChild(backdrop);
  setNativeOverlayLock('history', true, close);

  const body = backdrop.querySelector<HTMLElement>('[data-role="body"]');
  const sub = backdrop.querySelector<HTMLElement>('[data-role="sub"]');
  const titleEl = backdrop.querySelector<HTMLElement>('[data-role="title"]');
  const searchEl = backdrop.querySelector<HTMLInputElement>('[data-role="search"]');
  const actionsEl = backdrop.querySelector<HTMLElement>('[data-role="actions"]');

  let mode: 'history' | 'logs' = 'history';
  let rows: HistoryRow[] = [];
  let logs: LogRow[] = [];
  let query = '';
  let showLimit = 50;
  const picked = new Set<string>();
  const searchCache = new WeakMap<HistoryRow, string>();
  let pendingDelete = '';
  let pendingTimer: number | null = null;

  function close(): void {
    setNativeOverlayLock('history', false);
    backdrop.remove();
    deps.shadow.removeEventListener('keydown', onKey as EventListener, true);
  }
  function onKey(ev: Event): void {
    if ((ev as KeyboardEvent).key === 'Escape') {
      ev.stopPropagation();
      close();
    }
  }
  deps.shadow.addEventListener('keydown', onKey as EventListener, true);

  // ───────────────────────── 历史 ─────────────────────────

  function searchText(row: HistoryRow): string {
    const cached = searchCache.get(row);
    if (cached !== undefined) return cached;
    const built = [
      row.title,
      row.headline,
      row.groupName,
      ...row.topEntities,
      ...row.hotComments,
      ...row.highlights,
      initialsOf(row.title),
    ].join(' ');
    searchCache.set(row, built);
    return built;
  }

  function rowActionsHtml(id: string): string {
    return `<button class="da-mini primary" data-act="open" data-id="${escapeHtml(id)}">查看</button>
        ${
          pendingDelete === id
            ? `<button class="da-mini soft-warn" data-act="delete-confirm" data-id="${escapeHtml(id)}">确认删除</button>
               <button class="da-mini" data-act="delete-cancel" data-id="${escapeHtml(id)}">取消</button>`
            : `<button class="da-mini" data-act="delete" data-id="${escapeHtml(id)}">删除</button>`
        }`;
  }

  function findRowEl(id: string): HTMLElement | null {
    if (!body || !id) return null;
    for (const el of Array.from(body.querySelectorAll<HTMLElement>('.da-history-row[data-row-id]'))) {
      if (el.dataset['rowId'] === id) return el;
    }
    return null;
  }

  /** 只更新单行的操作按钮，不再为了切换一个「确认删除」而重建 200 行 DOM */
  function syncRowActions(id: string): void {
    const rowEl = findRowEl(id);
    const box = rowEl?.querySelector<HTMLElement>('.da-lex-actions');
    if (box) box.innerHTML = rowActionsHtml(id);
  }

  function syncHistorySubtitle(shownCount: number): void {
    if (!sub) return;
    sub.textContent = query
      ? `匹配 ${shownCount} / ${rows.length} 条 · 支持拼音缩写`
      : `共 ${rows.length} 条 · 勾选后可批量导出`;
  }

  function historyRowHtml(row: HistoryRow): string {
    const entities = row.topEntities
      .map(cleanKeyword)
      .filter(Boolean)
      .slice(0, 5)
      .map((e) => `<i class="da-badge">${escapeHtml(e)}</i>`)
      .join('');
    const here = row.topicId === deps.currentTopicId;
    const isNew = Date.now() - row.analyzedAt < 3_600_000;
    const checked = picked.has(row.topicId) ? 'checked' : '';
    return `<div class="da-history-row" data-row-id="${escapeHtml(row.topicId)}" data-search="${escapeHtml(searchText(row))}">
      <input type="checkbox" class="da-check" data-act="pick" data-id="${escapeHtml(row.topicId)}" ${checked} />
      <div class="da-lex-main">
        <div class="da-lex-name">${escapeHtml(row.title || row.topicId)}
          <i class="da-badge ai">${MODE_LABEL[row.mode] ?? row.mode}</i>
          ${isNew ? '<i class="da-badge manual">新</i>' : ''}
          ${here ? '<i class="da-badge">当前页</i>' : ''}
        </div>
        <div class="da-muted" style="font-size:12px">
          ${row.postDate ? `帖子 ${escapeHtml(row.postDate.slice(0, 10))} · ` : ''}分析于 ${escapeHtml(fmt(row.analyzedAt))} · ${row.total} 层 · ${row.topicCount} 个话题
        </div>
        <div class="da-topic-desc" style="font-size:12px">${escapeHtml(row.headline || '')}</div>
        ${entities ? `<div style="margin-top:4px">${entities}</div>` : ''}
      </div>
      <div class="da-lex-actions">${rowActionsHtml(row.topicId)}</div>
    </div>`;
  }

  function clearPendingDelete(): void {
    const prev = pendingDelete;
    pendingDelete = '';
    if (pendingTimer !== null) {
      window.clearTimeout(pendingTimer);
      pendingTimer = null;
    }
    if (prev) syncRowActions(prev);
  }

  function askDelete(id: string): void {
    clearPendingDelete();
    pendingDelete = id;
    syncRowActions(id);
    // 3 秒不确认就自动收回，避免一直挂着"确认删除"
    pendingTimer = window.setTimeout(() => {
      pendingDelete = '';
      pendingTimer = null;
      syncRowActions(id);
    }, 3000);
  }

  /** 删除后的撤销条：5 秒内点撤销把记录原样写回去 */
  function showUndoToast(message: string, undo: () => void): void {
    const el = document.createElement('div');
    el.className = 'da-undo-toast';
    el.innerHTML = `<span>${escapeHtml(message)}</span><button class="da-mini" data-act="undo">撤销</button>`;
    const timer = window.setTimeout(() => el.remove(), 5000);
    el.querySelector('[data-act="undo"]')?.addEventListener('click', () => {
      window.clearTimeout(timer);
      el.remove();
      undo();
    });
    backdrop.appendChild(el);
  }

  function renderHistory(): void {
    if (!body) return;
    const shown = rows.filter((row) => (query ? matchesSearch(searchText(row), query, ABBR) : true));
    const visible = query ? shown : shown.slice(0, showLimit);
    const hasMore = !query && shown.length > visible.length;
    body.innerHTML = rows.length === 0
      ? '<div class="da-muted">还没有历史记录。分析过的帖子会自动存在这里。</div>'
      : shown.length === 0
        ? `<div class="da-muted">未找到匹配记录${query ? `：「${escapeHtml(query)}」` : ''}</div>`
        : `${visible.map(historyRowHtml).join('')}${
            hasMore
              ? `<div style="text-align:center;padding:8px 0"><button class="da-mini" data-act="show-all">显示全部 ${shown.length} 条（当前 ${visible.length} 条）</button></div>`
              : ''
          }`;
    syncHistorySubtitle(shown.length);
  }

  async function loadHistory(): Promise<void> {
    if (!body) return;
    body.innerHTML = '<div class="da-muted">读取中…</div>';
    try {
      const res = await sendMsg<{ entries: HistoryRow[] }>({ type: 'history:list' });
      rows = res.entries ?? [];
      showLimit = 50;
      picked.clear();
      renderHistory();
    } catch (err) {
      body.innerHTML = `<div class="da-error">${escapeHtml(
        err instanceof Error ? err.message : String(err),
      )}</div>`;
    }
  }

  async function openEntry(topicId: string, btn?: HTMLElement | null): Promise<void> {
    const origText = btn?.textContent ?? '';
    if (btn) {
      btn.textContent = '载入中…';
      (btn as HTMLButtonElement).disabled = true;
    }
    try {
      const res = await sendMsg<{ entry: HistoryEntryLite | null }>({
        type: 'history:get',
        topicId,
      });
      const entry = res.entry;
      if (!entry) {
        deps.toast('这条记录读不出来');
        return;
      }
      deps.onOpen({
        result: { ...entry.result, topics: entry.result?.topics ?? [], hotComments: entry.result?.hotComments ?? [], highlights: entry.result?.highlights ?? [], caveats: entry.result?.caveats ?? [] },
        stats: safeStats(entry.stats),
        citations: entry.citations ?? [],
        aliases: entry.aliases ?? { groups: [] },
        topLiked: entry.topLiked ?? [],
        title: entry.title,
        url: entry.url,
        total: entry.total,
        lastCommentId: '',
        incremental: { isIncremental: false, added: 0, note: '历史记录' },
        mode: { mode: entry.result.mode, reason: '历史记录' },
        warnings: entry.warnings ?? [],
        calls: entry.calls ?? 0,
        tokens: entry.tokens ?? { prompt: 0, completion: 0 },
        ...(entry.costCny !== undefined ? { costCny: entry.costCny } : {}),
        analyzedAt: entry.analyzedAt,
        postDate: entry.postDate,
        provider: entry.provider,
      });
      close();
    } catch (err) {
      deps.toast(`载入失败：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      if (btn && btn.isConnected) {
        btn.textContent = origText || '查看';
        (btn as HTMLButtonElement).disabled = false;
      }
    }
  }

  async function exportHistory(ids: string[]): Promise<void> {
    try {
      const res = await sendMsg<{ html: string; count: number }>({
        type: 'history:exportHtml',
        topicIds: ids.length ? ids : undefined,
      });
      if (!res.count) {
        deps.toast('没有可导出的记录');
        return;
      }
      const name = `douban-history-${new Date().toISOString().slice(0, 10)}.html`;
      triggerDownload(name, res.html, 'text/html;charset=utf-8');
      deps.toast(`已导出 ${res.count} 条`);
    } catch (err) {
      deps.toast(`导出失败：${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async function exportJson(ids: string[]): Promise<void> {
    try {
      const res = await sendMsg<{ entries: unknown[] }>({
        type: 'history:export',
        topicIds: ids.length ? ids : undefined,
      });
      if (!res.entries?.length) {
        deps.toast('没有可导出的记录');
        return;
      }
      triggerDownload(
        `douban-history-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(res.entries, null, 2),
        'application/json',
      );
      deps.toast(`已导出 ${res.entries.length} 条 JSON`);
    } catch (err) {
      deps.toast(`导出失败：${err instanceof Error ? err.message : String(err)}`);
    }
  }

  function importHistory(): void {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.html,.htm,.json';
    input.onchange = () => {
      void (async () => {
        const file = input.files?.[0];
        if (!file) return;
        try {
          const text = await file.text();
          let entries: unknown[] = [];
          if (file.name.endsWith('.json')) {
            const parsed = JSON.parse(text);
            entries = Array.isArray(parsed) ? parsed : [];
          } else {
            const parsed = await sendMsg<{ entries: unknown[] }>({
              type: 'history:parseHtml',
              text,
            });
            entries = parsed.entries ?? [];
          }
          if (entries.length === 0) {
            deps.toast('文件里没有有效的历史记录');
            return;
          }
          const res = await sendMsg<{ imported: number }>({
            type: 'history:import',
            entries: entries as never,
          });
          deps.toast(`已导入 ${res.imported} 条（已存在的不覆盖）`);
          await loadHistory();
          deps.onDataChanged?.();
        } catch (err) {
          deps.toast(`导入失败：${err instanceof Error ? err.message : String(err)}`);
        }
      })();
    };
    input.click();
  }

  // ───────────────────────── 日志 ─────────────────────────

  function renderLogs(): void {
    if (!body) return;
    const shown = logs.filter((log) => {
      if (!query) return true;
      const hay = [log.step, log.title ?? '', log.topicId ?? '', log.detail ?? '', log.level].join(' ');
      return matchesSearch(hay, query, ABBR);
    });
    body.innerHTML = logs.length === 0
      ? '<div class="da-muted">还没有分析日志。跑一次分析就会记录抓取、模型调用和错误。</div>'
      : shown.length === 0
        ? `<div class="da-muted">未找到匹配日志${query ? `：「${escapeHtml(query)}」` : ''}</div>`
        : shown
            .map(
              (log) => `<div class="da-log-row ${log.level}">
                <span class="da-log-time">${escapeHtml(fmtShort(log.time))}</span>
                <span class="da-log-step">${escapeHtml(log.step)}</span>
                <span class="da-log-title">${escapeHtml(log.title ?? '')}</span>
                <span class="da-log-detail">${escapeHtml(log.detail ?? '')}</span>
              </div>`,
            )
            .join('');
    if (sub) sub.textContent = query ? `匹配 ${shown.length} / ${logs.length} 条日志` : `共 ${logs.length} 条日志（按月存储，自动清理旧月份）`;
  }

  async function loadLogs(): Promise<void> {
    if (!body) return;
    body.innerHTML = '<div class="da-muted">读取日志…</div>';
    try {
      const res = await sendMsg<{ logs: LogRow[] }>({ type: 'logs:list', limit: 300 });
      logs = res.logs ?? [];
      renderLogs();
    } catch (err) {
      body.innerHTML = `<div class="da-error">${escapeHtml(
        err instanceof Error ? err.message : String(err),
      )}</div>`;
    }
  }

  function setMode(next: 'history' | 'logs'): void {
    mode = next;
    if (titleEl) titleEl.textContent = next === 'history' ? '📜 历史记录' : '📊 分析日志';
    if (actionsEl) actionsEl.style.display = next === 'history' ? '' : 'none';
    backdrop.querySelectorAll<HTMLElement>('[data-role^="tab-"]').forEach((el) => {
      el.classList.toggle('primary', el.dataset['role'] === `tab-${next}`);
    });
    if (searchEl) {
      searchEl.placeholder =
        next === 'history'
          ? '搜索标题 / 总结 / 关键词，支持拼音缩写（zj）'
          : '搜索日志：阶段 / 标题 / 错误信息，支持拼音缩写';
      searchEl.value = query;
    }
    if (next === 'history') void loadHistory();
    else void loadLogs();
  }

  // ───────────────────────── 事件 ─────────────────────────

  backdrop.addEventListener('click', (ev) => {
    const target = (ev.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (!target) {
      if (ev.target === backdrop) close();
      return;
    }
    const act = target.dataset['act'];
    const id = target.dataset['id'] ?? '';
    switch (act) {
      case 'close':
        close();
        break;
      case 'mode-history':
        setMode('history');
        break;
      case 'mode-logs':
        setMode('logs');
        break;
      case 'open':
        void openEntry(id, target);
        break;
      case 'show-all':
        showLimit = rows.length;
        renderHistory();
        break;
      case 'delete':
        askDelete(id);
        break;
      case 'delete-cancel':
        clearPendingDelete();
        break;
      case 'delete-confirm':
        void (async () => {
          clearPendingDelete();
          try {
            const removed = await sendMsg<{ ok?: boolean; entry?: HistoryEntryLite | null }>({
              type: 'history:remove',
              topicId: id,
            });
            rows = rows.filter((r) => r.topicId !== id);
            picked.delete(id);
            deps.toast('已删除');
            deps.onEntryDeleted?.(id);
            const rowEl = findRowEl(id);
            if (rowEl && rows.length > 0) {
              rowEl.remove();
              syncHistorySubtitle(rows.length);
            } else {
              renderHistory();
            }
            deps.onDataChanged?.();
            const entry = removed?.entry;
            showUndoToast('已删除 1 条历史', () => {
              void (async () => {
                try {
                  await sendMsg({ type: 'history:import', entries: entry ? [entry] : [] });
                  await loadHistory();
                  deps.onDataChanged?.();
                  deps.toast('已撤销删除');
                } catch (err) {
                  deps.toast(`撤销失败：${err instanceof Error ? err.message : String(err)}`);
                }
              })();
            });
          } catch (err) {
            deps.toast(`删除失败：${err instanceof Error ? err.message : String(err)}`);
          }
        })();
        break;
      case 'pick': {
        const box = target as HTMLInputElement;
        if (box.checked) picked.add(id);
        else picked.delete(id);
        break;
      }
      case 'select-all': {
        const box = target as HTMLInputElement;
        if (box.checked) rows.forEach((r) => picked.add(r.topicId));
        else picked.clear();
        renderHistory();
        break;
      }
      case 'export-selected':
        if (picked.size === 0) {
          deps.toast('先勾选要导出的记录');
          break;
        }
        void exportHistory([...picked]);
        break;
      case 'export-all':
        void exportHistory([]);
        break;
      case 'export-json':
        void exportJson([]);
        break;
      case 'import':
        importHistory();
        break;
      case 'backup-now':
        void (async () => {
          try {
            const res = await sendMsg<{ ok: boolean; count?: number; skipped?: string }>({
              type: 'backup:now',
            });
            deps.toast(res.ok ? `已备份 ${res.count} 条到下载目录` : res.skipped ?? '备份失败');
          } catch (err) {
            deps.toast(`备份失败：${err instanceof Error ? err.message : String(err)}`);
          }
        })();
        break;
    }
  });

  let searchTimer: number | null = null;
  searchEl?.addEventListener('input', () => {
    if (searchTimer !== null) window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      query = searchEl.value.trim();
      if (mode === 'history') renderHistory();
      else renderLogs();
    }, 120);
  });

  setMode('history');
  return { close };
}
