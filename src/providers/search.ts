import type { ProviderPreset } from '../shared/types.js';
import { ALL_PROVIDERS, CUSTOM_PROVIDER, GROUP_ORDER } from './catalog.js';

/**
 * 供应商模糊搜索。
 *
 * 不引 pinyin 库：拼音不靠运行时转换，而是把每个供应商的拼音全拼 / 首字母
 * 预先写进 catalog 的 aliases 里。匹配就是纯字符串运算，离线、零依赖、可预测。
 *
 * 打分是"多信号取最高 + 累积加分"，同分时最近用过的优先。
 */

export interface SearchOptions {
  recent?: string[];
  catalog?: ProviderPreset[];
  limit?: number;
}

export function normalizeQuery(q: string): string {
  return q.trim().toLowerCase();
}

function compact(s: string): string {
  return s.replace(/[\s._-]+/g, '');
}

export function levenshtein(a: string, b: string, max = 3): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev = new Array<number>(b.length + 1);
  const cur = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) prev[j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    cur[0] = i;
    let rowMin = cur[0] as number;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(
        (prev[j] as number) + 1,
        (cur[j - 1] as number) + 1,
        (prev[j - 1] as number) + cost,
      );
      rowMin = Math.min(rowMin, cur[j] as number);
    }
    if (rowMin > max) return max + 1;
    for (let j = 0; j <= b.length; j += 1) prev[j] = cur[j] as number;
  }
  return prev[b.length] as number;
}

function scorePreset(preset: ProviderPreset, q: string): number {
  const qc = compact(q);
  if (!qc) return 0;

  const id = compact(preset.id);
  const name = preset.name.toLowerCase();
  const nameCompact = compact(name);
  const zh = (preset.nameZh ?? '').toLowerCase();
  const aliases = preset.aliases.map((a) => a.toLowerCase());

  let best = 0;
  const bump = (score: number) => {
    if (score > best) best = score;
  };

  // 1) 完全匹配
  if (id === qc || nameCompact === qc) bump(1000);
  for (const a of aliases) if (compact(a) === qc) bump(950);

  // 2) 前缀
  if (id.startsWith(qc)) bump(800);
  if (nameCompact.startsWith(qc)) bump(780);
  for (const a of aliases) if (compact(a).startsWith(qc)) bump(760);

  // 3) 子串
  if (id.includes(qc)) bump(600);
  if (nameCompact.includes(qc)) bump(580);
  if (zh.includes(q)) bump(560);
  for (const a of aliases) if (compact(a).includes(qc)) bump(540);

  // 4) 描述 / 备注命中
  const haystack = `${preset.note ?? ''} ${preset.billing === 'plan' ? '套餐 plan 订阅' : '按量 metered'} ${preset.id}`;
  if (haystack.toLowerCase().includes(q)) bump(260);

  // 5) 拼错容错（只对较短查询启用，避免噪声）
  if (qc.length >= 3 && qc.length <= 12) {
    const candidates = [id, nameCompact, ...aliases.map(compact)].filter((c) => c.length > 0);
    for (const c of candidates) {
      const d = levenshtein(qc, c, 2);
      if (d <= 2) bump(200 - d * 45);
    }
  }

  return best;
}

export interface ScoredProvider {
  preset: ProviderPreset;
  score: number;
}

export function searchProviders(query: string, opts: SearchOptions = {}): ProviderPreset[] {
  const q = normalizeQuery(query);
  const catalog = opts.catalog ?? ALL_PROVIDERS;
  const recent = new Set(opts.recent ?? []);

  if (!q) {
    return [...catalog].sort((a, b) => {
      const ga = GROUP_ORDER.indexOf(a.group);
      const gb = GROUP_ORDER.indexOf(b.group);
      if (recent.has(a.id) !== recent.has(b.id)) return recent.has(a.id) ? -1 : 1;
      const pa = a.priority ?? 0;
      const pb = b.priority ?? 0;
      if (pa !== pb) return pb - pa;
      if (ga !== gb) return ga - gb;
      return a.name.localeCompare(b.name, 'zh-Hans-CN');
    });
  }

  const scored: ScoredProvider[] = [];
  for (const preset of catalog) {
    let score = scorePreset(preset, q);
    if (score <= 0) continue;
    if (recent.has(preset.id)) score += 50;
    if (preset.id === CUSTOM_PROVIDER.id) score -= 20; // 自定义永远垫底但不隐藏
    scored.push({ preset, score });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const pa = a.preset.priority ?? 0;
    const pb = b.preset.priority ?? 0;
    if (pa !== pb) return pb - pa;
    const ga = GROUP_ORDER.indexOf(a.preset.group);
    const gb = GROUP_ORDER.indexOf(b.preset.group);
    if (ga !== gb) return ga - gb;
    return a.preset.name.localeCompare(b.preset.name, 'zh-Hans-CN');
  });

  const list = scored.map((s) => s.preset);
  return opts.limit ? list.slice(0, opts.limit) : list;
}
