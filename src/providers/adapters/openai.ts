import type {
  LlmRequest,
  LlmResponse,
  LlmUsage,
  ProviderPreset,
  ThinkingLevel,
} from '../../shared/types.js';
import { applyThinkingPolicy, prepareMessages, quirksFor, thinkingParams } from '../quirks.js';
import { azureChatUrl, azureHeaders, isAzure } from './azure.js';

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

export class LlmHttpError extends Error {
  readonly status: number;
  readonly detail: string;

  constructor(status: number, message: string, detail = '') {
    super(message);
    this.name = 'LlmHttpError';
    this.status = status;
    this.detail = detail;
  }
}

export function joinUrl(base: string, path: string): string {
  const b = base.replace(/\/+$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${b}${p}`;
}

/**
 * 用户（或目录）有时把 Base URL 填成完整端点，例如
 * `https://api-maas.teleai.com.cn/v1/chat/completions` 或 `https://api.subq.ai/v1/responses`。
 * 再拼 /models 就会变成 `.../responses/models` —— 404 + CORS 报错。
 * 这里统一把已知的端点后缀剥掉，只留 API 根。
 */
export function normalizeApiBase(baseUrl: string): string {
  const trimmed = (baseUrl || '').trim().replace(/\/+$/, '');
  return trimmed.replace(/\/(?:chat\/completions|completions|responses)$/i, '');
}

/** 是否显式指定了 OpenAI Responses API 端点（以 /responses 结尾） */
export function isResponsesEndpoint(baseUrl: string): boolean {
  return /\/responses\/?$/i.test((baseUrl || '').trim());
}

export function chatCompletionsUrl(preset: ProviderPreset, baseUrl = preset.baseUrl): string {
  if (isAzure(preset)) return azureChatUrl(baseUrl);
  if (isResponsesEndpoint(baseUrl)) return baseUrl.trim().replace(/\/+$/, '');
  return joinUrl(normalizeApiBase(baseUrl), '/chat/completions');
}

export function modelsUrl(preset: ProviderPreset, baseUrl = preset.baseUrl): string {
  if (isAzure(preset)) return joinUrl(normalizeApiBase(baseUrl), '/models');
  return joinUrl(normalizeApiBase(baseUrl), preset.modelsPath);
}

export function headersFor(preset: ProviderPreset, apiKey: string): Record<string, string> {
  if (isAzure(preset)) return azureHeaders(apiKey);
  if (preset.auth === 'api-key') return { 'Content-Type': 'application/json', 'api-key': apiKey };
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
  };
}

export interface BuiltRequest {
  url: string;
  init: RequestInit;
}

export function buildChatRequest(
  request: LlmRequest,
  fetchImpl?: FetchLike,
): BuiltRequest & { fetchImpl: FetchLike } {
  const { preset, model, messages, temperature, maxTokens, signal } = request;
  const quirk = quirksFor(preset.id);
  // null 表示连关闭参数都不发（用于 400 后的降级重试）
  const thinking: ThinkingLevel | null =
    request.thinking === null ? null : (request.thinking ?? 'off');
  const omitTemp = Boolean((request as { omitTemperature?: boolean }).omitTemperature);
  const prepared = prepareMessages(messages, preset);

  let body: Record<string, unknown>;
  if (isResponsesEndpoint(preset.baseUrl)) {
    // OpenAI Responses API（/v1/responses）：system 进 instructions，其余进 input；
    // max_output_tokens 规范要求最小为 16
    const instructions = prepared
      .filter((m) => m.role === 'system')
      .map((m) => m.content)
      .join('\n\n')
      .trim();
    const input = prepared
      .filter((m) => m.role !== 'system')
      .map((m) => ({ role: m.role, content: m.content }));
    body = {
      model,
      input: input.length > 0 ? input : [{ role: 'user', content: '' }],
      max_output_tokens: Math.max(16, Math.floor(maxTokens)),
      stream: false,
    };
    if (instructions) body['instructions'] = instructions;
    if (!omitTemp) body['temperature'] = temperature;
    if (request.jsonMode) {
      body['text'] = { format: { type: 'json_object' } };
    }
    if (thinking === 'low' || thinking === 'high') {
      body['reasoning'] = { effort: thinking };
    }
  } else {
    body = {
      model,
      messages: prepared,
      stream: false,
    };
    if (!omitTemp) body['temperature'] = temperature;
    body[quirk.maxTokensField] = Math.max(1, Math.floor(maxTokens));
    if (thinking !== null) applyThinkingPolicy(body, preset, thinking);
    // 让厂商按 JSON 输出，能显著减少"返回一段散文"导致的降级；
    // 不认这个参数的厂商会 400，下面有自动去参数重试。
    if (request.jsonMode && !isAzure(preset)) {
      body['response_format'] = { type: 'json_object' };
    }
  }

  return {
    url: chatCompletionsUrl(preset),
    init: {
      method: 'POST',
      headers: headersFor(preset, request.apiKey),
      body: JSON.stringify(body),
      signal,
    },
    fetchImpl: fetchImpl ?? ((url, init) => fetch(url, init)),
  };
}

export function extractFinishReason(data: unknown): string | undefined {
  const obj = data as Record<string, unknown> | null;
  const choices = obj?.['choices'];
  if (Array.isArray(choices) && choices.length > 0) {
    const first = choices[0] as Record<string, unknown>;
    const reason = first['finish_reason'];
    return typeof reason === 'string' ? reason : undefined;
  }
  // Responses API 结束状态映射
  const status = obj?.['status'];
  if (status === 'incomplete') {
    const details = obj?.['incomplete_details'] as Record<string, unknown> | undefined;
    return details?.['reason'] === 'max_output_tokens' ? 'length' : 'incomplete';
  }
  if (status === 'completed') return 'stop';
  return undefined;
}

export function extractText(data: unknown): string {
  const obj = data as Record<string, unknown> | null;
  const choices = obj?.['choices'];
  if (Array.isArray(choices) && choices.length > 0) {
    const first = choices[0] as Record<string, unknown>;
    const message = first['message'] as Record<string, unknown> | undefined;
    const content = message?.['content'];
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) {
      return content
        .map((part) => {
          if (typeof part === 'string') return part;
          const p = part as Record<string, unknown>;
          return typeof p['text'] === 'string' ? p['text'] : '';
        })
        .join('');
    }
    // 少数厂商把纯文本放在 text 字段
    if (typeof first['text'] === 'string') return first['text'];
    return '';
  }

  // OpenAI Responses API 响应提取
  if (typeof obj?.['output_text'] === 'string' && obj['output_text'].length > 0) {
    return obj['output_text'];
  }
  const output = obj?.['output'];
  if (Array.isArray(output)) {
    const parts: string[] = [];
    for (const item of output) {
      if (!item || typeof item !== 'object') continue;
      const o = item as Record<string, unknown>;
      if (o['type'] !== 'message' && !Array.isArray(o['content'])) continue;
      if (o['type'] === 'reasoning') continue;
      const content = o['content'];
      if (typeof content === 'string') {
        parts.push(content);
      } else if (Array.isArray(content)) {
        for (const part of content) {
          if (typeof part === 'string') parts.push(part);
          else if (part && typeof part === 'object') {
            const p = part as Record<string, unknown>;
            if (typeof p['text'] === 'string') parts.push(p['text']);
          }
        }
      }
    }
    return parts.join('');
  }
  return '';
}

