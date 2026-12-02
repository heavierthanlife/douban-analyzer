/**
 * 活体自检：看看代号候选抽取在真实楼里抓到什么（纯统计，不调用模型）。
 */
import { DoubanClient } from '../src/data/douban-client.js';
import { normalizeComments } from '../src/data/normalizer.js';
import { computeStats } from '../src/data/stats.js';
import { collectAliasCandidates } from '../src/analysis/aliases.js';

const topicId = process.argv[2] ?? '506773403';
const client = new DoubanClient({ fetchImpl: (url, init) => fetch(url, init) });
const topic = await client.getTopic(topicId);
const { comments: raw, total } = await client.allComments(topicId, { delayMs: 350 });
const comments = normalizeComments(raw);
const stats = computeStats(topic, comments, total);

const cands = collectAliasCandidates(comments, stats.ipDistribution.map((i) => i.location));
console.log(`\n楼层 ${comments.length} / 发言者 ${stats.authors} / 候选 ${cands.length}\n`);
console.log('排名  词        次数  示例');
cands.slice(0, 22).forEach((c, i) => {
  const sample = (c.samples[0] ?? '').slice(0, 34);
  console.log(`${String(i + 1).padStart(3)}   ${c.term.padEnd(8)}  ${String(c.count).padStart(2)}   ${sample}`);
});
