/**
 * 豆瓣账号设置页解析（实测 2026-12，登录态 https://accounts.douban.com/passport/setting）。
 *
 * 结构：
 *   div.tabcon.account-form
 *     div.account-form-raw × 12
 *       label.account-form-label 「昵称：」
 *       值：input[type=text] 的 value / select 选中项 / 直接文本
 *       a[href]：「修改密码」「解绑」「换绑」「更换头像」…
 *
 * 这里**只读**。头像上传、下拉、验证码这些表单原样留在豆瓣页面 ——
 * 套壳的目标是「看得舒服、点得进去」，不是把能用的表单重写坏。
 */

export interface AccountAction {
  text: string;
  href: string;
  /** true = 需要原网页（javascript: / 跳站内设置页） */
  external: boolean;
}

export interface AccountRow {
  label: string;
  value: string;
  actions: AccountAction[];
}

export interface AccountPage {
  /** 昵称（有 input 时取 value） */
  nickname: string;
  avatar?: string;
  rows: AccountRow[];
  /** 页面地址，用于「在原网页打开」 */
  url: string;
}

function text(el: Element | null | undefined): string {
  return (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function abs(href: string | null | undefined, base: string): string {
  if (!href) return '';
  try {
    return new URL(href, base).toString();
  } catch {
    return href;
  }
}

/** 是不是账号设置页（只在 passport/setting 上套壳，登录/注册页不碰） */
export function isAccountSettingUrl(url: string): boolean {
  try {
    const u = new URL(url, 'https://accounts.douban.com/');
    if (!/(?:^|\.)accounts\.douban\.com$/i.test(u.hostname)) return false;
    return /^\/passport\/setting\/?$/i.test(u.pathname);
  } catch {
    return false;
  }
}

/** 取一行的值：input 的 value → select 选中项 → 去掉 label 的剩余文本 */
function valueOf(row: Element, labelText: string): string {
  const input = row.querySelector<HTMLInputElement>('input[type="text"], input[name="nickname"], input:not([type])');
  const fromInput = (input?.getAttribute('value') ?? input?.value ?? '').trim();
  if (fromInput) return fromInput;

  const select = row.querySelector<HTMLSelectElement>('select');
  if (select) {
    const opt = select.selectedOptions?.[0] ?? select.querySelector('option[selected]');
    const label = text(opt);
    if (label) return label;
  }

  const whole = text(row);
  const stripped = labelText ? whole.replace(labelText, '').trim() : whole;
  return stripped.replace(/^[：:]\s*/, '').slice(0, 60);
}

export function parseAccountFromDoc(
  doc: Document,
  baseUrl = 'https://accounts.douban.com/passport/setting',
): AccountPage | null {
  const form = doc.querySelector('.tabcon.account-form, .account-form');
  const rawRows = Array.from(doc.querySelectorAll('.account-form-raw'));
  if (!form && rawRows.length === 0) return null;

  const nickname =
    doc.querySelector<HTMLInputElement>('.account-form-raw input[name="nickname"]')?.getAttribute('value') ??
    doc.querySelector<HTMLInputElement>('#nickname')?.getAttribute('value') ??
    doc.querySelector<HTMLInputElement>('.account-form-raw input[type="text"]')?.getAttribute('value') ??
    '';
  const avatar = abs(
    doc
      .querySelector<HTMLImageElement>('.account-form-avatar-img img, .account-form-avatar img, .thumb img')
      ?.getAttribute('src') ?? '',
    baseUrl,
  );

  const rows: AccountRow[] = [];
  for (const row of rawRows) {
    const labelEl = row.querySelector('.account-form-label, label');
    const label = text(labelEl).replace(/[：:]\s*$/, '');
    if (!label) continue;

    const actions: AccountAction[] = [];
    for (const a of Array.from(row.querySelectorAll<HTMLAnchorElement>('a[href]'))) {
      const raw = a.getAttribute('href') ?? '';
      const label2 = text(a);
      if (!label2 || !raw) continue;
      const external = /^javascript:/i.test(raw) || /^https?:/i.test(raw);
      actions.push({ text: label2.slice(0, 12), href: external && /^https?:/i.test(raw) ? abs(raw, baseUrl) : raw, external });
    }

    const value = valueOf(row, text(labelEl));
    // 只有操作没有值的行（头像/密码）也保留，用户要能点进去
    if (!value && actions.length === 0) continue;
    rows.push({ label, value, actions: actions.slice(0, 3) });
  }

  if (rows.length === 0) return null;
  return {
    nickname: nickname.trim() || doc.title.replace(/\s*的账号\s*$/, '').trim() || '我的账号',
    rows,
    url: baseUrl,
    ...(avatar ? { avatar } : {}),
  };
}
