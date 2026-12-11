import type {
  AliasTable,
  AnalysisMode,
  AnalysisResult,
  ProgressEvent,
  Stats,
} from '../../shared/types.js';
import { formatCny, formatTokens } from '../../shared/cost.js';
import { escapeHtml } from '../../shared/text.js';
import type { CitationRef } from '../../analysis/pipeline.js';
import type { OpinionCluster, StanceGroup } from '../../shared/types.js';

export interface AnalyzePayload {
  result: AnalysisResult;
  stats: Stats;
  citations: CitationRef[];
  aliases: AliasTable;
  /** 高赞楼层 Top5 */
  topLiked: { floor: number; authorName: string; text: string; likes: number }[];
  title: string;
  url: string;
  total: number;
  lastCommentId: string;
  incremental: { isIncremental: boolean; added: number; note: string };
  mode: { mode: AnalysisMode; reason: string };
  warnings: string[];
  calls: number;
  tokens: { prompt: number; completion: number };
  /** 本次估算花费（元）；没有单价时 undefined（那就不显示金额） */
  costCny?: number;
  analyzedAt: number;
  /** 帖子创建日期（v2 的 📅 帖子日期） */
  postDate?: string;
  /** 本次用的端点（结果页显示「本次使用」） */
  provider?: { id: string; model: string; label?: string };
  /** 用户手动备注（只给自己看） */
  note?: string;
  /** 追问开关（设置里关掉后结果页不显示追问区） */
  followupEnabled?: boolean;
  /** 已保存的历史追问（最近的在前） */
  followups?: import('../../shared/types.js').HistoryFollowup[];
  /** 被隐藏的话题（可恢复） */
  hiddenTopics?: import('../../shared/types.js').AnalysisTopic[];
  groupId?: string;
  groupName?: string;
  /** 词典里待确认的条数，用来提示"去词典确认" */
  lexiconSuggestions?: number;
}

export type PanelState =
  | { status: 'idle' }
  | { status: 'prompt-history'; peek: { total: number; analyzedAt: number; title: string } }
  | {
      status: 'running';
      /** 后台任务 id：暂停/中止都发给它 */
      taskId?: string;
      paused: boolean;
      stage: ProgressEvent;
      trail: string[];
      staleHint?: string;
      /** 任务在后台，面板只是观察者 */
      detached?: boolean;
    }
  | { status: 'result'; payload: AnalyzePayload; editing?: boolean }
  | { status: 'error'; message: string; kind?: string; canRetry?: boolean };

export interface RenderContext {
  title: string;
  /** 帖子开楼日期（YYYY-MM-DD，仅帖内/看帖结果时展示） */
  postDate?: string;
  /** topic = 帖子详情页；group = 小组主题列表页（批量分析入口） */
  mode?: 'topic' | 'group';
}

const pad = (n: number): string => String(n).padStart(2, '0');

/**
 * 模型偶尔把 commentId（十几位数字）直接写进 entity/description/caveats 里，
 * 展示层不需要这些内部 id，剥掉（不动引用按钮用的 data-id）。
 */
