import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { beforeAll, describe, expect, it } from 'vitest';
import { build } from 'esbuild';
import { GROUP_TOUR, TOPIC_TOUR } from '../src/shared/tutorial-steps.js';
import { currentGroupId, findGroupFromTopicDom, matchGroupSlug } from '../src/ui/panel/group-scan.js';

/**
 * 面板必须真的挂在页面上，而且是**带样式**地挂上去。
 *
 * 这条测试是为了记住一个真实事故：Shadow DOM 里用 <link> 引 chrome-extension://
 * 的样式，漏了 web_accessible_resources 就整块样式丢失，position:fixed 不生效，
 * 按钮被丢到 700 层评论的最后面 —— 用户看到的就是"整个界面没了"。
 */

let code = '';
const OUT = '.tmp/test-content.js';

beforeAll(async () => {
  await build({
    entryPoints: ['src/content.ts'],
    bundle: true,
    format: 'iife',
    target: ['chrome116'],
    loader: { '.css': 'text' },
    outfile: OUT,
    logLevel: 'error',
  });
  code = readFileSync(OUT, 'utf8');
});

interface Booted {
  window: JSDOM['window'];
  shadow: ShadowRoot;
  sent: string[];
  /** 发给后台的完整消息（断言 payload 用） */
  sentMessages: Record<string, unknown>[];
  /** 模拟 chrome.runtime.onMessage 推给 content script 的消息（右键菜单等） */
  runtimeMessage: (msg: Record<string, unknown>) => void;
  /** 追问端口发出的消息 */
  followupSent: Record<string, unknown>[];
  /** 模拟后台通过追问端口推流式消息 */
  followupReply: (msg: Record<string, unknown>) => void;
  /** 模拟 chrome.storage.local（位置/尺寸记忆等会读写它） */
  store: Record<string, unknown>;
  /** 模拟后台通过 watch port 推任务快照 */
  pushTask: (task: Record<string, unknown>) => void;
  /** 模拟后台推批量进度 */
  pushBatch: (batch: Record<string, unknown>) => void;
}

function boot(
  url = 'https://www.douban.com/group/topic/506773403/',
  respond?: (msg: Record<string, unknown>) => unknown,
  env?: {
    html?: string;
    title?: string;
    storage?: Record<string, unknown>;
    systemDark?: boolean;
    /** 视口尺寸（默认 jsdom 的 1024×768；测移动端时传手机尺寸） */
    viewport?: { width: number; height: number };
  },
): Booted {
  const dom = new JSDOM(
    `<!doctype html><html><head><title>${env?.title ?? ''}</title></head><body>${env?.html ?? '<div id="content"><a href="/group/728481/">小组</a></div>'}</body></html>`,
    { url, runScripts: 'outside-only', pretendToBeVisual: true },
  );
  const { window } = dom;
  if (env?.viewport) {
    const { width, height } = env.viewport;
    Object.defineProperty(window, 'innerWidth', { value: width, configurable: true, writable: true });
    Object.defineProperty(window, 'innerHeight', { value: height, configurable: true, writable: true });
    (window as unknown as { visualViewport: unknown }).visualViewport = {
      width,
      height,
      addEventListener() {},
      removeEventListener() {},
    };
  }
  const sent: string[] = [];
  const sentMessages: Record<string, unknown>[] = [];
  const followupSent: Record<string, unknown>[] = [];
  const followupListeners: ((msg: unknown) => void)[] = [];
  const followupDisconnects: (() => void)[] = [];
  const store: Record<string, unknown> = {
    // 默认当作"教程已看过"：绝大多数用例只关心面板本身，
    // 不该被 260ms 后弹出的教程盖住。测教程的用例显式传 tutorialSeen: {}
    tutorialSeen: { group: 1, topic: 1 },
    ...(env?.storage ?? {}),
  };
  if (env?.systemDark !== undefined) {
    // jsdom 没有 matchMedia：显式模拟「系统是暗色」，验证插件默认仍然亮色
    (window as unknown as { matchMedia: unknown }).matchMedia = (query: string) => ({
      matches: env.systemDark === true && query.includes('dark'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    });
  }
  const listeners: ((msg: unknown, sender?: unknown, respond?: (r?: unknown) => void) => void)[] = [];
  let portListener: ((msg: unknown) => void) | null = null;
  (window as unknown as { chrome: unknown }).chrome = {
    storage: {
      local: {
        get: async (keys?: string | string[] | null) => {
          if (keys == null) return { ...store };
          const list = Array.isArray(keys) ? keys : [keys];
          const out: Record<string, unknown> = {};
          for (const k of list) if (k in store) out[k] = store[k];
          return out;
        },
        set: async (items: Record<string, unknown>) => {
          Object.assign(store, items);
        },
        remove: async (keys: string | string[]) => {
          for (const k of Array.isArray(keys) ? keys : [keys]) delete store[k];
        },
      },
    },
    runtime: {
      getURL: (p: string) => `chrome-extension://fakeid/${p}`,
      onMessage: { addListener: (fn: (msg: unknown) => void) => listeners.push(fn as never) },
      sendMessage: async (msg: Record<string, unknown>) => {
        sent.push(String(msg['type']));
        sentMessages.push(msg);
        const custom = respond?.(msg);
        if (custom !== undefined) return custom;
        if (msg['type'] === 'topic:group') return { ok: true, groupId: '728481', groupName: '我离不开音综' };
        return { ok: true };
      },
      connect: (info?: { name?: string }) => {
        if (info?.name === 'followup') {
          return {
            postMessage: (msg: Record<string, unknown>) => followupSent.push(msg),
            onMessage: {
              addListener: (fn: (msg: unknown) => void) => followupListeners.push(fn),
            },
            onDisconnect: { addListener: (fn: () => void) => followupDisconnects.push(fn) },
            disconnect: () => {
              for (const fn of followupDisconnects) fn();
            },
          };
        }
        return {
          postMessage: (msg: Record<string, unknown>) => sent.push(String(msg['action'])),
          onMessage: { addListener: (fn: (msg: unknown) => void) => { portListener = fn; } },
          onDisconnect: { addListener: () => {} },
          disconnect: () => {},
        };
      },
    },
  };
  window.eval(code);
  const host = window.document.getElementById('douban-ai-analyzer-host') as HTMLElement;
  return {
    window,
    shadow: host.shadowRoot as ShadowRoot,
    sent,
    sentMessages,
    runtimeMessage: (msg) => listeners.forEach((fn) => fn(msg, undefined, () => {})),
    followupSent,
    followupReply: (msg) => followupListeners.forEach((fn) => fn(msg)),
    store,
    pushTask: (task) => portListener?.({ type: 'task', task }),
    pushBatch: (batch) => portListener?.({ type: 'batch', batch }),
  };
}

describe('content script 注入（防"面板消失"回归）', () => {
  it('话题页会挂上面板宿主', () => {
    const { shadow } = boot();
    expect(shadow).toBeTruthy();
    expect(shadow.querySelector('.da-btn')).toBeTruthy();
  });

  it('样式是内联的，且 position:fixed 生效（不依赖外部 css 文件）', () => {
    const { shadow } = boot();
    const css = shadow.querySelector('style')?.textContent ?? '';
    expect(css.length).toBeGreaterThan(3000);
    expect(css).toContain('.da-btn');
    expect(css).toContain('position: fixed');
    expect(css).toContain('.da-panel');
  });

  it('标题栏有四个入口：历史 / 词典 / 导出 / 深色', () => {
    const { shadow } = boot();
    for (const action of ['history', 'lexicon', 'export-corpus', 'dark']) {
      expect(shadow.querySelector(`[data-action="${action}"]`)).toBeTruthy();
    }
  });

  it('点浮动按钮会打开面板并查历史', async () => {
    const { window, shadow, sent } = boot();
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 30));
    expect(shadow.querySelector('.da-panel')?.classList.contains('open')).toBe(true);
    expect(sent).toContain('history:peek');
  });

  it('点导出语料会直接打开抽屉', async () => {
    const { window, shadow } = boot();
    shadow
      .querySelector('[data-action="export-corpus"]')
      ?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 50));
    expect(shadow.querySelector('.da-drawer-backdrop')).toBeTruthy();
  });

  it('小组列表页挂的是批量分析面板', () => {
    const { shadow } = boot('https://www.douban.com/group/728481/');
    expect(shadow).toBeTruthy();
    expect(shadow.querySelector('.da-btn')?.textContent).toContain('批量分析');
  });

  it('小组页点按钮进入批量选择（找不到帖子时给出可重试提示）', async () => {
    const { window, shadow } = boot('https://www.douban.com/group/728481/');
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    expect(shadow.querySelector('.da-panel')?.classList.contains('open')).toBe(true);
    const body = shadow.querySelector('[data-role="body"]')?.textContent ?? '';
    expect(body).toMatch(/帖子|重试|读取/);
  });

  it('点面板外面只最小化，宿主与按钮都还在（任务不受影响）', async () => {
    const { window, shadow } = boot();
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 30));
    expect(shadow.querySelector('.da-panel')?.classList.contains('open')).toBe(true);
    window.document.body.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 20));
    expect(shadow.querySelector('.da-panel')?.classList.contains('open')).toBe(false);
    expect(window.document.getElementById('douban-ai-analyzer-host')).toBeTruthy();
    expect(shadow.querySelector('.da-btn')).toBeTruthy();
  });

  it('非小组/话题页不挂面板', () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', {
      url: 'https://www.douban.com/movie/subject/1234567/',
      runScripts: 'outside-only',
    });
    (dom.window as unknown as { chrome: unknown }).chrome = {
      storage: { local: { get: async () => ({}), set: async () => {} } },
      runtime: {
        getURL: (p: string) => p,
        onMessage: { addListener: () => {} },
        sendMessage: async () => ({ ok: true }),
        connect: () => ({ postMessage() {}, onMessage: { addListener() {} }, onDisconnect: { addListener() {} }, disconnect() {} }),
      },
    };
    dom.window.eval(code);
    expect(dom.window.document.getElementById('douban-ai-analyzer-host')).toBeNull();
  });
});

describe('任务持久化（关窗口 / 点外面 / 去看历史都不许中断）', () => {
  const runningTask = {
    id: 't1',
    topicId: '506773403',
    url: 'https://www.douban.com/group/topic/506773403/',
    title: '测试',
    groupId: '728481',
    groupName: '我离不开音综',
    state: 'running',
    stage: 'map',
    message: '正在分析第 2 段',
    percent: 42,
    trail: ['抓到 300 层'],
    startedAt: Date.now(),
    updatedAt: Date.now(),
  };

  it('后台推来的运行中任务会显示进度，关闭按钮只最小化、不发送取消', async () => {
    const { window, shadow, sent, pushTask } = boot();
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 30));
    pushTask(runningTask);
    await new Promise((r) => setTimeout(r, 30));

    const body = shadow.querySelector('[data-role="body"]')?.textContent ?? '';
    expect(body).toContain('正在分析第 2 段');
    expect(shadow.querySelector('.da-btn')?.textContent).toContain('42%');

    shadow.querySelector('[data-action="close"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 20));
    expect(shadow.querySelector('.da-panel')?.classList.contains('open')).toBe(false);
    expect(sent).not.toContain('task:cancel');
  });

  it('最小化后点回按钮，还是那道正在跑的任务（不是空白）', async () => {
    const { window, shadow, pushTask } = boot();
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 30));
    pushTask(runningTask);
    await new Promise((r) => setTimeout(r, 20));
    shadow.querySelector('[data-action="close"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 20));
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 20));
    const body = shadow.querySelector('[data-role="body"]')?.textContent ?? '';
    expect(body).toContain('正在分析第 2 段');
    expect(shadow.querySelector('[data-action="cancel"]')).toBeTruthy();
  });

  it('只有点「中止」才会真的发 cancel', async () => {
    const { window, shadow, sent, pushTask } = boot();
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 30));
    pushTask(runningTask);
    await new Promise((r) => setTimeout(r, 20));
    shadow.querySelector('[data-action="cancel"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 20));
    expect(sent).toContain('task:cancel');
  });

  it('任务被回收（interrupted）时给重试提示，而不是卡在进度条', async () => {
    const { window, shadow, pushTask } = boot();
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 30));
    pushTask({ ...runningTask, state: 'interrupted', message: '任务在后台被浏览器回收了（Service Worker 休眠）。点重试即可，历史不会丢。' });
    await new Promise((r) => setTimeout(r, 20));
    const body = shadow.querySelector('[data-role="body"]')?.textContent ?? '';
    expect(body).toContain('回收');
    expect(body).toContain('重试');
  });
});

describe('批量分析界面（小组列表页）', () => {
  const threads = [
    { topicId: '11', url: 'https://www.douban.com/group/topic/11/', title: '闲聊楼·六月', replies: 120 },
    { topicId: '22', url: 'https://www.douban.com/group/topic/22/', title: '直播楼', replies: 30 },
  ];
  const items = [
    { ...threads[0], state: 'pending', prevTotal: null, diff: 0 },
    { ...threads[1], state: 'pending', prevTotal: 20, diff: 10 },
  ];

  function respond(msg: Record<string, unknown>): unknown {
    if (msg['type'] === 'batch:state') return { ok: true, batch: null };
    if (msg['type'] === 'batch:threads') return { ok: true, threads };
    if (msg['type'] === 'batch:plan') return { ok: true, items };
    return undefined;
  }

  it('「清空」在快捷行里，开始分析固定在底部操作栏', async () => {
    const { window, shadow } = boot('https://www.douban.com/group/728481/', respond);
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    expect(shadow.querySelector('.da-batch-quick [data-batch-action="clear"]')).toBeTruthy();
    const bar = shadow.querySelector('.da-batch-sticky');
    expect(bar?.querySelector('[data-batch-action="start"]')).toBeTruthy();
  });

  it('打开面板会列出帖子、默认勾选、显示差值', async () => {
    const { window, shadow } = boot('https://www.douban.com/group/728481/', respond);
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    const body = shadow.querySelector('[data-role="body"]')?.textContent ?? '';
    expect(body).toContain('闲聊楼·六月');
    expect(body).toContain('直播楼');
    expect(body).toContain('+10');
    expect(body).toContain('已选');
  });

  it('有「新回复」的帖子先确认，再发 batch:start', async () => {
    const { window, shadow, sent } = boot('https://www.douban.com/group/728481/', respond);
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    const start = [...shadow.querySelectorAll('[data-batch-action]')].find(
      (el) => el.getAttribute('data-batch-action') === 'start',
    ) as HTMLElement | undefined;
    start?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    const body = shadow.querySelector('[data-role="body"]')?.textContent ?? '';
    expect(body).toContain('确认分析范围');
    expect(body).toContain('重分析');
    const confirmBtn = [...shadow.querySelectorAll('[data-batch-action]')].find(
      (el) => el.getAttribute('data-batch-action') === 'confirm-start',
    ) as HTMLElement | undefined;
    confirmBtn?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    expect(sent).toContain('batch:start');
  });
});

