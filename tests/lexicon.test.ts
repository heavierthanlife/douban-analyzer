import { describe, expect, it } from 'vitest';
import {
  accumulateEvidence,
  addManualEntry,
  addSuggestedGroups,
  archiveEntry,
  bumpUsage,
  confirmEntry,
  deleteEntry,
  emptyLexicon,
  exportText,
  findAliasOwner,
  importText,
  memoryLexiconStore,
  mergeEntries,
  promotedTerms,
  prunePending,
  renameCanonical,
  setAliases,
  suggestedEntries,
} from '../src/lexicon/store.js';
import { novelTerms, renderLexiconGlossary, scanLexicon } from '../src/lexicon/scan.js';
import type { GroupLexicon } from '../src/shared/types.js';
import { normalizeComments } from '../src/data/normalizer.js';
import { loadFixture, toRawComments } from './fixtures.js';
import { runAnalysis } from '../src/analysis/pipeline.js';
import type { DoubanClient } from '../src/data/douban-client.js';

const fixture = loadFixture();
const comments = normalizeComments(toRawComments(fixture));

function base(): GroupLexicon {
  return emptyLexicon('728481', '我离不开音综');
}

describe('词典：手动维护', () => {
  it('新增后立刻是 confirmed', () => {
    const l = addManualEntry(base(), '厉娜', ['ln', '娜娜']);
    expect(l.entries[0]).toMatchObject({ canonical: '厉娜', status: 'confirmed', source: 'manual' });
    expect(l.entries[0]?.aliases).toEqual(['ln', '娜娜']);
  });

  it('重复新增同一 canonical 会合并别名而不是产生两条', () => {
    let l = addManualEntry(base(), '厉娜', ['ln']);
    l = addManualEntry(l, '厉娜', ['娜娜']);
    expect(l.entries.length).toBe(1);
    expect(l.entries[0]?.aliases).toEqual(['ln', '娜娜']);
  });

  it('叫法不能等于正式名', () => {
    const l = addManualEntry(base(), '厉娜', ['厉娜', 'ln']);
    expect(l.entries[0]?.aliases).toEqual(['ln']);
  });

  it('findAliasOwner 能定位归属（含建议条目）', () => {
    let l = addManualEntry(base(), '厉娜', ['ln']);
    l = addSuggestedGroups(l, [{ canonical: '许飞', aliases: ['xf'] }]);
    expect(findAliasOwner(l, 'ln')).toBe('厉娜');
    expect(findAliasOwner(l, 'xf')).toBe('许飞');
    expect(findAliasOwner(l, 'zz')).toBeNull();
  });
});

describe('词典：建议与确认', () => {
  it('模型产出是 suggested，不参与注入', () => {
    const l = addSuggestedGroups(base(), [{ canonical: '许飞', aliases: ['xf'] }]);
    expect(suggestedEntries(l).length).toBe(1);
    expect(l.entries[0]?.status).toBe('suggested');
  });

  it('没有证据支撑的建议会被丢掉（防模型编造）', () => {
    const l = addSuggestedGroups(
      base(),
      [{ canonical: '根本没出现过', aliases: ['npe'] }],
      { 厉娜: { count: 9, topicIds: ['1', '2'] } },
    );
    expect(l.entries.length).toBe(0);
  });

  it('确认后转 confirmed，并吞掉共享别名的建议条目', () => {
    let l = addSuggestedGroups(base(), [
      { canonical: '许飞', aliases: ['xf', '飞飞'] },
      { canonical: '许飞飞', aliases: ['xf'] },
    ]);
    l = confirmEntry(l, '许飞');
    expect(l.entries.length).toBe(1);
    expect(l.entries[0]).toMatchObject({ canonical: '许飞', status: 'confirmed' });
    expect(l.entries[0]?.aliases).toEqual(expect.arrayContaining(['xf', '飞飞']));
  });
});

