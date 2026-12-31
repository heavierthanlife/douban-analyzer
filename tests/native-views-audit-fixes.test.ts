/**
 * 2026-12-31 只读审计后的回归测试（第一批高/中危修复）：
 * - 账号/豆列 URL 命中但解析失败不能落入小组壳抛异常
 * - 卸载后 __daLoadAllCached 必须清理（原网页模式刷新键不能静默失效）
 * - 账号表单重绘不能清空输入
 * - 小组加载更多失败要保留重试入口
 * - 返回刷新不能绕过「只看精华」
 */
import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { installNativeViews } from '../src/app/native-ui/native-views.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;
const origChrome = (globalThis as unknown as { chrome?: unknown }).chrome;
const origFetch = globalThis.fetch;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
  (globalThis as unknown as { chrome?: unknown }).chrome = origChrome;
  globalThis.fetch = origFetch;
});

const TOPIC_HTML = `<!doctype html><html><head><title>测试讨论帖</title></head><body>
  <div id="wrapper"><div id="content">
    <h1>测试帖子</h1>
    <div class="topic-content">
      <div class="topic-doc">
        <h3><span class="from">来自: <a href="/people/op1/">楼主大人</a></span> <span class="create-time">2026-12-11 10:00:00 上海</span></h3>
        <div class="topic-richtext"><p>主楼正文</p></div>
      </div>
      <ul class="topic-reply" id="comments">
        <li class="comment-item" data-cid="c1">
          <div class="reply-doc">
            <div class="bg-img-green"><h4><a href="/people/u1/">路人甲</a> <span class="pubtime">2026-12-11 10:05:00</span></h4></div>
            <p class="reply-content">第一条回复</p>
          </div>
        </li>
      </ul>
      <div class="paginator"><span class="thispage" data-total-page="1">1</span></div>
      <form name="comment_form" action="/group/topic/506773403/add_comment">
        <input type="hidden" name="ck" value="test_ck_123">
        <textarea name="rv_comment"></textarea>
      </form>
    </div>
  </div></div>
</body></html>`;

const GROUP_HTML = `<!doctype html><html><body>
  <div id="group-info"><h1>音综讨论组</h1></div>
  <table class="olt">
    <tr><td class="title"><a href="/group/topic/101/">首页帖子A</a></td><td><a href="/people/a/">甲</a></td><td>3</td><td class="time">12-11</td></tr>
    <tr><td class="title"><a href="/group/topic/102/">首页帖子B</a></td><td><a href="/people/b/">乙</a></td><td>4</td><td class="time">12-11</td></tr>
  </table>
  <div class="paginator"><span class="thispage" data-total-page="2">1</span><span class="next"><a href="?start=30">后页</a></span></div>
</body></html>`;

const PWD_HTML = `<!doctype html><html><head><title>设置密码</title></head><body>
  <div class="wrapper">
    <label>旧密码：</label><input type="password" name="oldpassword" placeholder="旧密码">
    <label>新密码：</label><input type="password" name="password" placeholder="新密码">
    <label>再次确认：</label><input type="password" name="repassword" placeholder="再次确认">
    <a class="btn" id="pwd-submit">保存并重新登录</a>
  </div>
</body></html>`;

const ACCOUNT_HTML = `<!doctype html><html><head><title>账号</title></head><body>
  <div class="tabcon account-form">
    <div class="account-form-raw">
      <label class="account-form-label">头像：</label>
      <a href="javascript:;" class="account-form-avatar-button">更换头像</a>
    </div>
  </div>
</body></html>`;

