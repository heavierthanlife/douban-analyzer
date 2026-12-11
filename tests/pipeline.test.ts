import { describe, expect, it } from 'vitest';
import type { ChatMessage, LlmResponse, Topic } from '../src/shared/types.js';
import type { DoubanClient } from '../src/data/douban-client.js';
import { runAnalysis } from '../src/analysis/pipeline.js';
import { DEFAULT_SETTINGS } from '../src/background/storage.js';
import { loadFixture, toRawComments } from './fixtures.js';
import { collectAliasCandidates, parseAliasTable } from '../src/analysis/aliases.js';
import { maskAuthors, normalizeComments } from '../src/data/normalizer.js';

const fixture = loadFixture();
const RAW = toRawComments(fixture);
const validId = RAW[3]?.id as string;
const validText = fixture.comments[3]?.text ?? '';

function fakeClient(raw = RAW, topicPatch: Partial<Topic> = {}): DoubanClient {
  const topic: Topic = {
    ...fixture.topic,
    ...topicPatch,
  };
  return {
    getTopic: async () => topic,
    listComments: async () => ({ comments: raw, total: raw.length }),
    allComments: async (_id: string, opts?: { onProgress?: (l: number, t: number, p: number) => void }) => {
      opts?.onProgress?.(raw.length, raw.length, 1);
      return { comments: raw, total: raw.length, pages: 1 };
    },
  } as unknown as DoubanClient;
}

/** 150 层的小样本：保证落在单段预算内，用来测"一次直出"路径 */
const SMALL = RAW.slice(0, 150);

const RESULT_JSON = JSON.stringify({
  mode: 'chat',
  headline: '这是个闲聊楼，大家在聊节目和日常',
  topics: [
    {
      entity: '周可可',
      description: '反复被提到的人物，讨论集中在节目表现上。',
      hotness: '🔥🔥🔥',
      sentiment: 'mixed',
      citations: [validId, 'not-a-real-id'],
    },
  ],
  hotComments: [{ commentId: validId, why: '被多人接话' }],
  highlights: [
    { label: '金句', quote: '这段引文根本不存在于原文里', commentId: validId },
    { label: '真金句', quote: validText.slice(0, 8), commentId: validId },
  ],
  caveats: ['样本仅覆盖部分楼层'],
});

interface Recorder {
  labels: string[];
  prompts: ChatMessage[][];
}

function makeChat(handler: (label: string, index: number) => string, rec: Recorder) {
  return async (req: { messages: ChatMessage[]; label: string }): Promise<LlmResponse> => {
    rec.labels.push(req.label);
    rec.prompts.push(req.messages);
    return { text: handler(req.label, rec.labels.length - 1), latencyMs: 1 };
  };
}

describe('分析管线（单段直出）', () => {
  it('跑通并清洗引用：假引用被删、错误引文被删、正确引文保留', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'https://www.douban.com/group/topic/1/',
      client: fakeClient(SMALL),
      chat: makeChat(() => RESULT_JSON, rec) as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'deep', resolveAliases: false },
      contextWindow: 1_000_000,
    });

    expect(rec.labels).toHaveLength(1);
    // 假 id 被剔除，真 id 保留
    expect(out.result.topics[0]?.citations).toEqual([validId]);
    // 引文与原文不符的高亮被丢弃，只留下真的那条
    expect(out.result.highlights).toHaveLength(1);
    expect(out.result.highlights[0]?.label).toBe('真金句');
    // 热评补上了楼层号
    expect(out.result.hotComments[0]?.floor).toBe(4);
    expect(out.warnings.join()).toContain('引文与原文不符');
    // 模式由代码决定，不听模型的
    expect(out.result.mode).toBe('chat');
    expect(out.citations.map((c) => c.id)).toContain(validId);
  });
});