function stripLongIds(text: string): string {
  return text
    .replace(/(?:#\s*)?\b\d{12,}\b/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[（(]\s*[)）]/g, '')
    .trim();
}

function fmtTime(ts: number): string {
  if (!ts) return '';
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function chips(stats: Stats): string {
  const items = [
    `${stats.total} 层`,
    `${stats.authors} 人`,
    `均 ${stats.avgChars} 字`,
    `零赞 ${(stats.zeroLikeRate * 100).toFixed(0)}%`,
    `最高赞 ${stats.maxLikes}`,
    `跨度 ${stats.spanHours}h`,
  ];
  return `<div class="da-chips">${items
    .map((t) => `<span class="da-chip">${escapeHtml(t)}</span>`)
    .join('')}</div>`;
}

function heatBar(stats: Stats): string {
  if (stats.heat.length === 0) return '';
  const max = Math.max(...stats.heat.map((h) => h.count), 1);
  const bars = stats.heat
    .map((h) => `<span style="height:${Math.max(8, Math.round((h.count / max) * 100))}%" title="${escapeHtml(h.slot)} ${h.count} 层"></span>`)
    .join('');
  return `<div class="da-heat" aria-label="发帖时段分布">${bars}</div>`;
}

function citationChips(t: { citations: string[] }, jumps: Map<string, number>): string {
  if (t.citations.length === 0) {
    return '<span class="da-muted" style="font-size:12px">（无可验证引用）</span>';
  }
  return t.citations
    .slice(0, 6)
    .map((id) => {
      const floor = jumps.get(id);
      const label = floor ? `#${floor}` : '引用';
      return `<button class="da-cite" data-action="cite" data-id="${escapeHtml(id)}">${escapeHtml(label)}</button>`;
    })
    .join('');
}

const STANCE_SIDE_LABEL: Record<string, string> = { pro: '支持', con: '反对', mixed: '混合' };

/** 立场分布：比例条 + 各方论点（带可跳楼层），下面挂观点簇 */
function stanceSection(
  stances: StanceGroup[],
  clusters: OpinionCluster[],
  jumps: Map<string, number>,
): string {
  const cite = (id: string): string =>
    `<button class="da-cite" data-action="cite" data-id="${escapeHtml(id)}">#${jumps.get(id) ?? ''}</button>`;
  const rows = stances
    .map((s) => {
      const pct = Math.max(0, Math.min(100, Math.round(s.share ?? 0)));
      const points = s.points
        .map(
          (p) =>
            `<div class="da-stance-point">${escapeHtml(stripLongIds(p.claim))} ${p.citations
              .slice(0, 4)
              .map(cite)
              .join(' ')}</div>`,
        )
        .join('');
      return `<div class="da-stance">
        <div class="da-stance-head">
          <span class="da-stance-side">${escapeHtml(STANCE_SIDE_LABEL[s.side] ?? s.side)}</span>
          <strong>${escapeHtml(s.label)}</strong>
          <span class="da-muted">${pct}%</span>
        </div>
        <div class="da-stance-bar"><i style="width:${pct}%"></i></div>
        ${points}
      </div>`;
    })
    .join('');
  const clusterHtml = clusters.length
    ? `<div class="da-section-title">观点聚类（${clusters.length}）</div>${clusters
        .map(
          (c) => `<div class="da-cluster">
            <span class="da-chip">${escapeHtml(STANCE_SIDE_LABEL[c.side] ?? c.side)}</span>
            <strong>${escapeHtml(c.label)}</strong>
            <div class="da-muted">${escapeHtml(stripLongIds(c.summary))}</div>
            <div>${c.citations.slice(0, 4).map(cite).join(' ')}</div>
          </div>`,
        )
        .join('')}`
    : '';
  if (stances.length === 0 && clusters.length === 0) return '';
  return `<div class="da-section-title">立场分布</div>
    <div class="da-stances">${rows}</div>
    ${clusterHtml}`;
}

function topicBlock(
  t: AnalysisResult['topics'][number],
  jumps: Map<string, number>,
): string {
  return `<div class="da-topic">
    <div class="da-topic-head">
      <span class="da-topic-entity">${escapeHtml(stripLongIds(t.entity))}</span>
      <span>${escapeHtml(t.hotness)}</span>
    </div>
    <div class="da-topic-desc">${escapeHtml(stripLongIds(t.description))}</div>
    <div>${citationChips(t, jumps)}</div>
  </div>`;
}

function resultBody(p: AnalyzePayload, editing = false): string {
  const jumps = new Map(p.citations.map((c) => [c.id, c.floor]));
  const modeLabel =
    p.mode.mode === 'chat' ? '闲聊楼' : p.mode.mode === 'event' ? '事件楼' : '混合';

  const topics = p.result.topics.length
    ? `<div class="da-section-title">热议话题（${p.result.topics.length}）</div>${p.result.topics
        .map((t) => topicBlock(t, jumps))
        .join('')}`
    : '<div class="da-muted">没有识别出明确话题</div>';

  const noteBlock = p.note
    ? `<div class="da-note">📝 ${escapeHtml(p.note)}</div>`
    : '';

  const editForm = editing
    ? `<div class="da-edit" data-role="edit">
        <div class="da-section-title">编辑结果</div>
        <label class="hint">结论</label>
        <input class="da-input" data-role="edit-headline" maxlength="200" value="${escapeHtml(
          p.result.headline,
        )}" />
        <label class="hint">备注（只给自己看，不参与分析）</label>
        <textarea class="da-input" data-role="edit-note" rows="2" maxlength="500" placeholder="例如：这是第 7 期首播，下次看第 8 期">${escapeHtml(
          p.note ?? '',
        )}</textarea>
        ${
          p.result.topics.length > 0
            ? `<div class="hint">勾选要隐藏的话题（保存后从结果里移除）</div>
               <div class="da-edit-topics">${p.result.topics
                 .map(
                   (t, i) =>
                     `<label><input type="checkbox" data-role="edit-hide" data-index="${i}" /> ${escapeHtml(
                       t.entity,
                     )}</label>`,
                 )
                 .join('')}</div>`
            : ''
        }
        <div class="da-actions">
          <button class="da-action" data-action="edit-save">保存</button>
          <button class="da-action ghost" data-action="edit-cancel">取消</button>
        </div>
      </div>`
    : '';

  // 追问：常驻在结果区底部（sticky），滚到哪都能随手问；收起后变成一条窄条
  const followupBlock = p.followupEnabled === false
    ? ''
    : `<div class="da-followup-bar" data-role="followup">
        <button class="da-followup-toggle" data-action="followup-toggle" data-role="followup-toggle" title="展开/收起追问">
          <span>💬 追问</span><span class="da-followup-hint" data-role="followup-hint">有疑问？来问我！</span>
          <span class="da-followup-chevron" aria-hidden="true">▲</span>
        </button>
        <div class="da-followup-panel" data-role="followup-panel">
          <textarea class="da-followup-q" data-role="followup-q" rows="2" placeholder="问这楼里的任何事，比如：第 812 楼说的那件事前因是什么？"></textarea>
          <div class="da-followup-row">
            <label class="hint"><input type="checkbox" data-role="followup-cross" /> 同时查相关历史帖</label>
            <span style="flex: 1"></span>
            <button class="da-action ghost" data-action="followup-stop" data-role="followup-stop" style="display: none">停止</button>
            <button class="da-action" data-action="followup-send">追问</button>
          </div>
          <div class="da-followup-status" data-role="followup-status"></div>
          <div class="da-followup-error" data-role="followup-error" style="display: none"></div>
          <div class="da-followup-answer" data-role="followup-answer"></div>
        </div>
      </div>`;

  const saved = p.followups ?? [];
  const savedFollowupsBlock =
    saved.length > 0
      ? `<details class="da-fold" data-role="saved-followups">
           <summary class="da-fold-summary">💬 问过的问题（${saved.length}）
             <span class="da-muted">· 点开查看</span>
           </summary>
           <div class="da-fold-body">${saved
             .map(
               (f) => `<div class="da-saved-followup">
                 <div class="da-saved-q">Q：${escapeHtml(f.q)}</div>
                 <div class="da-saved-a">${escapeHtml(f.a.length > 600 ? `${f.a.slice(0, 600)}…` : f.a)}</div>
               </div>`,
             )
             .join('')}</div>
         </details>`
      : '';

  const hidden = p.hiddenTopics ?? [];
  const hiddenTopicsBlock =
    hidden.length > 0
      ? `<div class="da-hidden-topics" data-role="hidden-topics">
           <span class="da-muted">已隐藏 ${hidden.length} 个话题</span>
           <button class="da-mini" data-action="restore-topics">恢复全部</button>
         </div>`
      : '';

  const stanceBlock = stanceSection(
    p.result.stances ?? [],
    p.result.opinionClusters ?? [],
    jumps,
  );

  const hot = p.result.hotComments.length
    ? `<div class="da-section-title">值得单看</div>${p.result.hotComments
        .map(
          (h) => `<div class="da-comment">
            <button class="da-cite" data-action="cite" data-id="${escapeHtml(h.commentId)}">#${h.floor}</button>
            <span>${escapeHtml(stripLongIds(h.why || ''))}</span>
          </div>`,
        )
        .join('')}`
    : '';

  const highlights = p.result.highlights.length
    ? `<div class="da-section-title">名场面</div>${p.result.highlights
        .map(
          (h) => `<div class="da-quote">${escapeHtml(h.quote)}
            <button class="da-cite" data-action="cite" data-id="${escapeHtml(h.commentId)}">查看 #${jumps.get(h.commentId) ?? ''}</button>
          </div>`,
        )
        .join('')}`
    : '';

  const topLiked = p.topLiked && p.topLiked.length > 0
    ? `<div class="da-section-title">楼内最高赞 Top${p.topLiked.length}</div>` +
      p.topLiked
        .map(
          (c) =>
            `<div class="da-comment da-top-liked">
               <div class="da-top-liked-head">
                 <span class="da-chip">👍 ${c.likes}</span>
                 <button class="da-cite" data-action="cite" data-floor="${c.floor}" title="看原文">#${c.floor}</button>
                 <span class="da-muted">${escapeHtml(c.authorName)}</span>
               </div>
               <div class="da-top-liked-text">${escapeHtml(stripLongIds(c.text.slice(0, 180)))}</div>
             </div>`,
        )
        .join('')
    : p.stats.likesSum > 0
      ? '<div class="da-section-title">楼内最高赞</div><div class="da-muted">这条记录来自旧版本，当时没存高赞快照；重新分析一次就会出现。</div>'
      : '<div class="da-section-title">楼内最高赞</div><div class="da-muted">这个楼还没有人点过赞，没有可排的楼层。</div>';

  // 代号对照通常十几二十条、而且反复看很重复：默认折叠，点开才展示。
  const aliasSection =
    p.aliases && p.aliases.groups.length > 0
      ? `<details class="da-fold" data-role="alias-fold">
           <summary class="da-fold-summary">代号对照（${p.aliases.groups.length}）
             <span class="da-muted">· 点开查看</span>
           </summary>
           <div class="da-fold-body">
             ${p.aliases.groups
               .map(
                 (g) =>
                   `<div class="da-comment"><strong>${escapeHtml(g.canonical)}</strong> ← ${escapeHtml(
                     g.aliases.join('、'),
                   )}</div>`,
               )
               .join('')}
           </div>
         </details>`
      : '';

  // caveats 常常是一大段"楼里没有定论的问题"：默认折叠，标题只显示条数
  const caveats = p.result.caveats.length
    ? `<details class="da-fold" data-role="caveat-fold">
         <summary class="da-fold-summary">⚠️ 未定论的 ${p.result.caveats.length} 个问题
           <span class="da-muted">· 点开查看</span>
         </summary>
         <div class="da-fold-body">
           <div class="da-caveat">${p.result.caveats.map((c) => escapeHtml(stripLongIds(c))).join('；')}</div>
         </div>
       </details>`
    : '';

  const warnings = p.warnings.length
    ? `<div class="da-warn">${p.warnings.slice(0, 4).map((w) => escapeHtml(w)).join('<br>')}</div>`
    : '';

  // 「本次使用」：批量/切换供应商之后，用户能一眼确认这一份是哪个端点跑的
  const providerChip =
    p.provider && p.provider.model
      ? `<span class="da-chip da-chip-provider" title="本次分析使用的供应商 / 模型">🧠 ${escapeHtml(
          p.provider.label || p.provider.id,
        )} / ${escapeHtml(p.provider.model)}</span>`
      : '';

  const inc = p.incremental.isIncremental
    ? `<span class="da-chip">增量 +${p.incremental.added} 层</span>`
    : '';

  const postDate = p.postDate
    ? `<span class="da-chip">📅 帖子 ${escapeHtml(p.postDate.slice(0, 10))}</span>`
    : '';

  // 双计数（v2 的「共抓取 N 页 · X 条有效评论（原始 Y 条）」）
  const declared = p.stats.declaredTotal || p.stats.topicCommentsCount;
  const rawNote =
    declared > p.stats.total
      ? ` · 接口声明 ${declared} 层（含已删/不可见）`
      : '';

  const summaryParts = [
    modeLabel,
    `${p.stats.total}层`,
    p.incremental.isIncremental ? `增量+${p.incremental.added}` : '',
    fmtTime(p.analyzedAt).replace(/^\d{4}-/, ''),
  ].filter(Boolean);

  return `
    <div class="da-headline">${escapeHtml(stripLongIds(p.result.headline) || '（无结论）')}</div>
    <details class="da-fold da-meta-fold" data-role="meta-fold">
      <summary class="da-fold-summary">${escapeHtml(summaryParts.join(' · '))}</summary>
      <div class="da-fold-body">
        <div class="da-chips">
          <span class="da-chip">${modeLabel}</span>
          ${providerChip}
          ${inc}
          ${postDate}
          <span class="da-chip">${escapeHtml(fmtTime(p.analyzedAt))}</span>
        </div>
        ${chips(p.stats)}
        ${heatBar(p.stats)}
      </div>
    </details>
    ${savedFollowupsBlock}
    ${hiddenTopicsBlock}
    ${topics}
    ${stanceBlock}
    ${hot}
    ${highlights}
    ${topLiked}
    ${aliasSection}
    ${caveats}
    ${warnings}
    ${followupBlock}
    <div class="da-actions">
      <button class="da-action" data-action="again">重新分析</button>
      <button class="da-action ghost" data-action="copy">复制结论文本</button>
      <button class="da-action ghost" data-action="copy-md" title="带标题/话题/引用楼层的 Markdown，适合发群或贴进笔记">复制 Markdown</button>
      ${editing ? '' : '<button class="da-action ghost" data-action="edit">✏️ 编辑</button>'}
      <button class="da-action ghost" data-action="edit-undo" data-role="undo" style="display: none">撤销编辑</button>
      <button class="da-action ghost" data-action="share-card" title="生成一张 1080 宽的分析卡片 PNG">🖼️ 分享图</button>
      <button class="da-action ghost" data-action="history">历史</button>
      <button class="da-action ghost" data-action="lexicon">📖 词典</button>
    </div>
    ${noteBlock}
    ${editForm}
    <div class="da-foot">结果已存在扩展内部（历史记录），不会自动下载任何文件 · 共 ${p.stats.total} 层有效评论${escapeHtml(rawNote)} · ${p.calls} 次调用 · 输入 ${formatTokens(p.tokens.prompt)} / 输出 ${formatTokens(p.tokens.completion)} tokens${
      // 单价未知就干脆不提钱：一个瞎猜的金额比没有金额更糟
      p.costCny !== undefined ? ` · 约 ${formatCny(p.costCny)}` : ''
    }${p.lexiconSuggestions ? ` · 📖 ${p.lexiconSuggestions} 条词典待确认` : ''}</div>
  `;
}

function runningBody(state: Extract<PanelState, { status: 'running' }>): string {
  const pct = Math.max(3, Math.min(99, state.stage.percent ?? 5));
  const trail = state.trail.slice(-4).reverse();
  return `
    <div class="da-progress-label">${escapeHtml(state.stage.message)}</div>
    <div class="da-bar"><i style="width:${pct}%"></i></div>
    <div class="da-stages">${trail.map((t) => escapeHtml(t)).join('<br>')}</div>
    <div class="da-actions">
      ${
        state.paused
          ? '<button class="da-action" data-action="resume">▶️ 继续</button>'
          : '<button class="da-action ghost" data-action="pause">⏸️ 暂停</button>'
      }
      <button class="da-action ghost" data-action="cancel">⏹️ 中止</button>
    </div>
    <div class="da-caveat">关掉这个小窗、点页面别处、去看历史都不会中断分析（任务在后台跑），只有点「⏹️ 中止」才会停。</div>
    ${state.staleHint ? `<div class="da-caveat">${escapeHtml(state.staleHint)}</div>` : ''}
  `;
}

export function renderBody(state: PanelState): string {
  switch (state.status) {
    case 'idle':
      return `
        <div class="da-idle-actions">
          <button class="da-idle-link" data-action="lexicon">
            <span class="da-idle-title">📖 本组代号词典</span>
            <span class="da-idle-desc">把「🐭 / 三阿哥 → 刘宇宁」这类叫法记下来，分析时自动归一 · <b data-role="lex-count">读取中…</b></span>
          </button>
          <button class="da-idle-link" data-action="history">
            <span class="da-idle-title">📜 历史记录</span>
            <span class="da-idle-desc">分析过的帖子都在这，支持拼音缩写搜索、导出/导入</span>
          </button>
          <button class="da-idle-link" data-action="export-corpus">
            <span class="da-idle-title">📤 导出语料</span>
            <span class="da-idle-desc">把本组帖子导成 JSON，给建词典用</span>
          </button>
          <button class="da-idle-link" data-action="open-onboarding">
            <span class="da-idle-title">📖 教程</span>
            <span class="da-idle-desc">设置页 / 论坛页 / 楼内页各有一套，各在各的页面出现一次 · 随时可重看</span>
          </button>
        </div>
        <div class="da-actions">
          <button class="da-action" data-action="start">🚀 开始分析</button>
        </div>
        <div class="da-muted">分析会把评论发送到你配置的 AI 供应商；点上面任何入口都不会白跑 token。</div>`;
    case 'prompt-history': {
      const when = fmtTime(state.peek.analyzedAt);
      return `
        <div class="da-muted">这个帖子在 ${escapeHtml(when)} 分析过，当时 ${state.peek.total} 层（约 ${Math.max(1, Math.ceil(state.peek.total / 100))} 页）。</div>
        <div class="da-muted" style="font-size:12px">「增量分析」只把新楼层送进模型，省 token 也更快。</div>
        <div class="da-actions">
          <button class="da-action" data-action="again">增量分析（只跑新增）</button>
          <button class="da-action ghost" data-action="view-last">看上次结果</button>
        </div>
      `;
    }
    case 'running':
      return runningBody(state);
    case 'result':
      return resultBody(state.payload, state.editing === true);
    case 'error':
      return `
        <div class="da-error">${escapeHtml(state.message)}</div>
        <div class="da-actions">
          ${state.kind === 'config' ? '<button class="da-action" data-action="open-options">打开设置</button>' : ''}
          <button class="da-action ghost" data-action="again">重试</button>
        </div>
      `;
  }
}

/**
 * 豆瓣小组帖常带「分类名｜」或「分类名 | 」前缀（例如「生活水🍮｜我离不开音综闲聊楼」）。
 * 面板标题栏空间有限，去掉开头的短分类前缀与分隔符，只保留真正的帖子名称。
 */
export function stripCategoryPrefix(title: string): string {
  const trimmed = title.trim();
  const m = trimmed.match(/^([^｜|\n]{1,12}?)\s*[｜|]\s*(.+)$/);
  if (!m) return trimmed;
  const prefix = m[1]!.trim();
  const rest = m[2]!.trim();
  if (!prefix || rest.length < 2) return trimmed;
  if (/[，。！？?!,.;；]/.test(prefix)) return trimmed;
  return rest;
}

export function renderShell(ctx: RenderContext): string {
  const group = ctx.mode === 'group';
  const displayTitle = ctx.mode === 'topic' ? stripCategoryPrefix(ctx.title) : ctx.title;
  const dateMatch = String(ctx.postDate ?? '').match(/^(\d{4}-\d{2}-\d{2})/);
  const date = dateMatch?.[1] ?? '';
  const fullTitle = date ? `${displayTitle} · ${date}` : displayTitle;
  return `
    <button class="da-btn" data-action="toggle" title="${group ? '批量分析本组帖子' : '分析当前帖子 (Ctrl+Shift+A)'}">${
      group ? '🎵 批量分析' : '🤖 AI 分析'
    }</button>
    <section class="da-panel" role="dialog" aria-label="讨论分析">
      <header class="da-head">
        <div class="da-grab" data-role="grab" aria-hidden="true"><span></span></div>
        <div class="da-title" data-role="title" title="${escapeHtml(fullTitle)}"><span class="da-title-text" data-role="title-text">${escapeHtml(displayTitle)}</span><span class="da-title-date" data-role="title-date"${date ? '' : ' hidden'}>${escapeHtml(date)}</span><button class="da-title-close" data-action="minimize" data-role="title-close" title="收起面板" aria-label="收起面板"></button></div>
        <div class="da-head-actions">
          <button class="da-icon wide" data-action="history-back" data-role="history-back" title="返回历史列表" hidden>← 历史</button>
          <button class="da-icon wide" data-action="history" title="历史记录">📜 历史</button>
          <button class="da-icon wide" data-action="lexicon" title="本组代号词典">📖 词典</button>
          <button class="da-icon" data-action="export-corpus" title="导出本组语料（建词典用）">📤</button>
          ${group ? '<button class="da-icon" data-action="digest" title="组内近期汇总（只汇总已有分析，不调用模型）">📅</button>' : ''}
          <button class="da-icon" data-action="thinking" title="思考档位：💤 关闭 / 💡 低 / 🧠 高（越高越准也越贵）">💤</button>
          <button class="da-icon" data-action="dark" title="切换深/浅色">🌙</button>
          <button class="da-icon" data-action="tutorial" title="这一页怎么用（教程）">❓</button>
          <button class="da-icon" data-action="minimize" title="最小化">—</button>
          <button class="da-icon" data-action="close" title="关闭">✕</button>
        </div>
      </header>
      <div class="da-body" data-role="body"></div>
      <div class="da-resize" data-role="resize" title="拖动调整面板大小"></div>
    </section>
  `;
}

/** 引用详情卡片（点击引用时插到 body 顶部） */
/**
 * 引用原文弹层。
 *
 * 之前是插到结果区 afterbegin —— 位置在总结上方，而且会随着滚动跑掉。
 * 改成真正的浮层：固定在面板上，点关闭、点遮罩、按 Esc 都回到原来的结果页，
 * 不改动结果区内容，所以"回到刚才所在位置"是天然成立的。
 */
export function renderCitationCard(ref: CitationRef, topicUrl: string): string {
  const start = Math.floor((ref.floor - 1) / 100) * 100;
  const link = `${topicUrl.split('?')[0]}?start=${start}`;
  const text = ref.text.length > 300 ? `${ref.text.slice(0, 300)}…` : ref.text;
  const inNativeApp =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__);
  return `<div class="da-cite-backdrop" data-role="citation-card">
    <div class="da-cite-card" data-role="cite-card" role="dialog" aria-label="第 ${ref.floor} 层原文">
      <div class="da-cite-head">
        <span class="da-cite-floor">#${ref.floor}</span>
        <span class="da-cite-author">${escapeHtml(ref.authorName || '')}</span>
        <span style="flex: 1"></span>
        <button class="da-icon" data-action="close-cite" title="关闭（Esc）">✕</button>
      </div>
      <div class="da-cite-body">${escapeHtml(text)}</div>
      <div class="da-cite-foot">
        ${
          inNativeApp
            ? ''
            : `<a class="da-mini" href="${escapeHtml(link)}" target="_blank" rel="noreferrer">在豆瓣打开这一页</a>`
        }
        <span style="flex: 1"></span>
        <button class="da-mini" data-action="close-cite">关闭</button>
      </div>
    </div>
  </div>`;
}

export function renderPlainText(p: AnalyzePayload): string {
  const lines: string[] = [];
  lines.push(`《${p.title}》`);
  lines.push(`${p.total} 层 · ${p.stats.authors} 人 · ${fmtTime(p.analyzedAt)}`);
  lines.push('');
  lines.push(p.result.headline);
  for (const t of p.result.topics) {
    lines.push(`- ${t.entity}（${t.hotness}）：${t.description}`);
  }
  if (p.result.highlights.length) {
    lines.push('');
    lines.push('名场面：');
    for (const h of p.result.highlights) lines.push(`「${h.quote}」`);
  }
  return lines.join('\n');
}
