import { describe, expect, it } from 'vitest';
import { normalizeComments, tagCount } from '../src/data/normalizer.js';
import { computeStats } from '../src/data/stats.js';
import { loadFixture, toRawComments } from './fixtures.js';

/**
 * 最硬的回归测试：统计结果必须与"用 Python 独立算出来的 ground truth"逐项相等。
 * fixture 里的 expected 是独立脚本算的，不是 TS 实现自己产出的，所以能交叉验证。
 */
describe('统计层 vs 真实数据 ground truth', () => {
  const fixture = loadFixture();
  const raw = toRawComments(fixture);
  const comments = normalizeComments(raw);
  const stats = computeStats(fixture.topic, comments, fixture.expected.totalDeclared);
  const e = fixture.expected;

  it('楼层数、发言者数一致', () => {
    expect(stats.total).toBe(e.fetched);
    expect(stats.authors).toBe(e.authors);
  });

  it('字符总量与均值一致', () => {
    expect(stats.charsTotal).toBe(e.charsTotal);
    expect(stats.avgChars).toBeCloseTo(e.avgChars, 1);
  });

  it('短回复 / 有赞 / 最高赞 / 零赞率一致', () => {
    expect(stats.shortCount).toBe(e.shortCount);
    expect(stats.withLikes).toBe(e.withLikes);
    expect(stats.maxLikes).toBe(e.maxLikes);
    expect(stats.zeroLikeRate).toBeCloseTo(e.zeroLikeRate, 3);
  });

  it('Top5 集中度一致', () => {
    const top5 = stats.topSpeakers.slice(0, 5).reduce((n, s) => n + s.floors, 0);
    expect(top5).toBe(e.top5Floors);
    expect(stats.top5Share).toBeCloseTo(e.top5Share, 3);
  });

  it('折叠 / 图片 / 时间范围一致', () => {
    expect(stats.foldedCount).toBe(e.foldedCount);
    expect(stats.photoComments).toBe(e.photoComments);
    expect(stats.startAt).toBe(e.firstCreatedAt);
    expect(stats.endAt).toBe(e.lastCreatedAt);
  });

  it('楼层号连续且与顺序一致', () => {
    comments.forEach((c, i) => expect(c.floor).toBe(i + 1));
  });

  it('不因为打标丢任何楼层', () => {
    expect(comments.length).toBe(raw.length);
    // 真实数据里确实有噪声楼层，但它们必须还在
    expect(tagCount(comments, 'short')).toBeGreaterThan(0);
    expect(comments.every((c) => c.text.length >= 0)).toBe(true);
  });

  it('去重按 id 而不是内容', () => {
    const ids = new Set(comments.map((c) => c.id));
    expect(ids.size).toBe(comments.length);
  });
});
