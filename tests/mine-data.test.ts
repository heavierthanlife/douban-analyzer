import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  MINE_CACHE_KEEP_MIN,
  MINE_CACHE_MAX,
  buildMineJson,
  buildMineMarkdown,
  isMineCacheStale,
  mergeMineItems,
  mineExportFilename,
  pruneMineItems,
  readMineCache,
  writeMineCache,
  type NoticeEntry,
} from '../src/app/native-ui/mine-data.js';

const origWindow = globalThis.window;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
});

function boot(): JSDOM {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/notice/' });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  return dom;
}

describe('「我的」缓存清理：≤50 永不删', () => {  it('不超过保底数量时，一条都不删（哪怕已经超过 max 的旧条目也没关系）', () => {
    const items = Array.from({ length: MINE_CACHE_KEEP_MIN }, (_, i) => ({ id: String(i), at: i }));
    const kept = pruneMineItems(items, (x) => x.at);
    expect(kept).toHaveLength(MINE_CACHE_KEEP_MIN);
    expect(kept.map((x) => x.id)).toEqual(items.map((x) => x.id));
  });

  it('超过保底但没到上限也不动', () => {
    const items = Array.from({ length: MINE_CACHE_KEEP_MIN + 20 }, (_, i) => ({ id: String(i), at: i }));
    expect(pruneMineItems(items, (x) => x.at)).toHaveLength(MINE_CACHE_KEEP_MIN + 20);
  });

  it('超过上限时按时间从旧删到上限，且永远不会低于保底', () => {
    const items = Array.from({ length: MINE_CACHE_MAX + 30 }, (_, i) => ({ id: String(i), at: i }));
    const kept = pruneMineItems(items, (x) => x.at);
    expect(kept).toHaveLength(MINE_CACHE_MAX);
    // 留下的都是较新的（时间最大的那些）
    expect(Math.min(...kept.map((x) => x.at))).toBe(30);
  });
});

describe('合并：新数据优先，旧历史不丢', () => {
  const of = (x: { at: number }) => x.at;

  it('同 id 用新的；新没有的旧条目保留；结果按时间新→旧', () => {
    const prev = [
      { id: 'a', at: 100, text: 'old' },
      { id: 'b', at: 200, text: 'keep' },
    ];
    const fresh = [
      { id: 'a', at: 300, text: 'new' },
      { id: 'c', at: 400, text: 'brand' },
    ];
    const merged = mergeMineItems(prev, fresh, of);
    expect(merged.map((x) => x.id)).toEqual(['c', 'a', 'b']);
    expect(merged.find((x) => x.id === 'a')?.text).toBe('new');
  });
});

describe('缓存读写与过期', () => {
  it('写完能读回；坏数据当没有', () => {
    const dom = boot();
    const cache = writeMineCache('k', [{ id: '1', at: 1 }], 1000);
    expect(cache.updatedAt).toBe(1000);
    expect(readMineCache<{ id: string; at: number }>('k')?.items).toHaveLength(1);
    dom.window.localStorage.setItem('k', '{broken');
    expect(readMineCache('k')).toBeNull();
  });

  it('超过 7 天算过期', () => {
    const dom = boot();
    writeMineCache('k2', [], 1000);
    expect(isMineCacheStale(readMineCache('k2'), 1000 + 86_400_000)).toBe(false);
    expect(isMineCacheStale(readMineCache('k2'), 1000 + 8 * 86_400_000)).toBe(true);
    expect(isMineCacheStale(null)).toBe(true);
    void dom;
  });
});

describe('导出：JSON + Markdown 都要可读', () => {
  const like: NoticeEntry = {
    id: 'n1',
    kind: 'like',
    actorName: '甲',
    actionText: '赞了你的回复',
    excerpt: '这条回复',
    topicId: '508297693',
    topicTitle: '闲聊楼',
    floor: 42,
    at: new Date(2026, 11, 13, 21, 30).getTime(),
  };
  const reply: NoticeEntry = {
    id: 'n2',
    kind: 'reply',
    actorName: '乙',
    actionText: '回复了你',
    excerpt: '',
    at: 0,
    createdAt: '2 小时前',
  };

  it('Markdown 里三段齐全，带私密标记与楼层', () => {
    const md = buildMineMarkdown(
      {
        doulists: [{ id: '555', name: '看剧记录', private: true, count: 12, url: 'https://www.douban.com/doulist/555/' }],
        likes: [like],
        replies: [reply],
      },
      new Date(2026, 11, 13, 22, 30).getTime(),
    );
    expect(md).toContain('## 我的豆列（1）');
    expect(md).toContain('🔒私密');
    expect(md).toContain('12 条');
    expect(md).toContain('赞了你的回复');
    expect(md).toContain('#42 层');
    expect(md).toContain('2 小时前');
    expect(md).toContain('## 收到回复（1）');
  });

  it('JSON 结构稳定，空列表也是空数组', () => {
    const json = JSON.parse(buildMineJson({ doulists: [], likes: [like], replies: [] }, 1)) as Record<string, unknown>;
    expect(json['doulists']).toEqual([]);
    expect(json['replies']).toEqual([]);
    expect((json['likes'] as unknown[]).length).toBe(1);
    expect(json['exportedAt']).toBe(1);
  });

  it('文件名带时间戳', () => {
    expect(mineExportFilename('md', new Date(2026, 11, 13, 22, 30).getTime())).toBe('我的-豆瓣-20261213-2230.md');
    expect(mineExportFilename('json', new Date(2026, 0, 5, 9, 7).getTime())).toBe('我的-豆瓣-20260105-0907.json');
  });
});
