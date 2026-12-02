import { describe, expect, it } from 'vitest';
import { buildDirectPrompt, buildMapPrompt } from '../src/analysis/prompts.js';
import { computeStats } from '../src/data/stats.js';
import { normalizeComments } from '../src/data/normalizer.js';
import { renderShell } from '../src/ui/panel/render.js';
import { loadFixture, toRawComments } from './fixtures.js';
import type { Topic } from '../src/shared/types.js';

const fixture = loadFixture();
const comments = normalizeComments(toRawComments(fixture));
const stats = computeStats(fixture.topic, comments, fixture.expected.totalDeclared);

const topicWithBody: Topic = {
  ...fixture.topic,
  content: '主楼里写着：非常好分析，使我摸鱼之魂旋转。这是楼的固定玩梗句式。',
  abstract: '[图片讨论]',
};

describe('回归：主楼正文必须进 prompt', () => {
  it('单段直出用 content 而不是 abstract', () => {
    const prompt = buildDirectPrompt({
      topic: topicWithBody,
      stats,
      comments: comments.slice(0, 5),
      mode: 'chat',
      maxTopics: 12,
    });
    expect(prompt.user).toContain('非常好分析，使我摸鱼之魂旋转');
    expect(prompt.user).toContain('主楼正文');
    expect(prompt.user).not.toContain('主楼摘要');
  });

  it('分段 map 也用 content', () => {
    const prompt = buildMapPrompt({
      topic: topicWithBody,
      stats,
      comments: comments.slice(0, 5),
      segmentIndex: 0,
      segmentCount: 1,
      mode: 'chat',
    });
    expect(prompt.user).toContain('摸鱼之魂旋转');
  });

  it('没有 content 时退回 abstract', () => {
    const prompt = buildDirectPrompt({
      topic: { ...topicWithBody, content: '' },
      stats,
      comments: comments.slice(0, 3),
      mode: 'chat',
      maxTopics: 12,
    });
    expect(prompt.user).toContain('[图片讨论]');
  });
});

describe('回归：面板要有导出语料入口', () => {
  it('标题栏同时有词典和导出两个按钮', () => {
    const html = renderShell({ title: '某楼' });
    expect(html).toContain('data-action="lexicon"');
    expect(html).toContain('data-action="export-corpus"');
    expect(html).toContain('📖');
    expect(html).toContain('📤');
  });
});
