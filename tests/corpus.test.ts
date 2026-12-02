import { describe, expect, it } from 'vitest';
import { commentsFromCorpus, corpusFromJson, type HarvestTopicOut } from '../src/ui/panel/harvest.js';
import { collectAliasCandidates } from '../src/analysis/aliases.js';

function topic(id: string, texts: string[]): HarvestTopicOut {
  return {
    id,
    title: '闲聊楼',
    commentsCount: texts.length,
    c: texts.map((t, i) => ({ t, v: 0, c: '2026-06-01 12:00:00', n: `u${i}`, i: '上海' })),
  };
}

describe('语料 → 词典候选', () => {
  it('commentsFromCorpus 只填抽候选用得到的字段，正文保持原文', () => {
    const comments = commentsFromCorpus([topic('1', ['虞书欣好可爱', '🐟'])] as HarvestTopicOut[]);
    expect(comments).toHaveLength(2);
    expect(comments[0]?.text).toBe('虞书欣好可爱');
    expect(comments[1]?.ipLocation).toBe('上海');
  });

  it('emoji 叫法能被抽成候选（跨楼重复 ≥3 次）', () => {
    const corpus = [
      topic('1', ['🐟 今天状态不错', 'ysx 也是', '🐟 笑死']),
      topic('2', ['🐟 又来了', '别刷 🐟 了']),
    ];
    const cands = collectAliasCandidates(commentsFromCorpus(corpus), ['上海']);
    const fish = cands.find((c) => c.term === '🐟');
    expect(fish).toBeTruthy();
    expect(fish?.count).toBe(4);
    expect(fish?.samples.length).toBeGreaterThan(0);
  });

  it('corpusFromJson 能读回之前导出的文件，坏文件报错', () => {
    const json = JSON.stringify({ source: 'douban-rexxar', topics: [topic('9', ['a'])] });
    expect(corpusFromJson(json)).toHaveLength(1);
    expect(() => corpusFromJson('{}')).toThrow(/不是本插件导出的语料/);
  });
});