describe('代号词典必须找得到（用户反馈：根本不知道在哪）', () => {
  it('空态就把三个入口摆在正文里，标题栏也有文字版「词典」', async () => {
    const { window, shadow } = boot();
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    const body = shadow.querySelector('[data-role="body"]')?.textContent ?? '';
    expect(body).toContain('本组代号词典');
    expect(body).toContain('导出语料');
    const header = shadow.querySelector('.da-head')?.textContent ?? '';
    expect(header).toContain('词典');
  });

  it('点空态卡片能打开词典抽屉，且抽屉挂在 .da-root 里（否则暗色变量覆盖不到）', async () => {
    const { window, shadow } = boot();
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    const card = [...shadow.querySelectorAll('[data-action="lexicon"]')].find(
      (el) => el.closest('[data-role="body"]'),
    ) as HTMLElement | undefined;
    expect(card).toBeTruthy();
    card?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    const drawer = shadow.querySelector('.da-drawer-backdrop');
    expect(drawer).toBeTruthy();
    expect(drawer?.closest('.da-root')).toBeTruthy();
  });
});

describe('代号词典只读：打开页面不会自动建表/灌预设', () => {
  it('进入帖子页只查询当前组词典；空表显示 0 条并提示可手动载入', async () => {
    const messages: Record<string, unknown>[] = [];
    const { shadow } = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      messages.push(msg);
      if (msg['type'] === 'topic:group') {
        return { ok: true, groupId: '728481', groupName: '我离不开音综' };
      }
      if (msg['type'] === 'lexicon:get') {
        return {
          ok: true,
          seedTotal: 51,
          lexicon: { groupId: '728481', groupName: '我离不开音综', entries: [], pending: {}, updatedAt: 0 },
        };
      }
      return undefined;
    });

    await new Promise((r) => setTimeout(r, 80));

    expect(
      messages.some((message) => message['type'] === 'lexicon:get' && message['groupId'] === '728481'),
    ).toBe(true);
    const hint = shadow.querySelector('[data-role="lex-count"]')?.textContent ?? '';
    expect(hint).toContain('本组词典 0 条');
    expect(hint).toContain('点开可载入预设');
    // 关键：不能再出现"已自动载入"或自动 applySeed 的路径
    expect(messages.some((m) => m['type'] === 'lexicon:applySeed')).toBe(false);
  });
});

describe('导出语料 → 词典草稿入口', () => {
  it('导出语料表单里带「顺便抽词典候选」和「导入之前的语料」', async () => {
    const { window, shadow } = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      if (msg['type'] === 'topic:group') return { ok: true, groupId: '728481', groupName: '我离不开音综' };
      if (msg['type'] === 'lexicon:get') {
        return {
          ok: true,
          seedPreset: null,
          lexicon: { groupId: '728481', groupName: '我离不开音综', entries: [], pending: {}, updatedAt: 1 },
        };
      }
      return undefined;
    });
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    shadow.querySelector('[data-action="lexicon"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    shadow.querySelector('[data-act="open-harvest"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    const text = shadow.querySelector('.da-drawer-backdrop')?.textContent ?? '';
    expect(text).toContain('顺便抽词典候选');
    expect(text).toContain('导入之前的语料');
    expect(shadow.querySelector('[data-role="harvest-dict"]')).toBeTruthy();
  });
});

describe('词典候选词提示的位置', () => {
  it('紧跟在「组名 · 已确认 N · 待确认 N」下面，而不是列表底部', async () => {
    const { window, shadow } = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      if (msg['type'] === 'topic:group') {
        return { ok: true, groupId: '728481', groupName: '我离不开音综' };
      }
      if (msg['type'] === 'lexicon:get') {
        return {
          ok: true,
          seedTotal: 51,
          lexicon: {
            groupId: '728481',
            groupName: '我离不开音综',
            entries: [{
              canonical: '张杰', kind: 'person', aliases: ['土土'], source: 'manual',
              status: 'confirmed', archived: false, usedIn: 1, createdAt: 1, updatedAt: 1,
            }],
            pending: { 某某: { term: '某某', count: 1, topicIds: ['1'] } },
            updatedAt: 1,
          },
        };
      }
      return undefined;
    });

    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    shadow.querySelector('[data-action="lexicon"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));

    const pending = shadow.querySelector('[data-role="pending"]') as HTMLElement | null;
    expect(pending?.textContent).toContain('另有 1 个候选词');
    const toolbar = shadow.querySelector('.da-lex-toolbar') as HTMLElement | null;
    expect(toolbar).toBeTruthy();
    // 提示节点在正文（含工具栏）之前 = 位于「组名 · 已确认/待确认」下一行
    const pos = pending && toolbar ? pending.compareDocumentPosition(toolbar) : 0;
    expect(pos & window.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(shadow.querySelector('.da-drawer-backdrop')?.textContent?.match(/另有 \d+ 个候选词/g)).toHaveLength(1);
  });
});

describe('词典抽屉：敲定的预设必须看得见', () => {
  const entry = {
    canonical: '张杰',
    kind: 'person',
    aliases: ['土土', '杰哥'],
    source: 'manual',
    status: 'confirmed',
    archived: false,
    usedIn: 0,
    createdAt: 1,
    updatedAt: 1,
  };

  function respond(entries: unknown[], extra: Record<string, unknown> = {}) {
    return (msg: Record<string, unknown>): unknown => {
      if (msg['type'] === 'lexicon:get') {
        return {
          ok: true,
          seedPreset: { id: 'builtin-yinzong', name: '音综圈预设', count: 51 },
          lexicon: { groupId: '728481', groupName: '我离不开音综', entries, pending: {}, updatedAt: 1 },
          ...extra,
        };
      }
      return undefined;
    };
  }

  async function openDrawer(booted: Booted): Promise<string> {
    booted.shadow.querySelector('.da-btn')?.dispatchEvent(new booted.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    const btn = booted.shadow.querySelector('[data-action="lexicon"]') as HTMLElement;
    btn?.dispatchEvent(new booted.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    return booted.shadow.querySelector('.da-drawer-backdrop')?.textContent ?? '';
  }

  it('有词条时直接列出（张杰 ← 土土/杰哥），并显示本组绑定的预设', async () => {
    const text = await openDrawer(boot('https://www.douban.com/group/topic/506773403/', respond([entry])));
    expect(text).toContain('张杰');
    expect(text).toContain('土土');
    expect(text).toContain('音综圈预设（51 条）');
  });

  it('词库为空且绑定了预设时，按钮明确写「载入『音综圈预设』」', async () => {
    const text = await openDrawer(boot('https://www.douban.com/group/topic/506773403/', respond([])));
    expect(text).toContain('载入「音综圈预设」');
    expect(text).toContain('51 条');
  });
});

describe('历史记录「查看」必须能打开结果', () => {
  const entry = {
    topicId: '506773403',
    url: 'https://www.douban.com/group/topic/506773403/',
    title: '历史楼',
    analyzedAt: Date.now() - 3600_000,
    total: 321,
    stats: {
      total: 321, declaredTotal: 330, topicCommentsCount: 330, authors: 40, topSpeakers: [],
      top5Share: 0.3, startAt: '', endAt: '', spanHours: 5, avgIntervalMinutes: 1,
      charsTotal: 100, avgChars: 20, medianChars: 18, shortCount: 3, repeatCount: 1,
      noiseCount: 0, questionCount: 1, linkCount: 0, photoComments: 0, foldedCount: 0,
      likesSum: 10, withLikes: 4, maxLikes: 7, p50Likes: 1, p90Likes: 3,
      zeroLikeRate: 0.8, ipDistribution: [], heat: [],
    },
    result: {
      mode: 'chat', headline: '历史里的总结', topics: [], hotComments: [], highlights: [], caveats: [],
    },
    aliases: { groups: [] },
  };

  function respond(msg: Record<string, unknown>): unknown {
    if (msg['type'] === 'history:list') {
      return {
        ok: true,
        entries: [
          {
            topicId: entry.topicId, title: entry.title, url: entry.url, groupId: '', groupName: '',
            analyzedAt: entry.analyzedAt, total: entry.total, headline: entry.result.headline,
            mode: 'chat', topicCount: 0, topEntities: [], hotComments: [], highlights: [],
          },
        ],
      };
    }
    if (msg['type'] === 'history:get') return { ok: true, entry };
    return undefined;
  }

  it('点「查看」会关掉抽屉并把结果画到面板上', async () => {
    const { window, shadow } = boot('https://www.douban.com/group/topic/506773403/', respond);
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    shadow.querySelector('[data-action="history"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    const view = shadow.querySelector('[data-act="open"]') as HTMLElement | null;
    expect(view).toBeTruthy();
    view?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    expect(shadow.querySelector('.da-drawer-backdrop')).toBeNull();
    expect(shadow.querySelector('[data-role="body"]')?.textContent).toContain('历史里的总结');
  });

  it('从历史点开的结果页有「← 历史」可以退回列表，且背后的结果不丢', async () => {
    const { window, shadow } = boot('https://www.douban.com/group/topic/506773403/', respond);
    const back = shadow.querySelector('[data-role="history-back"]') as HTMLElement;
    // 平时藏着：只有"从历史点开"的结果页才该出现
    expect(back.hidden).toBe(true);

    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    shadow.querySelector('[data-action="history"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    expect(back.hidden).toBe(true);

    (shadow.querySelector('[data-act="open"]') as HTMLElement | null)?.dispatchEvent(
      new window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 80));
    expect(back.hidden).toBe(false);

    back.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    expect(shadow.querySelector('.da-drawer-backdrop')).toBeTruthy();
    expect(shadow.querySelector('[data-role="body"]')?.textContent).toContain('历史里的总结');
  });
});

describe('词典：给已有条目加叫法必须真的生效', () => {
  const entry = {
    canonical: '粉丝', kind: 'jargon', aliases: ['fans'], source: 'manual',
    status: 'confirmed', archived: false, usedIn: 0, createdAt: 1, updatedAt: 1,
  };

  it('「＋叫法」→ 输入 → 保存，会发出 setAliases 且带上新叫法', async () => {
    const sent: Record<string, unknown>[] = [];
    const { window, shadow } = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      if (msg['type'] === 'lexicon:get') {
        return { ok: true, seedTotal: 51, lexicon: { groupId: '728481', groupName: '组', entries: [entry], pending: {}, updatedAt: 1 } };
      }
      if (msg['type'] === 'lexicon:setAliases') {
        sent.push(msg);
        return { ok: true, lexicon: { groupId: '728481', groupName: '组', entries: [{ ...entry, aliases: [...entry.aliases, 'fsls'] }], pending: {}, updatedAt: 2 } };
      }
      return undefined;
    });

    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    shadow.querySelector('[data-action="lexicon"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));

    const addAlias = [...shadow.querySelectorAll('[data-act="add-alias"]')][0] as HTMLElement;
    expect(addAlias).toBeTruthy();
    addAlias.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    const input = shadow.querySelector('[data-role="alias-value"]') as HTMLInputElement;
    input.value = 'fsls';
    const save = [...shadow.querySelectorAll('[data-act="save-alias"]')][0] as HTMLElement;
    save.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));

    expect(sent).toHaveLength(1);
    expect((sent[0] as { aliases: string[] }).aliases).toContain('fsls');
  });
});

describe('批量进行中，最小化后按钮本身要能看出来', () => {
  const batchSnap = {
    id: 'b1', groupId: '728481', groupName: '组', phase: 'running',
    items: [
      { topicId: '1', url: 'u1', title: 'a', replies: 3, state: 'done', prevTotal: null, diff: 0 },
      { topicId: '2', url: 'u2', title: 'b', replies: 3, state: 'running', prevTotal: null, diff: 0 },
      { topicId: '3', url: 'u3', title: 'c', replies: 3, state: 'pending', prevTotal: null, diff: 0 },
    ],
    cursor: 1, doneCount: 1, failedCount: 0, skippedCount: 0,
    message: '正在分析 2/3：b', startedAt: Date.now(), updatedAt: Date.now(), failedUrls: [],
    currentSince: Date.now() - 5000,
  };

  it('浮动按钮显示「批量 x/y」而不是「批量分析」', async () => {
    const { window, shadow, pushBatch } = boot('https://www.douban.com/group/728481/', () => ({ ok: true }));
    pushBatch(batchSnap);
    await new Promise((r) => setTimeout(r, 40));
    const label = shadow.querySelector('.da-btn')?.textContent ?? '';
    expect(label).toContain('批量 1/3');
    expect(shadow.querySelector('.da-btn')?.classList.contains('busy')).toBe(true);
    // 关掉/最小化面板后标签仍然在
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    expect(shadow.querySelector('.da-btn')?.textContent).toContain('批量 1/3');
  });

  it('暂停时按钮显示「批量已暂停」', async () => {
    const { shadow, pushBatch } = boot('https://www.douban.com/group/728481/', () => ({ ok: true }));
    pushBatch({ ...batchSnap, phase: 'paused' });
    await new Promise((r) => setTimeout(r, 40));
    expect(shadow.querySelector('.da-btn')?.textContent).toContain('批量已暂停');
  });
});

