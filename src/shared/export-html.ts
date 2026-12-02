/**
 * 历史记录的 HTML 导出 / 导入。
 *
 * 设计要点：
 * - 纯字符串拼接，**不碰任何 DOM**：service worker 里也能直接跑。
 * - 人类可读的卡片视图 + 机读的内嵌 JSON（`<script type="application/json" id="history-data">`），
 *   一个文件同时满足「发给别人看」和「再导回来」。
 * - 深色模式靠 `prefers-color-scheme`，不依赖扩展的 darkMode 设置。
 */

import type { AnalysisMode, AnalysisResult, AnalysisTopic, HistoryEntry } from './types.js';
import { escapeHtml } from './text.js';

export interface ExportOptions {
  /** 标题，默认 '豆瓣AI分析助手 · 历史记录' */
  title?: string;
  /** 自动备份样式（footer 文案不同）。默认 false */
  autoBackup?: boolean;
  /** 导出时间，默认 Date.now() */
  now?: number;
}

const DEFAULT_TITLE = '豆瓣AI分析助手 · 历史记录';
const DATA_ID = 'history-data';

const MODE_LABEL: Record<AnalysisMode, string> = {
  chat: '闲聊',
  event: '事件',
  mixed: '混合',
};

const AUTO_BACKUP_PREFIX = 'douban-ai-history/豆瓣AI分析助手-自动备份-';

