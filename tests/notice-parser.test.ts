import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  classifyNoticeKind,
  countNoticeNodes,
  parseDoumailFromDoc,
  parseDoumailUnread,
  parseMyDoulistsFromDoc,
  parseNotificationsFromDoc,
  parseTopicLink,
} from '../src/app/native-ui/notice-parser.js';

/** 与实测 DOM 完全一致的片段（2026-12，CDP 抓的登录态 /notification/） */
const NOTICE_HTML = `<!doctype html><html><body><div id="content">
  <div class="notification-list">
    <div id="reply_notify_15800567648" class="item-req ">
      <div class="content">
        你在小组讨论 <a href="https://www.douban.com/group/topic/508297693/?_spm_id=MTg5NzQzNjMz?start=0#6874719914" target="_blank">我离不开音综闲聊楼</a> 的回应有1次赞
      </div>
      <div class="ops"><a class="discard j a_discard_notify" name="15800567648">不再提醒</a></div>
    </div>
    <div id="reply_notify_15788672757" class="item-req ">
      <div class="content">
        你在小组讨论 <a href="https://www.douban.com/group/topic/508297693/?start=200#6870022207">我离不开音综闲聊楼</a> 的回应有2次赞
      </div>
      <div class="ops"><a class="discard j a_discard_notify" name="15788672757">不再提醒</a></div>
    </div>
    <div id="reply_notify_15600000001" class="item-req ">
      <div class="content">
        <a href="https://www.douban.com/people/neighbor/">邻居小王</a> 回复了你：<a href="https://www.douban.com/group/topic/509999999/?start=0#6888888888">好贴，顶一下</a>
      </div>
      <div class="ops"><a class="discard j a_discard_notify" name="15600000001">不再提醒</a></div>
    </div>
  </div>
</div></body></html>`;

const DOULIST_HTML = `<!doctype html><html><body><div id="content">
  <div class="doulist-list">
    <li>
      <div class="collect"><span class="collect-num">0人关注</span></div>
      <div class="doulist-cover"><a href="https://www.douban.com/doulist/20000001/" class="doulist-category-icon doulist-article"><img src="https://img3.doubanio.com/view/elanor_image/raw/public/7R7TU7SP.jpg"></a></div>
      <h3><a href="https://www.douban.com/doulist/20000001/">连续剧</a></h3>
      <div class="meta">2026-12-12 18:53:55&nbsp;更新 <span>· </span> 标记过0/3</div>
    </li>
    <li>
      <div class="collect"><span class="collect-num">2人关注</span></div>
      <div class="doulist-cover"><a href="https://www.douban.com/doulist/20000002/"><img src="https://img9.doubanio.com/x.jpg"></a></div>
      <h3><a href="https://www.douban.com/doulist/20000002/">挂件答题</a><span class="tag">私密</span></h3>
      <div class="meta">2026-12-12 12:56:38&nbsp;更新 <span>· </span> 标记过5/16</div>
    </li>
  </div>
</div></body></html>`;

function docOf(html: string, url = 'https://www.douban.com/notification/'): Document {
  return new JSDOM(html, { url }).window.document;
}

describe('帖子链接拆解（跳楼要用）', () => {
  it('从通知里的链接拆出 topicId 与楼层锚点 cid', () => {
    expect(
      parseTopicLink('https://www.douban.com/group/topic/508297693/?_spm_id=MTg5NzQzNjMz?start=200#6870022207'),
    ).toEqual({ topicId: '508297693', cid: '6870022207', start: 200, spmId: 'MTg5NzQzNjMz' });
    expect(parseTopicLink('/group/topic/509999999/?start=0#6888888888')).toEqual({
      topicId: '509999999',
      cid: '6888888888',
      start: 0,
    });
    expect(parseTopicLink('https://www.douban.com/group/topic/509999999/?start=100#comment-6888888888')).toEqual({
      topicId: '509999999',
      cid: '6888888888',
      start: 100,
    });
    expect(parseTopicLink('https://www.douban.com/group/topic/509999999/?_spm_id=abc&cid=6888888888')).toEqual({
      topicId: '509999999',
      cid: '6888888888',
      spmId: 'abc',
    });
    expect(parseTopicLink('https://www.douban.com/group/')).toEqual({});
  });
});

