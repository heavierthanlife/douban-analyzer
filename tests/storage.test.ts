import { describe, expect, it } from 'vitest';
import { BUILTIN_SEED_PRESET_ID } from '../src/lexicon/presets.js';
import {
  DEFAULT_CONFIG,
  DEFAULT_SETTINGS,
  getApiKey,
  loadConfig,
  memoryStorage,
  mergeConfig,
  migrateFromV1,
  migrateHistoryEntry,
  saveConfig,
  setApiKey,
} from '../src/background/storage.js';

describe('配置存储', () => {
  it('空存储时返回默认值', async () => {
    const cfg = await loadConfig(memoryStorage());
    expect(cfg.providerId).toBe(DEFAULT_CONFIG.providerId);
    expect(cfg.analysis.budget).toBe(DEFAULT_SETTINGS.budget);
    expect(cfg.schemaVersion).toBe(2);
  });

  it('保存后再读回来一致', async () => {
    const store = memoryStorage();
    await saveConfig({ providerId: 'moonshot', model: 'kimi-x', baseUrl: 'https://api.moonshot.cn/v1' }, store);
    const cfg = await loadConfig(store);
    expect(cfg.providerId).toBe('moonshot');
    expect(cfg.model).toBe('kimi-x');
  });

  it('部分更新不会抹掉 analysis 设置', async () => {
    const store = memoryStorage();
    await saveConfig({ analysis: { ...DEFAULT_SETTINGS, budget: 'deep' } }, store);
    await saveConfig({ model: 'm' }, store);
    const cfg = await loadConfig(store);
    expect(cfg.analysis.budget).toBe('deep');
    expect(cfg.model).toBe('m');
  });

  it('只改 analysis 的某几个字段（如面板切 thinking），不能把 maskNicknames=false 等其它开关重置回默认', async () => {
    const store = memoryStorage();
    await saveConfig({ analysis: { maskNicknames: false, budget: 'deep', temperature: 0.55 } }, store);
    // 模拟浮层面板点击思考按钮，只发 { analysis: { thinking: 'high' } }
    await saveConfig({ analysis: { thinking: 'high' } }, store);
    const cfg = await loadConfig(store);
    expect(cfg.analysis.thinking).toBe('high');
    expect(cfg.analysis.maskNicknames).toBe(false);
    expect(cfg.analysis.budget).toBe('deep');
    expect(cfg.analysis.temperature).toBe(0.55);
  });

  it('并发保存不会丢字段：面板切思考档位与设置页改模型同时写入', async () => {
    const store = memoryStorage();
    await Promise.all([
      saveConfig({ analysis: { thinking: 'high', maskNicknames: false } }, store),
      saveConfig({ model: 'm-concurrent', providerId: 'moonshot' }, store),
      setApiKey('moonshot', 'sk-concurrent', store),
    ]);
    const cfg = await loadConfig(store);
    expect(cfg.model).toBe('m-concurrent');
    expect(cfg.providerId).toBe('moonshot');
    expect(cfg.analysis.thinking).toBe('high');
    expect(cfg.analysis.maskNicknames).toBe(false);
    expect(cfg.keys['moonshot']).toBe('sk-concurrent');
  });

  it('key 增删独立', async () => {
    const store = memoryStorage();
    await setApiKey('deepseek', 'sk-1', store);
    expect(await getApiKey('deepseek', store)).toBe('sk-1');
    await setApiKey('deepseek', '', store);
    expect(await getApiKey('deepseek', store)).toBe('');
  });

  it('mergeConfig 补全缺失字段', () => {
    const cfg = mergeConfig({ providerId: 'zhipu' });
    expect(cfg.analysis.maskNicknames).toBe(true);
    expect(cfg.keys).toEqual({});
    expect(cfg.groupSeedBindings).toEqual({});
    expect(cfg.seedPresets).toEqual([]);
  });

  it('老 autoSeedGroups 迁移成「绑定内置预设」', () => {
    const cfg = mergeConfig({ autoSeedGroups: ['728481', '', '  ', 42 as never] } as never);
    expect(cfg.groupSeedBindings).toEqual({ '728481': BUILTIN_SEED_PRESET_ID });
  });

  it('绑定表只保留成对的非空字符串；自定义预设清洗非法条目', () => {
    const cfg = mergeConfig({
      groupSeedBindings: { '728481': 'builtin-yinzong', '': 'x', '9': '' } as never,
      seedPresets: [
        { id: 'p1', name: '乐子组预设', entries: [{ canonical: '虞书欣', kind: 'person', aliases: ['🐟'] }] },
        { id: '', name: '坏的', entries: [] },
        { id: 'p2', name: '空预设', entries: [{ canonical: '', kind: 'person', aliases: [] }] },
      ],
    });
    expect(cfg.groupSeedBindings).toEqual({ '728481': 'builtin-yinzong' });
    expect(cfg.seedPresets).toHaveLength(2);
    expect(cfg.seedPresets[0]?.entries).toHaveLength(1);
    expect(cfg.seedPresets[1]?.entries).toHaveLength(0);
  });

  it('预设的来源组字段要保留，非法值丢掉；老数据没有来源组也不报错', () => {
    const cfg = mergeConfig({
      seedPresets: [
        {
          id: 'p1',
          name: '乐子组预设',
          entries: [{ canonical: '虞书欣', kind: 'person', aliases: ['🐟'] }],
          sourceGroupId: ' 728481 ',
          sourceGroupName: '我离不开音综',
        },
        { id: 'p2', name: '老预设', entries: [], sourceGroupId: '', sourceGroupName: 42 as never },
      ],
    });
    expect(cfg.seedPresets[0]?.sourceGroupId).toBe('728481');
    expect(cfg.seedPresets[0]?.sourceGroupName).toBe('我离不开音综');
    expect(cfg.seedPresets[1]?.sourceGroupId).toBeUndefined();
    expect(cfg.seedPresets[1]?.sourceGroupName).toBeUndefined();
  });
});

