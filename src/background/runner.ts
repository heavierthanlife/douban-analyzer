import type {
  AnalysisSettings,
  ChatMessage,
  ConfigV2,
  HistoryEntry,
  LlmResponse,
  ProgressEvent,
  ProviderPreset,
} from '../shared/types.js';
import { CUSTOM_PROVIDER, findProvider } from '../providers/catalog.js';
import { streamChat } from '../providers/stream.js';
import { sendChat, type FetchLike } from '../providers/adapters/openai.js';
import { runAnalysis, type RunAnalysisOutput } from '../analysis/pipeline.js';
import { DoubanClient } from '../data/douban-client.js';
import type { HistoryStore } from './history.js';
import { applySeed, emptyLexicon, type LexiconStore } from '../lexicon/store.js';
import { seedPresetForGroup } from '../lexicon/presets.js';
import { endpointKey, findTarget, type StorageLike } from './storage.js';
import { resolvePrice } from '../shared/cost.js';

export interface RunnerDeps {
  config: ConfigV2;
  storage: StorageLike;
  history: HistoryStore;
  lexiconStore: LexiconStore;
  /** 发起分析的标签页 id：有它就能让豆瓣请求走页面上下文（带登录 cookie） */
  tabId?: number;
  /** 豆瓣请求专用的 fetch（经页面转发，带登录态）；绝不能拿来发模型请求 */
  doubanFetch?: FetchLike;
  /** 通用 fetch（模型请求）；默认全局 fetch */
  fetchImpl?: FetchLike;
  /** 单次模型请求超时（默认 180 秒） */
  llmTimeoutMs?: number;
  onProgress?: (e: ProgressEvent) => void;
  signal?: AbortSignal;
  /**
   * 每次真正发起模型请求前的钩子。任务被暂停时在这里挂起，
   * 取消时抛 AbortError——这就是"暂停/继续"的落点，不用重跑整个分析。
   */
  beforeCall?: (label: string) => Promise<void>;
}

export interface RunnerResult extends RunAnalysisOutput {
  history: HistoryEntry;
}

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

export function resolvePreset(config: ConfigV2): ProviderPreset {
  if (config.providerId === CUSTOM_PROVIDER.id) {
    if (!config.baseUrl) throw new ConfigError('自定义供应商还没填 base URL');
    return {
      ...CUSTOM_PROVIDER,
      baseUrl: config.baseUrl,
      contextWindow: config.analysis.contextWindowOverride ?? CUSTOM_PROVIDER.contextWindow,
    };
  }
  const preset = findProvider(config.providerId);
  if (!preset) throw new ConfigError(`未知供应商：${config.providerId}`);
  return {
    ...preset,
    baseUrl: config.baseUrl || preset.baseUrl,
    contextWindow: config.analysis.contextWindowOverride ?? preset.contextWindow,
  };
}

export function resolveApiKey(config: ConfigV2): string {
  const keyId = endpointKey(config.providerId, config.baseUrl);
  const key = config.keys[keyId] ?? (config.providerId === 'custom' ? config.keys['custom'] ?? '' : '');
  if (!key) throw new ConfigError('还没填 API Key（右键扩展图标 → 设置）');
  return key;
}

/** 结果页/历史里显示的供应商名：优先用户起的昵称，其次内置名 */
export function resolveProviderLabel(config: ConfigV2, preset: ProviderPreset): string {
  const hit = findTarget(config, config.providerId, config.baseUrl);
  if (hit?.label) return hit.label;
  if (config.providerId === 'custom') {
    try {
      return new URL(config.baseUrl).host;
    } catch {
      return '自定义';
    }
  }
  return preset.name;
}

export function assertModel(config: ConfigV2): string {
  const model = config.model.trim();
  if (!model) throw new ConfigError('还没选模型（设置里点「获取模型列表」或手动填写）');
  return model;
}

export function originPattern(baseUrl: string): string {
  const url = new URL(baseUrl);
  return `${url.protocol}//${url.host}/*`;
}

export async function hasOriginPermission(baseUrl: string): Promise<boolean> {
  try {
    return await chrome.permissions.contains({ origins: [originPattern(baseUrl)] });
  } catch {
    return false;
  }
}

/** 空词表（没条目、没候选）不值得落盘，否则设置页会多出一堆空组 */
function hasLexiconContent(lexicon: {
  entries: unknown[];
  pending: Record<string, unknown>;
}): boolean {
  return lexicon.entries.length > 0 || Object.keys(lexicon.pending).length > 0;
}

export function makeChatFn(
  preset: ProviderPreset,
  apiKey: string,
  model: string,
  fetchImpl?: FetchLike,
  beforeCall?: (label: string) => Promise<void>,
  llmTimeoutMs?: number,
): (req: {
  messages: ChatMessage[];
  temperature: number;
  maxTokens: number;
  label: string;
  thinking?: import('../shared/types.js').ThinkingLevel;
  jsonMode?: boolean;
  signal?: AbortSignal;
  /** 合并阶段流式回调；有它就走 SSE，逐步把文本喂给面板 */
  onDelta?: (text: string) => void;
}) => Promise<LlmResponse> {
  return async ({ messages, temperature, maxTokens, thinking, label, signal, jsonMode, onDelta }) => {
    await beforeCall?.(label || '模型调用');
    const request = {
      preset,
      apiKey,
      model,
      messages,
      temperature,
      maxTokens,
      thinking,
      jsonMode,
      signal,
    };
    // 有 onDelta 就走流式：用户能看到"正在生成"，而不是盯着一个百分比
    if (onDelta) {
      let text = '';
      try {
        for await (const delta of streamChat(request, fetchImpl, {
          timeoutMs: llmTimeoutMs,
        })) {
          text += delta;
          onDelta(delta);
        }
        if (text.trim()) return { text, latencyMs: 0 };
        // 流结束但一个有效字节都没收到（例如中转站流式空包）：退回普通请求兜底
        return sendChat({ ...request, stream: false } as never, fetchImpl, {
          timeoutMs: llmTimeoutMs,
        });
      } catch (err) {
        // 已经吐出部分文本时不再回退（重跑会重复计费且可能拿到不同结果）
        if (text.length > 0) throw err;
        // 一个字节都没出来：可能是供应商不支持 stream，退回普通请求
        return sendChat({ ...request, stream: false } as never, fetchImpl, {
          timeoutMs: llmTimeoutMs,
        });
      }
    }
    return sendChat(request, fetchImpl, { timeoutMs: llmTimeoutMs });
  };
}