describe('通知类型判别', () => {
  it('「有 N 次赞」算获赞，「回复了 / 有了 N 条新的回应」算回复', () => {
    expect(classifyNoticeKind('你在小组讨论 闲聊楼 的回应有1次赞')).toBe('like');
    expect(classifyNoticeKind('小组讨论 我离不开音综闲聊楼 的评论有了1条新的回应')).toBe('reply');
    expect(classifyNoticeKind('邻居小王 回复了你：好贴')).toBe('reply');
    // 同时出现时按回复算
    expect(classifyNoticeKind('小王 回复了你，还赞了你的回应')).toBe('reply');
    expect(classifyNoticeKind('有人喜欢了你的回应')).toBe('like');
  });

  it('实测 /notification/ 里的新回应 DOM（无 .ops、URL 带双问号）也能归入回复并拆出 start', () => {
    const liveHtml = `<!doctype html><html><body><div class="notification-list">
      <div id="reply_notify_15803677008" class="item-req ">
        <div class="content">
          小组讨论 <a href="https://www.douban.com/group/topic/508297693/?_spm_id=MTg5NzQzNjMz?start=1000#6875990360" target="_blank">我离不开音综闲聊楼</a> 的评论有了1条新的回应
        </div>
      </div>
    </div></body></html>`;
    const list = parseNotificationsFromDoc(docOf(liveHtml), 'https://www.douban.com/notification/', { now: 1000 });
    expect(list).toHaveLength(1);
    expect(list[0]?.kind).toBe('reply');
    expect(list[0]?.topicId).toBe('508297693');
    expect(list[0]?.cid).toBe('6875990360');
    expect(list[0]?.floor).toBe(1000);
  });
});

describe('通知解析：真实结构', () => {
  const doc = docOf(NOTICE_HTML);

  it('三条都能读出来，id 取 reply_notify_ 后面的数字', () => {
    const list = parseNotificationsFromDoc(doc, 'https://www.douban.com/notification/', { now: 1000 });
    expect(list.map((n) => n.id)).toEqual(['15800567648', '15788672757', '15600000001']);
    expect(countNoticeNodes(doc)).toBe(3);
  });

  it('获赞条目带帖子标题与 cid；回复条目带作者名', () => {
    const list = parseNotificationsFromDoc(doc, 'https://www.douban.com/notification/', { now: 1000 });
    const like = list[0]!;
    expect(like.kind).toBe('like');
    expect(like.topicId).toBe('508297693');
    expect(like.cid).toBe('6874719914');
    expect(like.topicTitle).toBe('我离不开音综闲聊楼');
    expect(like.excerpt).toContain('的回应有1次赞');
    // 通知页没有时间字段：只记首次抓到的时刻
    expect(like.at).toBe(0);
    expect(like.discoveredAt).toBe(1000);

    const reply = list[2]!;
    expect(reply.kind).toBe('reply');
    expect(reply.actorName).toBe('邻居小王');
    expect(reply.actorId).toBe('neighbor');
    expect(reply.cid).toBe('6888888888');
  });

  it('可以只取某一类', () => {
    expect(parseNotificationsFromDoc(doc, undefined, { kind: 'like' })).toHaveLength(2);
    expect(parseNotificationsFromDoc(doc, undefined, { kind: 'reply' })).toHaveLength(1);
  });

  it('空列表（/reply_notify/ 那种「未收到新的回复提醒」）返回空数组而不是抛错', () => {
    const empty = docOf('<!doctype html><html><body><div class="notification-list"></div></body></html>');
    expect(parseNotificationsFromDoc(empty)).toEqual([]);
  });

  it('完全陌生的页面也不炸', () => {
    const weird = docOf('<!doctype html><html><body><div>hi</div></body></html>');
    expect(parseNotificationsFromDoc(weird)).toEqual([]);
  });
});

