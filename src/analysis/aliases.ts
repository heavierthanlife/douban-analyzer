import type { AliasGroup, AliasTable, Comment } from '../shared/types.js';
import { truncateWithEllipsis } from '../shared/text.js';

/**
 * 代号 / 别名归一化。
 *
 * 问题：豆瓣小组（尤其娱乐圈）里同一个人会被称为 全名、昵称、拼音缩写、谐音、
 * 甚至纯代号（"那位""某顶流"）。如果模型不知道这些是同一人，就会：
 *  - 把一个人拆成多个 topic → 热度被摊薄
 *  - 张冠李戴 → 把 A 的事写到 B 头上
 *
 * 方案（不改原文、不猜、可复用）：
 *  1. 代码先从评论里抽"高频短词/缩写"候选（纯统计，零成本）
 *  2. 一次便宜的 LLM 调用，让它在候选里判断"哪些是同一人的不同叫法"
 *  3. 结果变成一张 glossary 塞进后续所有 prompt
 *  4. 存进历史，同一帖子增量分析时复用；UI 里可见
 *
 * 关键取舍：**只做标注，不改正文**。因为引用校验要求 quote 是原文子串，
 * 一旦改写正文，引用就再也对不上了。
 */

export interface AliasCandidate {
  term: string;
  count: number;
  samples: string[];
}

const MIN_LATIN_COUNT = 2;
const MAX_CANDIDATES = 72;
const MAX_LATIN_CANDIDATES = 24;
const MAX_CJK_CANDIDATES = 36;
const MAX_EMOJI_CANDIDATES = 12;
const MIN_EMOJI_COUNT = 3;

/**
 * 纯情绪 emoji：语气用，不是代号。
 * 只做排除，不做任何推断——代号类 emoji（🐟=周深、💎=张碧晨）全部靠用户确认。
 */
const TONE_EMOJI = new Set([
  '😂', '🤣', '😅', '😭', '🥺', '🫠', '🤔', '🤡', '🚬', '🍉', '🙂', '😊', '😍', '😡',
  '👍', '❤', '🔥', '✨', '🎉', '💀', '🥹', '😮', '😴', '🙄', '😑', '😶', '🫡', '🤪',
]);

const EMOJI_ONE = /^\p{Extended_Pictographic}\uFE0F?$/u;

function isEmoji(term: string): boolean {
  return EMOJI_ONE.test(term);
}
const MAX_SAMPLES = 2;

/**
 * 虚词 / 功能字：真名里几乎不会出现，含这些字的候选可以直接丢。
 * 这一层比"词表排除"更强——它能顺手干掉「刷到」「也不」「的人」这类组合。
 */
const FUNCTION_CHARS = new Set(
  ('的了是不也都很就还在有我你他她它这那么吗吧啊呀呢着过把被给让从到和与或但而且只又再才已经' +
    '如果因为所以然而于是却倒竟然居然几乎差不多多少上下里外前后中间一个些点样种次点儿吗嘛呢'
  ).split(''),
);

/** 结构词 / 动词里最常见的几个，纯靠功能字筛不掉的单独列出来 */
const BLACKLIST_TERMS = new Set([
  '刷到', '看了', '看到', '听的', '觉得', '感觉', '知道', '问题', '粉丝', '有人', '出来',
  '起来', '下来', '上来', '过来', '回来', 'https', 'http', 'www', 'com', 'html', 'repo',
  '觉得', '以为', '之前', '之后', '以后', '以前', '时候', '现在', '真的', '好像',
]);

const URLISH = /^(https?|www|com|cn|net|html|htm|jpe?g|png|gif)$/i;

