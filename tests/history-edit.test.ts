import { describe, expect, it } from 'vitest';
import { MAX_HIDDEN_TOPICS, applyHistoryEdit } from '../src/background/history-edit.js';
import type { HistoryEntry } from '../src/shared/types.js';

/**
 * 结果编辑的白名单规则。
 * 编辑会写回历史，所以"能改什么/不能改什么"必须钉死，不能变成任意改写分析结果。
 */

function entry(patch: Partial<HistoryEntry> = {}): HistoryEntry {
  return {
    schemaVersion: 2,
    topicId: 't1',
    url: 'https://www.douban.com/group/topic/1/',
    title: '闲聊楼',
    groupId: '728481',
    groupName: '我离不开音综',
    analyzedAt: 1796000000000,
    total: 1200,
    lastCommentId: 'c1',
    stats: {} as never,
    result: {
      mode: 'chat',
      headline: '原结论',
      topics: [
        { entity: '周可可', description: '描述一', hotness: '🔥', sentiment: 'neutral', citations: [] },
        { entity: '张杰', description: '描述二', hotness: '🔥', sentiment: 'neutral', citations: [] },
      ],
      hotComments: [],
      highlights: [],
      caveats: [],
    },
    aliases: { groups: [] },
    provider: { id: 'deepseek', model: 'm' },
    ...patch,
  };
}

describe('结果编辑：白名单字段', () => {
  it('改结论会 trim 并打 editedAt；话题/引用等其它字段不动', () => {
    const res = applyHistoryEdit(entry(), { headline: '  新结论  ' });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.changed).toBe(true);
    expect(res.entry.result.headline).toBe('新结论');
    expect(res.entry.result.topics).toHaveLength(2);
    expect(res.entry.editedAt).toBeGreaterThan(0);
    expect(res.entry.analyzedAt).toBe(1796000000000);
  });

  it('空结论/超长结论直接拒绝，不会写坏历史', () => {
    const empty = applyHistoryEdit(entry(), { headline: '   ' });
    expect(empty.ok).toBe(false);
    const long = applyHistoryEdit(entry(), { headline: 'x'.repeat(201) });
    expect(long.ok).toBe(false);
    if (!long.ok) expect(long.error).toContain('200');
  });

  it('备注写入/清空；没变化时不打 editedAt', () => {
    const set = applyHistoryEdit(entry(), { note: '第 7 期首播' });
    expect(set.ok && set.entry.note).toBe('第 7 期首播');
    const same = applyHistoryEdit(entry({ note: '第 7 期首播' }), { note: '第 7 期首播' });
    expect(same.ok && same.changed).toBe(false);
    expect(same.ok && same.entry.editedAt).toBeUndefined();
    const cleared = applyHistoryEdit(entry({ note: '旧备注' }), { note: '' });
    expect(cleared.ok && cleared.entry.note).toBeUndefined();
  });

  it('隐藏话题按下标删除；越界/重复下标忽略', () => {
    const res = applyHistoryEdit(entry(), { hideTopics: [1, 1, 99, -3] });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.entry.result.topics.map((t) => t.entity)).toEqual(['周可可']);
    expect(res.changed).toBe(true);
  });

  it('备注超过 500 字拒绝', () => {
    const res = applyHistoryEdit(entry(), { note: 'n'.repeat(501) });
    expect(res.ok).toBe(false);
  });
});

describe('隐藏话题可恢复', () => {
  it('隐藏不是删除：话题移进 hiddenTopics，能原样恢复', () => {
    const hidden = applyHistoryEdit(entry(), { hideTopics: [1] });
    expect(hidden.ok).toBe(true);
    if (!hidden.ok) return;
    expect(hidden.entry.result.topics.map((t) => t.entity)).toEqual(['周可可']);
    expect(hidden.entry.hiddenTopics?.map((t) => t.entity)).toEqual(['张杰']);

    const restored = applyHistoryEdit(hidden.entry, { restoreTopics: [0] });
    expect(restored.ok).toBe(true);
    if (!restored.ok) return;
    expect(restored.entry.result.topics.map((t) => t.entity)).toEqual(['周可可', '张杰']);
    expect(restored.entry.hiddenTopics).toBeUndefined();
  });

  it('反复隐藏/恢复不会丢话题，也不会重复', () => {
    let cur = entry();
    for (let i = 0; i < 3; i += 1) {
      const h = applyHistoryEdit(cur, { hideTopics: [0] });
      expect(h.ok).toBe(true);
      if (!h.ok) return;
      cur = h.entry;
      const r = applyHistoryEdit(cur, { restoreTopics: [0] });
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      cur = r.entry;
    }
    expect(cur.result.topics.map((t) => t.entity).sort()).toEqual(['周可可', '张杰'].sort());
  });

  it('隐藏数量有上限，超出的丢最旧的', () => {
    let cur = entry();
    for (let i = 0; i < MAX_HIDDEN_TOPICS + 3; i += 1) {
      const res = applyHistoryEdit(cur, {
        hideTopics: [0],
      });
      // 每轮补一个新话题，保证总有可隐藏的
      if (res.ok) {
        cur = {
          ...res.entry,
          result: {
            ...res.entry.result,
            topics: [
              ...res.entry.result.topics,
              { entity: `新${i}`, description: 'd', hotness: '🔥', sentiment: 'neutral', citations: [] },
            ],
          },
        };
      }
    }
    expect(cur.hiddenTopics!.length).toBeLessThanOrEqual(MAX_HIDDEN_TOPICS);
  });

  it('越界的恢复下标被忽略', () => {
    const hidden = applyHistoryEdit(entry(), { hideTopics: [0] });
    if (!hidden.ok) return;
    const res = applyHistoryEdit(hidden.entry, { restoreTopics: [9, -1] });
    expect(res.ok && res.changed).toBe(false);
  });
});
