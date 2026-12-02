import type { AnalysisResult } from '../shared/types.js';

/**
 * 组内「近期汇总」：把一段时间里已经分析过的帖子聚合成一份 Markdown。
 *
 * 关键约束：**不调用模型**。所有内容都来自历史里已有的分析结果，
 * 所以它便宜、可离线、也不会因为一次汇总把当月额度烧掉。
 */

export interface DigestEntry {
  topicId: string;
  title: string;
  url?: string;
  analyzedAt: number;
  total: number;
  likes?: number;
  result: Pick<AnalysisResult, 'headline' | 'topics' | 'caveats' | 'opinionClusters'>;
}

export interface DigestOptions {
  /** 时间窗（天），默认 7，夹在 1–90 */
  days?: number;
  /** 最多聚合多少帖，默认 20，夹在 1–100 */
  limit?: number;
  /** 组里一共有多少帖（接口能拿到时传，用来提示"还有几帖没分析"） */
  groupTotal?: number;
  now?: number;
}

export interface DigestTopic {
  entity: string;
  posts: number;
}

export interface DigestCluster {
  label: string;
  posts: number;
}

export interface GroupDigest {
  markdown: string;
  posts: number;
  floors: number;
  likes: number;
  from: number;
  to: number;
  topics: DigestTopic[];
  clusters: DigestCluster[];
  /** 组里还没被汇总的帖子数（拿不到组帖列表时为 0） */
  missing: number;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function fmtDay(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function inline(text: string): string {
  return (text ?? '').replace(/\s+/g, ' ').trim();
}

export function buildGroupDigest(
  groupName: string,
  entries: DigestEntry[],
  opts: DigestOptions = {},
): GroupDigest {
  const now = opts.now ?? Date.now();
  const days = Math.max(1, Math.min(90, opts.days ?? 7));
  const limit = Math.max(1, Math.min(100, opts.limit ?? 20));
  const from = now - days * 86_400_000;
  const groupTotal = Math.max(0, Math.round(opts.groupTotal ?? 0));

  // 「最近 N 帖」= limit 优先：只按分析时间取最近的 N 帖，不再受时间窗卡
  const useLimitOnly = (opts.limit ?? 0) > 0;
  const inWindow = entries
    .filter(
      (e) =>
        Number.isFinite(e.analyzedAt) &&
        e.analyzedAt <= now &&
        (useLimitOnly || e.analyzedAt >= from),
    )
    .sort((a, b) => b.analyzedAt - a.analyzedAt);
  const picked = inWindow.slice(0, limit);

  const floors = picked.reduce((n, e) => n + (e.total || 0), 0);
  const likes = picked.reduce((n, e) => n + (e.likes ?? 0), 0);

  // 话题热度：一个帖子里同一 entity 只算一次
  const topicMap = new Map<string, number>();
  for (const e of picked) {
    const seen = new Set<string>();
    for (const t of e.result.topics ?? []) {
      const entity = inline(t.entity);
      if (!entity || seen.has(entity)) continue;
      seen.add(entity);
      topicMap.set(entity, (topicMap.get(entity) ?? 0) + 1);
    }
  }
  const topics = [...topicMap.entries()]
    .map(([entity, posts]) => ({ entity, posts }))
    .sort((a, b) => b.posts - a.posts || a.entity.localeCompare(b.entity, 'zh'))
    .slice(0, 12);

  // 争议焦点：跨帖出现过的观点簇标签
  const clusterMap = new Map<string, number>();
  for (const e of picked) {
    const seen = new Set<string>();
    for (const c of e.result.opinionClusters ?? []) {
      const label = inline(c.label);
      if (!label || seen.has(label)) continue;
      seen.add(label);
      clusterMap.set(label, (clusterMap.get(label) ?? 0) + 1);
    }
  }
  const clusters = [...clusterMap.entries()]
    .map(([label, posts]) => ({ label, posts }))
    .filter((c) => c.posts >= 2)
    .sort((a, b) => b.posts - a.posts || a.label.localeCompare(b.label, 'zh'))
    .slice(0, 8);

  const lines: string[] = [];
  lines.push(`# 「${inline(groupName) || '本组'}」最近 ${days} 天汇总`, '');
  if (picked.length === 0) {
    lines.push(`> 这 ${days} 天里没有分析过的帖子。`, '');
    lines.push('先去帖子页分析几篇，汇总才会有内容；这里不会重新跑模型，只汇总已有的分析结果。');
    lines.push('', '---', '由「豆瓣AI分析助手」生成（不调用模型，仅汇总已有分析）');
    return {
      markdown: lines.join('\n'),
      posts: 0,
      floors: 0,
      likes: 0,
      from,
      to: now,
      topics: [],
      clusters: [],
      missing: groupTotal,
    };
  }

  lines.push(
    `> 覆盖 ${picked.length} 个帖子 · ${floors} 层 · ${likes > 0 ? `👍 ${likes} · ` : ''}${fmtDay(
      picked[picked.length - 1]?.analyzedAt ?? from,
    )} ~ ${fmtDay(picked[0]?.analyzedAt ?? now)}`,
    '',
  );

  // 缺口：组里还有很多帖没分析时，明确说出来，别让汇总看起来"这就是全组"
  if (groupTotal > 0 && groupTotal > picked.length) {
    const missing = groupTotal - picked.length;
    lines.push(
      `> ⚠️ 本组共 ${groupTotal} 帖，这里只汇总了已分析的 ${picked.length} 帖，还有 ${missing} 帖没分析（去帖子页分析后重跑这份汇总）。`,
      '',
    );
  }

  if (topics.length > 0) {
    lines.push(`## 热门话题`, '');
    for (const t of topics) lines.push(`- ${t.entity}（${t.posts} 帖）`);
    lines.push('');
  }

  lines.push('## 帖子速览', '');
  for (const e of picked) {
    const meta = [e.total ? `${e.total} 层` : '', e.likes ? `👍 ${e.likes}` : ''].filter(Boolean).join(' · ');
    lines.push(`- **${inline(e.title) || '（无标题）'}**${meta ? `（${meta}）` : ''}`);
    const headline = inline(e.result.headline ?? '');
    if (headline) lines.push(`  ${headline}`);
  }
  lines.push('');

  if (clusters.length > 0) {
    lines.push('## 争议焦点', '');
    for (const c of clusters) lines.push(`- ${c.label}（${c.posts} 帖）`);
    lines.push('');
  }

  const caveats: string[] = [];
  const seenCaveat = new Set<string>();
  for (const e of picked) {
    for (const c of e.result.caveats ?? []) {
      const text = inline(c);
      if (!text || seenCaveat.has(text)) continue;
      seenCaveat.add(text);
      caveats.push(text);
      if (caveats.length >= 8) break;
    }
    if (caveats.length >= 8) break;
  }
  if (caveats.length > 0) {
    lines.push('## 未定论的问题', '');
    for (const c of caveats) lines.push(`- ${c}`);
    lines.push('');
  }

  lines.push('---', '由「豆瓣AI分析助手」生成（不调用模型，仅汇总已有分析）');

  const missing = groupTotal > picked.length ? groupTotal - picked.length : 0;
  return {
    markdown: lines.join('\n') + '\n',
    posts: picked.length,
    floors,
    likes,
    from,
    to: now,
    topics,
    clusters,
    missing,
  };
}