/** 常见散文词：抽出来只会污染候选表，直接排掉（仍是启发式，最后一道靠模型） */
const PROSE_TERMS = new Set([
  '可能', '开始', '第三', '直接', '大概', '兴趣', '计划', '讨论', '没看', '感觉', '知道',
  '现在', '评论', '因为', '所以', '但是', '或者', '而且', '虽然', '于是', '然后', '如果',
  '也许', '应该', '需要', '准备', '发现', '表示', '确实', '完全', '基本', '一般', '平时',
  '经常', '偶尔', '突然', '居然', '竟然', '果然', '一直', '终于', '重新', '继续', '其他',
  '别的', '某些', '各种', '全部', '所有', '每个', '评论', '评论区', '小红书', '抖音', '微博',
  '直播', '视频', '字幕', '链接', '地址', '图片', '封面', '标题', '内容', '消息', '通知',
  '记得', '甚至', '小时', '本来', '意思', '反正', '当年', '手机', '当时', '爬楼', '上面',
  '下面', '前面', '后面', '左右', '好像', '一定', '只是', '就这', '这不', '这种', '那种',
]);

/** 分词边界噪声：候选是某个常见词的一部分（如 评论区 → 论区），直接丢 */
function isFragmentOfCommonWord(term: string): boolean {
  for (const word of [...PROSE_TERMS, ...STOP_TERMS]) {
    if (word.length > term.length && word.includes(term)) return true;
  }
  return false;
}

const LINK_CONTEXT = /https?:\/\/|www\.|xhslink|b23\.tv|bilibili|小红书|抖音/;

/** 高频但几乎不可能是人名的词，用来压噪声 */
const STOP_TERMS = new Set([
  '哈哈', '哈哈哈', '笑死', '真的', '但是', '所以', '然后', '觉得', '其实', '感觉',
  '今天', '昨天', '明天', '刚才', '现在', '以后', '以前', '时候', '东西', '事情',
  '一个', '这个', '那个', '什么', '怎么', '为什么', '有没有', '是不是', '可以',
  '不行', '没有', '我们', '你们', '他们', '她们', '大家', '自己', '别人', '人家',
  '楼主', '沙发', '前排', '支持', '谢谢', '抱歉', '喜欢', '讨厌', '好看', '难看',
  '一样', '一样', '不是', '就是', '还有', '也是', '都是', '真是', '好像', '应该',
  '知道', '不知', '不知道', '看到', '听说', '对啊', '是的', '对的', '确实', '完全',
  '节目', '综艺', '音综', '豆瓣', '小组', '帖子', '楼层', '评论', '回复', '楼上',
  '第一', '第二', '最后', '非常', '特别', '有点', '一点', '一些', '这样', '那样',
  '如果', '因为', '虽然', '而且', '或者', '不过', '只是', '已经', '还在', '还是',
]);

function isLatin(s: string): boolean {
  return /^[A-Za-z][A-Za-z0-9]*$/.test(s);
}

function looksLikeName(term: string): boolean {
  if (/^[\d\s]+$/.test(term)) return false;
  // emoji 代号：单字符（可带变体选择符），排除纯语气 emoji
  if (isEmoji(term)) return !TONE_EMOJI.has(term.replace(/\uFE0F/g, ''));
  if (STOP_TERMS.has(term)) return false;
  if (BLACKLIST_TERMS.has(term.toLowerCase())) return false;
  if (PROSE_TERMS.has(term)) return false;
  if (URLISH.test(term)) return false;
  // 叠字笑（哈哈哈哈）与纯重复字不是人名
  if (/^(.)\1+$/u.test(term)) return false;
  if (/^[\u4e00-\u9fff]+$/.test(term) && isFragmentOfCommonWord(term)) return false;
  // 含功能字的组合基本不是人名
  if (/^[\u4e00-\u9fff]+$/.test(term)) {
    for (const ch of term) if (FUNCTION_CHARS.has(ch)) return false;
  }
  // 纯汉字 2-4 字，或拉丁 2-5 位
  if (/^[\u4e00-\u9fff]{2,4}$/.test(term)) return true;
  if (/^[A-Za-z][A-Za-z0-9]{1,4}$/.test(term)) return true;
  return false;
}

interface Bucket {
  count: number;
  samples: string[];
  /** 展示用的原始写法 */
  display: string;
}

