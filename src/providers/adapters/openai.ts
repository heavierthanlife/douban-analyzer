import type {
  LlmRequest,
  LlmResponse,
  LlmUsage,
  ProviderPreset,
  ThinkingLevel,
} from '../../shared/types.js';
import { applyThinkingPolicy, prepareMessages, quirksFor, thinkingParams } from '../quirks.js';
import { collectSseResult } from '../sse.js';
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
  const flags = request as {
    omitTemperature?: boolean;
    omitMaxTokens?: boolean;
    omitInstructions?: boolean;
  };
  const omitTemp = Boolean(flags.omitTemperature);
  const omitMaxTokens = Boolean(flags.omitMaxTokens);
  const omitInstructions = Boolean(flags.omitInstructions);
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
    if (omitInstructions && instructions) {
      if (input.length > 0 && input[0]?.role === 'user') {
        input[0] = { role: 'user', content: `${instructions}\n\n${input[0].content}` };
      } else {
        input.unshift({ role: 'user', content: instructions });
      }
    }
    body = {
      model,
      input: input.length > 0 ? input : [{ role: 'user', content: '' }],
      stream: false,
    };
    if (!omitMaxTokens) body['max_output_tokens'] = Math.max(16, Math.floor(maxTokens));
    if (instructions && !omitInstructions) body['instructions'] = instructions;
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

function unwrapResponseObject(data: unknown): Record<string, unknown> | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const obj = data as Record<string, unknown>;
  if (
    obj['choices'] !== undefined ||
    obj['output_text'] !== undefined ||
    obj['output'] !== undefined
  ) {
    return obj;
  }
  const nestedResp = obj['response'];
  if (nestedResp && typeof nestedResp === 'object' && !Array.isArray(nestedResp)) {
    return nestedResp as Record<string, unknown>;
  }
  const nestedData = obj['data'];
  if (nestedData && typeof nestedData === 'object' && !Array.isArray(nestedData)) {
    const d = nestedData as Record<string, unknown>;
    if (d['choices'] !== undefined || d['output_text'] !== undefined || d['output'] !== undefined) {
      return d;
    }
  }
  return obj;
}

function extractPartText(part: unknown): string {
  if (typeof part === 'string') return part;
  if (!part || typeof part !== 'object') return '';
  const p = part as Record<string, unknown>;
  if (typeof p['text'] === 'string') return p['text'];
  if (p['text'] && typeof p['text'] === 'object') {
    const val = (p['text'] as Record<string, unknown>)['value'];
    if (typeof val === 'string') return val;
  }
  if (typeof p['output_text'] === 'string') return p['output_text'];
  if (typeof p['value'] === 'string') return p['value'];
  if (typeof p['refusal'] === 'string') return p['refusal'];
  return '';
}

function extractIncompleteReason(data: unknown): string | undefined {
  const obj = unwrapResponseObject(data);
  if (obj?.['status'] !== 'incomplete') return undefined;
  const details = obj['incomplete_details'];
  if (!details || typeof details !== 'object') return 'incomplete';
  const reason = (details as Record<string, unknown>)['reason'];
  return typeof reason === 'string' ? reason : 'incomplete';
}

export function extractFinishReason(data: unknown): string | undefined {
  const obj = unwrapResponseObject(data);
  const choices = obj?.['choices'];
  if (Array.isArray(choices) && choices.length > 0) {
    const first = choices[0] as Record<string, unknown>;
    const reason = first['finish_reason'];
    return typeof reason === 'string' ? reason : undefined;
  }
  // Responses API 结束状态映射
  const status = obj?.['status'];
  if (status === 'incomplete') {
    return extractIncompleteReason(obj) === 'max_output_tokens' ? 'length' : 'incomplete';
  }
  if (status === 'completed') return 'stop';
  return undefined;
}

export function extractText(data: unknown): string {
  const obj = unwrapResponseObject(data);
  if (!obj) return '';
  const choices = obj['choices'];
  if (Array.isArray(choices) && choices.length > 0) {
    const first = choices[0] as Record<string, unknown>;
    const message = first['message'] as Record<string, unknown> | undefined;
    const content = message?.['content'];
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) {
      return content.map(extractPartText).join('');
    }
    // 少数厂商把纯文本放在 text 字段
    if (typeof first['text'] === 'string') return first['text'];
    return '';
  }

  // OpenAI Responses API 响应提取
  if (typeof obj['output_text'] === 'string' && obj['output_text'].length > 0) {
    return obj['output_text'];
  }
  const output = obj['output'];
  if (typeof output === 'string') return output;
  if (Array.isArray(output)) {
    const parts: string[] = [];
    for (const item of output) {
      if (!item || typeof item !== 'object') continue;
      const o = item as Record<string, unknown>;
      if (o['type'] === 'reasoning') continue;
      const content = o['content'];
      if (typeof content === 'string') {
        parts.push(content);
      } else if (Array.isArray(content)) {
        for (const part of content) {
          parts.push(extractPartText(part));
        }
      } else if (
        o['type'] === 'output_text' ||
        o['type'] === 'text' ||
        o['type'] === 'message'
      ) {
        parts.push(extractPartText(o));
      }
    }
    return parts.join('');
  }
  const msg = obj['message'];
  if (msg && typeof msg === 'object') {
    const c = (msg as Record<string, unknown>)['content'];
    if (typeof c === 'string') return c;
    if (Array.isArray(c)) return c.map(extractPartText).join('');
  }
  return '';
}

