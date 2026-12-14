/**
 * 账号「子页面」表单（改密码 / 解绑邮箱 / 换绑手机）的结构解析。
 *
 * 实测（2026-12，登录态）：
 *   /passport/update_password   input: oldpassword / password / repassword（都是 password），提交 a.btn「保存并重新登录」
 *   /passport/unbind_email      input: code（验证码） / password，提交 a.btn.btn-email「完成解绑」
 *   /passport/unbind_phone      同类（短信验证码 + 密码）
 *
 * 这些页面都是「JS 提交」，没有 <form>，所以壳不做接口重写：
 * 只把输入框搬进准原生样式，提交时把值写回原 DOM 的 input，再点页面自己的提交按钮 ——
 * 校验、跳转、错误提示全部交回豆瓣自己，最不容易把事情做坏。
 */

export type AccountFormKind = 'password' | 'unbind_email' | 'unbind_phone';

function text(el: Element | null | undefined): string {
  return (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

export function accountFormKindOf(url: string): AccountFormKind | null {
  try {
    const u = new URL(url, 'https://accounts.douban.com/');
    if (!/(?:^|\.)accounts\.douban\.com$/i.test(u.hostname)) return null;
    const p = u.pathname.toLowerCase();
    if (p.startsWith('/passport/update_password')) return 'password';
    if (p.startsWith('/passport/unbind_email')) return 'unbind_email';
    if (p.startsWith('/passport/unbind_phone')) return 'unbind_phone';
    return null;
  } catch {
    return null;
  }
}

export interface AccountFormField {
  name: string;
  type: 'password' | 'text';
  label: string;
  placeholder: string;
}

export interface AccountFormPage {
  kind: AccountFormKind;
  title: string;
  hint: string;
  fields: AccountFormField[];
  submitText: string;
  /** 提交按钮选择器（提交时用它点原页面） */
  submitSelector: string;
}

const TITLES: Record<AccountFormKind, string> = {
  password: '修改密码',
  unbind_email: '解绑邮箱',
  unbind_phone: '换绑手机号',
};

const HINTS: Record<AccountFormKind, string> = {
  password: '改完密码会要求重新登录；新密码至少要 8 位，含大小写字母/数字/符号中的 3 种。',
  unbind_email: '验证码会发到你的邮箱；收不到码的话，只能在原网页里走豆瓣自己的流程。',
  unbind_phone: '验证码会发到你现在的手机号。',
};

export function parseAccountFormPage(doc: Document, kind: AccountFormKind): AccountFormPage | null {
  const inputs = Array.from(doc.querySelectorAll<HTMLInputElement>('input[name]')).filter((el) => {
    const t = (el.getAttribute('type') || 'text').toLowerCase();
    return t === 'password' || t === 'text' || t === 'email' || t === 'tel';
  });
  if (inputs.length === 0) return null;

  const labels = Array.from(doc.querySelectorAll('label')).map((el) => text(el).replace(/[：:]\s*$/, ''));

  const fields: AccountFormField[] = inputs
    .slice(0, 6)
    .map((el, idx) => {
      const name = el.getAttribute('name') ?? '';
      const type = (el.getAttribute('type') || 'text').toLowerCase() === 'password' ? 'password' : 'text';
      return {
        name,
        type: type as 'password' | 'text',
        label: labels[idx] || el.getAttribute('placeholder') || name || `字段 ${idx + 1}`,
        placeholder: el.getAttribute('placeholder') || '',
      };
    })
    .filter((f) => f.name);
  if (fields.length === 0) return null;

  const submitEl = doc.querySelector<HTMLElement>('a.btn.btn-email, a.btn, button[type="submit"], input[type="submit"]');
  const submitText = text(submitEl) || '提交';

  return {
    kind,
    title: TITLES[kind],
    hint: HINTS[kind],
    fields,
    submitText,
    submitSelector: 'a.btn.btn-email, a.btn, button[type="submit"], input[type="submit"]',
  };
}
