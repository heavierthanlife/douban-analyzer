/**
 * 从导出的语料里算候选代号，并给出「缩写 ↔ 中文名」的同句共现证据。
 * 用的是生产环境同一套 collectAliasCandidates，避免我手搓一套规则。
 */
import { readFileSync } from 'node:fs';
import { collectAliasCandidates } from '../src/analysis/aliases.js';
import type { Comment } from '../src/shared/types.js';

interface CorpusComment { t: string; v: number; c: string; n: string; i?: string }
interface CorpusTopic { id: string; title: string; c: CorpusComment[] }
const corpus = JSON.parse(readFileSync(process.argv[2] ?? '', 'utf8')) as { topics: CorpusTopic[] };

// 拼成 Comment，只用到 text/authorName/likes
const comments: Comment[] = [];
let floor = 0;
for (const topic of corpus.topics) {
  for (const c of topic.c) {
    floor += 1;
    comments.push({
      id: `${topic.id}-${floor}`,
      floor,
      authorId: c.n,
      authorName: c.n,
      authorIsManager: false,
      text: c.t,
      likes: c.v,
      createdAt: c.c,
      ipLocation: c.i ?? '',
      folded: false,
      deleted: false,
      photos: 0,
      tags: [],
    });
  }
}

const candidates = collectAliasCandidates(comments, []);
console.log(`语料: ${corpus.topics.length} 楼 / ${comments.length} 层 → 候选 ${candidates.length}\n`);

const latin = candidates.filter((c) => /^[A-Za-z]/.test(c.term));
const cjk = candidates.filter((c) => /^[\u4e00-\u9fff]/.test(c.term));

// 同句共现：拉丁缩写 × 中文名
const co = new Map<string, Map<string, number>>();
for (const c of comments) {
  const names = cjk.filter((n) => c.text.includes(n.term)).map((n) => n.term);
  if (names.length === 0) continue;
  for (const a of latin) {
    if (!c.text.includes(a.term)) continue;
    const bucket = co.get(a.term) ?? new Map<string, number>();
    for (const n of names) bucket.set(n, (bucket.get(n) ?? 0) + 1);
    co.set(a.term, bucket);
  }
}

console.log('=== 拉丁缩写候选（按次数）；右侧是同句共现最频繁的中文名 ===');
for (const c of latin.slice(0, 30)) {
  const bucket = co.get(c.term);
  const top = bucket
    ? [...bucket.entries()].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([n, k]) => `${n}×${k}`).join(' / ')
    : '（无共现）';
  const sample = (c.samples[0] ?? '').slice(0, 30);
  console.log(`${c.term.padEnd(8)} ${String(c.count).padStart(4)}  ${top.padEnd(34)} ${sample}`);
}

console.log('\n=== 中文候选前 20（可能是人名或昵称）===');
for (const c of cjk.slice(0, 20)) {
  console.log(`${c.term.padEnd(8)} ${String(c.count).padStart(4)}  ${(c.samples[0] ?? '').slice(0, 40)}`);
}
