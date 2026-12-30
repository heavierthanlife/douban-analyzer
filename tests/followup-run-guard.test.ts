/**
 * 背景追问并发回归契约：
 * 连续 ask 时上一轮被 abort，它的 catch/收尾必须因为 runId 过期而不再向同一个 port
 * 写「已停止」/token/done，否则旧消息会落进新一次回答里。
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const SRC = readFileSync(join(ROOT, 'src/background/index.ts'), 'utf8');

function section(startMarker: string, endMarker: string): string {
  const start = SRC.indexOf(startMarker);
  expect(start).toBeGreaterThan(-1);
  const end = SRC.indexOf(endMarker, start);
  expect(end).toBeGreaterThan(start);
  return SRC.slice(start, end);
}

describe('背景追问并发（runId 隔离）', () => {
  it('setupFollowupPort 每次 ask 递增 runSeq，并只让当前一轮写 port', () => {
    const fn = section('function setupFollowupPort', 'async function runFollowup');
    expect(fn).toContain('let runSeq = 0');
    expect(fn).toContain('const runId = ++runSeq');
    expect(fn).toContain('const isCurrent = (): boolean => runId === runSeq');
    expect(fn).toContain('runFollowup(port, msg, aborter, isCurrent)');
    expect(fn).toContain('if (!isCurrent()) return;');
    // 取消/断连仍会 abort；断连让正在收尾的一轮也过期
    expect(fn).toContain('aborter?.abort()');
    expect(fn).toContain('runSeq++');
  });

  it('runFollowup 自己发出的所有消息都过 isCurrent 门卫，不再直接 safePost(port)', () => {
    const fn = section('async function runFollowup', 'chrome.runtime.onConnect.addListener');
    expect(fn).toContain('isCurrent: () => boolean');
    expect(fn).toContain('const post = (payload: unknown): void => {');
    expect(fn).toContain('if (isCurrent()) safePost(port, payload);');
    // 函数体内只剩 post 门卫里的那一处 safePost(port, ...)
    expect((fn.match(/safePost\(port,/g) ?? []).length).toBe(1);
    // token / done / 已停止 / 旧错误都应走 post()
    expect(fn).toContain("post({ type: 'token', text: delta })");
    expect(fn).toContain("post({ type: 'error', error: '已停止' })");
    expect(fn).toContain('post({\n    type: \'done\',');
  });
});
