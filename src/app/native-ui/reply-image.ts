/**
 * 发图：把文件交给**网页自己的上传器**，再确认它真的挂上去了。
 *
 * 为什么不再自己拼 multipart：豆瓣的回复表单在图片上走的是一套「先上传拿到 id/url，
 * 再把图片字段一起提交」的流程。我们把文件塞进 `file` 字段直接 POST，服务端会把图片丢掉
 * ——于是「只有字发出去了」，而我们还以为成功。
 *
 * 这里的做法：
 *  1. 找到原页面回复区的 `input[type=file]`；
 *  2. 用 DataTransfer 把用户的文件塞进去，派发 input/change，让豆瓣自己的上传逻辑跑；
 *  3. 轮询回复表单，看它有没有多出「图片字段」（新隐藏域或者图片 URL）；
 *  4. **只有确认挂上了**才提交，否则宁可只发文字并明确告诉用户图没带上。
 */

export interface PageUploadResult {
  /** 页面是否确认把图挂上去了 */
  attached: boolean;
  /** 表单里识别出来的图片字段名 */
  fieldNames: string[];
  /** 失败/兜底原因（给 toast 用） */
  reason: string;
  /** 命中的 file 输入所在表单（提交时复用它，字段最全） */
  form: HTMLFormElement | null;
}

import { recordAction } from './douban-actions.js';

const IMAGE_FIELD = /photo|image|pic|file|upload|attachment|img/i;
const IMAGE_URL = /doubanio\.com|\.(?:jpg|jpeg|png|gif|webp)(?:$|\?)/i;

function findReplyForm(doc: Document): HTMLFormElement | null {
  const scope = doc.querySelector('#wrapper') ?? doc;
  const form = scope.querySelector<HTMLFormElement>('form[name="comment_form"], #comment-form, form[action*="add_comment"]');
  return form ?? null;
}

function findUploader(doc: Document, form: HTMLFormElement | null): HTMLInputElement | null {
  if (form) {
    const inside = form.querySelector<HTMLInputElement>('input[type="file"]');
    if (inside) return inside;
  }
  const scope = doc.querySelector('#wrapper') ?? doc;
  const all = Array.from(scope.querySelectorAll<HTMLInputElement>('input[type="file"]'));
  return all[0] ?? null;
}

/**
 * 有的页面版本把 file 输入藏起来，要先点「图片 / 上传」才会创建出来。
 * 这里找那个触发器（文字、title、class 都认），点一下再重新找。
 */
function findUploadTrigger(doc: Document): HTMLElement | null {
  const scope = doc.querySelector('#wrapper') ?? doc;
  for (const el of Array.from(scope.querySelectorAll<HTMLElement>('a, button, span, div, label, i'))) {
    if (el.closest('#douban-ai-analyzer-host, #da-native-root, #da-quick-nav-host')) continue;
    const text = `${el.textContent ?? ''} ${el.getAttribute('title') ?? ''} ${el.className}`.trim();
    if (text.length > 60) continue;
    if (/图片|照片|上传|photo|upload|image/i.test(text) && el.querySelector('a, button') === null) return el;
  }
  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/** 读表单里的「图片字段」：值看起来像 URL / 数字 id 的都算 */
function readImageFields(form: HTMLFormElement | null): Array<[string, string]> {
  if (!form) return [];
  const out: Array<[string, string]> = [];
  try {
    new FormData(form).forEach((value, key) => {
      if (IMAGE_FIELD.test(key) && typeof value === 'string' && value.trim()) out.push([key, value.trim()]);
    });
  } catch {
    /* 表单不可枚举就当没有 */
  }
  for (const input of Array.from(form.querySelectorAll<HTMLInputElement>('input[type="hidden"]'))) {
    const name = input.name || input.id;
    if (!name || !IMAGE_FIELD.test(name)) continue;
    if (!input.value.trim()) continue;
    if (out.some(([k]) => k === name)) continue;
    out.push([name, input.value.trim()]);
  }
  return out;
}

/**
 * 把文件交给页面自己的上传器，并等待它「真的挂上去」。
 *
 * @param files     要上传的图片
 * @param doc       原页面 document
 * @param timeoutMs 等多久（豆瓣上传一般 1~3 秒）
 */
export async function handFileToPageUploader(
  files: File[],
  doc: Document = document,
  timeoutMs = 4500,
): Promise<PageUploadResult> {
  if (files.length === 0) return { attached: false, fieldNames: [], reason: '没有选中图片', form: null };

  const form = findReplyForm(doc);
  let uploader = findUploader(doc, form);
  if (!uploader) {
    // 先把「图片」按钮点开，很多版本这时才把 file 输入插进来
    const trigger = findUploadTrigger(doc);
    if (trigger) {
      trigger.click();
      await sleep(280);
      uploader = findUploader(doc, form);
    }
  }
  if (!uploader) {
    return { attached: false, fieldNames: [], reason: '这个页面没有图片上传入口', form };
  }

  const before = readImageFields(form);
  const beforeImgs = (doc.querySelector('#wrapper') ?? doc).querySelectorAll('img').length;

  const DTCtor = (window as unknown as { DataTransfer?: typeof DataTransfer }).DataTransfer;
  if (!DTCtor) {
    return { attached: false, fieldNames: [], reason: '这个环境不支持把图片交给页面上传', form };
  }

  try {
    const dt = new DTCtor();
    for (const f of files) dt.items.add(f);
    uploader.files = dt.files;
    // 必须用页面自己的 Event 构造器：跨 realm 的 Event 会被 dispatchEvent 拒绝
    const EventCtor =
      (doc.defaultView as unknown as { Event?: typeof Event })?.Event ??
      (globalThis as unknown as { Event?: typeof Event }).Event;
    if (!EventCtor) throw new Error('没有可用的 Event 构造器');
    uploader.dispatchEvent(new EventCtor('input', { bubbles: true }));
    uploader.dispatchEvent(new EventCtor('change', { bubbles: true }));
  } catch (err) {
    return {
      attached: false,
      fieldNames: [],
      reason: `无法交给页面上传（${err instanceof Error ? err.message : String(err)}）`,
      form,
    };
  }

  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 250));
    const now = readImageFields(form);
    const fresh = now.filter(([k, v]) => !before.some(([bk, bv]) => bk === k && bv === v));
    const looksUploaded = fresh.some(([, v]) => IMAGE_URL.test(v) || /^\d{5,}$/.test(v));
    if (fresh.length > 0 && looksUploaded) {
      recordAction('image-attach', `attached fields=${fresh.map(([k]) => k).join(',')}`);
      return { attached: true, fieldNames: fresh.map(([k]) => k), reason: '', form };
    }
    // 有的上传器把图直接插进回复区
    const nowImgs = (doc.querySelector('#wrapper') ?? doc).querySelectorAll('img').length;
    if (nowImgs > beforeImgs) {
      return { attached: true, fieldNames: fresh.map(([k]) => k), reason: '', form };
    }
    // 或者把图片地址写进回复正文
    const ta = form?.querySelector<HTMLTextAreaElement>('textarea');
    if (ta && IMAGE_URL.test(ta.value) && !before.some(([, v]) => ta.value.includes(v))) {
      return { attached: true, fieldNames: [], reason: '', form };
    }
  }

  recordAction('image-attach', `failed uploader=${uploader.name || '(no-name)'} fields=${before.length}`);
  return {
    attached: false,
    fieldNames: [],
    reason: '图片没能上传成功（页面没有回传图片字段）',
    form,
  };
}
