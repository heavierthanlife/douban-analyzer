import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { installNativeViews, isMinePageUrl } from '../src/app/native-ui/native-views.js';
import { MINE_KEYS, writeMineCache } from '../src/app/native-ui/mine-data.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
});

/** 真实结构（实测 /notification/ 的 DOM 片段） */
const NOTICE_HTML = `<!doctype html><html><body>
  <div id="db-global-nav"><div class="top-links">
    <a href="https://www.douban.com/people/10000001/doulists/all">已创建3</a>
    <a href="https://www.douban.com/people/10000001/doulists/collect">已关注0</a>
  </div></div>
  <div id="content">
    <div class="notification-list">
      <div id="reply_notify_15800567648" class="item-req ">
        <div class="content">
          你在小组讨论 <a href="https://www.douban.com/group/topic/508297693/?start=0#6874719914" target="_blank">我离不开音综闲聊楼</a> 的回应有1次赞
        </div>
        <div class="ops"><a class="discard j a_discard_notify" name="15800567648">不再提醒</a></div>
      </div>
      <div id="reply_notify_15600000001" class="item-req ">
        <div class="content">
          <a href="https://www.douban.com/people/neighbor/">邻居小王</a> 回复了你：<a href="https://www.douban.com/group/topic/509999999/?start=0#6888888888">好贴，顶一下</a>
        </div>
        <div class="ops"><a class="discard j a_discard_notify" name="15600000001">不再提醒</a></div>
      </div>
    </div>
  </div>
</body></html>`;

interface Booted {
  dom: JSDOM;
  shadow: ShadowRoot;
  opened: string[];
  saved: Array<{ name: string; mime: string; base64: string }>;
}

function boot(seedCaches = true, theme = 'light'): Booted {
  const dom = new JSDOM(NOTICE_HTML, { url: 'https://www.douban.com/notification/' });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;

  // 冷却键设成「刚同步过」，避免测试里真的去 iframe 抓豆列页（会等到超时）
  dom.window.localStorage.setItem('da_mine_last_sync_v1', String(Date.now()));
  dom.window.localStorage.setItem('da_theme_v1', theme);
  if (seedCaches) {
    writeMineCache(MINE_KEYS.doulists, [
      {
        id: '20000001',
        name: '连续剧',
        url: 'https://www.douban.com/doulist/20000001/',
        count: 3,
        marked: 0,
        followers: '0人关注',
        updatedAt: '2026-12-12 18:53:55',
      },
      { id: '20000002', name: '隐藏夹', url: 'https://www.douban.com/doulist/20000002/', private: true },
    ]);
    writeMineCache(MINE_KEYS.likes, [
      {
        id: '15800567648',
        kind: 'like',
        actorName: '',
        actionText: '赞了你的回应',
        excerpt: '你在小组讨论 我离不开音综闲聊楼 的回应有1次赞',
        topicId: '508297693',
        topicTitle: '我离不开音综闲聊楼',
        cid: '6874719914',
        at: 0,
        discoveredAt: 1000,
        url: 'https://www.douban.com/group/topic/508297693/?_spm_id=MTg5NzQzNjMz?start=0#6874719914',
      },
    ]);
    writeMineCache(MINE_KEYS.publish, [
      {
        topicId: '300273307',
        title: '部分华语歌手三大音乐平台粉丝增量统计',
        url: 'https://www.douban.com/group/topic/300273307/',
        replies: 40,
        lastReply: '2023-12-21',
        groupName: '我离不开音综',
      },
    ]);
    writeMineCache(MINE_KEYS.dm, [
      {
        id: '140152931',
        name: '仿身泪滴',
        avatar: 'https://img3.doubanio.com/icon/u140152931-28.webp',
        excerpt: '加绿泡了~',
        createdAt: '2026-06-10',
        at: new Date(2026, 5, 10).getTime(),
        url: 'https://www.douban.com/doumail/140152931/',
      },
    ]);
    writeMineCache(MINE_KEYS.replies, [
      {
        id: '15600000001',
        kind: 'reply',
        actorName: '邻居小王',
        actionText: '回复了你',
        excerpt: '邻居小王 回复了你：好贴，顶一下',
        topicId: '509999999',
        cid: '6888888888',
        at: 0,
        discoveredAt: 2000,
        url: 'https://www.douban.com/group/topic/509999999/?start=0#6888888888',
      },
    ]);
  }

  const opened: string[] = [];
  const saved: Array<{ name: string; mime: string; base64: string }> = [];
  (globalThis as unknown as { chrome: unknown }).chrome = {
    storage: {
      local: {
        get: async () => ({}),
        set: async () => undefined,
      },
    },
  };
  (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
    getNativeUiMode: () => true,
    openInApp: (u: string) => opened.push(u),
    saveDownload: (name: string, mime: string, base64: string) => saved.push({ name, mime, base64 }),
  };

  installNativeViews();
  const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
  return { dom, shadow, opened, saved };
}

