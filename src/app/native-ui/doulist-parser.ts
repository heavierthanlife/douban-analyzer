/**
 * 豆列内页解析（实测 2026-12，登录态 /doulist/<id>/）：
 *
 *   #doulist-info.mod
 *     .doulist-cover > img                         封面
 *     .hd > a.avatar > img                         作者头像
 *     .hd .meta：「来自: <a>作者 (城市)</a> <span class=time>2024-04-03 14:52:52创建  2026-12-13 23:53:31更新</span>」
 *
 *   .doulist-note（每条）
 *     .doulist-add-btn > a[data-id][data-url][data-title][data-link]   「添加到豆列」
 *     .source 「来自：豆瓣小组」
 *     .meta > a                                     作者
 *     .title > a[href=/group/topic/<id>/]           标题
 *     .pic > .pic-wrap > a > img                    缩略图
 *     .abstract                                     摘要
 *
 * 只读解析：管理（修改/添加内容/推荐）一律交给原网页，不在这里重写。
 */

export interface DoulistItem {
  /** 能拿到帖子 id 就带上，跳楼更快；拿不到用 url 兜底 */
  topicId?: string;
  title: string;
  url: string;
  /** 「来自：豆瓣小组」这种来源文案 */
  source?: string;
  authorName?: string;
  authorId?: string;
  /** 摘要（可能很长，渲染时再折叠） */
  abstract?: string;
  cover?: string;
}

export interface DoulistDetail {
  id: string;
  title: string;
  /** 豆列自己的页面地址 */
  url: string;
  cover?: string;
  authorName?: string;
  authorId?: string;
  authorAvatar?: string;
  /** 「2024-04-03 14:52:52创建」 */
  createdText?: string;
  /** 「2026-12-13 23:53:31更新」 */
  updatedText?: string;
  /** 「全部(3)」里的总数；解析不出就用 items.length */
  total: number;
  items: DoulistItem[];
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

function isDoulistDetailPath(path: string): boolean {
  return /^\/doulist\/\d+\/?$/.test(path);
}

/** 当前地址是不是「某个豆列的内页」（不是 /doulist/ 广场，也不是「我的豆列」列表） */
export function isDoulistDetailUrl(url: string): boolean {
  try {
    const u = new URL(url, 'https://www.douban.com/');
    if (!/(?:^|\.)douban\.com$/i.test(u.hostname)) return false;
    return isDoulistDetailPath(u.pathname);
  } catch {
    return false;
  }
}

export function parseDoulistDetail(
  doc: Document,
  baseUrl = 'https://www.douban.com/doulist/0/',
): DoulistDetail | null {
  const info = doc.querySelector('#doulist-info, .doulist-info-mod, .article > .mod');
  const notes = Array.from(doc.querySelectorAll('.doulist-note, .doulist-item'));
  if (!info && notes.length === 0) return null;

  const id = /\/doulist\/(\d+)/.exec(baseUrl)?.[1] ?? '0';
  const title =
    text(doc.querySelector('#doulist-info .title, .doulist-info h1, h1')) ||
    (doc.title || '').replace(/\s*-\s*豆瓣.*$/, '').trim();
  // 封面：优先 .doulist-cover 里的 img（.doulist-cover 本身是 div，没有 src）
  const coverSrc =
    info?.querySelector<HTMLImageElement>('.doulist-cover img')?.getAttribute('src') ??
    doc.querySelector<HTMLImageElement>('.doulist-cover img')?.getAttribute('src') ??
    '';
  const cover = abs(coverSrc, baseUrl);
  // 作者名在 .hd .meta 的链接里；a.avatar 只有图没有文字，必须分开查（选择器列表按文档顺序返回）
  const authorLink =
    info?.querySelector<HTMLAnchorElement>('.hd .meta a[href*="/people/"]') ??
    info?.querySelector<HTMLAnchorElement>('a.avatar[href*="/people/"]');
  const authorId = /\/people\/([^/?#]+)/.exec(authorLink?.getAttribute('href') ?? '')?.[1] ?? '';
  const authorName = text(authorLink) || '';
  const authorAvatar = abs(
    info?.querySelector<HTMLImageElement>('a.avatar img, .hd img')?.getAttribute('src') ?? '',
    baseUrl,
  );
  const timeText = text(info?.querySelector('.hd .time'));
  const createdText = /(\d{4}-\d{2}-\d{2}(?:\s+\d{2}:\d{2}(?::\d{2})?)?)\s*创建/.exec(timeText)?.[1] ?? '';
  const updatedText = /(\d{4}-\d{2}-\d{2}(?:\s+\d{2}:\d{2}(?::\d{2})?)?)\s*更新/.exec(timeText)?.[1] ?? '';
  const totalFromFilter = Number(/(?:全部|图文)\s*[(（]\s*(\d+)\s*[)）]/.exec(text(doc.body))?.[1] ?? 0);

  const items: DoulistItem[] = [];
  const seen = new Set<string>();
  for (const note of notes) {
    const titleLink =
      note.querySelector<HTMLAnchorElement>('.title a[href]') ??
      note.querySelector<HTMLAnchorElement>('a[href*="/group/topic/"], a[href]');
    const url = abs(titleLink?.getAttribute('href'), baseUrl);
    const name = text(titleLink) || text(note.querySelector('.title'));
    if (!url || !name || seen.has(url)) continue;
    seen.add(url);

    const topicId = /\/group\/topic\/(\d+)/.exec(url)?.[1] ?? '';
    const noteAuthor = note.querySelector<HTMLAnchorElement>('.meta a[href*="/people/"]');
    const source = text(note.querySelector('.source')).replace(/^来自[:：]\s*/, '');
    const abstract = text(note.querySelector('.abstract'));
    const itemCover = abs(
      note.querySelector<HTMLImageElement>('.pic img, .pic-wrap img')?.getAttribute('src') ?? '',
      baseUrl,
    );

    items.push({
      title: name.slice(0, 80),
      url,
      ...(topicId ? { topicId } : {}),
      ...(source ? { source } : {}),
      ...(text(noteAuthor) ? { authorName: text(noteAuthor) } : {}),
      ...(/\/people\/([^/?#]+)/.exec(noteAuthor?.getAttribute('href') ?? '')?.[1]
        ? { authorId: /\/people\/([^/?#]+)/.exec(noteAuthor!.getAttribute('href') ?? '')![1]! }
        : {}),
      ...(abstract ? { abstract: abstract.slice(0, 400) } : {}),
      ...(itemCover ? { cover: itemCover } : {}),
    });
  }

  if (!title && items.length === 0) return null;
  return {
    id,
    title: title || '豆列',
    url: baseUrl,
    total: totalFromFilter > 0 ? totalFromFilter : items.length,
    items,
    ...(cover ? { cover } : {}),
    ...(authorName ? { authorName } : {}),
    ...(authorId ? { authorId } : {}),
    ...(authorAvatar ? { authorAvatar } : {}),
    ...(createdText ? { createdText } : {}),
    ...(updatedText ? { updatedText } : {}),
  };
}