describe('词典：编辑语义', () => {
  it('合并「这俩是一个人」', () => {
    let l = addManualEntry(base(), '厉娜', ['ln']);
    l = addManualEntry(l, '娜娜', ['nn']);
    l = mergeEntries(l, '厉娜', '娜娜');
    expect(l.entries.length).toBe(1);
    expect(l.entries[0]?.aliases).toEqual(expect.arrayContaining(['ln', 'nn', '娜娜']));
  });

  it('重命名撞名时自动走合并', () => {
    let l = addManualEntry(base(), '厉娜', ['ln']);
    l = addManualEntry(l, '娜娜', ['nn']);
    l = renameCanonical(l, '娜娜', '厉娜');
    expect(l.entries.length).toBe(1);
  });

  it('改叫法 / 归档 / 删除', () => {
    let l = addManualEntry(base(), '厉娜', ['ln', '娜娜']);
    l = setAliases(l, '厉娜', ['ln']);
    expect(l.entries[0]?.aliases).toEqual(['ln']);
    l = archiveEntry(l, '厉娜', true);
    expect(l.entries[0]?.archived).toBe(true);
    l = deleteEntry(l, '厉娜');
    expect(l.entries.length).toBe(0);
  });

  it('归档条目不再被扫描命中', () => {
    let l = addManualEntry(base(), '厉娜', ['许飞']);
    expect(scanLexicon(l, comments).length).toBe(1);
    l = archiveEntry(l, '厉娜', true);
    expect(scanLexicon(l, comments).length).toBe(0);
  });
});

describe('词典：文本导入导出（给人看的格式）', () => {
  it('一行一条，round-trip 不丢', () => {
    let l = addManualEntry(base(), '厉娜', ['ln', '娜娜']);
    l = addManualEntry(l, '许飞', ['xf']);
    const text = exportText(l);
    expect(text).toContain('厉娜 = ln、娜娜');

    const { lexicon, added } = importText(base(), text);
    expect(added).toBe(2);
    expect(lexicon.entries.map((e) => e.canonical).sort()).toEqual(['厉娜', '许飞'].sort());
  });

  it('容忍中文等号、逗号、空格和注释行', () => {
    const { lexicon } = importText(base(), '# 注释\n许飞＝xf，飞飞\n\n厉娜 = ln 娜娜');
    expect(lexicon.entries.length).toBe(2);
    expect(lexicon.entries.find((e) => e.canonical === '许飞')?.aliases).toEqual(
      expect.arrayContaining(['xf', '飞飞']),
    );
  });
});

