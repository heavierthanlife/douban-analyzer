import type { MarkdownSource } from './export-markdown.js';

/**
 * 分享图：把一次分析结果排版成一张 1080 宽的卡片。
 *
 * 布局是纯函数（可单测），canvas 绘制在 ui 层。这样 jsdom 里也能验证
 * 「换行/高度/内容顺序」，不用真画图。
 */

export interface CardOptions {
  width?: number;
  padding?: number;
}

export interface CardBlock {
  text: string;
  x: number;
  y: number;
  size: number;
  weight: number;
  color: string;
}

export interface CardLayout {
  width: number;
  height: number;
  blocks: CardBlock[];
}

export const CARD_FONT_STACK =
  '"PingFang SC", "Microsoft YaHei", system-ui, -apple-system, sans-serif';

const COLOR_TITLE = '#111827';
const COLOR_TEXT = '#1f2937';
const COLOR_MUTED = '#6b7280';
const COLOR_SECTION = '#111827';
const COLOR_FOOT = '#9ca3af';
const COLOR_QUOTE = '#4b5563';

/** 粗估文本宽度：中文按 1 字宽，拉丁按 0.56，emoji 略宽 */
export function estimateTextWidth(text: string, size: number): number {
  let width = 0;
  for (const ch of text) {
    if (/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch)) width += size;
    else if (/\p{Extended_Pictographic}/u.test(ch)) width += size * 1.15;
    else width += size * 0.56;
  }
  return width;
}

/** 按估算宽度贪心折行；空串返回一个空行，保证调用方不用特判 */
export function wrapByWidth(text: string, maxWidth: number, size: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const ch of text) {
    const next = line + ch;
    if (line && estimateTextWidth(next, size) > maxWidth) {
      out.push(line);
      line = ch;
    } else {
      line = next;
    }
  }
  if (line) out.push(line);
  return out.length > 0 ? out : [''];
}

/** 生成卡片布局（纯函数） */
export function buildShareCard(source: MarkdownSource, opts: CardOptions = {}): CardLayout {
  const width = Math.min(1600, Math.max(720, Math.round(opts.width ?? 1080)));
  const pad = Math.max(24, Math.min(120, Math.round(opts.padding ?? 56)));
  const inner = width - pad * 2;
  const blocks: CardBlock[] = [];
  let y = pad;

  function push(text: string, size: number, weight: number, color: string, gapBefore = 0): void {
    if (!text) return;
    y += gapBefore;
    for (const line of wrapByWidth(text, inner, size)) {
      y += Math.round(size * 1.45);
      blocks.push({ text: line, x: pad, y, size, weight, color });
    }
  }

  const total = source.stats?.total ?? 0;
  const likes = source.stats?.likesSum ?? 0;
  const date = source.analyzedAt
    ? new Date(source.analyzedAt).toISOString().slice(0, 10)
    : '';
  const provider = source.provider?.model
    ? `${source.provider.label || source.provider.id} / ${source.provider.model}`
    : '';

  push(source.title || '豆瓣小组讨论', 46, 700, COLOR_TITLE);
  const meta = [
    total > 0 ? `${total} 层有效评论` : '',
    likes > 0 ? `👍 ${likes}` : '',
    provider,
    date,
  ]
    .filter(Boolean)
    .join(' · ');
  push(meta, 22, 400, COLOR_MUTED, 14);

  push(source.result.headline || '', 34, 600, COLOR_TEXT, 26);

  const citations = source.citations ?? [];
  const topics = (source.result.topics ?? []).slice(0, 4);
  if (topics.length > 0) {
    push(`热议话题（${source.result.topics.length}）`, 26, 700, COLOR_SECTION, 30);
    for (const t of topics) {
      push(`${t.hotness ?? ''} ${t.entity}`.trim(), 28, 600, COLOR_TEXT, 18);
      push(t.description ?? '', 22, 400, COLOR_MUTED, 2);
      // 带一句原文：卡片比纯摘要更有说服力（引用必须是真实楼层）
      const quoted = citations.find((c) => (t.citations ?? []).includes(c.id));
      const raw = quoted?.text ? quoted.text.replace(/\s+/g, ' ').trim() : '';
      if (raw) {
        const excerpt = raw.length > 60 ? `${raw.slice(0, 60)}…` : raw;
        push(`「${excerpt}」`, 20, 400, COLOR_QUOTE, 3);
      }
    }
  }

  const stances = (source.result.stances ?? []).slice(0, 3);
  if (stances.length > 0) {
    push('立场分布', 26, 700, COLOR_SECTION, 30);
    for (const s of stances) {
      const pct = Math.round(s.share ?? 0);
      const side = s.side === 'pro' ? '支持' : s.side === 'con' ? '反对' : '混合';
      push(`${side} · ${s.label}${pct > 0 ? `（${pct}%）` : ''}`, 26, 600, COLOR_TEXT, 14);
      const point = s.points?.[0]?.claim;
      if (point) push(point, 21, 400, COLOR_MUTED, 2);
    }
  }

  push(
    `由「豆瓣AI分析助手」生成${source.url ? ` · ${source.url.replace(/^https?:\/\//, '').slice(0, 60)}` : ''}`,
    18,
    400,
    COLOR_FOOT,
    28,
  );

  return { width, height: y + pad, blocks };
}
