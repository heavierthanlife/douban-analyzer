import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { parseTopicFromDoc } from '../src/app/native-ui/topic-parser.js';
import { parseGroupFromDoc } from '../src/app/native-ui/group-parser.js';
import { installNativeViews } from '../src/app/native-ui/native-views.js';
import { readActionLog } from '../src/app/native-ui/douban-actions.js';
import { openLightbox } from '../src/app/native-ui/lightbox.js';
import { createBatchPanel } from '../src/ui/panel/batch-panel.js';
import {
  applyGroupVisit,
  emptyDirectoryMeta,
  findJoinsUrlFromDoc,
  isGroupDirectoryUrl,
  isGroupJoinsUrl,
  parseJoinedGroupsFromDoc,
  sortDirectoryGroups,
  toggleDirectoryPin,
} from '../src/app/native-ui/my-groups.js';
import { isDoubanAccountSettingPage, setResponsiveMode } from '../src/app/douban-clean.js';
import { writeCachedReadFloor } from '../src/app/native-ui/topic-cache.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;
const origFetch = globalThis.fetch;
const origChrome = (globalThis as unknown as { chrome?: unknown }).chrome;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
  globalThis.fetch = origFetch;
  (globalThis as unknown as { chrome?: unknown }).chrome = origChrome;
});

const SAMPLE_TOPIC_HTML = `<!doctype html><html><head><title>测试讨论帖</title></head><body>
  <div id="db-global-nav"></div>
  <div id="wrapper"><div id="content">
    <h1>这是一条关于音综讨论的长标题测试帖</h1>
    <div class="grid-16-8">
      <div class="article">
        <div class="topic-content">
          <div class="user-face"><a href="/people/op1/"><img src="https://img.example/op.jpg"></a></div>
          <div class="topic-doc">
            <h3><span class="from">来自: <a href="/people/op1/">楼主大人</a></span> <span class="create-time">2026-12-11 10:00:00 上海</span></h3>
            <div class="topic-richtext">
              <p>主楼正文，欢迎讨论<script>alert(1)</script></p>
              <img src="https://img.example/pic1.jpg" onerror="evil()">
              <a href="javascript:void(0)" onclick="bad()">点我</a>
            </div>
          </div>
          <div class="action-react"><a class="react-btn">赞 <span class="react-num">18</span></a></div>
          <a class="fav-add">收藏 <span class="fav-num">5</span></a>
        </div>
        <ul class="topic-reply" id="comments">
          <li class="comment-item" data-cid="c101">
            <div class="user-face"><a href="/people/u2/"><img src="https://img.example/u2.jpg"></a></div>
            <div class="reply-doc">
              <div class="bg-img-green"><h4><a href="/people/u2/">路人甲</a> <span class="pubtime">2026-12-11 10:05:00 北京</span></h4></div>
              <p class="reply-content">第一条回复 <img src="https://img.example/pic2.jpg"></p>
              <div class="operation_div"><a class="comment-vote">赞 (3)</a></div>
            </div>
          </li>
          <li class="comment-item" data-cid="c102">
            <div class="user-face"><a href="/people/op1/"><img src="https://img.example/op.jpg"></a></div>
            <div class="reply-doc">
              <div class="bg-img-green"><h4><a href="/people/op1/">楼主大人</a> <span class="pubtime">2026-12-11 10:09:00 上海</span></h4></div>
              <div class="reply-quote"><span class="all">第一条回复</span> <span class="pubdate"><a href="/people/u2/">路人甲</a></span></div>
              <p class="reply-content">楼主补充说明</p>
              <div class="operation_div"><a class="comment-vote">赞 (9)</a></div>
            </div>
          </li>
        </ul>
        <div class="paginator">
          <span class="thispage" data-total-page="3">1</span>
          <a href="?start=100">2</a>
          <span class="next"><a href="?start=100">后页</a></span>
        </div>
        <form name="comment_form" action="/group/topic/506773403/add_comment">
          <input type="hidden" name="ck" value="test_ck_123">
          <textarea name="rv_comment"></textarea>
        </form>
      </div>
      <div class="aside">
        <div class="group-item"><div class="title"><a href="https://www.douban.com/group/728481/">我离不开音综</a></div></div>
      </div>
    </div>
  </div></div>
</body></html>`;

describe('准原生解析器：帖子 & 小组', () => {
  it('parseTopicFromDoc 提取主楼/楼层号/isOp/点赞数/ck 并做 XSS 消毒', () => {
    const dom = new JSDOM(SAMPLE_TOPIC_HTML, { url: 'https://www.douban.com/group/topic/506773403/' });
    const parsed = parseTopicFromDoc(dom.window.document, 'https://www.douban.com/group/topic/506773403/');
    expect(parsed).toBeTruthy();
    expect(parsed!.post.title).toBe('这是一条关于音综讨论的长标题测试帖');
    expect(parsed!.post.authorName).toBe('楼主大人');
    expect(parsed!.post.likeCount).toBe(18);
    expect(parsed!.post.ck).toBe('test_ck_123');
    expect(parsed!.post.groupName).toBe('我离不开音综');
    // 剔除了 script 与 onerror/onclick/javascript:
    expect(parsed!.post.contentHtml).not.toContain('<script>');
    expect(parsed!.post.contentHtml).not.toContain('onerror');
    expect(parsed!.post.contentHtml).not.toContain('onclick');
    expect(parsed!.post.contentHtml).not.toContain('javascript:');
    expect(parsed!.post.images).toEqual(['https://img.example/pic1.jpg']);

    expect(parsed!.comments).toHaveLength(2);
    expect(parsed!.comments[0]?.floor).toBe(1);
    expect(parsed!.comments[0]?.isOp).toBe(false);
    expect(parsed!.comments[0]?.likes).toBe(3);
    expect(parsed!.comments[1]?.floor).toBe(2);
    expect(parsed!.comments[1]?.isOp).toBe(true);
    expect(parsed!.comments[1]?.quoteAuthor).toBe('路人甲');
  });

  it('parseGroupFromDoc 解析小组主页头、置顶/精华、讨论列表与翻页', () => {
    const dom = new JSDOM(
      `<html><body>
        <div id="group-info"><h1>音综讨论组</h1><img src="https://img.example/g.jpg"><span class="member-num">34000人</span></div>
        <div class="group-board">组规内容</div>
        <a href="/group/728481/new_topic">发言</a>
        <div class="aside"><a href="/group/728481/join" class="bn-join">申请加入</a></div>
        <table class="olt">
          <tr class="th"><td>讨论</td><td>作者</td><td>回应</td><td>最后回应</td></tr>
          <tr><td class="title"><span class="top">置顶</span><a href="/group/topic/101/">组规必看帖</a></td><td><a href="/people/a/">组长</a></td><td>50</td><td class="time">12-11 10:00</td></tr>
          <tr><td class="title"><span class="elite">精</span><a href="/group/topic/102/">昨晚舞台点评</a></td><td><a href="/people/b/">路人</a></td><td>210</td><td class="time">12-11 12:30</td></tr>
        </table>
        <div class="paginator"><span class="next"><a href="?start=25">后页</a></span></div>
      </body></html>`,
      { url: 'https://www.douban.com/group/728481/' },
    );
    const group = parseGroupFromDoc(dom.window.document, 'https://www.douban.com/group/728481/');
    expect(group).toBeTruthy();
    expect(group!.header.groupName).toBe('音综讨论组');
    expect(group!.header.joinText).toBe('申请加入');
    expect(group!.threads).toHaveLength(2);
    expect(group!.threads[0]?.isTop).toBe(true);
    expect(group!.threads[1]?.isElite).toBe(true);
    expect(group!.threads[1]?.replies).toBe(210);
    expect(group!.nextPageUrl).toBe('https://www.douban.com/group/728481/?start=25');
  });

  it('parseGroupFromDoc：豆瓣只给数字页码（没有 .next a）时也能推出下一页', () => {
    // 现场抓到的真实页脚：<span class="thispage" data-total-page="684">1</span> 加一串 <?start=30>2</a>
    const pager = (current: number, total: number, extra: string): string =>
      `<div class="paginator"><span class="prev">&lt;前页</span><span class="thispage" data-total-page="${total}">${current}</span>${extra}</div>`;
    const row = (id: string): string =>
      `<tr><td class="title"><a href="/group/topic/${id}/">帖子${id}</a></td><td><a href="/people/a/">甲</a></td><td>3</td><td class="time">12-11</td></tr>`;

    // 第 1 页：只有「2 3 …」这类数字链接，挑最小的那个
    const page1 = new JSDOM(
      `<html><body><div id="group-info"><h1>音综讨论组</h1></div><table class="olt">${row('1')}</table>
       ${pager(1, 684, '<a href="?start=30">2</a><a href="?start=60">3</a><a href="?start=20490">683</a>')}</body></html>`,
      { url: 'https://www.douban.com/group/728481/' },
    );
    expect(parseGroupFromDoc(page1.window.document, 'https://www.douban.com/group/728481/')!.nextPageUrl).toBe(
      'https://www.douban.com/group/728481/?start=30',
    );

    // 第 2 页：要给的是 60，而不是又回到 30
    const page2 = new JSDOM(
      `<html><body><div id="group-info"><h1>音综讨论组</h1></div><table class="olt">${row('2')}</table>
       ${pager(2, 684, '<a href="?start=0">1</a><a href="?start=30">2</a><a href="?start=60">3</a>')}</body></html>`,
      { url: 'https://www.douban.com/group/728481/?start=30' },
    );
    expect(parseGroupFromDoc(page2.window.document, 'https://www.douban.com/group/728481/?start=30')!.nextPageUrl).toBe(
      'https://www.douban.com/group/728481/?start=60',
    );

    // 最后一页：没有更大的 start，也没有总页数可用 → 不再翻
    const last = new JSDOM(
      `<html><body><div id="group-info"><h1>音综讨论组</h1></div><table class="olt">${row('3')}</table>
       ${pager(2, 2, '<a href="?start=0">1</a>')}</body></html>`,
      { url: 'https://www.douban.com/group/728481/?start=30' },
    );
    expect(parseGroupFromDoc(last.window.document, 'https://www.douban.com/group/728481/?start=30')!.nextPageUrl).toBeNull();
  });
});

describe('我的小组：自定义组增删 + 最近看过', () => {
  const joinsPage = `<!doctype html><html><body><div id="content">
    <div class="obss">
      <dl class="ob"><dt><a href="https://www.douban.com/group/661193/"><img data-src="https://img/a.jpg"></a></dt>
        <dd><a href="https://www.douban.com/group/661193/">吃瓜组</a><span>(1000)</span></dd></dl>
    </div>
  </div></body></html>`;

  function bootDirectory(domHtml: string, seedMeta?: unknown) {
    const dom = new JSDOM(domHtml, { url: 'https://www.douban.com/group/people/123/joins' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    const storage = new Map<string, unknown>();
    if (seedMeta) storage.set('groupDirectoryMeta', seedMeta);
    (globalThis as unknown as { chrome: unknown }).chrome = {
      storage: {
        local: {
          get: async (keys: string[]) =>
            Object.fromEntries(keys.filter((k) => storage.has(k)).map((k) => [k, storage.get(k)])),
          set: async (items: Record<string, unknown>) => {
            for (const [k, v] of Object.entries(items)) storage.set(k, v);
          },
        },
      },
    };
    installNativeViews();
    return dom.window.document.getElementById('da-native-root')!.shadowRoot!;
  }

  it('已加入的组带「已加入」标记且没有删除按钮；自定义组有删除按钮', async () => {
    const shadow = bootDirectory(joinsPage, {
      visits: {},
      pinnedIds: [],
      customGroups: [
        { groupId: '999001', name: '自定义小组', url: 'https://www.douban.com/group/999001/', icon: '', membersText: '' },
      ],
      customOrder: ['999001'],
    });
    await new Promise((r) => setTimeout(r, 40)); // 等 local 里的 meta 读回来
    const joinedCard = shadow.querySelector<HTMLElement>('.nu-dir-card[data-gid="661193"]')!;
    // 「已加入」只出现一次（副标题行的小药丸），不再重复成文字
    const joinedMentions = (joinedCard.textContent ?? '').split('已加入').length - 1;
    expect(joinedMentions).toBe(1);
    expect(joinedCard.querySelector('.nu-dir-sub .nu-joined-badge')).toBeTruthy();
    expect(joinedCard.querySelector('.nu-dir-name .nu-joined-badge')).toBeNull();
    expect(joinedCard.querySelector('[data-mact="remove"]')).toBeNull();

    const customCard = shadow.querySelector<HTMLElement>('.nu-dir-card[data-gid="999001"]')!;
    expect(customCard.textContent).toContain('自定义');
    expect(customCard.querySelector('[data-mact="remove"]')).toBeTruthy();
    expect(customCard.querySelector('[data-drag]')).toBeTruthy();
  });

  it('点自定义组的 ✕ 会从列表移除；已加入组点删除只提示不删', async () => {
    const shadow = bootDirectory(joinsPage, {
      visits: {},
      pinnedIds: [],
      customGroups: [
        { groupId: '999001', name: '自定义小组', url: 'https://www.douban.com/group/999001/', icon: '', membersText: '' },
      ],
      customOrder: ['999001'],
    });
    await new Promise((r) => setTimeout(r, 40));
    shadow.querySelector<HTMLElement>('.nu-dir-card[data-gid="999001"] [data-mact="remove"]')!.click();
    expect(shadow.querySelector('.nu-dir-card[data-gid="999001"]')).toBeNull();
    expect(shadow.textContent).toContain('已加入');
  });

  it('「＋ 添加」按名字搜索，点结果里的「添加」落进列表', async () => {
    const searchHtml = `<!doctype html><html><body><div class="group-list"><ul>
      <li><div class="pic"><a class="nbg" href="https://www.douban.com/group/777/" title="音综摸鱼组"><img src="https://img/new.jpg"></a></div>
        <div class="title"><h3><a href="https://www.douban.com/group/777/">音综摸鱼组</a></h3></div>
        <div class="num">1200 人</div></li>
      <li><div class="pic"><a class="nbg" href="https://www.douban.com/group/888/" title="别的组"><img src="https://img/b.jpg"></a></div>
        <div class="title"><h3><a href="https://www.douban.com/group/888/">别的组</a></h3></div>
        <div class="num">10 人</div></li>
    </ul></div></body></html>`;
    const fetched: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      fetched.push(url);
      if (url.includes('/group/search')) return new Response(searchHtml, { status: 200 });
      return new Response(joinsPage, { status: 200 });
    }) as typeof fetch;

    const shadow = bootDirectory(joinsPage);
    shadow.querySelector<HTMLElement>('[data-mact="add"]')!.click();
    const input = shadow.querySelector<HTMLInputElement>('[data-role="add-input"]')!;
    input.value = '音综';
    const win = globalThis as unknown as { window: { Event: new (type: string, init?: unknown) => Event } };
    input.dispatchEvent(new win.window.Event('input', { bubbles: true }));
    shadow.querySelector<HTMLElement>('[data-a="search"]')!.click();
    await new Promise((r) => setTimeout(r, 80));

    expect(fetched.some((u) => u.includes('/group/search') && u.includes('%E9%9F%B3%E7%BB%BC'))).toBe(true);
    const hit = shadow.querySelector<HTMLElement>('.nu-add-hit')!;
    expect(hit.textContent).toContain('音综摸鱼组');
    shadow.querySelector<HTMLElement>('[data-a="pick"][data-gid="777"]')!.click();
    await new Promise((r) => setTimeout(r, 30));

    const card = shadow.querySelector<HTMLElement>('.nu-dir-card[data-gid="777"]');
    expect(card).toBeTruthy();
    expect(card!.textContent).toContain('音综摸鱼组');
    expect(card!.querySelector('[data-drag]')).toBeTruthy();
  });

  it('以前逛过但没加入的组：不标「已加入」，可以删也可以拖', async () => {
    const shadow = bootDirectory(joinsPage, {
      visits: { '555': { count: 3, lastVisitedAt: Date.now(), name: '逛过的组', url: 'https://www.douban.com/group/555/' } },
      pinnedIds: [],
      pinnedInitialized: true,
    });
    await new Promise((r) => setTimeout(r, 40));
    const card = shadow.querySelector<HTMLElement>('.nu-dir-card[data-gid="555"]')!;
    expect(card).toBeTruthy();
    expect(card.textContent).not.toContain('已加入');
    expect(card.querySelector('[data-mact="remove"]')).toBeTruthy();
    expect(card.querySelector('[data-drag]')).toBeTruthy();

    card.querySelector<HTMLElement>('[data-mact="remove"]')!.click();
    expect(shadow.querySelector('.nu-dir-card[data-gid="555"]')).toBeNull();
  });

});

