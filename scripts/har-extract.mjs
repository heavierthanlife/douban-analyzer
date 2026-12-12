#!/usr/bin/env node
/**
 * 从浏览器导出的 HAR 里，抽出「豆瓣的写请求」摘要。
 *
 * 为什么要这个脚本：我要的是**上传接口的 URL 和字段名**，
 * 而 HAR 里混着你的 Cookie / Authorization —— 那些绝不能外传。
 * 这个脚本只打印：方法、URL、字段名、响应里的键名，值一律截断。
 *
 * 用法：
 *   node scripts/har-extract.mjs /mnt/c/Users/nana-/Desktop/douban.har
 *   （或者把 HAR 拖到桌面，直接把路径当参数）
 */
import { readFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('用法: node scripts/har-extract.mjs <har文件>');
  process.exit(1);
}

const har = JSON.parse(readFileSync(file, 'utf8'));
const entries = har?.log?.entries ?? [];

const isDouban = (url) => /(^|\.)douban\.com([/:?]|$)/i.test(url ?? '');
const isWrite = (method) => /^(POST|PUT|PATCH|DELETE)$/i.test(method ?? '');
const LOOKS_UPLOAD = /upload|photo|image|pic|attach|file|media|comment|doulist|collection|remove|collect|react|vote/i;

function fieldNames(text, mimeType = '') {
  if (!text) return [];
  const t = String(text);
  // multipart：拿 name="xxx" 就够了，别把文件内容带出来
  if (/multipart\/form-data/i.test(mimeType)) {
    return [...new Set([...t.matchAll(/name="([^"]{1,40})"/g)].map((m) => m[1]))];
  }
  if (/x-www-form-urlencoded/i.test(mimeType)) {
    return [...new Set(t.split('&').map((kv) => decodeURIComponent(kv.split('=')[0] ?? '')).filter(Boolean))];
  }
  try {
    const json = JSON.parse(t);
    return Object.keys(json ?? {});
  } catch {
    return [];
  }
}

const rows = [];
for (const entry of entries) {
  const req = entry?.request ?? {};
  const res = entry?.response ?? {};
  const url = req.url ?? '';
  if (!isDouban(url) || !isWrite(req.method)) continue;
  const mime = req.postData?.mimeType ?? '';
  let body = req.postData?.text ?? '';
  if (!body && Array.isArray(req.postData?.params)) {
    body = req.postData.params.map((p) => `${p.name}=${p.value ?? ''}`).join('&');
  }

  let responseKeys = [];
  try {
    const text = res.content?.text ?? '';
    const json = JSON.parse(text);
    responseKeys = Array.isArray(json) ? ['<array>'] : Object.keys(json ?? {});
  } catch {
    responseKeys = [];
  }

  rows.push({
    method: req.method,
    status: res.status,
    url,
    mime: mime || '(none)',
    fields: fieldNames(body, mime),
    responseKeys,
    looksUpload: LOOKS_UPLOAD.test(url),
  });
}

if (rows.length === 0) {
  console.log('没有找到豆瓣的写请求。请确认：HAR 是在【传图 + 发送】期间录的，且勾选了 Preserve log。');
  process.exit(0);
}

rows.sort((a, b) => Number(b.looksUpload) - Number(a.looksUpload));
console.log(`共 ${rows.length} 条豆瓣写请求（已去掉 Cookie/Header/文件内容）：\n`);
for (const row of rows) {
  console.log(`${row.looksUpload ? '★' : ' '} ${row.method} ${row.url}`);
  console.log(`   status=${String(row.status)} mime=${row.mime}`);
  console.log(`   字段: ${row.fields.join(', ') || '(无)'}`);
  console.log(`   响应键: ${row.responseKeys.join(', ') || '(非 JSON)'}`);
  console.log('');
}
console.log('把上面这段（★ 行最重要）发回给我即可。');