describe('分析管线（多段 map-reduce）', () => {
  it('切多段时，所有楼层都进过提示词，不丢楼', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'https://www.douban.com/group/topic/1/',
      client: fakeClient(),
      chat: makeChat((label) => {
        if (label === '合并') return RESULT_JSON;
        return JSON.stringify({
          points: [{ claim: '这段在聊节目', quotes: [], speakers: [], sentiment: 'neutral' }],
          standouts: [],
          openQuestions: [],
        });
      }, rec) as never,
      // 这条测"分段一条不丢"，所以关掉噪声聚合，逐层校验
      settings: { ...DEFAULT_SETTINGS, budget: 'eco', resolveAliases: false, compressNoise: false },
      contextWindow: 16_000,
    });

    const mapLabels = rec.labels.filter((l) => l.startsWith('段 '));
    expect(mapLabels.length).toBeGreaterThan(1);
    expect(rec.labels[rec.labels.length - 1]).toBe('合并');

    // 每一层的 #楼层 至少出现在某一段的提示词里
    const allPrompts = rec.prompts.map((msgs) => msgs.map((m) => m.content).join('\n')).join('\n');
    const missing = fixture.comments
      .map((c) => `#${c.floor} `)
      .filter((tag) => !allPrompts.includes(tag));
    expect(missing).toEqual([]);
    expect(out.result.topics.length).toBeGreaterThan(0);
  });
});

describe('分析管线（推理模型只写思考过程）', () => {
  it('段输出被英文思考占满时，拆成两半重试并恢复，不再留"未返回可解析 JSON"', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    const digest = JSON.stringify({
      points: [{ claim: '这段在聊节目', quotes: [], speakers: [], sentiment: 'neutral' }],
      standouts: [],
      openQuestions: [],
    });
    const prose = 'Let me analyze this task. I need to extract structured claims from a casual chat…';
    const chat = async (req: { messages: ChatMessage[]; label: string }): Promise<LlmResponse> => {
      rec.labels.push(req.label);
      rec.prompts.push(req.messages);
      if (req.label === '合并') return { text: RESULT_JSON, latencyMs: 1 };
      if (
        /^段 \d+$/.test(req.label) ||
        req.label.includes('精简重试') ||
        req.label === '修复 JSON'
      ) {
        return { text: prose, latencyMs: 1, finishReason: 'length' };
      }
      return { text: digest, latencyMs: 1, finishReason: 'stop' };
    };
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: fakeClient(),
      chat: chat as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'eco', resolveAliases: false, compressNoise: false },
      contextWindow: 16_000,
    });

    // 第一段失败后会拆半（标签带 -1/-2），并且最终能合并
    expect(rec.labels.some((l) => /^段 \d+-\d+$/.test(l))).toBe(true);
    expect(rec.labels[rec.labels.length - 1]).toBe('合并');
    expect(out.result.topics.length).toBeGreaterThan(0);
    // 不把"未返回可解析 JSON"这种失败噪音留到结果页
    expect(out.warnings.some((w) => w.includes('未返回可解析'))).toBe(false);
    expect(out.warnings.some((w) => w.includes('已跳过'))).toBe(false);
    // 最后一句硬约束确实进了 user 消息
    const firstUser = rec.prompts[0]?.find((m) => m.role === 'user')?.content ?? '';
    expect(firstUser).toContain('第一个字符必须是 {');
  });
});

describe('分析管线（容错）', () => {
  it('第一次返回垃圾时，会走修复并成功', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: fakeClient(SMALL),
      chat: makeChat((label) => (label === '修复 JSON' ? RESULT_JSON : '抱歉我无法完成'), rec) as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'deep', resolveAliases: false },
      contextWindow: 1_000_000,
    });
    expect(rec.labels).toEqual(['分析', '修复 JSON']);
    expect(out.result.topics.length).toBe(1);
  });

  it('结构不合规时也会尝试修复', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    const bad = JSON.stringify({ mode: 'chat' }); // 缺 headline / topics
    await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: fakeClient(SMALL),
      chat: makeChat((label) => (label === '修复 JSON' ? RESULT_JSON : bad), rec) as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'deep', resolveAliases: false },
      contextWindow: 1_000_000,
    });
    expect(rec.labels).toContain('修复 JSON');
  });

  it('全程失败时降级为纯文本摘要，而不是抛错', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: fakeClient(SMALL),
      chat: makeChat((label) => (label === '兜底摘要' ? '这个楼主要在聊节目和日常。' : 'nope'), rec) as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'deep', resolveAliases: false },
      contextWindow: 1_000_000,
    });
    expect(rec.labels).toContain('兜底摘要');
    expect(out.result.headline).toContain('这个楼');
    expect(out.result.caveats.join()).toContain('降级');
  });

  it('0 楼层时不调用模型，而且必须报错（不能存成"分析成功"）', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    await expect(
      runAnalysis({
        topicId: '1',
        url: 'x',
        client: fakeClient([]),
        chat: makeChat(() => RESULT_JSON, rec) as never,
        settings: { ...DEFAULT_SETTINGS, resolveAliases: false },
        contextWindow: 100_000,
      }),
    ).rejects.toThrow(/没有返回任何可读楼层|无法分析/);
    expect(rec.labels).toHaveLength(0);
  });
});

