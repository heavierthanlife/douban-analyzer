import type {
  AliasEntry,
  AliasGroup,
  GroupLexicon,
  HistoryEntry,
  PendingTerm,
  SeedEntry,
} from '../shared/types.js';

/**
 * 组级代号词典。
 *
 * 为什么是"组级"而不是"全局"也不是"每帖"：
 *  - 全局：同一个缩写（如 cy）在不同组可能指完全不同的东西，串味风险高
 *  - 每帖：每楼都要重新猜，前后不一致，还费钱
 *  - 组级：一套缩写体系是小组内的共识，跨帖稳定 —— 正好是要复用的那一层
 *
 * 安全设计（最重要的一条）：
 *  **模型产出一律是 suggested，不参与注入**。只有用户点「确认」才转 confirmed。
 * 因为一次错误归并会污染之后所有帖子，而用户很难察觉。
 */

export interface LexiconStore {
  get(groupId: string): Promise<GroupLexicon | null>;
  list(): Promise<GroupLexicon[]>;
  save(lexicon: GroupLexicon): Promise<void>;
  remove(groupId: string): Promise<void>;
}

const STORAGE_KEY = 'lexicons';

export interface StorageLike {
  get(keys: string | string[] | null): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
}

export function chromeLexiconStore(storage: StorageLike): LexiconStore {
  const read = async (): Promise<Record<string, GroupLexicon>> => {
    const raw = await storage.get([STORAGE_KEY]);
    const map = raw[STORAGE_KEY];
    return (map && typeof map === 'object' ? map : {}) as Record<string, GroupLexicon>;
  };

  return {
    async get(groupId) {
      const map = await read();
      return map[groupId] ?? null;
    },
    async list() {
      const map = await read();
      return Object.values(map).sort((a, b) => b.updatedAt - a.updatedAt);
    },
    async save(lexicon) {
      const map = await read();
      map[lexicon.groupId] = { ...lexicon, updatedAt: Date.now() };
      await storage.set({ [STORAGE_KEY]: map });
    },
    async remove(groupId) {
      const map = await read();
      delete map[groupId];
      await storage.set({ [STORAGE_KEY]: map });
    },
  };
}

export function memoryLexiconStore(seed: GroupLexicon[] = []): LexiconStore {
  const map = new Map(seed.map((l) => [l.groupId, l]));
  return {
    async get(groupId) {
      return map.get(groupId) ?? null;
    },
    async list() {
      return [...map.values()].sort((a, b) => b.updatedAt - a.updatedAt);
    },
    async save(lexicon) {
      map.set(lexicon.groupId, { ...lexicon, updatedAt: Date.now() });
    },
    async remove(groupId) {
      map.delete(groupId);
    },
  };
}

// ───────────────────────── 纯函数：所有编辑都是不可变返回 ─────────────────────────

export function emptyLexicon(groupId: string, groupName: string): GroupLexicon {
  return { groupId, groupName, entries: [], pending: {}, updatedAt: Date.now() };
}

export function confirmedEntries(l: GroupLexicon): AliasEntry[] {
  return l.entries.filter((e) => e.status === 'confirmed' && !e.archived);
}

export function suggestedEntries(l: GroupLexicon): AliasEntry[] {
  return l.entries.filter((e) => e.status === 'suggested' && !e.archived);
}

/** 某个叫法现在归谁（含 suggested 也算占用，避免重复建议） */
export function findAliasOwner(l: GroupLexicon, term: string): string | null {
  for (const e of l.entries) {
    if (e.archived) continue;
    if (e.canonical === term) return e.canonical;
    if (e.aliases.includes(term)) return e.canonical;
  }
  return null;
}

function now(): number {
  return Date.now();
}

function dedupe(list: string[]): string[] {
  return [...new Set(list.filter((x) => x && x.trim()))];
}

/** 手动新增一条（直接 confirmed） */
export function addManualEntry(
  l: GroupLexicon,
  canonical: string,
  aliases: string[],
  options: { kind?: AliasEntry['kind']; meaning?: string } = {},
): GroupLexicon {
  const kind = options.kind ?? 'person';
  const name = canonical.trim();
  if (!name) return l;
  const rest = dedupe(aliases.map((a) => a.trim())).filter((a) => a !== name);
  const existing = l.entries.find((e) => e.canonical === name && !e.archived);
  if (existing) {
    return {
      ...l,
      entries: l.entries.map((e) =>
        e === existing
          ? {
              ...e,
              aliases: dedupe([...e.aliases, ...rest]),
              status: 'confirmed',
              archived: false,
              source: e.source === 'ai' ? 'manual' : e.source,
              updatedAt: now(),
            }
          : e,
      ),
      updatedAt: now(),
    };
  }
  return {
    ...l,
    entries: [
      ...l.entries,
      {
        canonical: name,
        aliases: rest,
        kind,
        meaning: options.meaning,
        source: 'manual',
        status: 'confirmed',
        archived: false,
        usedIn: 0,
        createdAt: now(),
        updatedAt: now(),
      },
    ],
    updatedAt: now(),
  };
}

