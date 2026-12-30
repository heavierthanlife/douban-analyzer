import type { AnalysisSettings, ConfigV2, ProviderTarget, SeedEntry, SeedPreset } from '../shared/types.js';
import { BUILTIN_SEED_PRESET_ID } from '../lexicon/presets.js';

export const DEFAULT_SETTINGS: AnalysisSettings = {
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
  // 0 = 不限：新手最怕的是"点一下不知道扣多少"，不是"被拦住"，所以默认不拦，只报数
  maxSpendCny: 0,
  priceInputPerM: null,
  priceOutputPerM: null,
};

export const DEFAULT_CONFIG: ConfigV2 = {
  schemaVersion: 2,
  providerId: 'deepseek',
  baseUrl: 'https://api.deepseek.com',
  model: '',
  protocol: 'openai',
  auth: 'bearer',
  keys: {},
  targets: [],
  seedPresets: [],
  groupSeedBindings: {},
  analysis: DEFAULT_SETTINGS,
  darkMode: false,
};

export interface StorageLike {
  get(keys: string | string[] | null): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
}

/** chrome.storage.local 适配；测试时可换成内存实现 */
export function chromeStorage(): StorageLike {
  return {
    async get(keys) {
      return (await chrome.storage.local.get(keys as string[])) as Record<string, unknown>;
    },
    async set(items) {
      await chrome.storage.local.set(items);
    },
  };
}

export function memoryStorage(initial: Record<string, unknown> = {}): StorageLike {
  const data = { ...initial };
  return {
    async get(keys) {
      if (keys === null) return { ...data };
      const list = Array.isArray(keys) ? keys : [keys];
      const out: Record<string, unknown> = {};
      for (const k of list) if (k in data) out[k] = data[k];
      return out;
    },
    async set(items) {
      Object.assign(data, items);
    },
  };
}

const CONFIG_KEY = 'configV2';

/**
 * 规范化 base URL：小写 host、去掉尾斜杠、去掉 /chat/completions 这类端点后缀。
 * 自定义供应商以它作为「是不是同一家」的唯一标准 —— 昵称改了也不会变成两条。
 */
export function normalizeBaseUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  const stripped = trimmed.replace(/\/+$/, '').replace(/\/(?:chat\/completions|completions)$/i, '');
  try {
    const url = new URL(stripped);
    return `${url.protocol}//${url.host.toLowerCase()}${url.pathname.replace(/\/+$/, '')}`;
  } catch {
    return stripped;
  }
}

/**
 * 端点身份 = key 的 id。
 * 内置供应商就是 providerId；自定义是 `custom:<规范化URL>`。
 */
export function endpointKey(providerId: string, baseUrl: string): string {
  if (providerId !== 'custom') return providerId;
  const norm = normalizeBaseUrl(baseUrl);
  return norm ? `custom:${norm}` : 'custom';
}

function targetLabel(providerId: string, baseUrl: string): string {
  if (providerId !== 'custom') return '';
  try {
    return new URL(baseUrl).host;
  } catch {
    return baseUrl;
  }
}

/**
 * 把存过的端点补齐 + 去重 + 把「当前正在用的这一组」并进去。
 *
 * 并进去这一条是给老配置升级用的：升级前只有一个 model/baseUrl，
 * 用户切走再切回时模型会丢；第一次 loadConfig 时把它收进 targets，
 * 之后就一直是「点一下就切回上次的模型」。
 */
export function normalizeTargets(partial: Partial<ConfigV2>): ProviderTarget[] {
  const out: ProviderTarget[] = [];
  const seen = new Set<string>();
  const push = (raw: Partial<ProviderTarget> | undefined): void => {
    if (!raw || typeof raw !== 'object') return;
    const providerId = String(raw.providerId ?? '');
    if (!providerId) return;
    const baseUrl =
      providerId === 'custom' ? normalizeBaseUrl(String(raw.baseUrl ?? '')) : String(raw.baseUrl ?? '');
    const model = String(raw.model ?? '');
    if (!model) return;
    const id = endpointKey(providerId, baseUrl);
    if (seen.has(id)) return;
    seen.add(id);
    out.push({
      id,
      providerId,
      label: String(raw.label ?? '') || targetLabel(providerId, baseUrl),
      baseUrl,
      model,
      lastUsedAt: Number(raw.lastUsedAt ?? 0) || 0,
    });
  };

  for (const t of partial.targets ?? []) push(t);

  const activeId = endpointKey(String(partial.providerId ?? ''), String(partial.baseUrl ?? ''));
  if (!seen.has(activeId) && String(partial.model ?? '').trim()) {
    push({
      providerId: String(partial.providerId ?? ''),
      baseUrl: String(partial.baseUrl ?? ''),
      model: String(partial.model ?? ''),
      label: '',
      lastUsedAt: 0,
    });
  }
  return out;
}