function bump(map: Map<string, Bucket>, term: string, context: string): void {
  if (!looksLikeName(term)) return;
  if (LINK_CONTEXT.test(context)) return; // 链接分享里蹭到的串不要
  const key = isLatin(term) ? term.toLowerCase() : term;
  const found = map.get(key);
  if (found) {
    found.count += 1;
    if (found.samples.length < MAX_SAMPLES && !found.samples.includes(context)) {
      found.samples.push(context);
    }
    return;
  }
  map.set(key, { count: 1, samples: [context], display: term });
}

/**
 * 抽取候选。纯统计，不花钱。
 * 传入 ipLocations 是为了把「广东」「江苏」这类地名排掉（它们同样是高频 2 字词）。
 */
export function collectAliasCandidates(
  comments: Comment[],
  ipLocations: string[] = [],
): AliasCandidate[] {
  const map = new Map<string, Bucket>();
  const banned = new Set([...STOP_TERMS, ...ipLocations.filter((x) => x.length <= 3)]);

  for (const rawComment of comments) {
    const text = rawComment.text.replace(/https?:\/\/\S+|www\.\S+/gi, ' ');
    if (!text.trim()) continue;
    const context = truncateWithEllipsis(text.replace(/\s+/g, ' '), 40);

    for (const run of text.match(/[\u4e00-\u9fff]{2,}/g) ?? []) {
      const maxN = Math.min(4, run.length);
      for (let n = 2; n <= maxN; n += 1) {
        for (let i = 0; i + n <= run.length; i += 1) {
          const term = run.slice(i, i + n);
          if (banned.has(term)) continue;
          bump(map, term, context);
        }
      }
    }

    for (const token of text.match(/[A-Za-z][A-Za-z0-9]{1,4}/g) ?? []) {
      const upper = token.toUpperCase();
      const lower = token.toLowerCase();
      if (['the', 'and', 'you', 'for', 'not', 'but', 'all', 'can', 'get', 'one', 'are'].includes(lower)) {
        continue;
      }
      if (STOP_TERMS.has(token)) continue;
      if (token.length >= 2) bump(map, token, context);
      if (upper !== token && upper.length >= 2) bump(map, upper, context);
    }

    for (const m of text.matchAll(/(\p{Extended_Pictographic}\uFE0F?)/gu)) {
      bump(map, m[1] as string, context);
    }

    for (const m of text.matchAll(/[「“《]([^」”》]{2,8})[」”》]/g)) {
      const quoted = m[1];
      if (quoted) bump(map, quoted, context);
    }
  }

  // 阈值：拉丁缩写容易高置信，中文 2 字歧义大所以要求更高频次
  const entries = [...map.entries()].filter(([term, bucket]) => {
    const th = isEmoji(term)
      ? MIN_EMOJI_COUNT
      : isLatin(term)
        ? MIN_LATIN_COUNT
        : term.length >= 3
          ? 4
          : 8;
    return bucket.count >= th;
  });

  // 子串剪枝：如果 A 是 B 的子串且出现次数不更多，说明 B 更具体，丢掉 A
  const terms = entries.map(([term, bucket]) => ({ key: term, display: bucket.display }));
  const pruned = entries.filter(([term, bucket]) => {
    for (const other of terms) {
      if (other.key === term || other.key.length <= term.length) continue;
      if (!other.key.includes(term)) continue;
      const otherCount = map.get(other.key)?.count ?? 0;
      if (otherCount >= bucket.count) return false;
    }
    return true;
  });

  const ranked = pruned
    .map(([, bucket]) => ({ term: bucket.display, count: bucket.count, samples: bucket.samples }))
    .sort((a, b) => b.count - a.count || b.term.length - a.term.length);

  // 配额：普通中文词频次天然高于缩写，不分配额的话「今年」「演唱」会把 40 个名额占满，
  // 真正的 zxz / rze / gly 这类缩写永远进不了候选表。
  const emojiRanked = ranked.filter((c) => isEmoji(c.term));
  const latinRanked = ranked.filter((c) => isLatin(c.term));
  const cjkRanked = ranked.filter((c) => !isLatin(c.term) && !isEmoji(c.term));
  const picked = [
    ...latinRanked.slice(0, MAX_LATIN_CANDIDATES),
    ...emojiRanked.slice(0, MAX_EMOJI_CANDIDATES),
    ...cjkRanked.slice(0, MAX_CJK_CANDIDATES),
  ];
  return picked
    .sort((a, b) => b.count - a.count || b.term.length - a.term.length)
    .slice(0, MAX_CANDIDATES);
}

