/**
 * 豆瓣桌面版帖子 HTML 解析器（纯函数，可用于当前 DOM 也可用于 fetch 下来的分页 HTML）。
 *
 * 为什么用它而不单靠 rexxar JSON：
 *  1. 桌面 HTML 带着登录用户的真实点赞状态、收藏状态、ck 防跨站令牌与回复表单结构；
 *  2. 点赞/收藏/文字回帖只需带 ck 复用原页表单端点即可，不需要猜私有 POST 参数；
 *  3. 分页无缝加载时，直接对 fetch 来的下一页 HTML 调 parseCommentsFromDoc 即可拿到完全一致的数据。
 */

/** 主楼里的互动挂件（服务端只给壳，内容要登录态再拉） */
export interface PostEntity {
  type: 'question' | 'poll';
  id: string;
  /** 服务端已经给出的标题（题目 / 投票问题） */
  title: string;
}

export interface ParsedTopicPost {
  topicId: string;
  url: string;
  title: string;
  authorName: string;
  authorId: string;
  authorAvatar: string;
  createTime: string;
  ipLocation: string;
  contentHtml: string;
  images: string[];
  likeCount: number;
  isLiked: boolean;
  collectCount: number;
  isCollected: boolean;
  groupName: string;
  groupUrl: string;
  ck: string;
  replyAction: string;
  hasCaptcha: boolean;
  canReply: boolean;
  /** 页面本身已经带出验证码图时（未登录/风控），直接把图放进 App 内弹窗 */
  captchaImage: string;
  captchaId: string;
  /** 主楼里的填空答题 / 投票 */
  entities?: PostEntity[];
}

export interface ParsedTopicComment {
  cid: string;
  floor: number;
  authorName: string;
  authorId: string;
  authorAvatar: string;
  isOp: boolean;
  createdAt: string;
  ipLocation: string;
  contentHtml: string;
  images: string[];
  likes: number;
  isLiked: boolean;
  quoteAuthor: string;
  quoteText: string;
  /** 被引用楼层的 cid（豆瓣写在 data-ref-cid 上）——按它跳才认得「只发图没打字」的楼层 */
  quoteCid?: string;
  /** 豆瓣把这条折叠了（内容可能还在，只是默认收起） */
  isFolded?: boolean;
}

export interface ParsedTopicPage {
  post: ParsedTopicPost;
  comments: ParsedTopicComment[];
  currentPage: number;
  totalPages: number;
  /** 本页第一层楼的 start 偏移（0 / 100 / 200 …），缓存与上下翻页都靠它对齐 */
  pageStart: number;
  /** 每页层数（豆瓣小组楼默认 100） */
  pageSize: number;
  nextPageUrl: string | null;
  prevPageUrl: string | null;
}

/** 回复表单选择器：桌面版各时期类名不同，统一在一处收口 */
export const REPLY_FORM_SELECTOR =
  'form[name="comment_form"], #comment-form, #reply_form, form[action*="add_comment"], .comment-form form';

function readStartParam(url: string): number {
  try {
    return Math.max(0, Number.parseInt(new URL(url, 'https://www.douban.com/').searchParams.get('start') ?? '0', 10) || 0);
  } catch {
    return 0;
  }
}

function cleanText(s: string | null | undefined): string {
  return (s ?? '').replace(/\s+/g, ' ').trim();
}

/**
 * 图片地址白名单：
 *  - 页面渲染允许 http(s) 与 base64 内联位图；
 *  - 进图墙/灯箱/导出列表的只收 http(s)，避免 javascript:/data:text/html 被导出成可点击链接。
 */
function isSafeImageSrc(url: string): boolean {
  const u = (url || '').trim();
  return /^https?:\/\//i.test(u) || /^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(u);
}

function isHttpImageSrc(url: string): boolean {
  return /^https?:\/\//i.test((url || '').trim());
}