describe('增量', () => {
  it('有 previous 且锚点命中时，只把新增楼层送进提示词', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    const anchor = fixture.comments[600];
    const previous = {
      schemaVersion: 2 as const,
      topicId: fixture.topic.id,
      groupId: fixture.topic.groupId,
      groupName: fixture.topic.groupName,
      url: 'x',
      title: 't',
      analyzedAt: Date.now(),
      total: 601,
      lastCommentId: anchor?.id as string,
      stats: {} as never,
      aliases: { groups: [] },
      result: {
        mode: 'chat' as const,
        headline: '上次结论',
        topics: [],
        hotComments: [],
        highlights: [],
        caveats: [],
      },
      provider: { id: 'deepseek', model: 'm' },
    };
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: fakeClient(),
      chat: makeChat(() => RESULT_JSON, rec) as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'deep', resolveAliases: false, compressNoise: false },
      contextWindow: 1_000_000,
      previous,
    });

    expect(out.incremental.isIncremental).toBe(true);
    expect(out.incremental.added).toBe(fixture.comments.length - 601);
    const prompt = rec.prompts[0]?.map((m) => m.content).join('\n') ?? '';
    // 新增楼层在提示词里，靠前的旧楼层不在
    expect(prompt).toContain(`#${fixture.comments[fixture.comments.length - 1]?.floor} `);
    expect(prompt).not.toContain('#1 ');
  });
});

describe('脱敏', () => {
  it('开启后昵称被替换为「用户N」，且楼层数不变', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: fakeClient(SMALL),
      chat: makeChat(() => RESULT_JSON, rec) as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'deep', maskNicknames: true, resolveAliases: false },
      contextWindow: 1_000_000,
    });
    const prompt = rec.prompts[0]?.map((m) => m.content).join('\n') ?? '';
    expect(prompt).toContain('用户1:');
    expect(out.total).toBe(SMALL.length);
    // 原始昵称不应出现
    const sampleName = fixture.comments[0]?.authorName as string;
    expect(prompt).not.toContain(`${sampleName}:`);
  });
});