/** 把模型的归并结果写为 suggested（不参与注入） */
export function addSuggestedGroups(
  l: GroupLexicon,
  groups: AliasGroup[],
  evidence?: Record<string, { count: number; topicIds: string[] }>,
  source: AliasEntry['source'] = 'ai',
): GroupLexicon {
  let entries = [...l.entries];
  for (const g of groups) {
    const canonical = g.canonical.trim();
    if (!canonical) continue;
    const aliases = dedupe(g.aliases.map((a) => a.trim())).filter((a) => a !== canonical);
    if (aliases.length === 0) continue;

    // 已经确认过的条目不再建议；把新叫法补进去即可
    const confirmed = entries.find((e) => e.canonical === canonical && e.status === 'confirmed');
    if (confirmed) {
      entries = entries.map((e) =>
        e === confirmed ? { ...e, aliases: dedupe([...e.aliases, ...aliases]) } : e,
      );
      continue;
    }

    const existing = entries.find((e) => e.canonical === canonical && e.status === 'suggested');
    if (existing) {
      entries = entries.map((e) =>
        e === existing ? { ...e, aliases: dedupe([...e.aliases, ...aliases]), updatedAt: now() } : e,
      );
      continue;
    }

    // 至少有一个叫法得出现在证据里，否则是模型凭空编的
    if (evidence) {
      const inEvidence =
        evidence[canonical] !== undefined ||
        aliases.some((a) => evidence[a] !== undefined);
      if (!inEvidence) continue;
    }

    entries.push({
      canonical,
      aliases,
      kind: 'person',
      source,
      status: 'suggested',
      archived: false,
      usedIn: 0,
      createdAt: now(),
      updatedAt: now(),
    });
  }
  return { ...l, entries, updatedAt: now() };
}

/** 确认一条建议：转 confirmed，并把与它冲突的 suggested 合并掉 */
export function confirmEntry(l: GroupLexicon, canonical: string): GroupLexicon {
  const target = l.entries.find((e) => e.canonical === canonical);
  if (!target) return l;

  const terms = dedupe([target.canonical, ...target.aliases]);
  const losers = l.entries.filter(
    (e) => e !== target && !e.archived && e.status === 'suggested' && e.aliases.some((a) => terms.includes(a)),
  );
  const mergedAliases = dedupe([...target.aliases, ...losers.flatMap((e) => e.aliases)]);
  const removed = new Set(losers.map((e) => e.canonical));

  return {
    ...l,
    entries: l.entries
      .filter((e) => !removed.has(e.canonical) || e.canonical === canonical)
      .map((e) =>
        e.canonical === canonical
          ? { ...e, aliases: mergedAliases, status: 'confirmed', archived: false, updatedAt: now() }
          : e,
      ),
    updatedAt: now(),
  };
}

export function deleteEntry(l: GroupLexicon, canonical: string): GroupLexicon {
  return {
    ...l,
    entries: l.entries.filter((e) => e.canonical !== canonical),
    updatedAt: now(),
  };
}

export function archiveEntry(l: GroupLexicon, canonical: string, archived = true): GroupLexicon {
  return {
    ...l,
    entries: l.entries.map((e) =>
      e.canonical === canonical ? { ...e, archived, updatedAt: now() } : e,
    ),
    updatedAt: now(),
  };
}

export function setAliases(l: GroupLexicon, canonical: string, aliases: string[]): GroupLexicon {
  return {
    ...l,
    entries: l.entries.map((e) =>
      e.canonical === canonical
        ? {
            ...e,
            aliases: dedupe(aliases.map((a) => a.trim())).filter((a) => a !== canonical),
            updatedAt: now(),
          }
        : e,
    ),
    updatedAt: now(),
  };
}