function chips(shadow: ShadowRoot): string[] {
  return Array.from(shadow.querySelectorAll<HTMLElement>('[data-mine="tab"]')).map(
    (el) => el.textContent?.replace(/\s+/g, ' ').trim() ?? '',
  );
}

describe('「我的」页：URL 识别', () => {
  it('只接管提醒中心三个页面', () => {
    expect(isMinePageUrl('https://www.douban.com/notification/')).toBe(true);
    expect(isMinePageUrl('https://www.douban.com/reply_notify/')).toBe(true);
    expect(isMinePageUrl('https://www.douban.com/request/')).toBe(true);
    expect(isMinePageUrl('https://www.douban.com/group/topic/1/')).toBe(false);
    expect(isMinePageUrl('https://www.douban.com/group/mine')).toBe(false);
    expect(isMinePageUrl('https://example.com/notification/')).toBe(false);
  });
});

describe('「我的」页：三段 + 列表 + 跳转', () => {
  it('默认打开「豆列」，三段标题带数量', () => {
    const { shadow } = boot();
    expect(shadow.textContent).toContain('我创建的豆列');
    // 上行：获赞 / 私信 / 豆列；下行：我发的 / 我回过的 / 我被回复
    expect(chips(shadow)).toEqual(['获赞 1', '私信 1', '豆列 2', '我发的 1', '我回过的 0', '我被回复 1']);
  });

  it('工具条不再堆一排 chips：三段等宽 + 刷新/更多两个图标', () => {
    const { shadow } = boot();
    expect(shadow.querySelectorAll('.nu-mine-grid .nu-mine-tab')).toHaveLength(6);
    // 右侧窄栏：重载 + 设置 + 工具抽屉
    expect(shadow.querySelectorAll('.nu-mine-side .nu-mine-icon')).toHaveLength(3);
    expect(shadow.querySelector('[data-mine="account"]')?.textContent).toBe('⚙');
    // 导出与原网页收进「⋯」抽屉，主界面不再有这些按钮
    expect(shadow.querySelector('[data-mine="export-md"]')).toBeNull();
    expect(shadow.querySelector('[data-mine="orig"]')).toBeNull();
  });

  it('豆列列表带私密标记与条目数', () => {
    const { shadow } = boot();
    expect(shadow.textContent).toContain('连续剧');
    expect(shadow.textContent).toContain('🔒 私密');
    expect(shadow.textContent).toContain('0/3 条');
  });

  it('点豆列走原生桥打开', () => {
    const { shadow, opened } = boot();
    shadow.querySelector<HTMLElement>('[data-mine="open-doulist"][data-id="20000001"]')!.click();
    expect(opened).toEqual(['https://www.douban.com/doulist/20000001/']);
  });

  it('获赞段：点条目保留 _spm_id 且走客户端 #da_cid 跳楼（不把 da_cid 发进 query），并写本地兜底', () => {
    const { dom, shadow, opened } = boot();
    shadow.querySelector<HTMLElement>('[data-mine="tab"][data-tab="likes"]')!.click();
    expect(shadow.textContent).toContain('赞了我的回应');
    shadow.querySelector<HTMLElement>('[data-mine="open-notice"][data-i="0"]')!.click();
    expect(opened).toHaveLength(1);
    const url = new URL(opened[0]!);
    expect(url.pathname).toBe('/group/topic/508297693/');
    expect(url.searchParams.get('_spm_id')).toBe('MTg5NzQzNjMz');
    expect(url.hash).toBe('#da_cid=6874719914');
    expect(url.searchParams.get('da_cid')).toBeNull();
    const pending = JSON.parse(dom.window.localStorage.getItem('da_pending_jump_v1') || '{}');
    expect(pending.topicId).toBe('508297693');
    expect(pending.cid).toBe('6874719914');
  });

  it('回复段：作者与摘要都显示，带双问号的 start=1000 链接能正确保留页码', () => {
    const { dom, opened } = boot(false);
    // 模拟旧版误把「评论有了1条新的回应」存进 likes 缓存，且 URL 带双问号 ?_spm_id=xxx?start=1000#cid
    dom.window.localStorage.setItem(
      MINE_KEYS.likes,
      JSON.stringify({
        v: 1,
        updatedAt: 1000,
        items: [
          {
            id: '15803677008',
            kind: 'like',
            actorName: '',
            actionText: '赞了你的回应',
            excerpt: '小组讨论 我离不开音综闲聊楼 的评论有了1条新的回应',
            topicId: '508297693',
            topicTitle: '我离不开音综闲聊楼',
            cid: '6875990360',
            at: 0,
            discoveredAt: 2000,
            url: 'https://www.douban.com/group/topic/508297693/?_spm_id=MTg5NzQzNjMz?start=1000#6875990360',
          },
        ],
      }),
    );
    dom.window.document.getElementById('da-native-root')!.remove();
    installNativeViews();
    const again = dom.window.document.getElementById('da-native-root')!.shadowRoot!;

    // 误存进 likes 的新回应自动迁回 replies
    expect(chips(again)).toContain('获赞 0');
    expect(chips(again)).toContain('我被回复 1');

    again.querySelector<HTMLElement>('[data-mine="tab"][data-tab="replies"]')!.click();
    expect(again.textContent).toContain('的评论有了1条新的回应');
    again.querySelector<HTMLElement>('[data-mine="open-notice"][data-i="0"]')!.click();
    expect(opened).toHaveLength(1);
    const url = new URL(opened[0]!);
    expect(url.searchParams.get('_spm_id')).toBe('MTg5NzQzNjMz');
    expect(url.searchParams.get('start')).toBe('1000');
    expect(url.searchParams.get('da_cid')).toBeNull();
    expect(url.hash).toBe('#da_cid=6875990360');
  });
});