describe('代号 / 别名归并', () => {
  // 用真实候选构造测试数据：模型只能从候选里挑，不能凭空编
  const smallComments = normalizeComments(toRawComments({ ...fixture, comments: fixture.comments.slice(0, 150) }));
  const cands = collectAliasCandidates(smallComments);
  const canonical = cands[0]?.term ?? '甲';
  const alias = cands[1]?.term ?? '乙';
  const ALIAS_JSON = JSON.stringify({
    groups: [
      { canonical, aliases: [alias] },
      { canonical: '单人组应被丢弃', aliases: [] },
    ],
  });

  it('候选里能抽出真实的拼音缩写', () => {
    expect(cands.length).toBeGreaterThan(0);
    expect(cands[0]?.count).toBeGreaterThanOrEqual(4);
    // 真实楼里确实有拼音缩写（如 zgcj / rze 这类）
    expect(cands.some((c) => /^[A-Za-z][A-Za-z0-9]{1,4}$/.test(c.term))).toBe(true);
  });

  it('会先做一次代号归并，并把对照表塞进后续 prompt', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: fakeClient(SMALL),
      chat: makeChat((label) => (label === '代号对照' ? ALIAS_JSON : RESULT_JSON), rec) as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'deep', resolveAliases: true },
      contextWindow: 1_000_000,
    });

    expect(rec.labels[0]).toBe('代号对照');
    const analysisPrompt =
      rec.prompts[rec.labels.indexOf('分析')]?.map((m) => m.content).join('\n') ?? '';
    expect(analysisPrompt).toContain('代号对照');
    expect(analysisPrompt).toContain(`${canonical} ← ${alias}`);
    // 单成员组被丢掉
    expect(out.aliases.groups.map((g) => g.canonical)).toEqual([canonical]);
  });

  it('有词典时，把候选词攒下的原句一起发给归并模型（不再只有次数）', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: fakeClient(SMALL),
      chat: makeChat(
        (label) => (label === '代号对照' ? JSON.stringify({ groups: [] }) : RESULT_JSON),
        rec,
      ) as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'deep', resolveAliases: true },
      contextWindow: 1_000_000,
      lexiconLoader: async () => ({
        groupId: fixture.topic.groupId,
        groupName: '我离不开音综',
        entries: [],
        pending: {
          zzz: {
            term: 'zzz',
            count: 6,
            topicIds: ['t-old', 't-older'],
            samples: ['zzz 的舞台太稳了'],
          },
          yyy: {
            term: 'yyy',
            count: 7,
            topicIds: ['t-old', 't-older'],
            samples: ['有人说 yyy 是顶流'],
          },
        },
        updatedAt: 1,
      }),
    });
    const aliasPrompt =
      rec.prompts[rec.labels.indexOf('代号对照')]?.map((m) => m.content).join('\n') ?? '';
    expect(aliasPrompt).toContain('zzz（出现 6 次）「zzz 的舞台太稳了」');
    expect(aliasPrompt).toContain('「有人说 yyy 是顶流」');
  });

  it('只是候选里出现过的代号才收（防幻觉）', () => {
    // 用一个只含特定词的样本，模型返回一个不在候选里的别名应被过滤
    const table = parseAliasTable(
      { groups: [{ canonical: '周可可', aliases: ['zkk', '根本不存在xxx'] }] },
      new Set(['周可可', 'zkk']),
    );
    expect(table?.groups[0]?.aliases).toEqual(['zkk']);
  });

  it('增量分析会复用上次的对照表', async () => {
    const anchor = fixture.comments[600];
    const rec: Recorder = { labels: [], prompts: [] };
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: fakeClient(),
      chat: makeChat((label) => (label === '代号对照' ? JSON.stringify({ groups: [] }) : RESULT_JSON), rec) as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'deep', resolveAliases: true },
      contextWindow: 1_000_000,
      previous: {
        schemaVersion: 2,
        topicId: fixture.topic.id,
        groupId: fixture.topic.groupId,
        groupName: fixture.topic.groupName,
        url: 'x',
        title: 't',
        analyzedAt: Date.now(),
        total: 601,
        lastCommentId: anchor?.id as string,
        stats: {} as never,
        aliases: { groups: [{ canonical: '老代号', aliases: ['lb'] }] },
        result: { mode: 'chat', headline: '', topics: [], hotComments: [], highlights: [], caveats: [] },
        provider: { id: 'deepseek', model: 'm' },
      },
    });
    expect(out.aliases.groups[0]?.canonical).toBe('老代号');
  });
});


describe('脱敏边界（不能动正文）', () => {
  it('只替换作者字段，正文一个字都不改', () => {
    const raw = toRawComments({
      ...fixture,
      comments: fixture.comments.map((c) => ({ ...c, authorName: '许飞' })),
    });
    const normalized = normalizeComments(raw);
    const masked = maskAuthors(normalized, fixture.topic.title);
    // 作者名被脱敏
    expect(masked.comments.every((c) => c.authorName.startsWith('用户'))).toBe(true);
    // 正文完全没被动
    expect(masked.comments.map((c) => c.text)).toEqual(normalized.map((c) => c.text));
  });
});


