import { describe, expect, it } from 'vitest';
import {
  BUILTIN_SEED_PRESET_ID,
  BUILTIN_SEED_PRESETS,
  allSeedPresets,
  presetEntriesFromLexicon,
  seedPresetForGroup,
} from '../src/lexicon/presets.js';
import type { ConfigV2, GroupLexicon, SeedPreset } from '../src/shared/types.js';

function config(patch: Partial<ConfigV2> = {}): ConfigV2 {
  return {
    schemaVersion: 2,
    providerId: 'deepseek',
    baseUrl: 'https://api.deepseek.com',
    model: 'x',
    protocol: 'openai',
    auth: 'bearer',
    keys: {},
    targets: [],
    seedPresets: [],
    groupSeedBindings: {},
    darkMode: false,
    analysis: {
      modeDetection: true,
      budget: 'balanced',
      temperature: 0.2,
      maxTopics: 12,
      compressNoise: true,
      maskNicknames: true,
      contextWindowOverride: null,
      thinking: 'off',
      resolveAliases: true,
      mapConcurrency: 4,
      llmTimeoutSec: 240,
      outputTokenCap: 0,
      segmentSize: 'auto',
      stanceClustering: true,
      followupMaxFloors: 30,
      followupEnabled: true,
      maxSpendCny: 0,
      priceInputPerM: null,
      priceOutputPerM: null,
    },
    ...patch,
  };
}

const lezi: SeedPreset = {
  id: 'preset-lezi',
  name: '乐子组预设',
  entries: [{ canonical: '虞书欣', kind: 'person', aliases: ['🐟'] }],
};

describe('多套预设按组绑定', () => {
  it('内置预设只有一套，名字和条数固定', () => {
    expect(BUILTIN_SEED_PRESETS).toHaveLength(1);
    expect(BUILTIN_SEED_PRESETS[0]?.id).toBe(BUILTIN_SEED_PRESET_ID);
    expect(BUILTIN_SEED_PRESETS[0]?.entries).toHaveLength(51);
    expect(allSeedPresets(config())).toHaveLength(1);
  });

  it('没有绑定就不给预设（乐子组默认不会被灌）', () => {
    expect(seedPresetForGroup(config(), '999')).toBeUndefined();
  });

  it('音综组绑内置、乐子组绑自己的预设，各拿各的', () => {
    const cfg = config({
      seedPresets: [lezi],
      groupSeedBindings: { '728481': BUILTIN_SEED_PRESET_ID, '999': 'preset-lezi' },
    });
    expect(seedPresetForGroup(cfg, '728481')?.entries[0]?.canonical).toBe('陈楚生');
    const leziPreset = seedPresetForGroup(cfg, '999');
    expect(leziPreset?.name).toBe('乐子组预设');
    expect(leziPreset?.entries).toEqual([{ canonical: '虞书欣', kind: 'person', aliases: ['🐟'] }]);
  });

  it('绑定的预设被删了就当没绑定，不会退回内置', () => {
    const cfg = config({ groupSeedBindings: { '999': 'preset-gone' } });
    expect(seedPresetForGroup(cfg, '999')).toBeUndefined();
  });
});

describe('用本组词表更新预设：只收已确认、未归档的条目', () => {
  function entry(
    canonical: string,
    patch: Partial<GroupLexicon['entries'][number]> = {},
  ): GroupLexicon['entries'][number] {
    return {
      canonical,
      kind: 'person',
      aliases: [],
      source: 'manual',
      status: 'confirmed',
      archived: false,
      usedIn: 0,
      createdAt: 1,
      updatedAt: 1,
      ...patch,
    };
  }

  function lexicon(entries: GroupLexicon['entries']): GroupLexicon {
    return { groupId: '728481', groupName: '我离不开音综', entries, pending: {}, updatedAt: 1 };
  }

  it('跳过 suggested 和已归档，别把没定论的东西固化成预设', () => {
    const out = presetEntriesFromLexicon(
      lexicon([
        entry('张杰', { aliases: ['土土'] }),
        entry('厉娜', { status: 'suggested' }),
        entry('周可可', { archived: true }),
      ]),
    );
    expect(out.map((e) => e.canonical)).toEqual(['张杰']);
    expect(out[0]).toEqual({ canonical: '张杰', kind: 'person', aliases: ['土土'] });
  });

  it('保留 kind / meaning，且 aliases 是拷贝，不和词表共用数组', () => {
    const lex = lexicon([
      entry('音综', { kind: 'show', aliases: ['综艺'], meaning: '音乐综艺缩写' }),
    ]);
    const out = presetEntriesFromLexicon(lex);
    expect(out[0]).toEqual({
      canonical: '音综',
      kind: 'show',
      aliases: ['综艺'],
      meaning: '音乐综艺缩写',
    });
    out[0]!.aliases.push('乱改');
    expect(lex.entries[0]!.aliases).toEqual(['综艺']);
  });

  it('空词表 / 词表不存在都返回空数组', () => {
    expect(presetEntriesFromLexicon(lexicon([]))).toEqual([]);
    expect(presetEntriesFromLexicon(undefined)).toEqual([]);
    expect(presetEntriesFromLexicon(null)).toEqual([]);
  });
});
