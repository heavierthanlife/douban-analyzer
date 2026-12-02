import type { BatchThread } from '../../background/batch.js';

/**
 * 小组页（主题列表）的批量抓取。
 *
 * 为什么还要 DOM 抓取：小组主题列表接口需要登录态，而且有些小组页
 * 用的是老式表格；接口失败时这里保证"至少能选到帖子"。
 */

const SKIP_TITLE = /^(置顶|组规|举报|公告|申删|返回|更多|下一页|上一页)/;

export function scrapeThreadsFromDom(limit = 60): BatchThread[] {
  const out: BatchThread[] = [];
  const seen = new Set<string>();
  const anchors = document.querySelectorAll<HTMLAnchorElement>('a[href*="/topic/"]');
  for (const a of Array.from(anchors)) {
    const href = a.href || a.getAttribute('href') || '';
    const m = href.match(/\/topic\/(\d+)/);
    if (!m?.[1]) continue;
    const topicId = m[1];
    if (seen.has(topicId)) continue;
    const title = (a.textContent ?? '').trim();
    if (!title || title.length < 2) continue;
    if (SKIP_TITLE.test(title)) continue;
    seen.add(topicId);

    let replies = 0;
    let lastReply = '';
    const row = a.closest('tr, li, .topic-item, .article, .title') ?? a.parentElement;
    if (row) {
      const text = (row.textContent ?? '').replace(/\s+/g, ' ');
      const cells = row.querySelectorAll('td');
      for (const cell of Array.from(cells)) {
        const n = Number.parseInt((cell.textContent ?? '').trim(), 10);
        if (!Number.isNaN(n) && n > 0) {
          replies = n;
          break;
        }
      }
      if (!replies) {
        const mm = text.match(/(\d+)\s*(?:条回应|条回复|回复|回应)/);
        if (mm?.[1]) replies = Number.parseInt(mm[1], 10);
      }
      const tm = text.match(/\d{1,2}-\d{1,2}\s+\d{1,2}:\d{2}/);
      if (tm) lastReply = tm[0];
    }

    out.push({
      topicId,
      url: `https://www.douban.com/group/topic/${topicId}/`,
      title,
      replies,
      lastReply,
    });
    if (out.length >= limit) break;
  }
  return out;
}

/** 当前页的小组 id */
export function currentGroupId(): string {
  const m = window.location.pathname.match(/^\/group\/(\d+)/);
  return m?.[1] ?? '';
}

/** 当前页的小组名 */
export function currentGroupName(): string {
  const el =
    document.querySelector('#group-info h1') ??
    document.querySelector('.group-item .title a') ??
    document.querySelector('h1');
  const text = (el?.textContent ?? '').trim();
  if (text) return text;
  return document.title.replace(/\s*\(豆瓣\)\s*$/, '').replace(/小组.*$/, '').trim() || '当前小组';
}