export function renameCanonical(l: GroupLexicon, from: string, to: string): GroupLexicon {
  const name = to.trim();
  if (!name || from === name) return l;
  const source = l.entries.find((e) => e.canonical === from);
  if (!source) return l;
  const clash = l.entries.find((e) => e.canonical === name);
  if (clash) return mergeEntries(l, name, from);
  return {
    ...l,
    entries: l.entries.map((e) => (e.canonical === from ? { ...e, canonical: name, updatedAt: now() } : e)),
    updatedAt: now(),
  };
}

/** 「这俩其实是一个人」：把 merge 并进 keep */
export function mergeEntries(l: GroupLexicon, keep: string, merge: string): GroupLexicon {
  const a = l.entries.find((e) => e.canonical === keep);
  const b = l.entries.find((e) => e.canonical === merge);
  if (!a || !b || a === b) return l;
  const aliases = dedupe([...a.aliases, ...b.aliases, b.canonical]).filter((x) => x !== keep);
  return {
    ...l,
    entries: l.entries
      .filter((e) => e.canonical !== merge)
      .map((e) =>
        e.canonical === keep
          ? {
              ...e,
              aliases,
              usedIn: e.usedIn + b.usedIn,
              // 只要有一边是人工确认，结果就算确认
              status: e.status === 'confirmed' || b.status === 'confirmed' ? 'confirmed' : 'suggested',
              updatedAt: now(),
            }
          : e,
      ),
    updatedAt: now(),
  };
}

/** 每个候选词最多留几条原句样本（喂给 AI 归并时用） */
export const MAX_PENDING_SAMPLES = 2;
/** 单条样本最多保留多少字：够看出语境就行，别把整层楼塞进存储 */
const MAX_SAMPLE_CHARS = 60;

/** 清洗样本：去空白、截断、去重、限量；顺序保持「先出现的优先」 */
export function cleanSamples(raw: string[] | undefined): string[] {
  const out: string[] = [];
  for (const item of raw ?? []) {
    if (typeof item !== 'string') continue;
    const text = item.trim().replace(/\s+/g, ' ');
    if (!text) continue;
    const clipped = text.length > MAX_SAMPLE_CHARS ? text.slice(0, MAX_SAMPLE_CHARS) : text;
    if (out.includes(clipped)) continue;
    out.push(clipped);
    if (out.length >= MAX_PENDING_SAMPLES) break;
  }
  return out;
}

/** 累计候选词证据；同一词在同一话题只算一次话题，但次数会累加 */
export function accumulateEvidence(
  l: GroupLexicon,
  terms: { term: string; count: number; topicId: string; samples?: string[] }[],
): GroupLexicon {
  const pending: Record<string, PendingTerm> = { ...l.pending };
  for (const { term, count, topicId, samples } of terms) {
    if (!term) continue;
    const current = pending[term] ?? { term, count: 0, topicIds: [] };
    // 老的 pending 可能没有 samples（升级前攒的），合并时按"已有优先"补
    const merged = cleanSamples([...(current.samples ?? []), ...(samples ?? [])]);
    pending[term] = {
      term,
      count: current.count + count,
      topicIds: current.topicIds.includes(topicId)
        ? current.topicIds
        : [...current.topicIds, topicId].slice(-10),
      ...(merged.length ? { samples: merged } : {}),
    };
  }
  return { ...l, pending, updatedAt: now() };
}

/** pending 上限：超了就丢低频的，防止存储无限膨胀 */
export const MAX_PENDING = 500;

export function trimPending(l: GroupLexicon, max = MAX_PENDING): GroupLexicon {
  const pairs = Object.entries(l.pending);
  if (pairs.length <= max) return l;
  const kept = pairs
    .sort((a, b) => b[1].count - a[1].count || b[1].topicIds.length - a[1].topicIds.length)
    .slice(0, max);
  return { ...l, pending: Object.fromEntries(kept) };
}

/** 够格请模型归并的词：跨帖 ≥2 且累计 ≥5 次 */
export const PROMOTE_MIN_TOPICS = 2;
export const PROMOTE_MIN_COUNT = 5;

export function promotedTerms(l: GroupLexicon): PendingTerm[] {
  return Object.values(l.pending)
    .filter((p) => p.topicIds.length >= PROMOTE_MIN_TOPICS && p.count >= PROMOTE_MIN_COUNT)
    .sort((a, b) => b.count - a.count);
}

/** 词已经进过词典的，就从 pending 里清掉，避免越攒越多 */
export function prunePending(l: GroupLexicon): GroupLexicon {
  const pending: Record<string, PendingTerm> = {};
  for (const [term, value] of Object.entries(l.pending)) {
    if (findAliasOwner(l, term)) continue;
    pending[term] = value;
  }
  return { ...l, pending };
}

