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

/** 把日期时间文本规范化为 YYYY-MM-DD；不是合法日期则返回空字符串 */
export function normalizePostDate(raw?: string): string {
  const m = String(raw ?? '').match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return '';
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return '';
  return `${m[1]}-${m[2]}-${m[3]}`;
}

/** 从帖子详情页 DOM 里读取楼主开楼日期（YYYY-MM-DD），只看主楼区域、不碰回复区 */
export function extractTopicPostDate(doc: Document = document): string {
  const inComments = (el: Element): boolean =>
    Boolean(el.closest('#comments, .topic-reply, .comment-item, .comment-list, #douban-ai-analyzer-host'));
  const matchDateTime = (text: string): string => {
    const m = text.match(/(\d{4}-\d{2}-\d{2})\s+\d{2}:\d{2}/);
    return m?.[1] ? normalizePostDate(m[1]) : '';
  };

  // 1) 豆瓣常见主楼时间节点（经典桌面版 .topic-doc .create-time / 移动版 time）
  const timeSelectors = [
    '.topic-doc .create-time',
    '.topic-doc .color-green',
    '.topic-doc time',
    '.topic-content .create-time',
    '.topic-meta time',
    '.topic-meta .timestamp',
    '.note-header .pubtime',
    'article header time',
  ];
  for (const sel of timeSelectors) {
    const el = doc.querySelector(sel);
    if (!el || inComments(el)) continue;
    const raw = el.getAttribute('datetime') || el.textContent || '';
    const got = matchDateTime(raw) || normalizePostDate(raw);
    if (got) return got;
  }

  // 2) 主楼元信息块（常见结构：作者名下一行 "2026-12-02 09:37:51 云南"）
  const metaSelectors = [
    '.topic-doc h3',
    '.topic-doc',
    '.topic-meta',
    '.topic-header',
    '.author-info',
    '.note-header',
  ];
  for (const sel of metaSelectors) {
    const el = doc.querySelector(sel);
    if (!el || inComments(el)) continue;
    const got = matchDateTime(el.textContent ?? '');
    if (got) return got;
  }

  // 3) 页面 meta 标签
  for (const sel of ['meta[property="article:published_time"]', 'meta[name="pubdate"]', 'meta[itemprop="datePublished"]']) {
    const content = doc.querySelector(sel)?.getAttribute('content');
    const got = normalizePostDate(content ?? '');
    if (got) return got;
  }

  // 4) 兜底：从帖子大标题 h1 紧邻的下方兄弟节点找 "YYYY-MM-DD HH:MM"（适配新版/移动端改版类名）
  const h1 = doc.querySelector('h1');
  if (h1 && !inComments(h1)) {
    let cur: Element | null = h1.nextElementSibling;
    for (let i = 0; i < 4 && cur; i += 1, cur = cur.nextElementSibling) {
      if (inComments(cur)) break;
      const got = matchDateTime(cur.textContent ?? '');
      if (got) return got;
    }
    const parentText = h1.parentElement?.textContent ?? '';
    const got = matchDateTime(parentText);
    if (got) return got;
  }

  return '';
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

