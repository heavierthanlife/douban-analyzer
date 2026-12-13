/**
 * 「我的小组」目录页解析、访问频率统计与手动置顶排序。
 *
 * 规则：
 *  1. 置顶小组永远排最前（按置顶顺序），支持手动置顶/取消任意多个小组。
 *  2. 尚未产生访问频率记录且用户没手动改过置顶时，默认将「我离不开音综」置顶。
 *  3. 其余小组按「进入次数降序 → 最近访问时间降序 → 原列表顺序」排列。
 */

export interface DirectoryGroup {
  groupId: string;
  name: string;
  url: string;
  icon: string;
  membersText: string;
}

export interface GroupVisitRecord {
  count: number;
  lastVisitedAt: number;
  name?: string;
  icon?: string;
  url?: string;
}

export interface GroupDirectoryMeta {
  visits: Record<string, GroupVisitRecord>;
  pinnedIds: string[];
  pinnedInitialized?: boolean;
  cachedGroups?: DirectoryGroup[];
  /** 手动添加的小组（可以删除；来自 /joins 的已加入小组不在这里） */
  customGroups?: DirectoryGroup[];
  /** 自定义组的手动顺序（groupId 数组，拖动排序写这里） */
  customOrder?: string[];
}

export interface SortedDirectoryGroup extends DirectoryGroup {
  pinned: boolean;
  visitCount: number;
  lastVisitedAt: number;
}

export const DEFAULT_YINZONG_GROUP_ID = '728481';
export const DEFAULT_YINZONG_GROUP: DirectoryGroup = {
  groupId: DEFAULT_YINZONG_GROUP_ID,
  name: '我离不开音综',
  url: `https://www.douban.com/group/${DEFAULT_YINZONG_GROUP_ID}/`,
  icon: '',
  membersText: '',
};

const STORAGE_KEY = 'groupDirectoryMeta';
const RESERVED_SEGMENTS = new Set(['topic', 'mine', 'explore', 'search', 'people', 'all']);

export function emptyDirectoryMeta(): GroupDirectoryMeta {
  return { visits: {}, pinnedIds: [], pinnedInitialized: false };
}

function normalizeCachedGroups(raw: unknown): DirectoryGroup[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: DirectoryGroup[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const groupId = typeof obj['groupId'] === 'string' ? obj['groupId'].trim() : '';
    const name = typeof obj['name'] === 'string' ? obj['name'].trim() : '';
    if (!groupId || !name || seen.has(groupId)) continue;
    seen.add(groupId);
    out.push({
      groupId,
      name,
      url: typeof obj['url'] === 'string' && obj['url'] ? obj['url'] : `https://www.douban.com/group/${groupId}/`,
      icon: typeof obj['icon'] === 'string' ? obj['icon'] : '',
      membersText: typeof obj['membersText'] === 'string' ? obj['membersText'] : '',
    });
  }
  return out.length > 0 ? out : undefined;
}

export function normalizeDirectoryMeta(raw: unknown): GroupDirectoryMeta {
  if (!raw || typeof raw !== 'object') return emptyDirectoryMeta();
  const obj = raw as Record<string, unknown>;
  const visits: Record<string, GroupVisitRecord> = {};
  if (obj['visits'] && typeof obj['visits'] === 'object') {
    for (const [gid, rec] of Object.entries(obj['visits'] as Record<string, unknown>)) {
      if (!gid || !rec || typeof rec !== 'object') continue;
      const r = rec as Record<string, unknown>;
      const count = Math.max(0, Number(r['count']) || 0);
      const lastVisitedAt = Math.max(0, Number(r['lastVisitedAt']) || 0);
      visits[gid] = {
        count,
        lastVisitedAt,
        ...(typeof r['name'] === 'string' && r['name'] ? { name: r['name'] } : {}),
        ...(typeof r['icon'] === 'string' && r['icon'] ? { icon: r['icon'] } : {}),
        ...(typeof r['url'] === 'string' && r['url'] ? { url: r['url'] } : {}),
      };
    }
  }
  const pinnedIds = Array.isArray(obj['pinnedIds'])
    ? [...new Set(obj['pinnedIds'].map(String).filter(Boolean))]
    : [];
  const cachedGroups = normalizeCachedGroups(obj['cachedGroups']);
  const customGroups = normalizeCachedGroups(obj['customGroups']);
  const customOrder = Array.isArray(obj['customOrder'])
    ? [...new Set(obj['customOrder'].map(String).filter(Boolean))]
    : [];
  return {
    visits,
    pinnedIds,
    pinnedInitialized: Boolean(obj['pinnedInitialized']),
    ...(cachedGroups ? { cachedGroups } : {}),
    ...(customGroups ? { customGroups } : {}),
    ...(customOrder.length > 0 ? { customOrder } : {}),
  };
}

