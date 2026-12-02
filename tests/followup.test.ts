import { describe, expect, it } from 'vitest';
import {
  buildFollowupPrompt,
  extractFloorCitations,
  mentionedFloors,
  pickRelatedThreads,
  queryTerms,
  selectFloors,
} from '../src/analysis/followup.js';
import type { Comment } from '../src/shared/types.js';

/**
 * 追问的纯逻辑：检索选楼层、拼提示词、认回引用楼层。
 * 这里错一点，用户就会看到"回答引用了不存在的楼层"。
 */

function c(floor: number, text: string, likes = 0): Comment {
  return {
    id: `c${floor}`,
    floor,
    authorId: 'a',
    authorName: `用户${floor}`,
    authorIsManager: false,
    text,
    likes,
    createdAt: '2026-11-27 10:00:00',
    ipLocation: '广东',
    folded: false,
    deleted: false,
    photos: 0,
    tags: [],
  };
}

const thread = { id: 't1', title: '我离不开音综' };

describe('追问检索', () => {
  it('从问题里抽出中文片段和拉丁词', () => {
    const terms = queryTerms('周可可的舞台怎么样 zkk 稳吗');
    expect(terms).toContain('周可');
    expect(terms).toContain('舞台');
    expect(terms).toContain('zkk');
  });

  it('认出 #812 / 1073楼 / 第99层', () => {
    expect(mentionedFloors('#812 和 1073楼 以及第99层')).toEqual([812, 1073, 99]);
  });

  it('按命中词给楼层打分，点名的楼层一定带上', () => {
    const comments = [
      c(1, '今天天气不错'),
      c(2, '周可可的舞台太好笑了'),
      c(3, '我也觉得舞台好'),
      c(4, '完全无关的一句话'),
      c(42, '这句被点名了'),
    ];
    const picked = selectFloors(comments, '第42楼说的什么？舞台怎么样', 3, thread);
    const floors = picked.map((p) => p.floor);
    expect(floors).toContain(42);
    expect(floors.length).toBeLessThanOrEqual(3);
    // 结果按楼层号升序，方便模型按顺序读
    expect(floors).toEqual([...floors].sort((a, b) => a - b));
    // 拿到的是原文，不是空壳
    expect(picked.every((p) => p.text.length > 0)).toBe(true);
  });

  it('一个词都命中不了时退回最近楼层，而不是空数组', () => {
    const comments = [c(1, 'aaa'), c(2, 'bbb'), c(3, 'ccc')];
    const picked = selectFloors(comments, '完全不相干的问题', 2, thread);
    expect(picked.map((p) => p.floor)).toEqual([2, 3]);
  });
});

describe('追问提示词与引用', () => {
  const floors = [
    { threadId: 't1', threadTitle: '楼', floor: 812, authorName: '甲', text: '周可可的舞台很稳' },
    { threadId: 't1', threadTitle: '楼', floor: 1073, authorName: '乙', text: '我觉得是修音' },
  ];

  it('提示词列出相关楼层并强调只按楼层回答', () => {
    const { system, user } = buildFollowupPrompt({
      question: '舞台到底稳不稳？',
      floors,
      context: { headline: '这楼在聊周可可', topics: ['周可可'] },
    });
    expect(system).toContain('只能使用给出的楼层');
    expect(system).toContain('#楼层');
    expect(user).toContain('#812 甲: 周可可的舞台很稳');
    expect(user).toContain('上次分析的结论：这楼在聊周可可');
    expect(user).toContain('问题：舞台到底稳不稳？');
  });

  it('回答里只认给出的楼层，编的楼层直接忽略', () => {
    const cites = extractFloorCitations('见 #812 和 1073楼，另外 #9999 是假的', floors);
    expect(cites.map((x) => x.floor)).toEqual([812, 1073]);
    expect(cites[0]?.excerpt).toBe('周可可的舞台很稳');
  });
});

describe('跨帖候选', () => {
  const entries = [
    { topicId: '1', title: '第七期直播楼' },
    { topicId: '2', title: '闲聊水楼' },
    { topicId: '3', title: '第七期争议讨论' },
    { topicId: '4', title: '另一个组的楼' },
  ];

  it('按标题命中挑相关帖，排除当前帖，数量受限', () => {
    const picked = pickRelatedThreads(entries, '第七期到底发生了什么', 1, '1');
    expect(picked.map((e) => e.topicId)).toEqual(['3']);
  });

  it('没有命中就返回空，不硬塞最近的帖', () => {
    expect(pickRelatedThreads(entries, '完全无关的词', 2, '1')).toEqual([]);
  });
});

describe('跨帖追问：楼层标注出处', () => {
  const floors = [
    { threadId: 't1', threadTitle: '本楼', floor: 12, authorName: '甲', text: '本楼的原文' },
    { threadId: 't2', threadTitle: '旧楼', floor: 7, authorName: '乙', text: '旧楼的原文' },
  ];

  it('多个帖子时每行标出处，模型能分清是哪一楼', () => {
    const { user } = buildFollowupPrompt({
      question: '这两楼什么关系',
      floors,
      threadTitles: { t1: '本楼', t2: '旧楼' },
    });
    expect(user).toContain('#12（出自《本楼》）甲: 本楼的原文');
    expect(user).toContain('#7（出自《旧楼》）乙: 旧楼的原文');
  });

  it('只查本帖时不挂标题，省 token', () => {
    const { user } = buildFollowupPrompt({ question: 'q', floors: [floors[0]!] });
    expect(user).toContain('#12 甲: 本楼的原文');
    expect(user).not.toContain('出自');
  });
});

describe('跨帖候选：标题之外也看结论与实体', () => {
  const entries = [
    { topicId: '1', title: '闲聊水楼', keywords: ['周可可 舞台表现'] },
    { topicId: '2', title: '第七期直播楼', keywords: [] },
    { topicId: '3', title: '完全无关', keywords: ['吃什么'] },
  ];

  it('标题没命中但结论/实体命中也能选中', () => {
    const picked = pickRelatedThreads(entries, '周可可的舞台表现怎么样', 2, undefined);
    expect(picked.map((e) => e.topicId)).toContain('1');
    expect(picked.map((e) => e.topicId)).not.toContain('3');
  });

  it('标题命中权重更高，排在有实体的帖前面', () => {
    const picked = pickRelatedThreads(entries, '第七期 周可可', 2, undefined);
    expect(picked[0]?.topicId).toBe('2');
  });

  it('都命中不了就返回空', () => {
    expect(pickRelatedThreads(entries, '量子力学简史', 3, undefined)).toEqual([]);
  });
});