function extractUserId(href: string): string {
  const m = href.match(/\/people\/([^/?#]+)/);
  return m?.[1] ?? '';
}

function sanitizeRichHtml(
  el: Element | null,
  baseHref: string,
  opts: { stripEntities?: boolean } = {},
): { html: string; images: string[] } {
  if (!el) return { html: '', images: [] };
  const clone = el.cloneNode(true) as Element;
  // 填空/投票的壳由我们自己渲染（内容要另外拉接口），别把空壳留在正文里
  if (opts.stripEntities) {
    for (const node of Array.from(clone.querySelectorAll('[data-entity-type]'))) node.remove();
  }
  // 剔除脚本、广告、跳转 App 引流节点与一切内联事件属性
  for (const bad of Array.from(clone.querySelectorAll('script, style, iframe, [id^="dale_"], .open-in-app'))) {
    bad.remove();
  }
  for (const node of Array.from(clone.querySelectorAll('*'))) {
    for (const attr of Array.from(node.attributes)) {
      if (attr.name.toLowerCase().startsWith('on')) node.removeAttribute(attr.name);
    }
  }
  const images: string[] = [];
  for (const img of Array.from(clone.querySelectorAll('img'))) {
    const src =
      img.getAttribute('data-original-url') ||
      img.getAttribute('data-original') ||
      img.getAttribute('data-src') ||
      img.getAttribute('data-photo-url') ||
      img.getAttribute('src') ||
      '';
    if (!src) {
      img.remove();
      continue;
    }
    let abs = src;
    try {
      abs = new URL(src, baseHref).toString();
    } catch {
      /* 保留 */
    }
    if (!isSafeImageSrc(abs)) {
      img.remove();
      continue;
    }
    img.setAttribute('src', abs);
    img.setAttribute('data-da-img', abs);
    img.setAttribute('loading', 'lazy');
    img.setAttribute('decoding', 'async');
    img.removeAttribute('width');
    img.removeAttribute('height');
    img.removeAttribute('style');
    if (isHttpImageSrc(abs) && !/icon|emoji|smiley|emoticon/i.test(abs)) {
      images.push(abs);
    }
  }
  for (const a of Array.from(clone.querySelectorAll('a[href]'))) {
    const href = a.getAttribute('href') ?? '';
    if (/^(?:douban|javascript):/i.test(href.trim())) {
      a.removeAttribute('href');
      continue;
    }
    try {
      a.setAttribute('href', new URL(href, baseHref).toString());
    } catch {
      /* 保留 */
    }
  }
  return { html: clone.innerHTML, images };
}

/** 主楼里的互动挂件：question（填空答题）/ poll（投票） */
export function collectPostEntities(el: Element | null): PostEntity[] {
  if (!el) return [];
  const out: PostEntity[] = [];
  for (const node of Array.from(el.querySelectorAll('[data-entity-type]'))) {
    const type = (node.getAttribute('data-entity-type') || '').toLowerCase();
    if (type !== 'question' && type !== 'poll') continue;
    const id = node.getAttribute('data-id') || '';
    if (!id) continue;
    if (out.some((e) => e.id === id && e.type === type)) continue;
    const title = cleanText(node.querySelector('.question-title, .poll-title')?.textContent) || '';
    out.push({ type, id, title });
  }
  return out;
}

function parseIntSafe(text: string | null | undefined): number {
  const m = String(text ?? '').match(/(\d+)/);
  return m?.[1] ? Number.parseInt(m[1], 10) : 0;
}

export function parseCommentsFromDoc(
  doc: Document,
  pageStart = 0,
  opAuthorId = '',
  opAuthorName = '',
  baseHref = 'https://www.douban.com/',
): ParsedTopicComment[] {
  const items = Array.from(doc.querySelectorAll('#comments .comment-item, ul.topic-reply > li'));
  const out: ParsedTopicComment[] = [];

  items.forEach((li, idx) => {
    const cid = li.getAttribute('data-cid') || li.getAttribute('id') || '';
    const authorLink =
      li.querySelector<HTMLAnchorElement>('.reply-doc h4 a, .bg-img-green a') ??
      li.querySelector<HTMLAnchorElement>('.user-face a');
    const authorName = cleanText(authorLink?.textContent) || '匿名';
    const authorId = extractUserId(authorLink?.getAttribute('href') ?? '') || li.getAttribute('data-author-id') || '';
    const avatar = li.querySelector<HTMLImageElement>('.user-face img')?.getAttribute('src') ?? '';

    const timeEl = li.querySelector('.pubtime, .reply-doc h4 .pubtime, .bg-img-green .pubtime');
    const timeRaw = cleanText(timeEl?.textContent);
    const tm = timeRaw.match(/(\d{4}-\d{2}-\d{2}(?:\s+\d{2}:\d{2}(?::\d{2})?)?)\s*(.*)/);
    const createdAt = tm?.[1] ?? timeRaw;
    const ipLocation = cleanText(
      li.querySelector('.ip-location, .pubtime + span')?.textContent || (tm?.[2] ?? ''),
    ).replace(/^来自/, '').trim();

    const quoteBox = li.querySelector('.reply-quote');
    let quoteAuthor = '';
    let quoteText = '';
    let quoteCid = '';
    if (quoteBox) {
      quoteAuthor = cleanText(quoteBox.querySelector('.pubdate a, .all + span a')?.textContent);
      quoteText = cleanText(quoteBox.querySelector('.all, .short')?.textContent || quoteBox.textContent);
      // 引用块上有 data-ref-cid（实测：<div class="reply-quote-content" data-ref-cid="6873415866">）
      quoteCid = (quoteBox.querySelector('[data-ref-cid]')?.getAttribute('data-ref-cid') ?? '').trim();
      if (!quoteAuthor) {
        const authorId = quoteBox.querySelector('[data-author-id]')?.getAttribute('data-author-id') ?? '';
        const authorLink = authorId ? quoteBox.querySelector<HTMLAnchorElement>(`a[href*="/people/${authorId}"]`) : null;
        quoteAuthor = cleanText(authorLink?.textContent);
      }
    }

    const contentEl = li.querySelector('.reply-content, p.reply-content');
    const parsedContent = sanitizeRichHtml(contentEl, baseHref);
    let contentHtml = parsedContent.html;
    const images = [...parsedContent.images];

    // 豆瓣桌面端回复附图常放在 .reply-doc 下的兄弟节点（.cmt-img / .comment-photos），不在 .reply-content 里
    const seenImgs = new Set(images);
    const extraImgs: string[] = [];
    for (const img of Array.from(li.querySelectorAll('img'))) {
      if (
        img.closest('.user-face') ||
        img.closest('.reply-quote') ||
        img.closest('.operation_div') ||
        (contentEl && contentEl.contains(img))
      ) {
        continue;
      }
      const rawSrc =
        img.getAttribute('data-original-url') ||
        img.getAttribute('data-original') ||
        img.getAttribute('data-src') ||
        img.getAttribute('data-photo-url') ||
        img.getAttribute('src') ||
        '';
      if (!rawSrc || /icon|emoji|smiley|emoticon/i.test(rawSrc)) continue;
      let abs = rawSrc;
      try {
        abs = new URL(rawSrc, baseHref).toString();
      } catch {
        /* 保留 */
      }
      if (!isHttpImageSrc(abs)) continue;
      if (seenImgs.has(abs)) continue;
      seenImgs.add(abs);
      images.push(abs);
      extraImgs.push(abs);
    }
    if (extraImgs.length > 0) {
      const escapedImgs = extraImgs
        .map((u) => {
          const safe = u.replace(/"/g, '&quot;').replace(/</g, '&lt;');
          return `<img src="${safe}" data-da-img="${safe}" alt="" loading="lazy" />`;
        })
        .join('');
      contentHtml += `<div class="nu-cmt-imgs">${escapedImgs}</div>`;
    }

    const voteEl = li.querySelector('.comment-vote, .lnk-fav, a[data-cid].comment-vote');
    const likes = parseIntSafe(voteEl?.textContent);
    const isLiked = Boolean(
      voteEl?.classList.contains('voted') ||
        voteEl?.classList.contains('active') ||
        voteEl?.classList.contains('reacted') ||
        /已赞/.test(voteEl?.textContent ?? ''),
    );

    // 折叠标记：类名 / 折叠提示文案都认（豆瓣折叠后内容仍在，只是默认收起）
  const folded =
    /fold/i.test(li.className || '') ||
    /fold/i.test(li.getAttribute('class') || '') ||
    Boolean(li.querySelector('.folded-tip, .comment-folded, [class*="folded"]')) ||
    /(?:该回复已被折叠|已折叠|折叠)/.test(cleanText(li.querySelector('.folded-tip, .reply-content')?.textContent).slice(0, 40));

  const isOp = Boolean(
      li.querySelector('.topic-author-icon, .author-tag') ||
        (opAuthorId && authorId && opAuthorId === authorId) ||
        (!opAuthorId && opAuthorName && authorName === opAuthorName),
    );

    out.push({
      cid: cid || `f-${pageStart + idx + 1}`,
      floor: pageStart + idx + 1,
      authorName,
      authorId,
      authorAvatar: avatar,
      isOp,
      createdAt,
      ipLocation,
      contentHtml,
      images,
      likes,
      isLiked,
      quoteAuthor,
      quoteText,
      ...(quoteCid ? { quoteCid } : {}),
      ...(folded ? { isFolded: true } : {}),
    });
  });

  return out;
}

export interface TopicPagination {
  currentPage: number;
  totalPages: number;
  pageStart: number;
  pageSize: number;
  nextPageUrl: string | null;
  prevPageUrl: string | null;
}

/**
 * 只读分页信息：首屏解析与「上下翻页」时抓回来的每页 HTML 都用同一套逻辑，
 * 免得页码/每页层数在两处算出不同结果。
 */
export function readTopicPagination(doc: Document, currentUrl: string): TopicPagination {
  let start = 0;
  try {
    start = Math.max(0, Number.parseInt(new URL(currentUrl).searchParams.get('start') ?? '0', 10) || 0);
  } catch {
    start = 0;
  }

  const pag = doc.querySelector('.paginator');
  const currentPage = Math.max(1, Number.parseInt(cleanText(pag?.querySelector('.thispage')?.textContent), 10) || 1);
  let totalPages = currentPage;
  const attrTotal = Number.parseInt(pag?.querySelector('.thispage')?.getAttribute('data-total-page') ?? '', 10);
  if (attrTotal > totalPages) totalPages = attrTotal;
  if (pag) {
    for (const a of Array.from(pag.querySelectorAll('a'))) {
      const n = Number.parseInt(cleanText(a.textContent), 10);
      if (Number.isFinite(n) && n > totalPages) totalPages = n;
    }
  }
  const nextHref = pag?.querySelector<HTMLAnchorElement>('.next a[href]')?.getAttribute('href');
  const nextPageUrl = nextHref ? new URL(nextHref, currentUrl).toString() : null;
  const prevHref = pag?.querySelector<HTMLAnchorElement>('.prev a[href]')?.getAttribute('href');
  const prevPageUrl = prevHref ? new URL(prevHref, currentUrl).toString() : null;

  // 每页层数：优先用后页/前页链接的 start 差推断，推不出来就按豆瓣默认 100 层
  let pageSize = 0;
  if (nextPageUrl) pageSize = readStartParam(nextPageUrl) - start;
  if (pageSize <= 0 && prevPageUrl) pageSize = start - readStartParam(prevPageUrl);
  if (pageSize <= 0) pageSize = 100;

  return { currentPage, totalPages, pageStart: start, pageSize, nextPageUrl, prevPageUrl };
}

/**
 * 读取豆瓣防跨站令牌 ck（多路兜底）。
 *
 * 正常帖子有回复表单 `<input name="ck">`，但「管理员关闭回复」的帖子会被豆瓣移除回复表单，
 * 仅查 `input[name="ck"]` 会得到空串，导致楼层点赞/主楼赞/收藏走接口时缺 ck 失败。
 * 顺序：表单隐藏域 → `doc.cookie`（兼容带双引号的 `ck="xxxx"`）→ 页面带 `ck=` 的链接（如退出链接）→ URL 参数。
 */
export function readDoubanCk(doc?: Document | null, currentUrl = ''): string {
  const d = doc ?? (typeof document !== 'undefined' ? document : null);
  const fromForm = d
    ?.querySelector<HTMLInputElement>(
      'form[name="comment_form"] input[name="ck"], form[action*="add_comment"] input[name="ck"], input[name="ck"]',
    )
    ?.value?.trim();
  if (fromForm) return fromForm;

  const cookieStr = (() => {
    try {
      if (d?.cookie) return d.cookie;
      if (typeof document !== 'undefined' && document.cookie) return document.cookie;
    } catch {
      /* ignore */
    }
    return '';
  })();
  if (cookieStr) {
    const cm = /(?:^|;\s*)ck=(?:"([^"]+)"|'([^']+)'|([^;\s]+))/.exec(cookieStr);
    const fromCookie = (cm?.[1] || cm?.[2] || cm?.[3] || '').trim();
    if (fromCookie) return fromCookie;
  }

  if (d) {
    for (const a of Array.from(d.querySelectorAll<HTMLAnchorElement>('a[href*="ck="]'))) {
      const href = a.getAttribute('href') ?? '';
      const lm = /[?&]ck=([^&#]+)/.exec(href);
      if (lm?.[1]) {
        try {
          const decoded = decodeURIComponent(lm[1]).trim();
          if (decoded) return decoded;
        } catch {
          const trimmed = lm[1].trim();
          if (trimmed) return trimmed;
        }
      }
    }
  }

  const rawUrl = currentUrl || (typeof location !== 'undefined' ? location.href : '');
  if (rawUrl) {
    try {
      return (new URL(rawUrl).searchParams.get('ck') ?? '').trim();
    } catch {
      /* ignore */
    }
  }
  return '';
}

export function parseTopicFromDoc(doc: Document, currentUrl: string): ParsedTopicPage | null {
  const topicMatch = currentUrl.match(/\/group\/topic\/(\d+)/);
  const topicId = topicMatch?.[1] ?? '';
  if (!topicId) return null;

  const title = cleanText(doc.querySelector('#content > h1, .topic-content h1, h1')?.textContent) || '豆瓣话题';
  const topicDoc = doc.querySelector('.topic-doc, .topic-content');
  const authorEl =
    topicDoc?.querySelector<HTMLAnchorElement>('h3 .from a, .from a') ??
    doc.querySelector<HTMLAnchorElement>('.topic-content .user-face a');
  const authorName = cleanText(authorEl?.textContent) || '楼主';
  const authorId = extractUserId(authorEl?.getAttribute('href') ?? '');
  const authorAvatar = doc.querySelector<HTMLImageElement>('.topic-content .user-face img')?.getAttribute('src') ?? '';

  const timeMeta = cleanText(topicDoc?.querySelector('.create-time, .color-green, h3')?.textContent);
  const tm = timeMeta.match(/(\d{4}-\d{2}-\d{2}(?:\s+\d{2}:\d{2}(?::\d{2})?)?)\s*([\u4e00-\u9fa5A-Za-z]+)?/);
  const createTime = tm?.[1] ?? '';
  const ipLocation = tm?.[2] ?? '';

  const richEl = doc.querySelector('.topic-richtext, .topic-content .topic-doc .topic-richtext, #link-report .topic-content');
  const entities = collectPostEntities(richEl);
  const { html: contentHtml, images } = sanitizeRichHtml(richEl, currentUrl, { stripEntities: true });

  const likeBtn = doc.querySelector('.action-react .react-btn, .topic-opt .lnk-like, a[data-type="like"]');
  const likeCount = parseIntSafe(likeBtn?.querySelector('.react-num, .num')?.textContent || likeBtn?.textContent);
  const isLiked = Boolean(likeBtn?.classList.contains('active') || likeBtn?.classList.contains('reacted') || /已赞/.test(likeBtn?.textContent ?? ''));

  const favBtn = doc.querySelector('.fav-add, .action-collect .collect-btn, .lnk-fav');
  const collectCount = parseIntSafe(favBtn?.querySelector('.fav-num, .num')?.textContent || favBtn?.textContent);
  const isCollected = Boolean(favBtn?.classList.contains('active') || /已收藏/.test(favBtn?.textContent ?? ''));

  // 所属小组链接
  let groupName = '';
  let groupUrl = '';
  for (const a of Array.from(doc.querySelectorAll<HTMLAnchorElement>('.aside .group-item .title a, #group-info a, .aside a[href*="/group/"]'))) {
    const href = a.getAttribute('href') ?? '';
    if (/\/group\/(?!topic|search|mine|explore)[a-zA-Z0-9_-]+/.test(href)) {
      try {
        groupUrl = new URL(href, currentUrl).toString();
      } catch {
        groupUrl = href;
      }
      groupName = cleanText(a.textContent);
      break;
    }
  }

  const replyForm = doc.querySelector<HTMLFormElement>(REPLY_FORM_SELECTOR);
  const ck = readDoubanCk(doc, currentUrl);
  const replyAction = replyForm?.getAttribute('action')
    ? new URL(replyForm.getAttribute('action')!, currentUrl).toString()
    : `https://www.douban.com/group/topic/${topicId}/add_comment`;
  const captchaImg = doc.querySelector<HTMLImageElement>('#captcha_image, img[name="captcha_image"], .captcha_block img');
  const captchaIdInput = doc.querySelector<HTMLInputElement>('input[name="captcha-id"]');
  const captchaImage = captchaImg
    ? new URL(captchaImg.getAttribute('src') ?? '', currentUrl).toString()
    : '';
  const captchaId = captchaIdInput?.value ?? '';
  const hasCaptcha = Boolean(captchaImage || doc.querySelector('#captcha_image, img[src*="captcha"], .captcha_block'));
  const canReply = Boolean(replyForm);

  let start = 0;
  try {
    start = Math.max(0, Number.parseInt(new URL(currentUrl).searchParams.get('start') ?? '0', 10) || 0);
  } catch {
    start = 0;
  }

  const comments = parseCommentsFromDoc(doc, start, authorId, authorName, currentUrl);
  const pagination = readTopicPagination(doc, currentUrl);
  const { currentPage, totalPages, nextPageUrl, prevPageUrl } = pagination;
  const normalizedPageSize = pagination.pageSize;

  return {
    post: {
      topicId,
      url: currentUrl,
      title,
      authorName,
      authorId,
      authorAvatar,
      createTime,
      ipLocation,
      contentHtml,
      images,
      likeCount,
      isLiked,
      collectCount,
      isCollected,
      groupName,
      groupUrl,
      ck,
      replyAction,
      hasCaptcha,
      canReply,
      captchaImage,
      captchaId,
      entities,
    },
    comments,
    currentPage,
    totalPages,
    pageStart: start,
    pageSize: normalizedPageSize,
    nextPageUrl,
    prevPageUrl,
  };
}
