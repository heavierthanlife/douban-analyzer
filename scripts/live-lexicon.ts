/**
 * 活体自检：跨帖证据 → 够格 → 模型归并 → 待确认 → 确认 → 命中注入。
 *
 * 全程用假 LLM（不花 API 额度），只真实抓豆瓣。用来验证词典闭环。
 */
import { DoubanClient } from '../src/data/douban-client.js';
import { runAnalysis } from '../src/analysis/pipeline.js';
import {
  confirmEntry,
  memoryLexiconStore,
  promotedTerms,
  suggestedEntries,
} from '../src/lexicon/store.js';
import type { GroupLexicon } from '../src/shared/types.js';
import { DEFAULT_SETTINGS } from '../src/background/storage.js';

const GROUP = '728481';
const TOPIC_A = '506773403';
const TOPIC_B = '505878175';

const client = new DoubanClient({ fetchImpl: (url, init) => fetch(url, init) });
const store = memoryLexiconStore();

const RESULT = JSON.stringify({
  mode: 'chat',
  headline: '这个楼在聊节目和日常',
  topics: [{ entity: '测试实体', description: '描述内容足够长以通过校验。', hotness: '🔥', sentiment: 'neutral', citations: [] }],
  hotComments: [],
  highlights: [],
  caveats: [],
});

let promotedSeen: string[] = [];
let lastPrompt = '';

const fakeChat = (async (req: { label: string; messages: { content: string }[] }) => {
  if (req.label === '分析') lastPrompt = req.messages.map((m) => m.content).join('\n');
  if (req.label === '代号对照') {
    // 从提示词里挑两个候选词，假装它们指同一个人
    const text = req.messages.map((m) => m.content).join('\n');
    const terms = [...text.matchAll(/^\d+\. (\S+?)（出现/gm)].map((m) => m[1] as string);
    promotedSeen = terms;
    const groups = terms.length >= 2 ? [{ canonical: terms[0], aliases: [terms[1]] }] : [];
    return { text: JSON.stringify({ groups }), latencyMs: 1 };
  }
  return { text: RESULT, latencyMs: 1 };
}) as never;

async function analyze(topicId: string, lexicon: GroupLexicon | null) {
  return runAnalysis({
    topicId,
    url: `https://www.douban.com/group/topic/${topicId}/`,
    client,
    chat: fakeChat,
    settings: { ...DEFAULT_SETTINGS, budget: 'deep', resolveAliases: true },
    contextWindow: 1_000_000,
    lexiconLoader: async () => lexicon,
  });
}

console.log('=== 第 1 个帖子 ===');
let out = await analyze(TOPIC_A, null);
let lexicon = out.lexicon as GroupLexicon;
console.log(`候选词 ${out.candidateTerms.length} 个，pending ${Object.keys(lexicon.pending).length} 个`);
console.log(`够格(跨2帖) ${promotedTerms(lexicon).length} 个 → 建议条目 ${suggestedEntries(lexicon).length} 条`);

console.log('\n=== 第 2 个帖子（同组，另一个楼）===');
out = await analyze(TOPIC_B, lexicon);
lexicon = out.lexicon as GroupLexicon;
const suggested = suggestedEntries(lexicon);
console.log(`候选词 ${out.candidateTerms.length} 个，pending ${Object.keys(lexicon.pending).length} 个`);
console.log(`模型归并出的建议 ${suggested.length} 条：${suggested.map((s) => `${s.canonical}←${s.aliases.join('/')}`).join('、') || '（无）'}`);
console.log(`本次注入命中：${out.lexiconHits.length} 条（suggested 不参与，所以应为 0）`);

console.log('\n=== 手动确认一条，再跑第 3 次 ===');
if (suggested[0]) {
  lexicon = confirmEntry(lexicon, suggested[0].canonical);
  const third = await analyze(TOPIC_B, lexicon);
  console.log(`命中 ${third.lexiconHits.length} 条：${third.lexiconHits.map((h) => `${h.canonical}←${h.matched.join('/')}`).join('、')}`);
  console.log(`提示词里出现对照表：${lastPrompt.includes('本组代号对照') ? '是' : '否'}`);
  console.log(`提示词原文片段：${(lastPrompt.match(/本组代号对照[^\n]*\n[^\n]*/) ?? ['（未找到）'])[0]}`);
  const usedIn = (third.lexicon as GroupLexicon).entries.find((e) => e.canonical === suggested[0].canonical)?.usedIn;
  console.log(`确认后命中计数 usedIn = ${usedIn}`);
} else {
  console.log('这次没有产出建议（候选词可能都被过滤了）');
}
