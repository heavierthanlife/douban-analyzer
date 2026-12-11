import { describe, expect, it } from 'vitest';
import { buildChatRequest, chatCompletionsUrl, describeHttpError, extractFinishReason, extractText, extractUsage, isResponsesEndpoint, modelsUrl, normalizeApiBase, sendChat } from '../src/providers/adapters/openai.js';
import { findProvider } from '../src/providers/catalog.js';
import { quirksFor } from '../src/providers/quirks.js';
import { parseModelList } from '../src/providers/discovery.js';

const base = { apiKey: 'sk-test', model: 'm', temperature: 0.2, maxTokens: 100 };

function bodyOf(presetId: string, extra: Record<string, unknown> = {}): Record<string, unknown> {
  const preset = findProvider(presetId);
  if (!preset) throw new Error(presetId);
  const built = buildChatRequest({
    ...base,
    preset,
    messages: [
      { role: 'system', content: 's' },
      { role: 'user', content: 'u' },
    ],
    ...extra,
  } as never);
  return JSON.parse(String(built.init.body)) as Record<string, unknown>;
}

describe('请求构造', () => {
  it('默认走 Bearer 鉴权与 /chat/completions', () => {
    const preset = findProvider('deepseek');
    if (!preset) throw new Error('missing');
    const built = buildChatRequest({
      ...base,
      preset,
      messages: [{ role: 'user', content: 'x' }],
    } as never);
    expect(built.url).toBe('https://api.deepseek.com/chat/completions');
    expect((built.init.headers as Record<string, string>)['Authorization']).toBe('Bearer sk-test');
  });

  it('Gemini 的 base 以 /openai 结尾时不重复拼', () => {
    const preset = findProvider('gemini-openai');
    if (!preset) throw new Error('missing');
    expect(chatCompletionsUrl(preset)).toBe(
      'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    );
  });

  it('尾部斜杠不会拼出 //', () => {
    const preset = findProvider('openrouter');
    if (!preset) throw new Error('missing');
    expect(chatCompletionsUrl(preset, 'https://openrouter.ai/api/v1/')).toBe(
      'https://openrouter.ai/api/v1/chat/completions',
    );
  });

  it('Azure 走 api-key 头 + api-version', () => {
    const preset = { ...findProvider('openai')!, protocol: 'azure' as const, auth: 'api-key' as const };
    const built = buildChatRequest({
      ...base,
      preset,
      messages: [{ role: 'user', content: 'x' }],
    } as never);
    expect(built.url).toContain('api-version=');
    const headers = built.init.headers as Record<string, string>;
    expect(headers['api-key']).toBe('sk-test');
    expect(headers['Authorization']).toBeUndefined();
  });

  it('各厂关思考的参数名不同', () => {
    expect(bodyOf('deepseek')['thinking']).toEqual({ type: 'disabled' });
    expect(bodyOf('zhipu')['thinking']).toEqual({ type: 'disabled' });
    expect(bodyOf('dashscope')['enable_thinking']).toBe(false);
    expect(bodyOf('qwen-token-plan-cn')['enable_thinking']).toBe(false);
    expect(bodyOf('openai')['thinking']).toBeUndefined();
    expect(bodyOf('openai')['enable_thinking']).toBeUndefined();
  });

  it('小米 MiMo 会回填 reasoning_content', () => {
    const preset = findProvider('xiaomi-token-plan-cn');
    if (!preset) throw new Error('missing');
    const built = buildChatRequest({
      ...base,
      preset,
      messages: [
        { role: 'user', content: 'u' },
        { role: 'assistant', content: 'a' },
        { role: 'user', content: 'u2' },
      ],
    } as never);
    const body = JSON.parse(String(built.init.body)) as {
      messages: { role: string; reasoning_content?: string }[];
    };
    const assistant = body.messages.find((m) => m.role === 'assistant');
    expect(assistant?.reasoning_content).toBe('');
  });

  it('max_tokens 一定为正整数', () => {
    expect(bodyOf('deepseek', { maxTokens: 0 })['max_tokens']).toBe(1);
    expect(bodyOf('deepseek', { maxTokens: 99.8 })['max_tokens']).toBe(99);
  });

  it('quirks 表覆盖关键词族', () => {
    expect(quirksFor('qwen-token-plan-individual').thinkingParam).toBe('enable_thinking');
    expect(quirksFor('zai-coding').thinkingParam).toBe('thinking');
    expect(quirksFor('xiaomi').requiresReasoningContent).toBe(true);
    expect(quirksFor('groq').requiresReasoningContent).toBe(false);
    expect(quirksFor('openai').thinkingParam).toBe('reasoning_effort');
    expect(quirksFor('groq').thinkingParam).toBe('none');
  });
});

describe('响应解析', () => {
  it('字符串 content', () => {
    expect(extractText({ choices: [{ message: { content: 'hi' } }] })).toBe('hi');
  });

  it('数组 content（多段）', () => {
    expect(
      extractText({ choices: [{ message: { content: [{ type: 'text', text: 'a' }, { text: 'b' }] } }] }),
    ).toBe('ab');
  });

  it('空响应返回空串', () => {
    expect(extractText({ choices: [] })).toBe('');
    expect(extractText(null)).toBe('');
  });

  it('usage 兼容两种字段名', () => {
    expect(extractUsage({ usage: { prompt_tokens: 1, completion_tokens: 2 } })).toEqual({
      promptTokens: 1,
      completionTokens: 2,
      totalTokens: undefined,
    });
    expect(extractUsage({ usage: { input_tokens: 3, output_tokens: 4 } })).toEqual({
      promptTokens: 3,
      completionTokens: 4,
      totalTokens: undefined,
    });
  });

  it('错误码翻译成人话', () => {
    expect(describeHttpError(401, '')).toContain('Key 无效');
    expect(describeHttpError(402, '')).toContain('余额');
    expect(describeHttpError(404, '')).toContain('端点或模型不存在');
    expect(describeHttpError(429, '')).toContain('限流');
    expect(describeHttpError(503, '')).toContain('服务异常');
  });
});

describe('模型列表解析', () => {
  it('OpenAI 形状', () => {
    const list = parseModelList({ data: [{ id: 'gpt-x' }, { id: 'text-embedding-3' }] });
    expect(list.map((m) => m.id)).toEqual(['gpt-x']);
  });

  it('纯数组 / models 字段', () => {
    expect(parseModelList(['a', 'b']).length).toBe(2);
    expect(parseModelList({ models: [{ name: 'c' }] })[0]?.id).toBe('c');
  });

  it('过滤非对话模型并优先聊天模型', () => {
    const list = parseModelList({
      data: [{ id: 'whisper-1' }, { id: 'llama-3' }, { id: 'qwen-chat' }, { id: 'dall-e-3' }],
    });
    expect(list.map((m) => m.id)).toEqual(['qwen-chat', 'llama-3']);
  });

  it('去重且容错', () => {
    expect(parseModelList({ data: [{ id: 'a' }, { id: 'a' }, {}] }).length).toBe(1);
    expect(parseModelList('bad')).toEqual([]);
  });
});


describe('请求超时（防止整批卡死）', () => {
  it('供应商一直不响应时，按 timeoutMs 报错而不是永远挂着', async () => {
    const preset = findProvider('deepseek');
    if (!preset) throw new Error('missing');
    const started = Date.now();
    const hangingFetch = (): Promise<Response> => new Promise(() => {});
    await expect(
      sendChat(
        {
          preset,
          apiKey: 'sk-test',
          model: 'm',
          messages: [{ role: 'user', content: 'hi' }],
          temperature: 0.2,
          maxTokens: 10,
        },
        hangingFetch as never,
        { timeoutMs: 60 },
      ),
    ).rejects.toThrow(/超时/);
    expect(Date.now() - started).toBeLessThan(1500);
  });

  it('响应体一直读不完时也报友好超时，而不是原生 signal timed out', async () => {
    const preset = findProvider('deepseek');
    if (!preset) throw new Error('missing');
    const neverEndingBody = new Response(
      new ReadableStream({
        start() {
          /* 永远不 close：模拟响应体卡住 */
        },
      }),
    );
    await expect(
      sendChat(
        {
          preset,
          apiKey: 'sk-test',
          model: 'm',
          messages: [{ role: 'user', content: 'hi' }],
          temperature: 0.2,
          maxTokens: 10,
        },
        (async () => neverEndingBody) as never,
        { timeoutMs: 60 },
      ),
    ).rejects.toThrow(/模型请求超时/);
    await expect(
      sendChat(
        {
          preset,
          apiKey: 'sk-test',
          model: 'm',
          messages: [{ role: 'user', content: 'hi' }],
          temperature: 0.2,
          maxTokens: 10,
        },
        (async () => neverEndingBody) as never,
        { timeoutMs: 60 },
      ),
    ).rejects.not.toThrow(/signal timed out/);
  });

  it('用户取消（signal aborted）报"已取消"，不是超时', async () => {
    const preset = findProvider('deepseek');
    if (!preset) throw new Error('missing');
    const controller = new AbortController();
    controller.abort();
    await expect(
      sendChat(
        {
          preset,
          apiKey: 'sk-test',
          model: 'm',
          messages: [{ role: 'user', content: 'hi' }],
          temperature: 0.2,
          maxTokens: 10,
          signal: controller.signal,
        },
        (async () => {
          throw Object.assign(new Error('aborted'), { name: 'AbortError' });
        }) as never,
        { timeoutMs: 5000 },
      ),
    ).rejects.toThrow(/已取消/);
  });
});


describe('Base URL 规整（用户填了完整端点时的 CORS/404 根因）', () => {
  it('去掉 /chat/completions 后缀，models 与 chat 都拼在根上', () => {
    expect(normalizeApiBase('https://api-maas.teleai.com.cn/v1/chat/completions')).toBe(
      'https://api-maas.teleai.com.cn/v1',
    );
    expect(normalizeApiBase('https://api.x.com/v1/')).toBe('https://api.x.com/v1');
    const preset = { ...(findProvider('deepseek') as NonNullable<ReturnType<typeof findProvider>>), baseUrl: 'https://api-maas.teleai.com.cn/v1/chat/completions' };
    expect(modelsUrl(preset)).toBe('https://api-maas.teleai.com.cn/v1/models');
    expect(chatCompletionsUrl(preset)).toBe('https://api-maas.teleai.com.cn/v1/chat/completions');
  });
});

describe('JSON 模式与推理内容兜底', () => {
  it('jsonMode 会给请求加 response_format', () => {
    const preset = findProvider('deepseek');
    if (!preset) throw new Error('missing');
    const withJson = buildChatRequest({ ...base, preset, messages: [{ role: 'user', content: 'x' }], jsonMode: true } as never);
    expect(JSON.parse(String(withJson.init.body))['response_format']).toEqual({ type: 'json_object' });
    const without = buildChatRequest({ ...base, preset, messages: [{ role: 'user', content: 'x' }] } as never);
    expect(JSON.parse(String(without.init.body))['response_format']).toBeUndefined();
  });

  it('content 为空时回退到 reasoning_content', async () => {
    const preset = findProvider('deepseek');
    if (!preset) throw new Error('missing');
    const fake = (async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: '', reasoning_content: '{"mode":"chat"}' }, finish_reason: 'stop' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )) as never;
    const out = await sendChat(
      { preset, apiKey: 'k', model: 'm', messages: [{ role: 'user', content: 'x' }], temperature: 0.2, maxTokens: 10 },
      fake,
    );
    expect(out.text).toBe('{"mode":"chat"}');
  });

  it('厂商不认 response_format 时（400）自动去参数重试一次', async () => {
    const preset = findProvider('deepseek');
    if (!preset) throw new Error('missing');
    const bodies: Record<string, unknown>[] = [];
    let calls = 0;
    const fake = (async (_url: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)) as Record<string, unknown>);
      calls += 1;
      if (calls === 1) return new Response('bad param', { status: 400 });
      return new Response(
        JSON.stringify({ choices: [{ message: { content: '{"ok":1}' }, finish_reason: 'stop' }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }) as never;
    const out = await sendChat(
      { preset, apiKey: 'k', model: 'm', messages: [{ role: 'user', content: 'x' }], temperature: 0.2, maxTokens: 10, jsonMode: true },
      fake,
    );
    expect(out.text).toBe('{"ok":1}');
    expect(bodies).toHaveLength(2);
    expect(bodies[0]?.['response_format']).toBeTruthy();
    expect(bodies[1]?.['response_format']).toBeUndefined();
  });
});