describe('弹层主题：抽屉不再是永远明亮', () => {
  it('界面容器与弹层都带主题作用域（变量才生效）', () => {
    const { shadow } = boot();
    const wrap = shadow.querySelector<HTMLElement>('.nu-wrap')!;
    expect(wrap.classList.contains('nu-theme-scope')).toBe(true);

    shadow.querySelector<HTMLElement>('[data-mine="more"]')!.click();
    const backdrop = shadow.querySelector<HTMLElement>('.nu-sheet-backdrop')!;
    expect(backdrop.classList.contains('nu-theme-scope')).toBe(true);
    expect(backdrop.dataset['theme']).toBe('light');
    expect(backdrop.classList.contains('dark')).toBe(false);
  });

  it('切到深色主题后，抽屉也带 dark 与 night', () => {
    const { shadow } = boot(true, 'night');
    shadow.querySelector<HTMLElement>('[data-mine="more"]')!.click();
    const backdrop = shadow.querySelector<HTMLElement>('.nu-sheet-backdrop')!;
    expect(backdrop.dataset['theme']).toBe('night');
    expect(backdrop.classList.contains('dark')).toBe(true);
  });
});

describe('「我的」页：私信段', () => {
  it('列出会话（昵称 + 摘要 + 时间），点开走原生桥进会话', () => {
    const { shadow, opened } = boot();
    shadow.querySelector<HTMLElement>('[data-mine="tab"][data-tab="dm"]')!.click();
    expect(shadow.textContent).toContain('我的私信');
    expect(shadow.textContent).toContain('仿身泪滴');
    expect(shadow.textContent).toContain('加绿泡了');

    shadow.querySelector<HTMLElement>('[data-mine="open-dm"]')!.click();
    expect(opened).toEqual(['https://www.douban.com/doumail/140152931/']);
  });
});

