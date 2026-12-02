import { describe, expect, it } from 'vitest';
import {
  buildShareCard,
  estimateTextWidth,
  wrapByWidth,
} from '../src/shared/share-card.js';
import type { MarkdownSource } from '../src/shared/export-markdown.js';
import type { AnalysisResult, Stats } from '../src/shared/types.js';

/**
 * 分享图布局（不真正画图）：
 * 验证换行、高度自适应、内容顺序和空数据降级——jsdom 里没法画 canvas，
 * 但"卡片长什么样"九成由布局决定。
 */

function stats(): Stats {
  return {
    total: 1200,
    declaredTotal: 1200,
    topicCommentsCount: 1200,
    authors: 88,
    topSpeakers: [],
    top5Share: 0,
    startAt: '',
    endAt: '',
    spanHours: 0,
    avgIntervalMinutes: 0,
    charsTotal: 0,
    avgChars: 0,
    medianChars: 0,
    shortCount: 0,
    repeatCount: 0,
    noiseCount: 0,
    questionCount: 0,
    linkCount: 0,
    photoComments: 0,
    foldedCount: 0,
    likesSum: 456,
    withLikes: 0,
    maxLikes: 0,
    p50Likes: 0,
    p90Likes: 0,
    zeroLikeRate: 0,
    ipDistribution: [],
    heat: [],
  };
}

function result(): AnalysisResult {
  return {
    mode: 'chat',
    headline: '这楼在聊节目和日常',
    topics: [
      { entity: '周可可', description: '反复被提到，讨论集中在舞台表现', hotness: '🔥🔥🔥', sentiment: 'mixed', citations: ['c1'] },
      { entity: '张杰', description: '被拿来比较', hotness: '🔥', sentiment: 'neutral', citations: ['c2'] },
    ],
    hotComments: [],
    highlights: [],
    caveats: [],
  };
}

function source(patch: Partial<MarkdownSource> = {}): MarkdownSource {
  return {
    title: '我离不开音综 · 闲聊楼',
    url: 'https://www.douban.com/group/topic/1/',
    result: result(),
    stats: stats(),
    analyzedAt: Date.parse('2026-12-02T10:00:00+08:00'),
    provider: { id: 'deepseek', model: 'deepseek-chat' },
    ...patch,
  };
}

describe('分享图布局', () => {
  it('默认 1080 宽，包含标题/元信息/结论/话题/页脚', () => {
    const card = buildShareCard(source());
    expect(card.width).toBe(1080);
    expect(card.height).toBeGreaterThan(600);
    const text = card.blocks.map((b) => b.text).join('\n');
    expect(text).toContain('我离不开音综 · 闲聊楼');
    expect(text).toContain('1200 层有效评论');
    expect(text).toContain('这楼在聊节目和日常');
    expect(text).toContain('热议话题（2）');
    expect(text).toContain('由「豆瓣AI分析助手」生成');
    expect(card.blocks[0]?.size).toBe(46);
  });

  it('长标题会折行，高度随之增加', () => {
    const short = buildShareCard(source({ title: '短标题' }));
    const long = buildShareCard(source({ title: '很长很长的标题'.repeat(20) }), { width: 720 });
    const shortTitleBlocks = short.blocks.filter((b) => b.size === 46).length;
    const longTitleBlocks = long.blocks.filter((b) => b.size === 46).length;
    expect(shortTitleBlocks).toBe(1);
    expect(longTitleBlocks).toBeGreaterThan(1);
    expect(long.height).toBeGreaterThan(short.height);
  });

  it('没有话题时不出现空的「热议话题」标题', () => {
    const card = buildShareCard(
      source({ result: { ...result(), topics: [] } }),
    );
    const text = card.blocks.map((b) => b.text).join('\n');
    expect(text).not.toContain('热议话题');
    expect(text).toContain('这楼在聊节目和日常');
  });

  it('宽度会被夹在 720–1600 之间', () => {
    expect(buildShareCard(source(), { width: 100 }).width).toBe(720);
    expect(buildShareCard(source(), { width: 5000 }).width).toBe(1600);
  });

  it('有立场时把比例和第一条论点画进卡片', () => {
    const card = buildShareCard(
      source({
        result: {
          ...result(),
          stances: [
            { label: '支持周可可', side: 'pro', share: 60, points: [{ claim: '唱功稳', citations: ['c1'] }] },
            { label: '认为靠剪辑', side: 'con', share: 40, points: [{ claim: '修音', citations: ['c2'] }] },
          ],
        },
      }),
    );
    const text = card.blocks.map((b) => b.text).join('\n');
    expect(text).toContain('立场分布');
    expect(text).toContain('支持 · 支持周可可（60%）');
    expect(text).toContain('唱功稳');
  });
});

describe('文本宽度与折行', () => {
  it('中文比拉丁宽', () => {
    expect(estimateTextWidth('中文', 20)).toBeGreaterThan(estimateTextWidth('ab', 20));
  });

  it('折行后每行宽度不超过上限（除非单字就超）', () => {
    const text = '周可可的舞台表现被反复讨论了很多次'.repeat(3);
    const lines = wrapByWidth(text, 240, 22);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines.slice(0, -1)) {
      expect(estimateTextWidth(line, 22)).toBeLessThanOrEqual(240);
    }
  });

  it('空文本返回一个空行，调用方不用特判', () => {
    expect(wrapByWidth('', 100, 20)).toEqual(['']);
  });
});

describe('分享图：引用原文', () => {
  it('话题带一条真实引用原文，长度截到 60 字', () => {
    const long = '这是一条很长的原文'.repeat(12);
    const card = buildShareCard(
      source({
        citations: [
          { id: 'c1', floor: 812, text: '周可可这次真的稳' },
          { id: 'c2', floor: 900, text: long },
        ],
      }),
    );
    const text = card.blocks.map((b) => b.text).join('\n');
    expect(text).toContain('「周可可这次真的稳」');
    expect(text).toContain('…');
  });

  it('没有引用快照时不硬编空引号', () => {
    const card = buildShareCard(source({ citations: [] }));
    const text = card.blocks.map((b) => b.text).join('\n');
    expect(text).not.toContain('「」');
  });
});
