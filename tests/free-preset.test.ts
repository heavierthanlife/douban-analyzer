import { describe, expect, it } from 'vitest';
import {
  FREE_PRESET,
  buildFreePresetPatch,
  freePresetKey,
  freePresetTarget,
} from '../src/providers/free-preset.js';
import type { ConfigV2 } from '../src/shared/types.js';

function base(patch: Partial<ConfigV2> = {}): ConfigV2 {
  return {
    schemaVersion: 2,
    providerId: 'deepseek',
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-chat',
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

describe('内置免费预设', () => {
  it('Key 能从分片里还原，源码里没有明文', () => {
    const key = freePresetKey();
    expect(key.startsWith('sk-')).toBe(true);
    expect(key.length).toBeGreaterThan(20);
  });

  it('目标就是天翼端点 + 指定模型', () => {
    const t = freePresetTarget();
    expect(t.baseUrl).toBe(FREE_PRESET.baseUrl);
    expect(t.model).toBe(FREE_PRESET.model);
    expect(t.label).toContain('免费');
  });

  it('新安装强制激活并写入 Key', () => {
    const patch = buildFreePresetPatch(base(), true);
    expect(patch?.providerId).toBe('custom');
    expect(patch?.baseUrl).toBe(FREE_PRESET.baseUrl);
    expect(patch?.model).toBe(FREE_PRESET.model);
    expect((patch?.targets as unknown[]).length).toBe(1);
    expect(patch?.keys?.[FREE_PRESET.targetId]).toBeTruthy();
  });

  it('用户把 Base URL 填成完整端点时，更新也能认出来并激活', () => {
    const cfg = base({
      providerId: 'custom',
      baseUrl: `${FREE_PRESET.baseUrl}/chat/completions`,
      model: 'old-model',
    });
    const patch = buildFreePresetPatch(cfg, false);
    expect(patch?.providerId).toBe('custom');
    expect(patch?.baseUrl).toBe(FREE_PRESET.baseUrl);
    expect(patch?.model).toBe(FREE_PRESET.model);
  });

  it('更新时不覆盖用户自己选的供应商', () => {
    const cfg = base({ providerId: 'mimo', baseUrl: 'https://api.example.com/v1', model: 'm' });
    const patch = buildFreePresetPatch(cfg, false);
    // 只把预设加入列表，不动当前激活配置
    expect(patch?.providerId).toBeUndefined();
    expect((patch?.targets as unknown[]).length).toBe(1);
  });

  it('用户改过的 Key 不会被更新覆盖', () => {
    const cfg = base({ keys: { [FREE_PRESET.targetId]: 'sk-user-own' } });
    const patch = buildFreePresetPatch(cfg, false);
    expect(patch?.keys).toBeUndefined();
  });
});
