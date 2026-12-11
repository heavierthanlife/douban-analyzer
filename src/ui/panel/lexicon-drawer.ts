import type { AliasEntry, AliasGroup, GroupLexicon, PendingTerm } from '../../shared/types.js';
import { escapeHtml } from '../../shared/text.js';
import { setNativeOverlayLock } from '../../app/overlay-lock.js';
import { collectAliasCandidates, type AliasCandidate } from '../../analysis/aliases.js';
import {
  commentsFromCorpus,
  corpusFromJson,
  downloadJson,
  harvestGroup,
  type HarvestTopicOut,
} from './harvest.js';

/**
 * 代号词典管理器（面板里的抽屉）。
 *
 * 设计目标：**傻瓜化**——用户永远看不到 JSON，只面对「这个人还有哪些叫法」这一件事。
 * 所以只有四种动作：加 / 改 / 并入 / 删。
 */

export interface DrawerDeps {
  shadow: ShadowRoot;
  /** 抽屉挂载点（必须是 .da-root，否则 .dark 变量覆盖不到抽屉） */
  container?: HTMLElement;
  /** 已知就直接给；不知道就传 resolveGroup（比如还没分析过、接口一时拿不到组信息） */
  groupId?: string;
  groupName?: string;
  resolveGroup?: () => Promise<{ groupId: string; groupName: string }>;
  toast: (message: string) => void;
  /** 打开时直接进哪个界面 */
  initialMode?: 'list' | 'harvest';
}

type Mode =
  | { kind: 'list' }
  | { kind: 'add' }
  | { kind: 'rename'; canonical: string; value: string }
  | { kind: 'merge'; canonical: string }
  | { kind: 'alias'; canonical: string }
  | { kind: 'import' }
  | { kind: 'export' }
  | { kind: 'harvest' }
  | { kind: 'candidates'; items: AliasCandidate[]; picked: Set<string> }
  | {
      kind: 'proposals';
      groups: AliasGroup[];
      picked: Set<number>;
      candidates: AliasCandidate[];
      origin: 'candidates' | 'pending';
    }
  | { kind: 'pending'; items: PendingTerm[]; picked: Set<string> }
  | { kind: 'manual'; items: PendingTerm[] }
  | { kind: 'save-preset'; count: number; name: string }
  | {
      kind: 'copy-group';
      sources: { groupId: string; groupName: string; confirmed: number }[];
    }
  | {
      kind: 'rollback';
      snapshots: { id: string; at: number; reason: string; count: number }[];
    };

interface State {
  lexicon: GroupLexicon | null;
  /** 本组绑定的预设（没绑定为 null，载入时退回内置预设） */
  seedPreset: { id: string; name: string; count: number } | null;
  loading: boolean;
  error: string;
  mode: Mode;
  filter: string;
  harvesting: boolean;
  harvestMsg: string;
  /** AI 归并/批量写入的进行中状态 */
  busy: boolean;
  busyText: string;
  actionError: string;
}

async function send<T>(msg: unknown): Promise<T> {
  const res = (await chrome.runtime.sendMessage(msg)) as T & { ok?: boolean; error?: string };
  if (res && typeof res === 'object' && (res as { ok?: boolean }).ok === false) {
    throw new Error((res as { error?: string }).error ?? '操作失败');
  }
  return res;
}