/** 在 targets 里找同一个端点（内置按 id，自定义按规范化 URL） */
export function findTarget(
  config: Pick<ConfigV2, 'targets'>,
  providerId: string,
  baseUrl: string,
): ProviderTarget | undefined {
  const id = endpointKey(providerId, baseUrl);
  return (config.targets ?? []).find((t) => t.id === id);
}

/** 新增/更新一个端点（同 URL 就是同一条，不会长出两条） */
export function upsertTarget(targets: ProviderTarget[], target: ProviderTarget): ProviderTarget[] {
  const idx = targets.findIndex((t) => t.id === target.id);
  const next = [...targets];
  if (idx >= 0) next[idx] = { ...next[idx], ...target };
  else next.push(target);
  return next;
}

export async function loadConfig(storage: StorageLike = chromeStorage()): Promise<ConfigV2> {
  const raw = await storage.get([CONFIG_KEY]);
  const stored = raw[CONFIG_KEY] as Partial<ConfigV2> | undefined;
  if (!stored) return { ...DEFAULT_CONFIG, analysis: { ...DEFAULT_SETTINGS }, targets: [] };
  return mergeConfig(stored);
}

function isSeedEntry(value: unknown): value is SeedEntry {
  if (!value || typeof value !== 'object') return false;
  const e = value as SeedEntry;
  return (
    typeof e.canonical === 'string' &&
    e.canonical.trim().length > 0 &&
    (e.kind === 'person' || e.kind === 'show' || e.kind === 'jargon') &&
    Array.isArray(e.aliases) &&
    e.aliases.every((a) => typeof a === 'string')
  );
}

function normalizeSeedPresets(raw: unknown): SeedPreset[] {
  if (!Array.isArray(raw)) return [];
  const out: SeedPreset[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const p = item as Partial<SeedPreset>;
    const id = typeof p.id === 'string' ? p.id.trim() : '';
    const name = typeof p.name === 'string' ? p.name.trim() : '';
    if (!id || !name) continue;
    const entries = Array.isArray(p.entries) ? p.entries.filter(isSeedEntry) : [];
    const sourceGroupId = typeof p.sourceGroupId === 'string' ? p.sourceGroupId.trim() : '';
    const sourceGroupName = typeof p.sourceGroupName === 'string' ? p.sourceGroupName.trim() : '';
    out.push({
      id,
      name,
      entries,
      ...(sourceGroupId ? { sourceGroupId } : {}),
      ...(sourceGroupName ? { sourceGroupName } : {}),
    });
  }
  return out;
}

function normalizeSeedBindings(partial: Partial<ConfigV2>): Record<string, string> {
  const out: Record<string, string> = {};
  const raw = partial.groupSeedBindings;
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [groupId, presetId] of Object.entries(raw)) {
      if (typeof groupId === 'string' && groupId && typeof presetId === 'string' && presetId) {
        out[groupId] = presetId;
      }
    }
  }
  // 老版本是 autoSeedGroups: string[]（只有音综那一套），迁移成"绑定内置预设"
  const legacy = (partial as { autoSeedGroups?: unknown }).autoSeedGroups;
  if (Array.isArray(legacy)) {
    for (const groupId of legacy) {
      if (typeof groupId === 'string' && groupId.trim() && !out[groupId.trim()]) {
        out[groupId.trim()] = BUILTIN_SEED_PRESET_ID;
      }
    }
  }
  return out;
}

export function mergeConfig(partial: Partial<ConfigV2>): ConfigV2 {
  const keys = { ...DEFAULT_CONFIG.keys, ...(partial.keys ?? {}) };
  // 旧版自定义供应商只有一个 key 槽位（keys.custom）：升级时搬到 URL 名下，
  // 老 key 保留不动，避免用户哪天把 URL 填回去时又找不到。
  if (partial.providerId === 'custom') {
    const keyId = endpointKey('custom', String(partial.baseUrl ?? ''));
    if (keyId !== 'custom' && keys['custom'] && !keys[keyId]) keys[keyId] = keys['custom'];
  }
  const merged: ConfigV2 = {
    ...DEFAULT_CONFIG,
    ...partial,
    schemaVersion: 2,
    keys,
    targets: [],
    seedPresets: normalizeSeedPresets(partial.seedPresets),
    groupSeedBindings: normalizeSeedBindings(partial),
    analysis: { ...DEFAULT_SETTINGS, ...(partial.analysis ?? {}) },
  };
  merged.targets = normalizeTargets({ ...merged, targets: partial.targets ?? [] });
  return merged;
}

export type ConfigPatch = Omit<Partial<ConfigV2>, 'analysis'> & {
  analysis?: Partial<AnalysisSettings>;
};

/**
 * 配置读-改-写串行队列（按存储实例隔离）。
 *
 * 面板切思考档位（config:set）与设置页保存供应商（provider:save）可能同时到达，
 * 各自 loadConfig 读到同一份旧配置再写回，后写者会把先写者的字段覆盖掉。
 * 这里把整个 load→merge→set 放进 Promise 链，保证同一存储上的写入串行执行。
 */
