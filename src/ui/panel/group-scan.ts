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

/** 豆瓣 /group/<slug>/ 下不是具体小组的保留子路由 */
const RESERVED_GROUP_PATHS = new Set([
  'topic',
  'search',
  'mine',
  'explore',
  'people',
  'all',
  'new_topic',
  'invitation',
  'join',
  'about',
  'manage',
  'rec',
  'rss',
]);

/**
 * 判断 URL 是否是一个豆瓣小组主页/讨论列表页（兼容数字 ID 和字母个性域名）。
 * 注意排除 /group/topic/、/group/search、/group/mine 等保留路由。
 */
export function matchGroupSlug(urlOrPath: string): string {
  let pathname = urlOrPath;
  try {
    if (/^https?:\/\//i.test(urlOrPath)) pathname = new URL(urlOrPath).pathname;
  } catch {
    /* 按原始串匹配 */
  }
  const m = pathname.match(/^\/group\/([a-zA-Z0-9_-]+)(?:\/(?:discussion)?)?(?:\/|$)/);
  const slug = m?.[1] ?? '';
  if (!slug || RESERVED_GROUP_PATHS.has(slug.toLowerCase())) return '';
  return slug;
}

/**
 * 当前页的小组 id：
 *  - 数字 URL（/group/728481/）直接返回 728481
 *  - 个性域名 URL（/group/blabla/）优先从 DOM 提取真实数字 ID（供 rexxar 接口和词典共用），
 *    拿不到数字 ID 时退回 slug 本身（仍可挂载面板并通过 DOM 抓帖、按 slug 存词典）
 */
export function currentGroupId(doc: Document = document, pathname: string = window.location.pathname): string {
  const numeric = pathname.match(/^\/group\/(\d+)/);
  if (numeric?.[1]) return numeric[1];

  const slug = matchGroupSlug(pathname);
  if (!slug) return '';

  // 个性域名小组页常在 meta / 链接 / 属性里带着真实数字 group_id
  const mobileAgent = doc.querySelector('meta[name="mobile-agent"]')?.getAttribute('content') ?? '';
  const ma = mobileAgent.match(/\/group\/(\d+)/);
  if (ma?.[1]) return ma[1];

  const alt = doc.querySelector('link[rel="alternate"]')?.getAttribute('href') ?? '';
  const altMatch = alt.match(/\/group\/(\d+)/);
  if (altMatch?.[1]) return altMatch[1];

  const gidAttr = doc.querySelector('[data-gid], [data-group-id]');
  const attrVal = gidAttr?.getAttribute('data-gid') ?? gidAttr?.getAttribute('data-group-id') ?? '';
  if (/^\d+$/.test(attrVal)) return attrVal;

  const groupLinks = doc.querySelectorAll<HTMLAnchorElement>('a[href*="/group/"]');
  for (const a of Array.from(groupLinks)) {
    const href = a.getAttribute('href') ?? '';
    const gm = href.match(/\/group\/(\d+)(?:\/(?:discussion|join|members|new_topic|search))?(?:\/|$|\?)/);
    if (gm?.[1]) return gm[1];
  }

  return slug;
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

/**
 * 在帖子详情页 DOM 里查找所属小组（供 topic:group 兜底，免得被导航栏第一个 /group/ 误导）。
 *
 * 优先级：
 *  1. 帖子侧边栏/小组名片区里的数字 ID 小组链接（如 /group/728481/）
 *  2. 页面头部的 mobile-agent / alternate 链接里的数字 ID
 *  3. 遍历全页所有 a[href*="/group/"]，用 matchGroupSlug 过滤掉 /group/、/group/mine 等非具体组链接
 */
export function findGroupFromTopicDom(
  doc: Document = document,
): { groupId: string; groupName: string } | null {
  const prioritySelectors = [
    '.aside .group-item .title a[href*="/group/"]',
    '#group-info a[href*="/group/"]',
    '.group-info a[href*="/group/"]',
    '.aside a[href*="/group/"]',
    '.crumb a[href*="/group/"]',
    'a[href*="/group/"]',
  ];

  let fallbackSlug: { groupId: string; groupName: string } | null = null;
  const seen = new Set<Element>();

  for (const sel of prioritySelectors) {
    for (const a of Array.from(doc.querySelectorAll<HTMLAnchorElement>(sel))) {
      if (seen.has(a)) continue;
      seen.add(a);
      if (a.closest('#douban-ai-analyzer-host')) continue;
      const rawHref = a.getAttribute('href') ?? a.href ?? '';
      const slug = matchGroupSlug(rawHref);
      if (!slug) continue;
      const text = (a.textContent ?? '').replace(/^(?:来自：?|小组：?)/, '').trim();
      if (/^\d+$/.test(slug)) {
        return { groupId: slug, groupName: text };
      }
      if (!fallbackSlug) {
        fallbackSlug = { groupId: slug, groupName: text };
      }
    }
  }

  return fallbackSlug;
}

