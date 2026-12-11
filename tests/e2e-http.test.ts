import { createServer, type Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ProviderPreset } from '../src/shared/types.js';
import { sendChat, LlmHttpError } from '../src/providers/adapters/openai.js';
import { discoverModels } from '../src/providers/discovery.js';
import { testConnection } from '../src/providers/connection-test.js';

/**
 * 真 HTTP 的端到端测试：起一个假的 OpenAI 兼容服务，验证"通过网络真的能跑通"，
 * 而不只是内存里的字符串拼接。
 */

let server: Server;
let baseUrl = '';
const seen: { url: string; auth?: string; body?: Record<string, unknown> }[] = [];
let mode: 'ok' | 'unauthorized' | 'no-models' | 'bad-json' = 'ok';

beforeAll(async () => {
  server = createServer((req, res) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += String(chunk);
    });
    req.on('end', () => {
      const entry: { url: string; auth?: string; body?: Record<string, unknown> } = {
        url: req.url ?? '',
        auth: req.headers['authorization'] as string | undefined,
      };
      if (raw) {
        try {
          entry.body = JSON.parse(raw) as Record<string, unknown>;
        } catch {
          entry.body = { parseError: raw };
        }
      }
      seen.push(entry);

      if (mode === 'unauthorized') {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: { message: 'invalid key' } }));
        return;
      }

      if ((req.url ?? '').startsWith('/v1/models')) {
        if (mode === 'no-models') {
          res.writeHead(404);
          res.end('not found');
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            data: [{ id: 'chat-model' }, { id: 'embed-model' }, { id: 'another-chat' }],
          }),
        );
        return;
      }

      if (mode === 'bad-json') {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end('this is not json');
        return;
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          choices: [{ message: { role: 'assistant', content: '{"headline":"ok","topics":[]}' } }],
          usage: { prompt_tokens: 12, completion_tokens: 34, total_tokens: 46 },
        }),
      );
    });
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  baseUrl = `http://127.0.0.1:${port}/v1`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
});

function preset(): ProviderPreset {
  return {
    id: 'custom',
    name: '测试网关',
    aliases: ['t'],
    group: 'custom',
    billing: 'metered',
    baseUrl,
    editableBaseUrl: true,
    protocol: 'openai',
    auth: 'bearer',
    modelsPath: '/models',
    contextWindow: 100_000,
    suggestedModels: [],
  };
}

describe('真实 HTTP 往返', () => {
  it('sendChat 能把请求发出去并解析回包与 usage', async () => {
    mode = 'ok';
    seen.length = 0;
    const resp = await sendChat({
      preset: preset(),
      apiKey: 'sk-live',
      model: 'chat-model',
      messages: [
        { role: 'system', content: 'sys' },
        { role: 'user', content: 'hi' },
      ],
      temperature: 0.2,
      maxTokens: 128,
    });

    expect(resp.text).toContain('headline');
    expect(resp.usage?.promptTokens).toBe(12);
    expect(seen[0]?.url).toBe('/v1/chat/completions');
    expect(seen[0]?.auth).toBe('Bearer sk-live');
    expect(seen[0]?.body?.['model']).toBe('chat-model');
    expect(seen[0]?.body?.['stream']).toBe(false);
  });

  it('discoverModels 拉列表并过滤非聊天模型', async () => {
    mode = 'ok';
    const models = await discoverModels(preset(), 'sk-live');
    expect(models.map((m) => m.id)).toEqual(['another-chat', 'chat-model']);
  });

  it('testConnection 优先用免费的 /models', async () => {
    mode = 'ok';
    const result = await testConnection({ preset: preset(), apiKey: 'sk-x', model: 'chat-model' });
    expect(result.ok).toBe(true);
    expect(result.via).toBe('models');
    expect(result.models.length).toBe(2);
  });

  it('模型名不在列表里会明确报错', async () => {
    mode = 'ok';
    const result = await testConnection({ preset: preset(), apiKey: 'sk-x', model: 'ghost-model' });
    expect(result.ok).toBe(false);
    expect(result.message).toContain('ghost-model');
    expect(result.message).toContain('可用示例');
  });

  it('没有 /models 时退回最小请求探测', async () => {
    mode = 'no-models';
    const result = await testConnection({ preset: preset(), apiKey: 'sk-x', model: 'chat-model' });
    expect(result.via).toBe('chat');
    expect(result.ok).toBe(true);
    mode = 'ok';
  });

  it('显式 /responses 端点即使 /models 200，也会进一步实测 /responses 通道本身，且给足 max_output_tokens 防推理模型空正文', async () => {
    const seenUrls: string[] = [];
    let seenMaxOutputTokens = 0;
    const customFetch = (async (url: string, init?: RequestInit) => {
      seenUrls.push(url);
      if (url.endsWith('/models')) {
        return new Response(JSON.stringify({ data: [{ id: 'gpt-5' }] }), { status: 200 });
      }
      if (url.endsWith('/responses')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        seenMaxOutputTokens = Number(body['max_output_tokens'] ?? 0);
        return new Response(JSON.stringify({ status: 'completed', output_text: 'pong' }), { status: 200 });
      }
      return new Response('not found', { status: 404 });
    }) as never;

    const result = await testConnection({
      preset: { ...preset(), baseUrl: 'https://api.subq.ai/v1/responses' },
      apiKey: 'sk-x',
      model: 'gpt-5',
      fetchImpl: customFetch,
    });
    expect(result.ok).toBe(true);
    expect(result.via).toBe('chat');
    expect(seenMaxOutputTokens).toBeGreaterThanOrEqual(1024);
    expect(seenUrls).toEqual(['https://api.subq.ai/v1/models', 'https://api.subq.ai/v1/responses']);
  });

  it('401 被翻译成可读错误', async () => {
    mode = 'unauthorized';
    await expect(
      sendChat({
        preset: preset(),
        apiKey: 'bad',
        model: 'm',
        messages: [{ role: 'user', content: 'x' }],
        temperature: 0,
        maxTokens: 8,
      }),
    ).rejects.toBeInstanceOf(LlmHttpError);
    mode = 'ok';
  });

  it('返回非 JSON 时抛结构化错误而不是崩在 JSON.parse', async () => {
    mode = 'bad-json';
    await expect(
      sendChat({
        preset: preset(),
        apiKey: 'sk',
        model: 'm',
        messages: [{ role: 'user', content: 'x' }],
        temperature: 0,
        maxTokens: 8,
      }),
    ).rejects.toMatchObject({ name: 'LlmHttpError' });
    mode = 'ok';
  });
});
