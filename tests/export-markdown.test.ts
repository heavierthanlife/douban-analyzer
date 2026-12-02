import { describe, expect, it } from 'vitest';
import { inline, resultToMarkdown, type MarkdownSource } from '../src/shared/export-markdown.js';
import type { AnalysisResult, Stats } from '../src/shared/types.js';

/**
 * 「复制 Markdown」的底座。
 *
 * 这层如果出错，用户贴到群里/笔记里的就是残的，所以这里把结构和小边界都钉住：
 * 空段落不能出现空标题、引用必须换成楼层号、换行不能把列表冲坏。
 */

function stats(patch: Partial<Stats> = {}): Stats {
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
    ...patch,
  };
}

function result(patch: Partial<AnalysisResult> = {}): AnalysisResult {
  return {
    mode: 'chat',
    headline: '这楼在聊节目和日常',
    topics: [
      {
        entity: '周可可',
        description: '反复被提到，讨论集中在舞台表现',
        hotness: '🔥🔥🔥',
        sentiment: 'mixed',
        citations: ['c1', 'c2'],
      },
    ],
    hotComments: [{ commentId: 'c1', floor: 812, why: '被多人接话' }],
    highlights: [{ label: '金句', quote: '这段真的笑死', commentId: 'c2' }],
    caveats: ['到底是谁先提的，楼里没定论'],
    ...patch,
  };
}

function source(patch: Partial<MarkdownSource> = {}): MarkdownSource {
  return {
    title: '我离不开音综 · 闲聊楼',
    url: 'https://www.douban.com/group/topic/1/',
    result: result(),
    stats: stats(),
    citations: [
      { id: 'c1', floor: 812 },
      { id: 'c2', floor: 812 },
    ],
    analyzedAt: 1796000000000,
    postDate: '2026-11-01 12:00:00',
    provider: { id: 'custom', model: 'xing4.1-preview', label: '天翼' },
    ...patch,
  };
}

describe('分析结果 → Markdown', () => {
  it('输出标题、元信息、总结、话题、引用楼层', () => {
    const md = resultToMarkdown(source());
    expect(md).toContain('# 我离不开音综 · 闲聊楼');
    expect(md).toContain('1200 层有效评论');
    expect(md).toContain('👍 456');
    expect(md).toContain('## 总结');
    expect(md).toContain('这楼在聊节目和日常');
    expect(md).toContain('## 热议话题（1）');
    expect(md).toContain('**周可可**');
    expect(md).toContain('有争议');
    // 引用必须换成楼层号：c1/c2 都映射到 812，去重后只出现一次
    expect(md).toContain('引用：#812');
    expect(md).not.toContain('引用：#812、#812');
  });

  it('话题引用只保留本楼真实存在的楼层，编造的不输出', () => {
    const md = resultToMarkdown(
      source({
        result: result({
          topics: [
            {
              entity: '肖战',
              description: '讨论热度高',
              hotness: '🔥🔥',
              sentiment: 'neutral',
              citations: ['c1', '不存在'],
            },
          ],
        }),
      }),
    );
    expect(md).toContain('引用：#812');
    expect(md).not.toContain('不存在');
  });

  it('值得单看用楼层号，名场面带引文和楼层', () => {
    const md = resultToMarkdown(source());
    expect(md).toContain('## 值得单看');
    expect(md).toContain('- #812 被多人接话');
    expect(md).toContain('## 名场面');
    expect(md).toContain('「这段真的笑死」 — #812');
  });

  it('空段落不出现空标题', () => {
    const md = resultToMarkdown(
      source({
        result: result({
          headline: '',
          topics: [],
          hotComments: [],
          highlights: [],
          caveats: [],
        }),
        topLiked: [],
        aliases: { groups: [] },
        warnings: [],
      }),
    );
    expect(md).not.toContain('## 总结');
    expect(md).not.toContain('## 热议话题');
    expect(md).not.toContain('## 值得单看');
    expect(md).not.toContain('## 名场面');
    expect(md).not.toContain('## 楼内最高赞');
    expect(md).not.toContain('## 代号对照');
    expect(md).not.toContain('## 未定论的问题');
    expect(md).not.toContain('## 提示');
    // 头部和尾巴还在
    expect(md).toContain('# 我离不开音综');
    expect(md).toContain('由「豆瓣AI分析助手」生成');
  });

  it('正文里的换行被压平，不会把列表冲成多个段落', () => {
    const md = resultToMarkdown(
      source({
        result: result({
          headline: '第一行\n\n第二行',
          caveats: ['A\nB'],
        }),
      }),
    );
    expect(md).toContain('第一行 第二行');
    expect(md).toContain('- A B');
    // 不出现连续两行以上的空白
    expect(md).not.toMatch(/\n{3,}/);
  });

  it('最高赞/代号对照/提示 有内容才输出', () => {
    const md = resultToMarkdown(
      source({
        topLiked: [{ floor: 42, authorName: '小明', text: '哈哈哈哈哈', likes: 99 }],
        aliases: { groups: [{ canonical: '周可可', aliases: ['zkk', '可可'] }] },
        warnings: ['分词结果可能含误报'],
      }),
    );
    expect(md).toContain('## 楼内最高赞 Top1');
    expect(md).toContain('- 👍 99 · #42 · 小明：哈哈哈哈哈');
    expect(md).toContain('## 代号对照');
    expect(md).toContain('- 周可可 ← zkk、可可');
    expect(md).toContain('## 提示');
    expect(md).toContain('- 分词结果可能含误报');
  });

  it('inline 把多行文本压成一行', () => {
    expect(inline('  a\n\nb\tc  ')).toBe('a b c');
    expect(inline(undefined)).toBe('');
  });
});

describe('立场分布与观点聚类导出', () => {
  it('输出比例、论点楼层和观点聚类；没有就不出现空标题', () => {
    const md = resultToMarkdown(
      source({
        result: result({
          stances: [
            {
              label: '支持周可可',
              side: 'pro',
              share: 60,
              points: [{ claim: '唱功稳', citations: ['c1'] }],
            },
            {
              label: '认为靠剪辑',
              side: 'con',
              share: 40,
              points: [{ claim: '靠修音', citations: ['c2'] }],
            },
          ],
          opinionClusters: [
            {
              label: '唱功之争',
              side: 'mixed',
              summary: '一方觉得稳，一方觉得修音',
              citations: ['c1'],
            },
          ],
        }),
      }),
    );
    expect(md).toContain('## 立场分布');
    expect(md).toContain('**支持 · 支持周可可**（60%）');
    expect(md).toContain('唱功稳（#812）');
    expect(md).toContain('## 观点聚类');
    expect(md).toContain('唱功之争');
    expect(md).toContain('一方觉得稳，一方觉得修音（#812）');

    const empty = resultToMarkdown(source());
    expect(empty).not.toContain('## 立场分布');
    expect(empty).not.toContain('## 观点聚类');
  });
});
