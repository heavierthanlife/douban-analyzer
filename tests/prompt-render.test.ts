import { describe, expect, it } from 'vitest';
import type { Comment } from '../src/shared/types.js';
import {
  renderPromptComments,
  buildMapPrompt,
  buildReducePrompt,
  buildStanceClusterPrompt,
} from '../src/analysis/prompts.js';

function comment(patch: Partial<Comment> & { floor: number; text: string }): Comment {
  return {
    id: `c${patch.floor}`,
    floor: patch.floor,
    authorId: 'a1',
    authorName: `用户${patch.floor}`,
    authorIsManager: false,
    text: patch.text,
    likes: patch.likes ?? 0,
    createdAt: '2026-11-27 10:00:00',
    ipLocation: '广东',
    folded: false,
    deleted: false,
    photos: patch.photos ?? 0,
    tags: patch.tags ?? [],
  };
}

describe('prompt 渲染：噪声聚合', () => {
  it('纯图楼层聚合成一行，不再渲染成空白行', () => {
    const comments = [
      comment({ floor: 1, text: '', photos: 2 }),
      comment({ floor: 2, text: '', photos: 1 }),
      comment({ floor: 3, text: '这张图笑死我了这张图笑死我了' }),
    ];
    const out = renderPromptComments(comments, { compressNoise: true });
    expect(out.text).toContain('[聚合] 纯图片楼层 2 层');
    expect(out.text).toContain('#1×2');
    expect(out.mediaCount).toBe(2);
    expect(out.aggregated).toBe(2);
    expect(out.listed).toBe(1);
  });

  it('正文为空但有正文时渲染 [图片×N]', () => {
    const comments = [comment({ floor: 5, text: '', photos: 3 })];
    const out = renderPromptComments(comments, { compressNoise: false });
    expect(out.text).toContain('[图片×3]');
  });

  it('情绪附和数量多时聚合，并给出示例楼层号', () => {
    const comments = Array.from({ length: 12 }, (_, i) =>
      comment({ floor: i + 1, text: i % 2 === 0 ? '啊' : '前排' }),
    );
    const out = renderPromptComments(comments, { compressNoise: true });
    expect(out.text).toContain('[聚合] 纯语气/纯笑声 12 层');
    expect(out.text).toMatch(/#1 啊/);
    expect(out.echoCount).toBe(12);
    expect(out.listed + out.aggregated).toBe(comments.length);
  });

  it('数量少时不聚合，改为精简格式列出', () => {
    const comments = [
      comment({ floor: 1, text: '啊' }),
      comment({ floor: 2, text: '咦' }),
      comment({ floor: 3, text: '这是一条正常长度以上、有信息量的评论' }),
    ];
    const out = renderPromptComments(comments, { compressNoise: true });
    expect(out.text).not.toContain('[聚合] 纯语气/纯笑声');
    expect(out.text).toContain('#1 用户1: 啊');
    expect(out.aggregated).toBe(0);
    expect(out.listed).toBe(3);
  });

  it('短楼层用精简格式：只留楼层号+昵称+正文（有赞才带赞）', () => {
    const comments = [comment({ floor: 7, text: '对啊对啊', tags: ['short'] })];
    const out = renderPromptComments(comments, { compressNoise: true });
    expect(out.text).toBe('#7 用户7: 对啊对啊');
  });

  it('长楼层保留赞，但不再重复逐行的时间/属地', () => {
    const comments = [comment({ floor: 9, text: '一段足够长的评论内容，包含观点和细节。', likes: 5 })];
    const out = renderPromptComments(comments, { compressNoise: true });
    expect(out.text).toContain('👍5');
    expect(out.text).not.toContain('广东');
    expect(out.text).not.toContain('10:00');
  });

  it('关闭压缩时一条不丢', () => {
    const comments = [
      comment({ floor: 1, text: '' , photos: 1 }),
      ...Array.from({ length: 15 }, (_, i) => comment({ floor: i + 2, text: '啊' })),
    ];
    const out = renderPromptComments(comments, { compressNoise: false });
    expect(out.aggregated).toBe(0);
    expect(out.listed).toBe(comments.length);
  });

  it('问句不被当成情绪附和', () => {
    const comments = Array.from({ length: 12 }, (_, i) =>
      comment({ floor: i + 1, text: '谁啊', tags: ['question'] }),
    );
    const out = renderPromptComments(comments, { compressNoise: true });
    expect(out.echoCount).toBe(0);
  });
});


describe('玩梗内容不能被聚合误伤', () => {
  it('「非常好」「使我旋转」这类固定句式必须逐条保留', () => {
    const memes = [
      '非常好',
      '使我旋转',
      '非常好分析',
      '使我摸鱼之魂旋转',
      '笑死',
      '好活',
      '典',
      '太典了',
    ].map((text, i) => comment({ floor: i + 1, text, tags: text.length < 8 ? ['short'] : [] }));
    const out = renderPromptComments(memes, { compressNoise: true });
    expect(out.aggregated).toBe(0);
    for (const meme of memes) expect(out.text).toContain(meme.text);
  });

  it('只有纯笑声/纯语气词/单字重复才聚合', () => {
    const fillers = [
      '啊', '哦', '嗯', '前排', '打卡', '哈哈哈哈', '啊啊啊', '？？？', '！！！',
    ].map((text, i) => comment({ floor: i + 1, text }));
    const out = renderPromptComments(fillers, { compressNoise: true });
    expect(out.aggregated).toBe(fillers.length);
    expect(out.text).toContain('纯语气/纯笑声');
    expect(out.listed).toBe(0);
  });

  it('两个字的实质回应不被聚合', () => {
    const comments = ['笑死', '好活', '绝了', '服了'].map((text, i) => comment({ floor: i + 1, text }));
    const out = renderPromptComments(comments, { compressNoise: true });
    expect(out.aggregated).toBe(0);
    for (const c of comments) expect(out.text).toContain(c.text);
  });

  it('混合场景下守恒且玩梗不丢', () => {
    const comments = [
      ...Array.from({ length: 12 }, (_, i) => comment({ floor: i + 1, text: '哈哈' })),
      comment({ floor: 20, text: '非常好' }),
      comment({ floor: 21, text: '使我旋转' }),
    ];
    const out = renderPromptComments(comments, { compressNoise: true });
    expect(out.listed + out.aggregated).toBe(comments.length);
    expect(out.text).toContain('非常好');
    expect(out.text).toContain('使我旋转');
  });
});

describe('emoji 代号候选', () => {
  it('高频 emoji 会进候选，纯语气 emoji 不进', async () => {
    const { collectAliasCandidates } = await import('../src/analysis/aliases.js');
    const mk = (text: string, floor: number): Comment =>
      ({
        id: `c${floor}`, floor, authorId: 'a', authorName: 'U', authorIsManager: false,
        text, likes: 0, createdAt: '', ipLocation: '', folded: false, deleted: false,
        photos: 0, tags: [],
      }) as Comment;
    const comments = [
      mk('小🐟今天唱得不错，🐟粉满意', 1),
      mk('🐟这首歌好听', 2),
      mk('🐟又上热搜了', 3),
      mk('😂😂😂 笑死', 4),
      mk('🤣🤣', 5),
      mk('😂 真的', 6),
    ];
    const terms = collectAliasCandidates(comments).map((c) => c.term);
    expect(terms).toContain('🐟');
    expect(terms).not.toContain('😂');
    expect(terms).not.toContain('🤣');
  });
});


describe('证据楼层：段归纳要带 commentId，合并才能给出引用', () => {
  const topic = {
    id: '1', title: '测试帖', content: '主楼', groupId: 'g', groupName: '组', abstract: '',
    createTime: '', updateTime: '', commentsCount: 2, readCount: 0, likeCount: 0,
    isPrivate: false, isEvent: false, ipLocation: '',
  };
  const stats = {
    total: 2, declaredTotal: 3, topicCommentsCount: 3, authors: 2, topSpeakers: [], top5Share: 0,
    startAt: '', endAt: '', spanHours: 1, avgIntervalMinutes: 1, charsTotal: 10, avgChars: 5,
    medianChars: 5, shortCount: 0, repeatCount: 0, noiseCount: 0, questionCount: 0, linkCount: 0,
    photoComments: 0, foldedCount: 0, likesSum: 0, withLikes: 0, maxLikes: 0, p50Likes: 0,
    p90Likes: 0, zeroLikeRate: 0, ipDistribution: [], heat: [],
  } as never;

  it('分段提示词明确要求 evidences，并说明 #楼层 怎么取', () => {
    const { system } = buildMapPrompt({
      topic: topic as never,
      stats,
      comments: [comment({ floor: 1072, text: '这楼笑死' })],
      segmentIndex: 0,
      segmentCount: 2,
      mode: 'chat',
    });
    expect(system).toContain('evidences');
    expect(system).toContain('#楼层');
  });

  it('合并提示词把每条的楼层号摆出来，供 citations 挑', () => {
    const { system, user } = buildReducePrompt({
      topic: topic as never,
      stats,
      digests: [
        {
          points: [
            { claim: '大家在聊某件事', quotes: ['原文'], speakers: ['用户1'], sentiment: 'neutral', evidences: ['1072', '1083'] },
          ],
          standouts: [{ commentId: '1124', reason: '好笑' }],
          openQuestions: [],
        },
      ],
      mode: 'chat',
      maxTopics: 12,
    });
    expect(user).toContain('[楼层 1072,1083]');
    expect(system).toContain('citations 里填**楼层号**');
  });

  it('合并提示词提示：没有楼层号的要点不要硬编引用', () => {
    const { system } = buildReducePrompt({
      topic: topic as never,
      stats,
      digests: [
        {
          points: [{ claim: '没标楼层的结论', quotes: [], speakers: [], sentiment: 'neutral', evidences: [] }],
          standouts: [],
          openQuestions: [],
        },
      ],
      mode: 'chat',
      maxTopics: 12,
    });
    expect(system).toContain('不要硬编');
    expect(system).toContain('脱敏');
  });
});

describe('立场分布与观点聚类提示词', () => {
  const topicLike = { id: 't1', title: '测试帖', content: '正文', groupId: 'g', groupName: '组' };
  const statsLike = {
    total: 300,
    declaredTotal: 320,
    topicCommentsCount: 320,
    authors: 40,
    topSpeakers: [],
    top5Share: 0,
    startAt: '',
    endAt: '',
    spanHours: 10,
    avgIntervalMinutes: 2,
    charsTotal: 1000,
    avgChars: 20,
    medianChars: 18,
    shortCount: 10,
    repeatCount: 4,
    noiseCount: 2,
    questionCount: 3,
    linkCount: 1,
    photoComments: 2,
    foldedCount: 0,
    likesSum: 120,
    withLikes: 20,
    maxLikes: 50,
    p50Likes: 1,
    p90Likes: 5,
    zeroLikeRate: 0.5,
    ipDistribution: [],
    heat: [],
  } as never;
  const emptyDigests = [{ points: [], standouts: [], openQuestions: [] }];
  const mk = (mode: 'chat' | 'event' | 'mixed') =>
    buildReducePrompt({
      topic: topicLike as never,
      stats: statsLike,
      digests: emptyDigests,
      mode,
      maxTopics: 12,
    }).system;

  it('事件楼要求输出 stances，闲聊楼不要求', () => {
    const event = mk('event');
    expect(event).toContain('立场/争议');
    expect(event).toContain('"stances"');
    expect(event).toContain('side 只能是 pro / con / mixed');

    const chat = mk('chat');
    expect(chat).not.toContain('立场/争议');
    expect(chat).not.toContain('"stances"');
  });

  it('观点聚类提示词带上立场、论点与楼层号，并禁止新增观点', () => {
    const { system, user } = buildStanceClusterPrompt(
      [
        {
          label: '支持 A',
          side: 'pro',
          share: 60,
          points: [{ claim: '唱功稳', citations: ['1072'] }],
        },
        {
          label: '反对 A',
          side: 'con',
          share: 40,
          points: [{ claim: '靠剪辑', citations: ['1083'] }],
        },
      ],
      '测试帖子',
    );
    expect(user).toContain('【支持 A】（支持）');
    expect(user).toContain('[楼层 1072]');
    expect(system).toContain('观点聚类');
    expect(system).toContain('只能合并给定材料里出现过的论点');
    expect(system).toContain('citations 只能填材料里出现过的楼层号');
  });
});

describe('观点聚类用各段原始论点', () => {
  it('给了 rawPoints 就一并塞进 prompt，楼层号保留', () => {
    const { user } = buildStanceClusterPrompt(
      [{ label: '支持 A', side: 'pro', share: 100, points: [{ claim: '唱功稳', citations: ['1072'] }] }],
      '测试帖',
      [
        { claim: '有人说修音', sentiment: 'neg', evidences: ['1083', '1084'] },
        { claim: '现场很稳', sentiment: 'pos', evidences: [] },
      ],
    );
    expect(user).toContain('各段原始要点');
    expect(user).toContain('有人说修音（neg）[楼层 1083,1084]');
    expect(user).toContain('现场很稳（pos）');
  });

  it('没有 rawPoints 时不出现这一段（向后兼容）', () => {
    const { user } = buildStanceClusterPrompt(
      [{ label: '支持 A', side: 'pro', share: 100, points: [{ claim: '稳', citations: ['1'] }] }],
      '测试帖',
    );
    expect(user).not.toContain('各段原始要点');
  });
});