export function isGroupDirectoryUrl(url: string): boolean {
  try {
    const path = new URL(url).pathname;
    return /^\/group\/(?:mine\/?|people\/[^/]+(?:\/joins)?\/?)?$/i.test(path);
  } catch {
    return false;
  }
}

export function isGroupJoinsUrl(url: string): boolean {
  try {
    const path = new URL(url).pathname;
    return /^\/group\/people\/[^/]+\/joins\/?$/i.test(path);
  } catch {
    return false;
  }
}

/**
 * 从当前豆瓣小组文档（/group/、/group/mine、/group/people/<id>/）推导完整的「加入的小组 (/joins)」列表地址。
 * 只在导航栏/侧栏/主栏非帖子表区查找，绝不误抓 table.olt 里的发帖者主页。
 */
export function findJoinsUrlFromDoc(doc: Document, baseUrl: string): string | null {
  try {
    const parsed = new URL(baseUrl);
    if (/^\/group\/people\/([^/]+)\/joins\/?$/i.test(parsed.pathname)) {
      parsed.hash = '';
      return parsed.toString();
    }
  } catch {
    /* ignore */
  }

  for (const a of Array.from(doc.querySelectorAll<HTMLAnchorElement>('a[href*="/joins"]'))) {
    if (a.closest('table.olt') || a.closest('.paginator')) continue;
    const href = a.getAttribute('href') ?? '';
    if (!href) continue;
    try {
      const u = new URL(href, baseUrl);
      if (/^\/group\/people\/[^/]+\/joins\/?$/i.test(u.pathname)) {
        u.hash = '';
        return u.toString();
      }
    } catch {
      /* ignore */
    }
  }

  const peopleFromUrl = /\/group\/people\/([^/?#]+)/i.exec(baseUrl)?.[1];
  if (peopleFromUrl && peopleFromUrl.toLowerCase() !== 'mine') {
    try {
      return new URL(`/group/people/${peopleFromUrl}/joins`, baseUrl).toString();
    } catch {
      /* ignore */
    }
  }

  for (const a of Array.from(
    doc.querySelectorAll<HTMLAnchorElement>(
      '#db-nav-group a[href*="/group/people/"], .aside a[href*="/group/people/"], #content a[href*="/group/people/"]',
    ),
  )) {
    if (a.closest('table.olt') || a.closest('.topic-list')) continue;
    const href = a.getAttribute('href') ?? '';
    try {
      const u = new URL(href, baseUrl);
      const m = /^\/group\/people\/([^/]+)(?:\/|$)/i.exec(u.pathname);
      if (m?.[1] && m[1].toLowerCase() !== 'mine') {
        return new URL(`/group/people/${m[1]}/joins`, baseUrl).toString();
      }
    } catch {
      /* ignore */
    }
  }

  for (const a of Array.from(
    doc.querySelectorAll<HTMLAnchorElement>('#db-global-nav .nav-user-account a[href*="/people/"]'),
  )) {
    const href = a.getAttribute('href') ?? '';
    try {
      const u = new URL(href, baseUrl);
      const m = /^\/people\/([^/]+)(?:\/|$)/i.exec(u.pathname);
      if (m?.[1] && m[1].toLowerCase() !== 'mine') {
        return new URL(`/group/people/${m[1]}/joins`, baseUrl).toString();
      }
    } catch {
      /* ignore */
    }
  }

  return null;
}

export function extractGroupIdFromUrl(url: string): string {
  const m = /\/group\/([^/?#]+)/i.exec(url);
  const seg = m?.[1] ?? '';
  if (!seg || RESERVED_SEGMENTS.has(seg.toLowerCase())) return '';
  return seg;
}

export function parseJoinedGroupsFromDoc(doc: Document, baseUrl: string): DirectoryGroup[] {
  const out: DirectoryGroup[] = [];
  const seen = new Set<string>();

  const pushGroup = (rawUrl: string, name: string, icon = '', membersText = ''): void => {
    let absUrl = rawUrl;
    try {
      absUrl = new URL(rawUrl, baseUrl).toString();
    } catch {
      /* keep raw */
    }
    try {
      const path = new URL(absUrl).pathname;
      if (/\/group\/(?:topic|people|search|mine|explore|all)\b/i.test(path)) return;
    } catch {
      /* ignore */
    }
    const gid = extractGroupIdFromUrl(absUrl);
    const cleanName = name.replace(/\s+/g, ' ').trim();
    if (!gid || !cleanName || seen.has(gid)) return;
    seen.add(gid);
    out.push({
      groupId: gid,
      name: cleanName,
      url: `https://www.douban.com/group/${gid}/`,
      icon,
      membersText: membersText.replace(/[()（）\s]/g, '').trim(),
    });
  };

  // 1. /group/mine 与 /group/people/<id>/joins 标准结构（优先主栏 #content，避免混入侧栏推荐组）
  const cardSelector = '.group-list li, .group-cards .group-card, .obss dl.ob, dl.ob';
  const contentEl = doc.querySelector('#content');
  const contentItems = contentEl ? Array.from(contentEl.querySelectorAll<HTMLElement>(cardSelector)) : [];
  const items = contentItems.length > 0 ? contentItems : Array.from(doc.querySelectorAll<HTMLElement>(cardSelector));

  for (const item of items) {
    const link =
      item.querySelector<HTMLAnchorElement>('.title a[href*="/group/"], a.title[href*="/group/"], dd a[href*="/group/"]') ??
      Array.from(item.querySelectorAll<HTMLAnchorElement>('a[href*="/group/"]')).find((a) =>
        (a.textContent ?? '').trim().length > 0,
      );
    if (!link) continue;
    const href = link.getAttribute('href') ?? '';
    const name = link.getAttribute('title') || link.textContent || '';
    const img = item.querySelector<HTMLImageElement>('img');
    const icon =
      img?.getAttribute('data-original-url') ||
      img?.getAttribute('data-original') ||
      img?.getAttribute('data-src') ||
      img?.getAttribute('src') ||
      '';
    const numEl = item.querySelector<HTMLElement>('.num, .members, dd span');
    pushGroup(href, name, icon, numEl?.textContent ?? '');
  }

  // 2. 兜底：从非帖子表区域找小组入口（绝不抓 table.olt 里的发帖记录，否则会混进"我在各组发过的楼"）
  if (out.length === 0) {
    for (const a of Array.from(doc.querySelectorAll<HTMLAnchorElement>('#content a[href*="/group/"]'))) {
      if (a.closest('table.olt') || a.closest('.paginator')) continue;
      const href = a.getAttribute('href') ?? '';
      if (/\/group\/(?:topic|people|search|mine|explore)\b/i.test(href)) continue;
      pushGroup(href, a.getAttribute('title') || a.textContent || '');
    }
  }

  return out;
}

function defaultPinnedIds(groups: DirectoryGroup[], meta: GroupDirectoryMeta): string[] {
  if (meta.pinnedInitialized) return meta.pinnedIds;
  const hasAnyVisits = Object.values(meta.visits).some((v) => v.count > 0);
  if (hasAnyVisits) return meta.pinnedIds;
  const yinzong = groups.find(
    (g) => g.groupId === DEFAULT_YINZONG_GROUP_ID || /我离不开音综/.test(g.name),
  );
  return [yinzong?.groupId ?? DEFAULT_YINZONG_GROUP_ID];
}

export function sortDirectoryGroups(
  groups: DirectoryGroup[],
  meta: GroupDirectoryMeta,
): SortedDirectoryGroup[] {
  const byId = new Map<string, DirectoryGroup>();
  for (const g of groups) byId.set(g.groupId, g);

  // 把访问过或置顶过但当前页面没列出的组也补进列表，避免丢失入口
  for (const [gid, rec] of Object.entries(meta.visits)) {
    if (!byId.has(gid) && rec.name) {
      byId.set(gid, {
        groupId: gid,
        name: rec.name,
        url: rec.url || `https://www.douban.com/group/${gid}/`,
        icon: rec.icon || '',
        membersText: '',
      });
    }
  }

  const effectivePinned = defaultPinnedIds([...byId.values()], meta);
  if (effectivePinned.includes(DEFAULT_YINZONG_GROUP_ID) && !byId.has(DEFAULT_YINZONG_GROUP_ID)) {
    byId.set(DEFAULT_YINZONG_GROUP_ID, DEFAULT_YINZONG_GROUP);
  }

  // 自定义组按「手动排序」排，排不到的排最后（新加的默认垫底，方便拖）
  const customIndex = new Map<string, number>();
  (meta.customOrder ?? []).forEach((id, idx) => customIndex.set(id, idx));
  const customRank = (id: string): number =>
    customIndex.has(id) ? (customIndex.get(id) as number) : Number.MAX_SAFE_INTEGER;

  const pinRank = new Map<string, number>();
  effectivePinned.forEach((id, idx) => pinRank.set(id, idx));

  const originalIndex = new Map<string, number>();
  [...byId.keys()].forEach((id, idx) => originalIndex.set(id, idx));

  return [...byId.values()]
    .map((g) => {
      const rec = meta.visits[g.groupId];
      return {
        ...g,
        pinned: pinRank.has(g.groupId),
        visitCount: rec?.count ?? 0,
        lastVisitedAt: rec?.lastVisitedAt ?? 0,
      };
    })
    .sort((a, b) => {
      const pa = pinRank.get(a.groupId);
      const pb = pinRank.get(b.groupId);
      if (pa !== undefined && pb !== undefined) return pa - pb;
      if (pa !== undefined) return -1;
      if (pb !== undefined) return 1;
      // 置顶之后：自定义组按手动顺序排在前面
      const ca = customRank(a.groupId);
      const cb = customRank(b.groupId);
      if (ca !== cb) return ca - cb;
      if (b.visitCount !== a.visitCount) return b.visitCount - a.visitCount;
      if (b.lastVisitedAt !== a.lastVisitedAt) return b.lastVisitedAt - a.lastVisitedAt;
      return (originalIndex.get(a.groupId) ?? 0) - (originalIndex.get(b.groupId) ?? 0);
    });
}

export function applyGroupVisit(
  meta: GroupDirectoryMeta,
  group: { groupId: string; name?: string; icon?: string; url?: string },
  at = Date.now(),
): GroupDirectoryMeta {
  const prev = meta.visits[group.groupId];
  return {
    ...meta,
    visits: {
      ...meta.visits,
      [group.groupId]: {
        count: (prev?.count ?? 0) + 1,
        lastVisitedAt: at,
        name: group.name || prev?.name,
        icon: group.icon || prev?.icon,
        url: group.url || prev?.url,
      },
    },
  };
}

export function toggleDirectoryPin(
  meta: GroupDirectoryMeta,
  groupId: string,
  currentGroups: DirectoryGroup[] = [],
): GroupDirectoryMeta {
  const basePins = meta.pinnedInitialized ? [...meta.pinnedIds] : defaultPinnedIds(currentGroups, meta);
  const exists = basePins.includes(groupId);
  const nextPins = exists ? basePins.filter((id) => id !== groupId) : [...basePins, groupId];
  return {
    ...meta,
    pinnedInitialized: true,
    pinnedIds: nextPins,
  };
}

export async function loadDirectoryMeta(): Promise<GroupDirectoryMeta> {
  try {
    const raw = await chrome.storage.local.get([STORAGE_KEY]);
    return normalizeDirectoryMeta(raw[STORAGE_KEY]);
  } catch {
    return emptyDirectoryMeta();
  }
}

export async function saveDirectoryMeta(meta: GroupDirectoryMeta): Promise<void> {
  try {
    await chrome.storage.local.set({ [STORAGE_KEY]: meta });
  } catch {
    /* ignore */
  }
}

// ---------------- 自定义小组：添加 / 移除 / 拖动排序 ----------------

export function isCustomGroup(meta: GroupDirectoryMeta, groupId: string): boolean {
  return (meta.customGroups ?? []).some((g) => g.groupId === groupId);
}

/** 新增一个自定义小组（已存在就更新名字/图标，不重复） */
export function addCustomGroup(meta: GroupDirectoryMeta, group: DirectoryGroup): GroupDirectoryMeta {
  if (!group.groupId) return meta;
  const rest = (meta.customGroups ?? []).filter((g) => g.groupId !== group.groupId);
  const next = [...rest, group];
  const order = [...(meta.customOrder ?? []).filter((id) => id !== group.groupId), group.groupId];
  return { ...meta, customGroups: next, customOrder: order };
}

/** 移除自定义小组（已加入的组不允许在这里删，调用方要先拦住） */
export function removeCustomGroup(meta: GroupDirectoryMeta, groupId: string): GroupDirectoryMeta {
  return {
    ...meta,
    customGroups: (meta.customGroups ?? []).filter((g) => g.groupId !== groupId),
    customOrder: (meta.customOrder ?? []).filter((id) => id !== groupId),
  };
}

/** 把某个自定义组移动到指定位置（拖动排序落地时调用） */
export function moveCustomGroup(
  meta: GroupDirectoryMeta,
  groupId: string,
  toIndex: number,
): GroupDirectoryMeta {
  const ids = [...(meta.customOrder ?? [])].filter((id) => isCustomGroup(meta, id));
  if (!ids.includes(groupId)) ids.push(groupId);
  const from = ids.indexOf(groupId);
  if (from < 0) return meta;
  ids.splice(from, 1);
  const to = Math.max(0, Math.min(ids.length, Math.trunc(toIndex)));
  ids.splice(to, 0, groupId);
  return { ...meta, customOrder: ids };
}

/** 从一串 URL / 组号里认出组 id：支持 728481、/group/728481/、完整链接 */
export function parseGroupIdInput(raw: string): string {
  const text = (raw ?? '').trim();
  if (!text) return '';
  const direct = /^\d+$/.exec(text);
  if (direct) return text;
  const m = /\/group\/(\d+)/.exec(text);
  return m?.[1] ?? '';
}

/**
 * 拖动排序的目标位置：给的是一串卡片的纵向盒子，返回应该插到第几位。
 * 规则很简单——落在哪张卡片的上半部分，就插到它前面。
 */
export function dragIndexFrom(rects: Array<{ top: number; height: number }>, clientY: number): number {
  if (rects.length === 0) return 0;
  for (let i = 0; i < rects.length; i += 1) {
    const box = rects[i]!;
    if (clientY < box.top + box.height / 2) return i;
  }
  return rects.length - 1;
}

/**
 * 从列表里彻底移除一个「不是已加入」的组。
 *
 * 之前只删 customGroups，于是「以前逛过、没加入」的组（来自 visits）删了又冒出来。
 * 现在把 visits / cachedGroups 里的痕迹一并清掉；已加入的组由同步重新写回，
 * 所以调用方要先拦住 joined 的组。
 */
export function removeDirectoryGroup(meta: GroupDirectoryMeta, groupId: string): GroupDirectoryMeta {
  const visits = { ...meta.visits };
  delete visits[groupId];
  return {
    ...meta,
    visits,
    customGroups: (meta.customGroups ?? []).filter((g) => g.groupId !== groupId),
    customOrder: (meta.customOrder ?? []).filter((id) => id !== groupId),
    cachedGroups: (meta.cachedGroups ?? []).filter((g) => g.groupId !== groupId),
    pinnedIds: meta.pinnedIds.filter((id) => id !== groupId),
  };
}

/**
 * 把任意一个组拖到指定位置（不限自定义组）。
 * 拖动一个「以前逛过」的组时，先把它收进 customGroups，再按新顺序排。
 */
export function moveGroup(
  meta: GroupDirectoryMeta,
  group: DirectoryGroup,
  toIndex: number,
): GroupDirectoryMeta {
  const base = isCustomGroup(meta, group.groupId) ? meta : addCustomGroup(meta, group);
  const ids = [...(base.customOrder ?? [])].filter((id) => isCustomGroup(base, id));
  if (!ids.includes(group.groupId)) ids.push(group.groupId);
  const from = ids.indexOf(group.groupId);
  if (from < 0) return meta;
  ids.splice(from, 1);
  const to = Math.max(0, Math.min(ids.length, Math.trunc(toIndex)));
  ids.splice(to, 0, group.groupId);
  return { ...base, customOrder: ids };
}