describe('准原生视图交互：过滤、倒序、融合 AI 入口、切回原网页、大图灯箱', () => {
  it('只看楼主 / 高赞 / 倒序 / 夜间模式 / 融合 AI 按钮全正常工作', () => {
    const dom = new JSDOM(SAMPLE_TOPIC_HTML, { url: 'https://www.douban.com/group/topic/506773403/' });
    const aiHost = dom.window.document.createElement('div');
    aiHost.id = 'douban-ai-analyzer-host';
    dom.window.document.body.appendChild(aiHost);

    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;

    let aiOpened = false;
    (dom.window as unknown as { __daOpenPanel?: () => void }).__daOpenPanel = () => {
      aiOpened = true;
    };

    const ctrl = installNativeViews();
    const nativeHost = dom.window.document.getElementById('da-native-root');
    expect(nativeHost).toBeTruthy();
    expect(dom.window.document.getElementById('da-native-hide-orig')).toBeTruthy();
    expect(aiHost.classList.contains('da-hide-trigger')).toBe(true);

    const shadow = nativeHost!.shadowRoot!;
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(2);

    // 「只看楼主」现在收在「更多」里：只剩 #2 楼主楼层
    shadow.querySelector<HTMLElement>('[data-act="more"]')!.click();
    shadow.querySelector<HTMLElement>('[data-more="filter"][data-filter="op"]')!.click();
    const opComments = shadow.querySelectorAll('.nu-comment');
    expect(opComments).toHaveLength(1);
    expect(opComments[0]?.textContent).toContain('#2');

    // 点「高赞前 5」：只在抽屉里看排名，楼层本身的顺序必须保持不变
    const before = [...shadow.querySelectorAll('.nu-floor-num')].map((e) => e.textContent);
    shadow.querySelector<HTMLElement>('[data-act="more"]')!.click();
    shadow.querySelector<HTMLElement>('[data-more="hot"]')!.click();
    const sheet = shadow.querySelector('.nu-sheet');
    expect(sheet).toBeTruthy();
    const ranks = [...(sheet?.querySelectorAll('.nu-hot-title') ?? [])].map((e) => e.textContent ?? '');
    expect(ranks[0]).toContain('#2');
    expect(ranks[0]).toContain('9');
    expect(ranks[1]).toContain('#1');
    // 主列表没有被替换
    const after = [...shadow.querySelectorAll('.nu-floor-num')].map((e) => e.textContent);
    expect(after).toEqual(before);
    (sheet?.querySelector('[data-sheet="close"]') as HTMLElement | null)?.click();
    expect(shadow.querySelector('.nu-sheet')).toBeNull();

    // 点「AI 总结」直接唤起分析面板
    shadow.querySelector<HTMLElement>('[data-act="ai"]')?.click();
    expect(aiOpened).toBe(true);

    // 夜间模式改成主题下拉：选「暗夜」
    shadow.querySelector<HTMLElement>('[data-act="theme"]')!.click();
    shadow.querySelector<HTMLElement>('[data-theme-id="dark"]')!.click();
    expect(shadow.querySelector('.nu-wrap')?.classList.contains('dark')).toBe(true);
    expect(shadow.querySelector('.nu-wrap')?.getAttribute('data-theme')).toBe('dark');

    // 切回原网页（底部那个「原网页」已删，和右上角宿主工具重叠；走同一个开关）
    ctrl.setEnabled(false);
    expect(dom.window.document.getElementById('da-native-root')).toBeNull();
    expect(aiHost.classList.contains('da-hide-trigger')).toBe(false);

    // 再切回「准原生」
    ctrl.setEnabled(true);
    expect(dom.window.document.getElementById('da-native-root')).toBeTruthy();
  });

  it('点击图片打开全屏灯箱支持翻页预览', () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>');
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;

    openLightbox(['https://img.example/1.jpg', 'https://img.example/2.jpg'], 0);
    const lb = dom.window.document.getElementById('da-lightbox-host')?.shadowRoot;
    expect(lb).toBeTruthy();
    expect(lb?.querySelector('[data-role="count"]')?.textContent).toBe('1 / 2');

    lb?.querySelector<HTMLElement>('[data-act="next"]')?.click();
    expect(lb?.querySelector('[data-role="count"]')?.textContent).toBe('2 / 2');

    lb?.querySelector<HTMLElement>('[data-act="close"]')?.click();
    expect(dom.window.document.getElementById('da-lightbox-host')).toBeNull();
  });
});

