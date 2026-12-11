import { describe, expect, it } from 'vitest';
import {
  endpointKey,
  getApiKey,
  loadConfig,
  memoryStorage,
  mergeConfig,
  normalizeBaseUrl,
  saveConfig,
  setApiKey,
  upsertTarget,
  findTarget,
} from '../src/background/storage.js';
import type { ProviderTarget } from '../src/shared/types.js';

/**
 * 「切走再切回，模型不能丢；自定义供应商可以加多个，以 URL 为身份」。
 *
 * 这一组测试盯的是配置层：身份键、去重、迁移和 key 的独立存储。
 * 只要这些成立，设置页/后台只是把它们接起来。
 */

function target(over: Partial<ProviderTarget> = {}): ProviderTarget {
  return {
    id: 'custom:https://gw.example/v1',
    providerId: 'custom',
    label: '我家网关',
    baseUrl: 'https://gw.example/v1',
    model: 'gpt-4o',
    lastUsedAt: 1,
    ...over,
  };
}

describe('自定义供应商以 URL 为身份', () => {
  it('规范化：去尾斜杠、去端点后缀、host 小写', () => {
    expect(normalizeBaseUrl('https://API.Example.com/v1/chat/completions')).toBe(
      'https://api.example.com/v1',
    );
    expect(normalizeBaseUrl('https://api.example.com/v1/')).toBe('https://api.example.com/v1');
    expect(normalizeBaseUrl('  https://api.example.com/v1/completions ')).toBe(
      'https://api.example.com/v1',
    );
    // /responses 是显式协议选择（走 OpenAI Responses API），必须保留后缀不被剥掉
    expect(normalizeBaseUrl('https://api.subq.ai/v1/responses/')).toBe(
      'https://api.subq.ai/v1/responses',
    );
    expect(endpointKey('custom', 'https://api.subq.ai/v1/responses')).not.toBe(
      endpointKey('custom', 'https://api.subq.ai/v1'),
    );
  });

  it('同一 URL 的几种写法是同一个端点；不同 URL 是不同端点', () => {
    const a = endpointKey('custom', 'https://GW.example/v1/');
    const b = endpointKey('custom', 'https://gw.example/v1/chat/completions');
    expect(a).toBe(b);
    expect(endpointKey('custom', 'https://gw.example/v2')).not.toBe(a);
  });

  it('内置供应商按 providerId 认，不会被 URL 写法影响', () => {
    expect(endpointKey('deepseek', 'https://api.deepseek.com')).toBe('deepseek');
    expect(endpointKey('deepseek', 'https://whatever.example/v1')).toBe('deepseek');
  });

  it('两个自定义供应商的 key 各自独立，改昵称不影响 key 的查找', async () => {
    const store = memoryStorage();
    await setApiKey('custom', 'sk-a', store, 'https://a.example/v1');
    await setApiKey('custom', 'sk-b', store, 'https://b.example/v1');
    expect(await getApiKey('custom', store, 'https://a.example/v1')).toBe('sk-a');
    expect(await getApiKey('custom', store, 'https://b.example/v1')).toBe('sk-b');
    expect(await getApiKey('custom', store, 'https://a.example/v1/chat/completions')).toBe('sk-a');
  });
});

describe('存过的端点：切换不丢模型', () => {
  const targets: ProviderTarget[] = [
    target(),
    target({
      id: 'moonshot',
      providerId: 'moonshot',
      label: '月之暗面',
      baseUrl: 'https://api.moonshot.cn/v1',
      model: 'kimi-x',
    }),
  ];

  it('切到别的供应商后，原来的端点还在 targets 里', () => {
    const config = mergeConfig({
      providerId: 'moonshot',
      baseUrl: 'https://api.moonshot.cn/v1',
      model: 'kimi-x',
      targets,
    });
    expect(findTarget(config, 'custom', 'https://gw.example/v1')?.model).toBe('gpt-4o');
    expect(findTarget(config, 'moonshot', 'https://api.moonshot.cn/v1')?.label).toBe('月之暗面');
    expect(config.targets).toHaveLength(2);
  });

  it('同 URL 更新只改那一条，不会长出第二条（昵称改了也一样）', () => {
    const once = upsertTarget([target()], { ...target(), label: '新昵称', model: 'gpt-5' });
    expect(once).toHaveLength(1);
    expect(once[0]?.label).toBe('新昵称');
    expect(once[0]?.model).toBe('gpt-5');
  });

  it('合并配置时去重，同一端点只留一条', () => {
    const config = mergeConfig({
      providerId: 'custom',
      baseUrl: 'https://gw.example/v1',
      model: 'gpt-4o',
      targets: [target(), { ...target(), label: '重复的' }],
    });
    expect(config.targets).toHaveLength(1);
    expect(config.targets[0]?.label).toBe('我家网关');
  });

  it('没选模型时不收进「我的供应商」（避免空条目）', () => {
    const config = mergeConfig({ providerId: 'custom', baseUrl: 'https://gw.example/v1', model: '' });
    expect(config.targets).toHaveLength(0);
  });
});

describe('老配置升级：单自定义槽位 → 按 URL 存', () => {
  it('旧 keys.custom 搬到 custom:<URL>，config 里的 model 收进 targets', () => {
    const config = mergeConfig({
      providerId: 'custom',
      baseUrl: 'https://sky.example/v1/chat/completions',
      model: 'DeepSeek-V3.2',
      keys: { custom: 'sk-legacy' },
    });
    expect(config.keys['custom:https://sky.example/v1']).toBe('sk-legacy');
    expect(config.targets).toHaveLength(1);
    expect(config.targets[0]?.model).toBe('DeepSeek-V3.2');
    expect(config.targets[0]?.baseUrl).toBe('https://sky.example/v1');
  });

  it('内置供应商的 key 原样保留', () => {
    const config = mergeConfig({ providerId: 'deepseek', keys: { deepseek: 'sk-d' } });
    expect(config.keys['deepseek']).toBe('sk-d');
  });
});


describe('provider:save 写进 storage 后不会丢 target', () => {
  it('自定义 target 与激活配置一起落库，重新读回还在', async () => {
    const store = memoryStorage();
    const baseUrl = 'https://gw.example/v1';
    const target: ProviderTarget = {
      id: endpointKey('custom', baseUrl),
      providerId: 'custom',
      label: '我家网关',
      baseUrl,
      model: 'mimo-v2.6-flash',
      lastUsedAt: 1,
    };
    await saveConfig(
      {
        providerId: 'custom',
        baseUrl,
        model: 'mimo-v2.6-flash',
        protocol: 'openai',
        auth: 'bearer',
        targets: [target],
      },
      store,
    );
    const loaded = await loadConfig(store);
    expect(loaded.providerId).toBe('custom');
    expect(loaded.model).toBe('mimo-v2.6-flash');
    expect(loaded.targets).toHaveLength(1);
    expect(loaded.targets[0]).toMatchObject({ label: '我家网关', model: 'mimo-v2.6-flash' });
  });
});
