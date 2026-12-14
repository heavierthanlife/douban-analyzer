/**
 * 账号子页面（改密码 / 解绑邮箱 / 换绑手机）的表单壳：
 * 壳里输入 → 提交时把值写回原页面 input 并点它自己的提交按钮。
 */
import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { installNativeViews } from '../src/app/native-ui/native-views.js';
import { accountFormKindOf, parseAccountFormPage } from '../src/app/native-ui/account-form-parser.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
});

const PWD_HTML = `<!doctype html><html><head><title>设置密码</title></head><body>
  <div class="wrapper">
    <label>旧密码：</label><input type="password" name="oldpassword" placeholder="旧密码">
    <label>新密码：</label><input type="password" name="password" placeholder="新密码（至少8位）">
    <label>再次确认：</label><input type="password" name="repassword" placeholder="再次确认">
    <a class="btn" id="pwd-submit">保存并重新登录</a>
  </div>
</body></html>`;

const EMAIL_HTML = `<!doctype html><html><head><title>账号与安全</title></head><body>
  <label>验证码：</label><input type="text" name="code" placeholder="验证码">
  <label>密 码：</label><input type="password" name="password" placeholder="密码">
  <a class="btn btn-email" id="mail-submit">完成解绑</a>
</body></html>`;

function bootWith(html: string, url: string, onClickId: string): { dom: JSDOM; clicked: () => boolean } {
  let clicked = false;
  const dom = new JSDOM(html, { url });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
  (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = { getNativeUiMode: () => true };
  dom.window.document.getElementById(onClickId)?.addEventListener('click', (ev) => {
    ev.preventDefault();
    clicked = true;
  });
  installNativeViews();
  return { dom, clicked: () => clicked };
}

describe('账号子页面：URL 归类', () => {
  it('三类页面都能认出来，其它页面不接管', () => {
    expect(accountFormKindOf('https://accounts.douban.com/passport/update_password')).toBe('password');
    expect(accountFormKindOf('https://accounts.douban.com/passport/unbind_email')).toBe('unbind_email');
    expect(accountFormKindOf('https://accounts.douban.com/passport/unbind_phone?ck=1')).toBe('unbind_phone');
    expect(accountFormKindOf('https://accounts.douban.com/passport/setting')).toBeNull();
    expect(accountFormKindOf('https://www.douban.com/group/topic/1/')).toBeNull();
  });
});

describe('账号子页面：解析', () => {
  it('改密码页：三个密码框 + 提交文案', () => {
    const dom = new JSDOM(PWD_HTML, { url: 'https://accounts.douban.com/passport/update_password' });
    const page = parseAccountFormPage(dom.window.document, 'password')!;
    expect(page.title).toBe('修改密码');
    expect(page.fields.map((f) => f.name)).toEqual(['oldpassword', 'password', 'repassword']);
    expect(page.fields.every((f) => f.type === 'password')).toBe(true);
    expect(page.fields[0]?.label).toBe('旧密码');
    expect(page.submitText).toBe('保存并重新登录');
  });

  it('解绑邮箱页：验证码 + 密码', () => {
    const dom = new JSDOM(EMAIL_HTML, { url: 'https://accounts.douban.com/passport/unbind_email' });
    const page = parseAccountFormPage(dom.window.document, 'unbind_email')!;
    expect(page.fields.map((f) => f.name)).toEqual(['code', 'password']);
    expect(page.fields[0]?.type).toBe('text');
    expect(page.fields[1]?.type).toBe('password');
    expect(page.submitText).toBe('完成解绑');
  });
});

describe('账号子页面：表单壳', () => {
  it('改密码：壳里输入后提交，值写回原页面并点它自己的按钮', async () => {
    const { dom } = bootWith(PWD_HTML, 'https://accounts.douban.com/passport/update_password', 'pwd-submit');
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;

    // 壳里是准原生输入框，原页面的 form 区被藏起来
    const fields = Array.from(shadow.querySelectorAll<HTMLInputElement>('[data-field]'));
    expect(fields.map((el) => el.dataset['field'])).toEqual(['oldpassword', 'password', 'repassword']);
    expect(shadow.textContent).toContain('修改密码');

    fields[0]!.value = 'old-pass';
    fields[1]!.value = 'new-pass-1';
    fields[2]!.value = 'new-pass-1';
    shadow.querySelector<HTMLElement>('[data-af="submit"]')!.click();

    // 原页面 input 被写值
    const doc = dom.window.document;
    expect(doc.querySelector<HTMLInputElement>('input[name="oldpassword"]')!.value).toBe('old-pass');
    expect(doc.querySelector<HTMLInputElement>('input[name="password"]')!.value).toBe('new-pass-1');
    expect(doc.querySelector<HTMLInputElement>('input[name="repassword"]')!.value).toBe('new-pass-1');
  });

  it('解绑邮箱：提交会点到原页面的「完成解绑」', () => {
    const { dom, clicked } = bootWith(EMAIL_HTML, 'https://accounts.douban.com/passport/unbind_email', 'mail-submit');
    const shadow = dom.window.document.getElementById('da-native-root')!.shadowRoot!;

    const fields = Array.from(shadow.querySelectorAll<HTMLInputElement>('[data-field]'));
    fields[0]!.value = '123456';
    fields[1]!.value = 'my-pass';
    shadow.querySelector<HTMLElement>('[data-af="submit"]')!.click();
    expect(clicked()).toBe(true);
  });
});