export function openLexiconDrawer(deps: DrawerDeps): { close: () => void } {
  const state: State = {
    lexicon: null,
    seedPreset: null,
    loading: true,
    error: '',
    mode: { kind: deps.initialMode ?? 'list' },
    filter: '',
    harvesting: false,
    harvestMsg: '',
    busy: false,
    busyText: '',
    actionError: '',
  };

  let groupId: string = deps.groupId ?? '';
  let groupName: string = deps.groupName ?? '';

  const backdrop = document.createElement('div');
  backdrop.className = 'da-drawer-backdrop';
  backdrop.innerHTML = `<section class="da-drawer" role="dialog" aria-label="代号词典">
    <header class="da-drawer-head">
      <div>
        <div class="da-drawer-title">📖 本组代号词典</div>
        <div class="da-drawer-sub" data-role="sub"></div>
      </div>
      <button class="da-icon" data-act="close" title="关闭">✕</button>
    </header>
    <div class="da-lex-pending" data-role="pending"></div>
    <div class="da-drawer-body" data-role="body"></div>
  </section>`;
  (deps.container ?? deps.shadow).appendChild(backdrop);
  setNativeOverlayLock('lexicon', true, close);

  const body = backdrop.querySelector<HTMLElement>('[data-role="body"]');
  const sub = backdrop.querySelector<HTMLElement>('[data-role="sub"]');
  const pendingEl = backdrop.querySelector<HTMLElement>('[data-role="pending"]');

  function close(): void {
    setNativeOverlayLock('lexicon', false);
    backdrop.remove();
    deps.shadow.removeEventListener('keydown', onKey as EventListener, true);
  }

  function onKey(ev: Event): void {
    const e = ev as KeyboardEvent;
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    }
  }
  deps.shadow.addEventListener('keydown', onKey as EventListener, true);

  async function ensureGroup(): Promise<boolean> {
    if (groupId) return true;
    if (!deps.resolveGroup) return false;
    try {
      const info = await deps.resolveGroup();
      groupId = info.groupId;
      groupName = info.groupName || groupName;
      return Boolean(groupId);
    } catch {
      return false;
    }
  }

  async function reload(): Promise<void> {
    state.loading = true;
    paint();
    if (!(await ensureGroup())) {
      state.loading = false;
      state.error =
        '拿不到这个小组的信息（豆瓣接口需要登录，或暂时被限流）。点上面的「重试」，或先在这个页面上分析一次再来。';
      paint();
      return;
    }
    try {
      const res = await send<{
        lexicon: GroupLexicon | null;
        seedPreset?: { id: string; name: string; count: number } | null;
      }>({
        type: 'lexicon:get',
        groupId: groupId,
        ...(groupName ? { groupName } : {}),
      });
      state.lexicon = res.lexicon;
      state.seedPreset = res.seedPreset ?? null;
      state.error = '';
    } catch (err) {
      state.error = err instanceof Error ? err.message : String(err);
    } finally {
      state.loading = false;
      paint();
    }
  }

  async function mutate(msg: unknown, okText: string): Promise<void> {
    try {
      const res = await send<{ lexicon: GroupLexicon }>(msg);
      state.lexicon = res.lexicon;
      state.mode = { kind: 'list' };
      deps.toast(okText);
    } catch (err) {
      deps.toast(err instanceof Error ? err.message : String(err));
    }
    paint();
  }

  // ─────────── 语料 → 词典草稿 ───────────

  /** 候选词类型：缩写 > emoji > 中文 > 其它。排序按类型优先，不按出现次数。 */
  function candidateRank(term: string): number {
    if (/^[A-Za-z][A-Za-z0-9]*$/.test(term)) return 0;
    if (/^\p{Extended_Pictographic}/u.test(term)) return 1;
    if (/^[\u4e00-\u9fff]+$/.test(term)) return 2;
    return 3;
  }

  function candidateType(term: string): string {
    return ['缩写', 'emoji', '中文', '其它'][candidateRank(term)] ?? '其它';
  }

  /** 候选原句只显示开头，点开归并时再把完整样本发给模型 */
  function shortText(s: string): string {
    return s.length > 30 ? `${s.slice(0, 30)}…` : s;
  }

  function sortPending(items: PendingTerm[]): PendingTerm[] {
    return [...items].sort(
      (a, b) =>
        candidateRank(a.term) - candidateRank(b.term) ||
        b.topicIds.length - a.topicIds.length ||
        a.term.localeCompare(b.term, 'zh'),
    );
  }

  function candidatesFromCorpus(corpus: HarvestTopicOut[]): AliasCandidate[] {
    const comments = commentsFromCorpus(corpus);
    const locations = [
      ...new Set(corpus.flatMap((t) => (t.c ?? []).map((c) => c.i ?? '')).filter(Boolean)),
    ];
    return collectAliasCandidates(comments, locations);
  }

  function showCandidates(items: AliasCandidate[]): void {
    state.actionError = '';
    if (items.length === 0) {
      deps.toast('语料里没抽出候选词（楼层太少或全是语气词）');
      return;
    }
    const sorted = [...items].sort(
      (a, b) => candidateRank(a.term) - candidateRank(b.term) || a.term.localeCompare(b.term, 'zh'),
    );
    state.mode = { kind: 'candidates', items: sorted, picked: new Set(sorted.map((i) => i.term)) };
    paint();
  }

  function syncPickButtons(size: number): void {
    const set = (act: string, text: string): void => {
      const el = body?.querySelector<HTMLElement>(`[data-act="${act}"]`);
      if (el) el.textContent = text;
    };
    set('propose', `让 AI 归并所选（${size}）`);
    set('manual-open', `手动填写所选（${size}）`);
  }

  async function proposeSelected(): Promise<void> {
    const mode = state.mode;
    let picked: AliasCandidate[];
    let origin: 'candidates' | 'pending';
    if (mode.kind === 'candidates') {
      picked = mode.items.filter((c) => mode.picked.has(c.term));
      origin = 'candidates';
    } else if (mode.kind === 'pending') {
      picked = mode.items
        .filter((p) => mode.picked.has(p.term))
        .map((p) => ({ term: p.term, count: p.count, samples: p.samples ?? [] }));
      origin = 'pending';
    } else {
      return;
    }
    if (picked.length === 0) {
      deps.toast('先勾选候选词');
      return;
    }
    state.busy = true;
    state.busyText = `AI 归并中…（只发 ${picked.length} 个候选词，不发整份语料）`;
    state.actionError = '';
    paint();
    try {
      const res = await send<{ groups: AliasGroup[] }>({
        type: 'lexicon:propose',
        groupId,
        groupName,
        candidates: picked.map((c) => ({ term: c.term, count: c.count, samples: c.samples })),
      });
      state.busy = false;
      if (!res.groups || res.groups.length === 0) {
        state.actionError = '模型没有给出可归并的组：可能候选词互不相关，或少选了关键叫法。';
        paint();
        return;
      }
      state.mode = {
        kind: 'proposals',
        groups: res.groups,
        picked: new Set(res.groups.map((_, i) => i)),
        candidates: picked,
        origin,
      };
      paint();
    } catch (err) {
      state.busy = false;
      state.actionError = err instanceof Error ? err.message : String(err);
      paint();
    }
  }

  async function applyProposals(): Promise<void> {
    const mode = state.mode;
    if (mode.kind !== 'proposals') return;
    const groups = [...mode.picked]
      .sort((a, b) => a - b)
      .map((i) => mode.groups[i])
      .filter((g): g is AliasGroup => Boolean(g));
    if (groups.length === 0) {
      deps.toast('先勾选要加入的组');
      return;
    }
    state.busy = true;
    state.busyText = `写入本组词表…（${groups.length} 组）`;
    state.actionError = '';
    paint();
    const owner = new Map<string, string>();
    for (const e of state.lexicon?.entries ?? []) {
      for (const a of e.aliases) owner.set(a, e.canonical);
    }
    let added = 0;
    let skipped = 0;
    try {
      for (const g of groups) {
        const existing = state.lexicon?.entries.some((e) => e.canonical === g.canonical && !e.archived);
        const aliases = g.aliases.filter((a) => !owner.has(a) || owner.get(a) === g.canonical);
        if (!existing && aliases.length === 0) {
          skipped += 1;
          continue;
        }
        const res = await send<{ lexicon: GroupLexicon }>({
          type: 'lexicon:add',
          groupId,
          groupName,
          canonical: g.canonical,
          aliases,
        });
        state.lexicon = res.lexicon;
        for (const a of aliases) owner.set(a, g.canonical);
        added += 1;
      }
      deps.toast(`已加入 ${added} 组${skipped ? `，跳过 ${skipped} 组（叫法冲突）` : ''}`);
      state.mode =
        added > 0
          ? { kind: 'save-preset', count: added, name: `${groupName || '本组'}预设` }
          : { kind: 'list' };
    } catch (err) {
      state.actionError = err instanceof Error ? err.message : String(err);
    } finally {
      state.busy = false;
      paint();
    }
  }

  // ─────────── 渲染 ───────────

  function rowHtml(entry: AliasEntry, kind: 'confirmed' | 'suggested' | 'archived'): string {
    const chips = entry.aliases
      .map(
        (a) =>
          `<span class="da-alias">${escapeHtml(a)}${
            kind === 'confirmed'
              ? `<button class="da-alias-x" data-act="drop-alias" data-name="${escapeHtml(
                  entry.canonical,
                )}" data-alias="${escapeHtml(a)}" title="移除这个叫法">×</button>`
              : ''
          }</span>`,
      )
      .join('');

    const actions =
      kind === 'suggested'
        ? `<button class="da-mini primary" data-act="confirm" data-name="${escapeHtml(entry.canonical)}">确认</button>
           <button class="da-mini" data-act="delete" data-name="${escapeHtml(entry.canonical)}">不要</button>`
        : kind === 'archived'
          ? `<button class="da-mini" data-act="unarchive" data-name="${escapeHtml(entry.canonical)}">恢复</button>
             <button class="da-mini" data-act="delete" data-name="${escapeHtml(entry.canonical)}">删除</button>`
          : `<button class="da-mini" data-act="rename" data-name="${escapeHtml(entry.canonical)}">改名</button>
             <button class="da-mini" data-act="merge" data-name="${escapeHtml(entry.canonical)}">并入…</button>
             <button class="da-mini" data-act="add-alias" data-name="${escapeHtml(entry.canonical)}">＋叫法</button>
             <button class="da-mini" data-act="archive" data-name="${escapeHtml(entry.canonical)}">归档</button>`;

    const badge =
      entry.source === 'manual'
        ? '<i class="da-badge manual">手动</i>'
        : entry.source === 'import'
          ? '<i class="da-badge">导入</i>'
          : '<i class="da-badge ai">AI 建议</i>';

    return `<div class="da-lex-row ${kind}">
      <div class="da-lex-main">
        <span class="da-lex-name">${escapeHtml(entry.canonical)}</span>
        ${badge}
        ${entry.usedIn > 0 ? `<i class="da-badge">用过 ${entry.usedIn} 次</i>` : ''}
        <div class="da-lex-aliases">${chips || '<span class="da-muted" style="font-size:12px">还没有其它叫法</span>'}</div>
      </div>
      <div class="da-lex-actions">${actions}</div>
    </div>`;
  }

  function section(title: string, hint: string, rows: string): string {
    if (!rows) return '';
    return `<div class="da-lex-section">
      <div class="da-lex-section-title">${title}<span class="da-muted">${hint}</span></div>
      ${rows}
    </div>`;
  }

  function bodyHtml(): string {
    if (state.loading) return '<div class="da-muted">读取中…</div>';
    if (state.error)
      return `<div class="da-error">${escapeHtml(state.error)}</div>
        <div class="da-actions"><button class="da-action" data-act="retry">重试</button></div>`;
    if (state.busy) {
      return `<div class="da-lex-form">
        <div class="da-muted">${escapeHtml(state.busyText || '处理中…')}</div>
      </div>`;
    }

    const lexicon = state.lexicon;
    const entries = lexicon?.entries ?? [];
    const filter = state.filter.trim();

    if (state.mode.kind === 'add') {
      return `<div class="da-lex-form">
        <div class="da-lex-form-title">添加一个新条目</div>
        <input class="da-input" data-role="add-name" placeholder="正式名称，如 厉娜" />
        <input class="da-input" data-role="add-aliases" placeholder="其它叫法，用顿号或逗号分隔，如 ln、娜娜" />
        <div class="da-actions">
          <button class="da-action" data-act="save-add">保存</button>
          <button class="da-action ghost" data-act="cancel">取消</button>
        </div>
      </div>`;
    }

    if (state.mode.kind === 'rename') {
      return `<div class="da-lex-form">
        <div class="da-lex-form-title">把「${escapeHtml(state.mode.canonical)}」改成</div>
        <input class="da-input" data-role="rename-value" value="${escapeHtml(state.mode.value)}" />
        <div class="da-actions">
          <button class="da-action" data-act="save-rename" data-name="${escapeHtml(state.mode.canonical)}">保存</button>
          <button class="da-action ghost" data-act="cancel">取消</button>
        </div>
      </div>`;
    }

    if (state.mode.kind === 'merge') {
      const others = entries.filter(
        (e) => e.canonical !== state.mode.kind && !e.archived,
      );
      const options = others
        .map((e) => `<option value="${escapeHtml(e.canonical)}">${escapeHtml(e.canonical)}</option>`)
        .join('');
      return `<div class="da-lex-form">
        <div class="da-lex-form-title">「${escapeHtml(state.mode.canonical)}」其实是同一个人？并入到：</div>
        <select class="da-input" data-role="merge-target">${options || '<option value="">没有其它条目</option>'}</select>
        <div class="da-actions">
          <button class="da-action" data-act="save-merge" data-name="${escapeHtml(state.mode.canonical)}">并入</button>
          <button class="da-action ghost" data-act="cancel">取消</button>
        </div>
      </div>`;
    }

    if (state.mode.kind === 'alias') {
      return `<div class="da-lex-form">
        <div class="da-lex-form-title">给「${escapeHtml(state.mode.canonical)}」再加一个叫法</div>
        <input class="da-input" data-role="alias-value" placeholder="如 zxz、周可、可可" />
        <div class="da-actions">
          <button class="da-action" data-act="save-alias" data-name="${escapeHtml(state.mode.canonical)}">保存</button>
          <button class="da-action ghost" data-act="cancel">取消</button>
        </div>
      </div>`;
    }

    if (state.mode.kind === 'harvest') {
      return `<div class="da-lex-form">
        <div class="da-lex-form-title">导出本组语料（给我算词典用）</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          在页面上下文里抓取，自动带你的豆瓣登录态。导出的是紧凑 JSON，只含楼层正文/赞数/时间/昵称/属地。
        </p>
        <div class="row" style="display:flex;gap:8px">
          <input class="da-input" data-role="harvest-count" type="number" min="1" max="60" value="20" style="max-width:90px" />
          <input class="da-input" data-role="harvest-filter" value="闲聊楼" style="flex:1" placeholder="标题包含…" />
        </div>
        <label class="da-mini" style="display:flex;align-items:center;gap:4px;margin:8px 0">
          <input type="checkbox" data-role="harvest-dict" checked />
          顺便抽词典候选（本地统计，不上传）
        </label>
        <div class="da-actions">
          <button class="da-action" data-act="start-harvest">开始导出</button>
          <button class="da-action ghost" data-act="import-corpus">导入之前的语料</button>
          <button class="da-action ghost" data-act="cancel">取消</button>
        </div>
        <div data-role="harvest-status" class="da-muted" style="font-size:12px;margin-top:8px"></div>
      </div>`;
    }

    if (state.mode.kind === 'import') {
      return `<div class="da-lex-form">
        <div class="da-lex-form-title">批量导入（一行一条：<code>正式名 = 叫法1、叫法2</code>）</div>
        <textarea class="da-input" data-role="import-text" rows="8" placeholder="厉娜 = ln、娜娜&#10;许飞 = xf、飞飞"></textarea>
        <div class="da-actions">
          <button class="da-action" data-act="save-import">导入</button>
          <button class="da-action ghost" data-act="cancel">取消</button>
        </div>
      </div>`;
    }

    if (state.mode.kind === 'export') {
      return `<div class="da-lex-form">
        <div class="da-lex-form-title">复制下面这段就能备份或分享给同好</div>
        <textarea class="da-input" data-role="export-text" rows="8" readonly></textarea>
        <div class="da-actions">
          <button class="da-action" data-act="copy-export">复制</button>
          <button class="da-action ghost" data-act="cancel">返回</button>
        </div>
      </div>`;
    }

    if (state.mode.kind === 'manual') {
      const m = state.mode;
      const canonicals = [
        ...new Set(
          (state.lexicon?.entries ?? []).filter((e) => !e.archived).map((e) => e.canonical),
        ),
      ];
      return `<div class="da-lex-form">
        <div class="da-lex-form-title">手动收录 ${m.items.length} 个候选词</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          每行填它对应的正式名（例如 🐟 → 虞书欣）。留空的不收录；已有词条会自动合并叫法。
        </p>
        <datalist id="da-canonicals">${canonicals
          .map((c) => `<option value="${escapeHtml(c)}"></option>`)
          .join('')}</datalist>
        <div class="da-lex-candidates">
          ${m.items
            .map(
              (p) => `<div class="da-manual-row">
                <span class="da-candidate-term">${escapeHtml(p.term)}</span>
                <span class="da-muted">${candidateType(p.term)} · ${p.count} 次${
                  p.topicIds.length ? ` · ${p.topicIds.length} 个帖子` : ''
                }</span>
                <input class="da-input" data-role="manual-value" data-term="${escapeHtml(
                  p.term,
                )}" list="da-canonicals" placeholder="对应正式名，如 虞书欣" />
              </div>`,
            )
            .join('')}
        </div>
        <div class="da-actions">
          <button class="da-action" data-act="manual-save">保存并加入词表</button>
          <button class="da-action ghost" data-act="cancel">取消</button>
        </div>
        ${state.actionError ? `<div class="da-error">${escapeHtml(state.actionError)}</div>` : ''}
      </div>`;
    }

    if (state.mode.kind === 'pending') {
      const m = state.mode;
      return `<div class="da-lex-form">
        <div class="da-lex-form-title">攒证据的候选词：${m.items.length} 个</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          这里只是本地统计（出现次数 / 出现过的帖子数），还不是结论。
          勾选后交给 AI 归并，确认后才会写进词表；不用等到达到自动阈值。
        </p>
        <div class="da-lex-candidates">
          ${m.items
            .map(
              (p) => `<label class="da-candidate ${m.picked.has(p.term) ? 'on' : ''}">
                <input type="checkbox" data-act="pick-pending" data-term="${escapeHtml(p.term)}" ${
                  m.picked.has(p.term) ? 'checked' : ''
                } />
                <span class="da-candidate-term">${escapeHtml(p.term)}</span>
                <span class="da-muted">${candidateType(p.term)} · ${p.count} 次 · ${p.topicIds.length} 个帖子</span>
                ${p.samples?.[0] ? `<span class="da-candidate-sample">${escapeHtml(shortText(p.samples[0]))}</span>` : ''}
              </label>`,
            )
            .join('')}
        </div>
        <div class="da-actions">
          <button class="da-mini" data-act="pick-all-pending">全选</button>
          <button class="da-mini" data-act="pick-none-pending">清空</button>
          <button class="da-action" data-act="manual-open" data-source="pending">手动填写所选（${m.picked.size}）</button>
          <button class="da-action ghost" data-act="propose">让 AI 归并所选（${m.picked.size}）</button>
          <button class="da-action ghost" data-act="cancel">返回</button>
        </div>
        ${state.actionError ? `<div class="da-error">${escapeHtml(state.actionError)}</div>` : ''}
      </div>`;
    }

    if (state.mode.kind === 'candidates') {
      const m = state.mode;
      return `<div class="da-lex-form">
        <div class="da-lex-form-title">从语料里抽到 ${m.items.length} 个候选词</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          纯本地统计，没有花模型钱。勾选要交给 AI 归并的词；拿不准的可以不选。
        </p>
        <div class="da-lex-candidates">
          ${m.items
            .map(
              (c) => `<label class="da-candidate ${m.picked.has(c.term) ? 'on' : ''}">
                <input type="checkbox" data-act="pick-term" data-term="${escapeHtml(c.term)}" ${
                  m.picked.has(c.term) ? 'checked' : ''
                } />
                <span class="da-candidate-term">${escapeHtml(c.term)}</span>
                <span class="da-muted">${candidateType(c.term)} · ${c.count} 次</span>
                ${c.samples[0] ? `<span class="da-candidate-sample">${escapeHtml(shortText(c.samples[0]))}</span>` : ''}
              </label>`,
            )
            .join('')}
        </div>
        <div class="da-actions">
          <button class="da-mini" data-act="pick-all-candidates">全选</button>
          <button class="da-mini" data-act="pick-none-candidates">清空</button>
          <button class="da-action" data-act="manual-open" data-source="candidates">手动填写所选（${m.picked.size}）</button>
          <button class="da-action ghost" data-act="propose">让 AI 归并所选（${m.picked.size}）</button>
          <button class="da-action ghost" data-act="cancel">返回</button>
        </div>
        ${state.actionError ? `<div class="da-error">${escapeHtml(state.actionError)}</div>` : ''}
      </div>`;
    }

    if (state.mode.kind === 'save-preset') {
      const m = state.mode;
      return `<div class="da-lex-form">
        <div class="da-lex-form-title">已加入 ${m.count} 组，要不要存为预设？</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          保存后绑定本组：以后进这个组会自动带这套词表，不影响其它组。
          预设可以改名/删除，也能在设置页绑给别的小组。
        </p>
        <input class="da-input" data-role="preset-name" value="${escapeHtml(m.name)}" placeholder="预设名称" />
        <div class="da-actions">
          <button class="da-action" data-act="save-preset-bind">保存并绑定本组</button>
          <button class="da-action ghost" data-act="skip-save-preset">先不存</button>
        </div>
        ${state.actionError ? `<div class="da-error">${escapeHtml(state.actionError)}</div>` : ''}
      </div>`;
    }

    if (state.mode.kind === 'proposals') {
      const m = state.mode;
      return `<div class="da-lex-form">
        <div class="da-lex-form-title">AI 归并建议：${m.groups.length} 组</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          模型判断，需你确认。勾选的组会写入本组词表（确认状态）；拿不准的别勾。
        </p>
        <div class="da-lex-candidates">
          ${m.groups
            .map(
              (g, index) => `<label class="da-candidate ${m.picked.has(index) ? 'on' : ''}">
                <input type="checkbox" data-act="pick-proposal" data-index="${index}" ${
                  m.picked.has(index) ? 'checked' : ''
                } />
                <span class="da-candidate-term">${escapeHtml(g.canonical)}</span>
                <span class="da-muted">← ${escapeHtml(g.aliases.join('、'))}</span>
              </label>`,
            )
            .join('')}
        </div>
        <div class="da-actions">
          <button class="da-mini" data-act="pick-all-proposals">全选</button>
          <button class="da-mini" data-act="pick-none-proposals">清空</button>
          <button class="da-action" data-act="apply-proposals">加入本组词表（${m.picked.size} 组）</button>
          <button class="da-action ghost" data-act="back-candidates">返回候选词</button>
        </div>
        ${state.actionError ? `<div class="da-error">${escapeHtml(state.actionError)}</div>` : ''}
      </div>`;
    }

    if (state.mode.kind === 'copy-group') {
      const m = state.mode;
      const options = m.sources
        .map(
          (g) =>
            `<option value="${escapeHtml(g.groupId)}">${escapeHtml(
              g.groupName || g.groupId,
            )}（${g.confirmed} 条）</option>`,
        )
        .join('');
      return `<div class="da-lex-form">
        <div class="da-lex-form-title">从其它小组复制词典</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          每个小组的词典各自独立；复制前会自动给本组留快照，改坏随时可回滚。
        </p>
        ${
          m.sources.length === 0
            ? '<div class="da-muted">其它小组还没有可复制的已确认词典。</div><div class="da-actions"><button class="da-action ghost" data-act="cancel">返回</button></div>'
            : `<select class="da-input" data-role="copy-source">${options}</select>
               <div class="da-actions" style="margin-top:8px">
                 <button class="da-action" data-act="do-copy" data-mode="merge">合并加入（保留现有）</button>
                 <button class="da-action ghost" data-act="do-copy" data-mode="replace">覆盖替换本组</button>
                 <button class="da-action ghost" data-act="cancel">取消</button>
               </div>`
        }
      </div>`;
    }

    if (state.mode.kind === 'rollback') {
      const m = state.mode;
      const fmtAt = (ts: number): string => {
        const d = new Date(ts);
        const pad = (n: number): string => String(n).padStart(2, '0');
        return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
      };
      return `<div class="da-lex-form">
        <div class="da-lex-form-title">↩️ 词典快照回滚</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          每次增删改、导入、复制或清表前都会自动留一份快照（最多 8 份）。回滚本身也会先留当前快照，不怕误点。
        </p>
        ${
          m.snapshots.length === 0
            ? '<div class="da-muted">还没有历史快照（以后改动前会自动保存）。</div>'
            : `<div class="da-lex-candidates">
                ${m.snapshots
                  .map(
                    (s) => `<div class="da-manual-row" style="align-items:center;justify-content:space-between;gap:8px">
                      <div style="min-width:0">
                        <div style="font-size:13px;font-weight:600">${escapeHtml(s.reason)}</div>
                        <div class="da-muted" style="font-size:11.5px">${fmtAt(s.at)} · ${s.count} 条</div>
                      </div>
                      <button class="da-mini primary" data-act="do-rollback" data-snap="${escapeHtml(s.id)}">恢复</button>
                    </div>`,
                  )
                  .join('')}
              </div>`
        }
        <div class="da-actions" style="margin-top:8px">
          <button class="da-action ghost" data-act="cancel">返回</button>
        </div>
      </div>`;
    }

    const pendingCount = Object.keys(lexicon?.pending ?? {}).length;

    const matched = filter
      ? entries.filter(
          (e) =>
            e.canonical.includes(filter) || e.aliases.some((a) => a.includes(filter)),
        )
      : entries;

    const confirmed = matched.filter((e) => e.status === 'confirmed' && !e.archived);
    const suggested = matched.filter((e) => e.status === 'suggested' && !e.archived);
    const archived = matched.filter((e) => e.archived);

    return `
      <div class="da-lex-toolbar">
        <input class="da-input" data-role="filter" placeholder="搜索代号或叫法" value="${escapeHtml(filter)}" />
        <button class="da-mini primary" data-act="open-add">＋ 添加</button>
        <button class="da-mini" data-act="open-import">导入</button>
        <button class="da-mini" data-act="open-export">导出</button>
        <button class="da-mini" data-act="open-copy">📋 复制别组</button>
        <button class="da-mini" data-act="open-rollback">↩️ 回滚</button>
        <button class="da-mini" data-act="extract">从历史补齐</button>
        <button class="da-mini" data-act="open-harvest">导出语料</button>
        ${pendingCount > 0 ? `<button class="da-mini" data-act="open-pending">候选词（${pendingCount}）</button>` : ''}
        <button class="da-mini" data-act="apply-seed">${escapeHtml(
          state.seedPreset ? `${state.seedPreset.name}（${state.seedPreset.count} 条）` : '内置预设',
        )}</button>
      </div>
      ${section('✅ 已确认', `参与分析 · ${confirmed.length} 条`, confirmed.map((e) => rowHtml(e, 'confirmed')).join(''))}
      ${section('🟡 待确认', `AI 的建议，不确认就不会生效 · ${suggested.length} 条`, suggested.map((e) => rowHtml(e, 'suggested')).join(''))}
      ${archived.length ? section('🗄 已归档', `不参与分析 · ${archived.length} 条`, archived.map((e) => rowHtml(e, 'archived')).join('')) : ''}
      ${
        confirmed.length + suggested.length === 0
          ? `<div class="da-lex-empty">
               <div class="da-muted">这个词表还是空的。${
                 state.seedPreset
                   ? `本组绑定了「${escapeHtml(state.seedPreset.name)}」（${state.seedPreset.count} 条），点一下载入`
                   : '本组没有绑定预设，可以载入内置音综预设（也可以在设置页绑定专用预设）'
               }；不同小组各自独立，不会互相串。</div>
               <div class="da-actions"><button class="da-action" data-act="apply-seed">载入${
                 state.seedPreset ? `「${escapeHtml(state.seedPreset.name)}」` : '内置预设'
               }</button></div>
             </div>`
          : ''
      }
    `;
  }

  function paint(): void {
    if (!body) return;
    if (sub) {
      const lexicon = state.lexicon;
      const counts = lexicon
        ? `已确认 ${lexicon.entries.filter((e) => e.status === 'confirmed' && !e.archived).length} · 待确认 ${
            lexicon.entries.filter((e) => e.status === 'suggested' && !e.archived).length
          }`
        : '';
      sub.textContent = `${groupName || groupId || '（未识别小组）'}${counts ? ` · ${counts}` : ''}`;
    }
    // 候选词提示紧跟在「组名 · 已确认 N · 待确认 N」下面，
    // 不再压到抽屉最底部（列表一长就彻底看不见了）。
    if (pendingEl) {
      const pending = Object.keys(state.lexicon?.pending ?? {}).length;
      pendingEl.textContent =
        pending > 0
          ? `另有 ${pending} 个候选词还在攒证据（自动提交需 ≥2 个帖子且累计 ≥5 次）；点「候选词」可以自己挑审阅。`
          : '';
    }
    body.innerHTML = bodyHtml();
    if (state.mode.kind === 'export') {
      const ta = body.querySelector<HTMLTextAreaElement>('[data-role="export-text"]');
      if (ta) {
        void send<{ text: string }>({ type: 'lexicon:exportText', groupId: groupId }).then((r) => {
          ta.value = r.text ?? '';
        });
      }
    }
    if (state.mode.kind === 'add') {
      body.querySelector<HTMLInputElement>('[data-role="add-name"]')?.focus();
    }
    if (state.mode.kind === 'rename') {
      body.querySelector<HTMLInputElement>('[data-role="rename-value"]')?.focus();
    }
    if (state.mode.kind === 'alias') {
      body.querySelector<HTMLInputElement>('[data-role="alias-value"]')?.focus();
    }
  }

  // ─────────── 事件 ───────────

  backdrop.addEventListener('click', (ev) => {
    const target = (ev.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (!target) {
      if (ev.target === backdrop) close();
      return;
    }
    const act = target.dataset['act'];
    const modeName = 'canonical' in state.mode ? state.mode.canonical : '';
    const name = target.dataset['name'] || modeName;
    const alias = target.dataset['alias'] ?? '';
    const entry = state.lexicon?.entries.find((e) => e.canonical === name);

    switch (act) {
      case 'close':
        close();
        break;
      case 'open-add':
        state.mode = { kind: 'add' };
        paint();
        break;
      case 'open-import':
        state.mode = { kind: 'import' };
        paint();
        break;
      case 'open-export':
        state.mode = { kind: 'export' };
        paint();
        break;
      case 'cancel':
        state.mode = { kind: 'list' };
        state.actionError = '';
        paint();
        break;
      case 'pick-term': {
        const mode = state.mode;
        if (mode.kind !== 'candidates') break;
        const box = target as HTMLInputElement;
        const term = box.dataset['term'] ?? '';
        if (box.checked) mode.picked.add(term);
        else mode.picked.delete(term);
        target.closest('.da-candidate')?.classList.toggle('on', box.checked);
        syncPickButtons(mode.picked.size);
        break;
      }
      case 'pick-all-candidates': {
        const mode = state.mode;
        if (mode.kind !== 'candidates') break;
        mode.picked = new Set(mode.items.map((i) => i.term));
        paint();
        break;
      }
      case 'pick-none-candidates': {
        const mode = state.mode;
        if (mode.kind !== 'candidates') break;
        mode.picked.clear();
        paint();
        break;
      }
      case 'propose':
        void proposeSelected();
        break;
      case 'manual-open': {
        const mode = state.mode;
        let items: PendingTerm[] = [];
        if (mode.kind === 'pending') {
          items = mode.items.filter((p) => mode.picked.has(p.term));
        } else if (mode.kind === 'candidates') {
          items = mode.items
            .filter((c) => mode.picked.has(c.term))
            .map((c) => ({ term: c.term, count: c.count, topicIds: [] }));
        }
        if (items.length === 0) {
          deps.toast('先勾选候选词');
          break;
        }
        state.actionError = '';
        state.mode = { kind: 'manual', items: sortPending(items) };
        paint();
        break;
      }
      case 'manual-save': {
        const values = Array.from(
          body?.querySelectorAll<HTMLInputElement>('[data-role="manual-value"]') ?? [],
        )
          .map((el) => ({ term: el.dataset['term'] ?? '', canonical: el.value.trim() }))
          .filter((v) => v.term && v.canonical);
        if (values.length === 0) {
          deps.toast('至少填一个对应的正式名');
          break;
        }
        state.busy = true;
        state.busyText = `写入词表…（${values.length} 个）`;
        state.actionError = '';
        paint();
        void (async () => {
          let added = 0;
          try {
            for (const v of values) {
              const res = await send<{ lexicon: GroupLexicon }>({
                type: 'lexicon:add',
                groupId,
                groupName,
                canonical: v.canonical,
                aliases: [v.term],
              });
              state.lexicon = res.lexicon;
              added += 1;
            }
            deps.toast(`已收录 ${added} 个候选词`);
            state.mode = { kind: 'list' };
          } catch (err) {
            state.actionError = err instanceof Error ? err.message : String(err);
          } finally {
            state.busy = false;
            paint();
          }
        })();
        break;
      }
      case 'open-pending': {
        const items = sortPending(Object.values(state.lexicon?.pending ?? {}));
        if (items.length === 0) {
          deps.toast('还没有攒够的候选词');
          break;
        }
        state.actionError = '';
        state.mode = {
          kind: 'pending',
          items,
          picked: new Set(items.filter((p) => p.topicIds.length >= 2).map((p) => p.term)),
        };
        paint();
        break;
      }
      case 'pick-pending': {
        const mode = state.mode;
        if (mode.kind !== 'pending') break;
        const box = target as HTMLInputElement;
        const term = box.dataset['term'] ?? '';
        if (box.checked) mode.picked.add(term);
        else mode.picked.delete(term);
        target.closest('.da-candidate')?.classList.toggle('on', box.checked);
        syncPickButtons(mode.picked.size);
        break;
      }
      case 'pick-all-pending': {
        const mode = state.mode;
        if (mode.kind !== 'pending') break;
        mode.picked = new Set(mode.items.map((p) => p.term));
        paint();
        break;
      }
      case 'pick-none-pending': {
        const mode = state.mode;
        if (mode.kind !== 'pending') break;
        mode.picked.clear();
        paint();
        break;
      }
      case 'pick-proposal': {
        const mode = state.mode;
        if (mode.kind !== 'proposals') break;
        const box = target as HTMLInputElement;
        const index = Number(box.dataset['index'] ?? -1);
        if (box.checked) mode.picked.add(index);
        else mode.picked.delete(index);
        target.closest('.da-candidate')?.classList.toggle('on', box.checked);
        const btn = body?.querySelector<HTMLElement>('[data-act="apply-proposals"]');
        if (btn) btn.textContent = `加入本组词表（${mode.picked.size} 组）`;
        break;
      }
      case 'pick-all-proposals': {
        const mode = state.mode;
        if (mode.kind !== 'proposals') break;
        mode.picked = new Set(mode.groups.map((_, i) => i));
        paint();
        break;
      }
      case 'pick-none-proposals': {
        const mode = state.mode;
        if (mode.kind !== 'proposals') break;
        mode.picked.clear();
        paint();
        break;
      }
      case 'apply-proposals':
        void applyProposals();
        break;
      case 'save-preset-bind': {
        const name =
          body?.querySelector<HTMLInputElement>('[data-role="preset-name"]')?.value.trim() ?? '';
        if (!name) {
          deps.toast('先填一个预设名称');
          return;
        }
        state.actionError = '';
        void (async () => {
          try {
            const res = await send<{ preset: { name: string } }>({
              type: 'preset:createFromGroup',
              groupId,
              groupName,
              name,
              bind: true,
            });
            deps.toast(`已保存「${res.preset.name}」并绑定本组`);
            state.mode = { kind: 'list' };
            await reload();
          } catch (err) {
            state.actionError = err instanceof Error ? err.message : String(err);
            paint();
          }
        })();
        break;
      }
      case 'skip-save-preset':
        state.mode = { kind: 'list' };
        paint();
        break;
      case 'back-candidates': {
        const mode = state.mode;
        if (mode.kind !== 'proposals') break;
        state.actionError = '';
        if (mode.origin === 'pending') {
          const items = sortPending(Object.values(state.lexicon?.pending ?? {}));
          const keep = new Set(mode.candidates.map((c) => c.term));
          state.mode = { kind: 'pending', items, picked: keep };
        } else {
          state.mode = {
            kind: 'candidates',
            items: mode.candidates,
            picked: new Set(mode.candidates.map((c) => c.term)),
          };
        }
        paint();
        break;
      }
      case 'import-corpus': {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,application/json';
        input.onchange = () => {
          const file = input.files?.[0];
          if (!file) return;
          void (async () => {
            try {
              const corpus = corpusFromJson(await file.text());
              showCandidates(candidatesFromCorpus(corpus));
            } catch (err) {
              deps.toast(`导入失败：${err instanceof Error ? err.message : String(err)}`);
            }
          })();
        };
        input.click();
        break;
      }
      case 'retry':
        state.error = '';
        void reload();
        break;
      case 'save-add': {
        const canonical = body?.querySelector<HTMLInputElement>('[data-role="add-name"]')?.value ?? '';
        const aliasesRaw = body?.querySelector<HTMLInputElement>('[data-role="add-aliases"]')?.value ?? '';
        const aliases = aliasesRaw.split(/[、,，\s]+/).map((s) => s.trim()).filter(Boolean);
        if (!canonical.trim()) {
          deps.toast('先填正式名称');
          return;
        }
        void mutate(
          { type: 'lexicon:add', groupId: groupId, groupName: groupName, canonical, aliases },
          '已添加',
        );
        break;
      }
      case 'confirm':
        void mutate({ type: 'lexicon:confirm', groupId: groupId, canonical: name }, '已确认，参与分析');
        break;
      case 'delete':
        void mutate({ type: 'lexicon:delete', groupId: groupId, canonical: name }, '已删除');
        break;
      case 'archive':
        void mutate(
          { type: 'lexicon:archive', groupId: groupId, canonical: name, archived: true },
          '已归档',
        );
        break;
      case 'unarchive':
        void mutate(
          { type: 'lexicon:archive', groupId: groupId, canonical: name, archived: false },
          '已恢复',
        );
        break;
      case 'rename':
        state.mode = { kind: 'rename', canonical: name, value: name };
        paint();
        break;
      case 'save-rename': {
        const to = body?.querySelector<HTMLInputElement>('[data-role="rename-value"]')?.value ?? '';
        if (!name) {
          deps.toast('找不到要改名的条目');
          return;
        }
        void mutate({ type: 'lexicon:rename', groupId: groupId, from: name, to }, '已改名');
        break;
      }
      case 'merge':
        state.mode = { kind: 'merge', canonical: name };
        paint();
        break;
      case 'save-merge': {
        const keep = body?.querySelector<HTMLSelectElement>('[data-role="merge-target"]')?.value ?? '';
        if (!name) {
          deps.toast('找不到要合并的条目');
          return;
        }
        if (!keep) {
          deps.toast('没有可并入的条目');
          return;
        }
        void mutate({ type: 'lexicon:merge', groupId: groupId, keep, merge: name }, '已合并');
        break;
      }
      case 'add-alias':
        state.mode = { kind: 'alias', canonical: name };
        paint();
        break;
      case 'save-alias': {
        const term = body?.querySelector<HTMLInputElement>('[data-role="alias-value"]')?.value.trim() ?? '';
        if (!term) {
          deps.toast('先填一个叫法');
          return;
        }
        if (!entry) {
          deps.toast(`找不到「${name || '???'}」这一条，刷新后重试`);
          return;
        }
        void mutate(
          {
            type: 'lexicon:setAliases',
            groupId: groupId,
            canonical: name,
            aliases: [...entry.aliases, term],
          },
          '已添加叫法',
        );
        break;
      }
      case 'drop-alias': {
        if (!entry) return;
        void mutate(
          {
            type: 'lexicon:setAliases',
            groupId: groupId,
            canonical: name,
            aliases: entry.aliases.filter((a) => a !== alias),
          },
          `已移除「${alias}」`,
        );
        break;
      }
      case 'save-import': {
        const text = body?.querySelector<HTMLTextAreaElement>('[data-role="import-text"]')?.value ?? '';
        void mutate(
          { type: 'lexicon:importText', groupId: groupId, groupName: groupName, text },
          '已导入',
        );
        break;
      }
      case 'copy-export': {
        const ta = body?.querySelector<HTMLTextAreaElement>('[data-role="export-text"]');
        if (ta) void navigator.clipboard.writeText(ta.value).then(() => deps.toast('已复制'));
        break;
      }
      case 'apply-seed': {
        void send<{ added: number; skipped: number; lexicon: GroupLexicon }>({
          type: 'lexicon:applySeed',
          groupId,
          groupName,
        }).then((r) => {
          state.lexicon = r.lexicon;
          deps.toast(`已载入 ${r.added} 条内置条目${r.skipped ? `，跳过 ${r.skipped} 条已存在/冲突` : ''}`);
          paint();
        });
        break;
      }
      case 'open-harvest':
        state.mode = { kind: 'harvest' };
        paint();
        break;
      case 'start-harvest': {
        const count = Number(
          body?.querySelector<HTMLInputElement>('[data-role="harvest-count"]')?.value ?? '20',
        );
        const filter =
          body?.querySelector<HTMLInputElement>('[data-role="harvest-filter"]')?.value ?? '闲聊楼';
        const statusEl = body?.querySelector<HTMLElement>('[data-role="harvest-status"]');
        const wantDict =
          body?.querySelector<HTMLInputElement>('[data-role="harvest-dict"]')?.checked ?? true;
        const startBtn = target as HTMLButtonElement;
        state.harvesting = true;
        startBtn.disabled = true;
        startBtn.textContent = '抓取中…';
        void harvestGroup({
          groupId: groupId,
          groupName: groupName,
          maxTopics: Math.min(60, Math.max(1, count || 20)),
          titleFilter: filter.trim() || '闲聊楼',
          onProgress: (message) => {
            state.harvestMsg = message;
            if (statusEl) statusEl.textContent = message;
          },
        })
          .then((result) => {
            downloadJson(result.filename, result.json);
            deps.toast(`已导出 ${result.topics} 个楼 / ${result.comments} 层`);
            if (statusEl) statusEl.textContent = `完成：${result.filename}（${result.topics} 楼 / ${result.comments} 层）`;
            if (wantDict) showCandidates(candidatesFromCorpus(result.corpus));
          })
          .catch((err: unknown) => {
            const message = err instanceof Error ? err.message : String(err);
            if (statusEl) statusEl.textContent = `失败：${message}`;
            deps.toast(`导出失败：${message}`);
          })
          .finally(() => {
            state.harvesting = false;
            startBtn.disabled = false;
            startBtn.textContent = '开始导出';
          });
        break;
      }
      case 'extract': {
        void send<{ scanned: number; promoted: string[] }>({
          type: 'lexicon:extract',
          groupId: groupId,
          groupName: groupName,
        }).then((r) => {
          deps.toast(`扫了 ${r.scanned} 个历史帖子，${r.promoted.length} 个词够格待归并`);
          void reload();
        });
        break;
      }
      case 'open-copy': {
        void send<{
          groups: { groupId: string; groupName: string; confirmed: number }[];
        }>({ type: 'lexicon:list' })
          .then((res) => {
            const sources = (res.groups ?? []).filter(
              (g) => g.groupId !== groupId && g.confirmed > 0,
            );
            state.mode = { kind: 'copy-group', sources };
            paint();
          })
          .catch((err) => deps.toast(err instanceof Error ? err.message : String(err)));
        break;
      }
      case 'do-copy': {
        const sourceGroupId =
          body?.querySelector<HTMLSelectElement>('[data-role="copy-source"]')?.value ?? '';
        const mode = target.dataset['mode'] === 'replace' ? 'replace' : 'merge';
        if (!sourceGroupId) {
          deps.toast('先选择来源小组');
          break;
        }
        void send<{ lexicon: GroupLexicon; added: number; skipped: number }>({
          type: 'lexicon:copyFromGroup',
          sourceGroupId,
          targetGroupId: groupId,
          targetGroupName: groupName,
          mode,
        })
          .then((res) => {
            state.lexicon = res.lexicon;
            state.mode = { kind: 'list' };
            deps.toast(
              mode === 'replace'
                ? `已覆盖复制 ${res.added} 条`
                : `已合并加入 ${res.added} 条${res.skipped ? `（跳过 ${res.skipped} 条冲突）` : ''}`,
            );
            paint();
          })
          .catch((err) => deps.toast(err instanceof Error ? err.message : String(err)));
        break;
      }
      case 'open-rollback': {
        void send<{
          snapshots: { id: string; at: number; reason: string; count: number }[];
        }>({ type: 'lexicon:snapshots', groupId })
          .then((res) => {
            state.mode = { kind: 'rollback', snapshots: res.snapshots ?? [] };
            paint();
          })
          .catch((err) => deps.toast(err instanceof Error ? err.message : String(err)));
        break;
      }
      case 'do-rollback': {
        const snapshotId = target.dataset['snap'] ?? '';
        void send<{
          lexicon: GroupLexicon;
          restoredFrom?: { reason: string; count: number };
        }>({ type: 'lexicon:rollback', groupId, snapshotId })
          .then((res) => {
            state.lexicon = res.lexicon;
            state.mode = { kind: 'list' };
            deps.toast(
              `已回滚到「${res.restoredFrom?.reason ?? '快照'}」（${res.restoredFrom?.count ?? 0} 条）`,
            );
            paint();
          })
          .catch((err) => deps.toast(err instanceof Error ? err.message : String(err)));
        break;
      }
    }
  });

  backdrop.addEventListener('input', (ev) => {
    const target = ev.target as HTMLElement;
    if (target.dataset['role'] === 'filter') {
      state.filter = (target as HTMLInputElement).value;
      paint();
    }
  });

  void reload();
  return { close };
}