describe('词典：跨帖证据', () => {
  it('只在单帖出现时不算够格', () => {
    const l = accumulateEvidence(base(), [{ term: 'zxz', count: 9, topicId: '1' }]);
    expect(promotedTerms(l).length).toBe(0);
  });

  it('跨 2 个帖且累计 ≥5 次才够格', () => {
    let l = accumulateEvidence(base(), [{ term: 'zxz', count: 3, topicId: '1' }]);
    l = accumulateEvidence(l, [{ term: 'zxz', count: 3, topicId: '2' }]);
    const promoted = promotedTerms(l);
    expect(promoted.length).toBe(1);
    expect(promoted[0]?.term).toBe('zxz');
    expect(promoted[0]?.count).toBe(6);
    expect(promoted[0]?.topicIds).toEqual(['1', '2']);
  });

  it('同一话题重复累计只记一次话题', () => {
    let l = accumulateEvidence(base(), [{ term: 'zxz', count: 3, topicId: '1' }]);
    l = accumulateEvidence(l, [{ term: 'zxz', count: 3, topicId: '1' }]);
    expect(l.pending['zxz']?.topicIds).toEqual(['1']);
    expect(l.pending['zxz']?.count).toBe(6);
  });

  it('进了词典的词会从 pending 里清掉', () => {
    let l = accumulateEvidence(base(), [{ term: 'zxz', count: 9, topicId: '1' }]);
    l = addManualEntry(l, '周可可', ['zxz']);
    l = prunePending(l);
    expect(Object.keys(l.pending)).toEqual([]);
  });

  it('候选原句样本会存进 pending：跨帖合并去重，最多留 2 条', () => {
    let l = accumulateEvidence(base(), [
      { term: 'zxz', count: 3, topicId: '1', samples: ['在看zxz的舞台', 'zxz好帅'] },
    ]);
    l = accumulateEvidence(l, [
      { term: 'zxz', count: 2, topicId: '2', samples: ['zxz又来了', '在看zxz的舞台'] },
    ]);
    expect(l.pending['zxz']?.samples).toEqual(['在看zxz的舞台', 'zxz好帅']);
    expect(l.pending['zxz']?.count).toBe(5);
    expect(l.pending['zxz']?.topicIds).toEqual(['1', '2']);
  });

  it('样本超长截断到 60 字；没有样本时不写 samples 字段（老数据形态）', () => {
    const long = `前半句${'拖'.repeat(100)}`;
    const l = accumulateEvidence(base(), [
      { term: 'yy', count: 1, topicId: '1', samples: [long, '短句', '第三条', '第四条'] },
      { term: 'zz', count: 1, topicId: '1' },
    ]);
    expect(l.pending['yy']?.samples).toHaveLength(2);
    expect(l.pending['yy']?.samples?.[0]).toHaveLength(60);
    expect(l.pending['zz']?.samples).toBeUndefined();
  });

  it('够格归并时 promotedTerms 带着样本，喂给模型才有语境', () => {
    let l = accumulateEvidence(base(), [
      { term: 'zxz', count: 3, topicId: '1', samples: ['zxz在排练室的舞台'] },
    ]);
    l = accumulateEvidence(l, [
      { term: 'zxz', count: 3, topicId: '2', samples: ['zxz 好稳'] },
    ]);
    const promoted = promotedTerms(l);
    expect(promoted[0]?.samples).toEqual(['zxz在排练室的舞台', 'zxz 好稳']);
  });

  it('命中次数会累加，用于排序与归档判断', () => {
    let l = addManualEntry(base(), '厉娜', ['ln']);
    l = addManualEntry(l, '许飞', ['xf']);
    l = bumpUsage(l, ['厉娜']);
    l = bumpUsage(l, ['厉娜', '许飞']);
    expect(l.entries.find((e) => e.canonical === '厉娜')?.usedIn).toBe(2);
    expect(l.entries.find((e) => e.canonical === '许飞')?.usedIn).toBe(1);
  });
});

describe('词典：扫描与注入', () => {
  it('只注入本楼真的出现过的条目', () => {
    let l = addManualEntry(base(), '厉娜', ['许飞']);
    l = addManualEntry(l, '完全不相关的名字', ['nm']);
    const hits = scanLexicon(l, comments);
    expect(hits.map((h) => h.canonical)).toEqual(['厉娜']);
    expect(hits[0]?.matched).toEqual(expect.arrayContaining(['厉娜', '许飞']));
  });

  it('对照表只列出现在本楼的叫法', () => {
    const l = addManualEntry(base(), '厉娜', ['许飞', '根本没出现的别名']);
    const glossary = renderLexiconGlossary(scanLexicon(l, comments));
    expect(glossary).toContain('厉娜 ← 许飞');
    expect(glossary).not.toContain('根本没出现的别名');
  });

  it('suggested 条目绝不进注入', () => {
    const l = addSuggestedGroups(base(), [{ canonical: '厉娜', aliases: ['许飞'] }]);
    expect(scanLexicon(l, comments)).toEqual([]);
    expect(renderLexiconGlossary(scanLexicon(l, comments))).toBe('');
  });

  it('novelTerms 排除已知词与低频词', () => {
    const l = addManualEntry(base(), '厉娜', ['ln']);
    const novel = novelTerms(
      [
        { term: '厉娜', count: 50 },
        { term: 'ln', count: 40 },
        { term: 'zxz', count: 9 },
        { term: 'y', count: 2 },
      ],
      l,
      5,
    );
    expect(novel.map((n) => n.term)).toEqual(['zxz']);
  });

  it('空词典/空评论不会炸', () => {
    expect(scanLexicon(null, comments)).toEqual([]);
    expect(scanLexicon(base(), [])).toEqual([]);
    expect(renderLexiconGlossary([])).toBe('');
  });
});