// ───────────────────────── 格式化 ─────────────────────────

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** 本地时区 YYYY-MM-DD HH:mm */
function formatDateTime(ms: number): string {
  if (!Number.isFinite(ms)) return '未知时间';
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** 本地时区 YYYY-MM-DD */
function formatDate(ms: number): string {
  if (!Number.isFinite(ms)) return '未知日期';
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** 自动备份文件名：`douban-ai-history/豆瓣AI分析助手-自动备份-YYYY-MM-DD.html` */
export function autoBackupFilename(now: number = Date.now()): string {
  return `${AUTO_BACKUP_PREFIX}${formatDate(now)}.html`;
}

// ───────────────────────── 生成 ─────────────────────────

/**
 * JSON 进 `<script>` 前必须把 `</` 换成 `<\/`：
 * HTML 解析器只认 `</script` 作为结束标记，但任何 `</` 都可能是它的前缀，
 * 而 `\/` 在 JSON 字符串里是合法转义，JSON.parse 会还原成 `/`。
 */
function jsonForScript(value: unknown): string {
  return JSON.stringify(value).replace(/<\//g, '<\\/');
}

function renderTopic(topic: AnalysisTopic): string {
  const entity = escapeHtml(topic.entity ?? '');
  const hotness = escapeHtml(topic.hotness ?? '');
  const desc = escapeHtml(topic.description ?? '');
  return `<li class="topic"><div class="topic-head"><span class="entity">${entity}</span><span class="hotness">${hotness}</span></div><p class="desc">${desc}</p></li>`;
}

function renderTopics(topics: AnalysisTopic[]): string {
  if (topics.length === 0) return '<p class="empty">未提取到话题</p>';
  return `<ol class="topics">${topics.map(renderTopic).join('')}</ol>`;
}

function renderCard(entry: HistoryEntry): string {
  const result: AnalysisResult = entry.result;
  const topics = result.topics ?? [];
  const hotComments = result.hotComments ?? [];
  const highlights = result.highlights ?? [];
  const caveats = result.caveats ?? [];
  const modeLabel = MODE_LABEL[result.mode] ?? '未知';

  const title = escapeHtml(entry.title ?? '');
  const heading = entry.url
    ? `<a href="${escapeHtml(entry.url)}" target="_blank" rel="noreferrer noopener">${title}</a>`
    : title;

  const group = entry.groupName ? ` · 小组：${escapeHtml(entry.groupName)}` : '';
  const model = entry.provider?.model ? ` · 模型：${escapeHtml(entry.provider.model)}` : '';

  const hotHtml =
    hotComments.length === 0
      ? ''
      : `<h3>高赞评论</h3><ul class="plain">${hotComments
          .map(
            (c) =>
              `<li><span class="floor">#${escapeHtml(String(c.floor))}</span>${escapeHtml(c.why ?? '')}</li>`,
          )
          .join('')}</ul>`;

  const highlightHtml =
    highlights.length === 0
      ? ''
      : `<h3>名场面</h3><ul class="plain highlights">${highlights
          .map(
            (h) =>
              `<li><span class="label">${escapeHtml(h.label ?? '')}</span><blockquote>${escapeHtml(h.quote ?? '')}</blockquote></li>`,
          )
          .join('')}</ul>`;

  const caveatHtml =
    caveats.length === 0
      ? ''
      : `<h3>注意事项</h3><ul class="plain caveats">${caveats
          .map((c) => `<li>${escapeHtml(c ?? '')}</li>`)
          .join('')}</ul>`;

  return [
    '<article class="card">',
    `<h2>${heading}</h2>`,
    '<div class="badges">',
    `<span class="badge">${escapeHtml(modeLabel)}</span>`,
    `<span class="badge floors">${entry.total ?? 0} 层</span>`,
    `<span class="badge topics">${topics.length} 个话题</span>`,
    '</div>',
    `<p class="meta-row">分析时间 ${escapeHtml(formatDateTime(entry.analyzedAt))}${group}${model}</p>`,
    `<p class="headline">${escapeHtml(result.headline ?? '')}</p>`,
    '<h3>话题</h3>',
    renderTopics(topics),
    hotHtml,
    highlightHtml,
    caveatHtml,
    '</article>',
  ]
    .filter((line) => line !== '')
    .join('\n');
}

const STYLE = `
:root { color-scheme: light dark; }
* { box-sizing: border-box; }
body {
  margin: 0;
  padding: 24px 16px 48px;
  background: #f5f5f5;
  color: #1f2328;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC",
    "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  line-height: 1.6;
}
.page { max-width: 860px; margin: 0 auto; }
.page-head h1 { font-size: 22px; margin: 0 0 6px; }
.page-head .meta { margin: 0 0 20px; color: #6b7280; font-size: 13px; }
.card {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 18px 20px;
  margin: 0 0 16px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, .04);
}
.card h2 { font-size: 17px; margin: 0 0 10px; }
.card h2 a { color: inherit; text-decoration: none; }
.card h2 a:hover { text-decoration: underline; }
.badges { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 10px; }
.badge {
  display: inline-block;
  font-size: 12px;
  line-height: 1;
  padding: 5px 9px;
  border-radius: 999px;
  background: #eef2ff;
  color: #3742b0;
}
.badge.floors { background: #ecfdf5; color: #047857; }
.badge.topics { background: #fff7ed; color: #b45309; }
.meta-row { font-size: 13px; color: #6b7280; margin: 0 0 12px; }
.headline {
  margin: 0 0 14px;
  padding: 10px 14px;
  border-left: 3px solid #6366f1;
  background: #f8fafc;
  border-radius: 0 8px 8px 0;
  white-space: pre-wrap;
}
h3 { font-size: 14px; margin: 16px 0 8px; }
.topics { margin: 0; padding-left: 22px; }
.topic { margin: 0 0 10px; }
.topic-head { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.entity { font-weight: 600; }
.hotness { font-size: 13px; }
.desc { margin: 2px 0 0; font-size: 14px; }
ul.plain { margin: 0; padding-left: 20px; font-size: 14px; }
ul.plain li { margin: 0 0 6px; }
.floor { color: #6b7280; margin-right: 6px; }
.label { display: inline-block; font-size: 12px; color: #6b7280; margin-right: 6px; }
blockquote {
  margin: 4px 0 0;
  padding: 6px 10px;
  background: #f8fafc;
  border-radius: 6px;
  font-size: 14px;
  white-space: pre-wrap;
}
.caveats { color: #92400e; }
.empty { color: #6b7280; font-size: 14px; }
.page-foot { color: #6b7280; font-size: 12px; margin-top: 24px; text-align: center; }
@media (prefers-color-scheme: dark) {
  body { background: #121212; color: #e5e7eb; }
  .page-head .meta, .meta-row, .page-foot, .floor, .label, .empty { color: #9ca3af; }
  .card { background: #1e1e1e; border-color: #333; box-shadow: none; }
  .badge { background: #2a2f4a; color: #c7d2fe; }
  .badge.floors { background: #123227; color: #6ee7b7; }
  .badge.topics { background: #3a2a12; color: #fdba74; }
  .headline { background: #171a1f; border-left-color: #818cf8; }
  blockquote { background: #171a1f; }
  .caveats { color: #fbbf24; }
}
`;

/** 生成人类可读 + 可回导的 HTML：卡片式布局、深色模式自适应、内嵌 JSON */
export function buildHistoryHtml(entries: HistoryEntry[], opts: ExportOptions = {}): string {
  const title = opts.title ?? DEFAULT_TITLE;
  const now = opts.now ?? Date.now();
  const autoBackup = opts.autoBackup === true;
  const safeTitle = escapeHtml(title);
  const exportedAt = escapeHtml(formatDateTime(now));

  const cards = entries.map(renderCard).join('\n');
  const content = entries.length === 0 ? '<p class="empty">暂无历史记录</p>' : cards;
  const footNote = autoBackup
    ? `本文件由「豆瓣AI分析助手」每日自动备份生成于 ${exportedAt}，可直接重新导入扩展。`
    : `本文件由「豆瓣AI分析助手」导出于 ${exportedAt}，可直接重新导入扩展。`;

  return [
    '<!DOCTYPE html>',
    '<html lang="zh-CN">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${safeTitle}</title>`,
    `<style>${STYLE}</style>`,
    '</head>',
    '<body>',
    '<div class="page">',
    '<header class="page-head">',
    `<h1>${safeTitle}</h1>`,
    `<p class="meta">共 ${entries.length} 条 · 导出时间 ${exportedAt}</p>`,
    '</header>',
    '<main>',
    content,
    '</main>',
    `<footer class="page-foot">${footNote}</footer>`,
    '</div>',
    `<script type="application/json" id="${DATA_ID}">${jsonForScript(entries)}</script>`,
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

// ───────────────────────── 解析 ─────────────────────────

function attrValue(attrs: string, name: string): string | null {
  const re = new RegExp(
    `(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`,
    'i',
  );
  const match = attrs.match(re);
  if (!match) return null;
  return match[1] ?? match[2] ?? match[3] ?? '';
}

/**
 * 找到内嵌数据。属性顺序、引号风格、`type` 是否写都不影响，
 * 只认 `id="history-data"`，所以手工改过的文件也能回导。
 */
function findHistoryScript(html: string): string | null {
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    const attrs = match[1] ?? '';
    const body = match[2] ?? '';
    if (attrValue(attrs, 'id') === DATA_ID) return body;
  }
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isHistoryEntry(value: unknown): value is HistoryEntry {
  if (!isRecord(value)) return false;
  return typeof value['topicId'] === 'string' && typeof value['analyzedAt'] === 'number';
}

/** 从 HTML 里取回内嵌 JSON；找不到/解析失败抛中文 Error */
export function parseHistoryHtml(text: string): HistoryEntry[] {
  const source = text.replace(/^\uFEFF/, '');
  const raw = findHistoryScript(source);
  if (raw === null) {
    throw new Error('文件格式不正确：没有找到历史数据');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.trim());
  } catch {
    throw new Error('文件格式不正确：无法解析内嵌的历史数据');
  }

  if (!Array.isArray(parsed)) {
    throw new Error('文件里没有有效的历史记录');
  }

  const entries = parsed.filter(isHistoryEntry);
  if (entries.length === 0) {
    throw new Error('文件里没有有效的历史记录');
  }
  return entries;
}