export interface AnalyzeOneOptions {
  topicId: string;
  url: string;
  deps: RunnerDeps;
}

/**
 * 分析单个帖子，并在结束后落库。
 * 这里是"配置 → 供应商 → 管道 → 历史"的接线处，UI 只跟它打交道。
 */
export async function analyzeOne(opts: AnalyzeOneOptions): Promise<RunnerResult> {
  const { config, history, lexiconStore, onProgress, signal, fetchImpl, doubanFetch, beforeCall, llmTimeoutMs } =
    opts.deps;
  const preset = resolvePreset(config);
  const apiKey = resolveApiKey(config);
  const model = assertModel(config);

  if (!(await hasOriginPermission(preset.baseUrl))) {
    throw new ConfigError(
      `还没有授权访问 ${originPattern(preset.baseUrl)}，请到设置页点「保存并授权」`,
    );
  }

  const previous = await history.get(opts.topicId);
  // 关键：豆瓣请求走页面代理，模型请求走扩展自己的 fetch。
  // 以前两者共用同一个 fetchImpl，导致模型请求也先被塞进豆瓣标签页、再退回直连，
  // 而且退回时用了 30 秒的 AbortSignal.timeout 覆盖掉真正的超时 —— 大请求会在 30 秒被"中断"。
  const doubanFetchImpl: FetchLike = doubanFetch ?? fetchImpl ?? ((url, init) => fetch(url, init));
  const llmFetchImpl: FetchLike = fetchImpl ?? ((url, init) => fetch(url, init));
  const client = new DoubanClient({ fetchImpl: doubanFetchImpl });
  const settings: AnalysisSettings = config.analysis;

  // 单价解析：本地模型=0；用户填了两个单价就用它；否则用内置参考价。
  // 拿不到单价（小众/自定义供应商且没填）→ 不传 spend，面板就不显示金额、也不设上限。
  const price = resolvePrice(
    preset.id,
    { input: settings.priceInputPerM ?? null, output: settings.priceOutputPerM ?? null },
    preset.baseUrl,
  );
  const limitCny = Number(settings.maxSpendCny) > 0 ? Number(settings.maxSpendCny) : 0;

  const output = await runAnalysis({
    topicId: opts.topicId,
    url: opts.url,
    client,
    chat: makeChatFn(preset, apiKey, model, llmFetchImpl, beforeCall, llmTimeoutMs),
    settings,
    contextWindow: preset.contextWindow,
    previous,
    signal,
    onProgress,
    ...(price ? { spend: { price, limitCny } } : {}),
    lexiconLoader: async (groupId, groupName) => {
      if (!groupId) return null;
      const current = (await lexiconStore.get(groupId)) ?? emptyLexicon(groupId, groupName || '');
      // 显式绑定过预设、或群名为「我离不开音综」时自动带入；其余小组保持空表按需手动载入/复制。
      const preset = seedPresetForGroup(config, groupId, groupName || current.groupName);
      if (preset && !current.seededAt) {
        const seeded = applySeed(current, preset.entries);
        const next = {
          ...seeded.lexicon,
          groupName: groupName || current.groupName,
          seededAt: Date.now(),
          seededPreset: preset.id,
        };
        await lexiconStore.save(next);
        return next;
      }
      return current;
    },
    onLexiconUpdate: async (lexicon) => {
      if (hasLexiconContent(lexicon)) await lexiconStore.save(lexicon);
    },
  });

  // 词典落库（累计证据 / 建议 / 命中次数都在这一步写回）
  const finalLexicon = output.lexicon;
  if (finalLexicon && hasLexiconContent(finalLexicon)) {
    await lexiconStore.save(finalLexicon);
  }

  const entry: HistoryEntry = {
    schemaVersion: 2,
    topicId: opts.topicId,
    url: opts.url,
    title: output.topic.title,
    groupId: output.topic.groupId,
    groupName: output.topic.groupName,
    analyzedAt: Date.now(),
    postDate: (output.topic.createTime || '').slice(0, 10),
    total: output.total,
    lastCommentId: output.lastCommentId,
    stats: output.stats,
    result: output.result,
    aliases: output.aliases,
    candidateTerms: output.candidateTerms,
    topLiked: output.topLiked,
    calls: output.calls,
    tokens: output.tokens,
    ...(output.costCny !== undefined ? { costCny: output.costCny } : {}),
    warnings: output.warnings,
    citations: output.citations,
    provider: { id: preset.id, model, label: resolveProviderLabel(config, preset) },
  };
  await history.put(entry);

  return { ...output, history: entry };
}
