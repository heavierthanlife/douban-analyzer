/**
 * 豆列内页：只读套壳（头部 + 条目列表），管理动作留给原网页。
 * 结构来自实测（2026-12，登录态 /doulist/<id>/）。
 */
import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { installNativeViews } from '../src/app/native-ui/native-views.js';
import { isDoulistDetailUrl, parseDoulistDetail } from '../src/app/native-ui/doulist-parser.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
});

const DOULIST_HTML = `<!doctype html><html><head><title>连续剧</title></head><body><div id="content">
  <div class="article">
    <div id="doulist-info" class="mod">
      <div class="doulist-cover"><img src="https://img3.doubanio.com/cover.jpg"></div>
      <div class="hd">
        <a href="https://www.douban.com/people/40093889/" class="avatar"><img src="https://img3.doubanio.com/icon/u40093889-7.webp"></a>
        <div class="meta">来自: <a href="https://www.douban.com/people/40093889/">收废废旧核潜艇 (Antarctica)</a>
          <span class="time"> 2024-04-03 14:52:52创建 &nbsp;&nbsp;2026-12-13 23:53:31更新 </span>
        </div>
      </div>
      <div class="bd"></div>
    </div>
    <div class="doulist-panel"><span>全部(3)</span></div>
    <div class="bd doulist-note">
      <div class="doulist-add-btn"><a href="javascript:void(0)" data-id="300273307" data-url="https://www.douban.com/group/topic/300273307/">添加到豆列</a></div>
      <div class="source">来自：豆瓣小组</div>
      <div class="meta"><a href="https://www.douban.com/people/271001600/">Themis_慕</a></div>
      <div class="title"><a href="https://www.douban.com/group/topic/300273307/">部分华语歌手三大音乐平台粉丝增量统计</a></div>
      <div class="pic"><div class="pic-wrap"><a href="https://www.douban.com/group/topic/300273307/"><img src="https://img3.doubanio.com/p638015752.webp"></a></div></div>
      <div class="abstract">写在前面，本统计的对比数用的是本组麦麦之前发的数据，所以只对比了有数据的歌手。</div>
    </div>
    <div class="bd doulist-note">
      <div class="source">来自：豆瓣小组</div>
      <div class="meta"><a href="https://www.douban.com/people/9/">路人甲</a></div>
      <div class="title"><a href="https://www.douban.com/group/topic/300359630/">部分华语歌手23.12.31四大音乐平台粉丝数统计</a></div>
      <div class="abstract">Q1 的数据更新啦！</div>
    </div>
  </div>
</div></body></html>`;

function boot(html: string, url: string): { dom: JSDOM; shadow: ShadowRoot; opened: string[] } {
  const dom = new JSDOM(html, { url });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
  const opened: string[] = [];
  (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
    getNativeUiMode: () => true,
    openInApp: (u: string) => opened.push(u),
  };
  installNativeViews();
  return { dom, shadow: dom.window.document.getElementById('da-native-root')!.shadowRoot!, opened };
}

describe('豆列内页 URL 识别', () => {
  it('只认 /doulist/<数字>/，不认广场和我的豆列列表', () => {
    expect(isDoulistDetailUrl('https://www.douban.com/doulist/158310556/')).toBe(true);
    expect(isDoulistDetailUrl('https://www.douban.com/doulist/158310556')).toBe(true);
    expect(isDoulistDetailUrl('https://www.douban.com/doulist/')).toBe(false);
    expect(isDoulistDetailUrl('https://www.douban.com/people/40093889/doulists/all')).toBe(false);
    expect(isDoulistDetailUrl('https://example.com/doulist/1/')).toBe(false);
  });
});

describe('豆列内页解析', () => {
  const dom = new JSDOM(DOULIST_HTML, { url: 'https://www.douban.com/doulist/158310556/' });
  const detail = parseDoulistDetail(dom.window.document, 'https://www.douban.com/doulist/158310556/')!;

  it('头部：标题 / 封面 / 作者 / 创建与更新时间 / 总数', () => {
    expect(detail.id).toBe('158310556');
    expect(detail.title).toBe('连续剧');
    expect(detail.cover).toContain('cover.jpg');
    expect(detail.authorName).toContain('收废废旧核潜艇');
    expect(detail.authorId).toBe('40093889');
    expect(detail.createdText).toBe('2024-04-03 14:52:52');
    expect(detail.updatedText).toBe('2026-12-13 23:53:31');
    expect(detail.total).toBe(3);
  });

  it('条目：标题 / 链接 / 来源 / 作者 / 摘要 / 缩略图', () => {
    expect(detail.items).toHaveLength(2);
    expect(detail.items[0]).toMatchObject({
      title: '部分华语歌手三大音乐平台粉丝增量统计',
      url: 'https://www.douban.com/group/topic/300273307/',
      topicId: '300273307',
      source: '豆瓣小组',
      authorName: 'Themis_慕',
      authorId: '271001600',
    });
    expect(detail.items[0]?.abstract).toContain('本统计的对比数');
    expect(detail.items[0]?.cover).toContain('p638015752');
  });

  it('不是豆列页时返回 null', () => {
    const other = new JSDOM('<!doctype html><html><body><div>hi</div></body></html>');
    expect(parseDoulistDetail(other.window.document, 'https://www.douban.com/doulist/1/')).toBeNull();
  });
});

describe('豆列内页套壳', () => {
  it('渲染头部与条目（不放标题上方大封面），点条目走原生桥进楼', () => {
    const { shadow, opened } = boot(DOULIST_HTML, 'https://www.douban.com/doulist/158310556/');
    expect(shadow.querySelector('.nu-dl-cover')).toBeNull();
    expect(shadow.querySelector('.nu-dl-title')?.textContent).toBe('连续剧');
    expect(shadow.textContent).toContain('共 3 条');
    expect(shadow.textContent).toContain('部分华语歌手三大音乐平台粉丝增量统计');

    shadow.querySelector<HTMLElement>('[data-dl="open"]')!.click();
    expect(opened).toEqual(['https://www.douban.com/group/topic/300273307/']);
  });

  it('长摘要默认折叠，点「展开」后露出全文', () => {
    const html = DOULIST_HTML.replace(
      '写在前面，本统计的对比数用的是本组麦麦之前发的数据，所以只对比了有数据的歌手。',
      '写在前面。' + '这是一段很长的摘要内容，'.repeat(12),
    );
    const { shadow } = boot(html, 'https://www.douban.com/doulist/158310556/');
    expect(shadow.textContent).toContain('展开');
    shadow.querySelector<HTMLElement>('[data-dl="more"]')!.click();
    expect(shadow.textContent).toContain('收起');
  });
});