describe('噪声聚合与楼层守恒', () => {
  it('聚合后的 listed + aggregated 恒等于总楼层', async () => {
    const { renderPromptComments } = await import('../src/analysis/prompts.js');
    const { normalizeComments } = await import('../src/data/normalizer.js');
    const small = normalizeComments(toRawComments({ ...fixture, comments: fixture.comments.slice(0, 200) }));
    const rendered = renderPromptComments(small, { compressNoise: true });
    expect(rendered.listed + rendered.aggregated).toBe(small.length);
    // 聚合行里必须写明被聚合了多少层，模型才知道有这回事
    if (rendered.aggregated > 0) {
      expect(rendered.text).toContain(`[聚合]`);
    }
  });
});


describe('结构化输出失败的两个真原因', () => {
  it('被 max_tokens 截断时，自动用「精简模式」重发一次并成功', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'https://www.douban.com/group/topic/1/',
      client: fakeClient(SMALL),
      chat: (async (req: { messages: ChatMessage[]; label: string }) => {
        rec.labels.push(req.label);
        if (req.label.includes('精简重试')) {
          return { text: RESULT_JSON, latencyMs: 1, finishReason: 'stop' };
        }
        // 第一次：JSON 被截断（finish_reason=length）
        return {
          text: '{"mode":"chat","headline":"说到一半就没了","topics":[{"entity":"周可可","descr',
          latencyMs: 1,
          finishReason: 'length',
        };
      }) as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'balanced' },
      contextWindow: 1_000_000,
    });

    expect(rec.labels.filter((l) => l.includes('精简重试'))).toHaveLength(1);
    expect(out.result.headline).toBe(JSON.parse(RESULT_JSON).headline);
    // 重试成功 = 结果完整，不再把"段 x 超长"当成用户可见的警告
    expect(out.warnings.some((w) => w.includes('精简') || w.includes('超长'))).toBe(false);
  });

  it('普通解析失败（没被截断）不额外发精简请求，走修复器', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    await runAnalysis({
      topicId: fixture.topic.id,
      url: 'https://www.douban.com/group/topic/1/',
      client: fakeClient(SMALL),
      chat: (async (req: { label: string }) => {
        rec.labels.push(req.label);
        if (req.label === '修复 JSON') return { text: RESULT_JSON, latencyMs: 1, finishReason: 'stop' };
        return { text: '抱歉，我不能这么做。', latencyMs: 1, finishReason: 'stop' };
      }) as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'balanced' },
      contextWindow: 1_000_000,
    });
    expect(rec.labels).not.toContain('分析·精简重试');
    expect(rec.labels).toContain('修复 JSON');
  });
});


describe('字段超长不该被当成"失败"（真实原因）', () => {
  it('headline/description 超长时自动容错使用，不降级成纯文本摘要', async () => {
    const tooLong = JSON.stringify({
      mode: 'chat',
      headline: '结'.repeat(200),
      topics: [
        {
          entity: '周可可',
          description: '很长的描述'.repeat(80),
          hotness: '🔥',
          sentiment: 'neutral',
          citations: [],
        },
      ],
      hotComments: [],
      highlights: [],
      caveats: [],
    });

    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'https://www.douban.com/group/topic/1/',
      client: fakeClient(SMALL),
      chat: (async () => ({ text: tooLong, latencyMs: 1, finishReason: 'stop' })) as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'balanced' },
      contextWindow: 1_000_000,
    });

    expect(out.result.topics.length).toBeGreaterThan(0);
    expect(out.result.topics[0]?.entity).toBe('周可可');
    expect(out.result.caveats.some((c) => c.includes('降级'))).toBe(false);
    expect(out.warnings.some((w) => w.includes('格式偏差'))).toBe(true);
  });
});