describe('小组页从历史「查看」也要能出结果（不能停在批量界面）', () => {
  function respond(msg: Record<string, unknown>): unknown {
    if (msg['type'] === 'history:list') {
      return {
        ok: true,
        entries: [{
          topicId: '11', title: '历史楼', url: 'u', groupId: '', groupName: '',
          analyzedAt: Date.now() - 1000, total: 10, headline: '小组页里的历史总结',
          mode: 'chat', topicCount: 0, topEntities: [], hotComments: [], highlights: [],
        }],
      };
    }
    if (msg['type'] === 'history:get') {
      return {
        ok: true,
        entry: {
          topicId: '11', url: 'u', title: '历史楼', analyzedAt: Date.now() - 1000, total: 10,
          stats: undefined,
          result: { mode: 'chat', headline: '小组页里的历史总结', topics: [], hotComments: [], highlights: [], caveats: [] },
          aliases: { groups: [] },
        },
      };
    }
    if (msg['type'] === 'batch:state') return { ok: true, batch: null };
    return { ok: true };
  }

  it('缺 stats 的老记录也能打开，并退出批量视图', async () => {
    const { window, shadow } = boot('https://www.douban.com/group/728481/', respond);
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    shadow.querySelector('[data-action="history"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    const view = shadow.querySelector('[data-act="open"]') as HTMLElement;
    view?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    expect(shadow.querySelector('[data-role="body"]')?.textContent).toContain('小组页里的历史总结');
  });
});

describe('深浅色切换必须真的生效', () => {
  it('点月牙会切换 .dark、换图标、并记住选择', async () => {
    const { window, shadow } = boot();
    const btn = shadow.querySelector('[data-action="dark"]') as HTMLElement;
    // 打开面板
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 20));
    expect(btn.textContent).toBe('🌙');
    btn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 20));
    expect(shadow.querySelector('.da-root')?.classList.contains('dark')).toBe(true);
    expect(btn.textContent).toBe('☀️');
    btn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 20));
    expect(shadow.querySelector('.da-root')?.classList.contains('dark')).toBe(false);
    expect(btn.textContent).toBe('🌙');
  });
});

describe('分析窗口位置：记忆 + 夹紧（刷新不漂移）', () => {
  /** jsdom 没有布局：给面板一个固定尺寸，才能测夹紧逻辑 */
  function stubRect(
    shadow: ShadowRoot,
    size = { width: 440, height: 600 },
  ): HTMLElement {
    const panel = shadow.querySelector('.da-panel') as HTMLElement;
    panel.getBoundingClientRect = () =>
      ({
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        width: size.width,
        height: size.height,
        right: size.width,
        bottom: size.height,
        toJSON: () => ({}),
      }) as DOMRect;
    return panel;
  }

  async function openPanel(window: JSDOM['window'], shadow: ShadowRoot): Promise<void> {
    shadow.querySelector('.da-btn')?.dispatchEvent(
      new window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 60));
  }

  it('旧版像素坐标不再恢复：仍用 CSS 的右下角锚点', async () => {
    const { shadow } = boot('https://www.douban.com/group/topic/506773403/', undefined, {
      storage: {
        panelPosV2: { right: 30, bottom: 600 },
        panelPos: { x: 120, y: 140 },
      },
    });
    await new Promise((r) => setTimeout(r, 30));
    const panel = shadow.querySelector('.da-panel') as HTMLElement;
    expect(panel.style.left).toBe('');
    expect(panel.style.top).toBe('');
    expect(panel.style.right).toBe('');
    expect(panel.style.bottom).toBe('');
  });

  it('拖动时整块面板都夹在视口内，松手后存的是比例而不是像素', async () => {
    const { window, shadow, store } = boot('https://www.douban.com/group/topic/506773403/');
    const panel = stubRect(shadow);
    await openPanel(window, shadow);
    const head = shadow.querySelector('.da-head') as HTMLElement;

    head.dispatchEvent(
      new window.PointerEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 50 }),
    );
    head.dispatchEvent(
      new window.PointerEvent('pointermove', { bubbles: true, clientX: 300, clientY: 200 }),
    );
    await new Promise((r) => setTimeout(r, 10));
    expect(panel.style.left).toBe('200px');
    expect(panel.style.top).toBe('150px');

    // 往右下角甩出屏幕：夹住整块面板（1024-440-8 / 768-600-8）
    head.dispatchEvent(
      new window.PointerEvent('pointermove', { bubbles: true, clientX: 5000, clientY: 5000 }),
    );
    await new Promise((r) => setTimeout(r, 10));
    expect(panel.style.left).toBe('576px');
    expect(panel.style.top).toBe('160px');

    head.dispatchEvent(
      new window.PointerEvent('pointerup', { bubbles: true, clientX: 5000, clientY: 5000 }),
    );
    await new Promise((r) => setTimeout(r, 30));
    // 贴到最右下 = 比例 1/1，换个窗口也不会跑出可见区
    expect(store['panelPosRatio']).toEqual({ x: 1, y: 1 });
    expect(store['panelPos']).toBeUndefined();
  });

  it('刷新后按存下的比例回到同一位置，多次刷新不漂移', async () => {
    const storage = { panelPosRatio: { x: 0.338, y: 0.934 } };
    const positions: string[] = [];
    for (let i = 0; i < 3; i += 1) {
      const h = boot('https://www.douban.com/group/topic/506773403/', undefined, { storage });
      stubRect(h.shadow);
      await openPanel(h.window, h.shadow);
      const panel = h.shadow.querySelector('.da-panel') as HTMLElement;
      positions.push(`${panel.style.left}/${panel.style.top}`);
      // 打开面板不会回写坐标：比例始终是同一份，不会越存越偏
      expect(h.store['panelPosRatio']).toEqual({ x: 0.338, y: 0.934 });
    }
    expect(positions).toEqual(['200px/150px', '200px/150px', '200px/150px']);
  });

  it('面板变高时底部仍留在视口内（比例 1/1 也只到边距）', async () => {
    const { window, shadow } = boot('https://www.douban.com/group/topic/506773403/', undefined, {
      storage: { panelPosRatio: { x: 1, y: 1 } },
    });
    stubRect(shadow, { width: 440, height: 700 });
    await openPanel(window, shadow);
    const panel = shadow.querySelector('.da-panel') as HTMLElement;
    expect(panel.style.left).toBe('576px');
    expect(panel.style.top).toBe('60px'); // 768 - 700 - 8
  });

  it('面板比视口还高时贴住上边距，不会算出负坐标', async () => {
    const { window, shadow } = boot('https://www.douban.com/group/topic/506773403/', undefined, {
      storage: { panelPosRatio: { x: 0, y: 1 } },
    });
    stubRect(shadow, { width: 440, height: 1200 });
    await openPanel(window, shadow);
    const panel = shadow.querySelector('.da-panel') as HTMLElement;
    expect(panel.style.left).toBe('8px');
    expect(panel.style.top).toBe('8px');
  });

  it('双击标题栏复位：清掉内联坐标，也删掉记忆', async () => {
    const { window, shadow, store } = boot('https://www.douban.com/group/topic/506773403/');
    const panel = stubRect(shadow);
    await openPanel(window, shadow);
    panel.style.left = '300px';
    panel.style.top = '200px';
    store['panelPosRatio'] = { x: 0.5, y: 0.5 };
    const head = shadow.querySelector('.da-head') as HTMLElement;
    head.dispatchEvent(new window.MouseEvent('dblclick', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 30));
    expect(panel.style.left).toBe('');
    expect(panel.style.top).toBe('');
    expect(store['panelPosRatio']).toBeUndefined();
  });
});

describe('手机端适配（Quetta / Android，窄视口全屏抽屉）', () => {
  it('iPhone 竖屏下 .da-root 带 mobile 类（全屏抽屉样式由此生效）', () => {
    const h = boot(undefined, undefined, { viewport: { width: 390, height: 844 } });
    expect(h.shadow.querySelector('.da-root')?.classList.contains('mobile')).toBe(true);
  });

  it('桌面宽度不套用手机布局', () => {
    const h = boot(undefined, undefined, { viewport: { width: 1440, height: 900 } });
    expect(h.shadow.querySelector('.da-root')?.classList.contains('mobile')).toBe(false);
  });

  it('手机端不使用桌面记住的像素宽高（否则会横向溢出屏幕）', async () => {
    const h = boot(undefined, undefined, {
      viewport: { width: 390, height: 844 },
      storage: { panelSizePx: { width: 900, height: 700 } },
    });
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    const panel = h.shadow.querySelector('.da-panel') as HTMLElement;
    expect(panel.style.width).toBe('');
    expect(panel.style.height).toBe('');
  });

  it('手机端不恢复桌面记住的面板位置（全屏抽屉不该被 left/top 钉住）', async () => {
    const h = boot(undefined, undefined, {
      viewport: { width: 390, height: 844 },
      storage: { panelPosRatio: { x: 0.9, y: 0.9 } },
    });
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    const panel = h.shadow.querySelector('.da-panel') as HTMLElement;
    expect(panel.style.left).toBe('');
    expect(panel.style.top).toBe('');
  });

  it('标题栏下拉滑动可关闭面板', async () => {
    const h = boot(undefined, undefined, { viewport: { width: 390, height: 844 } });
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    const panel = h.shadow.querySelector('.da-panel') as HTMLElement;
    expect(panel.classList.contains('open')).toBe(true);
    const head = h.shadow.querySelector('.da-head') as HTMLElement;
    head.dispatchEvent(new h.window.PointerEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 50 }));
    head.dispatchEvent(new h.window.PointerEvent('pointerup', { bubbles: true, clientX: 103, clientY: 160 }));
    await new Promise((r) => setTimeout(r, 40));
    expect(panel.classList.contains('open')).toBe(false);
  });

  it('标题栏轻点不会关闭面板', async () => {
    const h = boot(undefined, undefined, { viewport: { width: 390, height: 844 } });
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    const panel = h.shadow.querySelector('.da-panel') as HTMLElement;
    const head = h.shadow.querySelector('.da-head') as HTMLElement;
    head.dispatchEvent(new h.window.PointerEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 50 }));
    head.dispatchEvent(new h.window.PointerEvent('pointerup', { bubbles: true, clientX: 102, clientY: 53 }));
    await new Promise((r) => setTimeout(r, 40));
    expect(panel.classList.contains('open')).toBe(true);
  });

  it('手机端标题行右端有常驻关闭按钮（不在会横滚的按钮条里）', () => {
    const h = boot(undefined, undefined, { viewport: { width: 390, height: 844 } });
    const close = h.shadow.querySelector('[data-role="title-close"]') as HTMLElement | null;
    expect(close).toBeTruthy();
    // 放进 .da-head-actions 就会跟着横向滚走、初始不可见 —— 手机上等于没有出口
    expect(close?.closest('.da-head-actions')).toBeNull();
    expect(close?.parentElement?.className).toBe('da-title');
    expect(close?.getAttribute('data-action')).toBe('minimize');
    expect(close?.getAttribute('aria-label')).toBe('收起面板');
    // 字形走伪元素，别污染标题的 textContent
    expect(close?.textContent).toBe('');
  });

  it('手机端从按钮条上起手的下滑也能收起（不复用上一次手势的起点）', async () => {
    const h = boot(undefined, undefined, { viewport: { width: 390, height: 844 } });
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    const panel = h.shadow.querySelector('.da-panel') as HTMLElement;
    const head = h.shadow.querySelector('.da-head') as HTMLElement;
    const title = h.shadow.querySelector('.da-title') as HTMLElement;
    const btn = h.shadow.querySelector('[data-action="history"]') as HTMLElement;

    // 上一次手势收在屏幕很靠下的位置：起点若被留在那里，下一次算出来就是往上滑
    title.dispatchEvent(new h.window.PointerEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 700 }));
    title.dispatchEvent(new h.window.PointerEvent('pointerup', { bubbles: true, clientX: 100, clientY: 700 }));
    await new Promise((r) => setTimeout(r, 20));
    expect(panel.classList.contains('open')).toBe(true);

    // 这次手指落在按钮上（手机标题栏大半是按钮），照样要能往下滑收起
    btn.dispatchEvent(new h.window.PointerEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 50 }));
    btn.dispatchEvent(new h.window.PointerEvent('pointerup', { bubbles: true, clientX: 103, clientY: 160 }));
    await new Promise((r) => setTimeout(r, 40));
    expect(panel.classList.contains('open')).toBe(false);
    expect(head.classList.contains('da-head')).toBe(true);
  });

  it('手机端顶部有下滑抓手（手势落点提示）', () => {
    const h = boot(undefined, undefined, { viewport: { width: 390, height: 844 } });
    const grab = h.shadow.querySelector('.da-head [data-role="grab"]') as HTMLElement | null;
    expect(grab).toBeTruthy();
    expect(grab?.closest('[data-action]')).toBeNull();
  });

  it('手机端横向拖动不会移动面板', async () => {
    const h = boot(undefined, undefined, { viewport: { width: 390, height: 844 } });
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    const panel = h.shadow.querySelector('.da-panel') as HTMLElement;
    const head = h.shadow.querySelector('.da-head') as HTMLElement;
    head.dispatchEvent(new h.window.PointerEvent('pointerdown', { bubbles: true, clientX: 100, clientY: 50 }));
    head.dispatchEvent(new h.window.PointerEvent('pointermove', { bubbles: true, clientX: 300, clientY: 60 }));
    head.dispatchEvent(new h.window.PointerEvent('pointerup', { bubbles: true, clientX: 300, clientY: 60 }));
    await new Promise((r) => setTimeout(r, 40));
    expect(panel.style.left).toBe('');
    expect(panel.style.top).toBe('');
    expect(panel.classList.contains('open')).toBe(true);
  });

  it('手机端弹层直接铺满（不再算左侧空间）', async () => {
    const h = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      if (msg['type'] === 'history:peek') {
        return { ok: true, exists: true, total: 1200, analyzedAt: 1796000000000, title: '闲聊楼' };
      }
      if (msg['type'] === 'history:get') {
        return {
          ok: true,
          entry: {
            result: {
              mode: 'chat',
              headline: '结论',
              topics: [{ entity: '周可可', description: '常被提到', hotness: '🔥', sentiment: 'mixed', citations: ['c1'] }],
              hotComments: [],
              highlights: [],
              caveats: [],
            },
            stats: zeroStats(),
            aliases: { groups: [] },
            title: '闲聊楼',
            url: 'https://www.douban.com/group/topic/506773403/',
            total: 1200,
            analyzedAt: 1796000000000,
            citations: [{ id: 'c1', floor: 812, authorName: '甲', text: '原文内容' }],
          },
        };
      }
      return undefined;
    }, { viewport: { width: 390, height: 844 } });
    await new Promise((r) => setTimeout(r, 60));
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    h.shadow.querySelector('[data-action="view-last"]')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 100));
    h.shadow.querySelector('[data-action="cite"][data-id="c1"]')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 50));
    const card = h.shadow.querySelector('[data-role="cite-card"]') as HTMLElement;
    expect(card.style.left).toBe('');
    expect(card.style.width).toBe('');
    expect(h.shadow.querySelector('[data-role="citation-card"]')?.classList.contains('inside')).toBe(true);
  });

  it('横竖屏切换时重新判定移动端模式', async () => {
    const h = boot(undefined, undefined, { viewport: { width: 390, height: 844 } });
    const rootEl = h.shadow.querySelector('.da-root') as HTMLElement;
    expect(rootEl.classList.contains('mobile')).toBe(true);
    Object.defineProperty(h.window, 'innerWidth', { value: 844, configurable: true, writable: true });
    Object.defineProperty(h.window, 'innerHeight', { value: 390, configurable: true, writable: true });
    // 转屏时 visualViewport 也会跟着变（这里同步桩，模拟真实行为）
    (h.window as unknown as { visualViewport: { width: number; height: number } }).visualViewport.width = 844;
    (h.window as unknown as { visualViewport: { width: number; height: number } }).visualViewport.height = 390;
    h.window.dispatchEvent(new h.window.Event('resize'));
    await new Promise((r) => setTimeout(r, 40));
    expect(rootEl.classList.contains('mobile')).toBe(false);
  });
});