export function bumpUsage(l: GroupLexicon, canonicals: string[]): GroupLexicon {
  if (canonicals.length === 0) return l;
  const set = new Set(canonicals);
  return {
    ...l,
    entries: l.entries.map((e) => (set.has(e.canonical) ? { ...e, usedIn: e.usedIn + 1 } : e)),
    updatedAt: now(),
  };
}

// ───────────────────────── 文本导入导出（给人看的格式） ─────────────────────────

/** 一行一条：正式名 = 叫法1、叫法2 */
export function exportText(l: GroupLexicon): string {
  return l.entries
    .filter((e) => !e.archived)
    .map((e) => (e.aliases.length ? `${e.canonical} = ${e.aliases.join('、')}` : e.canonical))
    .join('\n');
}

export function importText(l: GroupLexicon, text: string): { lexicon: GroupLexicon; added: number } {
  let lexicon = l;
  let added = 0;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const [left, right = ''] = line.split(/[=＝]/);
    const canonical = (left ?? '').trim();
    if (!canonical) continue;
    const aliases = right
      .split(/[、,，\s]+/)
      .map((x) => x.trim())
      .filter(Boolean);
    const before = lexicon.entries.length;
    lexicon = addManualEntry(lexicon, canonical, aliases);
    if (lexicon.entries.length > before) added += 1;
  }
  return { lexicon, added };
}

/** 从历史记录里批量挖候选（给"从历史提取"按钮用） */
export function topicsForGroup(history: HistoryEntry[], groupId: string): HistoryEntry[] {
  return history.filter((h) => h.groupId === groupId);
}


// ───────────────────────── 内置预设 ─────────────────────────

export interface ApplySeedResult {
  lexicon: GroupLexicon;
  added: number;
  skipped: number;
}

/**
 * 把内置预设写进当前小组的词表。
 * - 幂等：已经存在的（同 canonical 或已被占用的叫法）跳过，不会覆盖用户改过的内容
 * - 来源记为 manual：按用户要求，内置词典等同"用户手动"，优先级高于 AI
 */
/**
 * 判断「这条词表只是内置预设、而且一次都没被用过」。
 *
 * 用来清理升级前的老行为留下的幽灵词表：以前只要打开任意话题页，
 * 后台就会把 51 条音综预设自动灌进该组并存盘 —— 用户从没分析过的小组
 * 也会凭空出现一份和音综组一模一样的词典（🐟=周深 被带进乐子组）。
 *
 * 判定必须严格到"逐条等于预设"：用户改过名字/叫法、加过条目、
 * 归档过、分析命中过（usedIn>0）、攒过候选词，任何一条都算"用过了"，不清理。
 */
export function isUnusedSeedDictionary(l: GroupLexicon, seeds: SeedEntry[]): boolean {
  if (!l.seededAt) return false;
  if (Object.keys(l.pending ?? {}).length > 0) return false;
  if (l.entries.length !== seeds.length) return false;
  const byCanonical = new Map(seeds.map((s) => [s.canonical, s]));
  return l.entries.every((e) => {
    if (e.status !== 'confirmed' || e.archived || e.usedIn > 0) return false;
    const seed = byCanonical.get(e.canonical);
    if (!seed) return false;
    if (seed.kind !== e.kind) return false;
    if (seed.aliases.length !== e.aliases.length) return false;
    return seed.aliases.every((a) => e.aliases.includes(a));
  });
}

export function applySeed(l: GroupLexicon, entries: SeedEntry[]): ApplySeedResult {
  let lexicon = l;
  let added = 0;
  let skipped = 0;

  for (const seed of entries) {
    const exists = lexicon.entries.some((e) => e.canonical === seed.canonical && !e.archived);
    if (exists) {
      skipped += 1;
      continue;
    }
    // 叫法已被别的条目占用 → 跳过，避免把两件事串味
    const conflict = seed.aliases.some((a) => findAliasOwner(lexicon, a));
    if (conflict) {
      skipped += 1;
      continue;
    }
    lexicon = addManualEntry(lexicon, seed.canonical, seed.aliases, {
      kind: seed.kind,
      meaning: seed.meaning,
    });
    added += 1;
  }

  return { lexicon: { ...lexicon, updatedAt: Date.now() }, added, skipped };
}

