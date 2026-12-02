import { describe, expect, it } from 'vitest';
import { DoubanClient, DoubanError } from '../src/data/douban-client.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const noSleep = async (): Promise<void> => {};

describe('DoubanClient', () => {
  it('按 total 翻页，直到取完', async () => {
    const urls: string[] = [];
    const pages = [
      { total: 3, comments: [{ id: '1' }, { id: '2' }] },
      { total: 3, comments: [{ id: '3' }] },
    ];
    let i = 0;
    const client = new DoubanClient({
      sleep: noSleep,
      delayMs: 0,
      fetchImpl: async (url) => {
        urls.push(url);
        return jsonResponse(pages[i++] ?? { total: 3, comments: [] });
      },
    });

    const result = await client.allComments('123');
    expect(result.comments.map((c) => c.id)).toEqual(['1', '2', '3']);
    expect(result.pages).toBe(2);
    expect(urls[0]).toContain('start=0');
    expect(urls[1]).toContain('start=2');
  });

  it('越界返回空数组时正常结束', async () => {
    const client = new DoubanClient({
      sleep: noSleep,
      fetchImpl: async () => jsonResponse({ total: 500, comments: [] }),
    });
    const result = await client.allComments('123');
    expect(result.comments).toEqual([]);
    expect(result.total).toBe(500);
  });

  it('403 映射成 forbidden，并带可读提示', async () => {
    const client = new DoubanClient({
      sleep: noSleep,
      fetchImpl: async () => new Response('没有访问权限', { status: 403 }),
    });
    await expect(client.getTopic('1')).rejects.toMatchObject({
      name: 'DoubanError',
      code: 'forbidden',
    });
  });

  it('429 会退避重试，成功后返回', async () => {
    let call = 0;
    const client = new DoubanClient({
      sleep: noSleep,
      fetchImpl: async () => {
        call += 1;
        if (call === 1) return new Response('slow down', { status: 429 });
        return jsonResponse({ id: '1', title: 'T' });
      },
    });
    const topic = await client.getTopic('1');
    expect(topic.id).toBe('1');
    expect(call).toBe(2);
  });

  it('404 不重试，直接 not-found', async () => {
    let call = 0;
    const client = new DoubanClient({
      sleep: noSleep,
      fetchImpl: async () => {
        call += 1;
        return new Response('', { status: 404 });
      },
    });
    await expect(client.getTopic('1')).rejects.toBeInstanceOf(DoubanError);
    expect(call).toBe(1);
  });

  it('话题字段解析正确', async () => {
    const client = new DoubanClient({
      sleep: noSleep,
      fetchImpl: async () =>
        jsonResponse({
          id: '99',
          title: '标题',
          abstract: '摘要',
          create_time: '2026-11-25 18:49:12',
          comments_count: 705,
          read_count: 1234,
          like_count: 5,
          is_private: false,
          is_event: true,
          ip_location: '北京',
        }),
    });
    const topic = await client.getTopic('99');
    expect(topic.commentsCount).toBe(705);
    expect(topic.isEvent).toBe(true);
    expect(topic.readCount).toBe(1234);
  });
});


describe('请求超时（批量卡住的元凶）', () => {
  it('豆瓣一直不响应时，按 timeoutMs 抛 network 错误，而不是无限等待', async () => {
    const client = new DoubanClient({
      sleep: noSleep,
      delayMs: 0,
      timeoutMs: 40,
      maxRetries: 0,
      fetchImpl: () => new Promise<Response>(() => {}),
    });
    const started = Date.now();
    await expect(client.getTopic('1')).rejects.toMatchObject({ code: 'network' });
    await expect(client.getTopic('1')).rejects.toThrow(/超时/);
    expect(Date.now() - started).toBeLessThan(1500);
  });
});