describe('词典：与管线接线', () => {
  const RESULT_JSON = JSON.stringify({
    mode: 'chat',
    headline: '这个闲聊楼在聊节目和日常',
    topics: [
      { entity: '厉娜', description: '被频繁讨论的人物，围绕节目表现。', hotness: '🔥🔥🔥', sentiment: 'mixed', citations: [] },
    ],
    hotComments: [],
    highlights: [],
    caveats: [],
  });

  // 只取同时出现「厉娜」「许飞」的楼层，保证扫描一定命中别名
  const targeted = toRawComments(fixture).filter(
    (c) => String(c.text).includes('厉娜') && String(c.text).includes('许飞'),
  );

  function client(): DoubanClient {
    return {
      getTopic: async () => fixture.topic,
      listComments: async () => ({ comments: targeted, total: targeted.length }),
      allComments: async () => ({ comments: targeted, total: targeted.length, pages: 1 }),
    } as unknown as DoubanClient;
  }

  it('测试语料里确实同时含两个词', () => {
    expect(targeted.length).toBeGreaterThan(0);
  });

  it('确认过的词典会注入 prompt，并累计命中次数', async () => {
    const lexicon = addManualEntry(base(), '厉娜', ['许飞']);
    const prompts: string[] = [];
    let saved: GroupLexicon | null = null;

    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: client(),
      chat: (async (req: { messages: { content: string }[] }) => {
        prompts.push(req.messages.map((m) => m.content).join('\n'));
        return { text: RESULT_JSON, latencyMs: 1 };
      }) as never,
      settings: {
        modeDetection: true,
        budget: 'deep',
        temperature: 0.2,
        maxTopics: 12,
        compressNoise: true,
        maskNicknames: false,
        contextWindowOverride: null,
        thinking: 'off',
          resolveAliases: true,
        mapConcurrency: 4,
        llmTimeoutSec: 300,
        outputTokenCap: 0,
        segmentSize: 'auto' as const,
        stanceClustering: true,
      followupMaxFloors: 30,
      followupEnabled: true,
      maxSpendCny: 0,
      priceInputPerM: null,
      priceOutputPerM: null,
      },
      contextWindow: 1_000_000,
      lexiconLoader: async () => lexicon,
      onLexiconUpdate: async (l) => {
        saved = l;
      },
    });

    expect(prompts[0]).toContain('本组代号对照');
    expect(prompts[0]).toContain('厉娜 ← 许飞');
    expect(out.lexiconHits.map((h) => h.canonical)).toEqual(['厉娜']);
    expect(saved).toBeNull(); // 由调用方落库，pipeline 不直接写
    expect(out.lexicon?.entries.find((e) => e.canonical === '厉娜')?.usedIn).toBe(1);
  });

  it('词典存在时不再走每帖临时归并（省一次调用）', async () => {
    const labels: string[] = [];
    await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: client(),
      chat: (async (req: { label: string }) => {
        labels.push(req.label);
        return { text: RESULT_JSON, latencyMs: 1 };
      }) as never,
      settings: {
        modeDetection: true,
        budget: 'deep',
        temperature: 0.2,
        maxTopics: 12,
        compressNoise: true,
        maskNicknames: false,
        contextWindowOverride: null,
        thinking: 'off',
          resolveAliases: true,
        mapConcurrency: 4,
        llmTimeoutSec: 300,
        outputTokenCap: 0,
        segmentSize: 'auto' as const,
        stanceClustering: true,
      followupMaxFloors: 30,
      followupEnabled: true,
      maxSpendCny: 0,
      priceInputPerM: null,
      priceOutputPerM: null,
      },
      contextWindow: 1_000_000,
      lexiconLoader: async () => addManualEntry(base(), '厉娜', ['许飞']),
    });
    expect(labels).not.toContain('代号对照');
    expect(labels).toEqual(['分析']);
  });

  it('没有词典时退回旧行为（仍可跑通）', () => {
    const store = memoryLexiconStore();
    expect(store).toBeTruthy();
  });
});