describe('批量分析列表行两行布局（楼名不被时间挤没）', () => {
  it('标题独立占满主行，回复数与紧凑时间放在下方 .da-batch-sub', async () => {
    const dom = new JSDOM('<!doctype html><html><body><div id="box"></div></body></html>', {
      url: 'https://www.douban.com/group/728481/',
    });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    (globalThis as unknown as { chrome: unknown }).chrome = {
      runtime: {
        sendMessage: async (msg: Record<string, unknown>) => {
          if (msg['type'] === 'batch:state') return { ok: true, batch: null };
          if (msg['type'] === 'batch:threads') {
            return {
              ok: true,
              threads: [
                {
                  topicId: '1',
                  url: 'u',
                  title: '这是一个很长很长的豆瓣讨论楼标题用来确认不会被时间挤掉',
                  replies: 320,
                  lastReply: '2026-12-11 17:30',
                },
              ],
            };
          }
          if (msg['type'] === 'batch:plan') {
            const threads = (msg['threads'] as Record<string, unknown>[]) ?? [];
            return {
              ok: true,
              items: threads.map((t) => ({
                ...t,
                prevTotal: null,
                diff: 0,
                state: 'pending',
              })),
            };
          }
          if (msg['type'] === 'history:peekMany') return { ok: true, existing: {} };
          return { ok: true };
        },
      },
      storage: { local: { get: async () => ({}), set: async () => {} } },
    };

    const box = dom.window.document.getElementById('box')!;
    const handle = createBatchPanel({
      container: box,
      toast: () => {},
      onOpenHistory: () => {},
    });
    await handle.refresh();
    const row = box.querySelector('.da-batch-row')!;
    const main = row.querySelector('.da-batch-main');
    const title = main?.querySelector('.da-batch-title')?.textContent ?? '';
    const sub = main?.querySelector('.da-batch-sub')?.textContent ?? '';
    expect(title).toContain('这是一个很长很长的豆瓣讨论楼标题');
    expect(sub).toContain('320回复');
    expect(sub).toContain('12-11 17:30');
    expect(sub).not.toContain('2026-');
  });

  it('进行中切回批量面板调 sync() 会保持进度视图，不会冲回选楼界面', async () => {
    const dom = new JSDOM('<!doctype html><html><body><div id="box"></div></body></html>', {
      url: 'https://www.douban.com/group/728481/',
    });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    const runningSnap = {
      id: 'b1',
      groupId: '728481',
      groupName: '我离不开音综',
      phase: 'running',
      items: [{ topicId: '1', url: 'u', title: '正在跑的楼', replies: 50, state: 'running', prevTotal: null, diff: 0 }],
      cursor: 0,
      doneCount: 0,
      failedCount: 0,
      skippedCount: 0,
      message: '分析中 1/1',
      startedAt: Date.now(),
      updatedAt: Date.now(),
      failedUrls: [],
    };
    (globalThis as unknown as { chrome: unknown }).chrome = {
      runtime: {
        sendMessage: async (msg: Record<string, unknown>) => {
          if (msg['type'] === 'batch:state') return { ok: true, batch: runningSnap };
          return { ok: true };
        },
      },
      storage: { local: { get: async () => ({}), set: async () => {} } },
    };

    const box = dom.window.document.getElementById('box')!;
    const handle = createBatchPanel({
      container: box,
      toast: () => {},
      onOpenHistory: () => {},
    });
    await handle.sync();
    expect(box.textContent).toContain('正在跑的楼');
    expect(box.textContent).not.toContain('正在读取本组帖子');
  });

  it('灯箱打开与关闭同步通知原生锁定/解锁下拉刷新，且引用弹窗 z-index 高于抽屉遮罩', async () => {
    const fs = await import('node:fs');
    const css = fs.readFileSync(new URL('../src/ui/panel/styles.css', import.meta.url), 'utf8');
    const citeZ = Number(/引用原文弹层[\s\S]*?\.da-cite-backdrop\s*\{[^}]*z-index:\s*(\d+)/.exec(css)?.[1] ?? 0);
    const drawerZ = Number(/\.da-drawer-backdrop\s*\{[^}]*z-index:\s*(\d+)/.exec(css)?.[1] ?? 0);
    expect(citeZ).toBeGreaterThan(drawerZ);

    const dom = new JSDOM('<!doctype html><html><body></body></html>');
    const lockCalls: boolean[] = [];
    (dom.window as unknown as { __DA_ANDROID__: unknown }).__DA_ANDROID__ = {
      setOverlayOpen: (on: boolean) => lockCalls.push(on),
    };
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;

    openLightbox(['https://img.example/1.jpg'], 0);
    dom.window.document
      .getElementById('da-lightbox-host')
      ?.shadowRoot?.querySelector<HTMLElement>('[data-act="close"]')
      ?.click();
    expect(lockCalls).toEqual([true, false]);
  });

  it('历史列表在手机端必须允许换行，不能让操作栏把标题挤成一字一行，且徽章不掰断', async () => {
    const fs = await import('node:fs');
    const css = fs.readFileSync(new URL('../src/ui/panel/styles.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.da-root\.mobile \.da-history-row[\s\S]*?flex-wrap:\s*wrap/);
    expect(css).toMatch(/\.da-badge\s*\{[^}]*white-space:\s*nowrap/);
  });
});

describe('我的小组目录（频率排序 + 默认音综置顶 + 手动多组置顶）', () => {
  it('无频率记录时默认将「我离不开音综」置顶；有访问频率后按频率与最近访问排序，且支持手动置顶多个组', () => {
    const dom = new JSDOM(`<!doctype html><html><body>
      <div class="group-list"><ul>
        <li><div class="pic"><img src="https://img/a.jpg"></div><div class="title"><a href="https://www.douban.com/group/111/">吃瓜一组</a></div><span class="num">(1000)</span></li>
        <li><div class="pic"><img src="https://img/b.jpg"></div><div class="title"><a href="https://www.douban.com/group/728481/">我离不开音综</a></div><span class="num">(8888)</span></li>
        <li><div class="pic"><img src="https://img/c.jpg"></div><div class="title"><a href="https://www.douban.com/group/222/">电影二组</a></div><span class="num">(500)</span></li>
      </ul></div>
    </body></html>`);
    const groups = parseJoinedGroupsFromDoc(dom.window.document, 'https://www.douban.com/group/mine');
    expect(groups.map((g) => g.groupId)).toEqual(['111', '728481', '222']);

    // 1. 尚无访问记录：默认音综置顶
    const initSorted = sortDirectoryGroups(groups, emptyDirectoryMeta());
    expect(initSorted[0]?.groupId).toBe('728481');
    expect(initSorted[0]?.pinned).toBe(true);

    // 2. 访问频率生效（222 逛 5 次，111 逛 2 次）
    let meta = emptyDirectoryMeta();
    for (let i = 0; i < 5; i += 1) meta = applyGroupVisit(meta, { groupId: '222', name: '电影二组' }, 1000 + i);
    for (let i = 0; i < 2; i += 1) meta = applyGroupVisit(meta, { groupId: '111', name: '吃瓜一组' }, 2000 + i);
    const freqSorted = sortDirectoryGroups(groups, meta);
    expect(freqSorted.map((g) => g.groupId)).toEqual(['222', '111', '728481']);

    // 3. 手动置顶多个组（728481 与 111）
    meta = toggleDirectoryPin(meta, '728481', groups);
    meta = toggleDirectoryPin(meta, '111', groups);
    const pinnedSorted = sortDirectoryGroups(groups, meta);
    expect(pinnedSorted.slice(0, 2).map((g) => g.groupId)).toEqual(['728481', '111']);
    expect(pinnedSorted[0]?.pinned).toBe(true);
    expect(pinnedSorted[1]?.pinned).toBe(true);
    expect(pinnedSorted[2]?.pinned).toBe(false);
  });

  it('识别 /group/people/<id>/joins，且兜底绝不从 table.olt 抓我在各组发过的楼', () => {
    expect(isGroupDirectoryUrl('https://www.douban.com/group/mine')).toBe(true);
    expect(isGroupDirectoryUrl('https://www.douban.com/group/people/123456/joins')).toBe(true);
    expect(isGroupDirectoryUrl('https://www.douban.com/group/728481/')).toBe(false);
    expect(parseGroupFromDoc(new JSDOM('<html><body></body></html>').window.document, 'https://www.douban.com/group/people/123/joins')).toBeNull();

    const dom = new JSDOM(`<!doctype html><html><body><div id="content">
      <table class="olt"><tr>
        <td class="title"><a href="https://www.douban.com/group/topic/999/">我发过的楼</a></td>
        <td><a href="https://www.douban.com/group/888/">无关小组</a></td>
      </tr></table>
      <div class="obss">
        <dl class="ob"><dt><a href="https://www.douban.com/group/728481/"><img data-src="https://img/yz.jpg"></a></dt><dd><a href="https://www.douban.com/group/728481/">我离不开音综</a><span>(9999)</span></dd></dl>
      </div>
    </div></body></html>`);
    const list = parseJoinedGroupsFromDoc(dom.window.document, 'https://www.douban.com/group/people/123/joins');
    expect(list.map((g) => g.groupId)).toEqual(['728481']);
    expect(list[0]?.icon).toBe('https://img/yz.jpg');
  });

  it('楼内回复的兄弟节点图片 (.cmt-img) 正常抽出并在同一行渲染点赞/回复/楼层号', () => {
    const dom = new JSDOM(`<!doctype html><html><body>
      <h1>测试楼</h1>
      <div class="topic-content"><div class="topic-richtext"><p>主楼</p></div></div>
      <div id="comments">
        <div class="comment-item" data-cid="c99">
          <div class="user-face"><a href="/people/u1/">用户甲</a></div>
          <div class="reply-doc">
            <div class="bg-img-green"><h4><a href="/people/u1/">用户甲</a><span class="pubtime">2026-12-11 22:00</span></h4></div>
            <p class="reply-content">看图</p>
            <div class="cmt-img"><img data-original-url="https://img9.doubanio.com/view/group_comment/1.jpg" src="https://img9.doubanio.com/thumb/1.jpg" /></div>
            <div class="operation_div"><a class="comment-vote">5</a></div>
          </div>
        </div>
      </div>
    </body></html>`, { url: 'https://www.douban.com/group/topic/555/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    (globalThis as unknown as { chrome: unknown }).chrome = {
      storage: { local: { get: async () => ({}), set: async () => {} } },
    };

    const parsed = parseTopicFromDoc(dom.window.document, 'https://www.douban.com/group/topic/555/')!;
    expect(parsed.comments[0]?.images).toEqual(['https://img9.doubanio.com/view/group_comment/1.jpg']);
    expect(parsed.comments[0]?.contentHtml).toContain('data-da-img="https://img9.doubanio.com/view/group_comment/1.jpg"');

    installNativeViews();
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    expect(shadow.querySelector('.nu-comment-foot')).toBeNull();
    const rowActs = shadow.querySelector('.nu-comment .nu-author-row .nu-row-actions');
    expect(rowActs?.textContent).toContain('#1');
    expect(rowActs?.querySelector('[data-act="vote-comment"]')).toBeTruthy();
    expect(rowActs?.querySelector('[data-act="reply-comment"]')).toBeTruthy();
  });

  it('豆瓣设置页 (/passport/setting) 会注入强制单栏与微卡片样式，登录页不注入', () => {
    expect(isDoubanAccountSettingPage({ hostname: 'accounts.douban.com', pathname: '/passport/setting' })).toBe(true);
    expect(isDoubanAccountSettingPage({ hostname: 'accounts.douban.com', pathname: '/passport/login' })).toBe(false);

    const dom = new JSDOM('<!doctype html><html><head></head><body><div id="app"></div></body></html>', {
      url: 'https://accounts.douban.com/passport/setting',
    });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    setResponsiveMode(true);
    expect(dom.window.document.getElementById('da-app-account-style')).toBeTruthy();
  });

  it('小组目录页即使已有少量示例/预览组，也会跟进 /joins 并跨页拉全全部加入的小组', async () => {
    expect(isGroupJoinsUrl('https://www.douban.com/group/people/12345/joins')).toBe(true);
    expect(isGroupJoinsUrl('https://www.douban.com/group/mine')).toBe(false);

    // 1. findJoinsUrlFromDoc 能从导航/人数链接推导 /joins，且不被 table.olt 误导
    const navDom = new JSDOM(`<!doctype html><html><body>
      <div id="db-global-nav"><div class="nav-user-account"><a href="https://www.douban.com/people/98765/">我</a></div></div>
      <div id="content"><table class="olt"><tr><td><a href="https://www.douban.com/group/people/other/joins">别人</a></td></tr></table></div>
    </body></html>`);
    expect(findJoinsUrlFromDoc(navDom.window.document, 'https://www.douban.com/group/mine')).toBe(
      'https://www.douban.com/group/people/98765/joins',
    );

    // 2. parseJoinedGroupsFromDoc 优先只抓 #content，不混入侧栏推荐组
    const joinsDom = new JSDOM(`<!doctype html><html><body>
      <div id="content"><div class="group-list"><ul>
        <li><div class="title"><a href="https://www.douban.com/group/111/">真实加入组1</a></div></li>
      </ul></div></div>
      <div class="aside"><div class="group-list"><ul>
        <li><div class="title"><a href="https://www.douban.com/group/999/">侧栏推荐组</a></div></li>
      </ul></div></div>
    </body></html>`);
    expect(
      parseJoinedGroupsFromDoc(joinsDom.window.document, 'https://www.douban.com/group/people/12345/joins').map(
        (g) => g.groupId,
      ),
    ).toEqual(['111']);

    // 3. /group/mine 页上已有 .group-list（3 个首页示例组）+ 链接 "加入的小组 (30)"，渲染必须替换为完整的 /joins + 分页结果
    const mineDom = new JSDOM(
      `<!doctype html><html><body>
      <div id="content"><div class="group-list"><ul>
        <li><div class="title"><a href="https://www.douban.com/group/9001/">首页示例组A</a></div></li>
        <li><div class="title"><a href="https://www.douban.com/group/9002/">首页示例组B</a></div></li>
      </ul></div></div>
      <div class="aside"><a href="https://www.douban.com/group/people/12345/joins">加入的小组 (30)</a></div>
    </body></html>`,
      { url: 'https://www.douban.com/group/mine' },
    );

    const makeJoinItems = (start: number, count: number): string =>
      Array.from({ length: count }, (_, i) => {
        const id = start + i;
        return `<li><div class="title"><a href="https://www.douban.com/group/${id}/">已加入小组${id}</a></div></li>`;
      }).join('');

    const joinsPage1Html = `<!doctype html><html><body><div id="content">
      <div class="group-list"><ul>${makeJoinItems(1, 20)}</ul></div>
      <div class="paginator"><span class="next"><a href="?start=20">后页</a></span></div>
    </div></body></html>`;
    const joinsPage2Html = `<!doctype html><html><body><div id="content">
      <div class="group-list"><ul>${makeJoinItems(21, 10)}</ul></div>
    </div></body></html>`;

    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('start=20')) {
        return new Response(joinsPage2Html, { status: 200 });
      }
      return new Response(joinsPage1Html, { status: 200 });
    }) as typeof fetch;

    (globalThis as unknown as { window: unknown }).window = mineDom.window;
    (globalThis as unknown as { document: unknown }).document = mineDom.window.document;
    (globalThis as unknown as { chrome: unknown }).chrome = {
      storage: { local: { get: async () => ({}), set: async () => {} } },
    };

    installNativeViews();
    await new Promise((r) => setTimeout(r, 30));

    const shadow = mineDom.window.document.getElementById('da-native-root')!.shadowRoot!;
    const cards = Array.from(shadow.querySelectorAll('.nu-dir-card .nu-dir-name')).map((el) => el.textContent);
    expect(cards).toHaveLength(31); // 30 个真实加入组 + 默认置顶的「我离不开音综」
    expect(cards.join(',')).not.toContain('首页示例组A');
    expect(cards.join(',')).toContain('已加入小组30');
  });
});

