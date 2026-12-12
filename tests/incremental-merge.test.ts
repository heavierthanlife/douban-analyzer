import { describe, expect, it } from 'vitest';
import { mergeIncrementalResult, type MergeableResult } from '../src/analysis/incremental.js';

const base: MergeableResult = {
  headline: '这楼在吵演出编排',
  topics: [
    { entity: '茶茶', description: '代唱争议，被质疑假唱', hotness: '🔥🔥', sentiment: 'neg', citations: ['c1', 'c2'] },
    { entity: '门尼', description: '妆造被夸', hotness: '🔥', sentiment: 'pos', citations: ['c3'] },
  ],
  hotComments: [{ commentId: 'c1', floor: 1, why: '最扎心' }],
  highlights: [{ label: '名场面', quote: '茶茶的代唱', commentId: 'c2' }],
  caveats: ['样本 300 层'],
};

describe('增量分析必须叠加在旧结论上，不能替换', () => {
  it('旧话题保留，新引证并进去，描述留更完整的', () => {
    const merged = mergeIncrementalResult(
      base,
      {
        headline: '新增十层主要在聊舞蹈',
        topics: [
          { entity: '茶茶', description: '新增楼层又说了一遍代唱问题', hotness: '🔥🔥🔥', sentiment: 'neg', citations: ['c9'] },
          { entity: '舞蹈组', description: '新出现的讨论点', hotness: '🔥', sentiment: 'neutral', citations: ['c10'] },
        ],
        hotComments: [],
        highlights: [],
        caveats: [],
      },
      { added: 10, previousTotal: 300 },
    );

    // 旧 headline 作为底稿
    expect(merged.headline).toBe('这楼在吵演出编排');
    const tea = merged.topics.find((t) => t.entity === '茶茶')!;
    expect(tea).toBeTruthy();
    // 引证合并（旧的 + 新增的）
    expect(tea.citations).toEqual(['c1', 'c2', 'c9']);
    // 热度取更高的、描述不会被短的替换
    expect(tea.hotness).toBe('🔥🔥🔥');
    expect(tea.description).toContain('代唱争议');
    // 新话题也要在
    expect(merged.topics.some((t) => t.entity === '舞蹈组')).toBe(true);
  });

  it('旧的热评/亮点不会被增量清空，去重后保留', () => {
    const merged = mergeIncrementalResult(
      base,
      {
        headline: '',
        topics: [],
        hotComments: [
          { commentId: 'c1', floor: 1, why: '重复' },
          { commentId: 'c9', floor: 9, why: '新的' },
        ],
        highlights: [{ label: '名场面', quote: '茶茶的代唱', commentId: 'c2' }],
        caveats: ['新增楼里有争议'],
      },
      { added: 10, previousTotal: 300 },
    );
    expect(merged.hotComments.map((h) => h.commentId)).toEqual(['c1', 'c9']);
    expect(merged.highlights).toHaveLength(1);
    expect(merged.caveats.join('|')).toContain('样本 300 层');
    expect(merged.caveats.join('|')).toContain('增量合并');
  });

  it('立场冲突标 mixed，不静默改掉旧结论', () => {
    const merged = mergeIncrementalResult(
      base,
      {
        headline: '',
        topics: [{ entity: '门尼', description: '妆造被夸', hotness: '🔥', sentiment: 'neg', citations: ['c11'] }],
        hotComments: [],
        highlights: [],
        caveats: [],
      },
      { added: 3, previousTotal: 300 },
    );
    expect(merged.topics.find((t) => t.entity === '门尼')?.sentiment).toBe('mixed');
  });
});
