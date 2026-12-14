/**
 * 「我发起的 / 我回复过的」话题列表（实测 2026-12，登录态）。
 *
 *   https://www.douban.com/group/people/<uid>/publish
 *   https://www.douban.com/group/people/<uid>/reply
 *
 * 两页同构：table.olt
 *   tr > td.title > a[href=/group/topic/<id>/]   标题
 *        td.td-reply                             「N回复」
 *        td.td-time                              「2024-12-14」/「5分钟前」
 *        td.td-group > a                          组名
 *
 * uid 一律由调用方（resolveMyUid）动态取，这里**不硬编码任何用户 id** ——
 * 别人装这个 App 时用自己的 uid，不能因为写死一个号就查不到自己的帖子。
 */

export interface MyTopicEntry {
  topicId: string;
  title: string;
  url: string;
  replies: number;
  lastReply: string;
  groupName: string;
}

function text(el: Element | null | undefined): string {
  return (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

/** 是不是「我发起的 / 我回复过的」页面 */
export function isMyTopicsUrl(url: string): boolean {
  try {
    const u = new URL(url, 'https://www.douban.com/');
    if (!/(?:^|\.)douban\.com$/i.test(u.hostname)) return false;
    return /^\/group\/people\/[^/]+\/(publish|reply)\/?$/i.test(u.pathname);
  } catch {
    return false;
  }
}

/** 从当前地址里取「这一页是不是我的帖」，顺便给出 uid（仅用于判断，不用于拼 URL） */
export function myTopicsKindOf(url: string): 'publish' | 'reply' | null {
  try {
    const m = /^\/group\/people\/[^/]+\/(publish|reply)\/?$/i.exec(new URL(url, 'https://www.douban.com/').pathname);
    return m?.[1] === 'publish' ? 'publish' : m?.[1] === 'reply' ? 'reply' : null;
  } catch {
    return null;
  }
}

export function parseMyTopicsFromDoc(
  doc: Document,
  baseUrl = 'https://www.douban.com/',
): MyTopicEntry[] {
  const out: MyTopicEntry[] = [];
  const seen = new Set<string>();

  for (const row of Array.from(doc.querySelectorAll('table.olt tr'))) {
    if (row.classList.contains('th') || row.querySelector('th')) continue;
    const link = row.querySelector<HTMLAnchorElement>('td.title a[href*="/group/topic/"]');
    const href = link?.getAttribute('href') ?? '';
    const topicId = /\/group\/topic\/(\d+)/.exec(href)?.[1] ?? '';
    if (!topicId || seen.has(topicId)) continue;
    seen.add(topicId);

    let url = href;
    try {
      url = new URL(href, baseUrl).toString();
    } catch {
      /* 保留原值 */
    }

    const repliesText = text(row.querySelector('td.td-reply'));
    const replies = Number(/(\d+)/.exec(repliesText)?.[1] ?? 0) || 0;

    out.push({
      topicId,
      title: (text(link) || '无标题讨论').slice(0, 100),
      url,
      replies,
      lastReply: text(row.querySelector('td.td-time')),
      groupName: text(row.querySelector('td.td-group a, td.td-group')),
    });
  }

  return out;
}
