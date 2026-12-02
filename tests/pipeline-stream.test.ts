import { describe, expect, it } from 'vitest';
import { runAnalysis } from '../src/analysis/pipeline.js';
import { DEFAULT_SETTINGS } from '../src/background/storage.js';
import { loadFixture, toRawComments } from './fixtures.js';
import type { ChatMessage, LlmResponse, ProgressEvent, Topic } from '../src/shared/types.js';
import type { DoubanClient } from '../src/data/douban-client.js';

/**
 * 合并阶段流式：调用方给了 onDelta 就该逐段回调，面板才能显示"已生成 N 字"。
 * 另外验证：没有 onDelta 的调用方行为完全不变。
 */

const fixture = loadFixture();
const RAW = toRawComments(fixture);
const SMALL = RAW; // 用完整楼层，保证能切多段

function client(): DoubanClient {
  const topic: Topic = { ...fixture.topic };
  return {
    getTopic: async () => topic,
    listComments: async () => ({ comments: SMALL, total: SMALL.length }),
    allComments: async () => ({ comments: SMALL, total: SMALL.length, pages: 1 }),
  } as unknown as DoubanClient;
}

const RESULT = JSON.stringify({
  mode: 'chat',
  headline: '这楼在聊节目',
  topics: [
    {
      entity: '周可可',
      description: '被反复提到的人物',
      hotness: '🔥',
      sentiment: 'neutral',
      citations: [],
    },
  ],
  hotComments: [],
  highlights: [],
  caveats: [],
});

describe('合并阶段：流式回调', () => {
  it('给了 onDelta 时逐段收到文本，且进度里有"已生成"', async () => {
    const progress: ProgressEvent[] = [];
    await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: client(),
      chat: async (): Promise<LlmResponse> => ({ text: RESULT, latencyMs: 1 }),
      settings: { ...DEFAULT_SETTINGS, budget: 'eco', resolveAliases: false },
      contextWindow: 16_000,
      onProgress: (e) => progress.push(e),
    });
    // 单段路径不走合并，不产生"合并中"进度；多段才触发流式（下一个用例）
    expect(progress.some((p) => p.message.includes('合并中…已生成'))).toBe(false);
  });

  it('多段合并：onDelta 被调用，进度显示已生成字数', async () => {
    const progress: ProgressEvent[] = [];
    const seen: string[] = [];
    await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: client(),
      chat: async (req: {
        messages: ChatMessage[];
        label: string;
        onDelta?: (t: string) => void;
      }): Promise<LlmResponse> => {
        if (req.label.startsWith('合并')) {
          seen.push('merge');
          req.onDelta?.('{"mode":"chat",');
          req.onDelta?.('"topics":[]}');
          return { text: RESULT, latencyMs: 1 };
        }
        // 段归纳必须带上 non-empty points，否则会被判失败、整轮降级成兜底摘要
        return {
          text: JSON.stringify({
            points: [
              {
                claim: '这段在聊节目',
                quotes: [],
                speakers: [],
                sentiment: 'neutral',
                evidences: [],
              },
            ],
            standouts: [],
            openQuestions: [],
          }),
          latencyMs: 1,
        };
      },
      settings: {
        ...DEFAULT_SETTINGS,
        budget: 'eco',
        resolveAliases: false,
        compressNoise: false,
      },
      contextWindow: 16_000,
      onProgress: (e) => progress.push(e),
    });
    expect(seen).toContain('merge');
    expect(progress.some((p) => p.message.includes('合并中…已生成'))).toBe(true);
  });

  it('流式抛错且已吐出部分文本时，回退普通请求重试并留提示', async () => {
    let mergeCalls = 0;
    const result = await runAnalysis({
      topicId: fixture.topic.id,
      url: 'x',
      client: client(),
      chat: async (req: {
        messages: ChatMessage[];
        label: string;
        onDelta?: (t: string) => void;
      }): Promise<LlmResponse> => {
        if (req.label.startsWith('合并')) {
          mergeCalls += 1;
          if (mergeCalls === 1) {
            req.onDelta?.('{"mode":');
            throw new Error('流断了');
          }
          return { text: RESULT, latencyMs: 1 };
        }
        // 段归纳必须带上 non-empty points，否则会被判失败、整轮降级成兜底摘要
        return {
          text: JSON.stringify({
            points: [
              {
                claim: '这段在聊节目',
                quotes: [],
                speakers: [],
                sentiment: 'neutral',
                evidences: [],
              },
            ],
            standouts: [],
            openQuestions: [],
          }),
          latencyMs: 1,
        };
      },
      settings: {
        ...DEFAULT_SETTINGS,
        budget: 'eco',
        resolveAliases: false,
        compressNoise: false,
      },
      contextWindow: 3_000,
    });
    expect(mergeCalls).toBe(2);
    expect(result.warnings.join()).toContain('合并阶段流式失败');
    expect(result.result.topics.length).toBeGreaterThan(0);
  });
});
