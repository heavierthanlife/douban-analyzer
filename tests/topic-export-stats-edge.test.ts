import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  HOT_LIKE_MIN,
  computeTopicInsights,
  parseDoubanCreatedAt,
  stripHtmlTags,
} from '../src/app/native-ui/topic-stats.js';
import { exportTopicHtml, exportTopicMarkdown } from '../src/app/native-ui/topic-export.js';
import { parseCommentsFromDoc } from '../src/app/native-ui/topic-parser.js';
import type { ParsedTopicComment, ParsedTopicPost } from '../src/app/native-ui/topic-parser.js';

function makePost(patch: Partial<ParsedTopicPost> = {}): ParsedTopicPost {
  return {
    topicId: '1001',
    url: 'https://www.douban.com/group/topic/1001/',
    title: '测试帖子',
    authorName: '楼主',
    authorId: 'op1',
    authorAvatar: '',
    createTime: '2025-12-31 23:00:00',
    ipLocation: '上海',
    contentHtml: '<p>主楼</p>',
    images: [],
    likeCount: 0,
    isLiked: false,
    collectCount: 0,
    isCollected: false,
    groupName: '测试小组',
    groupUrl: 'https://www.douban.com/group/1/',
    ck: 'ck',
    replyAction: '',
    hasCaptcha: false,
    canReply: true,
    captchaImage: '',
    captchaId: '',
    ...patch,
  };
}

function makeComment(patch: Partial<ParsedTopicComment> = {}): ParsedTopicComment {
  return {
    cid: 'c1',
    floor: 1,
    authorName: '用户甲',
    authorId: 'u1',
    authorAvatar: '',
    isOp: false,
    createdAt: '2025-12-31 23:30:00',
    ipLocation: '北京',
    contentHtml: '<p>正文</p>',
    images: [],
    likes: 0,
    isLiked: false,
    quoteAuthor: '',
    quoteText: '',
    ...patch,
  };
}

