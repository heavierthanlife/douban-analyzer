#!/usr/bin/env node
/**
 * 生成 src/shared/pinyin-table.ts：CJK 基本区每个码位的拼音首字母。
 *
 * 用法：node scripts/gen-pinyin.mjs
 * 幂等：输出只由 pinyin-pro 的读音决定，重复运行字节一致。
 */
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pinyin } from 'pinyin-pro';

const START = 0x4e00;
const END = 0x9fa5;
const COUNT = END - START + 1; // 20902
const NONE = '\0';
const OUT = fileURLToPath(new URL('../src/shared/pinyin-table.ts', import.meta.url));

function firstInitial(ch) {
  const result = pinyin(ch, { pattern: 'first', toneType: 'none', type: 'array' });
  const first = Array.isArray(result) ? result[0] : result;
  return typeof first === 'string' && /^[a-z]$/.test(first) ? first : NONE;
}

let initials = '';
let holes = 0;
for (let cp = START; cp <= END; cp += 1) {
  const letter = firstInitial(String.fromCodePoint(cp));
  if (letter === NONE) holes += 1;
  initials += letter;
}

if (initials.length !== COUNT) {
  throw new Error(`表长度错误：期望 ${COUNT}，实际 ${initials.length}`);
}
if (!/^[a-z\0]*$/.test(initials)) {
  throw new Error('表中出现了 a-z 与 \\0 之外的字符');
}
if (initials.includes('\n') || initials.includes('\r')) {
  throw new Error('表中不允许出现换行');
}

const body = initials.replaceAll(NONE, '\\0');
const content = [
  '// 自动生成，请勿手改：node scripts/gen-pinyin.mjs',
  "/** 索引 = 码位 - 0x4E00，值为拼音首字母（a-z），'\\0' 表示无 */",
  'export const PINYIN_START = 0x4e00;',
  `export const PINYIN_INITIALS = '${body}';`,
  '',
].join('\n');

let previous = null;
try {
  previous = readFileSync(OUT, 'utf8');
} catch {
  // 首次生成
}
writeFileSync(OUT, content, 'utf8');

console.log(`表长度: ${initials.length}`);
console.log(`范围: 0x${START.toString(16)}..0x${END.toString(16)}，无读音码位: ${holes}`);
console.log(`文件: ${OUT}`);
console.log(`文件大小: ${statSync(OUT).size} 字节`);
console.log(previous === content ? '内容未变化（幂等）' : '已写入');