describe('「我的」页：我发的 / 我回过的 / 账号设置', () => {
  it('我发的帖：标题 + 组名 + 回复数，点开走原生桥进楼', () => {
    const { shadow, opened } = boot();
    shadow.querySelector<HTMLElement>('[data-mine="tab"][data-tab="publish"]')!.click();
    expect(shadow.textContent).toContain('我发起的帖子');
    expect(shadow.textContent).toContain('部分华语歌手三大音乐平台粉丝增量统计');
    expect(shadow.textContent).toContain('40 回复');

    shadow.querySelector<HTMLElement>('[data-mine="open-topic"]')!.click();
    expect(opened).toEqual(['https://www.douban.com/group/topic/300273307/']);
  });

  it('我回过的帖：点条目保留原 _spm_id 并带 #da_find_mine=1 与本地定位兜底', () => {
    const { dom, opened } = boot(false);
    dom.window.localStorage.setItem(
      MINE_KEYS.reply,
      JSON.stringify({
        v: 1,
        updatedAt: 1000,
        items: [
          {
            topicId: '508297693',
            title: '我回过的讨论帖',
            url: 'https://www.douban.com/group/topic/508297693/?_spm_id=MjUzMjE0NDk5',
            replies: 120,
            lastReply: '2026-12-31',
            groupName: '我离不开音综',
          },
        ],
      }),
    );
    dom.window.document.getElementById('da-native-root')!.remove();
    installNativeViews();
    const again = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    again.querySelector<HTMLElement>('[data-mine="tab"][data-tab="reply"]')!.click();
    again.querySelector<HTMLElement>('[data-mine="open-topic"]')!.click();
    expect(opened).toEqual(['https://www.douban.com/group/topic/508297693/?_spm_id=MjUzMjE0NDk5#da_find_mine=1']);
    const url = new URL(opened[0]!);
    expect(url.searchParams.get('_spm_id')).toBe('MjUzMjE0NDk5');
    const pending = JSON.parse(dom.window.localStorage.getItem('da_pending_jump_v1') || '{}');
    expect(pending.topicId).toBe('508297693');
    expect(pending.findMine).toBe(true);
  });

  it('账号设置入口打开豆瓣账号页（套壳会接管）', () => {
    const { shadow, opened } = boot();
    shadow.querySelector<HTMLElement>('[data-mine="account"]')!.click();
    expect(opened).toEqual(['https://www.douban.com/accounts/']);
  });
});

describe('「我的」页：缓存导出', () => {
  it('导出 Markdown 走原生桥 saveDownload，内容含三段', () => {
    const { shadow, saved } = boot();
    shadow.querySelector<HTMLElement>('[data-mine="more"]')!.click();
    shadow.querySelector<HTMLElement>('[data-mine="export-md"]')!.click();
    expect(saved).toHaveLength(1);
    expect(saved[0]!.name).toMatch(/^我的-豆瓣-\d{8}-\d{4}\.md$/);
    const text = Buffer.from(saved[0]!.base64, 'base64').toString('utf8');
    expect(text).toContain('## 我的豆列（2）');
    expect(text).toContain('🔒私密');
    expect(text).toContain('## 获赞（1）');
    expect(text).toContain('## 收到回复（1）');
    expect(text).toContain('## 私信（1）');
  });

  it('导出 JSON 是合法结构', () => {
    const { shadow, saved } = boot();
    shadow.querySelector<HTMLElement>('[data-mine="more"]')!.click();
    shadow.querySelector<HTMLElement>('[data-mine="export-json"]')!.click();
    const text = Buffer.from(saved[0]!.base64, 'base64').toString('utf8');
    const json = JSON.parse(text) as { doulists: unknown[]; likes: unknown[]; replies: unknown[] };
    expect(json.doulists).toHaveLength(2);
    expect(json.likes).toHaveLength(1);
    expect(json.replies).toHaveLength(1);
  });
});

describe('主题即时跟随（常驻 WebView 不会自己重载）', () => {
  it('调 __daApplyTheme 后立刻换成新主题，连画布底色一起换', () => {
    const { dom, shadow } = boot(true, 'light');
    const wrap = shadow.querySelector<HTMLElement>('.nu-wrap')!;
    expect(wrap.dataset['theme']).toBe('light');
    expect(dom.window.document.documentElement.style.backgroundColor).not.toBe('');

    // 模拟「小组那边换了米色」：写 localStorage 后宿主叫一声
    dom.window.localStorage.setItem('da_theme_v1', 'sepia');
    (dom.window as unknown as { __daApplyTheme?: () => void }).__daApplyTheme?.();

    expect(wrap.dataset['theme']).toBe('sepia');
    expect(wrap.classList.contains('dark')).toBe(false);
    // 画布底色跟着变（之前浅色三套会留一块固定灰底）
    expect(dom.window.document.documentElement.style.backgroundColor.toLowerCase()).toContain('244');
  });

  it('切到深蓝时画布也变深，且带上 dark', () => {
    const { dom, shadow } = boot(true, 'light');
    dom.window.localStorage.setItem('da_theme_v1', 'night');
    (dom.window as unknown as { __daApplyTheme?: () => void }).__daApplyTheme?.();

    const wrap = shadow.querySelector<HTMLElement>('.nu-wrap')!;
    expect(wrap.dataset['theme']).toBe('night');
    expect(wrap.classList.contains('dark')).toBe(true);
    expect(dom.window.document.documentElement.classList.contains('da-app-dark')).toBe(true);
  });
});