describe('离线导出与统计边界打磨', () => {
  it('stripHtmlTags 保留段落/换行，同时折叠行内空白', () => {
    expect(stripHtmlTags('<p>第一段</p><p>第二段</p><br>第三段')).toBe('第一段\n第二段\n\n第三段');
    expect(stripHtmlTags('<p>你好   世界&nbsp;！</p>')).toBe('你好 世界 ！');
    expect(stripHtmlTags('<div>a</div><div>b</div>')).toBe('a\nb');
  });

  it('Markdown 导出保留段落换行，并转义评论里伪装成文本的 HTML 标签', () => {
    const post = makePost({
      title: '标题<img src=x onerror=alert(1)>',
      authorName: '楼主<b>甲</b>',
      contentHtml: '<p>第一段</p><p>第二段 &lt;script&gt;alert(1)&lt;/script&gt;</p>',
      images: ['javascript:alert(1)', 'https://img9.doubanio.com/op.jpg'],
    });
    const comments = [
      makeComment({
        cid: 'c1',
        contentHtml: '<p>甲 &lt;img src=x onerror=alert(1)&gt;</p><p>第二段</p>',
        quoteAuthor: '<b>乙</b>',
        quoteText: '<script>alert(2)</script>',
        images: ['data:text/html;base64,PHNjcmlwdD4=', 'https://img9.doubanio.com/c1.jpg'],
      }),
    ];

    const md = exportTopicMarkdown(post, comments, { loadedPages: 1, totalPages: 1 });
    expect(md).toContain('# 标题&lt;img src=x onerror=alert(1)&gt;');
    expect(md).not.toContain('# 标题<img');
    expect(md).toContain('第一段\n第二段');
    expect(md).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(md).not.toContain('<script>');
    expect(md).not.toContain('<img src=x');
    expect(md).toContain('> 引用 &lt;b&gt;乙&lt;/b&gt;：&lt;script&gt;alert(2)&lt;/script&gt;');
    expect(md).toContain('![主楼配图1](https://img9.doubanio.com/op.jpg)');
    expect(md).toContain('![#1配图1](https://img9.doubanio.com/c1.jpg)');
    expect(md).not.toContain('javascript:');
    expect(md).not.toContain('data:text/html');
  });

  it('离线 HTML 导出真正输出 <br> 换行，且不把危险协议图片包成可点击链接', () => {
    const post = makePost({
      contentHtml: '<p>第一段</p><p>第二段 &lt;script&gt;alert(1)&lt;/script&gt;</p>',
      images: ['javascript:alert(1)', 'https://img9.doubanio.com/op.jpg'],
    });
    const comments = [
      makeComment({
        contentHtml: '<p>甲 &lt;img src=x onerror=alert(1)&gt;</p><p>第二段</p>',
        images: ['data:text/html;base64,PHNjcmlwdD4=', 'https://img9.doubanio.com/c1.jpg'],
      }),
    ];

    const html = exportTopicHtml(post, comments, { loadedPages: 1, totalPages: 1 });
    expect(html).toContain('第一段<br>第二段');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('alert(1)</script>');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('data:text/html');
    expect(html).toContain('https://img9.doubanio.com/op.jpg');
    expect(html).toContain('https://img9.doubanio.com/c1.jpg');
  });

  it('解析评论图片时丢弃 javascript:/data:text/html，表情图不进图墙但正常渲染', () => {
    const dom = new JSDOM(
      `<!doctype html><html><body><div id="comments">
        <div class="comment-item" data-cid="c1">
          <div class="reply-doc">
            <h4><a href="/people/u1/">用户甲</a><span class="pubtime">2026-01-01 00:10 北京</span></h4>
            <p class="reply-content">
              看图
              <img src="javascript:alert(1)" />
              <img src="data:text/html;base64,PHNjcmlwdD4=" />
              <img src="https://img9.doubanio.com/icon/emoji1.png" />
              <img src="https://img9.doubanio.com/view/photo/real.jpg" />
            </p>
          </div>
        </div>
      </div></body></html>`,
      { url: 'https://www.douban.com/group/topic/1001/' },
    );
    const comments = parseCommentsFromDoc(dom.window.document, 0, 'op1', '楼主', 'https://www.douban.com/group/topic/1001/');
    expect(comments).toHaveLength(1);
    expect(comments[0]?.images).toEqual(['https://img9.doubanio.com/view/photo/real.jpg']);
    expect(comments[0]?.contentHtml).not.toContain('javascript:');
    expect(comments[0]?.contentHtml).not.toContain('data:text/html');
    expect(comments[0]?.contentHtml).toContain('https://img9.doubanio.com/icon/emoji1.png');
    expect(comments[0]?.contentHtml).toContain('https://img9.doubanio.com/view/photo/real.jpg');
  });

  it('跨年帖的无年份评论按帖子时间顺延年份，时间跨度与热度桶排序正确', () => {
    const post = makePost({ createTime: '2025-12-31 23:00:00' });
    const comments = [
      makeComment({ cid: 'a', floor: 1, createdAt: '12-31 23:30', contentHtml: '<p>a</p>' }),
      makeComment({ cid: 'b', floor: 2, createdAt: '01-01 00:10', contentHtml: '<p>b</p>' }),
    ];
    const ins = computeTopicInsights(post, comments, { loadedPages: 1, totalPages: 1 });
    expect(ins.spanLabel).toContain('分钟');
    expect(ins.heatGranularity).toBe('hour');
    expect(ins.heatBuckets.map((b) => b.label)).toEqual(['2025-12-31 23:00', '2026-01-01 00:00']);
    expect(ins.firstTime).toBe('12-31 23:30');
    expect(ins.lastTime).toBe('01-01 00:10');

    // 无年份日期本身仍按传入 fallbackYear 解析；notBefore 只在明显早于帖子时间时顺延一年
    const before = Date.UTC(2025, 11, 31, 23, 0);
    expect(parseDoubanCreatedAt('01-01 00:10', 2025, before)).toBe(new Date(2026, 0, 1, 0, 10).getTime());
    expect(parseDoubanCreatedAt('12-31 23:30', 2025, before)).toBe(new Date(2025, 11, 31, 23, 30).getTime());
  });

  it('跨多天且跨年的帖按天热度桶也按真实时间排序并带年份', () => {
    const post = makePost({ createTime: '2025-12-28 09:00:00' });
    const comments = [
      makeComment({ cid: 'a', floor: 1, createdAt: '2025-12-28 10:00:00' }),
      makeComment({ cid: 'b', floor: 2, createdAt: '01-05 10:00' }),
    ];
    const ins = computeTopicInsights(post, comments, { loadedPages: 1, totalPages: 1 });
    expect(ins.heatGranularity).toBe('day');
    expect(ins.heatBuckets.map((b) => b.label)).toEqual(['2025-12-28', '2026-01-05']);
  });

  it('「高赞」口径统一：统计与离线导出都以 ≥1 赞为准', () => {
    expect(HOT_LIKE_MIN).toBe(1);
    const post = makePost();
    const comments = [
      makeComment({ cid: 'a', floor: 1, likes: 0 }),
      makeComment({ cid: 'b', floor: 2, likes: 1 }),
    ];
    const ins = computeTopicInsights(post, comments, { loadedPages: 1, totalPages: 1 });
    expect(ins.hotFloors).toBe(1);
    const html = exportTopicHtml(post, comments, { loadedPages: 1, totalPages: 1 });
    expect(html).toContain('||0)<1)ok=false');
  });
});