describe('帖子分页：上下无缝翻页 + App 内传图与验证码回帖', () => {
  const talksPage = (start: number, page: number, total: number, ids: string[], extra = ''): string => `<!doctype html><html><body>
    <div id="content">
      <h1>分页测试楼</h1>
      <div class="topic-content">
        <div class="topic-doc">
          <h3><span class="from">来自: <a href="/people/op1/">楼主</a></span><span class="create-time">2026-12-11 10:00:00</span></h3>
          <div class="topic-richtext"><p>主楼</p></div>
        </div>
      </div>
      <ul id="comments">
        ${ids
          .map(
            (cid, i) => `<li class="comment-item" data-cid="${cid}">
            <div class="user-face"><a href="/people/u${i}/"></a></div>
            <div class="reply-doc">
              <div class="bg-img-green"><h4><a href="/people/u${i}/">用户${start + i + 1}</a><span class="pubtime">2026-12-11 11:00</span></h4></div>
              <p class="reply-content">第 ${start + i + 1} 层内容</p>
            </div>
          </li>`,
          )
          .join('')}
      </ul>
      <div class="paginator">
        ${start > 0 ? `<span class="prev"><a href="?start=${Math.max(0, start - 100)}">前页</a></span>` : ''}
        <span class="thispage" data-total-page="${total}">${page}</span>
        ${start + 100 < total * 100 ? `<span class="next"><a href="?start=${start + 100}">后页</a></span>` : ''}
      </div>
      ${extra}
    </div>
  </body></html>`;

  const replyForm = (withFile: boolean): string => `
      <form name="comment_form" action="/group/topic/777/add_comment">
        <input type="hidden" name="ck" value="ck_777">
        <textarea name="rv_comment"></textarea>
        ${withFile ? '<input type="file" name="img" class="img-upload-input" hidden />' : ''}
        <input type="submit" name="submit_btn" value="发送" />
      </form>`;

  function bootTopic(html: string, url: string): { dom: JSDOM; shadow: ShadowRoot } {
    const dom = new JSDOM(html, { url });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    const storage = new Map<string, unknown>();
    (globalThis as unknown as { chrome: unknown }).chrome = {
      storage: {
        local: {
          get: async (keys: string[]) => Object.fromEntries(keys.filter((k) => storage.has(k)).map((k) => [k, storage.get(k)])),
          set: async (items: Record<string, unknown>) => {
            for (const [k, v] of Object.entries(items)) storage.set(k, v);
          },
        },
      },
    };
    installNativeViews();
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    return { dom, shadow };
  }

  it('小组首页：数字页码也能翻页，按钮把后续帖子追加进来且不重绘已加载的', async () => {
    const row = (id: string, title: string): string =>
      `<tr><td class="title"><a href="/group/topic/${id}/">${title}</a></td><td><a href="/people/a/">甲</a></td><td>3</td><td class="time">12-11</td></tr>`;
    const page1 = `<html><body>
      <div id="group-info"><h1>音综讨论组</h1><span class="member-num">34000人</span></div>
      <table class="olt"><tr class="th"><td>讨论</td></tr>${row('101', '首页帖子A')}${row('102', '首页帖子B')}</table>
      <div class="paginator"><span class="prev">&lt;前页</span><span class="thispage" data-total-page="2">1</span><a href="?start=30">2</a></div>
    </body></html>`;
    const page2 = `<html><body>
      <div id="group-info"><h1>音综讨论组</h1></div>
      <table class="olt"><tr class="th"><td>讨论</td></tr>${row('201', '第二页帖子C')}</table>
      <div class="paginator"><span class="prev">&lt;前页</span><span class="thispage" data-total-page="2">2</span><a href="?start=0">1</a></div>
    </body></html>`;

    const fetched: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      fetched.push(String(input));
      return new Response(page2, { status: 200 });
    }) as typeof fetch;

    const { shadow } = bootTopic(page1, 'https://www.douban.com/group/728481/');
    expect(shadow.textContent).toContain('首页帖子A');
    const btn = shadow.querySelector<HTMLElement>('[data-gact="load-more"]');
    expect(btn).toBeTruthy();
    expect(btn!.textContent).toContain('加载更多帖子');

    btn!.click();
    await new Promise((r) => setTimeout(r, 80));

    expect(fetched).toEqual(['https://www.douban.com/group/728481/?start=30']);
    expect(shadow.textContent).toContain('第二页帖子C');
    // 追加而不是重绘：原来的帖子还在
    expect(shadow.textContent).toContain('首页帖子A');
    expect(shadow.textContent).toContain('首页帖子B');
    // 到最后一页：按钮消失，改成明确的到底提示
    expect(shadow.querySelector('[data-gact="load-more"]')).toBeNull();
    expect(shadow.textContent).toContain('已经到底了');
  });

  it('主楼填空答题与投票：卡片能拉到状态、能提交，答案与票数就地显示', async () => {
    const html = `<!doctype html><html><body><div id="content">
      <h1>有空题和投票的楼</h1>
      <div class="topic-content"><div class="topic-doc">
        <h3><span class="from">来自: <a href="/people/op1/">楼主</a></span><span class="create-time">2026-12-13 09:00</span></h3>
        <div class="topic-richtext">
          <p>先答题再看</p>
          <div data-entity-type="question" data-id="11561595"><div class="question-wrapper"><div class="question-title"><span>《歌手》冠军是谁</span></div></div></div>
          <p>顺手投个票</p>
          <div data-entity-type="poll" data-id="11570643"><div class="poll-wrapper"><div class="poll-title"><span>下期你看谁</span></div></div></div>
        </div>
      </div></div>
      <ul id="comments"><li class="comment-item" data-cid="c1"><div class="reply-doc"><div class="bg-img-green"><h4><a href="/people/u1/">甲</a></h4></div><p class="reply-content">一楼</p></div></li></ul>
      ${replyForm(true)}
    </div></body></html>`;

    const quiz = { id: '11561595', title: '《歌手》冠军是谁', input_type: 'text', posted_user_count: 6925, posted_answer: '', correct_answer: '', user_stat: {} };
    const poll = {
      id: '11570643',
      title: '下期你看谁',
      vote_limit: 1,
      voted_user_count: 10,
      options: [
        { id: '1', title: '甲', voted_user_count: 6, is_voted: false },
        { id: '2', title: '乙', voted_user_count: 4, is_voted: false },
      ],
    };
    const calls: Array<{ url: string; body: string }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, body: String(init?.body ?? '') });
      const json = (data: unknown): Response =>
        new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json' } });
      if (url.includes('/ceorl/poll/question/11561595/answer')) {
        return json({ ...quiz, posted_answer: '那英', correct_answer: '那英' });
      }
      if (url.includes('/ceorl/poll/question/11561595')) return json(quiz);
      if (url.includes('/ceorl/poll/11570643/vote')) {
        return json({ ...poll, options: poll.options.map((o) => ({ ...o, is_voted: o.id === '1' })) });
      }
      if (url.includes('/ceorl/poll/11570643')) return json(poll);
      return new Response(html, { status: 200 });
    }) as typeof fetch;

    const { dom, shadow } = bootTopic(html, 'https://www.douban.com/group/topic/9/');
    await new Promise((r) => setTimeout(r, 60));

    // 两件挂件都换成了我们自己的卡片，空壳已经不在正文里
    expect(shadow.textContent).toContain('填空答题');
    expect(shadow.textContent).toContain('《歌手》冠军是谁');
    expect(shadow.textContent).toContain('下期你看谁');

    // 重绘一次（换字号会触发整页重绘）之后，答题卡片必须还在：
    // 以前只在挂载后往空槽里注入，任何重绘都会把它抹掉——「闪一下就没了」
    shadow.querySelector<HTMLElement>('[data-act="font-size"]')!.click();
    expect(shadow.querySelector('.nu-entity')).toBeTruthy();
    expect(shadow.textContent).toContain('《歌手》冠军是谁');

    // 填答案 → 提交 → 立刻能看答案与对错
    const input = shadow.querySelector<HTMLTextAreaElement>('[data-entity-input="11561595"]')!;
    input.value = '那英';
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    shadow.querySelector<HTMLElement>('[data-act="entity-submit"][data-eid="11561595"]')!.click();
    await new Promise((r) => setTimeout(r, 60));
    expect(calls.some((c) => c.url.includes('/question/11561595/answer') && c.body.includes('answer'))).toBe(true);
    expect(shadow.textContent).toContain('答对了');
    expect(shadow.textContent).toContain('正确答案');

    // 投票：选一项 → 按钮出现 → 投完显示票数与百分比
    shadow.querySelector<HTMLElement>('[data-poll-opt="11570643"]')!.click();
    await new Promise((r) => setTimeout(r, 20));
    shadow.querySelector<HTMLElement>('[data-act="entity-vote"][data-eid="11570643"]')!.click();
    await new Promise((r) => setTimeout(r, 60));
    expect(shadow.textContent).toContain('已投票');
    expect(shadow.textContent).toContain('60.0%');
  });

  it('引用「只发图没打字」的楼层：按 data-ref-cid 跳过去，不是靠文字匹配', async () => {
    const html = `<!doctype html><html><body><div id="content">
      <h1>引用测试楼</h1>
      <div class="topic-content"><div class="topic-doc">
        <h3><span class="from">来自: <a href="/people/op1/">楼主</a></span></h3>
        <div class="topic-richtext"><p>主楼</p></div>
      </div></div>
      <ul id="comments">
        <li class="comment-item" data-cid="img1"><div class="reply-doc">
          <div class="bg-img-green"><h4><a href="/people/u1/">发图的</a></h4></div>
          <p class="reply-content"><img src="https://img.example/only.png" /></p>
        </div></li>
        <li class="comment-item" data-cid="q1"><div class="reply-doc">
          <div class="bg-img-green"><h4><a href="/people/u2/">引用的</a></h4></div>
          <div class="reply-quote"><div class="reply-quote-content" data-ref-cid="img1" data-author-id="u1">
            <span class="all">[图片]</span></div></div>
          <p class="reply-content">楼上那张图</p>
        </div></li>
      </ul>
      ${replyForm(true)}
    </div></body></html>`;
    globalThis.fetch = (async () => new Response(html, { status: 200 })) as typeof fetch;

    const { dom, shadow } = bootTopic(html, 'https://www.douban.com/group/topic/9/');
    (dom.window.Element.prototype as unknown as { scrollIntoView?: () => void }).scrollIntoView = () => {};
    const quote = shadow.querySelector<HTMLElement>('.nu-quote')!;
    expect(quote.dataset['qcid']).toBe('img1');
    quote.click();
    await new Promise((r) => setTimeout(r, 10));

    // 跳到那一层并高亮，而不是弹「不在缓存里」
    const target = shadow.querySelector<HTMLElement>('.nu-comment[data-cid="img1"]')!;
    expect(target.classList.contains('flash')).toBe(true);
    expect(shadow.textContent).not.toContain('被引用的楼层不在已缓存的页里');
    void dom;
  });

  it('引用块：混合回复显示原文（超 50 字折叠可展开）+ 缩略图，纯图引用只显示缩略图', async () => {
    const longText = '这是一段被引用的原文，写得比较长，需要折叠起来看。'.repeat(3);
    const imgUrl = 'https://img.example/quoted.png';
    const html = `<!doctype html><html><body><div id="content">
      <h1>引用展示测试</h1>
      <div class="topic-content"><div class="topic-doc">
        <h3><span class="from">来自: <a href="/people/op1/">楼主</a></span></h3>
        <div class="topic-richtext"><p>主楼</p></div>
      </div></div>
      <ul id="comments">
        <li class="comment-item" data-cid="mixed"><div class="reply-doc">
          <div class="bg-img-green"><h4><a href="/people/u1/">写字的</a></h4></div>
          <p class="reply-content">${longText}<img src="${imgUrl}" /></p>
        </div></li>
        <li class="comment-item" data-cid="imgonly"><div class="reply-doc">
          <div class="bg-img-green"><h4><a href="/people/u2/">发图的</a></h4></div>
          <p class="reply-content"><img src="https://img.example/only.png" /></p>
        </div></li>
        <li class="comment-item" data-cid="qA"><div class="reply-doc">
          <div class="bg-img-green"><h4><a href="/people/u3/">引用混合</a></h4></div>
          <div class="reply-quote"><div class="reply-quote-content" data-ref-cid="mixed" data-author-id="u1">
            <span class="all">${longText.slice(0, 12)}</span></div></div>
          <p class="reply-content">引用上面那段</p>
        </div></li>
        <li class="comment-item" data-cid="qB"><div class="reply-doc">
          <div class="bg-img-green"><h4><a href="/people/u4/">引用图片</a></h4></div>
          <div class="reply-quote"><div class="reply-quote-content" data-ref-cid="imgonly" data-author-id="u2">
            <span class="all">[图片]</span></div></div>
          <p class="reply-content">引用上面那张</p>
        </div></li>
      </ul>
      ${replyForm(true)}
    </div></body></html>`;
    globalThis.fetch = (async () => new Response(html, { status: 200 })) as typeof fetch;

    const { dom, shadow } = bootTopic(html, 'https://www.douban.com/group/topic/9/');
    (dom.window.Element.prototype as unknown as { scrollIntoView?: () => void }).scrollIntoView = () => {};

    // 混合引用：显示被引用楼层的完整原文（折叠）+ 它自己的缩略图
    const quotes = Array.from(shadow.querySelectorAll<HTMLElement>('.nu-quote'));
    expect(quotes).toHaveLength(2);
    const mixed = quotes[0]!;
    expect(mixed.dataset['qcid']).toBe('mixed');
    const textEl = mixed.querySelector<HTMLElement>('.nu-quote-text')!;
    // 折叠态：比原文短，且有「展开」
    expect(textEl.textContent!.length).toBeLessThan(longText.length);
    const more = mixed.querySelector<HTMLElement>('.nu-quote-more')!;
    expect(more.textContent).toBe('展开');
    more.click();
    expect(mixed.querySelector<HTMLElement>('.nu-quote-text')!.textContent).toContain(longText.slice(0, 30));
    expect(mixed.querySelector<HTMLElement>('.nu-quote-more')!.textContent).toBe('收起');

    const thumb = mixed.querySelector<HTMLImageElement>('.nu-quote-thumb')!;
    expect(thumb.getAttribute('data-da-img')).toBe(imgUrl);
    // 点缩略图 → 开灯箱（不是跳楼层）
    thumb.click();
    expect(dom.window.document.getElementById('da-lightbox-host')).toBeTruthy();

    // 纯图引用：只有缩略图，不硬塞昵称
    const imgOnly = quotes[1]!;
    expect(imgOnly.querySelectorAll('.nu-quote-thumb')).toHaveLength(1);
    expect(imgOnly.querySelector('.nu-quote-text')!.textContent).not.toContain('发图的');

    // 点空白处 → 跳回被引用楼层并高亮
    textEl.click();
    expect(shadow.querySelector<HTMLElement>('.nu-comment[data-cid="mixed"]')!.classList.contains('flash')).toBe(true);
  });

  it('宿主在 document-start 蒙的启动遮罩，会在挂载后摘掉（这就是闪原网页的根）', async () => {
    const html = talksPage(0, 1, 1, ['c1'], replyForm(true)).replace(
      '<body>',
      '<body><style id="da-boot-mask">html{background:#F7F9F7}body{visibility:hidden!important}</style>',
    );
    globalThis.fetch = (async () => new Response(html, { status: 200 })) as typeof fetch;
    const { dom, shadow } = bootTopic(html, 'https://www.douban.com/group/topic/9/');

    // 遮罩必须已经摘掉，否则整页（包括我们的壳）都是隐藏的
    expect(dom.window.document.getElementById('da-boot-mask')).toBeNull();
    expect(shadow.querySelector('.nu-topic-title')).toBeTruthy();
  });

  it('豆瓣标「已折叠」的回复默认照常显示，只有自己点收起才隐藏', async () => {
    const html = `<!doctype html><html><body><div id="content">
      <h1>折叠测试楼</h1>
      <div class="topic-content"><div class="topic-doc">
        <h3><span class="from">来自: <a href="/people/op1/">楼主</a></span></h3>
        <div class="topic-richtext"><p>主楼</p></div>
      </div></div>
      <ul id="comments">
        <li class="comment-item" data-cid="c1"><div class="reply-doc">
          <div class="bg-img-green"><h4><a href="/people/u1/">甲</a></h4></div>
          <p class="reply-content">正常回复</p>
        </div></li>
        <li class="comment-item folded" data-cid="c2"><div class="reply-doc">
          <div class="bg-img-green"><h4><a href="/people/u2/">乙</a></h4></div>
          <div class="folded-tip">该回复已被折叠</div>
          <p class="reply-content">折叠了但我还是要看的内容</p>
        </div></li>
      </ul>
    </div></body></html>`;
    globalThis.fetch = (async () => new Response(html, { status: 200 })) as typeof fetch;

    const { shadow } = bootTopic(html, 'https://www.douban.com/group/topic/9/');

    // 折叠 ≠ 删除：正文默认就在，不点也能读
    const folded = shadow.querySelector<HTMLElement>('[data-role="comment-body"][data-cid="c2"]');
    expect(folded).toBeTruthy();
    expect(folded!.style.display).not.toBe('none');
    expect(folded!.textContent).toContain('折叠了但我还是要看的内容');
    // 正常楼层不受影响
    expect(shadow.textContent).toContain('正常回复');

    // 提示写明是「豆瓣折叠」，并且可以手动收起/展开
    const tip = shadow.querySelector<HTMLElement>('.nu-folded-tip')!;
    expect(tip.textContent).toContain('豆瓣折叠了这条');
    tip.click();
    expect(shadow.querySelector<HTMLElement>('[data-role="comment-body"][data-cid="c2"]')!.style.display).toBe('none');
    expect(shadow.querySelector<HTMLElement>('.nu-folded-tip')!.textContent).toContain('点击展开');
    shadow.querySelector<HTMLElement>('.nu-folded-tip')!.click();
    expect(shadow.querySelector<HTMLElement>('[data-role="comment-body"][data-cid="c2"]')!.style.display).not.toBe('none');
  });

  it('第 2 页打开时，点「加载第 1 页」会把上一页拼到最前面，楼层连成一条线', async () => {
    const page2 = talksPage(100, 2, 3, ['p2a', 'p2b'], replyForm(true));
    const page1 = talksPage(0, 1, 3, ['p1a', 'p1b', 'p1c'], replyForm(true));

    const fetched: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      fetched.push(String(input));
      return new Response(page1, { status: 200 });
    }) as typeof fetch;

    const { shadow } = bootTopic(page2, 'https://www.douban.com/group/topic/777/?start=100');

    // 第 2 页自己的 2 层
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(2);
    expect(shadow.querySelectorAll('.nu-floor-num')[0]?.textContent).toBe('#101');

    const prevBtn = shadow.querySelector<HTMLElement>('[data-act="load-prev"]');
    expect(prevBtn?.textContent).toContain('第 1 页');
    prevBtn!.click();
    await new Promise((r) => setTimeout(r, 20));

    expect(fetched[0]).not.toContain('start=100');
    const floors = Array.from(shadow.querySelectorAll('.nu-floor-num')).map((el) => el.textContent);
    expect(floors).toEqual(['#1', '#2', '#3', '#101', '#102']);
    // 已经不是第 1 页了，往上加载按钮要收起来
    expect(shadow.querySelector('[data-act="load-prev"]')).toBeNull();
  });

  it('页首继续上滑（下拉手势）等于「进上一页」，不是刷新整页', async () => {
    const page2 = talksPage(100, 2, 2, ['p2a'], replyForm(true));
    const page1 = talksPage(0, 1, 2, ['p1a'], replyForm(true));

    const fetched: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      fetched.push(String(input));
      return new Response(page1, { status: 200 });
    }) as typeof fetch;

    const { dom, shadow } = bootTopic(page2, 'https://www.douban.com/group/topic/777/?start=100');
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(1);

    const touch = (type: string, clientY: number): Event => {
      const ev = new dom.window.Event(type, { cancelable: true, bubbles: true }) as Event & { touches: unknown[] };
      Object.defineProperty(ev, 'touches', {
        value: type === 'touchend' ? [] : [{ clientX: 0, clientY }],
      });
      return ev;
    };

    dom.window.dispatchEvent(touch('touchstart', 100));
    dom.window.dispatchEvent(touch('touchmove', 140));
    dom.window.dispatchEvent(touch('touchmove', 200));
    // 拉满时提示条要亮出来
    expect(shadow.querySelector('.nu-pull-hint')?.classList.contains('ready')).toBe(true);
    dom.window.dispatchEvent(touch('touchend', 200));
    await new Promise((r) => setTimeout(r, 20));

    // 第 1 页就是不带宽度的地址（没有 start 参数），不能再去请求 start=100
    expect(fetched[0]).not.toContain('start=100');
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(2);
  });

  it('验证码：图独占一行，输入框吃满剩余宽度并自动获得焦点（别再被挤成一个字母宽）', async () => {
    const initial = talksPage(0, 1, 1, ['c1'], replyForm(true));
    // 发帖被要求验证码时，豆瓣返回的页面里带这一块
    const withCaptcha = talksPage(
      0,
      1,
      1,
      ['c1'],
      `${replyForm(true)}
       <div class="captcha_block">
         <img id="captcha_image" src="https://www.douban.com/misc/captcha?id=abc&size=s" />
         <input type="hidden" name="captcha-id" value="cap-1" />
       </div>`,
    );
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      if ((init?.method ?? 'GET').toUpperCase() === 'POST') return new Response(withCaptcha, { status: 200 });
      return new Response(initial, { status: 200 });
    }) as typeof fetch;

    const { shadow } = bootTopic(initial, 'https://www.douban.com/group/topic/777/');
    shadow.querySelector<HTMLElement>('[data-act="open-reply"]')!.click();
    shadow.querySelector<HTMLTextAreaElement>('.nu-reply-textarea')!.value = '发一条试试';
    shadow.querySelector<HTMLElement>('[data-r="send"]')!.click();
    await new Promise((r) => setTimeout(r, 80));

    const img = shadow.querySelector<HTMLImageElement>('.nu-captcha-img');
    const row = shadow.querySelector<HTMLElement>('.nu-captcha-row');
    expect(img).toBeTruthy();
    expect(row).toBeTruthy();
    // 图必须在输入框那一行之外，否则它会把输入框挤成一个字母宽
    expect(img && row ? row.contains(img) : true).toBe(false);
    expect(img?.closest('.nu-captcha-row')).toBeNull();
    expect(row?.querySelector('.nu-captcha-input')).toBeTruthy();
    expect(row?.textContent ?? '').toContain('换一张');

    // 验证码一出现就把光标放进去，不用再点一下
    expect(shadow.activeElement?.className ?? '').toContain('nu-captcha-input');

    // 样式层面也写死：图整行、输入框吃剩余宽度
    const css = shadow.querySelector('style')?.textContent ?? '';
    expect(css).toMatch(/\.nu-captcha-img\s*\{[^}]*flex:\s*1 1 100%/);
    expect(css).toMatch(/\.nu-captcha-row\s*\{[^}]*flex:\s*1 1 100%/);
    expect(css).toMatch(/\.nu-captcha-input\s*\{[^}]*min-width:\s*0/);
  });

  it('回帖抽屉：图片按豆瓣的真实字段 img 随 add_comment 一起提交；验证码仍就地输入', async () => {
    const withCaptcha = talksPage(
      0,
      1,
      1,
      ['c1'],
      `${replyForm(true)}
       <div class="captcha_block">
         <img id="captcha_image" src="https://www.douban.com/misc/captcha?id=abc&size=s" />
         <input type="hidden" name="captcha-id" value="cap-1" />
       </div>`,
    );
    const captchaHtml = `<html><body><img id="captcha_image" src="/misc/captcha?id=xyz" /><input type="hidden" name="captcha-id" value="cap-2" /></body></html>`;
    const okHtml = talksPage(0, 1, 1, ['c1', 'c2'], replyForm(true));

    const posts: Array<{ url: string; body: BodyInit | null | undefined }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if ((init?.method ?? 'GET').toUpperCase() === 'POST') {
        posts.push({ url: String(input), body: init?.body });
        return new Response(posts.length === 1 ? captchaHtml : okHtml, { status: 200 });
      }
      return new Response(okHtml, { status: 200 });
    }) as typeof fetch;

    const { dom, shadow } = bootTopic(withCaptcha, 'https://www.douban.com/group/topic/777/');

    shadow.querySelector<HTMLElement>('[data-act="open-reply"]')!.click();
    expect(shadow.querySelector('.nu-reply-sheet')).toBeTruthy();
    expect(shadow.querySelector('.nu-captcha-img')?.getAttribute('src')).toContain('captcha');
    expect(shadow.querySelector('[data-r="pick"]')?.textContent).toContain('添加图片');

    // 选一张图（现在图片直接随表单提交，不再需要页面上传器）
    const fileInput = shadow.querySelector<HTMLInputElement>('input[data-role="file"]')!;
    const file = new File(['fake-png'], 'shot.png', { type: 'image/png' });
    Object.defineProperty(fileInput, 'files', { value: [file], configurable: true });
    fileInput.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    expect(shadow.querySelector('.nu-attach-chip')?.textContent).toContain('shot.png');

    shadow.querySelector<HTMLTextAreaElement>('.nu-reply-textarea')!.value = '这楼说得对';
    shadow.querySelector<HTMLInputElement>('.nu-captcha-input')!.value = 'ab12';
    shadow.querySelector<HTMLElement>('[data-r="send"]')!.click();
    await new Promise((r) => setTimeout(r, 60));

    expect(posts).toHaveLength(1);
    expect(posts[0]?.url).toContain('/group/topic/777/add_comment');
    // 实测：豆瓣的图片字段叫 img，随 add_comment 一起 multipart 提交（没有单独上传接口）
    const body = posts[0]?.body;
    expect(body).toBeInstanceOf(FormData);
    const fd = body as FormData;
    // 现场实测：真实表单里的 file 输入 name 就是 img（隐藏的 .img-upload-input）
    expect(fd.get('img')).toBeInstanceOf(File);
    expect(fd.get('file')).toBeNull();
    expect(fd.get('rv_comment')).toBe('这楼说得对');
    expect(fd.get('ck')).toBe('ck_777');

    // 服务端要求换新验证码 → 抽屉仍在，换成新的 captcha-id 再发
    expect(shadow.querySelector('.nu-reply-error')?.textContent).toContain('验证码');
    shadow.querySelector<HTMLInputElement>('.nu-captcha-input')!.value = 'zz99';
    shadow.querySelector<HTMLElement>('[data-r="send"]')!.click();
    await new Promise((r) => setTimeout(r, 60));

    expect(posts).toHaveLength(2);
    const second = posts[1]?.body;
    const secondText = second instanceof FormData ? String(second.get('captcha-solution')) : new URLSearchParams(String(second)).get('captcha-solution');
    expect(secondText).toBe('zz99');
    expect(shadow.querySelector('.nu-reply-sheet')).toBeNull();
  });

  it('回帖抽屉：只选图不打字也能发出去，且回读确认图片真的落在新楼层里', async () => {
    const withForm = talksPage(0, 1, 1, ['c1'], replyForm(true));
    // 回读时最后一层是我发的、带一张图（只发图没有文字，只能靠作者认领）
    const after = talksPage(0, 1, 2, ['c1', 'c2'], `${replyForm(true)}`)
      .replace('<div class="cmt-content">9楼</div>', '<div class="cmt-content"><img src="https://img9.doubanio.com/view/photo/x.jpg" /></div>');

    const posts: Array<{ url: string; body: BodyInit | null | undefined }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if ((init?.method ?? 'GET').toUpperCase() === 'POST') {
        posts.push({ url: String(input), body: init?.body });
        return new Response(after, { status: 200 });
      }
      return new Response(posts.length > 0 ? after : withForm, { status: 200 });
    }) as typeof fetch;

    const { dom, shadow } = bootTopic(withForm, 'https://www.douban.com/group/topic/777/');
    shadow.querySelector<HTMLElement>('[data-act="open-reply"]')!.click();
    const fileInput = shadow.querySelector<HTMLInputElement>('input[data-role="file"]')!;
    const file = new File(['fake-png'], 'only.png', { type: 'image/png' });
    Object.defineProperty(fileInput, 'files', { value: [file], configurable: true });
    fileInput.dispatchEvent(new dom.window.Event('change', { bubbles: true }));

    shadow.querySelector<HTMLElement>('[data-r="send"]')!.click();
    await new Promise((r) => setTimeout(r, 80));

    // 有图无字也照发，不会因为「空回复」被拦下
    expect(posts).toHaveLength(1);
    const fd = posts[0]?.body as FormData;
    expect(fd).toBeInstanceOf(FormData);
    expect(fd.get('img')).toBeInstanceOf(File);
    expect(fd.get('rv_comment')).toBe('');
    expect(shadow.querySelector('.nu-reply-sheet')).toBeNull();
  });

  it('回帖抽屉：页面里没有 file 输入时，图片仍然落到豆瓣认的 img 字段', async () => {
    // 老代码在这种情况下退回 file，服务端直接把图丢掉 —— 必须退回 img
    const withForm = talksPage(0, 1, 1, ['c1'], replyForm(false));
    const posts: Array<BodyInit | null | undefined> = [];
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      if ((init?.method ?? 'GET').toUpperCase() === 'POST') {
        posts.push(init?.body);
        return new Response(talksPage(0, 1, 1, ['c1'], replyForm(false)), { status: 200 });
      }
      return new Response(withForm, { status: 200 });
    }) as typeof fetch;

    const { dom, shadow } = bootTopic(withForm, 'https://www.douban.com/group/topic/777/');
    shadow.querySelector<HTMLElement>('[data-act="open-reply"]')!.click();
    const fileInput = shadow.querySelector<HTMLInputElement>('input[data-role="file"]')!;
    const file = new File(['fake-png'], 'noform.png', { type: 'image/png' });
    Object.defineProperty(fileInput, 'files', { value: [file], configurable: true });
    fileInput.dispatchEvent(new dom.window.Event('change', { bubbles: true }));

    shadow.querySelector<HTMLTextAreaElement>('.nu-reply-textarea')!.value = '没有 file 输入';
    shadow.querySelector<HTMLElement>('[data-r="send"]')!.click();
    await new Promise((r) => setTimeout(r, 80));

    expect(posts).toHaveLength(1);
    const fd = posts[0] as FormData;
    expect(fd).toBeInstanceOf(FormData);
    expect(fd.get('img')).toBeInstanceOf(File);
    expect(fd.get('file')).toBeNull();
  });

  it('回帖抽屉：webp 当场拦下并说明原因，缺 MIME 的 png 补好类型照发', async () => {
    const withForm = talksPage(0, 1, 1, ['c1'], replyForm(true));
    const posts: Array<BodyInit | null | undefined> = [];
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      if ((init?.method ?? 'GET').toUpperCase() === 'POST') {
        posts.push(init?.body);
        return new Response(withForm, { status: 200 });
      }
      return new Response(withForm, { status: 200 });
    }) as typeof fetch;

    const { dom, shadow } = bootTopic(withForm, 'https://www.douban.com/group/topic/777/');
    shadow.querySelector<HTMLElement>('[data-act="open-reply"]')!.click();
    const fileInput = shadow.querySelector<HTMLInputElement>('input[data-role="file"]')!;

    // 1）webp：豆瓣不收，必须当场说清楚，而不是发出去被丢掉
    const webp = new File(['x'], 'a.webp', { type: 'image/webp' });
    Object.defineProperty(fileInput, 'files', { value: [webp], configurable: true });
    fileInput.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    expect(shadow.querySelector('.nu-attach-chip')).toBeNull();
    expect(shadow.querySelector('.nu-reply-error')?.textContent).toContain('WEBP');

    // 2）没有 MIME 的 png：按扩展名补齐，然后能发出去
    //    注意：上一步报错重绘过抽屉，旧的 file 输入已经不在 DOM 里，必须重新取
    const png = new File(['png-bytes'], 'shot.png');
    expect(png.type).toBe('');
    const fileInput2 = shadow.querySelector<HTMLInputElement>('input[data-role="file"]')!;
    Object.defineProperty(fileInput2, 'files', { value: [png], configurable: true });
    fileInput2.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    expect(shadow.querySelector('.nu-attach-chip')?.textContent).toContain('shot.png');

    shadow.querySelector<HTMLTextAreaElement>('.nu-reply-textarea')!.value = '补好类型再发';
    shadow.querySelector<HTMLElement>('[data-r="send"]')!.click();
    await new Promise((r) => setTimeout(r, 80));

    expect(posts).toHaveLength(1);
    const sent = (posts[0] as FormData).get('img') as File;
    expect(sent).toBeInstanceOf(File);
    expect(sent.type).toBe('image/png');
  });

  it('回帖成功：楼内原有「该评论已被删除」占位符、正文/标题敏感词及重定向页验证码均不误报失败', async () => {
    const withDeletedInThread = talksPage(0, 1, 1, ['c1', 'c2'], replyForm(false))
      .replace('<h1>分页测试楼</h1>', '<h1>关于某发言已被删除的讨论</h1>')
      .replace('第 1 层内容', '该评论已被删除')
      .replace('第 2 层内容', '没有权限也需要登录太频繁');
    const redirectedTopicWithCaptcha = talksPage(
      0,
      1,
      1,
      ['c1', 'c2', 'c3'],
      `${replyForm(false)}<img id="captcha_image" src="/misc/captcha?id=bottom" /><input type="hidden" name="captcha-id" value="cap-bottom" />`,
    ).replace('第 1 层内容', '该评论已被删除');

    // 1) 重定向回帖子页（resp.redirected=true + resp.url=/group/topic/777/...）
    let mode: 'redirect' | 'inline-topic' | 'reject' = 'redirect';
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      if ((init?.method ?? 'GET').toUpperCase() === 'POST') {
        if (mode === 'redirect') {
          const resp = new Response(redirectedTopicWithCaptcha, { status: 200 });
          Object.defineProperty(resp, 'redirected', { value: true });
          Object.defineProperty(resp, 'url', { value: 'https://www.douban.com/group/topic/777/?start=0#last' });
          return resp;
        }
        if (mode === 'inline-topic') {
          // 模拟未标 redirected 的同源/垫片响应，页面楼层内含「已被删除」
          return new Response(withDeletedInThread, { status: 200 });
        }
        // 真正的拒绝页（不是帖子内容，提示在 #content 里）
        return new Response('<html><body><div id="content"><p>你要回应的发言已被删除</p></div></body></html>', {
          status: 200,
        });
      }
      return new Response(withDeletedInThread, { status: 200 });
    }) as typeof fetch;

    const { shadow } = bootTopic(withDeletedInThread, 'https://www.douban.com/group/topic/777/');

    // 回复楼内发言 c2（带 ref_cid）
    shadow.querySelectorAll<HTMLElement>('[data-act="reply-comment"]')[1]!.click();
    shadow.querySelector<HTMLTextAreaElement>('.nu-reply-textarea')!.value = '回复这层';
    shadow.querySelector<HTMLElement>('[data-r="send"]')!.click();
    await new Promise((r) => setTimeout(r, 80));
    expect(shadow.querySelector('.nu-reply-sheet')).toBeNull();

    // 2) 非重定向帖子页也不误报
    mode = 'inline-topic';
    shadow.querySelector<HTMLElement>('[data-act="open-reply"]')!.click();
    shadow.querySelector<HTMLTextAreaElement>('.nu-reply-textarea')!.value = '再发一条';
    shadow.querySelector<HTMLElement>('[data-r="send"]')!.click();
    await new Promise((r) => setTimeout(r, 80));
    expect(shadow.querySelector('.nu-reply-sheet')).toBeNull();

    // 3) 豆瓣真的返回拒绝页时，依然如实报「豆瓣拒绝：已被删除」
    mode = 'reject';
    shadow.querySelector<HTMLElement>('[data-act="open-reply"]')!.click();
    shadow.querySelector<HTMLTextAreaElement>('.nu-reply-textarea')!.value = '应报错';
    shadow.querySelector<HTMLElement>('[data-r="send"]')!.click();
    await new Promise((r) => setTimeout(r, 80));
    expect(shadow.querySelector('.nu-reply-sheet')).toBeTruthy();
    expect(shadow.querySelector('.nu-reply-error')?.textContent).toContain('豆瓣拒绝：已被删除');
  });

  it('楼内工具栏只留 4 个入口，其余收进「更多」抽屉（不再需要左右挪）', async () => {
    const page = talksPage(0, 1, 3, ['c1'], replyForm(true));
    globalThis.fetch = (async () => new Response(page, { status: 200 })) as typeof fetch;
    const { shadow } = bootTopic(page, 'https://www.douban.com/group/topic/9/');

    // 栏上：AI / 页码 / 分享 / 字号 / 主题 / 更多
    for (const keep of ['ai', 'page-pick', 'share', 'font-size', 'theme', 'more']) {
      expect(shadow.querySelector(`[data-act="${keep}"]`)).toBeTruthy();
    }
    // 这些不再占工具栏
    for (const gone of ['f-all', 'f-op', 'hot-top5', 'dark']) {
      expect(shadow.querySelector(`[data-act="${gone}"]`)).toBeNull();
    }

    // 全楼/楼主 与 高赞 收进「更多」
    shadow.querySelector<HTMLElement>('[data-act="more"]')!.click();
    const sheet = shadow.querySelector('.nu-sheet')!;
    expect(sheet.querySelector('[data-more="hot"]')).toBeTruthy();
    expect(sheet.querySelector('[data-more="filter"][data-filter="all"]')?.textContent).toBe('全楼');
    expect(sheet.querySelector('[data-more="filter"][data-filter="op"]')?.textContent).toBe('只看楼主');
  });

  it('主题下拉：六套可选，浅绿只换阅读区、深蓝连原网页一起转暗', async () => {
    const page = talksPage(0, 1, 1, ['c1'], replyForm(true));
    globalThis.fetch = (async () => new Response(page, { status: 200 })) as typeof fetch;
    const { dom, shadow } = bootTopic(page, 'https://www.douban.com/group/topic/9/');
    const chromeThemes: string[] = [];
    (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
      setChromeTheme: (t: string) => chromeThemes.push(t),
    };

    shadow.querySelector<HTMLElement>('[data-act="theme"]')!.click();
    const items = shadow.querySelectorAll('[data-theme-id]');
    expect(items).toHaveLength(6);
    expect(shadow.textContent).toContain('浅绿');
    expect(shadow.textContent).toContain('米色');

    shadow.querySelector<HTMLElement>('[data-theme-id="mint"]')!.click();
    let wrap = shadow.querySelector('.nu-wrap')!;
    expect(wrap.getAttribute('data-theme')).toBe('mint');
    expect(wrap.classList.contains('dark')).toBe(false);
    expect(dom.window.localStorage.getItem('da_theme_v1')).toBe('mint');

    shadow.querySelector<HTMLElement>('[data-act="theme"]')!.click();
    shadow.querySelector<HTMLElement>('[data-theme-id="night"]')!.click();
    wrap = shadow.querySelector('.nu-wrap')!;
    expect(wrap.getAttribute('data-theme')).toBe('night');
    expect(wrap.classList.contains('dark')).toBe(true);
    // 原生壳（标题栏/底栏）也要跟着换：桥里有 setChromeTheme 就必须被调到
    expect(chromeThemes).toContain('mint');
    expect(chromeThemes).toContain('night');
  });

  it('切主题（哪怕都是浅色系）也同步通知 AI 面板，并且 __daSyncNativeHideAi 能补藏后到的面板按钮', async () => {
    const page = talksPage(0, 1, 1, ['c1'], replyForm(true));
    globalThis.fetch = (async () => new Response(page, { status: 200 })) as typeof fetch;
    const { dom, shadow } = bootTopic(page, 'https://www.douban.com/group/topic/9/');
    const panelThemes: string[] = [];
    (dom.window as unknown as { __daSyncPanelTheme?: (t: string) => void }).__daSyncPanelTheme = (t: string) => {
      panelThemes.push(t);
    };

    shadow.querySelector<HTMLElement>('[data-act="theme"]')!.click();
    shadow.querySelector<HTMLElement>('[data-theme-id="sepia"]')!.click();
    expect(panelThemes).toContain('sepia');

    // 模拟异步延后挂载的 #douban-ai-analyzer-host
    const aiHost = dom.window.document.createElement('div');
    aiHost.id = 'douban-ai-analyzer-host';
    dom.window.document.body.appendChild(aiHost);
    (dom.window as unknown as { __daSyncNativeHideAi?: () => void }).__daSyncNativeHideAi?.();
    expect(aiHost.classList.contains('da-hide-trigger')).toBe(true);
  });

  it('桥晚一步挂上时，原生壳配色也会补发（不会整次启动停在宿主默认色）', async () => {
    const page = talksPage(0, 1, 1, ['c1'], replyForm(true));
    globalThis.fetch = (async () => new Response(page, { status: 200 })) as typeof fetch;
    const { dom } = bootTopic(page, 'https://www.douban.com/group/topic/9/');
    // 选了浅绿之后重新挂载一次：挂载那一刻桥还不存在
    dom.window.document.getElementById('da-native-root')!.remove();
    dom.window.localStorage.setItem('da_theme_v1', 'mint');
    installNativeViews();
    const chromeThemes: string[] = [];
    (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
      setChromeTheme: (t: string) => chromeThemes.push(t),
    };
    await new Promise((r) => setTimeout(r, 400));
    expect(chromeThemes).toContain('mint');
  });

  it('分享：抽屉里能给官方 App 链接，复制走原生桥', async () => {
    const page = talksPage(0, 1, 1, ['c1'], replyForm(true));
    globalThis.fetch = (async () => new Response(page, { status: 200 })) as typeof fetch;
    const { dom, shadow } = bootTopic(page, 'https://www.douban.com/group/topic/508297693/');
    const copied: string[] = [];
    (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
      copyText: (text: string) => copied.push(text),
    };

    shadow.querySelector<HTMLElement>('[data-act="share"]')!.click();
    const sheet = shadow.querySelector('.nu-sheet')!;
    expect(sheet.textContent).toContain('复制 App 链接');
    expect(sheet.textContent).toContain('doubanapp/dispatch');
    shadow.querySelector<HTMLElement>('[data-share="app"]')!.click();
    await new Promise((r) => setTimeout(r, 10));

    expect(copied).toEqual([
      'https://www.douban.com/doubanapp/dispatch?uri=/group/topic/508297693/&dt_dapp=1',
    ]);
  });

  it('进楼会记进「最近看过」，并按阅读位置带上 da_floor', async () => {
    const page = talksPage(0, 1, 1, ['c1'], replyForm(true));
    globalThis.fetch = (async () => new Response(page, { status: 200 })) as typeof fetch;
    const { dom } = bootTopic(page, 'https://www.douban.com/group/topic/12345/');
    expect(dom.window.localStorage.getItem('da_topic_history_v1') ?? '').toContain('12345');
  });

  it('正文字号三档：点 Aa 打开抽屉直接选，选完记住（只影响阅读区）', async () => {
    const page = talksPage(0, 1, 1, ['c1'], replyForm(true));
    globalThis.fetch = (async () => new Response(page, { status: 200 })) as typeof fetch;
    const { dom, shadow } = bootTopic(page, 'https://www.douban.com/group/topic/9/');

    const chip = shadow.querySelector<HTMLElement>('[data-act="font-size"]')!;
    expect(chip.textContent).toContain('Aa 中');

    chip.click();
    const sheet = shadow.querySelector<HTMLElement>('.nu-sheet')!;
    expect(sheet).toBeTruthy();
    // 抽屉里三档都在，并且标出当前档
    const opts = Array.from(sheet.querySelectorAll<HTMLElement>('[data-font]'));
    expect(opts.map((el) => el.dataset['font'])).toEqual(['s', 'm', 'l']);
    expect(opts[1]?.textContent).toContain('当前');

    // 选「大」
    opts[2]!.click();
    expect(
      dom.window.document.getElementById('da-native-root')!.shadowRoot!.querySelector('.nu-wrap')!.getAttribute('data-font-size'),
    ).toBe('l');
    expect(dom.window.localStorage.getItem('da_reading_font_v1')).toBe('l');
    // 抽屉关掉
    expect(shadow.querySelector('.nu-sheet')).toBeNull();
  });

  it('长按 1.5 秒才弹菜单；手指一动就取消（不和下拉刷页抢）', async () => {
    const page = talksPage(0, 1, 1, ['c1'], replyForm(true));
    globalThis.fetch = (async () => new Response(page, { status: 200 })) as typeof fetch;
    const { shadow } = bootTopic(page, 'https://www.douban.com/group/topic/9/');
    const el = shadow.querySelector<HTMLElement>('.nu-comment[data-cid="c1"]')!;
    const win = shadow.ownerDocument.defaultView!;
    const touch = (type: string, x: number, y: number): void => {
      const ev = new win.Event(type, { bubbles: true }) as Event & { touches: unknown[] };
      Object.defineProperty(ev, 'touches', { value: type === 'touchend' ? [] : [{ clientX: x, clientY: y }] });
      el.dispatchEvent(ev);
    };

    // 按 0.8 秒就松手：不弹
    touch('touchstart', 0, 0);
    await new Promise((r) => setTimeout(r, 800));
    expect(shadow.querySelector('.nu-sheet-backdrop')).toBeNull();
    touch('touchend', 0, 0);

    // 手指移动 10px（超过 8px 容差）：即使按满 1.6 秒也不弹
    touch('touchstart', 0, 0);
    touch('touchmove', 0, 10);
    await new Promise((r) => setTimeout(r, 1600));
    expect(shadow.querySelector('.nu-sheet-backdrop')).toBeNull();
    touch('touchend', 0, 10);

    // 老老实实按住 1.6 秒：弹出来
    touch('touchstart', 0, 0);
    await new Promise((r) => setTimeout(r, 1600));
    expect(shadow.querySelector('.nu-sheet-backdrop')).toBeTruthy();
    touch('touchend', 0, 0);

    // 这是别人的楼层（认不出「我」是谁）：只给复制，绝不能给删除
    const menu = shadow.querySelector('.nu-sheet')!;
    expect(menu.textContent).toContain('复制楼层正文');
    expect(menu.textContent).not.toContain('删除这条回复');
  }, 12_000);

  it('「⋯」抽屉里有水王前三和「只看我」筛选，搜索不再藏在这里', async () => {
    const page = talksPage(0, 1, 1, ['c1', 'c2'], replyForm(true));
    globalThis.fetch = (async () => new Response(page, { status: 200 })) as typeof fetch;
    const { shadow } = bootTopic(page, 'https://www.douban.com/group/topic/9/');

    shadow.querySelector<HTMLElement>('[data-act="more"]')!.click();
    expect(shadow.textContent).toContain('本楼水王前三');
    expect(shadow.querySelector('[data-more="filter"][data-filter="mine"]')).toBeTruthy();
    expect(shadow.querySelector('[data-more="filter"][data-filter="op"]')).toBeTruthy();
    // 搜索已经搬到工具栏下面那一行，抽屉里不该再有入口
    expect(shadow.querySelector('[data-more="search"]')).toBeNull();
    expect(shadow.querySelector('[data-role="inline-search"]')).toBeTruthy();
  });

  it('搜索本楼：在已加载楼层里找关键词，点结果滚到那一层', async () => {
    const page = talksPage(0, 1, 1, ['c1', 'c2', 'c3'], replyForm(true)).replace(
      '第 2 层内容',
      '这条里提到了关键词音综',
    );
    globalThis.fetch = (async () => new Response(page, { status: 200 })) as typeof fetch;
    const { shadow } = bootTopic(page, 'https://www.douban.com/group/topic/9/');

    // 搜索框常驻在工具栏下面一行
    const input = shadow.querySelector<HTMLInputElement>('[data-role="inline-search"]')!;
    expect(input).toBeTruthy();
    input.value = '音综';
    input.dispatchEvent(new shadow.ownerDocument.defaultView!.Event('input', { bubbles: true }));
    shadow.querySelector<HTMLElement>('[data-act="search-run"]')!.click();

    const hits = Array.from(shadow.querySelectorAll<HTMLElement>('.nu-search-hit'));
    expect(hits).toHaveLength(1);
    expect(hits[0]!.textContent).toContain('#2');

    hits[0]!.click();
    await new Promise((r) => setTimeout(r, 40));
    // 结果面板收起、目标楼层高亮
    expect(shadow.querySelector('.nu-search-panel')).toBeNull();
    expect(shadow.querySelector('.nu-comment.nu-cid-focus')?.getAttribute('data-cid')).toBe('c2');
  });

  it('搜不到时给明确说明，不是空白', async () => {
    const page = talksPage(0, 1, 1, ['c1'], replyForm(true));
    globalThis.fetch = (async () => new Response(page, { status: 200 })) as typeof fetch;
    const { shadow } = bootTopic(page, 'https://www.douban.com/group/topic/9/');
    const input = shadow.querySelector<HTMLInputElement>('[data-role="inline-search"]')!;
    input.value = '一定搜不到的词';
    input.dispatchEvent(new shadow.ownerDocument.defaultView!.Event('input', { bubbles: true }));
    shadow.querySelector<HTMLElement>('[data-act="search-run"]')!.click();
    expect(shadow.textContent).toContain('没找到');
  });

  it('超过 300 字的正文默认折叠，点「展开全文」就地展开', async () => {
    const longText = '音综楼里的长文。'.repeat(60); // 480 字
    const page = talksPage(0, 1, 1, ['c1'], replyForm(true)).replace('主楼', longText);
    globalThis.fetch = (async () => new Response(page, { status: 200 })) as typeof fetch;
    const { shadow } = bootTopic(page, 'https://www.douban.com/group/topic/9/');

    const body = shadow.querySelector<HTMLElement>('[data-role="op-content"]')!;
    expect(body.classList.contains('nu-clamp')).toBe(true);
    const btn = shadow.querySelector<HTMLElement>('[data-act="expand-text"][data-key="post"]')!;
    expect(btn.textContent).toContain('展开全文（约 480 字）');

    btn.click();
    const bodyAfter = shadow.querySelector<HTMLElement>('[data-role="op-content"]')!;
    expect(bodyAfter.classList.contains('nu-clamp')).toBe(false);
    expect(shadow.querySelector<HTMLElement>('[data-act="expand-text"][data-key="post"]')!.textContent).toBe('收起');
  });

  it('短正文不折叠；自己发的楼层（authorId 与导航里的我一致）会加 mine 高亮', async () => {
    const page = talksPage(0, 1, 2, ['c1', 'c2'], replyForm(true))
      .replace(
        '<body>',
        '<body><div id="db-global-nav"><div class="nav-user-account"><a href="https://www.douban.com/people/10000001/">我</a></div></div>',
      )
      // 第二层是我发的
      .replaceAll('/people/u1/', '/people/10000001/');
    globalThis.fetch = (async () => new Response(page, { status: 200 })) as typeof fetch;
    const { shadow } = bootTopic(page, 'https://www.douban.com/group/topic/9/');
    await new Promise((r) => setTimeout(r, 40));

    expect(shadow.querySelector('[data-act="expand-text"]')).toBeNull();
    const mine = shadow.querySelectorAll('.nu-comment.mine');
    expect(mine).toHaveLength(1);
    expect(mine[0]!.getAttribute('data-cid')).toBe('c2');
    // 不只是左边一条线，昵称后面还挂一个「我」
    expect(mine[0]!.querySelector('.nu-me-badge')?.textContent).toBe('我');
  });

  it('上次读到的那一层后面会画「↑ 上次看到这里」', async () => {
    const page = talksPage(0, 1, 1, ['c1', 'c2', 'c3', 'c4'], replyForm(true));
    globalThis.fetch = (async () => new Response(page, { status: 200 })) as typeof fetch;
    const { dom, shadow } = bootTopic(page, 'https://www.douban.com/group/topic/9/');
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(4);

    // 记下「读到第 2 层」，重进这楼
    writeCachedReadFloor('9', 2);
    dom.window.document.getElementById('da-native-root')!.remove();
    installNativeViews();
    const again = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    const line = again.querySelector<HTMLElement>('.nu-unread-line');
    expect(line).toBeTruthy();
    expect(line!.textContent).toContain('上次看到这里');
    // 分界线要落在第 3 层之前
    const firstAfter = line!.nextElementSibling;
    expect(firstAfter?.getAttribute('data-floor')).toBe('3');
  });

  it('启动耗时打点会写进动作日志（「复制动作日志」能看到真实毫秒数）', async () => {
    const page = talksPage(0, 1, 1, ['c1'], replyForm(true));
    globalThis.fetch = (async () => new Response(page, { status: 200 })) as typeof fetch;
    const { dom } = bootTopic(page, 'https://www.douban.com/group/topic/9/');

    const win = dom.window as unknown as {
      __daRecordTiming?: (name: string, ms: number, stage?: string) => void;
      __daBootTiming?: (text: string) => void;
    };
    expect(typeof win.__daRecordTiming).toBe('function');
    expect(typeof win.__daBootTiming).toBe('function');

    win.__daRecordTiming!('detail', 1234, 'dom');
    win.__daBootTiming!('shim=10 native=210 ready=230');
    const log = readActionLog();
    expect(log.some((e) => e.detail.includes('detail=1234ms(dom)'))).toBe(true);
    expect(log.some((e) => e.detail.includes('native=210'))).toBe(true);
  });

  it('有缓存 uid 时进楼直接用缓存高亮「我」，不再白发一次 GET /group/mine', async () => {
    const page = talksPage(0, 1, 1, ['c1', 'c2'], replyForm(true)).replaceAll('/people/u1/', '/people/10000001/');
    const fetched: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      fetched.push(String(input));
      return new Response(page, { status: 200 });
    }) as typeof fetch;

    const { dom } = bootTopic(page, 'https://www.douban.com/group/topic/9/');
    dom.window.document.getElementById('da-native-root')!.remove();
    dom.window.localStorage.setItem('da_my_uid_v1', '10000001');
    fetched.length = 0;

    installNativeViews();
    await new Promise((r) => setTimeout(r, 40));
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;

    expect(fetched.some((u) => u.includes('/group/mine'))).toBe(false);
    const mine = shadow.querySelectorAll('.nu-comment.mine');
    expect(mine).toHaveLength(1);
    expect(mine[0]!.getAttribute('data-cid')).toBe('c2');
  });

  it('全屏看图的宿主不能被「隐藏原页面」的兜底规则一起藏掉', async () => {
    // v168 加的兜底规则把 body 下所有非白名单节点挪到视口外 + opacity:0，
    // 结果点击图片看起来「没反应」—— 全屏看图浮层也被藏了。
    const src = await import('node:fs').then((m) =>
      m.readFileSync('src/app/native-ui/native-views.ts', 'utf8'),
    );
    expect(src).toContain(':not(#da-lightbox-host)');
  });

  it('本楼水王榜：回复数前三挂金银铜牌，只挂在他们自己的楼层上', async () => {
    const row = (cid: string, uid: string, name: string): string =>
      `<li class="comment-item" data-cid="${cid}"><div class="reply-doc">
        <div class="bg-img-green"><h4><a href="/people/${uid}/">${name}</a></h4></div>
        <p class="reply-content">${cid}</p>
      </div></li>`;
    const comments = [
      row('a1', 'ua', '水王甲'),
      row('b1', 'ub', '银牌乙'),
      row('a2', 'ua', '水王甲'),
      row('c1', 'uc', '铜牌丙'),
      row('a3', 'ua', '水王甲'),
      row('b2', 'ub', '银牌乙'),
      row('c2', 'uc', '铜牌丙'),
    ].join('');
    const page = `<!doctype html><html><body><div id="content">
      <h1>水王榜测试楼</h1>
      <div class="topic-content"><div class="topic-doc">
        <h3><span class="from">来自: <a href="/people/op1/">楼主</a></span></h3>
        <div class="topic-richtext"><p>主楼</p></div>
      </div></div>
      <ul id="comments">${comments}</ul>
      ${replyForm(true)}
    </div></body></html>`;
    globalThis.fetch = (async () => new Response(page, { status: 200 })) as typeof fetch;

    const { shadow } = bootTopic(page, 'https://www.douban.com/group/topic/9/');

    const gold = shadow.querySelectorAll('.nu-water-badge.gold');
    const silver = shadow.querySelectorAll('.nu-water-badge.silver');
    const bronze = shadow.querySelectorAll('.nu-water-badge.bronze');
    // 甲 3 条、乙 2 条、丙 2 条 → 3 / 2 / 2 枚
    expect(gold).toHaveLength(3);
    expect(silver).toHaveLength(2);
    expect(bronze).toHaveLength(2);
    expect(gold[0]!.textContent).toContain('🥇');
    expect(gold[0]!.textContent).toContain('水王');
    expect(gold[0]!.textContent).toContain('3');
    // 只挂在自己那几层：金牌不会跑到乙的楼上
    const silverOwner = silver[0]!.closest('.nu-comment')!.querySelector('.nu-author-name')!.textContent ?? '';
    expect(silverOwner).toContain('银牌乙');
    expect(silver[0]!.querySelector?.('.nu-water-badge.gold')).toBeFalsy();
  });

  it('「↓ 最新」按钮：翻到中间时出现，点了滚到最后一层', async () => {
    const page = talksPage(0, 1, 1, ['c1', 'c2', 'c3'], replyForm(true));
    globalThis.fetch = (async () => new Response(page, { status: 200 })) as typeof fetch;
    const { dom, shadow } = bootTopic(page, 'https://www.douban.com/group/topic/9/');

    const btn = shadow.querySelector<HTMLElement>('[data-act="jump-latest"]')!;
    expect(btn).toBeTruthy();
    let scrolled = 0;
    (dom.window.Element.prototype as unknown as { scrollIntoView?: () => void }).scrollIntoView = () => {
      scrolled += 1;
    };
    (dom.window as unknown as { scrollTo?: () => void }).scrollTo = () => {};
    btn.hidden = false;
    btn.click();
    await new Promise((r) => setTimeout(r, 20));
    expect(scrolled).toBe(1);
  });

  it('底部「刷新最新」只重抓最后一页，把新增楼层接在末尾（带时间提示）', async () => {
    const page = talksPage(0, 1, 1, ['c1'], replyForm(true));
    const pageWithNew = talksPage(0, 1, 1, ['c1', 'c2', 'c3'], replyForm(true));
    const fetched: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      fetched.push(url);
      const hasNew = fetched.length > 1;
      return new Response(hasNew ? pageWithNew : page, { status: 200 });
    }) as typeof fetch;

    const { shadow } = bootTopic(page, 'https://www.douban.com/group/topic/9/');
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(1);
    // 进楼时刚拉过最后一页，所以一开始就显示「刚刚刷新」
    expect(shadow.textContent).toContain('刚刚刷新');

    const btn = shadow.querySelector<HTMLElement>('[data-act="refresh-latest"]')!;
    expect(btn.textContent).toContain('刷新最新');
    btn.click();
    await new Promise((r) => setTimeout(r, 80));

    // 旧楼层还在，新楼层接在后面
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(3);
    expect(shadow.textContent).toContain('刚刚刷新');
    // 只请求了最后一页（这楼只有一页 → 就是不带 start 的那次）
    const topicFetches = fetched.filter((u) => u.includes('/group/topic/9/'));
    expect(topicFetches).toHaveLength(1);
    expect(topicFetches[0]).not.toContain('start=');
  });

  it('刷新时如果回复把末页撑满、多出了新一页，会跟着去抓那一页', async () => {
    const page1 = talksPage(0, 1, 2, ['a1'], replyForm(true));
    // 第一次刷新拿到的「末页」（start=100）里带分页，说明总页数已经是 3 了
    const page2 = talksPage(100, 3, 3, ['b1'], replyForm(true));
    const page3 = talksPage(200, 3, 3, ['c1'], replyForm(true));
    const fetched: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      fetched.push(url);
      if (url.includes('start=100')) return new Response(page2, { status: 200 });
      if (url.includes('start=200')) return new Response(page3, { status: 200 });
      return new Response(page1, { status: 200 });
    }) as typeof fetch;

    const { shadow } = bootTopic(page1, 'https://www.douban.com/group/topic/9/');
    shadow.querySelector<HTMLElement>('[data-act="refresh-latest"]')!.click();
    await new Promise((r) => setTimeout(r, 120));

    // 两次都抓了：先 100（当时以为的末页），再 200（新出现的末页）
    expect(fetched.some((u) => u.includes('start=100'))).toBe(true);
    expect(fetched.some((u) => u.includes('start=200'))).toBe(true);
    expect(shadow.textContent).toContain('第 201 层内容');
  });

  it('楼内已移除自动刷新开关，只保留手动「↻ 刷新最新」按钮', async () => {
    const page = talksPage(0, 1, 1, ['c1'], replyForm(true));
    globalThis.fetch = (async () => new Response(page, { status: 200 })) as typeof fetch;
    const { shadow } = bootTopic(page, 'https://www.douban.com/group/topic/9/');

    expect(shadow.querySelector('[data-act="toggle-auto"]')).toBeNull();
    expect(shadow.textContent).not.toContain('自动刷新');
    expect(shadow.querySelector<HTMLElement>('[data-act="refresh-latest"]')?.textContent).toContain('刷新最新');
  });

  it('只跳到最后一页时，页脚不能说「已缓存全部」——要按真实页数说话', async () => {
    // 9 页的话题，直接开在第 9 页（start=800）：后面没有下一页了，但前面 8 页没缓存
    const last = talksPage(800, 9, 9, ['z1'], replyForm(true));
    globalThis.fetch = (async () => new Response(last, { status: 200 })) as typeof fetch;
    const { shadow } = bootTopic(last, 'https://www.douban.com/group/topic/777/?start=800');

    expect(shadow.textContent).not.toContain('已缓存全部');
    expect(shadow.textContent).toContain('已缓存 1/9 页');
    // 并且给一个往前补的入口（补的第 8 页）
    const back = shadow.querySelector<HTMLElement>('[data-act="load-gap"][data-start="700"]');
    expect(back).toBeTruthy();
    expect(back!.textContent).toContain('前面还有 8 页没缓存');
  });

  it('缓存里的中间页被豆瓣删楼「挤短」后，重进楼会在后台补抓，楼层不再凭空跳号', async () => {
    const page1 = talksPage(0, 1, 3, ['a1', 'a2'], replyForm(true));
    const page2 = talksPage(100, 2, 3, ['b1'], replyForm(true));
    const page3 = talksPage(200, 3, 3, ['c1'], replyForm(true));
    // 补抓后豆瓣实际给出的第 2 页（多出两条）
    const page2Fresh = talksPage(100, 2, 3, ['b1', 'b2', 'b3'], replyForm(true));

    // 第一次进楼：把第 2、3 页缓存下来（此时第 2 页只有 1 条）
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      return new Response(url.includes('start=200') ? page3 : page2, { status: 200 });
    }) as typeof fetch;
    const { dom, shadow } = bootTopic(page1, 'https://www.douban.com/group/topic/777/');
    shadow.querySelector<HTMLElement>('[data-act="load-more"]')!.click();
    await new Promise((r) => setTimeout(r, 40));
    shadow.querySelector<HTMLElement>('[data-act="load-more"]')!.click();
    await new Promise((r) => setTimeout(r, 40));
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(4);

    // 重新进楼：只解析出第 1 页，中间页来自缓存（短的那份）
    dom.window.document.getElementById('da-native-root')!.remove();
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('start=200')) return new Response(page3, { status: 200 });
      if (url.includes('start=100')) return new Response(page2Fresh, { status: 200 });
      return new Response(page1, { status: 200 });
    }) as typeof fetch;
    installNativeViews();
    const again = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    // 补抓现在延后 1.2s 才发（先让首屏渲染完），等它跑完
    await new Promise((r) => setTimeout(r, 1500));

    // 后台补抓把第 2 页补全：4 → 6 层，楼层号 101/102/103 都在
    expect(again.querySelectorAll('.nu-comment')).toHaveLength(6);
    const floors = Array.from(again.querySelectorAll('.nu-floor-num')).map((el) => el.textContent);
    expect(floors).toContain('#101');
    expect(floors).toContain('#102');
    expect(floors).toContain('#103');
  });

  it('某页条数比一页应有的少时，会明确写出「豆瓣那边已删除或隐藏」，免得看着像漏读', async () => {
    const page1 = talksPage(0, 1, 2, ['a1', 'a2'], replyForm(true));
    const page2 = talksPage(100, 2, 2, ['b1'], replyForm(true));
    globalThis.fetch = (async (input: RequestInfo | URL) =>
      new Response(String(input).includes('start=100') ? page2 : page1, { status: 200 })) as typeof fetch;

    const { shadow } = bootTopic(page1, 'https://www.douban.com/group/topic/777/');
    const note = shadow.querySelector('.nu-page-short');
    expect(note).toBeTruthy();
    expect(note!.textContent).toContain('豆瓣那边已删除或隐藏');
  });

  it('整座楼都缓存过之后，重进楼层仍在、可上下无缝滚动', async () => {
    const page1 = talksPage(0, 1, 2, ['a1', 'a2'], replyForm(true));
    const page2 = talksPage(100, 2, 2, ['b1'], replyForm(true));

    // 先在「第 1 页」把下一页也抓下来，形成完整缓存
    globalThis.fetch = (async () => new Response(page2, { status: 200 })) as typeof fetch;
    const { dom, shadow } = bootTopic(page1, 'https://www.douban.com/group/topic/777/');
    shadow.querySelector<HTMLElement>('[data-act="load-more"]')!.click();
    await new Promise((r) => setTimeout(r, 20));
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(3);
    const doneTexts = Array.from(shadow.querySelectorAll('.nu-page-edge.done')).map((el) => el.textContent ?? '');
    expect(doneTexts.join('|')).toContain('已缓存全部 2 页');

    // 卸载再重新进楼（这次真实页面只解析出第 1 页）→ 缓存里的第 2 页直接铺回来
    dom.window.document.getElementById('da-native-root')!.remove();
    globalThis.fetch = (async () => new Response(page1, { status: 200 })) as typeof fetch;
    installNativeViews();
    const again = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    expect(again.querySelectorAll('.nu-comment')).toHaveLength(3);
    const againDone = Array.from(again.querySelectorAll('.nu-page-edge.done')).map((el) => el.textContent ?? '');
    expect(againDone.join('|')).toContain('已缓存全部 2 页');
    // 楼层顺序仍然是 1、2、101，没有因为读缓存而乱序
    const floors = Array.from(again.querySelectorAll('.nu-floor-num')).map((el) => el.textContent);
    expect(floors).toEqual(['#1', '#2', '#101']);
  });

  it('旧末页残页（如第 6 页仅缓存 13 条、楼涨到第 7 页）进楼立即自动补全；失败时不甩锅豆瓣且可点击重试补全', async () => {
    const makeComments = (start: number, count: number) =>
      Array.from({ length: count }, (_, i) => ({
        cid: `c${start + i + 1}`,
        floor: start + i + 1,
        authorName: `用户${start + i + 1}`,
        authorId: `u${start + i + 1}`,
        authorAvatar: '',
        isOp: false,
        createdAt: '2026-12-15 10:00',
        ipLocation: '北京',
        contentHtml: `<p>第 ${start + i + 1} 层</p>`,
        images: [],
        likes: 0,
        isLiked: false,
        quoteAuthor: '',
        quoteText: '',
      }));

    // 先预埋一个 7 页楼的缓存：第 1~5 页各满 100 条，第 6 页（start=500）是旧末页只缓存了 13 条（501~513）
    const p1Html = talksPage(0, 1, 7, Array.from({ length: 100 }, (_, i) => `c${i + 1}`), replyForm(true));
    const p6FullHtml = talksPage(500, 6, 7, Array.from({ length: 100 }, (_, i) => `c${501 + i}`), replyForm(true));

    const { dom } = bootTopic(p1Html, 'https://www.douban.com/group/topic/777/');
    dom.window.document.getElementById('da-native-root')!.remove();

    const { writeCachedTopicPage } = await import('../src/app/native-ui/topic-cache.js');
    for (const s of [0, 100, 200, 300, 400]) {
      writeCachedTopicPage({
        topicId: '777',
        url: 'https://www.douban.com/group/topic/777/',
        title: '分页测试楼',
        pageSize: 100,
        totalPages: 7,
        start: s,
        comments: makeComments(s, 100),
      });
    }
    writeCachedTopicPage({
      topicId: '777',
      url: 'https://www.douban.com/group/topic/777/',
      title: '分页测试楼',
      pageSize: 100,
      totalPages: 7,
      start: 500,
      comments: makeComments(500, 13),
    });

    // 1) 首次重进网络失败：残页条不得甩锅「豆瓣那边已删除或隐藏」，而是提示旧缓存并可点击补全
    let allowFetch = false;
    const fetchedUrls: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      fetchedUrls.push(url);
      if (!allowFetch) throw new Error('offline');
      if (url.includes('start=500')) return new Response(p6FullHtml, { status: 200 });
      return new Response(p1Html, { status: 200 });
    }) as typeof fetch;

    installNativeViews();
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    await new Promise((r) => setTimeout(r, 40));

    // 自动补抓立刻瞄准了 start=500（没有被距第 1 页更近的 100/200 挤掉）
    expect(fetchedUrls.some((u) => u.includes('start=500'))).toBe(true);
    const shortBtn = shadow.querySelector<HTMLButtonElement>('.nu-page-short[data-act="reload-page"][data-start="500"]')!;
    expect(shortBtn).toBeTruthy();
    expect(shortBtn.textContent).toContain('旧缓存仅 13/100 条');
    expect(shortBtn.textContent).not.toContain('豆瓣那边已删除或隐藏');

    // 2) 网络恢复后点击该残页按钮 → 立刻补齐第 6 页为 100 条（501~600），残页条消失
    allowFetch = true;
    shortBtn.click();
    await new Promise((r) => setTimeout(r, 60));

    expect(shadow.querySelector('.nu-page-short[data-start="500"]')).toBeNull();
    expect(shadow.querySelector('.nu-comment[data-cid="c600"]')).toBeTruthy();
  });
});