export function extractUsage(data: unknown): LlmUsage | undefined {
  const usage = (data as Record<string, unknown> | null)?.['usage'];
  if (!usage || typeof usage !== 'object') return undefined;
  const u = usage as Record<string, unknown>;
  const num = (v: unknown): number | undefined => (typeof v === 'number' ? v : undefined);
  return {
    promptTokens: num(u['prompt_tokens']) ?? num(u['input_tokens']),
    completionTokens: num(u['completion_tokens']) ?? num(u['output_tokens']),
    totalTokens: num(u['total_tokens']),
  };
}

/** 把 HTTP 错误翻译成用户能看懂的话 */
export function describeHttpError(status: number, rawBody: string): string {
  const snippet = rawBody.replace(/\s+/g, ' ').slice(0, 180);
  switch (status) {
    case 400:
      return `请求被拒绝（400）：模型名可能不对，或该模型不支持此参数。${snippet}`;
    case 401:
      return 'Key 无效或已过期（401）';
    case 402:
      return '余额不足（402），请到供应商后台充值';
    case 403:
      return `无权限（403）：可能是区域限制、未开通该模型，或被风控拦截。${snippet}`;
    case 404:
      return `端点或模型不存在（404），请检查 base URL 与模型名。${snippet}`;
    case 413:
      return '请求体过大（413），请把预算档位调低';
    case 429:
      return '触发限流（429），稍后重试或降低频率';
    default:
      if (status >= 500) return `供应商服务异常（${status}），稍后重试`;
      return `HTTP ${status}：${snippet}`;
  }
}

/** 单次模型请求的默认超时：从发请求到读完响应体的总时限 */
export const DEFAULT_LLM_TIMEOUT_MS = 180_000;

function composeSignal(signal: AbortSignal | undefined, deadline: AbortSignal): AbortSignal {
  if (!signal) return deadline;
  return typeof AbortSignal.any === 'function' ? AbortSignal.any([signal, deadline]) : deadline;
}

