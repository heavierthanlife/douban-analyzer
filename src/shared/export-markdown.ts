import type { AliasGroup, AnalysisResult, Stats } from './types.js';

/**
 * 把一次分析结果序列化成 Markdown。
 *
 * 为什么要单独一个模块：面板的「复制」、组内周报（P5）、分享图（P7）都要同一份
 * 结构化文本，各写一遍迟早不一致。这里只做纯文本转换、不碰 DOM，方便单测。
 */

export interface MarkdownCitation {
  id: string;
  floor: number;
  /** 原文片段（分享图会引一句；Markdown 导出不需要） */
  text?: string;
}

export interface MarkdownSource {
  title: string;
  url: string;
  result: AnalysisResult;
  stats: Stats;
  citations?: MarkdownCitation[];
  aliases?: { groups: AliasGroup[] };
  topLiked?: { floor: number; authorName: string; text: string; likes: number }[];
  analyzedAt?: number;
  postDate?: string;
  provider?: { id: string; model: string; label?: string };
  warnings?: string[];
}

const SENTIMENT_LABEL: Record<string, string> = {
  pos: '正面',
  neg: '负面',
  neutral: '中性',
  mixed: '有争议',
};

const SIDE_LABEL: Record<string, string> = { pro: '支持', con: '反对', mixed: '混合' };

/** 单行化：换行和连续空白压成一个空格，避免把 Markdown 结构冲坏 */
export function inline(text: string | undefined | null): string {
  return (text ?? '').replace(/\s+/g, ' ').trim();
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function fmtTime(ms?: number): string {
  if (!ms || !Number.isFinite(ms)) return '';
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(
    d.getMinutes(),
  )}`;
}

/** 把 commentId 列表换成可读的楼层号（引用必须能对上原文） */
function floorsOf(ids: string[], floors: Map<string, number>): string {
  const out: string[] = [];
  for (const id of ids) {
    const floor = floors.get(id);
    if (floor !== undefined && !out.includes(`#${floor}`)) out.push(`#${floor}`);
  }
  return out.join('、');
}

/**
 * 生成 Markdown。空段落直接不输出——宁可少一节，也不要出现只有标题没有内容的空洞。
 */
export function resultToMarkdown(source: MarkdownSource): string {
  const { result, stats } = source;
  const floors = new Map((source.citations ?? []).map((c) => [c.id, c.floor]));
  const lines: string[] = [];

  lines.push(`# ${inline(source.title) || '（无标题）'}`, '');

  const meta: string[] = [];
  if (source.url) meta.push(inline(source.url));
  meta.push(`${stats.total} 层有效评论`);
  if (stats.authors > 0) meta.push(`${stats.authors} 人参与`);
  if (stats.likesSum > 0) meta.push(`👍 ${stats.likesSum}`);
  if (source.postDate) meta.push(`帖子 ${inline(source.postDate).slice(0, 10)}`);
  if (source.analyzedAt) meta.push(`分析于 ${fmtTime(source.analyzedAt)}`);
  if (source.provider?.model) {
    meta.push(`本次使用 ${inline(source.provider.label || source.provider.id)} / ${inline(source.provider.model)}`);
  }
  lines.push(`> ${meta.filter(Boolean).join(' · ')}`, '');

  if (inline(result.headline)) {
    lines.push('## 总结', '', inline(result.headline), '');
  }

  if (result.topics.length > 0) {
    lines.push(`## 热议话题（${result.topics.length}）`, '');
    result.topics.forEach((t, i) => {
      const sentiment = SENTIMENT_LABEL[t.sentiment] ?? t.sentiment;
      const head = [`${i + 1}. **${inline(t.entity)}**`, inline(t.hotness), sentiment]
        .filter(Boolean)
        .join(' · ');
      lines.push(head);
      if (inline(t.description)) lines.push(`   ${inline(t.description)}`);
      const cited = floorsOf(t.citations, floors);
      if (cited) lines.push(`   引用：${cited}`);
    });
    lines.push('');
  }

  const stances = result.stances ?? [];
  if (stances.length > 0) {
    lines.push('## 立场分布', '');
    for (const s of stances) {
      const pct = Math.round(s.share ?? 0);
      lines.push(`- **${SIDE_LABEL[s.side] ?? s.side} · ${inline(s.label)}**${pct > 0 ? `（${pct}%）` : ''}`);
      for (const p of s.points) {
        const cited = floorsOf(p.citations, floors);
        lines.push(`  - ${inline(p.claim)}${cited ? `（${cited}）` : ''}`);
      }
    }
    lines.push('');
  }

  const clusters = result.opinionClusters ?? [];
  if (clusters.length > 0) {
    lines.push('## 观点聚类', '');
    for (const c of clusters) {
      const cited = floorsOf(c.citations, floors);
      lines.push(
        `- **${SIDE_LABEL[c.side] ?? c.side} · ${inline(c.label)}**：${inline(c.summary)}${
          cited ? `（${cited}）` : ''
        }`,
      );
    }
    lines.push('');
  }

  if (result.hotComments.length > 0) {
    lines.push('## 值得单看', '');
    for (const h of result.hotComments) {
      lines.push(`- #${h.floor} ${inline(h.why)}`);
    }
    lines.push('');
  }

  if (result.highlights.length > 0) {
    lines.push('## 名场面', '');
    for (const h of result.highlights) {
      const floor = floors.get(h.commentId);
      const tail = floor !== undefined ? ` — #${floor}` : '';
      lines.push(`- 「${inline(h.quote)}」${tail}`);
    }
    lines.push('');
  }

  const topLiked = source.topLiked ?? [];
  if (topLiked.length > 0) {
    lines.push(`## 楼内最高赞 Top${topLiked.length}`, '');
    for (const c of topLiked) {
      lines.push(`- 👍 ${c.likes} · #${c.floor} · ${inline(c.authorName)}：${inline(c.text)}`);
    }
    lines.push('');
  }

  const aliasGroups = source.aliases?.groups ?? [];
  if (aliasGroups.length > 0) {
    lines.push('## 代号对照', '');
    for (const g of aliasGroups) {
      lines.push(`- ${inline(g.canonical)} ← ${inline(g.aliases.join('、'))}`);
    }
    lines.push('');
  }

  if (result.caveats.length > 0) {
    lines.push('## 未定论的问题', '');
    for (const c of result.caveats) lines.push(`- ${inline(c)}`);
    lines.push('');
  }

  if (source.warnings && source.warnings.length > 0) {
    lines.push('## 提示', '');
    for (const w of source.warnings) lines.push(`- ${inline(w)}`);
    lines.push('');
  }

  lines.push('---', '由「豆瓣AI分析助手」生成');
  // 连续空行最多留一行，避免复制出来一大段空白
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}
