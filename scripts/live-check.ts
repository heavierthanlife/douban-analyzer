/**
 * 活体自检：直接打豆瓣接口，验证数据层在真实环境可用。
 *
 * 用法：
 *   node scripts/live-check.mjs [topicId]
 * 这个脚本只读，不调用任何 AI 模型、不写任何存储。
 */
import { DoubanClient } from '../src/data/douban-client.js';
import { normalizeComments } from '../src/data/normalizer.js';
import { computeStats } from '../src/data/stats.js';
import { classifyMode } from '../src/analysis/mode.js';
import { segmentComments } from '../src/analysis/segmenter.js';
import { planBudget } from '../src/shared/token-budget.js';
import { DEFAULT_SETTINGS } from '../src/background/storage.js';

const topicId = process.argv[2] ?? '506773403';
const client = new DoubanClient({ fetchImpl: (url, init) => fetch(url, init) });

console.log(`\n=== 抓取话题 ${topicId} ===`);
const t0 = Date.now();
const topic = await client.getTopic(topicId);
console.log(`标题：${topic.title}`);
console.log(`创建：${topic.createTime} · 显示总数 ${topic.commentsCount} · 阅读 ${topic.readCount}`);

const result = await client.allComments(topicId, {
  onProgress: (loaded, total, page) => {
    process.stdout.write(`\r抓取中：第 ${page} 页 / ${loaded} 层（total=${total}）  `);
  },
  delayMs: 350,
});
process.stdout.write('\n');

const comments = normalizeComments(result.comments);
const stats = computeStats(topic, comments, result.total);
const mode = classifyMode(topic, stats);
const budget = planBudget(1_048_576, DEFAULT_SETTINGS.budget, DEFAULT_SETTINGS.maxTopics);
const segments = segmentComments(comments, budget.segmentBudget);

const pad = (s, n) => String(s).padStart(n);
console.log(`\n=== 结果（耗时 ${((Date.now() - t0) / 1000).toFixed(1)}s）===`);
console.log(`接口 total      ${result.total}（翻 ${result.pages} 页）`);
console.log(`拿到并可读      ${comments.length}`);
console.log(`话题显示总数    ${topic.commentsCount}（差额 ${topic.commentsCount - comments.length}，含已删/不可见）`);
console.log(`发言者          ${stats.authors}`);
console.log(`字符总量/均值   ${stats.charsTotal} / ${stats.avgChars}`);
console.log(`短回复(<8字)    ${stats.shortCount}`);
console.log(`有赞 / 最高赞   ${stats.withLikes} / ${stats.maxLikes}`);
console.log(`零赞率          ${(stats.zeroLikeRate * 100).toFixed(1)}%`);
console.log(`Top5 集中度     ${(stats.top5Share * 100).toFixed(1)}%`);
console.log(`时间跨度        ${stats.spanHours}h，平均每 ${stats.avgIntervalMinutes} 分钟一层`);
console.log(`类型判别        ${mode.mode}（${mode.reason}）`);
console.log(`分段            ${segments.length} 段（单段预算 ${budget.segmentBudget} tokens）`);
console.log(
  `Top5 发言者     ${stats.topSpeakers
    .slice(0, 5)
    .map((s) => `${s.authorName}(${s.floors})`)
    .join('、')}`,
);
console.log(
  `属地 Top5       ${stats.ipDistribution
    .slice(0, 5)
    .map((i) => `${i.location}${i.count}`)
    .join('、')}`,
);
console.log(`\n楼层号连续性    ${comments.every((c, i) => c.floor === i + 1) ? 'OK' : '异常'}`);
console.log(`分段覆盖        ${segments.reduce((n, s) => n + s.comments.length, 0) === comments.length ? 'OK（一条不丢）' : '异常'}`);
