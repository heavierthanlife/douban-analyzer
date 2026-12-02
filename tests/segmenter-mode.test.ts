import { describe, expect, it } from 'vitest';
import { segmentComments, planMergeGroups } from '../src/analysis/segmenter.js';
import { classifyMode } from '../src/analysis/mode.js';
import { computeStats } from '../src/data/stats.js';
import { normalizeComments } from '../src/data/normalizer.js';
import { loadFixture, toRawComments } from './fixtures.js';
import type { Stats, Topic } from '../src/shared/types.js';

const fixture = loadFixture();
const comments = normalizeComments(toRawComments(fixture));

describe('分段', () => {
  it('切分后覆盖所有楼层，一条不少', () => {
    const segments = segmentComments(comments, 4_000);
    expect(segments.length).toBeGreaterThan(1);
    const covered = segments.flatMap((s) => s.comments);
    expect(covered.map((c) => c.id)).toEqual(comments.map((c) => c.id));
  });

  it('小预算也不会丢楼层', () => {
    const segments = segmentComments(comments, 500);
    expect(segments.reduce((n, s) => n + s.comments.length, 0)).toBe(comments.length);
  });

  it('单条超长评论会独占一段而不是被跳过', () => {
    const long = { ...comments[0]!, text: '很长的内容。'.repeat(500) };
    const segments = segmentComments([long, ...comments.slice(1, 3)], 800);
    expect(segments.reduce((n, s) => n + s.comments.length, 0)).toBe(3);
    expect(segments[0]?.comments[0]?.id).toBe(long.id);
  });

  it('段数过多时给出合并建议', () => {
    expect(planMergeGroups(5)).toBe(0);
    expect(planMergeGroups(20)).toBeGreaterThan(0);
  });
});

describe('模式判别', () => {
  const topic = fixture.topic;

  it('真实闲聊楼判为 chat', () => {
    const stats = computeStats(topic, comments, fixture.expected.totalDeclared);
    const d = classifyMode(topic, stats);
    expect(d.mode).toBe('chat');
    expect(d.reason).toContain('闲聊');
  });

  it('豆瓣标记事件帖直接判 event', () => {
    const d = classifyMode({ ...topic, isEvent: true }, computeStats(topic, comments));
    expect(d.mode).toBe('event');
  });

  it('长文高赞帖判为 event', () => {
    const eventStats: Stats = {
      ...computeStats(topic, comments),
      avgChars: 180,
      zeroLikeRate: 0.2,
      maxLikes: 320,
      top5Share: 0.42,
    };
    expect(classifyMode(topic as Topic, eventStats).mode).toBe('event');
  });
});
