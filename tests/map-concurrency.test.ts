import { describe, expect, it } from 'vitest';
import type { ChatMessage, LlmResponse, Topic } from '../src/shared/types.js';
import type { DoubanClient } from '../src/data/douban-client.js';
import { runAnalysis } from '../src/analysis/pipeline.js';
import { DEFAULT_SETTINGS } from '../src/background/storage.js';
import { loadFixture, toRawComments } from './fixtures.js';

const fixture = loadFixture();
const RAW = toRawComments(fixture);

function fakeClient(): DoubanClient {
  const topic: Topic = { ...fixture.topic };
  return {
    getTopic: async () => topic,
    listComments: async () => ({ comments: RAW, total: RAW.length }),
    allComments: async (_id: string, opts?: { onProgress?: (l: number, t: number, p: number) => void }) => {
      opts?.onProgress?.(RAW.length, RAW.length, 1);
      return { comments: RAW, total: RAW.length, pages: 1 };
    },
  } as unknown as DoubanClient;
}

const RESULT_JSON = JSON.stringify({
  mode: 'chat',
  headline: '合并后的结论',
  topics: [
    { entity: '周可可', description: '讨论集中在节目表现', hotness: '🔥🔥', sentiment: 'neutral', citations: [] },
  ],
  hotComments: [],
  highlights: [],
  caveats: [],
});

const MAP_JSON = JSON.stringify({
  points: [{ claim: '这段在聊节目', quotes: [], speakers: [], sentiment: 'neutral' }],
  standouts: [],
  openQuestions: [],
});

/**
 * 分段并发：慢的是"每段都要等一次网络往返"，串行 8 段就是 8 个往返。
 * 这里用可控延迟验证真的同时跑了多段，且并发不超过设置值。
 */
describe('分段并发（速度）', () => {
  it('mapConcurrency=4 时真的并发，且不超过 4', async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    const labels: string[] = [];
    const chat = async (req: { messages: ChatMessage[]; label: string }): Promise<LlmResponse> => {
      labels.push(req.label);
      if (req.label === '合并') return { text: RESULT_JSON, latencyMs: 1 };
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((r) => setTimeout(r, 25));
      inFlight -= 1;
      return { text: MAP_JSON, latencyMs: 1 };
    };

    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'https://www.douban.com/group/topic/1/',
      client: fakeClient(),
      chat: chat as never,
      settings: {
        ...DEFAULT_SETTINGS,
        budget: 'eco',
        resolveAliases: false,
        compressNoise: false,
        mapConcurrency: 4,
      },
      contextWindow: 16_000,
    });

    const mapCount = labels.filter((l) => l.startsWith('段 ')).length;
    expect(mapCount).toBeGreaterThan(2);
    expect(maxInFlight).toBeGreaterThan(1);
    expect(maxInFlight).toBeLessThanOrEqual(4);
    // 并发不该打乱合并输入：合并永远在最后
    expect(labels[labels.length - 1]).toBe('合并');
    expect(out.result.headline).toBe('合并后的结论');
  });

  it('mapConcurrency=1 时退回串行（被限流时用）', async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    const chat = async (req: { label: string }): Promise<LlmResponse> => {
      if (req.label === '合并') return { text: RESULT_JSON, latencyMs: 1 };
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((r) => setTimeout(r, 5));
      inFlight -= 1;
      return { text: MAP_JSON, latencyMs: 1 };
    };

    await runAnalysis({
      topicId: fixture.topic.id,
      url: 'https://www.douban.com/group/topic/1/',
      client: fakeClient(),
      chat: chat as never,
      settings: {
        ...DEFAULT_SETTINGS,
        budget: 'eco',
        resolveAliases: false,
        compressNoise: false,
        mapConcurrency: 1,
      },
      contextWindow: 16_000,
    });

    expect(maxInFlight).toBe(1);
  });

  it('分段顺序按楼层回填，不按完成顺序', async () => {
    const chat = async (req: { messages: ChatMessage[]; label: string }): Promise<LlmResponse> => {
      if (req.label === '合并') {
        const user = req.messages.map((m) => m.content).join('\n');
        // 合并提示词里第 1 段的信息必须排在第 2 段之前
        expect(user.indexOf('第 1 段')).toBeLessThan(user.indexOf('第 2 段'));
        return { text: RESULT_JSON, latencyMs: 1 };
      }
      const n = Number(req.label.replace(/\D/g, '')) || 1;
      // 让后面的段先完成，验证不会因为完成顺序乱掉
      await new Promise((r) => setTimeout(r, n === 1 ? 30 : 1));
      return {
        text: JSON.stringify({
          points: [{ claim: `第 ${n} 段要点`, quotes: [], speakers: [], sentiment: 'neutral' }],
          standouts: [],
          openQuestions: [],
        }),
        latencyMs: 1,
      };
    };

    const out = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'https://www.douban.com/group/topic/1/',
      client: fakeClient(),
      chat: chat as never,
      settings: {
        ...DEFAULT_SETTINGS,
        budget: 'eco',
        resolveAliases: false,
        compressNoise: false,
        mapConcurrency: 2,
      },
      contextWindow: 16_000,
    });
    expect(out.result.topics.length).toBeGreaterThan(0);
  });
});


describe('设置真的会影响请求', () => {
  it('outputTokenCap 会同时限制分段摘要与合并请求的 max_tokens', async () => {
    const byLabel = new Map<string, number>();
    const chat = async (req: { label: string; maxTokens: number }) => {
      byLabel.set(req.label, req.maxTokens);
      return req.label === '合并'
        ? { text: RESULT_JSON, latencyMs: 1 }
        : { text: MAP_JSON, latencyMs: 1 };
    };
    await runAnalysis({
      topicId: fixture.topic.id,
      url: 'https://www.douban.com/group/topic/1/',
      client: fakeClient(),
      chat: chat as never,
      settings: {
        ...DEFAULT_SETTINGS,
        budget: 'balanced',
        resolveAliases: false,
        compressNoise: false,
        outputTokenCap: 2048,
        segmentSize: 'small',
      },
      contextWindow: 128_000,
    });
    const mapCalls = [...byLabel.entries()].filter(([label]) => label.startsWith('段 '));
    expect(mapCalls.length).toBeGreaterThan(0);
    for (const [, maxTokens] of mapCalls) {
      expect(maxTokens).toBeLessThanOrEqual(2048);
      expect(maxTokens).toBeGreaterThanOrEqual(600);
    }
    expect(byLabel.get('合并')).toBe(2048);
  });

  it('segmentSize=small 比 large 切出更多段', async () => {
    const countSegments = async (segmentSize: 'small' | 'large'): Promise<number> => {
      let maps = 0;
      const chat = async (req: { label: string }) =>
        req.label === '合并'
          ? { text: RESULT_JSON, latencyMs: 1 }
          : (maps += 1, { text: MAP_JSON, latencyMs: 1 });
      await runAnalysis({
        topicId: fixture.topic.id,
        url: 'https://www.douban.com/group/topic/1/',
        client: fakeClient(),
        chat: chat as never,
        settings: {
          ...DEFAULT_SETTINGS,
          budget: 'balanced',
          resolveAliases: false,
          compressNoise: false,
          segmentSize,
        },
        contextWindow: 16_000,
      });
      return maps;
    };
    const small = await countSegments('small');
    const large = await countSegments('large');
    expect(small).toBeGreaterThan(large);
  });
});
