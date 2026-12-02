/**
 * 中文拼音首字母搜索。
 *
 * 运行时只读取构建期生成的静态表（pinyin-table.ts），不依赖 pinyin-pro。
 */
import { PINYIN_INITIALS, PINYIN_START } from './pinyin-table.js';

/** 常用缩写 -> 正式名，例如 { ych: '演唱会' } */
export type AbbrMap = Record<string, string>;

const PINYIN_END = PINYIN_START + PINYIN_INITIALS.length - 1;

/** 汉字（含常用扩展区），仅用于判断查询里是否含中文 */
const HAN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u{20000}-\u{2fa1f}]/u;
const ASCII_ALNUM_ONE = /^[a-z0-9]$/;
const ASCII_ALNUM_ALL = /^[a-z0-9]+$/;
const HAS_ALNUM = /[a-z0-9]/;
const WHITESPACE_ALL = /\s+/g;
const WHITESPACE_ONE = /\s+/;

/** 单字拼音首字母；非汉字返回传入字符的小写本身（字母/数字），其余返回 '' */
export function initialOf(ch: string): string {
  if (!ch) return '';
  const cp = ch.codePointAt(0);
  if (cp === undefined) return '';

  if (cp >= PINYIN_START && cp <= PINYIN_END) {
    const initial = PINYIN_INITIALS[cp - PINYIN_START];
    return initial && initial !== '\0' ? initial : '';
  }

  const lower = ch.toLowerCase();
  return lower.length === 1 && ASCII_ALNUM_ONE.test(lower) ? lower : '';
}

/** 把任意文本转成"首字母串"：汉字→首字母，字母/数字→小写原样，其它字符丢弃 */
export function initialsOf(text: string): string {
  if (!text) return '';
  let out = '';
  for (let i = 0; i < text.length; i += 1) {
    const cp = text.codePointAt(i);
    if (cp === undefined) break;
    if (cp > 0xffff) i += 1; // 代理对：整对只处理一次

    if (cp >= PINYIN_START && cp <= PINYIN_END) {
      const initial = PINYIN_INITIALS[cp - PINYIN_START];
      if (initial && initial !== '\0') out += initial;
      continue;
    }
    if (cp >= 0x41 && cp <= 0x5a) {
      out += String.fromCharCode(cp + 32); // A-Z -> a-z
    } else if ((cp >= 0x61 && cp <= 0x7a) || (cp >= 0x30 && cp <= 0x39)) {
      out += String.fromCharCode(cp);
    }
  }
  return out;
}

/** 把查询串按空格切词，每词若命中 abbrMap（小写）则替换为中文全名，否则保留 */
export function expandAbbr(query: string, abbr?: AbbrMap): string {
  const trimmed = query.trim();
  if (!trimmed) return '';
  const words = trimmed.split(WHITESPACE_ONE);
  if (!abbr) return words.join(' ');
  return words
    .map((word) => {
      const key = word.toLowerCase();
      if (!Object.prototype.hasOwnProperty.call(abbr, key)) return word;
      return abbr[key] ?? word;
    })
    .join(' ');
}

/**
 * 搜索匹配：
 *  - 查询含中文 → 直接子串匹配（忽略大小写、去掉所有空格后比较）
 *  - 查询是纯 ASCII 字母数字（>=1）→ 先试直接子串，再试"首字母串包含"
 *  - 混合（中文+字母）→ 两种都试，任一命中即 true
 *  - 空查询 → true
 *
 * 空格分隔的多个词按 AND 处理，例如 "zj 综艺" 要求两个词都命中。
 */
export function matchesSearch(haystack: string, query: string, abbr?: AbbrMap): boolean {
  const expanded = expandAbbr(query, abbr);
  if (!expanded) return true;

  let lowerHaystack: string | undefined;
  let compactHaystack: string | undefined;
  let haystackInitials: string | undefined;

  const lowerHay = (): string => (lowerHaystack ??= haystack.toLowerCase());
  const compactHay = (): string => (compactHaystack ??= lowerHay().replace(WHITESPACE_ALL, ''));
  const initialsHay = (): string => (haystackInitials ??= initialsOf(haystack));

  for (const word of expanded.split(WHITESPACE_ONE)) {
    if (!word) continue;
    const lower = word.toLowerCase();
    const compact = lower.replace(WHITESPACE_ALL, '');

    // 直接子串（忽略大小写与空格）
    if (compactHay().includes(compact)) continue;

    const pureAsciiAlnum = ASCII_ALNUM_ALL.test(lower);
    const hasHan = HAN.test(word);

    // 纯 ASCII / 混合查询：再试首字母串包含
    if (pureAsciiAlnum && initialsHay().includes(lower)) continue;
    if (hasHan && !pureAsciiAlnum && HAS_ALNUM.test(lower)) {
      const needle = initialsOf(lower);
      if (needle && initialsHay().includes(needle)) continue;
    }

    return false;
  }
  return true;
}