export function buildAliasPrompt(
  candidates: AliasCandidate[],
  topicTitle: string,
): { system: string; user: string } {
  const system = `你在帮一个豆瓣小组讨论的分析器做「代号消歧」。

小组讨论娱乐圈时，同一个人会有很多叫法：全名、昵称、拼音首字母、谐音、外号、"某顶流"之类的指代。

【你的任务】
只看下面给出的候选词和它们在楼里出现的原句，判断哪些是**同一个人的不同叫法**，把它们归成一组。

【铁律】
- 只有能从给出的原句里看出是同一人，才归组；看不出来就不要猜
- 不确定的宁可单独放着，也不要合并——错误合并比不合并危害大得多
- canonical 用最正式或最常见的那个写法
- 至少两个成员的组才有意义；单个词不要输出
- 没有可归并的就输出 {"groups":[]}

【输出】
只输出 JSON，不要解释，不要 Markdown。格式：
{"groups":[{"canonical":"全名","aliases":["缩写","昵称"]}]}`;

  const lines = candidates
    .map((c, i) => {
      const samples = c.samples.map((s) => `「${s}」`).join(' ');
      return `${i + 1}. ${c.term}（出现 ${c.count} 次）${samples}`;
    })
    .join('\n');

  const user = `帖子标题：${topicTitle}

候选词（按出现次数排序）：
${lines}`;

  return { system, user };
}

/** 校验并收敛模型返回的别名表：丢垃圾、丢单成员组、限制规模 */
export function parseAliasTable(value: unknown, knownTerms?: Set<string>): AliasTable | null {
  if (!value || typeof value !== 'object') return null;
  const groupsRaw = (value as Record<string, unknown>)['groups'];
  if (!Array.isArray(groupsRaw)) return null;

  const groups: AliasGroup[] = [];
  const seen = new Set<string>();

  for (const item of groupsRaw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const canonical = typeof obj['canonical'] === 'string' ? obj['canonical'].trim() : '';
    if (!canonical || canonical.length > 20) continue;

    const aliasesRaw = Array.isArray(obj['aliases']) ? obj['aliases'] : [];
    const aliases: string[] = [];
    for (const a of aliasesRaw) {
      if (typeof a !== 'string') continue;
      const term = a.trim();
      if (!term || term.length > 20) continue;
      if (term === canonical) continue;
      // 只收在候选里真实出现过的词，防止模型自己编一个别名出来
      if (knownTerms && !knownTerms.has(term)) continue;
      if (!aliases.includes(term)) aliases.push(term);
    }

    if (aliases.length === 0) continue;
    if (seen.has(canonical)) continue;
    seen.add(canonical);
    groups.push({ canonical, aliases: aliases.slice(0, 6) });
    if (groups.length >= 20) break;
  }

  return { groups };
}

/** 生成塞进 prompt 的对照表；空表返回空串 */
export function renderGlossary(table: AliasTable | null | undefined): string {
  if (!table || table.groups.length === 0) return '';
  const lines = table.groups.map(
    (g) => `- ${g.canonical} ← ${g.aliases.join('、')}（以下叫法都指同一个人）`,
  );
  return `【代号对照（由程序归纳，务必按此合并同一人物）】
${lines.join('\n')}`;
}

export function mergeAliasTables(previous: AliasTable | null, next: AliasTable | null): AliasTable {
  const map = new Map<string, Set<string>>();
  for (const table of [previous, next]) {
    for (const g of table?.groups ?? []) {
      const set = map.get(g.canonical) ?? new Set<string>();
      for (const a of g.aliases) set.add(a);
      map.set(g.canonical, set);
    }
  }
  return {
    groups: [...map.entries()]
      .map(([canonical, aliases]) => ({ canonical, aliases: [...aliases] }))
      .filter((g) => g.aliases.length > 0),
  };
}
