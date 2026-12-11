/**
 * 零依赖 SSE（Server-Sent Events）解析器。
 * 供 streamChat 与 sendChat 的流式回退共用，避免循环依赖。
 */

export interface SseDeltaParser {
  push(chunk: string): string[];
  flush(): string[];
}

export interface SseCollectedResult {
  text: string;
  completedPayload?: unknown;
  errorMessage?: string;
}

export function createBaseSseDeltaParser(
  extractCompleted?: (data: unknown) => string,
  onMeta?: { onCompleted?: (payload: unknown) => void; onError?: (msg: string) => void },
): SseDeltaParser {
  let buffer = '';
  let done = false;
  let sawDelta = false;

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
        text?: unknown;
        response?: unknown;
        error?: { message?: unknown } | unknown;
        choices?: { delta?: { content?: unknown }; text?: unknown }[];
      };

      if (json.type === 'error' || json.type === 'response.failed') {
        const respErr =
          (json.response as { error?: { message?: unknown } } | undefined)?.error?.message ??
          (json.error as { message?: unknown } | undefined)?.message;
        if (typeof respErr === 'string' && respErr.trim()) {
          onMeta?.onError?.(respErr.trim());
        }
        if (json.type === 'response.failed') {
          onMeta?.onCompleted?.(json.response ?? json);
          done = true;
        }
        return null;
      }

      // OpenAI Responses API 流式事件：
      // response.output_text.delta / response.output_text.done / response.completed / response.incomplete
      if (
        json.type === 'response.completed' ||
        json.type === 'response.done' ||
        json.type === 'response.incomplete'
      ) {
        const payload = json.response ?? json;
        onMeta?.onCompleted?.(payload);
        const fallback = !sawDelta && extractCompleted ? extractCompleted(payload) : '';
        done = true;
        return fallback || null;
      }
      if (json.type === 'response.output_text.delta') {
        const d =
          typeof json.delta === 'string'
            ? json.delta
            : json.delta && typeof json.delta === 'object' && typeof (json.delta as { text?: unknown }).text === 'string'
              ? ((json.delta as { text: string }).text)
              : null;
        if (d) sawDelta = true;
        return d;
      }
      if (json.type === 'response.output_text.done') {
        if (!sawDelta && typeof json.text === 'string' && json.text) {
          sawDelta = true;
          return json.text;
        }
        return null;
      }

      const choice = json.choices?.[0];
      const delta = choice?.delta?.content ?? choice?.text;
      if (typeof delta === 'string') {
        if (delta) sawDelta = true;
        return delta;
      }
      return null;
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

export function collectSseResult(
  raw: string,
  extractCompleted?: (data: unknown) => string,
): SseCollectedResult {
  let completedPayload: unknown;
  let errorMessage: string | undefined;
  const parser = createBaseSseDeltaParser(extractCompleted, {
    onCompleted: (p) => {
      completedPayload = p;
    },
    onError: (msg) => {
      errorMessage = msg;
    },
  });
  const chunks = [...parser.push(raw), ...parser.flush()];
  return {
    text: chunks.join(''),
    completedPayload,
    errorMessage,
  };
}
