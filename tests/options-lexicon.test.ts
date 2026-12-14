import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { build } from 'esbuild';
import { beforeAll, describe, expect, it } from 'vitest';
import { FREE_PRESET } from '../src/providers/free-preset.js';
import { FREE_PRESET_NOTE, OPTIONS_TOUR, TOUR_CATALOG } from '../src/shared/tutorial-steps.js';

/**
 * 设置页的「本组代号词典」必须能展开编辑。
 *
 * 之前只显示组名 + 数字，改一个叫法还要回面板抽屉 —— 用户点名要的是
 * 「设置界面就能修改增减」。这里用真实 options.html + 打包后的 options.ts
 * 跑一遍：展开、改名、加条目、勾自动载入。
 */

let code = '';

beforeAll(async () => {
  await build({
    entryPoints: ['src/pages/options.ts'],
    bundle: true,
    format: 'iife',
    target: ['chrome116'],
    loader: { '.css': 'text' },
    outfile: '.tmp/test-options.js',
    logLevel: 'error',
  });
  code = readFileSync('.tmp/test-options.js', 'utf8');
});

const wait = (ms = 40): Promise<void> => new Promise((r) => setTimeout(r, ms));

function entry(canonical: string, aliases: string[]): Record<string, unknown> {
  return {
    canonical,
    kind: 'person',
    aliases,
    source: 'manual',
    status: 'confirmed',
    archived: false,
    usedIn: 0,
    createdAt: 1,
    updatedAt: 1,
  };
}

interface Harness {
  window: JSDOM['window'];
  sent: Record<string, unknown>[];
  config: Record<string, unknown>;
  lexicons: Record<string, Record<string, unknown>>;
  click: (selector: string) => void;
}

