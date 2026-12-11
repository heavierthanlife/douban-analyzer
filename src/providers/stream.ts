import type { LlmRequest } from '../shared/types.js';
import { buildChatRequest, describeHttpError, extractText, type FetchLike } from './adapters/openai.js';
import { createBaseSseDeltaParser, type SseDeltaParser } from './sse.js';

/**
 * 流式（SSE）支持。
 *
 * 把 OpenAI 兼容的 /chat/completions 与 /responses 的 SSE 流变成一个个文本 delta。
 * 解析器和网络分开，是为了能在单测里喂任意分块。
 */

export interface StreamOptions {
  timeoutMs?: number;
}

/** 纯解析器：把 SSE 文本块切成 delta 文本。 */
export function createSseDeltaParser(): SseDeltaParser {
  return createBaseSseDeltaParser(extractText);
}

function composeSignals(a?: AbortSignal, b?: AbortSignal): AbortSignal {
  if (!a) return b ?? new AbortController().signal;
  if (!b) return a;
  const anyFn = (AbortSignal as unknown as { any?: (signals: AbortSignal[]) => AbortSignal }).any;
  if (typeof anyFn === 'function') return anyFn([a, b]);
  const c = new AbortController();
  const onAbort = (): void => c.abort();
  if (a.aborted || b.aborted) c.abort();
  a.addEventListener('abort', onAbort, { once: true });
  b.addEventListener('abort', onAbort, { once: true });
  return c.signal;
}

/**
 * 发起流式请求并逐个 yield delta。
 *
 * - 超时/用户取消分别报错，不混成一句"失败"
 * - 非 2xx 直接抛带状态码的错误（和 sendChat 一致）
 * - 供应商不支持流式（没有 body）时退化成整段解析
 */
export async function* streamChat(
  request: LlmRequest,
  fetchImpl?: FetchLike,
  opts: StreamOptions = {},
): AsyncGenerator<string, void, void> {
  const built = buildChatRequest(request, fetchImpl);
  let body: Record<string, unknown> = {};
  try {
    body = JSON.parse(String(built.init.body ?? '{}')) as Record<string, unknown>;
  } catch {
    body = {};
  }
  body['stream'] = true;

  const timeoutMs = opts.timeoutMs && opts.timeoutMs > 0 ? opts.timeoutMs : 240_000;
  const deadline = new AbortController();
  const timer = setTimeout(() => deadline.abort(), timeoutMs);
  const signal = composeSignals(request.signal, deadline.signal);
  const parser = createSseDeltaParser();

  try {
    const resp = await built.fetchImpl(built.url, {
      ...built.init,
      body: JSON.stringify(body),
      signal,
    });
    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      throw new Error(describeHttpError(resp.status, text));
    }
    let yielded = 0;
    let rawFallback = '';
    const MAX_RAW_FALLBACK = 2_000_000;
    const emit = function* (deltas: string[]): Generator<string, void, void> {
      for (const delta of deltas) {
        if (!delta) continue;
        yielded += 1;
        rawFallback = '';
        yield delta;
      }
    };

    if (!resp.body) {
      const text = await resp.text();
      yield* emit(parser.push(text));
      yield* emit(parser.flush());
      if (yielded === 0 && text.trim()) {
        try {
          const parsed = extractText(JSON.parse(text));
          if (parsed) yield parsed;
        } catch {
          /* 非 JSON，忽略 */
        }
      }
      return;
    }
    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (yielded === 0 && rawFallback.length < MAX_RAW_FALLBACK) {
          rawFallback += chunk;
        }
        yield* emit(parser.push(chunk));
      }
      const tail = decoder.decode();
      if (tail) {
        if (yielded === 0 && rawFallback.length < MAX_RAW_FALLBACK) {
          rawFallback += tail;
        }
        yield* emit(parser.push(tail));
      }
      yield* emit(parser.flush());
      if (yielded === 0 && rawFallback.trim()) {
        try {
          const parsed = extractText(JSON.parse(rawFallback));
          if (parsed) yield parsed;
        } catch {
          /* 非 JSON，忽略 */
        }
      }
    } finally {
      try {
        reader.releaseLock();
      } catch {
        /* 已释放 */
      }
    }
  } catch (err) {
    if (deadline.signal.aborted && !request.signal?.aborted) {
      throw new Error(`追问超时（${Math.round(timeoutMs / 1000)} 秒内没有读完）`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
