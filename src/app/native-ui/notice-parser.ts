/**
 * 「我的」页解析器：从豆瓣真实页面的 DOM 里取出通知与豆列。
 *
 * 全部字段都来自实测结构（2026-12，CDP 抓的登录态页面）：
 *
 *  GET https://www.douban.com/notification/           「我的提醒」
 *    .notification-list > div.item-req
 *      id="reply_notify_<noticeId>"
 *      .content ：「你在小组讨论 <a>标题</a> 的回应有N次赞」
 *      .content a[href] = https://www.douban.com/group/topic/<tid>/...?start=0#<cid>
 *      .ops > a.discard.a_discard_notify[name=<noticeId>]
 *      注意：**没有时间字段、没有分页**；「赞」与「回复」同在这个列表里，靠文案区分。
 *
 *  GET https://www.douban.com/people/<uid>/doulists/all   「我创建的豆列」
 *    .doulist-list > li
 *      .collect .collect-num 「0人关注」
 *      .doulist-cover a[href=/doulist/<id>/] img
 *      h3 > a[href=/doulist/<id>/] 名字
 *      .meta 「2026-12-12 18:53:55 更新 · 标记过0/3」
 *
 * 解析一律「多策略 + 不抛错」：豆瓣改版时宁可少抓几条，也不能把整个「我的」页搞崩。
 */

import type { DoumailEntry, MyDoulist, NoticeEntry } from './mine-data.js';

