import type { ProviderPreset } from '../shared/types.js';
import { discoverModels, type ModelInfo } from './discovery.js';
import { isResponsesEndpoint, sendChat, LlmHttpError, type FetchLike } from './adapters/openai.js';

export interface ConnectionTestResult {
  ok: boolean;
  /** 走的哪条探测路径 */
  via: 'models' | 'chat';
  status: number;
  latencyMs: number;
  message: string;
  models: string[];
}

export interface ConnectionTestOptions {
  preset: ProviderPreset;
  apiKey: string;
  model: string;
  baseUrl?: string;
  fetchImpl?: FetchLike;
}

/**
 * 连接测试：优先用免费的 /models，测不到再发一个 max_tokens=1 的最小请求。
 *
 * 目标不是"能不能跑"，而是"错在哪"——把 401/404/402/429 讲清楚。
 */
export async function testConnection(opts: ConnectionTestOptions): Promise<ConnectionTestResult> {
  const { preset, apiKey, model } = opts;
  const effective: ProviderPreset = opts.baseUrl ? { ...preset, baseUrl: opts.baseUrl } : preset;
  const startedAt = Date.now();

  let models: ModelInfo[] = [];
  let modelsError: unknown = null;
  try {
    models = await discoverModels(effective, apiKey, opts.fetchImpl, effective.baseUrl);
  } catch (err) {
    modelsError = err;
  }

  if (models.length > 0) {
    const ids = models.map((m) => m.id);
    const latencyMs = Date.now() - startedAt;
    if (model && !ids.includes(model)) {
      const suggestions = ids.slice(0, 5).join(' / ');
      return {
        ok: false,
        via: 'models',
        status: 200,
        latencyMs,
        message: `Key 有效，但模型「${model}」不在列表里。可用示例：${suggestions}`,
        models: ids,
      };
    }
    // 显式指定了 /responses 端点且选好了模型时，不能只看 /models 200 就报成功，
    // 再发一个最小请求确认 /responses 本身可用（很多网关 /models 通但 /responses 路径不同）
    if (!(isResponsesEndpoint(effective.baseUrl) && model)) {
      return {
        ok: true,
        via: 'models',
        status: 200,
        latencyMs,
        message: `Key 有效，发现 ${ids.length} 个可用模型`,
        models: ids,
      };
    }
  }

  if (modelsError instanceof LlmHttpError) {
    return {
      ok: false,
      via: 'models',
      status: modelsError.status,
      latencyMs: Date.now() - startedAt,
      message: modelsError.message,
      models: [],
    };
  }

  // 没有 /models 端点（或显式 /responses 实测）→ 用最小生成请求探活
  // 注意：Responses API 的 max_output_tokens 包含思考 token，16 token 会被推理模型直接耗光导致空正文
  const isResponses = isResponsesEndpoint(effective.baseUrl);
  try {
    const resp = await sendChat(
      {
        preset: effective,
        apiKey,
        model,
        messages: [{ role: 'user', content: 'ping' }],
        temperature: 0,
        maxTokens: isResponses ? 1024 : 1,
      },
      opts.fetchImpl,
    );
    return {
      ok: true,
      via: 'chat',
      status: 200,
      latencyMs: resp.latencyMs,
      message: '最小请求成功，连接可用',
      models: [],
    };
  } catch (err) {
    if (err instanceof LlmHttpError) {
      const snippet = err.detail ? err.detail.replace(/\s+/g, ' ').trim().slice(0, 120) : '';
      const msg =
        err.status === 200 && snippet && !err.message.includes(snippet)
          ? `${err.message}（返回片段：${snippet}）`
          : err.message;
      return {
        ok: false,
        via: 'chat',
        status: err.status,
        latencyMs: Date.now() - startedAt,
        message: msg,
        models: [],
      };
    }
    return {
      ok: false,
      via: 'chat',
      status: 0,
      latencyMs: Date.now() - startedAt,
      message: `请求失败：${String(err)}`,
      models: [],
    };
  }
}