/** 从另一个小组的词典复制条目到本组（merge = 保留现有并合并；replace = 整表替换，配合快照可随时回滚） */
export function copyLexiconEntries(
  target: GroupLexicon,
  source: GroupLexicon,
  mode: 'merge' | 'replace' = 'merge',
): ApplySeedResult {
  const active = source.entries.filter((e) => !e.archived);
  if (mode === 'replace') {
    const t = now();
    const cloned: AliasEntry[] = active.map((e) => ({
      ...e,
      aliases: [...e.aliases],
      usedIn: 0,
      updatedAt: t,
    }));
    return {
      lexicon: {
        ...target,
        entries: cloned,
        seededAt: target.seededAt ?? t,
        updatedAt: t,
      },
      added: cloned.length,
      skipped: 0,
    };
  }
  const seeds: SeedEntry[] = active
    .filter((e) => e.status === 'confirmed')
    .map((e) => ({
      canonical: e.canonical,
      kind: e.kind,
      aliases: [...e.aliases],
      ...(e.meaning ? { meaning: e.meaning } : {}),
    }));
  const res = applySeed(target, seeds);
  return {
    ...res,
    lexicon: {
      ...res.lexicon,
      seededAt: target.seededAt ?? now(),
    },
  };
}

// ───────────────────────── 词典快照（改动前自动备份，可一键回滚） ─────────────────────────

export interface LexiconSnapshot {
  id: string;
  at: number;
  reason: string;
  count: number;
  entries: AliasEntry[];
}

export interface LexiconSnapshotStore {
  list(groupId: string): Promise<LexiconSnapshot[]>;
  push(groupId: string, lexicon: GroupLexicon, reason: string): Promise<LexiconSnapshot | null>;
  get(groupId: string, snapshotId?: string): Promise<LexiconSnapshot | null>;
}

const SNAPSHOT_KEY = 'lexiconSnapshots';
const MAX_SNAPSHOTS_PER_GROUP = 8;

function cloneEntries(entries: AliasEntry[]): AliasEntry[] {
  return entries.map((e) => ({ ...e, aliases: [...e.aliases] }));
}

export function chromeLexiconSnapshotStore(storage: StorageLike): LexiconSnapshotStore {
  const readAll = async (): Promise<Record<string, LexiconSnapshot[]>> => {
    const raw = await storage.get([SNAPSHOT_KEY]);
    const map = raw[SNAPSHOT_KEY];
    return (map && typeof map === 'object' ? map : {}) as Record<string, LexiconSnapshot[]>;
  };

  return {
    async list(groupId) {
      const map = await readAll();
      return Array.isArray(map[groupId]) ? map[groupId] : [];
    },
    async push(groupId, lexicon, reason) {
      const map = await readAll();
      const prevList = Array.isArray(map[groupId]) ? map[groupId] : [];
      const entries = cloneEntries(lexicon.entries);
      const serialized = JSON.stringify(entries);
      if (prevList[0] && JSON.stringify(prevList[0].entries) === serialized) {
        return null;
      }
      const snap: LexiconSnapshot = {
        id: `snap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        at: Date.now(),
        reason,
        count: entries.filter((e) => !e.archived).length,
        entries,
      };
      map[groupId] = [snap, ...prevList].slice(0, MAX_SNAPSHOTS_PER_GROUP);
      await storage.set({ [SNAPSHOT_KEY]: map });
      return snap;
    },
    async get(groupId, snapshotId) {
      const list = await this.list(groupId);
      if (list.length === 0) return null;
      if (!snapshotId) return list[0] ?? null;
      return list.find((s) => s.id === snapshotId) ?? null;
    },
  };
}

export function memoryLexiconSnapshotStore(): LexiconSnapshotStore {
  const map = new Map<string, LexiconSnapshot[]>();
  return {
    async list(groupId) {
      return map.get(groupId) ?? [];
    },
    async push(groupId, lexicon, reason) {
      const prevList = map.get(groupId) ?? [];
      const entries = cloneEntries(lexicon.entries);
      if (prevList[0] && JSON.stringify(prevList[0].entries) === JSON.stringify(entries)) {
        return null;
      }
      const snap: LexiconSnapshot = {
        id: `snap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        at: Date.now(),
        reason,
        count: entries.filter((e) => !e.archived).length,
        entries,
      };
      map.set(groupId, [snap, ...prevList].slice(0, MAX_SNAPSHOTS_PER_GROUP));
      return snap;
    },
    async get(groupId, snapshotId) {
      const list = map.get(groupId) ?? [];
      if (list.length === 0) return null;
      if (!snapshotId) return list[0] ?? null;
      return list.find((s) => s.id === snapshotId) ?? null;
    },
  };
}
