import { matchGroupSlug } from '../../ui/panel/group-scan.js';

export interface ParsedGroupThread {
  topicId: string;
  url: string;
  title: string;
  authorName: string;
  replies: number;
  lastReply: string;
  isTop: boolean;
  isElite: boolean;
}

export interface ParsedGroupHeader {
  groupId: string;
  groupName: string;
  icon: string;
  memberText: string;
  introText: string;
  joinText: string;
  joinUrl: string;
  newTopicUrl: string;
  tabs: { label: string; url: string; active: boolean }[];
}

export interface ParsedGroupPage {
  isSpecificGroup: boolean;
  header: ParsedGroupHeader;
  threads: ParsedGroupThread[];
  nextPageUrl: string | null;
}

function clean(s: string | null | undefined): string {
  return (s ?? '').replace(/\s+/g, ' ').trim();
}

export function parseGroupThreadsFromDoc(doc: Document, baseHref = 'https://www.douban.com/'): ParsedGroupThread[] {
  const out: ParsedGroupThread[] = [];
  const seen = new Set<string>();

  for (const row of Array.from(doc.querySelectorAll('table.olt tr'))) {
    if (row.classList.contains('th')) continue;
    const titleLink = row.querySelector<HTMLAnchorElement>('td.title a[href*="/topic/"]');
    if (!titleLink) continue;
    const href = titleLink.getAttribute('href') ?? '';
    const m = href.match(/\/topic\/(\d+)/);
    if (!m?.[1]) continue;
    const topicId = m[1];
    if (seen.has(topicId)) continue;
    seen.add(topicId);

    let absUrl = href;
    try {
      absUrl = new URL(href, baseHref).toString();
    } catch {
      /* 保留 */
    }

    const title = clean(titleLink.getAttribute('title') || titleLink.textContent);
    const isTop = Boolean(row.querySelector('.top, .istop') || /置顶/.test(row.querySelector('td.title')?.textContent ?? ''));
    const isElite = Boolean(row.querySelector('.elite, .is-elite') || /\b精\b/.test(row.querySelector('td.title')?.textContent ?? ''));

    const tds = Array.from(row.querySelectorAll('td'));
    let authorName = '';
    let replies = 0;
    let lastReply = '';

    for (const td of tds) {
      if (td.classList.contains('title')) continue;
      const txt = clean(td.textContent);
      if (!txt) continue;
      if (td.classList.contains('time')) {
        lastReply = txt;
      } else if (/^\d+$/.test(txt) && replies === 0) {
        replies = Number.parseInt(txt, 10);
      } else if (/\d{1,2}-\d{1,2}\s+\d{1,2}:\d{2}/.test(txt) || /\d{4}-\d{2}-\d{2}/.test(txt)) {
        lastReply = txt;
      } else if (!authorName && td.querySelector('a')) {
        authorName = txt;
      }
    }

    out.push({
      topicId,
      url: absUrl,
      title: title || '无标题讨论',
      authorName,
      replies,
      lastReply,
      isTop,
      isElite,
    });
  }

  return out;
}

export function parseGroupFromDoc(doc: Document, currentUrl: string): ParsedGroupPage | null {
  const path = (() => {
    try {
      return new URL(currentUrl).pathname;
    } catch {
      return currentUrl;
    }
  })();

  if (/\/group\/(?:topic|search|people|mine)\b/i.test(path)) return null;
  if (!/\/group\/[^/]+/i.test(path)) return null;

  const slug = matchGroupSlug(currentUrl);
  const isSpecificGroup = Boolean(slug);

  const threads = parseGroupThreadsFromDoc(doc, currentUrl);
  // 若页内连一篇讨论都没扫到（如发新帖/组管/私信等子页面），不接管让原网页正常显示
  if (threads.length === 0 && !/\/group\/[^/]+\/?$/i.test(path)) {
    return null;
  }

  const groupName =
    clean(doc.querySelector('#group-info h1, #content > h1, h1')?.textContent) ||
    (isSpecificGroup ? '豆瓣小组' : '我的小组讨论');

  const icon = doc.querySelector<HTMLImageElement>('#group-info img, .group-info img, .group-icon img')?.getAttribute('src') ?? '';
  const memberText = clean(doc.querySelector('.aside .group-member, #group-info .member-num, .group-board .member')?.textContent);
  const introText = clean(doc.querySelector('.group-board .infobox .bd, .group-board .group-intro, .group-board')?.textContent);

  const joinEl = doc.querySelector<HTMLAnchorElement>(
    '.aside a[href*="/join"], .aside a[href*="/quit"], .bn-join, .lnk-join, .group-join a',
  );
  let joinUrl = '';
  let joinText = '';
  if (joinEl) {
    joinText = clean(joinEl.textContent) || '加入小组';
    const raw = joinEl.getAttribute('href') ?? '';
    if (raw) {
      try {
        joinUrl = new URL(raw, currentUrl).toString();
      } catch {
        joinUrl = raw;
      }
    }
  }

  const newTopicEl = doc.querySelector<HTMLAnchorElement>('a[href*="/new_topic"]');
  let newTopicUrl = '';
  if (newTopicEl) {
    const raw = newTopicEl.getAttribute('href') ?? '';
    try {
      newTopicUrl = new URL(raw, currentUrl).toString();
    } catch {
      newTopicUrl = raw;
    }
  }

  const tabs: { label: string; url: string; active: boolean }[] = [];
  for (const a of Array.from(doc.querySelectorAll<HTMLAnchorElement>('.group-cate a, .tabs a, .sort-tabs a'))) {
    const label = clean(a.textContent);
    const raw = a.getAttribute('href') ?? '';
    if (!label || !raw) continue;
    try {
      tabs.push({
        label,
        url: new URL(raw, currentUrl).toString(),
        active: a.classList.contains('on') || a.classList.contains('active') || a.parentElement?.classList.contains('on') === true,
      });
    } catch {
      /* 忽略 */
    }
  }

  const nextHref = doc.querySelector<HTMLAnchorElement>('.paginator .next a[href]')?.getAttribute('href');
  const nextPageUrl = nextHref ? new URL(nextHref, currentUrl).toString() : null;

  return {
    isSpecificGroup,
    header: {
      groupId: slug,
      groupName,
      icon,
      memberText,
      introText,
      joinText,
      joinUrl,
      newTopicUrl,
      tabs: tabs.slice(0, 6),
    },
    threads,
    nextPageUrl,
  };
}