const configWriteQueues = new WeakMap<StorageLike, Promise<void>>();

function enqueueConfigWrite<T>(storage: StorageLike, task: () => Promise<T>): Promise<T> {
  const prev = configWriteQueues.get(storage) ?? Promise.resolve();
  const run = prev.then(task, task);
  configWriteQueues.set(
    storage,
    run.then(
      () => undefined,
      () => undefined,
    ),
  );
  return run;
}

export async function saveConfig(
  patch: ConfigPatch,
  storage: StorageLike = chromeStorage(),
): Promise<ConfigV2> {
  return enqueueConfigWrite(storage, async () => {
    const current = await loadConfig(storage);
    const analysis = patch.analysis
      ? { ...DEFAULT_SETTINGS, ...current.analysis, ...patch.analysis }
      : current.analysis;
    const next = mergeConfig({ ...current, ...patch, analysis });
    await storage.set({ [CONFIG_KEY]: next });
    return next;
  });
}

export async function getApiKey(
  providerId: string,
  storage: StorageLike = chromeStorage(),
  baseUrl = '',
): Promise<string> {
  const config = await loadConfig(storage);
  const keyId = endpointKey(providerId, baseUrl);
  return config.keys[keyId] ?? (providerId === 'custom' ? config.keys['custom'] ?? '' : '');
}

export async function setApiKey(
  providerId: string,
  apiKey: string,
  storage: StorageLike = chromeStorage(),
  baseUrl = '',
): Promise<void> {
  await enqueueConfigWrite(storage, async () => {
    const config = await loadConfig(storage);
    const keys = { ...config.keys };
    const keyId = endpointKey(providerId, baseUrl);
    if (apiKey) keys[keyId] = apiKey;
    else delete keys[keyId];
    await storage.set({ [CONFIG_KEY]: { ...config, keys } });
  });
}

// ───────────────────────── v1 → v2 迁移 ─────────────────────────

export interface LegacyInput {
  aiProvider?: unknown;
  aiApiKey?: unknown;
  aiModel?: unknown;
  aiDeepMode?: unknown;
  providerKeys?: unknown;
  customProviders?: unknown;
  darkMode?: unknown;
  analysisHistory?: unknown;
}

export interface MigrationResult {
  config: ConfigV2;
  migratedKeys: string[];
  /** 旧历史条数，交给 history 层逐条包装 */
  legacyHistoryCount: number;
}

/**
 * 迁移是**纯函数**：不读不写存储，只把旧形状映射成新形状，方便单测。
 */
export function migrateFromV1(raw: LegacyInput): MigrationResult {
  const migratedKeys: string[] = [];
  const config: ConfigV2 = { ...DEFAULT_CONFIG, analysis: { ...DEFAULT_SETTINGS } };

  const provider = typeof raw.aiProvider === 'string' ? raw.aiProvider : '';
  if (provider) {
    config.providerId = provider;
    migratedKeys.push('aiProvider');
  }

  const model = typeof raw.aiModel === 'string' ? raw.aiModel : '';
  if (model) {
    config.model = model;
    migratedKeys.push('aiModel');
  }

  const keys: Record<string, string> = {};
  if (raw.providerKeys && typeof raw.providerKeys === 'object') {
    for (const [k, v] of Object.entries(raw.providerKeys as Record<string, unknown>)) {
      if (typeof v === 'string' && v) keys[k] = v;
    }
    migratedKeys.push('providerKeys');
  }
  // 旧版只有一个全局 key，落到当时的 provider 名下
  if (typeof raw.aiApiKey === 'string' && raw.aiApiKey && !keys[config.providerId]) {
    keys[config.providerId] = raw.aiApiKey;
    migratedKeys.push('aiApiKey');
  }
  config.keys = keys;

  if (typeof raw.darkMode === 'boolean') {
    config.darkMode = raw.darkMode;
    migratedKeys.push('darkMode');
  }

  if (typeof raw.aiDeepMode === 'boolean') {
    config.analysis.budget = raw.aiDeepMode ? 'deep' : 'balanced';
    migratedKeys.push('aiDeepMode');
  }

  const legacyHistoryCount = Array.isArray(raw.analysisHistory) ? raw.analysisHistory.length : 0;
  if (legacyHistoryCount > 0) migratedKeys.push('analysisHistory');

  return { config, migratedKeys, legacyHistoryCount };
}

/** 旧历史条目 → 新形状（字段缺失一律补默认，不丢记录） */
export function migrateHistoryEntry(entry: unknown): Record<string, unknown> | null {
  if (!entry || typeof entry !== 'object') return null;
  const e = entry as Record<string, unknown>;
  const topicId = String(e['topicId'] ?? e['topic_id'] ?? '');
  if (!topicId) return null;
  return {
    ...e,
    schemaVersion: 2,
    topicId,
    total: Number(e['totalComments'] ?? e['total'] ?? 0),
    lastCommentId: String(e['lastCommentId'] ?? ''),
    estimated: true,
  };
}