describe('v1 → v2 迁移', () => {
  it('映射旧键并保留 key', () => {
    const result = migrateFromV1({
      aiProvider: 'deepseek',
      aiApiKey: 'sk-legacy',
      aiModel: 'deepseek-chat',
      aiDeepMode: true,
      darkMode: true,
    });
    expect(result.config.providerId).toBe('deepseek');
    expect(result.config.model).toBe('deepseek-chat');
    expect(result.config.keys['deepseek']).toBe('sk-legacy');
    expect(result.config.analysis.budget).toBe('deep');
    expect(result.config.darkMode).toBe(true);
    expect(result.migratedKeys).toContain('aiApiKey');
  });

  it('providerKeys 优先于全局 aiApiKey', () => {
    const result = migrateFromV1({
      aiProvider: 'zhipu',
      aiApiKey: 'global',
      providerKeys: { zhipu: 'specific', qwen: 'q' },
    });
    expect(result.config.keys['zhipu']).toBe('specific');
    expect(result.config.keys['qwen']).toBe('q');
  });

  it('统计旧历史条数', () => {
    const result = migrateFromV1({ analysisHistory: [{}, {}, {}] });
    expect(result.legacyHistoryCount).toBe(3);
  });

  it('历史条目迁移保留可读字段', () => {
    const entry = migrateHistoryEntry({
      topicId: '123',
      title: '标题',
      url: 'u',
      totalComments: 42,
      aiSummary: '摘要',
      topTopics: ['张三: 某事'],
      date: 1000,
    });
    expect(entry?.['schemaVersion']).toBe(2);
    expect(entry?.['total']).toBe(42);
    expect(entry?.['estimated']).toBe(true);
  });

  it('坏数据不会让迁移崩', () => {
    expect(migrateHistoryEntry(null)).toBeNull();
    expect(migrateHistoryEntry({})).toBeNull();
  });
});


describe('单次请求超时是配置项', () => {
  it('默认 240 秒，老配置合并后也补齐', async () => {
    const { DEFAULT_SETTINGS, mergeConfig } = await import('../src/background/storage.js');
    expect(DEFAULT_SETTINGS.llmTimeoutSec).toBe(240);
    const merged = mergeConfig({ schemaVersion: 2, analysis: { budget: 'eco' } as never });
    expect(merged.analysis.llmTimeoutSec).toBe(240);
  });
});
