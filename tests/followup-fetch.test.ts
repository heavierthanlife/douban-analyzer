import { describe, expect, it } from 'vitest';
import { fetchThreadWithRetry } from '../src/background/followup-fetch.js';

/**
 * 追问抓取的重试语义：
 * - 第一次抛错，第二次成功 → 要拿到楼层（网络抖一下不该让用户少一层上下文）
 * - 两次都失败 → 返回 null，交给调用方记 skipped
 * - 0 层不算成功（关闭/折叠的楼不要拼进提示词）
 */

function raw(floor: number): never {
  return { id: `c${floor}`, text: `第${floor}层正文` } as never;
}

const noSleep = { retryDelayMs: 0, sleep: async () => {} };

describe('追问抓取：重试一次', () => {
  it('第一次失败、第二次成功 → 正常返回', async () => {
    let calls = 0;
    const client = {
      getTopic: async () => ({ title: '闲聊楼' }) as never,
      allComments: async () => {
        calls += 1;
        if (calls === 1) throw new Error('网络抖动');
        return { comments: [raw(1), raw(2)], total: 2 } as never;
      },
    };
    const out = await fetchThreadWithRetry({ client, ...noSleep }, 't1');
    expect(calls).toBe(2);
    expect(out?.title).toBe('闲聊楼');
    expect(out?.comments).toHaveLength(2);
  });

  it('两次都失败 → null，不抛错给调用方', async () => {
    let calls = 0;
    const client = {
      getTopic: async () => {
        calls += 1;
        throw new Error('挂了');
      },
      allComments: async () => ({ comments: [raw(1)] }) as never,
    };
    const out = await fetchThreadWithRetry({ client, ...noSleep }, 't1');
    expect(calls).toBe(2);
    expect(out).toBeNull();
  });

  it('0 层不算成功，会重试一次，仍 0 层就返回 null', async () => {
    let calls = 0;
    const client = {
      getTopic: async () => ({ title: '空楼' }) as never,
      allComments: async () => {
        calls += 1;
        return { comments: [], total: 0 } as never;
      },
    };
    const out = await fetchThreadWithRetry({ client, ...noSleep }, 't1');
    expect(calls).toBe(2);
    expect(out).toBeNull();
  });

  it('第一次 0 层、第二次有楼层 → 用第二次的结果', async () => {
    let calls = 0;
    const client = {
      getTopic: async () => ({ title: '晚到的楼' }) as never,
      allComments: async () => {
        calls += 1;
        return calls === 1
          ? ({ comments: [], total: 0 } as never)
          : ({ comments: [raw(9)], total: 1 } as never);
      },
    };
    const out = await fetchThreadWithRetry({ client, ...noSleep }, 't1');
    expect(out?.comments).toHaveLength(1);
  });

  it('重试前确实等了一会儿（默认有延迟）', async () => {
    let slept = 0;
    const client = {
      getTopic: async () => ({ title: 'x' }) as never,
      allComments: async () => {
        throw new Error('boom');
      },
    };
    await fetchThreadWithRetry(
      {
        client,
        retryDelayMs: 10,
        sleep: async (ms) => {
          slept += ms;
        },
      },
      't1',
    );
    expect(slept).toBe(10);
  });
});
