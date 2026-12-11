import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  cachedCommentsInOrder,
  cachedPageStarts,
  clearTopicCache,
  isThreadFullyCached,
  pruneTopicCache,
  readCachedTopic,
  setTopicCacheStorage,
  topicCacheStats,
  writeCachedReadFloor,
  writeCachedTopicPage,
  type CacheStorage,
} from '../src/app/native-ui/topic-cache.js';
import { parseTopicFromDoc, readTopicPagination } from '../src/app/native-ui/topic-parser.js';
import type { ParsedTopicComment } from '../src/app/native-ui/topic-parser.js';

function memStorage(): CacheStorage & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

function comment(floor: number, text = `第 ${floor} 层`): ParsedTopicComment {
  return {
    cid: `c${floor}`,
    floor,
    authorName: `用户${floor}`,
    authorId: `u${floor}`,
    authorAvatar: '',
    isOp: false,
    createdAt: '2026-12-11 10:00',
    ipLocation: '上海',
    contentHtml: `<p>${text}</p>`,
    images: [],
    likes: 0,
    isLiked: false,
    quoteAuthor: '',
    quoteText: '',
  };
}

function page(start: number, count = 3): ParsedTopicComment[] {
  return Array.from({ length: count }, (_, i) => comment(start + i + 1));
}

const META = { topicId: 't1', url: 'https://www.douban.com/group/topic/t1/', title: '测试楼', pageSize: 3 };

beforeEach(() => {
  setTopicCacheStorage(memStorage());
});

afterEach(() => {
  setTopicCacheStorage(null);
});