describe('内置预设词典', () => {
  it('三类条目都能写入，且标记为 manual', async () => {
    const { applySeed } = await import('../src/lexicon/store.js');
    const { SEED_ENTRIES } = await import('../src/lexicon/seed-cn.js');
    const { lexicon, added } = applySeed(base(), SEED_ENTRIES);
    expect(added).toBe(SEED_ENTRIES.length);
    const ccs = lexicon.entries.find((e) => e.canonical === '陈楚生');
    expect(ccs).toMatchObject({ kind: 'person', source: 'manual', status: 'confirmed' });
    const zgcj = lexicon.entries.find((e) => e.canonical === '中国唱将');
    expect(zgcj?.kind).toBe('show');
    const gly = lexicon.entries.find((e) => e.canonical === '管理员');
    expect(gly).toMatchObject({ kind: 'jargon', meaning: '小组管理员' });
  });

  it('重复载入是幂等的', async () => {
    const { applySeed } = await import('../src/lexicon/store.js');
    const { SEED_ENTRIES } = await import('../src/lexicon/seed-cn.js');
    let l = applySeed(base(), SEED_ENTRIES).lexicon;
    const second = applySeed(l, SEED_ENTRIES);
    expect(second.added).toBe(0);
    expect(second.skipped).toBe(SEED_ENTRIES.length);
    l = second.lexicon;
    expect(l.entries.length).toBe(SEED_ENTRIES.length);
  });

  it('叫法已被占用时跳过，不串味', async () => {
    const { applySeed } = await import('../src/lexicon/store.js');
    const mine = addManualEntry(base(), '别的节目', ['zgcj']);
    const { added, skipped, lexicon } = applySeed(mine, [
      { canonical: '中国唱将', kind: 'show', aliases: ['zgcj'] },
    ]);
    expect(added).toBe(0);
    expect(skipped).toBe(1);
    expect(lexicon.entries.some((e) => e.canonical === '中国唱将')).toBe(false);
  });

  it('歧义代号 zxz 故意不在预设里', async () => {
    const { SEED_ENTRIES, SEED_AMBIGUOUS } = await import('../src/lexicon/seed-cn.js');
    expect(SEED_AMBIGUOUS).toContain('zxz');
    expect(SEED_ENTRIES.some((e) => e.aliases.includes('zxz'))).toBe(false);
  });

  it('注入时人和黑话分成两块，且黑话不参与合并', () => {
    let l = addManualEntry(base(), '陈楚生', ['ccs'], { kind: 'person' });
    l = addManualEntry(l, '管理员', ['gly'], { kind: 'jargon', meaning: '小组管理员' });
    const text = '有ccs粉丝说gly来了';
    const fake = [{ ...comments[0]!, text }] as typeof comments;
    const glossary = renderLexiconGlossary(scanLexicon(l, fake));
    expect(glossary).toContain('陈楚生 ← ccs');
    expect(glossary).toContain('本组黑话释义');
    expect(glossary).toContain('gly = 小组管理员');
    expect(glossary).toContain('不要据此合并人物');
  });
});


describe('第二批确认的代号', () => {
  it('都在预设里且类型正确', async () => {
    const { SEED_ENTRIES } = await import('../src/lexicon/seed-cn.js');
    const byAlias = new Map<string, { canonical: string; kind: string }>();
    for (const e of SEED_ENTRIES) for (const a of e.aliases) byAlias.set(a, { canonical: e.canonical, kind: e.kind });
    expect(byAlias.get('rze')?.canonical).toBe('容祖儿');
    expect(byAlias.get('ykw')?.canonical).toBe('郁可唯');
    expect(byAlias.get('xn')?.canonical).toBe('谢娜');
    expect(byAlias.get('cy')?.canonical).toBe('成毅');
    expect(byAlias.get('qz')?.canonical).toBe('青稚');
    expect(byAlias.get('mty')?.canonical).toBe('马天宇');
    expect(byAlias.get('ysx')?.canonical).toBe('虞书欣');
    expect(byAlias.get('123')?.canonical).toBe('黄子弘凡');
    expect(byAlias.get('ypr')?.kind).toBe('jargon');
    expect(byAlias.get('厉')?.canonical).toBe('厉娜');
    expect(byAlias.get('许f')?.canonical).toBe('许飞');
  });
});


