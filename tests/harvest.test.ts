import { describe, expect, it } from 'vitest';
import { harvestGroup } from '../src/ui/panel/harvest.js';

interface FakeTopic {
  id: string;
  title: string;
  comments_count: number;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** 造一个假豆瓣：给定主题列表，按 start/count 分页返回评论 */
function fakeFetch(topics: FakeTopic[], commentCounts: Record<string, number>, failTopics: string[] = []) {
  const calls: string[] = [];
  const impl = (async (input: string | URL | Request) => {
    const url = String(input);
    calls.push(url);

    const topicList = url.match(/\/group\/(\d+)\/topics\?start=(\d+)&count=(\d+)/);
    if (topicList) {
      const start = Number(topicList[2]);
      const count = Number(topicList[3]);
      return jsonResponse({ topics: topics.slice(start, start + count), total: topics.length });
    }

    const comments = url.match(/\/group\/topic\/(\d+)\/comments\?start=(\d+)&count=(\d+)/);
    if (comments) {
      const id = comments[1] as string;
      const start = Number(comments[2]);
      const count = Number(comments[3]);
      if (failTopics.includes(id)) return jsonResponse({ msg: 'need_permission' }, 403);
      const total = commentCounts[id] ?? 0;
      const list = Array.from({ length: Math.max(0, Math.min(count, total - start)) }, (_, i) => ({
        id: `${id}-${start + i}`,
        text: `<p>第 ${start + i + 1} 层的正文，足够长</p>`,
        vote_count: i % 3,
        create_time: '2026-11-27 10:00:00',
        ip_location: '广东',
        author: { id: 'a', name: '用户甲' },
      }));
      return jsonResponse({ comments: list, total });
    }

    return jsonResponse({ msg: 'not found' }, 404);
  }) as unknown as typeof fetch;

  return { impl, calls };
}

const noSleepProgress = (): void => {};

describe('语料导出', () => {
  it('按标题过滤 + 楼层数下限筛选，并分页抓全', async () => {
    const topics: FakeTopic[] = [
      { id: '1', title: '我离不开音综闲聊楼', comments_count: 250 },
      { id: '2', title: '某个投票帖', comments_count: 999 },
      { id: '3', title: '备用闲聊楼', comments_count: 20 },
      { id: '4', title: '闲聊楼二号', comments_count: 120 },
    ];
    const { impl, calls } = fakeFetch(topics, { '1': 250, '4': 120 });

    const result = await harvestGroup({
      groupId: '728481',
      groupName: '我离不开音综',
      maxTopics: 5,
      titleFilter: '闲聊楼',
      onProgress: noSleepProgress,
      fetchImpl: impl,
    });

    const payload = JSON.parse(result.json) as { topics: { id: string; c: unknown[] }[] };
    // 只收了标题命中且 >=50 层的两个
    expect(payload.topics.map((t) => t.id)).toEqual(['1', '4']);
    expect(result.topics).toBe(2);
    expect(result.comments).toBe(370);
    // 分页：250 层要 3 页
    expect(calls.filter((c) => c.includes('/topic/1/comments')).length).toBe(3);
  });

  it('输出是紧凑结构（t/v/c/n/i）', async () => {
    // 楼层数下限是 50（太少没有统计意义），所以这里造 60 层
    const topics: FakeTopic[] = [{ id: '1', title: '闲聊楼', comments_count: 60 }];
    const { impl } = fakeFetch(topics, { '1': 60 });
    const result = await harvestGroup({
      groupId: '728481',
      groupName: 'G',
      maxTopics: 1,
      titleFilter: '闲聊楼',
      onProgress: noSleepProgress,
      fetchImpl: impl,
    });
    const payload = JSON.parse(result.json) as {
      topics: { c: Record<string, unknown>[] }[];
    };
    const first = payload.topics[0]?.c[0] as Record<string, unknown>;
    expect(Object.keys(first).sort()).toEqual(['c', 'i', 'n', 't', 'v']);
    // HTML 标签被剥掉
    expect(String(first['t'])).toBe('第 1 层的正文，足够长');
  });

  it('单个楼失败会跳过，不影响其它楼', async () => {
    const topics: FakeTopic[] = [
      { id: '1', title: '闲聊楼甲', comments_count: 60 },
      { id: '2', title: '闲聊楼乙', comments_count: 60 },
    ];
    const { impl } = fakeFetch(topics, { '1': 60, '2': 60 }, ['1']);
    const messages: string[] = [];
    const result = await harvestGroup({
      groupId: '728481',
      groupName: 'G',
      maxTopics: 2,
      titleFilter: '闲聊楼',
      onProgress: (m) => messages.push(m),
      fetchImpl: impl,
    });
    expect(result.topics).toBe(2);
    expect(result.comments).toBe(60); // 只成功了一个
    expect(messages.some((m) => m.includes('跳过'))).toBe(true);
  });

  it('没找到匹配帖子时明确报错', async () => {
    const { impl } = fakeFetch([{ id: '9', title: '别的楼', comments_count: 100 }], {});
    await expect(
      harvestGroup({
        groupId: '728481',
        groupName: 'G',
        maxTopics: 3,
        titleFilter: '闲聊楼',
        onProgress: noSleepProgress,
        fetchImpl: impl,
      }),
    ).rejects.toThrow(/没找到标题包含/);
  });

  it('数量上限生效', async () => {
    const topics = Array.from({ length: 10 }, (_, i) => ({
      id: String(i + 1),
      title: `闲聊楼${i}`,
      comments_count: 100,
    }));
    const counts = Object.fromEntries(topics.map((t) => [t.id, 100]));
    const { impl } = fakeFetch(topics, counts);
    const result = await harvestGroup({
      groupId: '728481',
      groupName: 'G',
      maxTopics: 3,
      titleFilter: '闲聊楼',
      onProgress: noSleepProgress,
      fetchImpl: impl,
    });
    expect(result.topics).toBe(3);
  });
});
