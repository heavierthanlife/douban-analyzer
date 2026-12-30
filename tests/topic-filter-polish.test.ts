import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { installNativeViews } from '../src/app/native-ui/native-views.js';

const TOPIC_HTML = `<!doctype html><html><body><div id="content">
  <h1>筛选与跳转打磨测试帖</h1>
  <div class="topic-content"><div class="topic-doc">
    <h3><span class="from">来自: <a href="/people/op1/">楼主</a></span><span class="create-time">2026-12-15 10:00:00</span></h3>
    <div class="topic-richtext"><p>主楼正文</p></div>
  </div></div>
  <ul id="comments">
    <li class="comment-item" data-cid="c1">
      <div class="reply-doc">
        <h4><a href="/people/op1/">楼主</a><span class="pubtime">2026-12-15 10:05:00 上海</span></h4>
        <p class="reply-content">第一层 alpha</p>
      </div>
    </li>
    <li class="comment-item" data-cid="c2">
      <div class="reply-doc">
        <h4><a href="/people/u1/">用户甲</a><span class="pubtime">2026-12-15 10:06:00 北京</span></h4>
        <p class="reply-content">第二层 beta 秘密词 <img src="https://img9.doubanio.com/icon/emoji1.png" /><img src="https://img9.doubanio.com/view/photo/real.jpg" /></p>
        <div class="operation_div"><a class="comment-vote">赞 (10)</a></div>
      </div>
    </li>
    <li class="comment-item" data-cid="c3">
      <div class="reply-doc">
        <h4><a href="/people/u2/">用户乙</a><span class="pubtime">2026-12-15 10:07:00 广东</span></h4>
        <p class="reply-content">第三层 gamma</p>
        <div class="operation_div"><a class="comment-vote">赞 (2)</a></div>
      </div>
    </li>
  </ul>
  <div class="paginator"><span class="thispage" data-total-page="1">1</span></div>
  <form name="comment_form" action="/group/topic/900/add_comment"><input type="hidden" name="ck" value="k"></form>
</div></body></html>`;

function boot(readerOnly: boolean) {
  const dom = new JSDOM(TOPIC_HTML, { url: 'https://www.douban.com/group/topic/900/' });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
  (dom.window as unknown as { __DA_READER_ONLY__?: boolean }).__DA_READER_ONLY__ = readerOnly;
  (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
    getNativeUiMode: () => true,
    getDarkMode: () => false,
    getResponsiveMode: () => true,
    setChromeTheme: () => {},
    setDarkMode: () => {},
    saveDownload: () => {},
  };
  installNativeViews();
  const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
  return { dom, shadow };
}

describe('准原生帖子的筛选/搜索/高赞/图片点击打磨', () => {
  const origWindow = globalThis.window;
  const origDocument = globalThis.document;
  afterEach(() => {
    (globalThis as unknown as { window: unknown }).window = origWindow;
    (globalThis as unknown as { document: unknown }).document = origDocument;
  });

  it('筛选「只看楼主」下搜索并点击结果：自动恢复全楼并定位目标楼层', async () => {
    const { dom, shadow } = boot(true);

    shadow.querySelector<HTMLElement>('[data-act="more"]')!.click();
    shadow.querySelector<HTMLElement>('[data-more="filter"][data-filter="op"]')!.click();
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(1);
    expect(shadow.querySelector('.nu-filter-bar')).toBeTruthy();

    const input = shadow.querySelector<HTMLInputElement>('[data-role="inline-search"]')!;
    input.value = 'beta';
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    shadow.querySelector<HTMLElement>('[data-act="search-run"]')!.click();
    expect(shadow.querySelectorAll('.nu-search-hit')).toHaveLength(1);

    shadow.querySelector<HTMLElement>('.nu-search-hit')!.click();
    await new Promise((r) => setTimeout(r, 30));
    expect(shadow.querySelector('.nu-filter-bar')).toBeNull();
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(3);
    expect(shadow.querySelector('.nu-comment[data-cid="c2"]')).toBeTruthy();
  });

  it('筛选状态下点高赞榜里的楼层：恢复全楼并成功定位，不再误报「不在已缓存页」', () => {
    const { shadow } = boot(true);

    shadow.querySelector<HTMLElement>('[data-act="more"]')!.click();
    shadow.querySelector<HTMLElement>('[data-more="filter"][data-filter="op"]')!.click();
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(1);

    shadow.querySelector<HTMLElement>('[data-act="more"]')!.click();
    shadow.querySelector<HTMLElement>('[data-more="hot"]')!.click();
    const firstHot = shadow.querySelector<HTMLElement>('.nu-hot-row');
    expect(firstHot?.textContent).toContain('#2');
    firstHot!.click();

    expect(shadow.querySelector('.nu-filter-bar')).toBeNull();
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(3);
    expect(shadow.querySelector('.nu-comment[data-cid="c2"]')).toBeTruthy();
    expect(shadow.querySelector('.nu-toast')?.textContent ?? '').not.toContain('不在已缓存页');
  });

  it('点表情/图标图片只单独预览该图，绝不把索引钳到 0 打开第一张实拍图', () => {
    const { shadow } = boot(true);

    // 1. 点评论里的表情图：只预览表情本身
    const emoji = shadow.querySelector<HTMLImageElement>('.nu-comment[data-cid="c2"] img[src*="emoji1"]')!;
    emoji.click();
    let lb = document.getElementById('da-lightbox-host');
    expect(lb).toBeTruthy();
    let lbImg = lb!.shadowRoot!.querySelector<HTMLImageElement>('[data-role="img"]')!;
    expect(lbImg.src).toContain('emoji1.png');
    expect(lbImg.src).not.toContain('real.jpg');
    (lb!.shadowRoot!.querySelector('[data-act="close"]') as HTMLElement).click();
    expect(document.getElementById('da-lightbox-host')).toBeNull();

    // 2. 点真实图片：正常打开图墙对应索引
    const real = shadow.querySelector<HTMLImageElement>('.nu-comment[data-cid="c2"] img[src*="real.jpg"]')!;
    real.click();
    lb = document.getElementById('da-lightbox-host');
    expect(lb).toBeTruthy();
    lbImg = lb!.shadowRoot!.querySelector<HTMLImageElement>('[data-role="img"]')!;
    expect(lbImg.src).toContain('real.jpg');
    expect(lb!.shadowRoot!.querySelector<HTMLElement>('[data-role="count"]')!.textContent).toBe('1 / 1');
  });
});