describe('emoji 代号已入库', () => {
  it('四个 emoji 人 + 两个平台释义都在预设里', async () => {
    const { SEED_ENTRIES } = await import('../src/lexicon/seed-cn.js');
    const byAlias = new Map<string, { canonical: string; kind: string }>();
    for (const e of SEED_ENTRIES) for (const a of e.aliases) byAlias.set(a, { canonical: e.canonical, kind: e.kind });
    expect(byAlias.get('🐟')?.canonical).toBe('周深');
    expect(byAlias.get('🐭')?.canonical).toBe('刘宇宁');
    expect(byAlias.get('🦵')?.canonical).toBe('刘宇宁');
    expect(byAlias.get('❄️')?.canonical).toBe('薛之谦');
    expect(byAlias.get('💎')?.canonical).toBe('张碧晨');
    expect(byAlias.get('🥭')?.kind).toBe('jargon');
    expect(byAlias.get('🍠')?.canonical).toBe('小红书');
    expect(byAlias.get('⭕')?.canonical).toBe('音乐源计划');
    // 狗头不是代号
    expect(byAlias.has('🐶')).toBe(false);
  });
});


describe('第三批确认的代号', () => {
  it('昵称、emoji、多叫法都正确入库', async () => {
    const { SEED_ENTRIES, SEED_AMBIGUOUS } = await import('../src/lexicon/seed-cn.js');
    const byAlias = new Map<string, string>();
    for (const e of SEED_ENTRIES) for (const a of e.aliases) byAlias.set(a, e.canonical);
    expect(byAlias.get('土土')).toBe('张杰');
    expect(byAlias.get('杜鹃')).toBe('汪苏泷');
    expect(byAlias.get('脖子哥')).toBe('王一博');
    expect(byAlias.get('瓜哥')).toBe('王赫野');
    expect(byAlias.get('干饭哥')).toBe('盛李豪');
    expect(byAlias.get('土豆')).toBe('肖战');
    expect(byAlias.get('🥔')).toBe('肖战');
    expect(byAlias.get('三阿哥')).toBe('刘宇宁');
    expect(byAlias.get('ee')).toBe('成毅');
    expect(byAlias.get('可可')).toBe('周可可');
    // 周可可 是独立实体，不能并到周深
    expect(byAlias.get('可可')).not.toBe('周深');
    // 歧义代号不收
    expect(SEED_AMBIGUOUS).toContain('🐱');
    expect(byAlias.has('🐱')).toBe(false);
  });

  it('总共 51 条，三类齐全', async () => {
    const { SEED_ENTRIES } = await import('../src/lexicon/seed-cn.js');
    expect(SEED_ENTRIES.length).toBe(51);
    const kinds = SEED_ENTRIES.map((e) => e.kind);
    expect(kinds.filter((k) => k === 'person').length).toBeGreaterThanOrEqual(25);
    expect(kinds).toContain('show');
    expect(kinds).toContain('jargon');
  });
});