function zeroStats(): Record<string, unknown> {
    return {
      total: 1200,
      declaredTotal: 1200,
      topicCommentsCount: 1200,
      authors: 88,
      topSpeakers: [],
      top5Share: 0,
      startAt: '',
      endAt: '',
      spanHours: 0,
      avgIntervalMinutes: 0,
      charsTotal: 0,
      avgChars: 0,
      medianChars: 0,
      shortCount: 0,
      repeatCount: 0,
      noiseCount: 0,
      questionCount: 0,
      linkCount: 0,
      photoComments: 0,
      foldedCount: 0,
      likesSum: 12,
      withLikes: 0,
      maxLikes: 0,
      p50Likes: 0,
      p90Likes: 0,
      zeroLikeRate: 0,
      ipDistribution: [],
      heat: [],
    };
  }

describe('复制 Markdown：带标题/话题/引用楼层', () => {
  it('结果页「复制 Markdown」写入剪贴板，内容含总结与引用楼层', async () => {
    let copied = '';
    const entry = {
      result: {
        mode: 'chat',
        headline: '这楼在聊舞台',
        topics: [
          {
            entity: '周可可',
            description: '被反复提到',
            hotness: '🔥🔥',
            sentiment: 'mixed',
            citations: ['c1'],
          },
        ],
        hotComments: [{ commentId: 'c1', floor: 812, why: '被多人接话' }],
        highlights: [],
        caveats: [],
      },
      stats: zeroStats(),
      aliases: { groups: [] },
      title: '闲聊楼',
      url: 'https://www.douban.com/group/topic/1/',
      total: 1200,
      analyzedAt: 1796000000000,
      citations: [{ id: 'c1', floor: 812, authorName: '甲', text: '原文' }],
    };
    const h = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      if (msg['type'] === 'history:peek') {
        return { ok: true, exists: true, total: 1200, analyzedAt: 1796000000000, title: '闲聊楼' };
      }
      if (msg['type'] === 'history:get') return { ok: true, entry };
      return undefined;
    });
    Object.defineProperty(h.window.navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          copied = String(text);
        },
      },
      configurable: true,
    });

    await new Promise((r) => setTimeout(r, 40));
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    h.shadow.querySelector('[data-action="view-last"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 80));

    const btn = h.shadow.querySelector('[data-action="copy-md"]') as HTMLElement | null;
    expect(btn).toBeTruthy();
    btn!.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));

    expect(copied).toContain('# 闲聊楼');
    expect(copied).toContain('## 总结');
    expect(copied).toContain('这楼在聊舞台');
    expect(copied).toContain('引用：#812');
    expect(h.shadow.querySelector('.da-toast')?.textContent).toContain('已复制');
  });
});


describe('追问：流式回答', () => {
  const entry = {
    result: {
      mode: 'chat',
      headline: '这楼在聊舞台',
      topics: [
        { entity: '周可可', description: '被反复提到', hotness: '🔥🔥', sentiment: 'mixed', citations: ['c1'] },
      ],
      hotComments: [],
      highlights: [],
      caveats: [],
    },
    stats: zeroStats(),
    aliases: { groups: [] },
    title: '闲聊楼',
    url: 'https://www.douban.com/group/topic/1/',
    total: 1200,
    analyzedAt: 1796000000000,
    citations: [{ id: 'c1', floor: 812, authorName: '甲', text: '原文' }],
  };

  async function openResult(): Promise<ReturnType<typeof boot>> {
    const h = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      if (msg['type'] === 'history:peek') {
        return { ok: true, exists: true, total: 1200, analyzedAt: 1796000000000, title: '闲聊楼' };
      }
      if (msg['type'] === 'history:get') return { ok: true, entry };
      return undefined;
    });
    await new Promise((r) => setTimeout(r, 50));
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    h.shadow.querySelector('[data-action="view-last"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 80));
    return h;
  }

  it('发送问题 → 端口收到 ask；token 逐字写入；done 显示检索范围与引用', async () => {
    const h = await openResult();
    const q = h.shadow.querySelector('[data-role="followup-q"]') as HTMLTextAreaElement;
    expect(q).toBeTruthy();
    q.value = '第 812 楼说了什么？';
    h.shadow.querySelector('[data-action="followup-send"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 40));

    expect(h.followupSent[0]).toMatchObject({
      action: 'ask',
      topicId: '506773403',
      question: '第 812 楼说了什么？',
      scope: 'thread',
    });

    h.followupReply({ type: 'token', text: '他' });
    h.followupReply({ type: 'token', text: '说很稳' });
    const answer = h.shadow.querySelector('[data-role="followup-answer"]') as HTMLElement;
    expect(answer.textContent).toBe('他说很稳');

    h.followupReply({
      type: 'done',
      citations: [{ floor: 812, excerpt: '周可可的舞台很稳' }],
      notes: ['同时检索 1 个历史帖'],
      scope: { threads: 2, floors: 12 },
    });
    await new Promise((r) => setTimeout(r, 20));
    const status = h.shadow.querySelector('[data-role="followup-status"]')?.textContent ?? '';
    expect(status).toContain('检索 2 个帖子 · 12 层');
    expect(status).toContain('同时检索 1 个历史帖');
    expect(h.shadow.querySelector('[data-role="followup-cites"]')?.textContent).toContain('#812');
  });

  it('勾选「同时查相关历史帖」时 scope 是 group；出错要显示原因', async () => {
    const h = await openResult();
    (h.shadow.querySelector('[data-role="followup-q"]') as HTMLTextAreaElement).value = '舞台稳吗';
    (h.shadow.querySelector('[data-role="followup-cross"]') as HTMLInputElement).checked = true;
    h.shadow.querySelector('[data-action="followup-send"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 40));
    expect(h.followupSent[0]).toMatchObject({ scope: 'group' });

    h.followupReply({ type: 'error', error: '没有找到相关楼层' });
    await new Promise((r) => setTimeout(r, 20));
    expect(h.shadow.querySelector('[data-role="followup-status"]')?.textContent).toContain(
      '追问没有执行',
    );
    expect(h.shadow.querySelector('[data-role="followup-error"]')?.textContent).toContain(
      '没有找到相关楼层',
    );
  });

  it('空问题不发请求，只提示', async () => {
    const h = await openResult();
    h.shadow.querySelector('[data-action="followup-send"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 30));
    expect(h.followupSent).toHaveLength(0);
    expect(h.shadow.querySelector('.da-toast')?.textContent).toContain('先写个问题');
  });
});

describe('面板尺寸：拖拽 + 记住', () => {
  async function openPanel(window: JSDOM['window'], shadow: ShadowRoot): Promise<void> {
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
  }

  it('拖右下角把手改尺寸，松手存像素', async () => {
    const { window, shadow, store } = boot('https://www.douban.com/group/topic/506773403/');
    await new Promise((r) => setTimeout(r, 40));
    await openPanel(window, shadow);
    const panel = shadow.querySelector('.da-panel') as HTMLElement;
    const handle = shadow.querySelector('[data-role="resize"]') as HTMLElement;
    expect(handle).toBeTruthy();

    // 默认宽 440、高按兜底 300：拖 +120 / +90
    handle.dispatchEvent(new window.PointerEvent('pointerdown', { bubbles: true, clientX: 0, clientY: 0 }));
    handle.dispatchEvent(new window.PointerEvent('pointermove', { bubbles: true, clientX: 120, clientY: 90 }));
    expect(panel.style.width).toBe('560px');
    expect(panel.style.height).toBe('390px');

    handle.dispatchEvent(new window.PointerEvent('pointerup', { bubbles: true, clientX: 120, clientY: 90 }));
    await new Promise((r) => setTimeout(r, 30));
    expect(store['panelSizePx']).toEqual({ width: 560, height: 390 });
  });

  it('刷新后按存的尺寸还原（不越界）', async () => {
    const { window, shadow } = boot('https://www.douban.com/group/topic/506773403/', undefined, {
      storage: { panelSizePx: { width: 600, height: 500 } },
    });
    await new Promise((r) => setTimeout(r, 60));
    await openPanel(window, shadow);
    const panel = shadow.querySelector('.da-panel') as HTMLElement;
    expect(panel.style.width).toBe('600px');
    expect(panel.style.height).toBe('500px');
    expect(panel.style.maxHeight).toBe('none');
  });

  it('存了超大尺寸会夹到视口内（1024×768 → 1008×752）', async () => {
    const { window, shadow } = boot('https://www.douban.com/group/topic/506773403/', undefined, {
      storage: { panelSizePx: { width: 5000, height: 5000 } },
    });
    await new Promise((r) => setTimeout(r, 60));
    await openPanel(window, shadow);
    const panel = shadow.querySelector('.da-panel') as HTMLElement;
    expect(panel.style.width).toBe('1008px');
    expect(panel.style.height).toBe('752px');
  });
});

describe('右键「加入本组代号词典」', () => {
  it('话题页先问组 id，再写入词表并提示', async () => {
    const h = boot('https://www.douban.com/group/topic/506773403/');
    await new Promise((r) => setTimeout(r, 60));
    h.runtimeMessage({ type: 'da:selection-add', text: ' 土土 ' });
    await new Promise((r) => setTimeout(r, 100));
    const add = h.sentMessages.find((m) => m['type'] === 'lexicon:add');
    expect(add).toMatchObject({ groupId: '728481', canonical: '土土', aliases: [] });
    expect(h.shadow.querySelector('.da-toast')?.textContent).toContain('已加入本组词典');
  });

  it('解析不到小组时不写词表，明确提示只在小组页可用', async () => {
    const h = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      if (msg['type'] === 'topic:group') return { ok: true, groupId: '', groupName: '' };
      return undefined;
    });
    await new Promise((r) => setTimeout(r, 60));
    h.runtimeMessage({ type: 'da:selection-add', text: '土土' });
    await new Promise((r) => setTimeout(r, 100));
    expect(h.sentMessages.some((m) => m['type'] === 'lexicon:add')).toBe(false);
    expect(h.shadow.querySelector('.da-toast')?.textContent).toContain('只在小组页或话题页可用');
  });

  it('空选区直接忽略，不打扰用户', async () => {
    const h = boot('https://www.douban.com/group/topic/506773403/');
    await new Promise((r) => setTimeout(r, 60));
    h.runtimeMessage({ type: 'da:selection-add', text: '   ' });
    await new Promise((r) => setTimeout(r, 60));
    expect(h.sentMessages.some((m) => m['type'] === 'lexicon:add')).toBe(false);
  });
});

describe('历史按钮：有历史和空状态长得不一样', () => {
  it('有 7 条历史、本帖也分析过时，按钮显示条数 + 两档高亮', async () => {
    const { shadow } = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      if (msg['type'] === 'history:count') return { ok: true, count: 7 };
      if (msg['type'] === 'history:peek') return { ok: true, exists: true };
      return undefined;
    });
    await new Promise((r) => setTimeout(r, 50));
    const btn = shadow.querySelector('[data-action="history"]') as HTMLElement;
    expect(btn.textContent).toContain('7');
    expect(btn.classList.contains('has-data')).toBe(true);
    expect(btn.classList.contains('has-current')).toBe(true);
  });

  it('没有历史时不加任何高亮 class，只显示「历史」', async () => {
    const { shadow } = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      if (msg['type'] === 'history:count') return { ok: true, count: 0 };
      if (msg['type'] === 'history:peek') return { ok: true, exists: false };
      return undefined;
    });
    await new Promise((r) => setTimeout(r, 50));
    const btn = shadow.querySelector('[data-action="history"]') as HTMLElement;
    expect(btn.textContent?.trim()).toBe('📜 历史');
    expect(btn.classList.contains('has-data')).toBe(false);
  });
});