describe('模型把结果包了一层 / 放在思考里', () => {
  it('返回数组根（[{...}]）也能用', async () => {
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'https://www.douban.com/group/topic/1/',
      client: fakeClient(SMALL),
      chat: (async () => ({
        text: `[${JSON.stringify({
          mode: 'chat',
          headline: '数组包着的结论',
          topics: [{ entity: '周可可', description: '数组里的描述', hotness: '🔥', sentiment: 'neutral', citations: [] }],
          hotComments: [],
          highlights: [],
          caveats: [],
        })}]`,
        latencyMs: 1,
        finishReason: 'stop',
      })) as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'balanced' },
      contextWindow: 1_000_000,
    });
    expect(out.result.headline).toBe('数组包着的结论');
    expect(out.result.topics.length).toBe(1);
    expect(out.result.caveats.some((c) => c.includes('降级'))).toBe(false);
  });

  it('直接返回话题数组（没有外层对象）也能用', async () => {
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'https://www.douban.com/group/topic/1/',
      client: fakeClient(SMALL),
      chat: (async () => ({
        text: JSON.stringify([
          { entity: '周可可', description: '裸数组里的描述', hotness: '🔥', sentiment: 'neutral', citations: [] },
        ]),
        latencyMs: 1,
        finishReason: 'stop',
      })) as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'balanced' },
      contextWindow: 1_000_000,
    });
    expect(out.result.topics.length).toBe(1);
    expect(out.result.topics[0]?.entity).toBe('周可可');
    expect(out.result.caveats.some((c) => c.includes('降级'))).toBe(false);
  });

  it('包在 {result:{...}} 里也能用', async () => {
    const inner = {
      mode: 'chat',
      headline: '包一层的结论',
      topics: [{ entity: '周可可', description: '包一层的描述', hotness: '🔥', sentiment: 'neutral', citations: [] }],
      hotComments: [],
      highlights: [],
      caveats: [],
    };
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'https://www.douban.com/group/topic/1/',
      client: fakeClient(SMALL),
      chat: (async () => ({ text: JSON.stringify({ result: inner }), latencyMs: 1, finishReason: 'stop' })) as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'balanced' },
      contextWindow: 1_000_000,
    });
    expect(out.result.headline).toBe('包一层的结论');
  });

  it('正文是散文、JSON 在 reasoning 里时也能取到', async () => {
    const inner = JSON.stringify({
      mode: 'chat',
      headline: '思考里的结论',
      topics: [{ entity: '周可可', description: '思考里的描述', hotness: '🔥', sentiment: 'neutral', citations: [] }],
      hotComments: [],
      highlights: [],
      caveats: [],
    });
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'https://www.douban.com/group/topic/1/',
      client: fakeClient(SMALL),
      chat: (async () => ({
        text: '好的，我先梳理一下这个楼的内容……',
        reasoning: inner,
        latencyMs: 1,
        finishReason: 'stop',
      })) as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'balanced' },
      contextWindow: 1_000_000,
    });
    expect(out.result.headline).toBe('思考里的结论');
  });
});


describe('引用可以填楼层号（模型看到的就是 #楼层）', () => {
  it('模型返回 #层号 时，自动换成 commentId，不会被当成无效引用丢掉', async () => {
    const target = fixture.comments.find((c) => c.floor > 10) ?? fixture.comments[0];
    if (!target) throw new Error('fixture too small');
    const result = {
      mode: 'chat',
      headline: '引用用楼层号的结论',
      topics: [
        {
          entity: '周可可',
          description: '这条引用写的是楼层号',
          hotness: '🔥',
          sentiment: 'neutral',
          citations: [`#${target.floor}`, `${target.floor}层`],
        },
      ],
      hotComments: [{ commentId: String(target.floor), why: '用楼层号指的热评' }],
      highlights: [],
      caveats: [],
    };
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'https://www.douban.com/group/topic/1/',
      client: fakeClient(SMALL),
      chat: (async () => ({ text: JSON.stringify(result), latencyMs: 1, finishReason: 'stop' })) as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'balanced' },
      contextWindow: 1_000_000,
    });
    expect(out.result.topics[0]?.citations).toContain(target.id);
    expect(out.result.hotComments[0]?.commentId).toBe(target.id);
    expect(out.warnings.some((w) => w.includes('没有可验证的楼层引用'))).toBe(false);
  });
});

