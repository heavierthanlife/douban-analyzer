import type { Comment } from '../shared/types.js';

/**
 * 追问（Q&A）的纯逻辑：本地检索、拼提示词、从回答里认回引用楼层。
 *
 * 为什么单独一层：检索和引用校验是「追问会不会瞎编」的关键，
 * 放在纯函数里才能把边界（空问题、不存在楼层、多帖合并）测干净。
 */

export interface FollowupFloor {
  threadId: string;
  threadTitle: string;
  floor: number;
  authorName: string;
  text: string;
}

/** 从问题里抽检索词：中文 2–4 字片段 + 拉丁词 */
export function queryTerms(question: string): string[] {
  const terms = new Set<string>();
  for (const run of question.match(/[\u4e00-\u9fff]{2,}/g) ?? []) {
    const max = Math.min(4, run.length);
    for (let n = 2; n <= max; n += 1) {
      for (let i = 0; i + n <= run.length; i += 1) terms.add(run.slice(i, i + n));
    }
  }
  for (const token of question.match(/[A-Za-z][A-Za-z0-9]{1,}/g) ?? []) {
    terms.add(token.toLowerCase());
  }
  return [...terms];
}

/** 问题里明确提到的楼层（#812 / 812楼 / 第812层） */
export function mentionedFloors(question: string): number[] {
  const out = new Set<number>();
  for (const m of question.matchAll(/(?:#|第\s*)(\d{1,6})\s*(?:楼|层)?|(\d{1,6})\s*(?:楼|层)/g)) {
    const n = Number(m[1] ?? m[2]);
    if (Number.isFinite(n) && n > 0) out.add(n);
  }
  return [...out];
}

export interface ScoredFloor extends FollowupFloor {
  score: number;
}

/**
 * 本地检索：按问题词命中给楼层打分，取前 limit 条，最后按楼层号排序（方便模型读上下文）。
 * 零模型成本；问题里点名的楼层一定带上。
 */
export function selectFloors(
  comments: Comment[],
  question: string,
  limit: number,
  thread: { id: string; title: string },
): ScoredFloor[] {
  const caps = Math.max(1, limit);
  const terms = queryTerms(question);
  const want = mentionedFloors(question);
  const scored: ScoredFloor[] = comments.map((c) => {
    let score = 0;
    if (want.includes(c.floor)) score += 100;
    for (const t of terms) {
      if (c.text.includes(t)) score += 1;
      else if (c.authorName.includes(t)) score += 1;
    }
    if (c.likes > 0) score += Math.min(2, Math.log2(c.likes + 1));
    return {
      threadId: thread.id,
      threadTitle: thread.title,
      floor: c.floor,
      authorName: c.authorName,
      text: c.text,
      score,
    };
  });

  const picked = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
  if (picked.length === 0) {
    // 什么都没命中：给最近的楼层（"刚才在聊什么"这类问题通常就是问最近的）
    return comments.slice(-Math.min(caps, comments.length)).map((c) => ({
      threadId: thread.id,
      threadTitle: thread.title,
      floor: c.floor,
      authorName: c.authorName,
      text: c.text,
      score: 0,
    }));
  }
  return picked.slice(0, caps).sort((a, b) => a.floor - b.floor);
}

export interface FollowupContext {
  headline?: string;
  topics?: string[];
}

/** 拼追问提示词：只给相关楼层 + 上次结论当背景 */
export function buildFollowupPrompt(input: {
  question: string;
  floors: FollowupFloor[];
  context?: FollowupContext;
  /** 跨帖追问时：topicId → 帖子标题，让模型知道每层出自哪一帖 */
  threadTitles?: Record<string, string>;
}): { system: string; user: string } {
  const system = `你是豆瓣小组讨论的问答助手。

只回答用户的问题，依据是下面给出的楼层原文。

【铁律】
- 只能使用给出的楼层，不要补充外部知识，不要脑补
- 每个事实性结论后面用 #楼层 标注出处（如 #812）
- 楼层里没有答案时明确说「楼里没有提到」，不要猜
- 不要整段复述楼层，一句话概括并给引用
- 输出 Markdown，简洁分点；不要写"综上所述""引发热议"这类空话`;

  const context = input.context?.headline
    ? `上次分析的结论：${input.context.headline}${
        input.context.topics && input.context.topics.length > 0
          ? `\n涉及话题：${input.context.topics.join('、')}`
          : ''
      }\n`
    : '';

  const titles = input.threadTitles ?? {};
  const multi = Object.keys(titles).length > 1;
  const lines = input.floors
    .map((f) => {
      const from = titles[f.threadId] ?? f.threadTitle;
      // 单帖时不必每行都挂标题（会挤占上下文），跨帖才标出处
      return multi && from
        ? `#${f.floor}（出自《${from}》）${f.authorName}: ${f.text}`
        : `#${f.floor} ${f.authorName}: ${f.text}`;
    })
    .join('\n');

  return {
    system,
    user: `${context}相关楼层（共 ${input.floors.length} 层，按相关度挑选）：
${lines || '（没有任何相关楼层）'}

问题：${input.question}`,
  };
}

/** 从回答里认回引用楼层：只认给出的楼层，其余忽略（防止模型编楼层） */
export function extractFloorCitations(
  answer: string,
  floors: FollowupFloor[],
): { floor: number; excerpt: string }[] {
  const available = new Map<number, FollowupFloor>();
  for (const f of floors) if (!available.has(f.floor)) available.set(f.floor, f);
  const seen = new Set<number>();
  const out: { floor: number; excerpt: string }[] = [];
  for (const m of answer.matchAll(/(?:#|第\s*)(\d{1,6})\s*(?:楼|层)?|(\d{1,6})\s*(?:楼|层)/g)) {
    const n = Number(m[1] ?? m[2]);
    if (!Number.isFinite(n) || seen.has(n)) continue;
    const hit = available.get(n);
    if (!hit) continue;
    seen.add(n);
    out.push({ floor: n, excerpt: hit.text.slice(0, 60) });
  }
  return out;
}

/**
 * 跨帖范围：从历史里挑和问题相关的帖。
 * 只按标题/已分析结论匹配（本地索引只有这些），匹配不到就取最近的。
 */
export interface RelatedThreadEntry {
  topicId: string;
  title: string;
  /** 分析结论与实体，用来补足标题里没有的关键词 */
  keywords?: string[];
}

export function pickRelatedThreads(
  entries: RelatedThreadEntry[],
  question: string,
  limit: number,
  excludeTopicId?: string,
): { topicId: string; title: string }[] {
  const terms = queryTerms(question);
  const scored = entries
    .filter((e) => e.topicId !== excludeTopicId)
    .map((e) => {
      const title = e.title.toLowerCase();
      const extra = (e.keywords ?? []).join(' ').toLowerCase();
      let score = 0;
      for (const t of terms) {
        if (title.includes(t)) score += 2; // 标题命中更可信
        else if (extra.includes(t)) score += 1;
      }
      return { ...e, score };
    })
    .filter((e) => e.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, Math.max(0, limit)).map(({ topicId, title }) => ({ topicId, title }));
}
