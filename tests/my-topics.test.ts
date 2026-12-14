/**
 * 「我发起的 / 我回复过的」列表（实测 2026-12，登录态）：
 *   table.olt > tr > td.title a[href=/group/topic/<id>/] + td.td-reply + td.td-time + td.td-group
 */
import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { isMyTopicsUrl, myTopicsKindOf, parseMyTopicsFromDoc } from '../src/app/native-ui/my-topics-parser.js';

const HTML = `<!doctype html><html><body><div id="content"><div class="article">
  <table class="olt">
    <tr class="th"><th>标题</th><th>回复</th><th>时间</th><th>小组</th></tr>
    <tr>
      <td class="title"><a href="https://www.douban.com/group/topic/300273307/">部分华语歌手三大音乐平台粉丝增量统计</a></td>
      <td class="td-reply">40回复</td>
      <td class="td-time">2023-12-21</td>
      <td class="td-group"><a href="https://www.douban.com/group/728481/">我离不开音综</a></td>
    </tr>
    <tr>
      <td class="title"><a href="/group/topic/300359630/">部分华语歌手23.12.31四大音乐平台粉丝数统计</a></td>
      <td class="td-reply">2回复</td>
      <td class="td-time">2024-12-14</td>
      <td class="td-group"><a href="/group/728481/">我离不开音综</a></td>
    </tr>
  </table>
</div></div></body></html>`;

describe('我的帖子列表', () => {
  it('URL 识别：只认 /group/people/<uid>/publish|reply', () => {
    expect(isMyTopicsUrl('https://www.douban.com/group/people/40093889/publish')).toBe(true);
    expect(isMyTopicsUrl('https://www.douban.com/group/people/40093889/reply')).toBe(true);
    expect(isMyTopicsUrl('https://www.douban.com/group/people/40093889/')).toBe(false);
    expect(isMyTopicsUrl('https://www.douban.com/group/topic/1/')).toBe(false);
    expect(myTopicsKindOf('https://www.douban.com/group/people/1/publish')).toBe('publish');
    expect(myTopicsKindOf('https://www.douban.com/group/people/1/reply')).toBe('reply');
    expect(myTopicsKindOf('https://www.douban.com/group/people/1/')).toBeNull();
  });

  it('解析标题 / 回复数 / 时间 / 组名，相对链接补全', () => {
    const dom = new JSDOM(HTML, { url: 'https://www.douban.com/group/people/40093889/publish' });
    const list = parseMyTopicsFromDoc(dom.window.document, 'https://www.douban.com/group/people/40093889/publish');
    expect(list).toHaveLength(2);
    expect(list[0]).toMatchObject({
      topicId: '300273307',
      title: '部分华语歌手三大音乐平台粉丝增量统计',
      replies: 40,
      lastReply: '2023-12-21',
      groupName: '我离不开音综',
    });
    expect(list[1]?.url).toBe('https://www.douban.com/group/topic/300359630/');
    expect(list[1]?.replies).toBe(2);
  });

  it('空页面返回空数组', () => {
    const dom = new JSDOM('<!doctype html><html><body><table class="olt"></table></body></html>');
    expect(parseMyTopicsFromDoc(dom.window.document)).toEqual([]);
  });
});
