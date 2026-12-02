import { createServer, type Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ProviderPreset, ThinkingLevel } from '../src/shared/types.js';
import { buildChatRequest, sendChat } from '../src/providers/adapters/openai.js';
import { findProvider } from '../src/providers/catalog.js';
import { normalizeLevel, thinkingParams } from '../src/providers/quirks.js';

function bodyOf(presetId: string, thinking: ThinkingLevel): Record<string, unknown> {
  const preset = findProvider(presetId);
  if (!preset) throw new Error(`missing preset ${presetId}`);
  const built = buildChatRequest({
    preset,
    apiKey: 'sk',
    model: 'm',
    messages: [{ role: 'user', content: 'x' }],
    temperature: 0.2,
    maxTokens: 64,
    thinking,
  });
  return JSON.parse(String(built.init.body)) as Record<string, unknown>;
}

describe('思考档位 → 厂商参数', () => {
  it('DeepSeek / 智谱：thinking.type 开关', () => {
    expect(bodyOf('deepseek', 'off')['thinking']).toEqual({ type: 'disabled' });
    expect(bodyOf('deepseek', 'low')['thinking']).toEqual({ type: 'enabled' });
    expect(bodyOf('zhipu', 'high')['thinking']).toEqual({ type: 'enabled' });
  });

  it('通义 / 千问：enable_thinking，高档额外给 budget', () => {
    expect(bodyOf('dashscope', 'off')['enable_thinking']).toBe(false);
    expect(bodyOf('dashscope', 'low')['enable_thinking']).toBe(true);
    expect(bodyOf('qwen-token-plan-cn', 'high')['enable_thinking']).toBe(true);
    expect(bodyOf('qwen-token-plan-cn', 'high')['thinking_budget']).toBe(4096);
  });

  it('OpenAI / xAI：reasoning_effort，且 off 时不发参数', () => {
    expect(bodyOf('openai', 'off')['reasoning_effort']).toBeUndefined();
    expect(bodyOf('openai', 'low')['reasoning_effort']).toBe('low');
    expect(bodyOf('openai', 'high')['reasoning_effort']).toBe('high');
    expect(bodyOf('xai', 'high')['reasoning_effort']).toBe('high');
  });

  it('未知厂商一个参数都不发，避免 400', () => {
    for (const id of ['groq', 'together', 'deepinfra', 'ollama']) {
      const body = bodyOf(id, 'high');
      expect(body['thinking']).toBeUndefined();
      expect(body['enable_thinking']).toBeUndefined();
      expect(body['reasoning_effort']).toBeUndefined();
    }
  });

  it('小米只支持 off / high，low 归一到 high', () => {
    const preset = findProvider('xiaomi') as ProviderPreset;
    expect(normalizeLevel(preset, 'low')).toBe('high');
    expect(normalizeLevel(preset, 'off')).toBe('off');
    expect(thinkingParams(preset, 'low')).toEqual({ thinking: { type: 'enabled' } });
  });

  it('thinking 参数不会污染 temperature / max_tokens', () => {
    const body = bodyOf('deepseek', 'high');
    expect(body['temperature']).toBe(0.2);
    expect(body['max_tokens']).toBe(64);
    expect(body['stream']).toBe(false);
  });
});

describe('400 时自动降级（去掉思考参数重试）', () => {
  let server: Server;
  let baseUrl = '';
  let calls = 0;

  beforeAll(async () => {
    server = createServer((req, res) => {
      let raw = '';
      req.on('data', (c) => {
        raw += String(c);
      });
      req.on('end', () => {
        calls += 1;
        const body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
        const hasThinking = 'thinking' in body || 'enable_thinking' in body || 'reasoning_effort' in body;
        if (hasThinking) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: { message: 'unsupported parameter: thinking' } }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ choices: [{ message: { content: 'ok' } }] }));
      });
    });
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : 0;
    baseUrl = `http://127.0.0.1:${port}/v1`;
  });

  afterAll(async () => {
    await new Promise<void>((r, j) => server.close((e) => (e ? j(e) : r())));
  });

  it('先去参数重试一次，成功而不是整轮失败', async () => {
    calls = 0;
    const preset: ProviderPreset = {
      ...(findProvider('deepseek') as ProviderPreset),
      baseUrl,
    };
    const resp = await sendChat({
      preset,
      apiKey: 'sk',
      model: 'm',
      messages: [{ role: 'user', content: 'x' }],
      temperature: 0,
      maxTokens: 8,
      thinking: 'high',
    });
    expect(resp.text).toBe('ok');
    expect(calls).toBe(2);
  });

  it('off 档不会触发无谓重试', async () => {
    calls = 0;
    const preset: ProviderPreset = {
      ...(findProvider('groq') as ProviderPreset),
      baseUrl,
    };
    const resp = await sendChat({
      preset,
      apiKey: 'sk',
      model: 'm',
      messages: [{ role: 'user', content: 'x' }],
      temperature: 0,
      maxTokens: 8,
      thinking: 'high',
    });
    expect(resp.text).toBe('ok');
    expect(calls).toBe(1);
  });
});
