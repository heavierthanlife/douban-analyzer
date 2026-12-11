import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { parseTopicFromDoc } from '../src/app/native-ui/topic-parser.js';
import { parseGroupFromDoc } from '../src/app/native-ui/group-parser.js';
import { installNativeViews } from '../src/app/native-ui/native-views.js';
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

    // 点「只看楼主」：只剩 #2 楼主楼层
    shadow.querySelector<HTMLElement>('[data-act="f-op"]')?.click();
    const opComments = shadow.querySelectorAll('.nu-comment');
    expect(opComments).toHaveLength(1);
    expect(opComments[0]?.textContent).toContain('#2');

    // 点「高赞」：按赞数降序（9 在前，3 在后）
    shadow.querySelector<HTMLElement>('[data-act="f-hot"]')?.click();
    const hotFloors = [...shadow.querySelectorAll('.nu-floor-num')].map((e) => e.textContent);
    expect(hotFloors).toEqual(['#2', '#1']);

    // 点「AI 总结」直接唤起分析面板
    shadow.querySelector<HTMLElement>('[data-act="ai"]')?.click();
    expect(aiOpened).toBe(true);

    // 点「🌙」切暗色
    shadow.querySelector<HTMLElement>('[data-act="dark"]')?.click();
    expect(shadow.querySelector('.nu-wrap')?.classList.contains('dark')).toBe(true);

    // 点「原网页」立即还原原页面并恢复 AI 浮动按钮
    shadow.querySelector<HTMLElement>('[data-act="orig"]')?.click();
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