function guardWithDeadline<T>(
  run: () => Promise<T>,
  timeoutMs: number,
  onTimeout: () => void,
  fail: () => Error,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      onTimeout();
      reject(fail());
    }, timeoutMs);
    run().then(
      (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function isAbortError(err: unknown): boolean {
  return err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError');
}

export async function sendChat(
  request: LlmRequest,
  fetchImpl?: FetchLike,
  opts: { timeoutMs?: number } = {},
): Promise<LlmResponse> {
  const timeoutMs = opts.timeoutMs && opts.timeoutMs > 0 ? opts.timeoutMs : DEFAULT_LLM_TIMEOUT_MS;
  // 自己的 deadline：能区分「我们超时」和「用户取消」，
  // 并且把 fetch 和读响应体（resp.text）都算进同一个时限。
  const deadline = new AbortController();
  const guarded: LlmRequest = { ...request, signal: composeSignal(request.signal, deadline.signal) };
  const built = buildChatRequest(guarded, fetchImpl);
  const startedAt = Date.now();
  const fail = (): LlmHttpError =>
    new LlmHttpError(
      0,
      request.signal?.aborted
        ? '已取消'
        : `模型请求超时（${Math.round(timeoutMs / 1000)} 秒内没读完响应）`,
      '',
    );

  let resp: Response;
  let text: string;
  try {
    const out = await guardWithDeadline(
      async () => {
        const r = await built.fetchImpl(built.url, built.init);
        // 关键：读响应体也算进时限。之前只包了 fetch，
        // 大响应读一半超时会把原生 "signal timed out" 直接漏给用户。
        const t = await r.text();
        return { resp: r, text: t };
      },
      timeoutMs,
      () => {
        try {
          deadline.abort();
        } catch {
          /* ignore */
        }
      },
      fail,
    );
    resp = out.resp;
    text = out.text;
  } catch (err) {
    // 只有我们自己的 deadline 到了才叫"超时"；
    // 浏览器回收后台、网络中断、供应商断开都会抛 AbortError，
    // 那是"被中断"，不能误报成"600 秒没读完"。
    if (deadline.signal.aborted) throw fail();
    if (isAbortError(err)) {
      throw new LlmHttpError(
        0,
        request.signal?.aborted
          ? '已取消'
          : '请求被中断（可能是浏览器回收了后台、网络断开或供应商主动断开）',
        '',
      );
    }
    throw err;
  }
  let latencyMs = Date.now() - startedAt;

  // 某些厂商/模型不认思考相关参数，会直接 400。
  // 与其让用户自己排查，不如自动去掉这些参数重试一次——档位降级比整轮失败好。
  const isResponses = isResponsesEndpoint(request.preset.baseUrl);
  const level = request.thinking === null ? null : (request.thinking ?? 'off');
  const hadThinkingParams =
    (level !== null && Object.keys(thinkingParams(request.preset, level)).length > 0) ||
    (isResponses && (level === 'low' || level === 'high'));
  const badTemp = !resp.ok && (resp.status === 400 || resp.status === 422) && /temperature/i.test(text);
  const hadExtraParams = hadThinkingParams || Boolean(request.jsonMode) || badTemp;
  if (!resp.ok && (resp.status === 400 || resp.status === 422) && hadExtraParams) {
    const stripped = buildChatRequest(
      { ...guarded, thinking: null, jsonMode: false, ...(badTemp ? { omitTemperature: true } : {}) } as LlmRequest,
      fetchImpl,
    );
    const out = await guardWithDeadline(
      async () => {
        const r = await stripped.fetchImpl(stripped.url, stripped.init);
        return { resp: r, text: await r.text() };
      },
      timeoutMs,
      () => {
        try {
          deadline.abort();
        } catch {
          /* ignore */
        }
      },
      fail,
    );
    resp = out.resp;
    text = out.text;
    latencyMs = Date.now() - startedAt;
  }

  if (!resp.ok) {
    throw new LlmHttpError(resp.status, describeHttpError(resp.status, text), text);
  }

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new LlmHttpError(200, '返回内容不是合法 JSON', text.slice(0, 200));
  }

  let out = extractText(data);
  if (!out.trim()) {
    // 推理模型常把正文塞在 reasoning_content 里（content 为空）
    const obj = data as Record<string, unknown> | null;
    const choices = obj?.['choices'];
    const first = Array.isArray(choices) ? (choices[0] as Record<string, unknown>) : undefined;
    const message = first?.['message'] as Record<string, unknown> | undefined;
    const reasoning = message?.['reasoning_content'];
    if (typeof reasoning === 'string' && reasoning.trim()) out = reasoning;
  }
  if (!out.trim()) {
    throw new LlmHttpError(200, '模型返回了空内容', text.slice(0, 200));
  }
  const reasoning = (() => {
    const obj = data as Record<string, unknown> | null;
    const choices = obj?.['choices'];
    const first = Array.isArray(choices) ? (choices[0] as Record<string, unknown>) : undefined;
    const message = first?.['message'] as Record<string, unknown> | undefined;
    const r = message?.['reasoning_content'];
    return typeof r === 'string' && r.trim() ? r : undefined;
  })();
  return {
    text: out,
    usage: extractUsage(data),
    latencyMs,
    finishReason: extractFinishReason(data),
    reasoning,
  };
}