describe('我的豆列解析：真实结构', () => {
  const doc = docOf(DOULIST_HTML, 'https://www.douban.com/people/10000001/doulists/all');

  it('读出名字、id、关注数、更新时间、条目数', () => {
    const list = parseMyDoulistsFromDoc(doc, 'https://www.douban.com/people/10000001/doulists/all');
    expect(list).toHaveLength(2);
    expect(list[0]).toEqual({
      id: '20000001',
      name: '连续剧',
      url: 'https://www.douban.com/doulist/20000001/',
      followers: '0人关注',
      updatedAt: '2026-12-12 18:53:55',
      marked: 0,
      count: 3,
      cover: 'https://img3.doubanio.com/view/elanor_image/raw/public/7R7TU7SP.jpg',
    });
  });

  it('私密豆列带 private 标记', () => {
    const list = parseMyDoulistsFromDoc(doc, 'https://www.douban.com/people/10000001/doulists/all');
    expect(list[1]?.private).toBe(true);
    expect(list[0]?.private).toBeUndefined();
  });

  it('没有豆列时返回空数组（新号/被设置挡住都走这条）', () => {
    const empty = docOf('<!doctype html><html><body><div class="doulist-list"></div></body></html>');
    expect(parseMyDoulistsFromDoc(empty)).toEqual([]);
  });
});

/** 实测 /doumail/ 的真实结构（2026-12，登录态） */
const DOUMAIL_HTML = `<!doctype html><html><body><div id="content">
  <div class="doumail-toolbar"><div class="inbox-filter"><a class="label" href="/doumail/">我的豆邮</a><span>豆邮 (2未读)</span></div></div>
  <div class="doumail-list"><ul>
    <li>
      <div class="pic"><a href="https://www.douban.com/people/140152931/"><img src="https://img3.doubanio.com/icon/u140152931-28.webp"></a></div>
      <div class="title">
        <div class="sender"><span class="time">2026-06-10</span><span class="from">仿身泪滴</span></div>
        <p><a href="https://www.douban.com/doumail/140152931/" class="url">加绿泡了~</a></p>
      </div>
      <div class="select"><input type="checkbox" name="mc_140152931" value="140152931"></div>
      <div class="operations"><a class="post_link report" href="javascript:;">投诉</a></div>
    </li>
    <li>
      <div class="pic"><a href="https://www.douban.com/people/999/"><img src="https://img3.doubanio.com/icon/u999-1.webp"></a></div>
      <div class="title">
        <div class="sender"><span class="time">2025-12-04</span><span class="from">Sijie</span></div>
        <p><a href="https://www.douban.com/doumail/999/" class="url">刚看见[喜极而泣]</a></p>
      </div>
    </li>
  </ul></div>
</div></body></html>`;

describe('私信列表解析：真实结构', () => {
  const doc = docOf(DOUMAIL_HTML, 'https://www.douban.com/doumail/');

  it('读出会话对象、昵称、时间、摘要与链接', () => {
    const list = parseDoumailFromDoc(doc, 'https://www.douban.com/doumail/');
    expect(list).toHaveLength(2);
    expect(list[0]).toMatchObject({
      id: '140152931',
      name: '仿身泪滴',
      createdAt: '2026-06-10',
      excerpt: '加绿泡了~',
      url: 'https://www.douban.com/doumail/140152931/',
    });
    expect(list[0]?.avatar).toContain('u140152931');
    // 日期能转成时间戳，用于排序与清理
    expect(list[0]?.at).toBeGreaterThan(0);
  });

  it('未读数从「豆邮 (N未读)」解析', () => {
    expect(parseDoumailUnread(doc)).toBe(2);
    const empty = docOf('<!doctype html><html><body>豆邮 (0未读)</body></html>');
    expect(parseDoumailUnread(empty)).toBe(0);
  });
});
