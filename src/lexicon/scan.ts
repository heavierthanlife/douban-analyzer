import type { AliasEntry, Comment, GroupLexicon } from '../shared/types.js';
import { confirmedEntries } from './store.js';

/**
 * 词典 → prompt 注入。
 *
 * 两个原则：
 *  1. **只注入本楼真的出现过的条目**。词典涨到几百条时，注入成本仍然恒定
 *  2. 注入的是"词表"，不是改写正文 —— 引用校验要靠原文子串
 */

export interface LexiconHit {
  canonical: string;
  kind: 'person' | 'show' | 'jargon';
  meaning?: string;
  aliases: string[];
  /** 本楼实际出现的叫法 */
  matched: string[];
  /** 该条目在本楼被提及的总次数 */
  count: number;
}

/** 注入上限：超过就被截断，按命中次数排序 */
export const MAX_GLOSSARY_CHARS = 3_000;
export const MAX_HIT_ENTRIES = 40;

function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  let count = 0;
  let index = haystack.indexOf(needle);
  while (index >= 0) {
    count += 1;
    index = haystack.indexOf(needle, index + needle.length);
  }
  return count;
}

/**
 * 扫一遍评论，找出词典里命中的条目。
 * 只看 confirmed 且未归档的条目——suggested 绝不能影响分析结果。
 */
export function scanLexicon(lexicon: GroupLexicon | null, comments: Comment[]): LexiconHit[] {
  if (!lexicon || comments.length === 0) return [];
  const entries = confirmedEntries(lexicon);
  if (entries.length === 0) return [];

  const joined = comments.map((c) => c.text).join('\n');
  const hits: LexiconHit[] = [];

  for (const entry of entries) {
    const matched: string[] = [];
    let count = 0;
    const terms = [entry.canonical, ...entry.aliases];
    for (const term of terms) {
      const n = countOccurrences(joined, term);
      if (n > 0) {
        matched.push(term);
        count += n;
      }
    }
    // 只命中正式名、没有任何别名出现时也算命中，但优先级靠后
    if (matched.length === 0) continue;
    hits.push({
      canonical: entry.canonical,
      kind: entry.kind,
      meaning: entry.meaning,
      aliases: entry.aliases,
      matched,
      count,
    });
  }

  return hits.sort((a, b) => b.count - a.count).slice(0, MAX_HIT_ENTRIES);
}

export function renderLexiconGlossary(hits: LexiconHit[]): string {
  if (hits.length === 0) return '';
  const aliasLines: string[] = [];
  const jargonLines: string[] = [];
  let used = 0;

  for (const hit of hits) {
    const others = hit.matched.filter((m) => m !== hit.canonical);
    if (hit.kind === 'jargon') {
      // 黑话只释义，不参与合并
      if (!hit.meaning) continue;
      const line = `- ${hit.matched.join(' / ')} = ${hit.meaning}`;
      if (used + line.length > MAX_GLOSSARY_CHARS) break;
      used += line.length;
      jargonLines.push(line);
      continue;
    }
    if (others.length === 0) continue; // 只有正式名出现，不需要对照
    const what = hit.kind === 'show' ? '同一个节目/作品' : '同一个人';
    const line = `- ${hit.canonical} ← ${others.join('、')}（以下叫法都指${what}）`;
    if (used + line.length > MAX_GLOSSARY_CHARS) break;
    used += line.length;
    aliasLines.push(line);
  }

  const blocks: string[] = [];
  if (aliasLines.length > 0) {
    blocks.push(`【本组代号对照（用户已确认，务必按此合并同一对象）】\n${aliasLines.join('\n')}`);
  }
  if (jargonLines.length > 0) {
    blocks.push(`【本组黑话释义（仅帮助理解，不要据此合并人物）】\n${jargonLines.join('\n')}`);
  }
  return blocks.join('\n\n');
}

/** 词典里没有的高频词 → 交给证据累计，够格了才请模型 */
/**
 * 词典里没有的高频词 → 记为证据。
 *
 * 门槛故意放低（默认 2 次）：跨帖累计会不会够格由 promotedTerms 判断，
 * 如果这里卡 5 次，一个词在 A 帖 10 次、B 帖 3 次就永远凑不到「跨 2 帖」。
 */
export function novelTerms<T extends { term: string; count: number }>(
  candidates: T[],
  lexicon: GroupLexicon | null,
  minCount = 2,
): T[] {
  const known = new Set<string>();
  for (const e of lexicon?.entries ?? []) {
    if (e.archived) continue;
    known.add(e.canonical);
    for (const a of e.aliases) known.add(a);
  }
  return candidates.filter((c) => c.count >= minCount && !known.has(c.term));
}

/** 给 UI 用：把命中情况变成一句话提示 */
export function describeHits(hits: LexiconHit[]): string {
  if (hits.length === 0) return '本楼没有命中词典里的代号';
  return `本楼命中 ${hits.length} 个已确认代号：${hits
    .slice(0, 5)
    .map((h) => h.canonical)
    .join('、')}${hits.length > 5 ? '…' : ''}`;
}

/** 把 suggested 条目转成 UI 需要的最小结构 */
export function suggestionRows(entries: AliasEntry[]): { canonical: string; aliases: string[] }[] {
  return entries.map((e) => ({ canonical: e.canonical, aliases: e.aliases }));
}