describe('帖子分页缓存：无缝上下刷与「回到上次楼层」', () => {
  it('按页写入 / 读回，重复写同一页以最新为准，楼层不重复', () => {
    writeCachedTopicPage({ ...META, totalPages: 3, start: 0, comments: page(0) });
    writeCachedTopicPage({ ...META, totalPages: 3, start: 3, comments: page(3) });
    expect(cachedPageStarts(readCachedTopic('t1'))).toEqual([0, 3]);

    // 同一页重新抓到时覆盖
    writeCachedTopicPage({ ...META, totalPages: 3, start: 0, comments: page(0, 5) });
    const cached = readCachedTopic('t1')!;
    expect(cached.pages['0']?.comments).toHaveLength(5);
    // 首页重抓后覆盖了 4/5 层，跨页重复的 cid 只留一份
    expect(cachedCommentsInOrder(cached).map((c) => c.floor)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('只有 0..最后一页连续齐全才算「整座楼已缓存」，缺页不冒充完整', () => {
    writeCachedTopicPage({ ...META, totalPages: 3, start: 0, comments: page(0) });
    writeCachedTopicPage({ ...META, totalPages: 3, start: 6, comments: page(6) });
    expect(isThreadFullyCached(readCachedTopic('t1'))).toBe(false);
    expect(cachedPageStarts(readCachedTopic('t1'))).toEqual([0, 6]);

    writeCachedTopicPage({ ...META, totalPages: 3, start: 3, comments: page(3) });
    expect(isThreadFullyCached(readCachedTopic('t1'))).toBe(true);
  });

  it('阅读楼层单独记录，重新进入时可跳回；坏数据一律当没有', () => {
    writeCachedTopicPage({ ...META, totalPages: 2, start: 0, comments: page(0) });
    writeCachedReadFloor('t1', 42, 1000);
    const cached = readCachedTopic('t1')!;
    expect(cached.readFloor).toBe(42);
    expect(cached.readAt).toBe(1000);

    // 结构不对的旧缓存要被安全丢掉，而不是把半截数据塞进渲染
    const store = memStorage();
    store.setItem('da_topic_cache_v1:bad', '{"topicId":"bad","pages":{"0":{"start":0,"comments":[{"cid":"","floor":0}]}}}');
    setTopicCacheStorage(store);
    expect(readCachedTopic('bad')?.pages ?? {}).toEqual({});
    expect(readCachedTopic('missing')).toBeNull();
  });

  it('超过总量上限时按最久未用淘汰，刚写入的楼永远保留', () => {
    const store = memStorage();
    setTopicCacheStorage(store);
    const big = Array.from({ length: 60 }, (_, i) => comment(i + 1, 'x'.repeat(400)));

    writeCachedTopicPage({ ...META, topicId: 'old', totalPages: 1, start: 0, comments: big, at: 1 });
    writeCachedTopicPage({ ...META, topicId: 'mid', totalPages: 1, start: 0, comments: big, at: 2 });
    writeCachedTopicPage({ ...META, topicId: 'new', totalPages: 1, start: 0, comments: big, at: 3 });
    expect(topicCacheStats().topics).toBe(3);

    // 上限压到只装得下一页：保留 keepTopicId，其余按 updatedAt 从旧到新丢
    pruneTopicCache('new', 1);
    expect(readCachedTopic('new')).not.toBeNull();
    expect(readCachedTopic('old')).toBeNull();
  });

  it('写入超过配额不抛异常，只丢缓存不丢功能', () => {
    const failing: CacheStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => undefined,
    };
    setTopicCacheStorage(failing);
    expect(() =>
      writeCachedTopicPage({ ...META, totalPages: 1, start: 0, comments: page(0) }),
    ).not.toThrow();
    expect(readCachedTopic('t1')).toBeNull();

    clearTopicCache();
    expect(topicCacheStats().topics).toBe(0);
  });
});

describe('分页信息解析：每页层数与前后页地址', () => {
  it('帖子用 100 层步长，从后页/前页链接推出 pageSize 与上下页', () => {
    const dom = new JSDOM(`<div class="paginator">
      <span class="prev"><a href="?start=0">前页</a></span>
      <a href="?start=0">1</a>
      <span class="thispage" data-total-page="5">2</span>
      <a href="?start=200">3</a>
      <span class="next"><a href="?start=200">后页</a></span>
    </div>`);
    const pag = readTopicPagination(dom.window.document, 'https://www.douban.com/group/topic/9/?start=100');
    expect(pag.pageStart).toBe(100);
    expect(pag.pageSize).toBe(100);
    expect(pag.totalPages).toBe(5);
    expect(pag.currentPage).toBe(2);
    expect(pag.nextPageUrl).toBe('https://www.douban.com/group/topic/9/?start=200');
    expect(pag.prevPageUrl).toBe('https://www.douban.com/group/topic/9/?start=0');
  });

  it('parseTopicFromDoc 把 pageStart / pageSize / prevPageUrl 一起带出来', () => {
    const dom = new JSDOM(
      `<html><body><h1>楼</h1>
        <ul id="comments">
          <li class="comment-item" data-cid="c201"><div class="reply-doc"><h4><a href="/people/a/">甲</a><span class="pubtime">2026-12-11 10:00</span></h4><p class="reply-content">正文</p></div></li>
        </ul>
        <div class="paginator">
          <span class="prev"><a href="?start=100">前页</a></span>
          <span class="thispage" data-total-page="4">3</span>
          <span class="next"><a href="?start=300">后页</a></span>
        </div>
        <form name="comment_form" action="/group/topic/9/add_comment"><input type="hidden" name="ck" value="k"></form>
      </body></html>`,
      { url: 'https://www.douban.com/group/topic/9/?start=200' },
    );
    const parsed = parseTopicFromDoc(dom.window.document, 'https://www.douban.com/group/topic/9/?start=200')!;
    expect(parsed.pageStart).toBe(200);
    expect(parsed.pageSize).toBe(100);
    expect(parsed.prevPageUrl).toBe('https://www.douban.com/group/topic/9/?start=100');
    expect(parsed.comments[0]?.floor).toBe(201);
    expect(parsed.post.canReply).toBe(true);
  });
});
