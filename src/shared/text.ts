/**
 * 文本规范化与打标。原则：只做"标记"，绝不因为规则把楼层删掉。
 */

const ZERO_WIDTH = /[\u200b-\u200f\u202a-\u202e\ufeff]/g;
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/u;

export function normalizeText(raw: string): string {
  if (!raw) return '';
  let s = raw.replace(/\r\n?/g, '\n').replace(ZERO_WIDTH, '');
  s = s.replace(/[ \t\u00a0\u3000]+/g, ' ');
  s = s
    .split('\n')
    .map((line) => line.trim())
    .join('\n');
  s = s.replace(/\n{3,}/g, '\n\n');
  return s.trim();
}

/**
 * 按 Unicode 码点计数。
 *
 * 为什么不用 str.length：JS 的 length 是 UTF-16 码元数，一个 emoji 算 2，
 * 会让「字数统计」和「<8 字算短回复」这类规则系统性偏高。
 */
export function charLength(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i += 1) {
    const code = s.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) i += 1; // 跳过代理对的低位
    n += 1;
  }
  return n;
}

const QUOTE_NOISE = /[\s，。！？、；：""''《》〈〉…—·,.!?;:"'()（）\[\]【】{}<>~`｜|]/;

/**
 * 在正文里找回模型引用的「原句」。
 *
 * 模型抄名场面时经常会改标点、加引号、把空格吃掉；直接 includes 会把
 * 本来对的句子判成"引文与原文不符"。这里先精确匹配，再按去掉空白/标点
 * 的规范化文本匹配，命中后返回**原文片段**（而不是模型改写过的版本）。
 */
export function matchQuoteInText(quote: string, text: string): string | null {
  if (!quote || !text) return null;
  const cleaned = quote
    .trim()
    .replace(/^[\s「『"'“”‘’《》]+|[\s」』"'“”‘’《》]+$/g, '')
    .replace(/^[…—\-·]+|[……—\-·]+$/g, '')
    .trim();
  if (!cleaned) return null;
  if (text.includes(cleaned)) return cleaned;

  const normChars: string[] = [];
  const indexMap: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i] as string;
    if (QUOTE_NOISE.test(ch)) continue;
    normChars.push(ch);
    indexMap.push(i);
  }
  const normText = normChars.join('');
  const normQuote = [...cleaned].filter((ch) => !QUOTE_NOISE.test(ch)).join('');
  if (normQuote.length < 2) return null;
  const found = normText.indexOf(normQuote);
  if (found < 0) return null;
  const start = indexMap[found];
  const end = indexMap[found + normQuote.length - 1];
  if (start === undefined || end === undefined) return null;
  return text.slice(start, end + 1);
}

/** 豆瓣正文是 HTML：转成纯文本，保留换行，图片转成 [图片] 占位 */
export function htmlToText(html: string): string {
  if (!html) return '';
  let s = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<img[^>]*>/gi, '[图片]')
    .replace(/<[^>]+>/g, '');
  s = s
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
  return normalizeText(s);
}

export function countCjk(s: string): number {
  let n = 0;
  for (const ch of s) if (CJK.test(ch)) n += 1;
  return n;
}

export function cjkRatio(s: string): number {
  const chars = [...s].filter((c) => !/\s/.test(c));
  if (chars.length === 0) return 0;
  return countCjk(s) / chars.length;
}

const NOISE_PATTERNS: RegExp[] = [
  /^[\p{P}\p{S}\s]+$/u,
  /^\d{1,3}$/,
  /^6{3,}$/,
  /^[哈呵嘿嘻]{4,}$/,
  /^(.)\1{4,}$/u,
  /^(冲|顶|蹲|前排|打卡|沙发|板凳|地板|马克|mark)$/i,
  /^(助力|换楼|盖楼|互助)[\s\S]{0,10}$/,
];

export function isNoise(text: string): boolean {
  const s = text.trim();
  if (!s) return true;
  return NOISE_PATTERNS.some((re) => re.test(s));
}

export function isShort(text: string, threshold = 8): boolean {
  return charLength(text.trim()) < threshold;
}

const QUESTION_HINT = /[?？]|吗|呢|怎么|为何|为什么|如何|哪(一|个|些|里)|是不是|有没有|求推荐|有人知道/;

export function hasQuestion(text: string): boolean {
  return QUESTION_HINT.test(text);
}

export function hasLink(text: string): boolean {
  return /https?:\/\/|www\./i.test(text);
}

export function truncateWithEllipsis(s: string, max: number): string {
  if (max <= 0) return '';
  const chars = [...s];
  if (chars.length <= max) return s;
  return chars.slice(0, Math.max(1, max - 1)).join('') + '…';
}

export function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] as number;
  return ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
}

/** 最近秩法百分位，输入不要求有序 */
export function percentile(nums: number[], p: number): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx] as number;
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** 把 'YYYY-MM-DD HH:mm:ss' 解析成时间戳；失败返回 NaN */
export function parseDoubanTime(s: string): number {
  if (!s) return Number.NaN;
  const m = s.match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
  if (!m) return Number.NaN;
  const [, y, mo, d, h, mi, se] = m;
  return new Date(
    Number(y),
    Number(mo) - 1,
    Number(d),
    Number(h),
    Number(mi),
    Number(se),
  ).getTime();
}

/** 楼层号渲染成豆瓣风格的 #12 */
export function floorLabel(floor: number): string {
  return `#${floor}`;
}
