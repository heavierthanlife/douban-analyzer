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
  return {
    visits,
    pinnedIds,
    pinnedInitialized: Boolean(obj['pinnedInitialized']),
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

  // 1. /group/mine 与 /group/people/<id>/joins 标准结构（.group-list li / .group-cards / dl.ob）
  for (const item of Array.from(
    doc.querySelectorAll<HTMLElement>('.group-list li, .group-cards .group-card, .obss dl.ob, dl.ob'),
  )) {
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

  // 2. 兜底：从侧栏或非帖子表区域找小组入口（绝不抓 table.olt 里的发帖记录，否则会混进"我在各组发过的楼"）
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