function text(el: Element | null | undefined): string {
  return (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function abs(href: string, base: string): string {
  try {
    return new URL(href, base).toString();
  } catch {
    return href;
  }
}

/** 从帖子链接里拆出 topicId / cid / start / _spm_id（兼容豆瓣双问号链接 ?_spm_id=xxx?start=100#cid） */
export function parseTopicLink(href: string): { topicId?: string; cid?: string; start?: number; spmId?: string } {
  const out: { topicId?: string; cid?: string; start?: number; spmId?: string } = {};
  const t = /\/group\/topic\/(\d+)/.exec(href);
  if (t?.[1]) out.topicId = t[1];
  const c =
    /#(?:comment-|da_cid=)?(\d+)/.exec(href) ?? /[?&](?:da_cid|cid|comment_id)=(\d+)/.exec(href);
  if (c?.[1]) out.cid = c[1];
  const s = /[?&]start=(\d+)/.exec(href);
  if (s?.[1]) out.start = Number.parseInt(s[1], 10);
  // 受限小组帖要求携带发帖人 _spm_id，否则豆瓣直接返回「没有访问权限」；用 [^?&#]+ 截断双问号
  const spm = /[?&]_spm_id=([^?&#]+)/.exec(href);
  if (spm?.[1]) out.spmId = spm[1];
  return out;
}

/**
 * 通知条目的类型：
 *  - 回复：含「回复 / 新的回应 / 条回应 / 回应了 / 回应你」
 *    （注意豆瓣实测文案：「小组讨论 xxx 的评论有了1条新的回应」，里面不含「回复」二字；
 *     而获赞文案是「你在小组讨论 xxx 的回应有1次赞」，也带「回应」，所以不能裸匹配 /回应/）
 *  - 获赞：含「次赞 / 赞了 / 喜欢了 / 个赞」且不是回复
 */
export function classifyNoticeKind(contentText: string): 'like' | 'reply' {
  const t = contentText.replace(/\s+/g, '');
  const hasReply = /回复|新的?回应|条回应|回应了|回应你/.test(t);
  const hasLike = /次赞|赞了|喜欢了|个赞/.test(t);
  if (hasLike && !hasReply) return 'like';
  if (hasReply && !hasLike) return 'reply';
  // 同时出现时以「回复」优先（「回复了你，还赞了」这种也算回复）
  if (hasReply) return 'reply';
  return 'like';
}

function noticeIdOf(el: Element, index: number): string {
  const id = el.getAttribute('id') ?? '';
  const m = /(\d{4,})/.exec(id);
  if (m?.[1]) return m[1];
  const discard = el.querySelector('.a_discard_notify, .discard[name]');
  const name = discard?.getAttribute('name') ?? '';
  if (/\d{4,}/.test(name)) return name;
  return `notice-${index}`;
}

/**
 * 解析通知列表。
 * @param doc  页面文档（当前页或 iframe 抓回来的）
 * @param baseUrl 用来把相对链接补全
 * @param options 只取某一类；不传则全部
 */
export function parseNotificationsFromDoc(
  doc: Document,
  baseUrl = 'https://www.douban.com/notification/',
  options: { kind?: 'like' | 'reply'; now?: number } = {},
): NoticeEntry[] {
  const out: NoticeEntry[] = [];
  const seen = new Set<string>();
  const now = options.now ?? Date.now();

  // 主结构：.notification-list 的直接子项；兜底再放宽到所有 .item-req
  let nodes = Array.from(doc.querySelectorAll('.notification-list > *'));
  if (nodes.length === 0) nodes = Array.from(doc.querySelectorAll('.item-req'));
  if (nodes.length === 0) nodes = Array.from(doc.querySelectorAll('[id^="reply_notify_"], [id^="notice_"]'));

  nodes.forEach((el, index) => {
    const id = noticeIdOf(el, index);
    if (seen.has(id)) return;
    const content = el.querySelector('.content') ?? el;
    const contentText = text(content);
    if (!contentText) return;

    const link = content.querySelector<HTMLAnchorElement>('a[href*="/group/topic/"]');
    const href = link?.getAttribute('href') ?? '';
    const { topicId, cid, start } = href ? parseTopicLink(href) : {};

    // 标题：正文里第一个指向帖子的链接文字，没有就用整个正文
    const topicTitle = text(link) || '';
    const kind = classifyNoticeKind(contentText);
    if (options.kind && kind !== options.kind) return;

    // 作者：指向 /people/ 的链接（聚合通知「有 N 次赞」没有作者，属于正常）
    const actorLink = content.querySelector<HTMLAnchorElement>('a[href*="/people/"]');
    const actorHref = actorLink?.getAttribute('href') ?? '';
    const actorId = /\/people\/([^/?#]+)/.exec(actorHref)?.[1] ?? '';
    const actorName = text(actorLink);
    const avatar = content.querySelector<HTMLImageElement>('.user-face img, img')?.getAttribute('src') ?? '';

    const entry: NoticeEntry = {
      id,
      kind,
      actorName,
      actionText: kind === 'like' ? '赞了你的回应' : '回复了你',
      excerpt: contentText.slice(0, 120),
      at: 0,
      discoveredAt: now,
      ...(actorId ? { actorId } : {}),
      ...(avatar ? { actorAvatar: abs(avatar, baseUrl) } : {}),
      ...(topicId ? { topicId } : {}),
      ...(topicTitle ? { topicTitle } : {}),
      ...(cid ? { cid } : {}),
      ...(href ? { url: abs(href, baseUrl) } : {}),
      ...(start !== undefined ? { floor: Math.floor(start / 100) * 100 } : {}),
    };
    seen.add(id);
    out.push(entry);
  });

  return out;
}

/** 豆列条目：解析 .doulist-list 里的 li（实测结构见文件头） */
export function parseMyDoulistsFromDoc(
  doc: Document,
  baseUrl = 'https://www.douban.com/',
): MyDoulist[] {
  const out: MyDoulist[] = [];
  const seen = new Set<string>();

  let nodes = Array.from(doc.querySelectorAll('.doulist-list > li'));
  if (nodes.length === 0) nodes = Array.from(doc.querySelectorAll('.doulist-list a[href*="/doulist/"]')).map((a) =>
    (a.closest('li') ?? a.parentElement) as Element,
  );

  for (const li of nodes) {
    if (!li) continue;
    const link =
      li.querySelector<HTMLAnchorElement>('h3 a[href*="/doulist/"]') ??
      li.querySelector<HTMLAnchorElement>('a[href*="/doulist/"]');
    const href = link?.getAttribute('href') ?? '';
    const id = /\/doulist\/(\d+)/.exec(href)?.[1] ?? '';
    const name = text(link);
    if (!id || !name || seen.has(id)) continue;
    seen.add(id);

    const url = abs(href, baseUrl);
    const liText = text(li);
    const followers = text(li.querySelector('.collect-num')) || '';
    const meta = text(li.querySelector('.meta'));
    const updatedAt = /(\d{4}-\d{2}-\d{2}(?:\s+\d{2}:\d{2}(?::\d{2})?)?)\s*更新/.exec(meta)?.[1] ?? '';
    const countMatch = /标记过\s*(\d+)\s*\/\s*(\d+)/.exec(meta);
    const marked = countMatch?.[1] ? Number.parseInt(countMatch[1], 10) : undefined;
    const count = countMatch?.[2] ? Number.parseInt(countMatch[2], 10) : undefined;
    const cover = li.querySelector<HTMLImageElement>('.doulist-cover img, img')?.getAttribute('src') ?? '';
    const isPrivate = /私密|仅自己可见/.test(liText);

    out.push({
      id,
      name: name.slice(0, 60),
      url,
      ...(isPrivate ? { private: true } : {}),
      ...(followers ? { followers } : {}),
      ...(updatedAt ? { updatedAt } : {}),
      ...(typeof marked === 'number' ? { marked } : {}),
      ...(typeof count === 'number' ? { count } : {}),
      ...(cover ? { cover: abs(cover, baseUrl) } : {}),
    });
  }

  return out;
}

/** 页面里有多少条通知（诊断用：解析不出来的直接原因是页面上就没有） */
export function countNoticeNodes(doc: Document): number {
  return doc.querySelectorAll('.notification-list > *, .item-req').length;
}

/**
 * 私信列表（实测 2026-12，登录态 /doumail/）：
 *
 *   ul > li
 *     div.pic  > a[href=/people/<uid>/] > img       头像
 *     div.title
 *       div.sender > span.time(2026-06-10) span.from(发信人)
 *       p > a.url[href=/doumail/<uid>/]             摘要 + 会话链接
 *     div.select / div.operations                   勾选、投诉、删除（不渲染）
 *
 * 列表按豆瓣自己的顺序（时间倒序），不分页解析 —— 只取当前这一页（和网页一致）。
 */
export function parseDoumailFromDoc(doc: Document, baseUrl = 'https://www.douban.com/doumail/'): DoumailEntry[] {
  const out: DoumailEntry[] = [];
  const seen = new Set<string>();

  let nodes = Array.from(doc.querySelectorAll('.doumail-list > li, .doumail-list li'));
  if (nodes.length === 0) nodes = Array.from(doc.querySelectorAll('ul > li')).filter((li) =>
    Boolean(li.querySelector('a[href*="/doumail/"]')),
  );

  for (const li of nodes) {
    const link =
      li.querySelector<HTMLAnchorElement>('.title p a.url[href*="/doumail/"]') ??
      li.querySelector<HTMLAnchorElement>('a[href*="/doumail/"]');
    const href = link?.getAttribute('href') ?? '';
    const id = /\/doumail\/(\d+)/.exec(href)?.[1] ?? '';
    if (!id || seen.has(id)) continue;
    seen.add(id);

    const name = text(li.querySelector('.sender .from')) || text(li.querySelector('.sender')) || '';
    const createdAt = text(li.querySelector('.sender .time')) || text(li.querySelector('.time'));
    const excerpt = text(link) || text(li.querySelector('.title p')) || '';
    const avatar = li.querySelector<HTMLImageElement>('.pic img, img')?.getAttribute('src') ?? '';
    const at = (() => {
      const m = /(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}):(\d{2}))?/.exec(createdAt);
      if (!m) return 0;
      const t = new Date(
        Number(m[1]),
        Number(m[2]) - 1,
        Number(m[3]),
        Number(m[4] ?? '0'),
        Number(m[5] ?? '0'),
      ).getTime();
      return Number.isFinite(t) ? t : 0;
    })();

    out.push({
      id,
      name: name.slice(0, 30) || `私信 ${id}`,
      excerpt: excerpt.slice(0, 120),
      createdAt,
      at,
      url: abs(href, baseUrl),
      ...(avatar ? { avatar: abs(avatar, baseUrl) } : {}),
    });
  }
  return out;
}

/** 私信未读数：页面上写的是「豆邮 (3未读)」，解析不出就当 0 */
export function parseDoumailUnread(doc: Document): number {
  const body = text(doc.body ?? doc.documentElement).slice(0, 2000);
  const m = /豆邮\s*[(（]\s*(\d+)\s*未读/i.exec(body);
  return m?.[1] ? Number.parseInt(m[1], 10) : 0;
}