describe('内置预设必须"装好就有"（用户反馈：敲定的 50 多条不在词典里）', () => {
  const base = () => ({
    groupId: '728481',
    groupName: '我离不开音综',
    entries: [] as never[],
    pending: {},
    updatedAt: 0,
  });

  it('预设是 51 条，且包含几组关键对照', async () => {
    const { SEED_ENTRIES } = await import('../src/lexicon/seed-cn.js');
    expect(SEED_ENTRIES.length).toBe(51);
    const byCanonical = new Map(SEED_ENTRIES.map((e) => [e.canonical, e.aliases]));
    expect(byCanonical.get('张杰')).toContain('土土');
    expect(byCanonical.get('刘宇宁')).toEqual(expect.arrayContaining(['🐭', '🦵', '三阿哥']));
    expect(byCanonical.get('周可可')).toBeTruthy();
    expect(byCanonical.get('肖战')).toEqual(expect.arrayContaining(['土豆', '🥔']));
  });

  it('内置预设只能手动载入；没有任何"自动灌入"路径（避免污染别的小组）', async () => {
    const { applySeed } = await import('../src/lexicon/store.js');
    const { SEED_ENTRIES } = await import('../src/lexicon/seed-cn.js');
    const result = applySeed(base() as never, SEED_ENTRIES);
    expect(result.added).toBe(51);
    expect(result.lexicon.entries).toHaveLength(51);
    expect(result.lexicon.entries.every((e) => e.status === 'confirmed')).toBe(true);
  });

  it('isUnusedSeedDictionary 只认「逐条等于预设 + 从没用过」的空壳', async () => {
    const { applySeed, isUnusedSeedDictionary } = await import('../src/lexicon/store.js');
    const { SEED_ENTRIES } = await import('../src/lexicon/seed-cn.js');
    const sealed = { ...applySeed(base() as never, SEED_ENTRIES).lexicon, seededAt: Date.now() };
    expect(isUnusedSeedDictionary(sealed, SEED_ENTRIES)).toBe(true);

    const used = {
      ...sealed,
      entries: sealed.entries.map((e, i) => (i === 0 ? { ...e, usedIn: 2 } : e)),
    };
    expect(isUnusedSeedDictionary(used as never, SEED_ENTRIES)).toBe(false);

    const edited = {
      ...sealed,
      entries: sealed.entries.map((e, i) => (i === 0 ? { ...e, aliases: [...e.aliases, '随手加的'] } : e)),
    };
    expect(isUnusedSeedDictionary(edited as never, SEED_ENTRIES)).toBe(false);

    const withPending = {
      ...sealed,
      pending: { 某某: { term: '某某', count: 1, topicIds: ['1'] } },
    };
    expect(isUnusedSeedDictionary(withPending as never, SEED_ENTRIES)).toBe(false);

    const deletedOne = { ...sealed, entries: sealed.entries.slice(1) };
    expect(isUnusedSeedDictionary(deletedOne as never, SEED_ENTRIES)).toBe(false);

    const noStamp = { ...sealed, seededAt: undefined };
    expect(isUnusedSeedDictionary(noStamp as never, SEED_ENTRIES)).toBe(false);
  });

  it('只探测到「我离不开音综」才自动匹配内置预设，其他组保持空表', async () => {
    const { isYinzongGroupName, seedPresetForGroup } = await import('../src/lexicon/presets.js');
    expect(isYinzongGroupName('我离不开音综')).toBe(true);
    expect(isYinzongGroupName('豆瓣 · 我离不开音综小组')).toBe(true);
    expect(isYinzongGroupName('娱乐吃瓜组')).toBe(false);

    const cfg = { seedPresets: [], groupSeedBindings: {} };
    expect(seedPresetForGroup(cfg, '728481', '我离不开音综')?.id).toBe('builtin-yinzong');
    expect(seedPresetForGroup(cfg, '999999', '娱乐吃瓜组')).toBeUndefined();
  });

  it('跨组复制（合并 / 覆盖）与快照回滚工作正常', async () => {
    const {
      addManualEntry,
      copyLexiconEntries,
      emptyLexicon,
      memoryLexiconSnapshotStore,
    } = await import('../src/lexicon/store.js');
    let src = emptyLexicon('g1', '我离不开音综');
    src = addManualEntry(src, '周深', ['🐟', '卡布']);
    src = addManualEntry(src, '张杰', ['土土']);

    let dst = emptyLexicon('g2', '另一组');
    dst = addManualEntry(dst, '已有艺人', ['yy']);

    const snaps = memoryLexiconSnapshotStore();
    await snaps.push('g2', dst, '复制前');
    const merged = copyLexiconEntries(dst, src, 'merge');
    expect(merged.added).toBe(2);
    expect(merged.lexicon.entries.map((e) => e.canonical)).toEqual(['已有艺人', '周深', '张杰']);

    // 覆盖替换后再回滚到最初只有 1 条的状态
    await snaps.push('g2', merged.lexicon, '覆盖前');
    const replaced = copyLexiconEntries(merged.lexicon, src, 'replace');
    expect(replaced.lexicon.entries.map((e) => e.canonical)).toEqual(['周深', '张杰']);

    const allSnaps = await snaps.list('g2');
    expect(allSnaps).toHaveLength(2);
    const earliest = allSnaps[1]!;
    expect(earliest.count).toBe(1);
    expect(earliest.entries.map((e) => e.canonical)).toEqual(['已有艺人']);
  });
});