function extractReasoningText(data: unknown): string | undefined {
  const obj = unwrapResponseObject(data);
  if (!obj) return undefined;
  const choices = obj['choices'];
  if (Array.isArray(choices) && choices.length > 0) {
    const first = choices[0] as Record<string, unknown>;
    const message = first['message'] as Record<string, unknown> | undefined;
    const r = message?.['reasoning_content'];
    if (typeof r === 'string' && r.trim()) return r;
  }
  const output = obj['output'];
  if (Array.isArray(output)) {
    const parts: string[] = [];
    for (const item of output) {
      if (!item || typeof item !== 'object') continue;
      const o = item as Record<string, unknown>;
      if (o['type'] !== 'reasoning') continue;
      if (Array.isArray(o['summary'])) {
        for (const s of o['summary']) parts.push(extractPartText(s));
      }
      if (Array.isArray(o['content'])) {
        for (const c of o['content']) parts.push(extractPartText(c));
      }
    }
    const joined = parts.join('\n').trim();
    if (joined) return joined;
  }
  return undefined;
}

export function extractUsage(data: unknown): LlmUsage | undefined {
  const usage = unwrapResponseObject(data)?.['usage'];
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
  let activeReq: LlmRequest = { ...request, signal: composeSignal(request.signal, deadline.signal) };
  const startedAt = Date.now();
  const fail = (): LlmHttpError =>
    new LlmHttpError(
      0,
      request.signal?.aborted
        ? '已取消'
        : `模型请求超时（${Math.round(timeoutMs / 1000)} 秒内没读完响应）`,
      '',
    );

  const executeOnce = async (
    req: LlmRequest,
    forceStream = false,
  ): Promise<{ resp: Response; text: string }> => {
    const built = buildChatRequest(req, fetchImpl);
    let init = built.init;
    if (forceStream) {
      try {
        const bodyObj = JSON.parse(String(built.init.body ?? '{}')) as Record<string, unknown>;
        bodyObj['stream'] = true;
        init = { ...built.init, body: JSON.stringify(bodyObj) };
      } catch {
        /* ignore */
      }
    }
    try {
      return await guardWithDeadline(
        async () => {
          const r = await built.fetchImpl(built.url, init);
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
  };

  const parsePayload = (
    r: Response,
    rawText: string,
  ): { text: string; data: unknown; fromSse: boolean } => {
    const contentType = (r.headers.get('content-type') || '').toLowerCase();
    const isSseHeader = contentType.includes('text/event-stream');
    const looksLikeSse = /^(?:event:|data:|:\s)/m.test(rawText.trimStart());
    if (isSseHeader) {
      const sse = collectSseResult(rawText, extractText);
      if (!sse.text.trim() && sse.errorMessage) {
        throw new LlmHttpError(200, sse.errorMessage, rawText.slice(0, 200));
      }
      return { text: sse.text, data: sse.completedPayload ?? null, fromSse: true };
    }
    try {
      const parsed = JSON.parse(rawText) as unknown;
      return { text: extractText(parsed), data: parsed, fromSse: false };
    } catch {
      if (looksLikeSse) {
        const sse = collectSseResult(rawText, extractText);
        if (!sse.text.trim() && sse.errorMessage) {
          throw new LlmHttpError(200, sse.errorMessage, rawText.slice(0, 200));
        }
        return { text: sse.text, data: sse.completedPayload ?? null, fromSse: true };
      }
      throw new LlmHttpError(200, '返回内容不是合法 JSON', rawText.slice(0, 200));
    }
  };

  let { resp, text } = await executeOnce(activeReq, false);
  let latencyMs = Date.now() - startedAt;
  let usedStream = false;

  // 某些厂商/模型不认思考/JSON格式/温度/非流式/instructions/max_output_tokens 等参数，会直接 400。
  // 可能多个参数同时不支持且服务端每次只报一个，因此按错误逐步剥离（最多 4 轮），避免误伤仍可用的参数（如 jsonMode）。
  const isResponses = isResponsesEndpoint(request.preset.baseUrl);
  for (let attempt = 0; attempt < 4; attempt += 1) {
    if (resp.ok || (resp.status !== 400 && resp.status !== 422)) break;
    const reqFlags = activeReq as {
      omitTemperature?: boolean;
      omitMaxTokens?: boolean;
      omitInstructions?: boolean;
    };
    const curLevel = activeReq.thinking === null ? null : (activeReq.thinking ?? 'off');
    const hasThinking =
      (curLevel !== null && Object.keys(thinkingParams(activeReq.preset, curLevel)).length > 0) ||
      (isResponses && (curLevel === 'low' || curLevel === 'high'));
    const hasJsonMode = Boolean(activeReq.jsonMode);

    const badTemp = !reqFlags.omitTemperature && /temperature/i.test(text);
    const badMaxTokens = isResponses && !reqFlags.omitMaxTokens && /max_output_tokens|max_tokens/i.test(text);
    const badInstructions = isResponses && !reqFlags.omitInstructions && /instructions/i.test(text);
    const needsStream = !usedStream && /stream/i.test(text);
    const badFormat = hasJsonMode && /(?:text\.format|response_format|json_object|\btext\b)/i.test(text);
    const badThinking = hasThinking && /(?:reasoning|thinking|enable_thinking)/i.test(text);

    const nextReq: LlmRequest & {
      omitTemperature?: boolean;
      omitMaxTokens?: boolean;
      omitInstructions?: boolean;
    } = { ...activeReq };
    let nextStream: boolean = usedStream;
    let changed = false;

    if (badTemp) {
      nextReq.omitTemperature = true;
      changed = true;
    }
    if (badMaxTokens) {
      nextReq.omitMaxTokens = true;
      changed = true;
    }
    if (badInstructions) {
      nextReq.omitInstructions = true;
      changed = true;
    }
    if (needsStream) {
      nextStream = true;
      changed = true;
    }
    if (badFormat) {
      nextReq.jsonMode = false;
      changed = true;
    }
    if (badThinking) {
      nextReq.thinking = null;
      changed = true;
    }

    // 报错没点名具体字段时（例如泛泛的 "bad param"），降级剥离 thinking / jsonMode
    if (!changed && (hasThinking || hasJsonMode)) {
      if (hasThinking) nextReq.thinking = null;
      if (hasJsonMode) nextReq.jsonMode = false;
      changed = true;
    }
    if (!changed) break;

    activeReq = nextReq;
    usedStream = nextStream;
    const retried = await executeOnce(activeReq, usedStream);
    resp = retried.resp;
    text = retried.text;
    latencyMs = Date.now() - startedAt;
  }

  if (!resp.ok) {
    throw new LlmHttpError(resp.status, describeHttpError(resp.status, text), text);
  }

  let parsed = parsePayload(resp, text);

  if (!parsed.text.trim() && isResponses) {
    const incompleteReason = extractIncompleteReason(parsed.data);
    if (incompleteReason === 'max_output_tokens' && activeReq.maxTokens < 2048) {
      // Responses API 的 max_output_tokens 包含思考 token，额度太小时思考阶段就耗尽，没有正文输出
      activeReq = { ...activeReq, maxTokens: Math.max(2048, Math.floor(activeReq.maxTokens * 4)) };
      const retried = await executeOnce(activeReq, usedStream);
      latencyMs = Date.now() - startedAt;
      if (!retried.resp.ok) {
        throw new LlmHttpError(
          retried.resp.status,
          describeHttpError(retried.resp.status, retried.text),
          retried.text,
        );
      }
      resp = retried.resp;
      text = retried.text;
      parsed = parsePayload(resp, text);
    }

    if (!parsed.text.trim() && extractIncompleteReason(parsed.data) === 'max_output_tokens') {
      throw new LlmHttpError(
        200,
        '模型在思考阶段耗尽了输出额度（max_output_tokens），未生成正文；请调高预算档位或关闭深度思考',
        text.slice(0, 200),
      );
    }

    // 部分 /responses 中转站只在 stream:true 时返回正文，stream:false 会吐空 output: []
    if (!parsed.text.trim() && !usedStream && !parsed.fromSse) {
      usedStream = true;
      const retried = await executeOnce(activeReq, true);
      latencyMs = Date.now() - startedAt;
      if (retried.resp.ok) {
        const streamParsed = parsePayload(retried.resp, retried.text);
        if (streamParsed.text.trim()) {
          resp = retried.resp;
          text = retried.text;
          parsed = streamParsed;
        }
      }
    }
  }

  let out = parsed.text;
  const reasoning = extractReasoningText(parsed.data);
  if (!out.trim() && reasoning) {
    // 推理模型常把正文塞在 reasoning_content / reasoning summary 里
    out = reasoning;
  }
  if (!out.trim()) {
    throw new LlmHttpError(200, '模型返回了空内容', text.slice(0, 200));
  }
  return {
    text: out,
    usage: extractUsage(parsed.data),
    latencyMs,
    finishReason: extractFinishReason(parsed.data),
    reasoning,
  };
}
