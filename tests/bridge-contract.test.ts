/**
 * 原生桥契约：网页里 window.__DA_ANDROID__ 是 Kotlin 的 JsBridgeEndpoint，
 * 不是 BridgeHost。方法加在 BridgeHost 上但忘了在端点转发，网页侧就是 undefined，
 * 且调用处通常写 `bridge?.xxx?.(…)` —— 静默失效，测试也看不出来。
 *
 * 这条用例直接把两份源码对起来：网页声明/调用到的每个方法，端点都必须真的暴露。
 * （v155 的 setChromeTheme 就是这么丢的：六套主题通知一直没到宿主，壳永远停在旧配色。）
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const BRIDGE_KT = join(ROOT, 'android/app/src/main/java/com/douban/aianalyzer/AppBridge.kt');
const SHIM_TS = join(ROOT, 'src/app/shim.ts');

/** JsBridgeEndpoint 里 @JavascriptInterface 暴露的方法名 */
function endpointMethods(): Set<string> {
  const src = readFileSync(BRIDGE_KT, 'utf8');
  const start = src.indexOf('class JsBridgeEndpoint');
  expect(start).toBeGreaterThan(-1);
  const body = src.slice(start);
  const names = new Set<string>();
  for (const m of body.matchAll(/fun\s+([A-Za-z_]\w*)\s*\(/g)) names.add(m[1]!);
  return names;
}

/** shim.ts 里 AndroidBridgeApi 声明的方法名（含可选方法） */
function declaredMethods(): Set<string> {
  const src = readFileSync(SHIM_TS, 'utf8');
  const start = src.indexOf('export interface AndroidBridgeApi');
  expect(start).toBeGreaterThan(-1);
  const end = src.indexOf('\n}', start);
  const body = src.slice(start, end);
  const names = new Set<string>();
  for (const m of body.matchAll(/^\s*([A-Za-z_]\w*)\??\s*\(/gm)) names.add(m[1]!);
  return names;
}

function tsFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) tsFiles(full, out);
    else if (name.endsWith('.ts')) out.push(full);
  }
  return out;
}

/** 源码里直接点名的桥方法：window.__DA_ANDROID__?.foo / bridge.foo( 之类 */
function calledMethods(): Set<string> {
  const names = new Set<string>();
  for (const file of tsFiles(join(ROOT, 'src'))) {
    const src = readFileSync(file, 'utf8');
    for (const m of src.matchAll(/__DA_ANDROID__\??\.([A-Za-z_]\w*)/g)) names.add(m[1]!);
  }
  return names;
}

describe('原生桥契约（端点必须真的转发）', () => {
  it('网页声明的每个桥方法，JsBridgeEndpoint 都要有（否则真机上是 undefined）', () => {
    const missing = [...declaredMethods()].filter((m) => !endpointMethods().has(m)).sort();
    expect(missing).toEqual([]);
  });

  it('网页直接点名的桥方法（含内联类型写法）也要在端点里', () => {
    const missing = [...calledMethods()].filter((m) => !endpointMethods().has(m)).sort();
    expect(missing).toEqual([]);
  });

  it('端点暴露了主题同步方法 setChromeTheme（v155 就丢过这一个）', () => {
    expect(endpointMethods().has('setChromeTheme')).toBe(true);
    expect(declaredMethods().has('setChromeTheme')).toBe(true);
  });
});