function setup(html: string, url: string, bridge: Record<string, unknown> = { getNativeUiMode: () => true }): JSDOM {
  const dom = new JSDOM(html, { url });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
  (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = bridge;
  return dom;
}

describe('审计修复：安装/卸载与解析失败', () => {
  it('账号页/豆列页 URL 命中但解析失败时不抛异常、不落进小组壳', () => {
    for (const url of [
      'https://accounts.douban.com/passport/setting',
      'https://www.douban.com/doulist/123/',
    ]) {
      const dom = setup('<!doctype html><html><body><p>请登录后查看</p></body></html>', url);
      expect(() => installNativeViews()).not.toThrow();
      expect(dom.window.document.getElementById('da-native-root')).toBeNull();
      expect(dom.window.document.getElementById('da-native-hide-orig')).toBeNull();
    }
  });

  it('卸载后清理 __daLoadAllCached，切原网页刷新键不会调用旧壳', () => {
    const dom = setup(TOPIC_HTML, 'https://www.douban.com/group/topic/506773403/', {
      getNativeUiMode: () => true,
      setNativeUiMode: () => {},
    });
    installNativeViews();
    const win = dom.window as unknown as { __daLoadAllCached?: unknown; __daSetNativeUi?: (on: boolean) => void };
    expect(typeof win.__daLoadAllCached).toBe('function');
    win.__daSetNativeUi?.(false);
    expect(win.__daLoadAllCached).toBeUndefined();
    expect(dom.window.document.getElementById('da-native-root')).toBeNull();
  });
});

describe('审计修复：账号表单', () => {
  it('主题重绘与提交中的 paint 都不清空已输入内容', () => {
    const dom = setup(PWD_HTML, 'https://accounts.douban.com/passport/update_password');
    installNativeViews();
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    const values = (): string[] =>
      Array.from(shadow.querySelectorAll<HTMLInputElement>('[data-field]')).map((el) => el.value);

    const first = Array.from(shadow.querySelectorAll<HTMLInputElement>('[data-field]'));
    first[0]!.value = 'old-pass';
    first[1]!.value = 'new-pass-1';
    first[2]!.value = 'new-pass-1';
    (dom.window as unknown as { __daApplyTheme?: () => void }).__daApplyTheme?.();
    expect(values()).toEqual(['old-pass', 'new-pass-1', 'new-pass-1']);

    shadow.querySelector<HTMLElement>('[data-af="submit"]')!.click();
    expect(values()).toEqual(['old-pass', 'new-pass-1', 'new-pass-1']);
    // 原页面也被写入了正确值
    expect(dom.window.document.querySelector<HTMLInputElement>('input[name="password"]')!.value).toBe('new-pass-1');
  });
});

describe('审计修复：本页原网页与恢复', () => {
  it('只收起本页套壳时出现「恢复准原生界面」，点击直接恢复且不动全局模式', () => {
    const leftNative: boolean[] = [];
    const dom = setup(ACCOUNT_HTML, 'https://accounts.douban.com/passport/setting', {
      getNativeUiMode: () => true,
      setNativeUiMode: (on: boolean) => {
        if (!on) leftNative.push(true);
      },
      openInApp: () => {},
    });
    installNativeViews();
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    const rowBtn = Array.from(shadow.querySelectorAll<HTMLElement>('[data-acc="act"]')).find((el) =>
      (el.textContent ?? '').includes('更换头像'),
    )!;
    rowBtn.click();
    expect(dom.window.document.getElementById('da-native-root')).toBeNull();
    expect(leftNative).toEqual([]);

    const restore = dom.window.document.getElementById('da-native-restore') as HTMLButtonElement | null;
    expect(restore).toBeTruthy();
    restore!.click();
    expect(dom.window.document.getElementById('da-native-root')).toBeTruthy();
    expect(dom.window.document.getElementById('da-native-restore')).toBeNull();
  });
});

describe('审计修复：小组列表', () => {
  it('加载更多失败保留重试按钮，下一次点击会重新请求', async () => {
    const dom = setup(GROUP_HTML, 'https://www.douban.com/group/728481/');
    let calls = 0;
    globalThis.fetch = (async () => {
      calls += 1;
      throw new Error('network down');
    }) as typeof fetch;
    installNativeViews();
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    const btn = shadow.querySelector<HTMLElement>('[data-gact="load-more"]')!;
    expect(btn).toBeTruthy();
    btn.click();
    await new Promise((r) => setTimeout(r, 20));
    expect(calls).toBe(1);
    expect(shadow.textContent).toContain('加载更多失败');
    expect(shadow.querySelector('[data-gact="load-more"]')).toBeTruthy();

    shadow.querySelector<HTMLElement>('[data-gact="load-more"]')!.click();
    await new Promise((r) => setTimeout(r, 20));
    expect(calls).toBe(2);
  });

  it('只看精华时，返回组列表的自动刷新不会把非精华帖子插回来', async () => {
    const dom = setup(GROUP_HTML, 'https://www.douban.com/group/728481/');
    const freshHtml = `<!doctype html><html><body>
      <div id="group-info"><h1>音综讨论组</h1></div>
      <table class="olt">
        <tr><td class="title"><a href="/group/topic/101/">首页帖子A</a></td><td><a href="/people/a/">甲</a></td><td>3</td><td class="time">12-11</td></tr>
        <tr><td class="title"><a href="/group/topic/201/">新来的非精华帖</a></td><td><a href="/people/c/">丙</a></td><td>1</td><td class="time">12-11</td></tr>
      </table>
    </body></html>`;
    globalThis.fetch = (async () => new Response(freshHtml, { status: 200 })) as typeof fetch;
    installNativeViews();
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;
    // 打开「只看精华」
    shadow.querySelector<HTMLElement>('[data-gact="elite"]')!.click();
    // 触发返回刷新
    (dom.window as unknown as { __daGroupResume?: () => void }).__daGroupResume?.();
    await new Promise((r) => setTimeout(r, 650));
    expect(shadow.querySelector('.nu-thread-card')).toBeNull();
    expect(shadow.textContent).not.toContain('新来的非精华帖');
  });
});
