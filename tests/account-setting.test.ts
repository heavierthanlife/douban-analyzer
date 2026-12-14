/**
 * 豆瓣设置：只读套壳（12 行账号信息）；表单操作回原网页。
 * 结构来自实测（2026-12，登录态 https://accounts.douban.com/passport/setting）。
 */
import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { installNativeViews } from '../src/app/native-ui/native-views.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isAccountSettingUrl, parseAccountFromDoc } from '../src/app/native-ui/account-parser.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
});

const ACCOUNT_HTML = `<!doctype html><html><head><title>收废废旧核潜艇的账号</title></head><body><div id="content">
  <div class="tabcon account-form">
    <div class="account-form-raw">
      <label class="account-form-label">头像：</label>
      <div class="account-form-avatar">
        <div class="account-form-avatar-img"><div class="thumb"><img src="https://img3.doubanio.com/icon/u40093889-7.webp"></div></div>
        <a href="javascript:;" class="account-form-avatar-button">更换头像</a>
      </div>
    </div>
    <div class="account-form-raw">
      <label class="account-form-label">昵称：</label>
      <input type="text" name="nickname" value="收废废旧核潜艇">
      <span>昵称30天内只能修改一次</span>
    </div>
    <div class="account-form-raw">
      <label class="account-form-label">密码：</label>
      <a href="https://accounts.douban.com/passport/update_password?redir=%2Fpassport%2Fsetting">修改密码</a>
    </div>
    <div class="account-form-raw">
      <label class="account-form-label">邮箱：</label>
      <span>yyisgodoh@aol.com</span>
      <a href="https://accounts.douban.com/passport/unbind_email">解绑</a>
    </div>
    <div class="account-form-raw">
      <label class="account-form-label">手机号：</label>
      <span>156****8909</span>
      <a href="https://accounts.douban.com/passport/unbind_phone?ck=8UiV">换绑</a>
    </div>
  </div>
</div></body></html>`;

function boot(html: string, url: string): {
  dom: JSDOM;
  shadow: ShadowRoot;
  opened: string[];
  leftNative: boolean[];
} {
  const dom = new JSDOM(html, { url });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
  const opened: string[] = [];
  const leftNative: boolean[] = [];
  (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
    getNativeUiMode: () => true,
    openInApp: (u: string) => opened.push(u),
    setNativeUiMode: (on: boolean) => {
      if (!on) leftNative.push(true);
    },
  };
  installNativeViews();
  return {
    dom,
    shadow: dom.window.document.getElementById('da-native-root')!.shadowRoot!,
    opened,
    leftNative,
  };
}

describe('账号设置页 URL 识别', () => {
  it('只认 passport/setting，不认登录/注册页', () => {
    expect(isAccountSettingUrl('https://accounts.douban.com/passport/setting')).toBe(true);
    expect(isAccountSettingUrl('https://accounts.douban.com/passport/setting/')).toBe(true);
    expect(isAccountSettingUrl('https://accounts.douban.com/passport/login')).toBe(false);
    expect(isAccountSettingUrl('https://www.douban.com/accounts/')).toBe(false);
  });
});

describe('账号设置解析', () => {
  const dom = new JSDOM(ACCOUNT_HTML, { url: 'https://accounts.douban.com/passport/setting' });
  const page = parseAccountFromDoc(dom.window.document, 'https://accounts.douban.com/passport/setting')!;

  it('昵称与头像', () => {
    expect(page.nickname).toBe('收废废旧核潜艇');
    expect(page.avatar).toContain('u40093889');
  });

  it('每行 label + 值 + 操作', () => {
    const byLabel = new Map(page.rows.map((r) => [r.label, r]));
    expect(byLabel.get('头像')?.actions[0]?.text).toBe('更换头像');
    expect(byLabel.get('头像')?.actions[0]?.external).toBe(true); // javascript: 也要能触发原网页
    expect(byLabel.get('密码')?.actions[0]?.href).toContain('update_password');
    expect(byLabel.get('邮箱')?.value).toContain('yyisgodoh@aol.com');
    expect(byLabel.get('手机号')?.value).toContain('156****8909');
    expect(byLabel.get('手机号')?.actions[0]?.text).toBe('换绑');
  });

  it('不是账号页时返回 null', () => {
    const other = new JSDOM('<!doctype html><html><body><p>hi</p></body></html>');
    expect(parseAccountFromDoc(other.window.document)).toBeNull();
  });
});

describe('账号设置套壳', () => {
  it('渲染成卡片列表，点「修改」用原生桥打开对应设置页', () => {
    const { shadow, opened } = boot(ACCOUNT_HTML, 'https://accounts.douban.com/passport/setting');
    expect(shadow.textContent).toContain('收废废旧核潜艇');
    expect(shadow.textContent).toContain('账号设置 · 5 项');

    const pwdBtn = Array.from(shadow.querySelectorAll<HTMLElement>('[data-acc="act"]')).find((el) =>
      (el.textContent ?? '').includes('修改密码'),
    )!;
    pwdBtn.click();
    expect(opened[0]).toContain('update_password');
  });

  it('javascript: 的操作（换头像）只收起本页套壳，不动整个 App 的模式', () => {
    const { dom, shadow, leftNative } = boot(ACCOUNT_HTML, 'https://accounts.douban.com/passport/setting');
    const avatarBtn = Array.from(shadow.querySelectorAll<HTMLElement>('[data-acc="act"]')).find((el) =>
      (el.textContent ?? '').includes('更换头像'),
    )!;
    avatarBtn.click();
    // 壳被卸掉（这一页显示原网页），但没有把全局切成原网页模式
    expect(dom.window.document.getElementById('da-native-root')).toBeNull();
    expect(leftNative).toEqual([]);
  });
});

describe('账号页的「原网页残留」不能被露出来', () => {
  it('没有 #wrapper 的页面也有兜底隐藏规则（body 直接子节点）', () => {
    // accounts.douban.com 没有 #wrapper，只靠 #wrapper 的规则藏不住，
    // 以前套壳下面会露出整页未套壳的原网页。
    const src = readFileSync(join(process.cwd(), 'src/app/native-ui/native-views.ts'), 'utf8');
    expect(src).toContain('body > *:not(#da-native-root)');
    expect(src).toContain('body > *:not(#da-native-root):not(#douban-ai-analyzer-host)');
  });
});
