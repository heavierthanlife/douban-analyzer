import { describe, expect, it } from 'vitest';
import { createSseDeltaParser, streamChat } from '../src/providers/stream.js';
import { findProvider } from '../src/providers/catalog.js';

/**
 * 流式解析：分块边界、CRLF、[DONE]、坏行都要稳。
 * 这些是"追问逐字出字"的地基，出问题会表现为回答卡住或重复。
 */

describe('SSE delta 解析器', () => {
  it('按事件切分，逐条吐 delta', () => {
    const p = createSseDeltaParser();
    expect(p.push('data: {"choices":[{"delta":{"content":"你"}}]}\n\n')).toEqual(['你']);
    expect(p.push('data: {"choices":[{"delta":{"content":"好"}}]}\n\ndata: [DONE]\n\n')).toEqual(['好']);
    expect(p.push('data: {"choices":[{"delta":{"content":"不该出现"}}]}\n\n')).toEqual([]);
  });

  it('一个 chunk 里切成两半也能拼回来', () => {
    const p = createSseDeltaParser();
    expect(p.push('data: {"choices":[{"delta":{"content":"你')).toEqual([]);
    expect(p.push('好"}}]}\n\n')).toEqual(['你好']);
  });

  it('兼容 CRLF 和顶掉心跳/注释行', () => {
    const p = createSseDeltaParser();
    const out = p.push(
      ': ping\r\n\r\ndata: {"choices":[{"delta":{"content":"A"}}]}\r\n\r\ndata: {"choices":[{"delta":{"content":"B"}}]}\r\n\r\n',
    );
    expect(out).toEqual(['A', 'B']);
  });

  it('flush 会处理最后一个没有空行结尾的事件', () => {
    const p = createSseDeltaParser();
    expect(p.push('data: {"choices":[{"delta":{"content":"尾巴"}}]}')).toEqual([]);
    expect(p.flush()).toEqual(['尾巴']);
  });

  it('坏 JSON 不抛错，直接跳过', () => {
    const p = createSseDeltaParser();
    expect(p.push('data: {not json}\n\ndata: {"choices":[{"delta":{"content":"ok"}}]}\n\n')).toEqual(['ok']);
  });
});

describe('streamChat 请求', () => {
  function preset() {
    const p = findProvider('deepseek');
    if (!p) throw new Error('missing preset');
    return p;
  }

  const request = {
    preset: preset(),
    apiKey: 'sk-test',
    model: 'm',
    messages: [{ role: 'user' as const, content: 'hi' }],
    temperature: 0.2,
    maxTokens: 100,
  };

  it('把 stream:true 塞进请求体，并逐字返回', async () => {
    let body: Record<string, unknown> = {};
    const fake = (async (_url: string, init: RequestInit) => {
      body = JSON.parse(String(init.body)) as Record<string, unknown>;
      return new Response(
        'data: {"choices":[{"delta":{"content":"你"}}]}\n\ndata: {"choices":[{"delta":{"content":"好"}}]}\n\ndata: [DONE]\n\n',
        { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
      );
    }) as never;
    const out: string[] = [];
    for await (const d of streamChat(request, fake, { timeoutMs: 5000 })) out.push(d);
    expect(body['stream']).toBe(true);
    expect(out).toEqual(['你', '好']);
  });

  it('非 2xx 要报出状态码，而不是悄悄空答案', async () => {
    const fake = (async () =>
      new Response('{"error":"bad key"}', { status: 401 })) as never;
    await expect(async () => {
      for await (const _ of streamChat(request, fake, { timeoutMs: 5000 })) {
        /* drain */
      }
    }).rejects.toThrow(/401|鉴权|key/i);
  });

  it('兼容 OpenAI Responses API 流式事件 (response.output_text.delta / response.completed)', async () => {
    let targetUrl = '';
    const fake = (async (url: string) => {
      targetUrl = url;
      return new Response(
        'event: response.output_text.delta\n' +
          'data: {"type":"response.output_text.delta","delta":"回"}\n\n' +
          'event: response.output_text.delta\n' +
          'data: {"type":"response.output_text.delta","delta":"复"}\n\n' +
          'event: response.completed\n' +
          'data: {"type":"response.completed"}\n\n',
        { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
      );
    }) as never;

    const respReq = {
      ...request,
      preset: { ...request.preset, baseUrl: 'https://api.subq.ai/v1/responses' },
    };
    const out: string[] = [];
    for await (const d of streamChat(respReq, fake, { timeoutMs: 5000 })) out.push(d);
    expect(targetUrl).toBe('https://api.subq.ai/v1/responses');
    expect(out).toEqual(['回', '复']);
  });

  it('Responses SSE 若没吐 delta 只在 response.completed 给整段结果，也能正确提取且不重复', async () => {
    const p1 = createSseDeltaParser();
    expect(
      p1.push(
        'data: {"type":"response.output_text.delta","delta":"A"}\n\n' +
          'data: {"type":"response.completed","response":{"output_text":"A"}}\n\n',
      ),
    ).toEqual(['A']);

    const p2 = createSseDeltaParser();
    expect(
      p2.push(
        'data: {"type":"response.completed","response":{"status":"completed","output":[{"type":"message","content":[{"type":"output_text","text":"整段"}]}]}}\n\n',
      ),
    ).toEqual(['整段']);
  });

  it('streamChat 遇到中转站忽略 stream:true 返回普通 JSON 时，回退提取正文', async () => {
    const fake = (async () =>
      new Response(
        JSON.stringify({
          status: 'completed',
          output: [{ type: 'message', content: [{ type: 'output_text', text: '非流式JSON' }] }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )) as never;
    const respReq = {
      ...request,
      preset: { ...request.preset, baseUrl: 'https://api.subq.ai/v1/responses' },
    };
    const out: string[] = [];
    for await (const d of streamChat(respReq, fake, { timeoutMs: 5000 })) out.push(d);
    expect(out).toEqual(['非流式JSON']);
  });
});