describe('超时 vs 被中断', () => {
  it('没到 deadline 就 AbortError 时，报「请求被中断」而不是「超时」', async () => {
    const preset = findProvider('deepseek');
    if (!preset) throw new Error('missing');
    await expect(
      sendChat(
        {
          preset,
          apiKey: 'k',
          model: 'm',
          messages: [{ role: 'user', content: 'x' }],
          temperature: 0.2,
          maxTokens: 10,
        },
        (async () => {
          throw Object.assign(new Error('The operation was aborted'), { name: 'AbortError' });
        }) as never,
        { timeoutMs: 60_000 },
      ),
    ).rejects.toThrow(/请求被中断/);
  });
});

describe('OpenAI Responses API（/v1/responses 后缀）', () => {
  const respPreset = {
    ...findProvider('custom')!,
    baseUrl: 'https://api.subq.ai/v1/responses',
  };

  it('chatCompletionsUrl 不再往 /responses 后拼接 /chat/completions，modelsUrl 则自动剥掉 /responses 拼 /models', () => {
    expect(isResponsesEndpoint('https://api.subq.ai/v1/responses')).toBe(true);
    expect(isResponsesEndpoint('https://api.subq.ai/v1/responses/')).toBe(true);
    expect(isResponsesEndpoint('https://api.subq.ai/v1')).toBe(false);

    expect(chatCompletionsUrl(respPreset)).toBe('https://api.subq.ai/v1/responses');
    expect(normalizeApiBase('https://api.subq.ai/v1/responses')).toBe('https://api.subq.ai/v1');
    expect(modelsUrl(respPreset)).toBe('https://api.subq.ai/v1/models');
  });

  it('请求体使用 instructions + input + max_output_tokens(>=16) + text.format', () => {
    const built = buildChatRequest({
      ...base,
      preset: respPreset,
      maxTokens: 1,
      jsonMode: true,
      thinking: 'high',
      messages: [
        { role: 'system', content: '你是分析助手' },
        { role: 'user', content: '总结一下' },
      ],
    });
    expect(built.url).toBe('https://api.subq.ai/v1/responses');
    const body = JSON.parse(String(built.init.body)) as Record<string, unknown>;
    expect(body['messages']).toBeUndefined();
    expect(body['instructions']).toBe('你是分析助手');
    expect(body['input']).toEqual([{ role: 'user', content: '总结一下' }]);
    expect(body['max_output_tokens']).toBe(16);
    expect(body['text']).toEqual({ format: { type: 'json_object' } });
    expect(body['reasoning']).toEqual({ effort: 'high' });
  });

  it('extractText / extractUsage / extractFinishReason 正确解析 Responses API 响应结构', () => {
    const sample = {
      id: 'resp_1',
      status: 'completed',
      output: [
        { type: 'reasoning', summary: [{ type: 'summary_text', text: '思考过程' }] },
        { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: '{"ok":true}' }] },
      ],
      usage: { input_tokens: 120, output_tokens: 30, total_tokens: 150 },
    };
    expect(extractText(sample)).toBe('{"ok":true}');
    expect(extractUsage(sample)).toEqual({ promptTokens: 120, completionTokens: 30, totalTokens: 150 });
    expect(extractFinishReason(sample)).toBe('stop');
    expect(extractFinishReason({ status: 'incomplete', incomplete_details: { reason: 'max_output_tokens' } })).toBe('length');
    expect(extractText({ output_text: '快捷输出' })).toBe('快捷输出');
  });

  it('遇到 Unsupported parameter: temperature 的 400 时自动去掉 temperature 重试成功', async () => {
    let calls = 0;
    const res = await sendChat(
      {
        preset: respPreset,
        apiKey: 'sk-test',
        model: 'gpt-5',
        temperature: 0.2,
        maxTokens: 64,
        messages: [{ role: 'user', content: 'hi' }],
      },
      (async (_url: string, init?: RequestInit) => {
        calls += 1;
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        if (calls === 1) {
          expect(body['temperature']).toBe(0.2);
          return new Response('{"error":"Unsupported parameter: temperature"}', { status: 400 });
        }
        expect(body['temperature']).toBeUndefined();
        return new Response(JSON.stringify({ status: 'completed', output_text: 'pong' }), { status: 200 });
      }) as never,
    );
    expect(calls).toBe(2);
    expect(res.text).toBe('pong');
  });

  it('extractText 兼容 response.completed 包装体、output_text 项与 text.value 对象', () => {
    expect(
      extractText({
        type: 'response.completed',
        response: {
          status: 'completed',
          output: [{ type: 'message', content: [{ type: 'output_text', text: { value: '包装体' } }] }],
        },
      }),
    ).toBe('包装体');
    expect(
      extractText({
        status: 'completed',
        output: [{ type: 'output_text', text: '扁平项' }],
      }),
    ).toBe('扁平项');
  });

  it('推理模型在 max_output_tokens 太小时耗尽思考额度导致空正文时，会自动放大额度重试成功', async () => {
    const budgets: number[] = [];
    const res = await sendChat(
      {
        preset: respPreset,
        apiKey: 'sk-test',
        model: 'gpt-5',
        temperature: 0.2,
        maxTokens: 16,
        messages: [{ role: 'user', content: 'ping' }],
      },
      (async (_url: string, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        budgets.push(Number(body['max_output_tokens']));
        if (budgets.length === 1) {
          return new Response(
            JSON.stringify({
              status: 'incomplete',
              incomplete_details: { reason: 'max_output_tokens' },
              output: [{ type: 'reasoning', summary: [] }],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({
            status: 'completed',
            output: [{ type: 'message', content: [{ type: 'output_text', text: 'pong' }] }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }) as never,
    );
    expect(budgets[0]).toBe(16);
    expect(budgets[1]).toBeGreaterThanOrEqual(2048);
    expect(res.text).toBe('pong');
  });

  it('即使放大额度后仍因 max_output_tokens 耗尽没有正文，给出明确原因而不是泛泛报空内容', async () => {
    await expect(
      sendChat(
        {
          preset: respPreset,
          apiKey: 'sk-test',
          model: 'gpt-5',
          temperature: 0.2,
          maxTokens: 4096,
          messages: [{ role: 'user', content: 'ping' }],
        },
        (async () =>
          new Response(
            JSON.stringify({
              status: 'incomplete',
              incomplete_details: { reason: 'max_output_tokens' },
              output: [{ type: 'reasoning', summary: [] }],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          )) as never,
      ),
    ).rejects.toThrow(/max_output_tokens|思考阶段/);
  });

  it('部分 /responses 中转站 stream:false 返回空 output:[] 或要求 stream:true 时，自动切 stream:true 取回 SSE 正文', async () => {
    const streamFlags: unknown[] = [];
    const res = await sendChat(
      {
        preset: respPreset,
        apiKey: 'sk-test',
        model: 'gpt-5-codex',
        temperature: 0.2,
        maxTokens: 256,
        messages: [{ role: 'user', content: 'ping' }],
      },
      (async (_url: string, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        streamFlags.push(body['stream']);
        if (body['stream'] === false) {
          return new Response(JSON.stringify({ id: 'r1', status: 'completed', output: [] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(
          'data: {"type":"response.output_text.delta","delta":"OK"}\n\ndata: {"type":"response.completed"}\n\n',
          { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
        );
      }) as never,
    );
    expect(streamFlags).toEqual([false, true]);
    expect(res.text).toBe('OK');

    // 另一种中转站：stream:false 直接返回 400 "Stream must be set to true"
    const res2 = await sendChat(
      {
        preset: respPreset,
        apiKey: 'sk-test',
        model: 'gpt-5-codex',
        temperature: 0.2,
        maxTokens: 256,
        messages: [{ role: 'user', content: 'ping' }],
      },
      (async (_url: string, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        if (body['stream'] === false) {
          return new Response('{"detail":"Stream must be set to true"}', { status: 400 });
        }
        return new Response(
          'data: {"type":"response.completed","response":{"status":"completed","output_text":"STREAM_OK"}}\n\n',
          { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
        );
      }) as never,
    );
    expect(res2.text).toBe('STREAM_OK');
  });

  it('/responses 忽略 stream:false 直接吐 SSE 时，也能正常解析', async () => {
    const res = await sendChat(
      {
        preset: respPreset,
        apiKey: 'sk-test',
        model: 'gpt-5',
        temperature: 0.2,
        maxTokens: 256,
        messages: [{ role: 'user', content: 'ping' }],
      },
      (async () =>
        new Response(
          'event: response.output_text.delta\ndata: {"type":"response.output_text.delta","delta":"你好"}\n\nevent: response.completed\ndata: {"type":"response.completed"}\n\n',
          { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
        )) as never,
    );
    expect(res.text).toBe('你好');
  });

  it('/responses 多参数逐个 400（stream / text.format / temperature / max_output_tokens / instructions）会多轮递进剥离并保留其余可用参数', async () => {
    const seen: Record<string, unknown>[] = [];
    const res = await sendChat(
      {
        preset: respPreset,
        apiKey: 'sk-test',
        model: 'gpt-5-codex',
        temperature: 0.2,
        maxTokens: 512,
        jsonMode: true,
        messages: [
          { role: 'system', content: '只输出 JSON' },
          { role: 'user', content: '分析' },
        ],
      },
      (async (_url: string, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        seen.push(body);
        if (body['stream'] === false) {
          return new Response('{"detail":"Stream must be set to true"}', { status: 400 });
        }
        if (body['text']) {
          return new Response('{"error":"Unsupported parameter: text.format"}', { status: 400 });
        }
        if ('temperature' in body) {
          return new Response('{"error":"Unsupported parameter: temperature"}', { status: 400 });
        }
        if ('max_output_tokens' in body) {
          return new Response('{"error":"Unsupported parameter: max_output_tokens"}', { status: 400 });
        }
        return new Response(
          'data: {"type":"response.output_text.delta","delta":"{\\"ok\\":true}"}\n\ndata: {"type":"response.completed"}\n\n',
          { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
        );
      }) as never,
    );
    expect(seen).toHaveLength(5);
    expect(res.text).toBe('{"ok":true}');

    // 仅 temperature 不支持时，不误伤 jsonMode（保留 text.format）
    let secondBody: Record<string, unknown> = {};
    let n = 0;
    const resKeepJson = await sendChat(
      {
        preset: respPreset,
        apiKey: 'sk-test',
        model: 'gpt-5',
        temperature: 0.2,
        maxTokens: 256,
        jsonMode: true,
        messages: [{ role: 'user', content: 'json' }],
      },
      (async (_url: string, init?: RequestInit) => {
        n += 1;
        const b = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        if (n === 1) return new Response('{"error":"Unsupported parameter: temperature"}', { status: 400 });
        secondBody = b;
        return new Response(JSON.stringify({ status: 'completed', output_text: '{"a":1}' }), { status: 200 });
      }) as never,
    );
    expect(resKeepJson.text).toBe('{"a":1}');
    expect(secondBody['temperature']).toBeUndefined();
    expect(secondBody['text']).toEqual({ format: { type: 'json_object' } });
  });
});
