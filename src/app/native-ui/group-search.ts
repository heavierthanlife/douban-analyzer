/**
 * 按名字搜小组：豆瓣自带的搜索页 `/group/search?cat=1019&q=…`。
 *
 * 结果是普通 HTML（登录态下才完整），每个组在页面里是一块：
 *   <div class="pic"><a class="nbg" href="/group/728481/" title="组名"><img …></a></div>
 *   <div class="title"><h3><a href="/group/728481/">组名</a></h3></div>
 * 人数在相邻的文字里（「12345人」）。这里只取我们需要的字段。
 */

export interface GroupSearchHit {
  groupId: string;
  name: string;
  icon: string;
  membersText: string;
  url: string;
}

/** 从一段搜索页 HTML 里抽结果（纯函数，方便测） */
export function parseGroupSearch(html: string, baseUrl = 'https://www.douban.com/'): GroupSearchHit[] {
  const Ctor =
    (globalThis as unknown as { DOMParser?: typeof DOMParser }).DOMParser ??
    (globalThis as unknown as { window?: { DOMParser?: typeof DOMParser } }).window?.DOMParser;
  if (!Ctor) return [];
  const doc = new Ctor().parseFromString(html, 'text/html');
  const out: GroupSearchHit[] = [];
  const seen = new Set<string>();

  const blocks = Array.from(doc.querySelectorAll('a.nbg[href*="/group/"]'));
  for (const anchor of blocks) {
    const href = anchor.getAttribute('href') ?? '';
    const m = /\/group\/(\d+)/.exec(href);
    if (!m?.[1] || seen.has(m[1])) continue;
    const groupId = m[1];
    // 结果块：优先 li/tr；否则往上找「同时包含图标和标题链接」的那一层
    let row: Element | null = anchor.closest('li, tr');
    if (!row) {
      let cur: Element | null = anchor.parentElement;
      while (cur && !cur.querySelector('.title a[href*="/group/"]')) cur = cur.parentElement;
      row = cur ?? anchor.parentElement;
    }
    const titleLink = row?.querySelector<HTMLAnchorElement>('.title a[href*="/group/"], h3 a[href*="/group/"]');
    const name =
      (anchor.getAttribute('title') ?? '').trim() ||
      (titleLink?.textContent ?? '').trim() ||
      (anchor.querySelector('img')?.getAttribute('alt') ?? '').trim();
    if (!name) continue;
    const icon =
      anchor.querySelector('img')?.getAttribute('src') ??
      anchor.querySelector('img')?.getAttribute('data-src') ??
      '';
    const text = (row?.textContent ?? '').replace(/\s+/g, ' ');
    const members = /(\d[\d,]*)\s*人/.exec(text)?.[1] ?? '';
    let url = `https://www.douban.com/group/${groupId}/`;
    try {
      url = new URL(href, baseUrl).toString();
    } catch {
      /* 保留默认 */
    }
    seen.add(groupId);
    out.push({ groupId, name, icon, membersText: members ? `${members} 人` : '', url });
  }
  return out;
}

/** 真正发请求搜一把 */
export async function searchGroups(keyword: string): Promise<GroupSearchHit[]> {
  const q = (keyword ?? '').trim();
  if (!q) return [];
  const url = `https://www.douban.com/group/search?cat=1019&q=${encodeURIComponent(q)}`;
  const resp = await fetch(url, { credentials: 'include' });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return parseGroupSearch(await resp.text()).slice(0, 12);
}
