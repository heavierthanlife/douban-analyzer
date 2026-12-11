import type { LlmRequest } from '../shared/types.js';
import { buildChatRequest, describeHttpError, type FetchLike } from './adapters/openai.js';

/**
 * 流式（SSE）支持。
 *
 * 只做一件事：把 OpenAI 兼容的 /chat/completions?stream=true 的 SSE 流
 * 变成一个个文本 delta。解析器和网络分开，是为了能在单测里喂任意分块。
 *
 * 非流式路径（sendChat）完全不动：分析管线仍然走它，行为可预测。
 */

export interface StreamOptions {
  timeoutMs?: number;
}

/** 纯解析器：把 SSE 文本块切成 delta 文本。 */
export function createSseDeltaParser(): {
  push(chunk: string): string[];
  flush(): string[];
} {
  let buffer = '';
  let done = false;

  function parseEvent(event: string): string | null {
    const dataLines = event.split('\n').filter((line) => line.startsWith('data:'));
    if (dataLines.length === 0) return null;
    const data = dataLines
      .map((line) => line.slice(5).trimStart())
      .join('\n')
      .trim();
    if (!data) return null;
    if (data === '[DONE]') {
      done = true;
      return null;
    }
    try {
      const json = JSON.parse(data) as {
        type?: unknown;
        delta?: unknown;
        choices?: { delta?: { content?: unknown }; text?: unknown }[];
      };
      // OpenAI Responses API 流式事件：response.output_text.delta / response.completed
      if (json.type === 'response.completed' || json.type === 'response.done') {
        done = true;
        return null;
      }
      if (json.type === 'response.output_text.delta') {
        return typeof json.delta === 'string' ? json.delta : null;
      }
      const choice = json.choices?.[0];
      const delta = choice?.delta?.content ?? choice?.text;
      return typeof delta === 'string' ? delta : null;
    } catch {
      // 供应商偶尔会夹非 JSON 的心跳/注释行，跳过即可
      return null;
    }
  }

  function drain(final: boolean): string[] {
    const out: string[] = [];
    let idx: number;
    while ((idx = buffer.indexOf('\n\n')) >= 0) {
      const event = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      const delta = parseEvent(event);
      if (delta) out.push(delta);
      if (done) {
        buffer = '';
        return out;
      }
    }
    if (final && buffer.trim()) {
      const delta = parseEvent(buffer);
      if (delta) out.push(delta);
      buffer = '';
    }
    return out;
  }

  return {
    push(chunk: string): string[] {
      if (done) return [];
      // \r 在 SSE 里没有语义，直接去掉，兼容 CRLF
      buffer += chunk.replace(/\r/g, '');
      return drain(false);
    },
    flush(): string[] {
      return done ? [] : drain(true);
    },
  };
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
    if (!resp.body) {
      const text = await resp.text();
      for (const delta of parser.push(text)) yield delta;
      for (const delta of parser.flush()) yield delta;
      return;
    }
    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        for (const delta of parser.push(decoder.decode(value, { stream: true }))) yield delta;
      }
      for (const delta of parser.flush()) yield delta;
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