describe('结果编辑：改结论 / 隐藏话题 / 备注 + 撤销', () => {
  const baseEntry = {
    result: {
      mode: 'chat',
      headline: '原结论',
      topics: [
        { entity: '周可可', description: '描述一', hotness: '🔥', sentiment: 'neutral', citations: ['c1'] },
        { entity: '张杰', description: '描述二', hotness: '🔥', sentiment: 'neutral', citations: ['c1'] },
      ],
      hotComments: [],
      highlights: [],
      caveats: [],
    },
    stats: zeroStats(),
    aliases: { groups: [] },
    title: '闲聊楼',
    url: 'https://www.douban.com/group/topic/1/',
    total: 1200,
    analyzedAt: 1796000000000,
    citations: [{ id: 'c1', floor: 812, authorName: '甲', text: '原文' }],
  };

  async function openResult(): Promise<{ h: ReturnType<typeof boot>; current: () => Record<string, unknown> }> {
    let current: Record<string, unknown> = JSON.parse(JSON.stringify(baseEntry));
    const h = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      if (msg['type'] === 'history:peek') {
        return { ok: true, exists: true, total: 1200, analyzedAt: 1796000000000, title: '闲聊楼' };
      }
      if (msg['type'] === 'history:get') return { ok: true, entry: current };
      if (msg['type'] === 'history:update') {
        const patch = msg['patch'] as { headline?: string; note?: string; hideTopics?: number[] };
        const result = current['result'] as { headline: string; topics: { entity: string }[] };
        const next = {
          ...current,
          ...(patch.note ? { note: patch.note } : {}),
          result: {
            ...result,
            headline: patch.headline ?? result.headline,
            topics: result.topics.filter((_, i) => !(patch.hideTopics ?? []).includes(i)),
          },
        };
        current = next;
        return { ok: true, entry: next };
      }
      if (msg['type'] === 'history:undoEdit') {
        current = JSON.parse(JSON.stringify(baseEntry));
        return { ok: true, entry: current };
      }
      return undefined;
    });
    await new Promise((r) => setTimeout(r, 50));
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    h.shadow.querySelector('[data-action="view-last"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 80));
    return { h, current: () => current };
  }

  it('保存只发白名单字段；保存后刷新结果并亮出撤销', async () => {
    const { h } = await openResult();
    h.shadow.querySelector('[data-action="edit"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 40));

    const headline = h.shadow.querySelector('[data-role="edit-headline"]') as HTMLInputElement;
    expect(headline.value).toBe('原结论');
    headline.value = '新结论';
    (h.shadow.querySelector('[data-role="edit-note"]') as HTMLTextAreaElement).value = '第 7 期首播';
    const hides = h.shadow.querySelectorAll('[data-role="edit-hide"]');
    expect(hides.length).toBe(2);
    (hides[1] as HTMLInputElement).checked = true;

    h.shadow.querySelector('[data-action="edit-save"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 150));

    const msg = h.sentMessages.find((m) => m['type'] === 'history:update');
    expect(msg).toMatchObject({
      topicId: '506773403',
      patch: { headline: '新结论', note: '第 7 期首播', hideTopics: [1] },
    });
    expect(h.shadow.textContent).toContain('新结论');
    expect(h.shadow.textContent).toContain('第 7 期首播');
    // 被隐藏的话题不再出现在结果里
    expect(h.shadow.querySelector('[data-role="edit"]')).toBeNull();
    expect(h.shadow.querySelector('[data-role="undo"]')?.getAttribute('style')).not.toContain(
      'display: none',
    );
    expect(h.shadow.querySelector('.da-toast')?.textContent).toContain('已保存');
  });

  it('撤销会发 history:undoEdit 并恢复原结论', async () => {
    const { h } = await openResult();
    h.shadow.querySelector('[data-action="edit"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 40));
    (h.shadow.querySelector('[data-role="edit-headline"]') as HTMLInputElement).value = '新结论';
    h.shadow.querySelector('[data-action="edit-save"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 150));
    expect(h.shadow.textContent).toContain('新结论');

    h.shadow.querySelector('[data-action="edit-undo"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 150));
    expect(h.sentMessages.some((m) => m['type'] === 'history:undoEdit')).toBe(true);
    expect(h.shadow.textContent).toContain('原结论');
    expect(h.shadow.textContent).toContain('已撤销');
  });

  it('取消不写回历史', async () => {
    const { h } = await openResult();
    h.shadow.querySelector('[data-action="edit"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 40));
    (h.shadow.querySelector('[data-role="edit-headline"]') as HTMLInputElement).value = '不想保存';
    h.shadow.querySelector('[data-action="edit-cancel"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 60));
    expect(h.sentMessages.some((m) => m['type'] === 'history:update')).toBe(false);
    expect(h.shadow.querySelector('[data-role="edit"]')).toBeNull();
  });
});

describe('分享图：canvas 导出 PNG', () => {
  const entry = {
    result: {
      mode: 'chat',
      headline: '这楼在聊舞台',
      topics: [{ entity: '周可可', description: '被反复提到', hotness: '🔥🔥', sentiment: 'mixed', citations: ['c1'] }],
      hotComments: [],
      highlights: [],
      caveats: [],
    },
    stats: zeroStats(),
    aliases: { groups: [] },
    title: '闲聊楼',
    url: 'https://www.douban.com/group/topic/1/',
    total: 1200,
    analyzedAt: 1796000000000,
    citations: [{ id: 'c1', floor: 812, authorName: '甲', text: '原文' }],
  };

  async function openResult(): Promise<{ h: ReturnType<typeof boot> }> {
    const h = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      if (msg['type'] === 'history:peek') {
        return { ok: true, exists: true, total: 1200, analyzedAt: 1796000000000, title: '闲聊楼' };
      }
      if (msg['type'] === 'history:get') return { ok: true, entry };
      return undefined;
    });
    await new Promise((r) => setTimeout(r, 50));
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    h.shadow.querySelector('[data-action="view-last"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 80));
    return { h };
  }

  it('浏览器环境（有 canvas）会生成 PNG 并触发下载', async () => {
    const { h } = await openResult();
    const drawn: string[] = [];
    const fakeCtx = {
      fillStyle: '',
      font: '',
      fillRect: () => {},
      fillText: (text: string) => drawn.push(text),
    };
    const canvasProto = h.window.HTMLCanvasElement.prototype as unknown as Record<string, unknown>;
    canvasProto['getContext'] = () => fakeCtx;
    canvasProto['toBlob'] = (cb: (b: Blob | null) => void) => cb(new Blob(['png'], { type: 'image/png' }));
    const urlProto = h.window.URL as unknown as Record<string, unknown>;
    urlProto['createObjectURL'] = () => 'blob:fake';
    urlProto['revokeObjectURL'] = () => {};
    let downloaded = '';
    (h.window.HTMLAnchorElement.prototype as unknown as { click: () => void }).click = function (
      this: HTMLAnchorElement,
    ) {
      downloaded = this.download;
    };

    h.shadow.querySelector('[data-action="share-card"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 80));

    expect(drawn.join('\n')).toContain('这楼在聊舞台');
    expect(drawn.join('\n')).toContain('由「豆瓣AI分析助手」生成');
    expect(downloaded).toBe('douban-ai-506773403.png');
    expect(h.shadow.querySelector('.da-toast')?.textContent).toContain('分享图已生成');
  });

  it('没有 canvas 的环境给出明确失败提示，不静默', async () => {
    const { h } = await openResult();
    h.shadow.querySelector('[data-action="share-card"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 60));
    expect(h.shadow.querySelector('.da-toast')?.textContent).toContain('生成图片失败');
  });
});

describe('小组列表页：从历史点开某楼后可以追问', () => {
  const groupHtml = `<div id="content"><a href="/group/728481/">小组</a>
    <ul><li><a href="/group/topic/111/">闲聊楼</a><span>123 条回应</span></li></ul></div>`;

  const entry = {
    result: {
      mode: 'chat',
      headline: '这楼在聊舞台',
      topics: [{ entity: '周可可', description: '常被提到', hotness: '🔥', sentiment: 'mixed', citations: ['c1'] }],
      hotComments: [],
      highlights: [],
      caveats: [],
    },
    stats: zeroStats(),
    aliases: { groups: [] },
    title: '闲聊楼',
    url: 'https://www.douban.com/group/topic/506773403/',
    total: 1200,
    analyzedAt: 1796000000000,
    citations: [{ id: 'c1', floor: 812, authorName: '甲', text: '原文' }],
  };

  function bootGroup() {
    return boot(
      'https://www.douban.com/group/728481/',
      (msg) => {
        const type = String(msg['type']);
        if (type === 'history:count') return { ok: true, count: 3 };
        if (type === 'history:peek') return { ok: true, exists: false };
        if (type === 'history:list') {
          return {
            ok: true,
            entries: [
              {
                topicId: '506773403',
                title: '闲聊楼',
                groupId: '728481',
                groupName: '我离不开音综',
                url: 'https://www.douban.com/group/topic/506773403/',
                analyzedAt: 1796000000000,
                total: 1200,
                headline: '这楼在聊舞台',
                mode: 'chat',
                topicCount: 1,
                topEntities: ['周可可'],
                hotComments: [],
                highlights: [],
              },
            ],
          };
        }
        if (type === 'history:get') return { ok: true, entry };
        if (type === 'batch:threads') return { ok: true, threads: [] };
        return undefined;
      },
      { html: groupHtml },
    );
  }

  async function openHistoryEntry(h: ReturnType<typeof boot>): Promise<void> {
    await new Promise((r) => setTimeout(r, 120));
    h.shadow.querySelector('[data-action="history"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 250));
    const row = h.shadow.querySelector(
      '.da-drawer [data-act="open"][data-id="506773403"]',
    ) as HTMLElement | null;
    expect(row).toBeTruthy();
    row!.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 150));
  }

  it('追问用的是历史里那楼的 topicId，而不是空的小组页', async () => {
    const h = bootGroup();
    await openHistoryEntry(h);
    expect(h.shadow.textContent).toContain('这楼在聊舞台');

    (h.shadow.querySelector('[data-role="followup-q"]') as HTMLTextAreaElement).value = '舞台稳吗';
    h.shadow.querySelector('[data-action="followup-send"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 60));

    const ask = h.followupSent.find((m) => m['action'] === 'ask');
    expect(ask).toMatchObject({ topicId: '506773403', question: '舞台稳吗' });
  });

  it('分享图文件名也指向那楼', async () => {
    const h = bootGroup();
    await openHistoryEntry(h);
    const canvasProto = h.window.HTMLCanvasElement.prototype as unknown as Record<string, unknown>;
    canvasProto['getContext'] = () => ({ fillStyle: '', font: '', fillRect: () => {}, fillText: () => {} });
    canvasProto['toBlob'] = (cb: (b: Blob | null) => void) => cb(new Blob(['png'], { type: 'image/png' }));
    const urlProto = h.window.URL as unknown as Record<string, unknown>;
    urlProto['createObjectURL'] = () => 'blob:fake';
    urlProto['revokeObjectURL'] = () => {};
    let downloaded = '';
    (h.window.HTMLAnchorElement.prototype as unknown as { click: () => void }).click = function (
      this: HTMLAnchorElement,
    ) {
      downloaded = this.download;
    };
    h.shadow.querySelector('[data-action="share-card"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 80));
    expect(downloaded).toBe('douban-ai-506773403.png');
  });
});

describe('追问失败态：没分析过的楼要说清楚下一步', () => {
  it('后台回 canAnalyze 时，页面直接要求先分析', async () => {
    const h = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      if (msg['type'] === 'history:peek') {
        return { ok: true, exists: true, total: 1200, analyzedAt: 1796000000000, title: '闲聊楼' };
      }
      if (msg['type'] === 'history:get') {
        return {
          ok: true,
          entry: {
            result: { mode: 'chat', headline: '旧结论', topics: [], hotComments: [], highlights: [], caveats: [] },
            stats: zeroStats(),
            aliases: { groups: [] },
            title: '闲聊楼',
            url: 'https://www.douban.com/group/topic/506773403/',
            total: 1200,
            analyzedAt: 1796000000000,
          },
        };
      }
      return undefined;
    });
    await new Promise((r) => setTimeout(r, 60));
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    h.shadow.querySelector('[data-action="view-last"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 80));

    (h.shadow.querySelector('[data-role="followup-q"]') as HTMLTextAreaElement).value = '舞台稳吗';
    h.shadow.querySelector('[data-action="followup-send"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 40));
    h.followupReply({
      type: 'error',
      error: '这帖还没有分析过，暂时没有可追问的内容',
      canAnalyze: true,
    });
    await new Promise((r) => setTimeout(r, 30));

    const box = h.shadow.querySelector('[data-role="followup-error"]') as HTMLElement;
    expect(box.style.display).not.toBe('none');
    expect(box.textContent).toContain('还没有分析过');
    expect(box.textContent).toContain('先分析一次');
  });
});

describe('追问开关：关掉后结果页不显示追问区', () => {
  it('config:get 返回 followupEnabled=false 时不渲染追问', async () => {
    const h = boot(
      'https://www.douban.com/group/topic/506773403/',
      (msg) => {
        const type = String(msg['type']);
        if (type === 'config:get') {
          return { ok: true, config: { analysis: { thinking: 'off', followupEnabled: false } } };
        }
        if (type === 'history:peek') {
          return { ok: true, exists: true, total: 100, analyzedAt: 1796000000000, title: '楼' };
        }
        if (type === 'history:get') {
          return {
            ok: true,
            entry: {
              result: { mode: 'chat', headline: '结论', topics: [], hotComments: [], highlights: [], caveats: [] },
              stats: zeroStats(),
              aliases: { groups: [] },
              title: '楼',
              url: 'https://www.douban.com/group/topic/506773403/',
              total: 100,
              analyzedAt: 1796000000000,
            },
          };
        }
        return undefined;
      },
    );
    await new Promise((r) => setTimeout(r, 80));
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    h.shadow.querySelector('[data-action="view-last"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 100));
    expect(h.shadow.querySelector('[data-role="followup"]')).toBeNull();
    expect(h.shadow.textContent).toContain('结论');
  });
});

describe('引用原文：浮层弹窗，关闭后回到原位置', () => {
  async function openResult(): Promise<{ h: ReturnType<typeof boot> }> {
    const h = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      const type = String(msg['type']);
      if (type === 'history:peek') {
        return { ok: true, exists: true, total: 1200, analyzedAt: 1796000000000, title: '闲聊楼' };
      }
      if (type === 'history:get') {
        return {
          ok: true,
          entry: {
            result: {
              mode: 'chat',
              headline: '这楼在聊舞台',
              topics: [],
              hotComments: [{ commentId: 'c1', floor: 812, why: '值得单看' }],
              highlights: [],
              caveats: [],
            },
            stats: zeroStats(),
            aliases: { groups: [] },
            title: '闲聊楼',
            url: 'https://www.douban.com/group/topic/506773403/',
            total: 1200,
            analyzedAt: 1796000000000,
            citations: [{ id: 'c1', floor: 812, authorName: '甲', text: '周可可这次真的稳' }],
          },
        };
      }
      return undefined;
    });
    await new Promise((r) => setTimeout(r, 60));
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    h.shadow.querySelector('[data-action="view-last"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 100));
    return { h };
  }

  it('点引用弹出浮层，不插进结果正文（不再出现在总结上方）', async () => {
    const { h } = await openResult();
    h.shadow.querySelector('[data-action="cite"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 50));
    const card = h.shadow.querySelector('[data-role="citation-card"]') as HTMLElement;
    expect(card).toBeTruthy();
    expect(card.className).toContain('da-cite-backdrop');
    expect(card.textContent).toContain('#812');
    expect(card.textContent).toContain('周可可这次真的稳');
    // 结果区正文没有被插进卡片：总结仍然在最前面
    const resultBody = h.shadow.querySelector('[data-role="body"]')!;
    expect(resultBody.querySelector('[data-role="citation-card"]')).toBeNull();
    // 结果正文的第一块仍然是总结（卡片不插进正文，也就不会跑到总结上方）
    const firstEl = resultBody.firstElementChild as HTMLElement | null;
    expect(firstEl?.className ?? '').toContain('da-headline');
  });

  it('点 ✕ 关闭', async () => {
    const { h } = await openResult();
    h.shadow.querySelector('[data-action="cite"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 40));
    h.shadow.querySelector('[data-action="close-cite"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 40));
    expect(h.shadow.querySelector('[data-role="citation-card"]')).toBeNull();
    expect(h.shadow.textContent).toContain('这楼在聊舞台');
  });

  it('点遮罩（卡片外）关闭，点卡片内部不关', async () => {
    const { h } = await openResult();
    h.shadow.querySelector('[data-action="cite"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 40));
    // 点卡片内部：不应关闭
    (h.shadow.querySelector('.da-cite-body') as HTMLElement).dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 30));
    expect(h.shadow.querySelector('[data-role="citation-card"]')).toBeTruthy();
    // 点遮罩本身：关闭
    (h.shadow.querySelector('.da-cite-backdrop') as HTMLElement).dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 30));
    expect(h.shadow.querySelector('[data-role="citation-card"]')).toBeNull();
  });

  it('Esc 先关弹层，而不是把整个面板最小化', async () => {
    const { h } = await openResult();
    h.shadow.querySelector('[data-action="cite"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 40));
    h.window.document.dispatchEvent(
      new h.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 40));
    expect(h.shadow.querySelector('[data-role="citation-card"]')).toBeNull();
    expect(h.shadow.querySelector('.da-panel')?.classList.contains('open')).toBe(true);
  });
});

describe('楼层号三处入口统一走弹层（不开新标签页）', () => {
  async function openResult(): Promise<{ h: ReturnType<typeof boot> }> {
    const h = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      const type = String(msg['type']);
      if (type === 'history:peek') {
        return { ok: true, exists: true, total: 1200, analyzedAt: 1796000000000, title: '闲聊楼' };
      }
      if (type === 'history:get') {
        return {
          ok: true,
          entry: {
            result: {
              mode: 'chat',
              headline: '这楼在聊舞台',
              topics: [
                { entity: '周可可', description: '常被提到', hotness: '🔥', sentiment: 'mixed', citations: ['c1'] },
              ],
              hotComments: [{ commentId: 'c1', floor: 812, why: '值得单看' }],
              highlights: [{ label: '金句', quote: '周可可这次真的稳', commentId: 'c1' }],
              caveats: [],
            },
            stats: zeroStats(),
            aliases: { groups: [] },
            title: '闲聊楼',
            url: 'https://www.douban.com/group/topic/506773403/',
            total: 1200,
            analyzedAt: 1796000000000,
            citations: [{ id: 'c1', floor: 812, authorName: '甲', text: '周可可这次真的稳' }],
            topLiked: [{ floor: 812, authorName: '甲', text: '周可可这次真的稳', likes: 99 }],
          },
        };
      }
      return undefined;
    });
    await new Promise((r) => setTimeout(r, 60));
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    h.shadow.querySelector('[data-action="view-last"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 100));
    return { h };
  }

  for (const [name, selector] of [
    ['热议话题的引用', '[data-action="cite"][data-id="c1"]'],
    ['值得单看', '.da-comment [data-action="cite"][data-id="c1"]'],
    ['最高赞 Top5 的楼层号', '[data-action="cite"][data-floor="812"]'],
  ] as const) {
    it(`${name} 点击后在面板内弹层显示原文，不开新标签页`, async () => {
      const { h } = await openResult();
      let openedTab = 0;
      (h.window as unknown as { open: () => void }).open = () => {
        openedTab += 1;
        return null;
      };
      const btn = h.shadow.querySelector(selector) as HTMLElement | null;
      expect(btn, selector).toBeTruthy();
      expect(btn!.tagName.toLowerCase()).toBe('button');
      expect((btn as HTMLAnchorElement).target).toBeUndefined();
      btn!.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 50));
      expect(openedTab).toBe(0);
      const card = h.shadow.querySelector('[data-role="citation-card"]');
      expect(card).toBeTruthy();
      expect(card!.textContent).toContain('周可可这次真的稳');
    });
  }

  it('弹层在面板根节点下（有定位上下文），且不插进结果正文', async () => {
    const { h } = await openResult();
    h.shadow.querySelector('[data-action="cite"][data-id="c1"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 50));
    const card = h.shadow.querySelector('[data-role="citation-card"]') as HTMLElement;
    expect(card.parentElement?.className).toContain('da-root');
    expect(h.shadow.querySelector('[data-role="body"] [data-role="citation-card"]')).toBeNull();
  });
});

describe('追问条：常驻、可收起展开', () => {
  it('默认收起，点标题展开输入框并聚焦', async () => {
    const h = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      const type = String(msg['type']);
      if (type === 'history:peek') {
        return { ok: true, exists: true, total: 100, analyzedAt: 1796000000000, title: '楼' };
      }
      if (type === 'history:get') {
        return {
          ok: true,
          entry: {
            result: { mode: 'chat', headline: '结论', topics: [], hotComments: [], highlights: [], caveats: [] },
            stats: zeroStats(),
            aliases: { groups: [] },
            title: '楼',
            url: 'https://www.douban.com/group/topic/506773403/',
            total: 100,
            analyzedAt: 1796000000000,
          },
        };
      }
      return undefined;
    });
    await new Promise((r) => setTimeout(r, 60));
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    h.shadow.querySelector('[data-action="view-last"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 100));

    const bar = h.shadow.querySelector('[data-role="followup"]') as HTMLElement;
    expect(bar.classList.contains('open')).toBe(false);
    h.shadow.querySelector('[data-action="followup-toggle"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 40));
    expect(bar.classList.contains('open')).toBe(true);
    // 再点一次收起
    h.shadow.querySelector('[data-action="followup-toggle"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 40));
    expect(bar.classList.contains('open')).toBe(false);
  });
});

describe('追问条的首次呼吸提示', () => {
  async function openResult(storage?: Record<string, unknown>): Promise<ReturnType<typeof boot>> {
    const h = boot(
      'https://www.douban.com/group/topic/506773403/',
      (msg) => {
        const type = String(msg['type']);
        if (type === 'history:peek') {
          return { ok: true, exists: true, total: 100, analyzedAt: 1796000000000, title: '楼' };
        }
        if (type === 'history:get') {
          return {
            ok: true,
            entry: {
              result: { mode: 'chat', headline: '结论', topics: [], hotComments: [], highlights: [], caveats: [] },
              stats: zeroStats(),
              aliases: { groups: [] },
              title: '楼',
              url: 'https://www.douban.com/group/topic/506773403/',
              total: 100,
              analyzedAt: 1796000000000,
            },
          };
        }
        return undefined;
      },
      { storage },
    );
    await new Promise((r) => setTimeout(r, 80));
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    h.shadow.querySelector('[data-action="view-last"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 150));
    return h;
  }

  it('第一次看到追问条时加 .breathe 并记住已提示', async () => {
    const h = await openResult();
    const btn = h.shadow.querySelector('[data-role="followup-toggle"]') as HTMLElement;
    expect(btn.classList.contains('breathe')).toBe(true);
    expect(h.store['followupBreatheShown']).toBe(true);
  });

  it('已经提示过就不再呼吸', async () => {
    const h = await openResult({ followupBreatheShown: true });
    const btn = h.shadow.querySelector('[data-role="followup-toggle"]') as HTMLElement;
    expect(btn.classList.contains('breathe')).toBe(false);
  });

  it('用户点开追问后立即停止动画', async () => {
    const h = await openResult();
    const btn = h.shadow.querySelector('[data-role="followup-toggle"]') as HTMLElement;
    expect(btn.classList.contains('breathe')).toBe(true);
    h.shadow.querySelector('[data-action="followup-toggle"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 40));
    expect(btn.classList.contains('breathe')).toBe(false);
  });
});

describe('组内汇总：手动生成（不调用模型）', () => {
  const groupHtml = `<div id="content"><a href="/group/728481/">小组</a>
    <ul>
      <li><a href="/group/topic/111/">闲聊楼</a><span>123 条回应</span></li>
    </ul></div>`;

  it('组页点 📅 拉取 digest:group，抽屉显示 Markdown 并可复制', async () => {
    let copied = '';
    const markdown = '# 「我离不开音综」最近 7 天汇总\n\n> 覆盖 2 个帖子 · 300 层\n\n## 帖子速览\n\n- **旧帖**（100 层）\n  结论';
    const h = boot(
      'https://www.douban.com/group/728481/',
      (msg) => {
        if (msg['type'] === 'digest:group') return { ok: true, markdown, posts: 2, floors: 300 };
        return undefined;
      },
      { html: groupHtml },
    );
    Object.defineProperty(h.window.navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          copied = String(text);
        },
      },
      configurable: true,
    });
    await new Promise((r) => setTimeout(r, 80));
    h.shadow.querySelector('[data-action="digest"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 100));

    const msg = h.sentMessages.find((m) => m['type'] === 'digest:group');
    expect(msg).toMatchObject({ groupId: '728481', days: 7 });
    const drawer = h.shadow.querySelector('.da-drawer');
    expect(drawer?.textContent).toContain('组内汇总');
    expect(drawer?.textContent).toContain('最近 7 天汇总');
    expect(drawer?.textContent).toContain('覆盖 2 个帖子 · 300 层');
    expect(drawer?.textContent).toContain('不调用模型');

    (h.shadow.querySelector('[data-act="copy"]') as HTMLElement).dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 30));
    expect(copied).toBe(markdown);
  });

  it('切到最近 30 天会重新请求', async () => {
    const h = boot(
      'https://www.douban.com/group/728481/',
      (msg) => {
        if (msg['type'] === 'digest:group') return { ok: true, markdown: '# 汇总', posts: 0, floors: 0 };
        return undefined;
      },
      { html: groupHtml },
    );
    await new Promise((r) => setTimeout(r, 80));
    h.shadow.querySelector('[data-action="digest"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 80));
    const sel = h.shadow.querySelector('[data-role="days"]') as HTMLSelectElement;
    sel.value = '30';
    sel.dispatchEvent(new h.window.Event('change', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    const msgs = h.sentMessages.filter((m) => m['type'] === 'digest:group');
    expect(msgs[msgs.length - 1]).toMatchObject({ days: 30 });
  });
});

describe('小组页批量面板：标题和清空键', () => {
  const groupHtml = `<div id="content"><a href="/group/728481/">小组</a>
    <ul>
      <li><a href="/group/topic/111/">闲聊楼</a><span>123 条回应</span></li>
      <li><a href="/group/topic/222/">直播楼</a><span>45 条回应</span></li>
    </ul></div>`;

  it('浮动按钮用音符图标，面板标题是用户指定的那句', async () => {
    const { window, shadow } = boot('https://www.douban.com/group/728481/', undefined, { html: groupHtml });
    expect(shadow.querySelector('.da-btn')?.textContent).toContain('🎵 批量分析');
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 100));
    expect(shadow.querySelector('[data-role="body"]')?.textContent).toContain(
      '非常好音综组，使我摸鱼之魂旋转',
    );
  });

  it('「清空」在快捷行里，并且是柔和高亮（soft-warn）而不是普通按钮', async () => {
    const { window, shadow } = boot('https://www.douban.com/group/728481/', undefined, { html: groupHtml });
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 100));
    const clear = shadow.querySelector('[data-batch-action="clear"]') as HTMLElement;
    expect(clear).toBeTruthy();
    expect(clear.closest('.da-batch-quick')).toBeTruthy();
    expect(clear.classList.contains('soft-warn')).toBe(true);
  });
});

describe('历史删除：先确认，再给 5 秒撤销', () => {
  const row = {
    topicId: '9001', title: '要删的楼', url: 'u', groupId: '', groupName: '',
    analyzedAt: Date.now() - 1000, total: 12, headline: '总结', mode: 'chat',
    topicCount: 0, topEntities: [], hotComments: [], highlights: [],
  };
  const entry = {
    topicId: '9001', url: 'u', title: '要删的楼', analyzedAt: Date.now() - 1000, total: 12,
    stats: undefined,
    result: { mode: 'chat', headline: '总结', topics: [], hotComments: [], highlights: [], caveats: [] },
    aliases: { groups: [] },
  };

  function respond(sent: string[]): (msg: Record<string, unknown>) => unknown {
    return (msg) => {
      const type = String(msg['type']);
      if (type !== 'history:count' && type !== 'history:peek') sent.push(type);
      if (type === 'history:list') return { ok: true, entries: [row] };
      if (type === 'history:get') return { ok: true, entry };
      if (type === 'history:remove') return { ok: true };
      if (type === 'history:import') return { ok: true, imported: 1 };
      return undefined;
    };
  }

  it('点「删除」先变成「确认删除」，确认后才真的删；撤销会把记录写回去', async () => {
    const sent: string[] = [];
    const { window, shadow } = boot('https://www.douban.com/group/topic/506773403/', respond(sent));
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    shadow.querySelector('[data-action="history"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));

    const rowBefore = shadow.querySelector('.da-history-row[data-row-id="506773403"]');
    const listCallsBefore = sent.filter((t) => t === 'history:list').length;

    const del = shadow.querySelector('[data-act="delete"]') as HTMLElement;
    expect(del).toBeTruthy();
    del.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 30));
    // 点「删除」只就地更新按钮，不销毁整张列表节点
    expect(shadow.querySelector('.da-history-row[data-row-id="506773403"]')).toBe(rowBefore);
    expect(sent).not.toContain('history:remove');
    const confirm = shadow.querySelector('[data-act="delete-confirm"]') as HTMLElement;
    expect(confirm).toBeTruthy();
    confirm.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    expect(sent).toContain('history:remove');
    // 删除后本地直接移出，不再额外往返发 history:list 全库重查
    expect(sent.filter((t) => t === 'history:list').length).toBe(listCallsBefore);

    const undo = shadow.querySelector('.da-undo-toast [data-act="undo"]') as HTMLElement;
    expect(undo).toBeTruthy();
    undo.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    expect(sent).toContain('history:import');
  });
});

describe('主题默认亮色：用户主动切换才变暗', () => {
  it('系统是暗色、但用户没切过：面板保持亮色', async () => {
    const { shadow } = boot('https://www.douban.com/group/topic/506773403/', undefined, {
      systemDark: true,
    });
    await new Promise((r) => setTimeout(r, 30));
    expect(shadow.querySelector('.da-root')?.classList.contains('dark')).toBe(false);
    expect(shadow.querySelector('[data-action="dark"]')?.textContent).toBe('🌙');
  });

  it('用户主动切过暗色：才应用 .dark', async () => {
    const { shadow } = boot('https://www.douban.com/group/topic/506773403/', undefined, {
      systemDark: false,
      storage: { darkMode: true },
    });
    await new Promise((r) => setTimeout(r, 30));
    expect(shadow.querySelector('.da-root')?.classList.contains('dark')).toBe(true);
    expect(shadow.querySelector('[data-action="dark"]')?.textContent).toBe('☀️');
  });

  it('用户主动切回亮色：系统再暗也保持亮色', async () => {
    const { shadow } = boot('https://www.douban.com/group/topic/506773403/', undefined, {
      systemDark: true,
      storage: { darkMode: false },
    });
    await new Promise((r) => setTimeout(r, 30));
    expect(shadow.querySelector('.da-root')?.classList.contains('dark')).toBe(false);
  });
});

describe('语料 → 候选 → 归并 → 保存并绑定（一条链）', () => {
  it('归并确认后直接出现「存为预设并绑定本组」，不需要再去设置页', async () => {
    const sent: Record<string, unknown>[] = [];
    const lexicon: Record<string, unknown> = {
      groupId: '728481',
      groupName: '我离不开音综',
      entries: [],
      pending: {},
      updatedAt: 1,
    };
    const { window, shadow } = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      sent.push(msg);
      if (msg['type'] === 'topic:group') {
        return { ok: true, groupId: '728481', groupName: '我离不开音综' };
      }
      if (msg['type'] === 'lexicon:get') {
        return { ok: true, seedPreset: null, lexicon };
      }
      if (msg['type'] === 'lexicon:propose') {
        return { ok: true, groups: [{ canonical: '虞书欣', aliases: ['🐟'] }] };
      }
      if (msg['type'] === 'lexicon:add') {
        const entry = {
          canonical: msg['canonical'],
          kind: 'person',
          aliases: msg['aliases'],
          source: 'manual',
          status: 'confirmed',
          archived: false,
          usedIn: 0,
          createdAt: 1,
          updatedAt: 1,
        };
        lexicon['entries'] = [...(lexicon['entries'] as unknown[]), entry];
        return { ok: true, lexicon };
      }
      if (msg['type'] === 'preset:createFromGroup') {
        return { ok: true, preset: { name: msg['name'] } };
      }
      return undefined;
    });

    // 语料导出的两个接口 + 下载桩（jsdom 没有 blob 下载）
    window.fetch = (async (input: string) => {
      const url = String(input);
      if (url.includes('/topics')) {
        const start = Number(new URL(url).searchParams.get('start') ?? 0);
        return {
          ok: true,
          json: async () =>
            start > 0
              ? { topics: [] }
              : { topics: [{ id: '111', title: '闲聊楼', comments_count: 60 }] },
        };
      }
      return {
        ok: true,
        json: async () => ({
          total: 5,
          comments: [
            { text: '🐟 今天好可爱', vote_count: 0, create_time: '2026-06-01 12:00:00', author: { name: 'a' }, ip_location: '上海' },
            { text: '🐟 又来了', vote_count: 0, create_time: '2026-06-01 12:01:00', author: { name: 'b' }, ip_location: '上海' },
            { text: '🐟 笑死', vote_count: 0, create_time: '2026-06-01 12:02:00', author: { name: 'c' }, ip_location: '上海' },
            { text: '捞鱼去了', vote_count: 0, create_time: '2026-06-01 12:03:00', author: { name: 'd' }, ip_location: '北京' },
            { text: '别刷了', vote_count: 0, create_time: '2026-06-01 12:04:00', author: { name: 'e' }, ip_location: '北京' },
          ],
        }),
      };
    }) as unknown as typeof fetch;
    window.URL.createObjectURL = () => 'blob:fake';
    window.URL.revokeObjectURL = () => {};
    window.HTMLAnchorElement.prototype.click = () => {};

    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    shadow.querySelector('[data-action="lexicon"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    shadow.querySelector('[data-act="open-harvest"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 30));
    shadow.querySelector('[data-act="start-harvest"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 950));

    const drawer = () => shadow.querySelector('.da-drawer-backdrop')?.textContent ?? '';
    expect(drawer()).toContain('候选词');
    expect(drawer()).toContain('🐟');

    shadow.querySelector('[data-act="propose"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 120));
    expect(drawer()).toContain('AI 归并建议');
    expect(drawer()).toContain('虞书欣');

    shadow.querySelector('[data-act="apply-proposals"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 150));
    expect(drawer()).toContain('要不要存为预设');
    expect(sent.some((m) => m['type'] === 'lexicon:add')).toBe(true);

    const input = shadow.querySelector('[data-role="preset-name"]') as HTMLInputElement;
    expect(input?.value).toContain('预设');
    input.value = '乐子组预设';
    shadow.querySelector('[data-act="save-preset-bind"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 120));

    const created = sent.find((m) => m['type'] === 'preset:createFromGroup');
    expect(created).toMatchObject({ groupId: '728481', name: '乐子组预设', bind: true });
    expect(drawer()).toContain('本组代号词典');
  });
});


describe('删掉正在查看的那条历史后，回到该页初始状态', () => {
  const topicId = '506773403';
  const row = {
    topicId,
    title: '要删的楼',
    url: `https://www.douban.com/group/topic/${topicId}/`,
    groupId: '',
    groupName: '',
    analyzedAt: Date.now() - 1000,
    total: 12,
    headline: '这条总结马上要被删掉',
    mode: 'chat',
    topicCount: 0,
    topEntities: [],
    hotComments: [],
    highlights: [],
  };
  const entry = {
    topicId,
    url: row.url,
    title: row.title,
    analyzedAt: row.analyzedAt,
    total: 12,
    stats: undefined,
    result: {
      mode: 'chat',
      headline: row.headline,
      topics: [],
      hotComments: [],
      highlights: [],
      caveats: [],
    },
    aliases: { groups: [] },
  };

  function respond(msg: Record<string, unknown>): unknown {
    const type = String(msg['type']);
    if (type === 'history:list') return { ok: true, entries: [row] };
    if (type === 'history:get') return { ok: true, entry };
    if (type === 'history:remove') return { ok: true };
    if (type === 'history:peek') return { ok: true, exists: true, total: 12, analyzedAt: Date.now(), title: '要删的楼' };
    if (type === 'history:count') return { ok: true, count: 1 };
    if (type === 'topic:group') return { ok: true, groupId: '728481', groupName: '我离不开音综' };
    if (type === 'lexicon:get') {
      return { ok: true, seedPreset: null, lexicon: { groupId: '728481', groupName: '组', entries: [], pending: {}, updatedAt: 1 } };
    }
    return undefined;
  }

  it('点击查看 → 再删除同一条，面板回到空态而不是继续显示已删的总结', async () => {
    const { window, shadow } = boot(`https://www.douban.com/group/topic/${topicId}/`, respond);
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 50));
    shadow.querySelector('[data-action="history"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    shadow.querySelector('[data-act="open"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    const panelBody = (): string =>
      shadow.querySelector('.da-panel [data-role="body"]')?.textContent ?? '';
    expect(panelBody()).toContain('这条总结马上要被删掉');

    // 再打开历史，删除正在查看的这条
    shadow.querySelector('[data-action="history"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    shadow.querySelector('[data-act="delete"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    shadow.querySelector('[data-act="delete-confirm"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 120));

    expect(panelBody()).not.toContain('这条总结马上要被删掉');
    expect(panelBody()).toContain('本组代号词典');
  });
});

describe('候选词池：不用等到自动阈值也能审阅', () => {
  it('打开「候选词」能看到证据数量，并可手动交给 AI 归并', async () => {
    const sent: Record<string, unknown>[] = [];
    const lexicon = {
      groupId: '728481',
      groupName: '我离不开音综',
      entries: [],
      pending: {
        '🐟': { term: '🐟', count: 4, topicIds: ['1', '2'], samples: ['🐟这次舞台稳住了'] },
        zzx: { term: 'zzx', count: 2, topicIds: ['1'] },
      },
      updatedAt: 1,
    };
    const { window, shadow } = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      sent.push(msg);
      if (msg['type'] === 'topic:group') {
        return { ok: true, groupId: '728481', groupName: '我离不开音综' };
      }
      if (msg['type'] === 'lexicon:get') {
        return { ok: true, seedPreset: null, lexicon };
      }
      if (msg['type'] === 'lexicon:propose') {
        return { ok: true, groups: [{ canonical: '虞书欣', aliases: ['🐟'] }] };
      }
      if (msg['type'] === 'lexicon:add') {
        return {
          ok: true,
          lexicon: {
            ...lexicon,
            entries: [{
              canonical: '虞书欣', kind: 'person', aliases: ['🐟'], source: 'manual',
              status: 'confirmed', archived: false, usedIn: 0, createdAt: 1, updatedAt: 1,
            }],
          },
        };
      }
      return undefined;
    });

    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    shadow.querySelector('[data-action="lexicon"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));

    const drawer = (): string => shadow.querySelector('.da-drawer-backdrop')?.textContent ?? '';
    expect(drawer()).toContain('候选词（2）');
    shadow.querySelector('[data-act="open-pending"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    expect(drawer()).toContain('🐟');
    expect(drawer()).toContain('emoji · 4 次 · 2 个帖子');
    // 攒证据时留了原句，审阅时能看到语境，不再只有次数
    expect(drawer()).toContain('🐟这次舞台稳住了');
    expect(drawer()).toContain('zzx');
    expect(drawer()).toContain('缩写 · 2 次 · 1 个帖子');
    // 排序按类型：缩写 zzx 在 emoji 🐟 之前，而不是按出现次数
    expect(drawer().indexOf('zzx')).toBeLessThan(drawer().indexOf('🐟'));

    shadow.querySelector('[data-act="propose"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 100));
    const propose = sent.find((m) => m['type'] === 'lexicon:propose');
    expect((propose?.['candidates'] as unknown[]).length).toBe(1); // 默认只勾选 ≥2 个帖子的
    // 归并请求要把候选词的原句一起发出去，模型才判断得了是不是同一个人
    expect(propose?.['candidates']).toMatchObject([
      { term: '🐟', count: 4, samples: ['🐟这次舞台稳住了'] },
    ]);
    expect(drawer()).toContain('AI 归并建议');

    shadow.querySelector('[data-act="apply-proposals"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 100));
    expect(sent.some((m) => m['type'] === 'lexicon:add')).toBe(true);
  });
});


describe('候选词：手动填写对应意思并收录', () => {
  it('勾选候选词 → 手动填写 → 依次写入词表', async () => {
    const sent: Record<string, unknown>[] = [];
    const lexicon: Record<string, unknown> = {
      groupId: '728481',
      groupName: '我离不开音综',
      entries: [],
      pending: {
        zzx: { term: 'zzx', count: 6, topicIds: ['1', '2', '3'] },
        '🐟': { term: '🐟', count: 4, topicIds: ['1', '2'] },
      },
      updatedAt: 1,
    };
    const { window, shadow } = boot('https://www.douban.com/group/topic/506773403/', (msg) => {
      sent.push(msg);
      if (msg['type'] === 'topic:group') {
        return { ok: true, groupId: '728481', groupName: '我离不开音综' };
      }
      if (msg['type'] === 'lexicon:get') return { ok: true, seedPreset: null, lexicon };
      if (msg['type'] === 'lexicon:add') {
        const entries = [
          ...((lexicon['entries'] as unknown[]) ?? []),
          {
            canonical: msg['canonical'], kind: 'person', aliases: msg['aliases'], source: 'manual',
            status: 'confirmed', archived: false, usedIn: 0, createdAt: 1, updatedAt: 1,
          },
        ];
        lexicon['entries'] = entries;
        return { ok: true, lexicon: { ...lexicon, entries } };
      }
      return undefined;
    });
    shadow.querySelector('.da-btn')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    shadow.querySelector('[data-action="lexicon"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    shadow.querySelector('[data-act="open-pending"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));

    // 两个候选都跨 ≥2 帖，默认已勾选
    shadow.querySelector('[data-act="manual-open"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    const inputs = Array.from(
      shadow.querySelectorAll<HTMLInputElement>('[data-role="manual-value"]'),
    );
    expect(inputs.map((i) => i.dataset['term'])).toEqual(['zzx', '🐟']);
    inputs[0]!.value = '张杰';
    inputs[1]!.value = '虞书欣';
    shadow.querySelector('[data-act="manual-save"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 120));

    const adds = sent.filter((m) => m['type'] === 'lexicon:add');
    expect(adds.map((m) => [m['canonical'], m['aliases']])).toEqual([
      ['张杰', ['zzx']],
      ['虞书欣', ['🐟']],
    ]);
    expect(shadow.querySelector('.da-drawer-backdrop')?.textContent).toContain('张杰');
  });
});

describe('标题栏：在独立行显示动态标题，看历史结果时同步切为该帖标题', () => {
  it('初始显示页面标题，在小组页点开历史某帖后标题切为该帖标题，且标题行仍可拖拽', async () => {
    const h = boot('https://www.douban.com/group/749999/', (msg) => {
      const type = String(msg['type']);
      if (type === 'history:list') {
        return {
          ok: true,
          entries: [
            {
              topicId: '506773403',
              title: '第 12 期舞台谁最稳',
              url: 'https://www.douban.com/group/topic/506773403/',
              groupId: '749999',
              groupName: '我离不开音综',
              analyzedAt: 1796000000000,
              total: 1200,
              headline: '这楼在聊舞台',
              mode: 'chat',
              topicCount: 0,
              topEntities: [],
              hotComments: [],
              highlights: [],
            },
          ],
        };
      }
      if (type === 'history:get') {
        return {
          ok: true,
          entry: {
            result: { mode: 'chat', headline: '这楼在聊舞台', topics: [], hotComments: [], highlights: [], caveats: [] },
            stats: zeroStats(),
            aliases: { groups: [] },
            title: '第 12 期舞台谁最稳',
            url: 'https://www.douban.com/group/topic/506773403/',
            total: 1200,
            analyzedAt: 1796000000000,
          },
        };
      }
      return undefined;
    });
    const titleEl = h.shadow.querySelector('[data-role="title"]') as HTMLElement;
    const actionsRow = h.shadow.querySelector('.da-head-actions') as HTMLElement;
    expect(titleEl.parentElement?.className).toBe('da-head');
    expect(actionsRow.parentElement?.className).toBe('da-head');
    expect(titleEl.closest('.da-head-actions')).toBeNull();

    // 标题行本身在 .da-head 内且没有 data-action，按住可拖拽
    expect(titleEl.closest('[data-action]')).toBeNull();

    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 40));
    h.shadow.querySelector('[data-action="history"]')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    h.shadow.querySelector('[data-act="open"]')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 100));

    expect(titleEl.textContent).toBe('第 12 期舞台谁最稳');
    expect(titleEl.title).toBe('第 12 期舞台谁最稳');
  });

  it('帖子内页从主楼 DOM 读取开楼日期（yyyy-mm-dd）并显示在标题后，去掉分类前缀且忽略回复区时间', async () => {
    const h = boot('https://www.douban.com/group/topic/506773403/', undefined, {
      title: '生活水🍮｜我离不开音综闲聊楼 (豆瓣)',
      html: `
        <h1>生活水🍮｜我离不开音综闲聊楼</h1>
        <div class="author-block">jsk74 超负责</div>
        <div class="pub-line">2026-12-02 09:37:51 云南</div>
        <ul id="comments"><li><span class="pubtime">2026-12-03 10:00:00</span>回复内容</li></ul>
      `,
    });
    const textEl = h.shadow.querySelector('[data-role="title-text"]') as HTMLElement;
    const dateEl = h.shadow.querySelector('[data-role="title-date"]') as HTMLElement;
    const titleEl = h.shadow.querySelector('[data-role="title"]') as HTMLElement;
    expect(textEl.textContent).toBe('我离不开音综闲聊楼');
    expect(dateEl.hidden).toBe(false);
    expect(dateEl.textContent).toBe('2026-12-02');
    expect(titleEl.title).toBe('我离不开音综闲聊楼 · 2026-12-02');
  });

  it('帖子内页只读 #comments 里的时间不会误当成开楼日期；若后台 topic:group 带回 postDate 则自动补齐', async () => {
    const h = boot(
      'https://www.douban.com/group/topic/506773403/',
      (msg) => {
        if (msg['type'] === 'topic:group') {
          return { ok: true, groupId: '749999', groupName: '我离不开音综', postDate: '2026-11-28' };
        }
        return undefined;
      },
      {
        html: `<ul id="comments"><li><span>2026-12-03 10:00:00</span>只有回复</li></ul>`,
      },
    );
    const dateEl = h.shadow.querySelector('[data-role="title-date"]') as HTMLElement;
    // DOM 没抓到主楼时间时初始不显示（不会误把回复时间当开楼日期）
    expect(dateEl.hidden).toBe(true);
    await new Promise((r) => setTimeout(r, 60));
    expect(dateEl.hidden).toBe(false);
    expect(dateEl.textContent).toBe('2026-11-28');
  });

  it('小组列表页不显示开楼日期（只有帖子内/看历史帖结果时才显示）', async () => {
    const h = boot('https://www.douban.com/group/749999/', undefined, {
      html: `<div class="topic-list"><span>2026-12-02 09:37:51</span></div>`,
    });
    const dateEl = h.shadow.querySelector('[data-role="title-date"]') as HTMLElement;
    expect(dateEl.hidden).toBe(true);
    expect(dateEl.textContent).toBe('');
  });
});


describe('分页面教程：各自在各自的页面出现一次', () => {
  const wait350 = (): Promise<void> => new Promise((r) => setTimeout(r, 380));

  it('楼内页第一次打开面板会弹「楼内页」那套', async () => {
    const h = boot(undefined, undefined, { storage: { tutorialSeen: {} } });
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await wait350();
    const root = h.shadow.querySelector('.tour-root') as HTMLElement | null;
    expect(root).toBeTruthy();
    expect(root?.querySelector('.tour-title')?.textContent).toBe(TOPIC_TOUR[0]!.title);
  });

  it('小组列表页弹的是「论坛页」那套，不是楼内那套', async () => {
    const h = boot(undefined, undefined, {
      storage: { tutorialSeen: {} },
      html: '<div id="content"><a href="/group/728481/">小组</a></div>',
    });
    // 小组页：挂载时 isGroup 为真（URL 是 /group/）
    const h2 = boot('https://www.douban.com/group/728481/', undefined, {
      storage: { tutorialSeen: {} },
    });
    h2.shadow.querySelector('.da-btn')?.dispatchEvent(
      new h2.window.MouseEvent('click', { bubbles: true }),
    );
    await wait350();
    expect(h2.shadow.querySelector('.tour-title')?.textContent).toBe(GROUP_TOUR[0]!.title);
    void h;
  });

  it('看过就不再自动弹', async () => {
    const h = boot(undefined, undefined, { storage: { tutorialSeen: { topic: 1 } } });
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await wait350();
    expect(h.shadow.querySelector('.tour-root')).toBeNull();
  });

  it('标题栏的 ❓ 随时能重看，关掉会记下"看过"', async () => {
    const h = boot(undefined, undefined, { storage: { tutorialSeen: { topic: 1 } } });
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 60));
    expect(h.shadow.querySelector('.tour-root')).toBeNull();
    h.shadow.querySelector('[data-action="tutorial"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    expect(h.shadow.querySelector('.tour-root')).toBeTruthy();
    // 关掉：记 seen（第二次打开不会再弹）
    h.shadow.querySelector('[data-tour="close"]')?.dispatchEvent(
      new h.window.MouseEvent('click', { bubbles: true }),
    );
    await new Promise((r) => setTimeout(r, 40));
    expect(h.shadow.querySelector('.tour-root')).toBeNull();
    const seen = h.store['tutorialSeen'] as Record<string, number>;
    expect(typeof seen['topic']).toBe('number');
  });

  it('教程高亮的是面板里的真实元素（锚点能在 Shadow DOM 里找到）', async () => {
    const h = boot(undefined, undefined, { storage: { tutorialSeen: {} } });
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await wait350();
    const spot = h.shadow.querySelector('.tour-spot') as HTMLElement;
    expect(spot).toBeTruthy();
    expect(spot.hasAttribute('hidden')).toBe(false);
    // 第一步锚的是右下角那个按钮
    expect(h.shadow.querySelector('[data-action="toggle"]')).toBeTruthy();
  });

  it('教程不会把面板本身挤掉（overlay 只是叠在上面）', async () => {
    const h = boot(undefined, undefined, { storage: { tutorialSeen: {} } });
    h.shadow.querySelector('.da-btn')?.dispatchEvent(new h.window.MouseEvent('click', { bubbles: true }));
    await wait350();
    expect(h.shadow.querySelector('.da-panel')?.classList.contains('open')).toBe(true);
    expect(h.shadow.querySelector('.tour-root')).toBeTruthy();
  });
});

describe('个性域名（非数字 ID）豆瓣小组支持', () => {
  it('matchGroupSlug 识别字母小组并排除保留路由', () => {
    expect(matchGroupSlug('https://m.douban.com/group/blabla/')).toBe('blabla');
    expect(matchGroupSlug('https://www.douban.com/group/kaopulove/discussion?start=25')).toBe('kaopulove');
    expect(matchGroupSlug('https://www.douban.com/group/728481/')).toBe('728481');
    expect(matchGroupSlug('https://www.douban.com/group/mine')).toBe('');
    expect(matchGroupSlug('https://www.douban.com/group/search?q=x')).toBe('');
    expect(matchGroupSlug('https://www.douban.com/group/topic/123456/')).toBe('');
  });

  it('currentGroupId 优先从 DOM 提取真实数字 ID，没有则退回 slug', () => {
    const domWithMeta = new JSDOM(
      '<html><head><meta name="mobile-agent" content="format=html5; url=https://m.douban.com/group/668899/"></head><body></body></html>',
    );
    expect(currentGroupId(domWithMeta.window.document, '/group/blabla/')).toBe('668899');

    const domWithLink = new JSDOM(
      '<html><body><a href="/group/554433/join">申请加入</a></body></html>',
    );
    expect(currentGroupId(domWithLink.window.document, '/group/blabla/')).toBe('554433');

    const domPlain = new JSDOM('<html><body><h1>某个性域名小组</h1></body></html>');
    expect(currentGroupId(domPlain.window.document, '/group/blabla/')).toBe('blabla');
  });

  it('个性域名小组页面也能正常挂载「🎵 批量分析」面板', () => {
    const h = boot('https://m.douban.com/group/blabla/', undefined, {
      html: '<div id="content"><h1>哇组</h1><a href="/group/112233/join">加入</a></div>',
    });
    expect(h.shadow.querySelector('.da-btn')?.textContent).toContain('批量分析');
  });

  it('帖子页导航条含 /group/ 时，findGroupFromTopicDom 不被误导，能精确找到所属小组', () => {
    const dom = new JSDOM(
      `<html><body>
        <nav><a href="https://www.douban.com/group/">豆瓣小组</a><a href="/group/mine">我的小组</a></nav>
        <div class="aside"><div class="group-item"><div class="title"><a href="https://www.douban.com/group/728481/">我离不开音综</a></div></div></div>
      </body></html>`,
    );
    expect(findGroupFromTopicDom(dom.window.document)).toEqual({
      groupId: '728481',
      groupName: '我离不开音综',
    });
  });

  it('准原生壳已在页面上时，后挂载的 AI 面板自动隐藏右下角浮动触发按钮（不与左上 AI 总结重复）', () => {
    const h = boot('https://www.douban.com/group/topic/9/', undefined, {
      html: '<div id="da-native-root"></div><div id="content"></div>',
    });
    const host = h.window.document.getElementById('douban-ai-analyzer-host')!;
    expect(host.classList.contains('da-hide-trigger')).toBe(true);
  });

  it('AI 面板启动读取 da_theme_v1 并通过 __daSyncPanelTheme 跟随六套主题', async () => {
    const h = boot('https://www.douban.com/group/topic/9/', undefined, {
      storage: { da_theme_v1: 'sepia' },
    });
    await new Promise((r) => setTimeout(r, 40));
    const root = h.shadow.querySelector<HTMLElement>('.da-root')!;
    expect(root.dataset['theme']).toBe('sepia');
    expect(root.classList.contains('dark')).toBe(false);

    (h.window as unknown as { __daSyncPanelTheme?: (t: string) => void }).__daSyncPanelTheme?.('night');
    expect(root.dataset['theme']).toBe('night');
    expect(root.classList.contains('dark')).toBe(true);
  });
});