function boot(
  overrides: Record<string, unknown> = {},
  /** 本地存储预置：默认「已看过上手向导」，免得每个用例都弹一遍浮层 */
  storage: Record<string, unknown> = { onboardingSeenAt: 1 },
  failFirstConfigGets = 0,
): Harness {
  const html = readFileSync('src/pages/options.html', 'utf8').replace(
    /<script[^>]*><\/script>/g,
    '',
  );
  const dom = new JSDOM(html, {
    url: 'chrome-extension://fakeid/options.html',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const { window } = dom;
  const sent: Record<string, unknown>[] = [];
  const config: Record<string, unknown> = {
    schemaVersion: 2,
    providerId: 'mimo',
    baseUrl: 'https://api.example.com/v1',
    model: 'mimo-v2.6-flash',
    protocol: 'openai',
    auth: 'bearer',
    keys: { mimo: 'sk' },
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
    },
  };
  Object.assign(config, overrides);
  const lexicons: Record<string, Record<string, unknown>> = {
    '728481': {
      groupId: '728481',
      groupName: '我离不开音综',
      entries: [entry('张杰', ['土土']), entry('周可可', ['可可'])],
      pending: {},
      seededAt: 1,
      updatedAt: 1,
    },
    '999': {
      groupId: '999',
      groupName: 'emoji乐子组',
      entries: [entry('虞书欣', ['🐟'])],
      pending: {},
      updatedAt: 1,
    },
  };

  // jsdom 没实现 scrollIntoView（init 里会调用）
  (window.HTMLElement.prototype as unknown as { scrollIntoView: () => void }).scrollIntoView =
    () => {};
  (window as unknown as { chrome: unknown }).chrome = {
    runtime: {
      getManifest: () => ({ version: '3.8.0' }),
      sendMessage: async (msg: Record<string, unknown>) => {
        sent.push(msg);
        const type = String(msg['type']);
        const groupId = String(msg['groupId'] ?? '');
        if (type === 'config:get') {
          if (failFirstConfigGets > 0) {
            failFirstConfigGets -= 1;
            return { ok: false, error: '后台初始化中' };
          }
          return { ok: true, config };
        }
        if (type === 'config:set') {
          const p = (msg['patch'] ?? {}) as Record<string, unknown>;
          if (p['analysis'] && typeof p['analysis'] === 'object') {
            config['analysis'] = {
              ...(config['analysis'] as Record<string, unknown>),
              ...(p['analysis'] as Record<string, unknown>),
            };
            const { analysis: _a, ...rest } = p;
            Object.assign(config, rest);
          } else {
            Object.assign(config, p);
          }
          return { ok: true, config };
        }
        if (type === 'providers:info') {
          return {
            ok: true,
            providerName: 'mimo',
            model: 'mimo-v2.6-flash',
            baseUrl: 'https://api.example.com/v1',
            hasKey: true,
            permission: true,
            originPattern: 'https://api.example.com/*',
            targets: 0,
          };
        }
        if (type === 'task:list') return { ok: true, tasks: [] };
        if (type === 'batch:state') return { ok: true, batch: null };
        if (type === 'history:stats') {
          return { ok: true, count: 0, floors: 0, groups: 0, lastExportTime: 0 };
        }
        if (type === 'lexicon:list') {
          return {
            ok: true,
            seedTotal: 51,
            groups: [
              { groupId: '728481', groupName: '我离不开音综', confirmed: 2, suggested: 0, pending: 3, updatedAt: 1 },
              { groupId: '999', groupName: 'emoji乐子组', confirmed: 1, suggested: 0, pending: 0, updatedAt: 1 },
            ],
          };
        }
        if (type === 'lexicon:get') {
          return { ok: true, lexicon: lexicons[groupId] ?? { groupId, groupName: '', entries: [], pending: {}, updatedAt: 0 } };
        }
        if (type === 'lexicon:rename') {
          const lex = lexicons[groupId]!;
          const entries = (lex['entries'] as Record<string, unknown>[]).map((e) =>
            e['canonical'] === msg['from'] ? { ...e, canonical: msg['to'] } : e,
          );
          lexicons[groupId] = { ...lex, entries };
          return { ok: true, lexicon: lexicons[groupId] };
        }
        if (type === 'lexicon:add') {
          const lex = lexicons[groupId]!;
          const entries = [
            ...(lex['entries'] as Record<string, unknown>[]),
            entry(String(msg['canonical']), (msg['aliases'] as string[]) ?? []),
          ];
          lexicons[groupId] = { ...lex, entries };
          return { ok: true, lexicon: lexicons[groupId] };
        }
        if (type === 'lexicon:delete') {
          const lex = lexicons[groupId]!;
          const entries = (lex['entries'] as Record<string, unknown>[]).filter(
            (e) => e['canonical'] !== msg['canonical'],
          );
          lexicons[groupId] = { ...lex, entries };
          return { ok: true, lexicon: lexicons[groupId] };
        }
        if (type === 'lexicon:applySeed') {
          return { ok: true, lexicon: lexicons[groupId], added: 0 };
        }
        if (type === 'preset:updateFromGroup') {
          const presets = (config['seedPresets'] as Record<string, unknown>[] | undefined) ?? [];
          const preset = presets.find((p) => p['id'] === msg['presetId']);
          if (!preset) return { ok: false, error: '找不到这套预设' };
          const gid = String(msg['groupId'] ?? '');
          const lex = lexicons[gid];
          const entries = ((lex?.['entries'] as Record<string, unknown>[] | undefined) ?? [])
            .filter((e) => e['status'] === 'confirmed' && !e['archived'])
            .map((e) => ({
              canonical: e['canonical'],
              kind: e['kind'],
              aliases: e['aliases'],
              ...(e['meaning'] ? { meaning: e['meaning'] } : {}),
            }));
          if (entries.length === 0) {
            return {
              ok: false,
              error: `「${String(lex?.['groupName'] ?? gid)}」的词表还没有已确认的条目`,
            };
          }
          const updated = {
            ...preset,
            entries,
            sourceGroupId: gid,
            sourceGroupName: lex?.['groupName'],
          };
          config['seedPresets'] = presets.map((p) => (p['id'] === preset['id'] ? updated : p));
          return {
            ok: true,
            preset: updated,
            config,
            count: entries.length,
            groupName: String(lex?.['groupName'] ?? gid),
          };
        }
        if (type === 'provider:delete') {
          config['targets'] = (config['targets'] as { id: string }[]).filter(
            (t) => t.id !== msg['id'],
          );
          return { ok: true, config };
        }
        if (type === 'provider:save') {
          const url = String(msg['baseUrl'] ?? '').replace(/\/+$/, '');
          config['targets'] = [
            {
              id: `custom:${url}`,
              providerId: 'custom',
              label: String(msg['label'] || 'gw'),
              baseUrl: url,
              model: String(msg['model'] || ''),
              lastUsedAt: 1,
            },
          ];
          config['providerId'] = 'custom';
          config['baseUrl'] = url;
          config['model'] = msg['model'];
          return { ok: true, config };
        }
        return { ok: true };
      },
    },
    storage: {
      local: {
        get: async (k?: unknown) => {
          if (typeof k === 'string') return k in storage ? { [k]: storage[k] } : {};
          if (Array.isArray(k)) {
            const out: Record<string, unknown> = {};
            for (const key of k) if (typeof key === 'string' && key in storage) out[key] = storage[key];
            return out;
          }
          return {};
        },
        set: async (patch: Record<string, unknown>) => {
          Object.assign(storage, patch);
        },
      },
    },
    permissions: { contains: async () => true, request: async () => true },
  };

  window.eval(code);
  return {
    window,
    sent,
    config,
    lexicons,
    click: (selector: string) => {
      const el = window.document.querySelector(selector) as HTMLElement | null;
      if (!el) throw new Error(`找不到 ${selector}`);
      el.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    },
  };
}

describe('设置页词典：展开后能直接增删改', () => {
  it('列出所有组，展开后看到词条和「自动载入预设」开关', async () => {
    const h = boot();
    await wait(80);
    const box = h.window.document.getElementById('lex-groups')!;
    expect(box.textContent).toContain('我离不开音综');
    expect(box.textContent).toContain('emoji乐子组');
    expect(box.textContent).toContain('已确认 2 · 待确认 0 · 候选 3');
    const select = box.querySelector('[data-lex-binding="728481"]') as HTMLSelectElement;
    expect(select).toBeTruthy();
    expect(select.textContent).toContain('音综圈预设');
    expect(h.window.document.getElementById('lex-presets')?.textContent).toContain('音综圈预设');

    h.click('[data-lex-toggle="728481"]');
    await wait(80);
    const editor = box.querySelector('[data-lex-group="728481"]')!;
    expect(editor.textContent).toContain('张杰');
    expect(editor.textContent).toContain('土土');
    expect(editor.textContent).toContain('周可可');
  });

  it('改名走 lexicon:rename，改完立刻重渲染', async () => {
    const h = boot();
    await wait(80);
    h.click('[data-lex-toggle="728481"]');
    await wait(80);
    const rename = h.window.document.querySelector(
      '[data-lex-group="728481"] [data-lex-action="rename"]',
    ) as HTMLElement;
    rename.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await wait(60);
    const input = h.window.document.querySelector(
      '[data-lex-edit="728481"] [data-lex-field="name"]',
    ) as HTMLInputElement;
    expect(input.value).toBe('张杰');
    input.value = '张杰杰';
    const save = h.window.document.querySelector(
      '[data-lex-edit="728481"] [data-lex-action="save"]',
    ) as HTMLElement;
    save.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await wait(100);
    const msg = h.sent.find((m) => m['type'] === 'lexicon:rename');
    expect(msg).toMatchObject({ from: '张杰', to: '张杰杰', groupId: '728481' });
    expect(h.window.document.getElementById('lex-groups')!.textContent).toContain('张杰杰');
  });

  it('新增条目走 lexicon:add，叫法按顿号/逗号拆开', async () => {
    const h = boot();
    await wait(80);
    h.click('[data-lex-toggle="728481"]');
    await wait(80);
    h.click('[data-lex-group="728481"] [data-lex-action="add"]');
    await wait(40);
    const name = h.window.document.querySelector(
      '[data-lex-edit="728481"] [data-lex-field="name"]',
    ) as HTMLInputElement;
    const aliases = h.window.document.querySelector(
      '[data-lex-edit="728481"] [data-lex-field="aliases"]',
    ) as HTMLInputElement;
    name.value = '厉娜';
    aliases.value = 'ln、娜娜';
    h.click('[data-lex-edit="728481"] [data-lex-action="save"]');
    await wait(100);
    const msg = h.sent.find((m) => m['type'] === 'lexicon:add');
    expect(msg).toMatchObject({ canonical: '厉娜', aliases: ['ln', '娜娜'], groupId: '728481' });
    expect(h.window.document.getElementById('lex-groups')!.textContent).toContain('厉娜');
  });

  it('下拉绑定预设会写 groupSeedBindings，并立即载入该预设', async () => {
    const h = boot();
    await wait(80);
    const select = h.window.document.querySelector(
      '[data-lex-binding="999"]',
    ) as HTMLSelectElement;
    select.value = 'builtin-yinzong';
    select.dispatchEvent(new h.window.Event('change', { bubbles: true }));
    await wait(120);
    const patch = h.sent.find((m) => m['type'] === 'config:set')?.['patch'] as
      | { groupSeedBindings?: Record<string, string> }
      | undefined;
    expect(patch?.groupSeedBindings).toEqual({ '999': 'builtin-yinzong' });
    const seed = h.sent.find((m) => m['type'] === 'lexicon:applySeed');
    expect(seed).toMatchObject({ groupId: '999', presetId: 'builtin-yinzong' });
  });

  it('「存为预设」把本组词表存成新预设，可在其他组绑定', async () => {
    const h = boot();
    await wait(80);
    (h.window as unknown as { prompt: () => string }).prompt = () => '乐子组预设';
    h.click('[data-lex-toggle="728481"]');
    await wait(80);
    h.click('[data-lex-group="728481"] [data-lex-action="save-preset"]');
    await wait(120);
    const patch = h.sent.find((m) => m['type'] === 'config:set')?.['patch'] as
      | { seedPresets?: { name: string; entries: unknown[] }[] }
      | undefined;
    expect(patch?.seedPresets?.[0]?.name).toBe('乐子组预设');
    expect(patch?.seedPresets?.[0]?.entries).toHaveLength(2);
    expect(h.window.document.getElementById('lex-presets')?.textContent).toContain('乐子组预设');
  });

  it('「存为预设」会记住来源组，之后可用它的词表更新快照', async () => {
    const h = boot();
    await wait(80);
    (h.window as unknown as { prompt: () => string }).prompt = () => '音综存档';
    h.click('[data-lex-toggle="728481"]');
    await wait(80);
    h.click('[data-lex-group="728481"] [data-lex-action="save-preset"]');
    await wait(120);
    const patch = h.sent.find((m) => m['type'] === 'config:set')?.['patch'] as
      | { seedPresets?: { sourceGroupId?: string; sourceGroupName?: string }[] }
      | undefined;
    expect(patch?.seedPresets?.[0]?.sourceGroupId).toBe('728481');
    expect(patch?.seedPresets?.[0]?.sourceGroupName).toBe('我离不开音综');
  });

  it('用本组词表更新：按来源组重拍快照，并提醒已绑定的组要重新载入', async () => {
    const h = boot({
      seedPresets: [
        {
          id: 'preset-old',
          name: '乐子组预设',
          entries: [{ canonical: '虞书欣', kind: 'person', aliases: ['🐟'] }],
          sourceGroupId: '728481',
          sourceGroupName: '我离不开音综',
        },
      ],
    });
    await wait(80);
    (h.window as unknown as { confirm: () => boolean }).confirm = () => true;
    const box = h.window.document.getElementById('lex-presets')!;
    expect(box.textContent).toContain('来自「我离不开音综」');
    const select = box.querySelector('[data-preset-source="preset-old"]') as HTMLSelectElement;
    expect(select.value).toBe('728481');

    h.click('[data-preset-update="preset-old"]');
    await wait(150);
    const msg = h.sent.find((m) => m['type'] === 'preset:updateFromGroup');
    expect(msg).toMatchObject({ presetId: 'preset-old', groupId: '728481' });
    const updated = (h.config['seedPresets'] as { entries: { canonical: string }[] }[])[0]!;
    expect(updated.entries.map((e) => e.canonical)).toEqual(['张杰', '周可可']);
    const toastText = h.window.document.getElementById('toast')?.textContent ?? '';
    expect(toastText).toContain('已更新为 2 条');
    expect(toastText).toContain('载入预设');
  });

  it('老预设没有来源组：先在下拉里选一个组，也能更新', async () => {
    const h = boot({
      seedPresets: [
        {
          id: 'preset-legacy',
          name: '老预设',
          entries: [{ canonical: '虞书欣', kind: 'person', aliases: ['🐟'] }],
        },
      ],
    });
    await wait(80);
    (h.window as unknown as { confirm: () => boolean }).confirm = () => true;
    const select = h.window.document.querySelector(
      '[data-preset-source="preset-legacy"]',
    ) as HTMLSelectElement;
    expect(select).toBeTruthy();
    expect(select.value).toBe('');

    // 还没选组就点 → 明确提示，且不发请求
    h.click('[data-preset-update="preset-legacy"]');
    await wait(80);
    expect(h.sent.some((m) => m['type'] === 'preset:updateFromGroup')).toBe(false);
    expect(h.window.document.getElementById('toast')?.textContent).toContain('先选一个来源组');

    // 选了组再点 → 用该组词表更新，并把来源组记下来
    select.value = '999';
    h.click('[data-preset-update="preset-legacy"]');
    await wait(150);
    const msg = h.sent.find((m) => m['type'] === 'preset:updateFromGroup');
    expect(msg).toMatchObject({ presetId: 'preset-legacy', groupId: '999' });
    const updated = (
      h.config['seedPresets'] as { entries: { canonical: string }[]; sourceGroupId?: string }[]
    )[0]!;
    expect(updated.entries.map((e) => e.canonical)).toEqual(['虞书欣']);
    expect(updated.sourceGroupId).toBe('999');
  });

  it('来源组词表没了时明确报错，不静默失败', async () => {
    const h = boot({
      seedPresets: [
        {
          id: 'preset-gone',
          name: '旧预设',
          entries: [{ canonical: '虞书欣', kind: 'person', aliases: ['🐟'] }],
          sourceGroupId: '404',
          sourceGroupName: '已解散的小组',
        },
      ],
    });
    await wait(80);
    (h.window as unknown as { confirm: () => boolean }).confirm = () => true;
    expect(h.window.document.getElementById('lex-presets')?.textContent).toContain(
      '来源组词表已删除',
    );
    h.click('[data-preset-update="preset-gone"]');
    await wait(150);
    const toastText = h.window.document.getElementById('toast')?.textContent ?? '';
    expect(toastText).toContain('更新失败');
    expect(toastText).toContain('还没有已确认的条目');
  });
});


describe('自定义供应商保存', () => {
  it('没填模型时明确提示，并且不会静默重置成空表单', async () => {
    const h = boot();
    await wait(80);
    h.click('[data-id="custom"]');
    await wait(40);
    (h.window.document.getElementById('pv-url') as HTMLInputElement).value =
      'https://gw.example/v1';
    (h.window.document.getElementById('pv-key') as HTMLInputElement).value = 'sk-test';
    h.click('#pv-save');
    await wait(80);
    expect(h.sent.some((m) => m['type'] === 'provider:save')).toBe(false);
    expect(h.window.document.getElementById('toast')?.textContent).toContain('模型');
    expect((h.window.document.getElementById('pv-url') as HTMLInputElement).value).toBe(
      'https://gw.example/v1',
    );
  });

  it('URL / Key / 模型都填了就会写入，并出现在「我的供应商」', async () => {
    const h = boot();
    await wait(80);
    h.click('[data-id="custom"]');
    await wait(40);
    (h.window.document.getElementById('pv-url') as HTMLInputElement).value =
      'https://gw.example/v1';
    (h.window.document.getElementById('pv-key') as HTMLInputElement).value = 'sk-test';
    (h.window.document.getElementById('pv-model-input') as HTMLInputElement).value =
      'my-model';
    h.click('#pv-save');
    await wait(120);
    const msg = h.sent.find((m) => m['type'] === 'provider:save');
    expect(msg).toMatchObject({
      providerId: 'custom',
      baseUrl: 'https://gw.example/v1',
      model: 'my-model',
      activate: true,
    });
    expect((h.config['targets'] as unknown[]).length).toBe(1);
    expect(h.window.document.getElementById('saved-list')?.textContent).toContain('my-model');
  });
});


describe('我的供应商：删除与免费预设提醒', () => {
  it('点 × 确认后删除已保存的供应商', async () => {
    const target = {
      id: 'custom:https://gw.example/v1',
      providerId: 'custom',
      label: '我家网关',
      baseUrl: 'https://gw.example/v1',
      model: 'my-model',
      lastUsedAt: 1,
    };
    const h = boot({
      targets: [target],
      providerId: 'deepseek',
      baseUrl: 'https://api.deepseek.com',
      model: 'deepseek-chat',
    });
    await wait(80);
    (h.window as unknown as { confirm: () => boolean }).confirm = () => true;
    expect(h.window.document.getElementById('saved-list')?.textContent).toContain('我家网关');
    h.click('[data-save-del="custom:https://gw.example/v1"]');
    await wait(120);
    expect(h.sent.some((m) => m['type'] === 'provider:delete' && m['id'] === target.id)).toBe(true);
    expect(h.window.document.getElementById('saved-list')?.textContent).not.toContain('我家网关');
  });

  it('当前激活内置免费预设时，顶部横幅提醒换成自己的供应商', async () => {
    const h = boot({
      providerId: 'custom',
      baseUrl: FREE_PRESET.baseUrl,
      model: FREE_PRESET.model,
      targets: [
        {
          id: FREE_PRESET.targetId,
          providerId: 'custom',
          label: FREE_PRESET.label,
          baseUrl: FREE_PRESET.baseUrl,
          model: FREE_PRESET.model,
          lastUsedAt: 1,
        },
      ],
      keys: { [FREE_PRESET.targetId]: 'sk-test' },
    });
    await wait(100);
    const banner = h.window.document.getElementById('free-preset-banner')?.textContent ?? '';
    expect(banner).toContain('内置免费预设');
    expect(banner).toContain('RPM 100');
    expect(banner).toContain('TPM 2000000');
    expect(banner).toContain('小水管请轻蹬');
    expect(banner).toContain('限流');
    expect(banner).toContain('自己的供应商');
  });
});

describe('分析参数：追问开关', () => {
  it('勾选/取消「允许追问」会写回 analysis.followupEnabled', async () => {
    const h = boot();
    await wait(80);
    const box = h.window.document.getElementById('set-followup') as HTMLInputElement;
    expect(box).toBeTruthy();
    expect(box.checked).toBe(true);
    box.checked = false;
    box.dispatchEvent(new h.window.Event('change', { bubbles: true }));
    await wait(80);
    const patch = h.sent.find((m) => m['type'] === 'config:set')?.['patch'] as
      | { analysis?: { followupEnabled?: boolean } }
      | undefined;
    expect(patch?.analysis?.followupEnabled).toBe(false);
  });
});


describe('教程中心：三套教程各在各的页面', () => {
  it('默认折叠成一行，不占首屏四行高度', async () => {
    const h = boot();
    await wait(100);
    const list = h.window.document.querySelector('.tour-hub-list') as HTMLElement;
    expect(list.hasAttribute('hidden')).toBe(true);
    const toggle = h.window.document.querySelector('[data-tour-toggle]') as HTMLElement;
    expect(toggle.textContent).toContain('📖 教程');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    // 三行还在 DOM 里，只是折叠着
    expect(h.window.document.querySelectorAll('[data-tour-scope]')).toHaveLength(3);
  });

  it('点一下展开，再点收起', async () => {
    const h = boot();
    await wait(100);
    const doc = h.window.document;
    h.click('[data-tour-toggle]');
    expect((doc.querySelector('.tour-hub-list') as HTMLElement).hasAttribute('hidden')).toBe(false);
    expect(doc.querySelector('[data-tour-toggle]')?.getAttribute('aria-expanded')).toBe('true');
    h.click('[data-tour-toggle]');
    expect((doc.querySelector('.tour-hub-list') as HTMLElement).hasAttribute('hidden')).toBe(true);
  });

  it('展开后三行对应三个页面，每行都能单独重看', async () => {
    const h = boot();
    await wait(100);
    h.click('[data-tour-toggle]');
    const rows = h.window.document.querySelectorAll('[data-tour-scope]');
    expect(rows).toHaveLength(3);
    const scopes = [...rows].map((r) => (r as HTMLElement).dataset['tourScope']);
    expect(scopes).toEqual(['options', 'group', 'topic']);
    for (const row of rows) expect(row.textContent).toContain('看');
  });

  it('第一次打开设置页自动弹「设置页」那套，停在第一步', async () => {
    const h = boot({}, {});
    await wait(120);
    expect(h.window.document.querySelector('.tour-root')).toBeTruthy();
    expect(h.window.document.querySelector('.tour-title')?.textContent).toBe(OPTIONS_TOUR[0]!.title);
    expect(h.window.document.querySelector('.tour-count')?.textContent).toBe(
      `1 / ${OPTIONS_TOUR.length}`,
    );
  });

  it('看过之后不再自动弹；点横条里的入口能重看', async () => {
    const h = boot({}, { tutorialSeen: { options: 1 } });
    await wait(120);
    expect(h.window.document.querySelector('.tour-root')).toBeNull();
    h.click('[data-tour-toggle]');
    h.click('[data-tour-scope="options"]');
    expect(h.window.document.querySelector('.tour-root')).toBeTruthy();
  });

  it('老版本只记了 onboardingSeenAt 的人也不会被重新弹一次', async () => {
    const h = boot({}, { onboardingSeenAt: 1 });
    await wait(120);
    expect(h.window.document.querySelector('.tour-root')).toBeNull();
  });

  it('在设置页看论坛页/楼内页那套时，先说明"这里只是说明，动手请回那个页面"', async () => {
    const h = boot({}, { tutorialSeen: { options: 1 } });
    await wait(100);
    h.click('[data-tour-toggle]');
    h.click('[data-tour-scope="group"]');
    const body = h.window.document.querySelector('.tour-body')?.textContent ?? '';
    expect(body).toContain('论坛页（小组列表）');
    expect(body).toContain('回到那个页面');
    // 设置页里没有面板元素，别留一个找不到的锚点
    expect(h.window.document.querySelector('.tour-spot')?.hasAttribute('hidden')).toBe(true);
  });

  it('可以一步步走完，最后一步按钮变成「知道了」，关掉即记住', async () => {
    const store: Record<string, unknown> = {};
    const h = boot({}, store);
    await wait(120);
    const doc = h.window.document;
    for (let i = 0; i < OPTIONS_TOUR.length - 1; i += 1) {
      doc.querySelector<HTMLElement>('[data-tour="next"]')?.dispatchEvent(
        new h.window.MouseEvent('click', { bubbles: true }),
      );
      expect(doc.querySelector('.tour-title')?.textContent).toBe(OPTIONS_TOUR[i + 1]!.title);
    }
    const next = doc.querySelector('[data-tour="next"]')!;
    expect(next.textContent).toBe('知道了');
    next.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await wait(40);
    expect(doc.querySelector('.tour-root')).toBeNull();
    const seen = store['tutorialSeen'] as Record<string, number>;
    expect(typeof seen['options']).toBe('number');
  });

  it('Esc 能关掉教程', async () => {
    const h = boot({}, {});
    await wait(120);
    const doc = h.window.document;
    expect(doc.querySelector('.tour-root')).toBeTruthy();
    doc.dispatchEvent(new h.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await wait(40);
    expect(doc.querySelector('.tour-root')).toBeNull();
  });

  it('用着免费预设时，「填 Key」那一步会说清效果一般 + 要轻蹬', async () => {
    const store: Record<string, unknown> = {};
    const h = boot(
      { providerId: 'custom', baseUrl: FREE_PRESET.baseUrl, model: FREE_PRESET.model },
      store,
    );
    await wait(120);
    const doc = h.window.document;
    // 第 1 步先别吵
    expect(doc.querySelector('.tour-warn')).toBeNull();
    doc.querySelector<HTMLElement>('[data-tour="next"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    doc.querySelector<HTMLElement>('[data-tour="next"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    const text = doc.querySelector('.tour-warn')?.textContent ?? '';
    expect(text).toContain('效果一般');
    expect(text).toContain('轻蹬');
    expect(text).toContain('RPM 100');
    expect(text).toContain('批量分析');
  });

  it('换了自己 Key 的人看不到那段警告', async () => {
    const h = boot({}, {});
    await wait(120);
    const doc = h.window.document;
    for (let i = 0; i < 3; i += 1) {
      doc.querySelector<HTMLElement>('[data-tour="next"]')?.dispatchEvent(
        new h.window.MouseEvent('click', { bubbles: true }),
      );
    }
    expect(doc.querySelector('.tour-warn')).toBeNull();
  });

  it('三套教程的标题互不重复（别写成三份一样的）', () => {
    const titles = TOUR_CATALOG.map((t) => t.title);
    expect(new Set(titles).size).toBe(3);
    expect(titles).toEqual(['设置页', '论坛页（小组列表）', '楼内页（帖子）']);
  });

  it('免费预设提示本身不含任何凭据', () => {
    expect(FREE_PRESET_NOTE).not.toMatch(/sk-|github_pat_|Bearer\s+\w/);
  });
});

describe('设置页冷启动兜底：先渲染列表 + 自动重试恢复', () => {
  it('后台前两次 config:get 尚未就绪时，先画出供应商列表并自动重试成功', async () => {
    const h = boot({}, { onboardingSeenAt: 1 }, 2);
    // 刚启动时左边供应商列表已立刻出现，不再是一片空白
    expect(h.window.document.querySelectorAll('.pv-item').length).toBeGreaterThan(20);
    // 等两次 250ms 重试走完
    await wait(650);
    const detailText = h.window.document.getElementById('pv-detail')?.textContent ?? '';
    expect(detailText).toContain('DeepSeek');
    expect(detailText).toContain('测试连接');
    expect(h.window.document.getElementById('saved-list')?.textContent).not.toContain('读取中');
  });
});

describe('设置页跟随爬楼主题', () => {
  it('启动时按共享键套上主题（暗夜 + theme-dark）', async () => {
    const h = boot({}, { onboardingSeenAt: 1, da_theme_v1: 'night' });
    await wait(80);
    const body = h.window.document.body;
    expect(body.dataset['theme']).toBe('night');
    expect(body.classList.contains('theme-dark')).toBe(true);
    expect(h.window.document.documentElement.style.colorScheme).toBe('dark');
  });

  it('浅色主题不打 theme-dark；没有共享值时回落到旧 darkMode', async () => {
    const light = boot({}, { onboardingSeenAt: 1, da_theme_v1: 'mint' });
    await wait(80);
    expect(light.window.document.body.dataset['theme']).toBe('mint');
    expect(light.window.document.body.classList.contains('theme-dark')).toBe(false);

    // 旧版只存过 storage.darkMode：照样能还原成暗夜
    const legacy = boot({}, { onboardingSeenAt: 1, darkMode: true });
    await wait(80);
    expect(legacy.window.document.body.dataset['theme']).toBe('dark');
  });

  it('宿主切回设置页时，__DA_APPLY_THEME__ 能重新读一次主题', async () => {
    const h = boot({}, { onboardingSeenAt: 1, da_theme_v1: 'ocean' });
    await wait(80);
    expect(h.window.document.body.dataset['theme']).toBe('ocean');

    // 模拟在爬楼界面换了主题（同一个共享键），宿主再切回来
    (h.window as unknown as { __DA_APPLY_THEME__?: () => void }).__DA_APPLY_THEME__?.();
    await wait(30);
    expect(h.window.document.body.dataset['theme']).toBe('ocean');

    // 直接改存储后再调一次，应立刻跟着变
    (h.window as unknown as { chrome: { storage: { local: { set: (i: Record<string, unknown>) => Promise<void> } } } })
      .chrome.storage.local.set({ da_theme_v1: 'sepia' });
    (h.window as unknown as { __DA_APPLY_THEME__?: () => void }).__DA_APPLY_THEME__?.();
    await wait(30);
    expect(h.window.document.body.dataset['theme']).toBe('sepia');
  });

  it('关掉昵称脱敏只发单字段 patch，切回设置页时 __DA_SYNC_CONFIG__ 会同步最新存储状态', async () => {
    const h = boot({}, { onboardingSeenAt: 1 });
    await wait(80);
    const mask = h.window.document.getElementById('set-mask') as HTMLInputElement;
    expect(mask.checked).toBe(true);

    mask.checked = false;
    mask.dispatchEvent(new h.window.Event('change', { bubbles: true }));
    await wait(50);

    const patchMsg = h.sent.find(
      (m) => m['type'] === 'config:set' && 'maskNicknames' in (((m['patch'] as { analysis?: Record<string, unknown> })?.analysis) ?? {}),
    );
    expect(patchMsg?.['patch']).toEqual({ analysis: { maskNicknames: false } });

    // 模拟外部把 thinking 改成了 high，宿主切回设置页触发 __DA_SYNC_CONFIG__
    const thinkingSel = h.window.document.getElementById('set-thinking') as HTMLSelectElement;
    expect(thinkingSel.value).toBe('off');
    await (
      h.window as unknown as {
        chrome: { runtime: { sendMessage: (m: unknown) => Promise<unknown> } };
      }
    ).chrome.runtime.sendMessage({
      type: 'config:set',
      patch: { analysis: { thinking: 'high' } },
    });
    (h.window as unknown as { __DA_SYNC_CONFIG__?: () => void }).__DA_SYNC_CONFIG__?.();
    await wait(50);
    expect(thinkingSel.value).toBe('high');
    expect(mask.checked).toBe(false);
    // 已移除冗余的「我的豆列」设置页卡片
    expect(h.window.document.getElementById('doulist-list')).toBeNull();
  });
});
