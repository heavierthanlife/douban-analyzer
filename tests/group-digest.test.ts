import { describe, expect, it } from 'vitest';
import { buildGroupDigest, type DigestEntry } from '../src/analysis/group-digest.js';

/**
 * 组内汇总：只聚合历史，不调用模型。
 * 这里钉住时间窗、排序、话题计数、空数据与去重，避免"汇总里出现不存在的帖/重复 caveat"。
 */

const NOW = Date.parse('2026-12-02T12:00:00+08:00');
const DAY = 86_400_000;

function entry(patch: Partial<DigestEntry> & { topicId: string; title: string }): DigestEntry {
  return {
    analyzedAt: NOW - DAY,
    total: 100,
    likes: 10,
    result: { headline: '一句话结论', topics: [], caveats: [], opinionClusters: [] },
    ...patch,
  };
}

function withTopics(...entities: string[]) {
  return {
    headline: '结论',
    topics: entities.map((entity) => ({
      entity,
      description: '描述',
      hotness: '🔥',
      sentiment: 'neutral' as const,
      citations: [],
    })),
    caveats: [] as string[],
    opinionClusters: [] as { label: string; side: 'mixed'; summary: string; citations: string[] }[],
  };
}

describe('组内汇总', () => {
  it('只收时间窗内的帖子，按分析时间倒序，层数/赞累加', () => {
    const digest = buildGroupDigest(
      '我离不开音综',
      [
        entry({ topicId: 'old', title: '很久以前', analyzedAt: NOW - 40 * DAY, total: 999 }),
        entry({ topicId: 'b', title: '第二新的', analyzedAt: NOW - 2 * DAY, total: 200, likes: 20 }),
        entry({ topicId: 'a', title: '最新的', analyzedAt: NOW - 1 * DAY, total: 300, likes: 30 }),
      ],
      { days: 7, now: NOW },
    );
    expect(digest.posts).toBe(2);
    expect(digest.floors).toBe(500);
    expect(digest.likes).toBe(50);
    expect(digest.markdown).toContain('最新的');
    expect(digest.markdown).not.toContain('很久以前');
    expect(digest.markdown).toContain('覆盖 2 个帖子 · 500 层');
    // 倒序：最新在前
    expect(digest.markdown.indexOf('最新的')).toBeLessThan(digest.markdown.indexOf('第二新的'));
  });

  it('话题跨帖计数，一帖内同名只算一次；单帖的争议簇不列出', () => {
    const digest = buildGroupDigest(
      '组',
      [
        entry({ topicId: '1', title: 'A', result: withTopics('周可可', '张杰', '周可可') }),
        entry({ topicId: '2', title: 'B', result: withTopics('周可可') }),
      ],
      { now: NOW },
    );
    expect(digest.topics).toEqual([
      { entity: '周可可', posts: 2 },
      { entity: '张杰', posts: 1 },
    ]);
    expect(digest.markdown).toContain('- 周可可（2 帖）');
  });

  it('未定论问题去重且最多 8 条', () => {
    const caveats = Array.from({ length: 12 }, (_, i) => `问题${i}`);
    const digest = buildGroupDigest(
      '组',
      [
        entry({ topicId: '1', title: 'A', result: { ...withTopics('X'), caveats: ['重复的问题', ...caveats] } }),
        entry({ topicId: '2', title: 'B', result: { ...withTopics('Y'), caveats: ['重复的问题'] } }),
      ],
      { now: NOW },
    );
    const lines = digest.markdown.split('\n').filter((l) => l.startsWith('- 问题'));
    expect(lines.length).toBeLessThanOrEqual(8);
    expect(digest.markdown.match(/重复的问题/g)?.length).toBe(1);
  });

  it('时间窗内没有帖子时给出明确空态，而不是半截报告', () => {
    const digest = buildGroupDigest('组', [entry({ topicId: 'x', title: '旧帖', analyzedAt: NOW - 100 * DAY })], {
      days: 7,
      now: NOW,
    });
    expect(digest.posts).toBe(0);
    expect(digest.markdown).toContain('没有分析过的帖子');
    expect(digest.markdown).toContain('不会重新跑模型');
    expect(digest.markdown).not.toContain('帖子速览');
  });

  it('汇总里明确说明不调用模型（避免用户误以为又花了一次钱）', () => {
    const digest = buildGroupDigest('组', [entry({ topicId: '1', title: 'A' })], { now: NOW });
    expect(digest.markdown).toContain('不调用模型，仅汇总已有分析');
  });
});

describe('最近 N 帖模式与缺口提示', () => {
  it('给 limit 时不看时间窗，只取最近 N 帖', () => {
    const digest = buildGroupDigest(
      '组',
      [
        entry({ topicId: 'a', title: '很久以前A', analyzedAt: NOW - 100 * DAY }),
        entry({ topicId: 'b', title: '很久以前B', analyzedAt: NOW - 90 * DAY }),
        entry({ topicId: 'c', title: '最近C', analyzedAt: NOW - 1 * DAY }),
      ],
      { limit: 2, now: NOW },
    );
    expect(digest.posts).toBe(2);
    expect(digest.markdown).toContain('最近C');
    expect(digest.markdown).toContain('很久以前B');
    expect(digest.markdown).not.toContain('很久以前A');
  });

  it('已知组帖总数时提示"还有几帖没分析"', () => {
    const digest = buildGroupDigest('组', [entry({ topicId: '1', title: 'A' })], {
      days: 7,
      groupTotal: 20,
      now: NOW,
    });
    expect(digest.missing).toBe(19);
    expect(digest.markdown).toContain('本组共 20 帖');
    expect(digest.markdown).toContain('还有 19 帖没分析');
  });

  it('没有缺口（或拿不到总数）时不出现警告', () => {
    const noGap = buildGroupDigest('组', [entry({ topicId: '1', title: 'A' })], {
      groupTotal: 1,
      now: NOW,
    });
    expect(noGap.missing).toBe(0);
    expect(noGap.markdown).not.toContain('没分析');
    const unknown = buildGroupDigest('组', [entry({ topicId: '1', title: 'A' })], { now: NOW });
    expect(unknown.missing).toBe(0);
    expect(unknown.markdown).not.toContain('没分析');
  });
});