describe('立场分布与观点聚类', () => {
  /** 两个立场：一个用真实楼层 4，一个用编造楼层 */
  function stanceResult(stances: unknown[]): string {
    return JSON.stringify({ ...JSON.parse(RESULT_JSON), stances });
  }

  const okStances = [
    {
      label: '支持周可可',
      side: 'pro',
      share: 60,
      points: [{ claim: '唱功稳', citations: ['4'] }],
    },
    {
      label: '认为靠剪辑',
      side: 'con',
      share: 40,
      points: [{ claim: '现场不稳是修音', citations: ['4'] }],
    },
  ];

  it('事件楼会多调一次做观点聚类，并把楼层号换成 commentId', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: fakeClient(SMALL),
      chat: makeChat((label) => {
        if (label === '立场聚类') {
          return JSON.stringify({
            clusters: [
              {
                label: '唱功之争',
                side: 'mixed',
                summary: '一方觉得稳，一方觉得修音',
                citations: ['4'],
              },
            ],
          });
        }
        return stanceResult(okStances);
      }, rec) as never,
      settings: {
        ...DEFAULT_SETTINGS,
        budget: 'deep',
        resolveAliases: false,
        modeDetection: false,
        stanceClustering: true,
      },
      contextWindow: 1_000_000,
    });

    expect(rec.labels).toContain('立场聚类');
    const stances = out.result.stances ?? [];
    expect(stances).toHaveLength(2);
    expect(stances[0]?.label).toBe('支持周可可');
    expect(stances[0]?.share).toBe(60);
    expect(stances[0]?.points[0]?.citations).toEqual([validId]);
    const clusters = out.result.opinionClusters ?? [];
    expect(clusters).toHaveLength(1);
    expect(clusters[0]?.citations).toEqual([validId]);
  });

  it('观点聚类失败只降级，不影响主结果', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: fakeClient(SMALL),
      chat: makeChat((label) => {
        if (label === '立场聚类') throw new Error('boom');
        return stanceResult(okStances);
      }, rec) as never,
      settings: {
        ...DEFAULT_SETTINGS,
        budget: 'deep',
        resolveAliases: false,
        modeDetection: false,
        stanceClustering: true,
      },
      contextWindow: 1_000_000,
    });

    expect(out.result.stances).toHaveLength(2);
    expect(out.result.opinionClusters ?? []).toHaveLength(0);
    expect(out.warnings.join()).toContain('观点聚类失败');
    // 主结果还在：话题没有被清空
    expect(out.result.topics.length).toBeGreaterThan(0);
  });

  it('论点楼层对不上的立场整条丢掉，并留下提示', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: fakeClient(SMALL),
      chat: makeChat(
        () =>
          stanceResult([
            { label: '支持方', side: 'pro', share: 50, points: [{ claim: '编造的论据', citations: ['999999'] }] },
            { label: '反对方', side: 'con', share: 50, points: [{ claim: '真论据', citations: ['4'] }] },
          ]),
        rec,
      ) as never,
      settings: {
        ...DEFAULT_SETTINGS,
        budget: 'deep',
        resolveAliases: false,
        modeDetection: false,
        stanceClustering: true,
      },
      contextWindow: 1_000_000,
    });

    expect(out.result.stances).toHaveLength(1);
    expect(out.result.stances?.[0]?.label).toBe('反对方');
    expect(out.warnings.join()).toContain('条立场没有可验证的论点楼层');
    // 只剩一方，不应该再触发聚类调用
    expect(rec.labels).not.toContain('立场聚类');
  });

  it('模型没给 share 时按有效引用数推算比例', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: fakeClient(SMALL),
      chat: makeChat(
        () =>
          stanceResult([
            { label: 'A 方', side: 'pro', points: [{ claim: '论据一', citations: ['4'] }] },
            {
              label: 'B 方',
              side: 'con',
              points: [
                { claim: '论据二', citations: ['4'] },
                { claim: '论据三', citations: ['4'] },
              ],
            },
          ]),
        rec,
      ) as never,
      settings: {
        ...DEFAULT_SETTINGS,
        budget: 'deep',
        resolveAliases: false,
        modeDetection: false,
        stanceClustering: true,
      },
      contextWindow: 1_000_000,
    });
    const shares = (out.result.stances ?? []).map((s) => s.share);
    // 1 条 vs 2 条有效引用 → 33 / 67
    expect(shares).toEqual([33, 67]);
  });

  it('闲聊楼不输出立场，也不做聚类调用', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: fakeClient(SMALL),
      chat: makeChat(() => stanceResult(okStances), rec) as never,
      settings: {
        ...DEFAULT_SETTINGS,
        budget: 'deep',
        resolveAliases: false,
        modeDetection: true,
        stanceClustering: true,
      },
      contextWindow: 1_000_000,
    });
    // fixture 是闲聊楼；就算模型给了 stances 也不该触发聚类
    expect(rec.labels).not.toContain('立场聚类');
    expect(out.result.mode).toBe('chat');
  });
});

