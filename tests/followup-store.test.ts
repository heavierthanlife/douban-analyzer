import { describe, expect, it } from 'vitest';
import { MAX_FOLLOWUPS, appendFollowup } from '../src/background/followup-store.js';

/**
 * 追问落库规则：最近在前、超限丢最旧、空内容不写、重复问题去重。
 */

describe('追问落库', () => {
  it('追加后最近的排在最前', () => {
    let list = appendFollowup(undefined, { q: '第一个问题', a: '答案一' }, 1);
    list = appendFollowup(list, { q: '第二个问题', a: '答案二' }, 2);
    expect(list.map((f) => f.q)).toEqual(['第二个问题', '第一个问题']);
    expect(list[0]?.at).toBe(2);
  });

  it('超过上限丢最旧的', () => {
    let list = appendFollowup(undefined, { q: 'q0', a: 'a0' }, 0);
    for (let i = 1; i <= MAX_FOLLOWUPS + 5; i += 1) {
      list = appendFollowup(list, { q: `q${i}`, a: `a${i}` }, i);
    }
    expect(list).toHaveLength(MAX_FOLLOWUPS);
    expect(list[0]?.q).toBe(`q${MAX_FOLLOWUPS + 5}`);
    expect(list.some((f) => f.q === 'q0')).toBe(false);
  });

  it('空问题或空回答不写入', () => {
    const base = appendFollowup(undefined, { q: '旧', a: '旧答案' }, 1);
    expect(appendFollowup(base, { q: '  ', a: '有答案' }, 2)).toBe(base);
    expect(appendFollowup(base, { q: '有问题', a: '' }, 2)).toBe(base);
  });

  it('完全相同的问题+回答去重，保留新的那条', () => {
    let list = appendFollowup(undefined, { q: '同问', a: '同答' }, 1);
    list = appendFollowup(list, { q: '同问', a: '同答' }, 5);
    expect(list).toHaveLength(1);
    expect(list[0]?.at).toBe(5);
  });

  it('引用只保留合法楼层', () => {
    const list = appendFollowup(
      undefined,
      { q: 'q', a: 'a', citations: [{ floor: 812, excerpt: 'x' }, { floor: 0, excerpt: 'y' }] },
      1,
    );
    expect(list[0]?.citations).toEqual([{ floor: 812, excerpt: 'x' }]);
  });
});
