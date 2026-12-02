import { describe, expect, it } from 'vitest';
import { legacyToRaw, parseLegacyHtml } from '../src/data/legacy-html.js';
import { DoubanClient } from '../src/data/douban-client.js';

const SAMPLE = `
<ul class="topic-reply">
  <li class="comment-item" data-cid="1">
    <div class="comment-item">
      <div class="comment"><h4><a href="https://www.douban.com/people/aaa/">小明</a></h4>
        <p>这是一条正常的评论，内容足够长。</p>
      </div>
      <p class="comment-info"><span class="comment-time">2026-11-25 19:02:11</span>
        <span class="likes">赞 (12)</span></p>
    </div>
  </li>
  <li class="comment-item">
    <div class="comment"><h4><a href="https://www.douban.com/people/bbb/">小红</a></h4>
      <p>第二条评论，也挺长的内容。</p>
    </div>
    <p class="comment-info"><span class="comment-time">2026-11-25 19:05:00</span></p>
  </li>
</ul>`;

describe('旧 HTML 降级解析', () => {
  it('能抽出作者、正文、赞数、时间', () => {
    const list = parseLegacyHtml(SAMPLE);
    expect(list.length).toBeGreaterThanOrEqual(2);
    const first = list[0];
    expect(first?.authorName).toBe('小明');
    expect(first?.likes).toBe(12);
    expect(first?.text).toContain('正常的评论');
    expect(list[1]?.authorName).toBe('小红');
    expect(list[1]?.likes).toBe(0);
  });

  it('合成 id 后能直接喂给管线', () => {
    const raw = legacyToRaw(parseLegacyHtml(SAMPLE));
    expect(raw.every((c) => c.id.startsWith('html-'))).toBe(true);
    expect(new Set(raw.map((c) => c.id)).size).toBe(raw.length);
    expect(raw[0]?.author?.name).toBe('小明');
  });

  it('坏 HTML 不会抛错', () => {
    expect(parseLegacyHtml('')).toEqual([]);
    expect(parseLegacyHtml('<li class="comment-item">没闭合')).toBeInstanceOf(Array);
  });

  it('JSON 接口解析失败时会自动降级（403 时不会）', async () => {
    let calls = 0;
    const client = new DoubanClient({
      sleep: async () => {},
      delayMs: 0,
      fetchImpl: async (url) => {
        calls += 1;
        if (url.includes('/rexxar/')) {
          // 接口返回登录页：不是 JSON
          return new Response('<html>登录</html>', { status: 200 });
        }
        return new Response(SAMPLE, { status: 200 });
      },
    });
    const result = await client.allComments('123');
    expect(result.comments.length).toBeGreaterThanOrEqual(2);
    expect(result.comments[0]?.id).toContain('html-');
    expect(calls).toBeGreaterThan(1);
  });
});