describe('花钱上限与花费回报', () => {
  const base = {
    topicId: fixture.topic.id,
    url: 'https://www.douban.com/group/topic/1/',
    client: fakeClient(SMALL),
    settings: { ...DEFAULT_SETTINGS, budget: 'deep' as const, resolveAliases: false },
    contextWindow: 1_000_000,
  };

  it('开跑前先把预估报给用户（还在抓楼、一次模型都没叫的时候）', async () => {
    const events: { stage: string; message: string }[] = [];
    await runAnalysis({
      ...base,
      chat: makeChat(() => RESULT_JSON, { labels: [], prompts: [] }) as never,
      spend: { price: { input: 2, output: 8 }, limitCny: 100 },
      onProgress: (e) => events.push({ stage: e.stage, message: e.message }),
    });
    const est = events.find((e) => e.message.includes('预计输入'));
    expect(est).toBeTruthy();
    expect(est?.message).toContain('单次上限');
  });

  it('正常跑完会回报本次估算花费', async () => {
    const out = await runAnalysis({
      ...base,
      chat: makeChat(() => RESULT_JSON, { labels: [], prompts: [] }) as never,
      spend: { price: { input: 2, output: 8 }, limitCny: 100 },
    });
    expect(typeof out.costCny).toBe('number');
    expect(out.costCny).toBeGreaterThan(0);
  });

  it('超上限就停，并且说清楚停在第几次调用（不静默截断）', async () => {
    const rec: Recorder = { labels: [], prompts: [] };
    await expect(
      runAnalysis({
        ...base,
        chat: makeChat(() => RESULT_JSON, rec) as never,
        // 单价给到离谱 + 上限给到几乎为零：第一次调用就该被拦住
        spend: { price: { input: 1_000, output: 1_000 }, limitCny: 0.001 },
      }),
    ).rejects.toThrow(/单次预算上限/);
    // 被拦住 = 一次都没真正发出去
    expect(rec.labels).toHaveLength(0);
  });

  it('不传 spend（拿不到单价）时不出金额，也不设上限', async () => {
    const out = await runAnalysis({
      ...base,
      chat: makeChat(() => RESULT_JSON, { labels: [], prompts: [] }) as never,
    });
    expect(out.costCny).toBeUndefined();
  });
});

describe('分段失败真实原因保留', () => {
  it('分段调用抛错并全部失败后，warnings 带出真实错误原因而不是吞掉', async () => {
    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'https://www.douban.com/group/topic/1/',
      client: fakeClient(toRawComments(fixture)),
      chat: (async (req: { label: string }) => {
        if (req.label === '兜底摘要') {
          return { text: '这是纯文本兜底总结内容。', latencyMs: 1, finishReason: 'stop' };
        }
        throw new Error('模型在思考阶段耗尽了输出额度（max_output_tokens）');
      }) as never,
      settings: { ...DEFAULT_SETTINGS, budget: 'eco', resolveAliases: false, compressNoise: false },
      contextWindow: 4_096,
    });
    expect(out.warnings.some((w) => w.includes('未能产出结构化结果') && w.includes('max_output_tokens'))).toBe(true);
  });
});
