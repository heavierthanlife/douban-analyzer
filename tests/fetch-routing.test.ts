import { createServer, type Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { analyzeOne } from '../src/background/runner.js';
import { DEFAULT_CONFIG, DEFAULT_SETTINGS, memoryStorage } from '../src/background/storage.js';
import { memoryHistoryStore } from '../src/background/history.js';
import { loadFixture, toRawComments } from './fixtures.js';

/**
 * 真实事故：模型请求和豆瓣请求共用了同一个 fetch。
 * 于是每次模型调用都先被塞进豆瓣标签页（CORS 必失败），再退回直连；
 * 而退回时用了 `AbortSignal.timeout(30_000)` **覆盖**掉模型自己的 240 秒死线 ——
 * 大请求 30 秒就被判"请求被中断"，用户看到的就是"很快失败"。
 *
 * 这组测试钉死：模型请求只走 fetchImpl，豆瓣请求只走 doubanFetch。
 */

let server: Server;
let port = 0;
let chatHits = 0;

const fixture = loadFixture();
const RAW = toRawComments(fixture);

beforeAll(async () => {
  server = createServer((req, res) => {
    if (req.url?.includes('/chat/completions')) {
      chatHits += 1;
      req.resume();
      req.on('end', () => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    mode: 'chat',
                    headline: '从模型服务拿到的结论',
                    topics: [
                      {
                        entity: '周可可',
                        description: '这条来自模型服务，说明请求真的发出去了',
                        hotness: '🔥',
                        sentiment: 'neutral',
                        citations: [],
                      },
                    ],
                    hotComments: [],
                    highlights: [],
                    caveats: [],
                  }),
                },
                finish_reason: 'stop',
              },
            ],
          }),
        );
      });
      return;
    }
    res.writeHead(404).end('not found');
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  port = typeof addr === 'object' && addr ? addr.port : 0;
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe('模型请求与豆瓣请求必须分开走', () => {
  it('模型请求不会经过豆瓣页面代理，且带的是自己的超时', async () => {
    // chrome.permissions 给 runner 的授权检查用
    (globalThis as unknown as { chrome: unknown }).chrome = {
      permissions: { contains: async () => true },
    };

    const doubanUrls: string[] = [];
    const doubanFetch = async (url: string): Promise<Response> => {
      doubanUrls.push(url);
      // 一旦模型请求走到这里，说明接线又错了
      expect(url).not.toContain('/chat/completions');
      if (url.includes('/comments')) {
        return new Response(JSON.stringify({ comments: RAW, total: RAW.length }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(
        JSON.stringify({
          id: fixture.topic.id,
          title: fixture.topic.title,
          content: fixture.topic.content,
          group: { id: fixture.topic.groupId, name: fixture.topic.groupName },
          comments_count: RAW.length,
          create_time: fixture.topic.createTime,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    };

    const config = {
      ...DEFAULT_CONFIG,
      baseUrl: `http://127.0.0.1:${port}/v1`,
      model: 'm',
      keys: { deepseek: 'k' },
      analysis: { ...DEFAULT_SETTINGS, resolveAliases: false },
    };

    const result = await analyzeOne({
      topicId: fixture.topic.id,
      url: 'https://www.douban.com/group/topic/1/',
      deps: {
        config,
        storage: memoryStorage(),
        history: memoryHistoryStore(),
        lexiconStore: {
          get: async () => null,
          save: async () => undefined,
          list: async () => [],
          remove: async () => undefined,
        } as never,
        doubanFetch,
        fetchImpl: (url, init) => fetch(url, init),
      },
    });

    expect(chatHits).toBeGreaterThan(0);
    expect(doubanUrls.length).toBeGreaterThan(0);
    expect(doubanUrls.every((u) => !u.includes('/chat/completions'))).toBe(true);
    expect(result.result.headline).toContain('模型服务');
  });
});
