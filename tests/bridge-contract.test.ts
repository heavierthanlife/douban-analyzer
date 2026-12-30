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

/** 只统计真正带 @JavascriptInterface 注解的端点方法（注解漏了网页侧同样是 undefined） */
function endpointAnnotatedMethods(): Set<string> {
  const src = readFileSync(BRIDGE_KT, 'utf8');
  const start = src.indexOf('class JsBridgeEndpoint');
  expect(start).toBeGreaterThan(-1);
  const body = src.slice(start);
  const names = new Set<string>();
  for (const m of body.matchAll(/@JavascriptInterface\s+(?:override\s+)?fun\s+([A-Za-z_]\w*)\s*\(/g)) {
    names.add(m[1]!);
  }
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

  it('端点暴露了 copyText / shareText（v194 之前只加在从未注册的 BridgeHost 上，系统分享/复制恒走失败兜底）', () => {
    expect(endpointAnnotatedMethods().has('copyText')).toBe(true);
    expect(endpointAnnotatedMethods().has('shareText')).toBe(true);
    expect(declaredMethods().has('copyText')).toBe(true);
    expect(declaredMethods().has('shareText')).toBe(true);
  });

  it('shim 声明的每个桥方法在端点里都带 @JavascriptInterface 注解', () => {
    const annotated = endpointAnnotatedMethods();
    const missing = [...declaredMethods()].filter((m) => !annotated.has(m)).sort();
    expect(missing).toEqual([]);
  });

  it('Android 存储前缀不得含 XML 1.0 非法 NUL 字符，同时保留对 v189 旧前缀的平滑迁移', () => {
    const src = readFileSync(BRIDGE_KT, 'utf8');
    const m = /RAW_JSON_PREFIX\s*=\s*"([^"]+)"/.exec(src);
    expect(m?.[1]).toBeTruthy();
    expect(m?.[1]).not.toContain('\\u0000');
    expect(m?.[1]?.startsWith('{')).toBe(false);
    expect(src).toContain('LEGACY_NUL_RAW_PREFIX');
    expect(src).toContain('migrateLegacyNulPrefixes');
  });

  it('KeepAliveService 具备异步启停竞态保护（先 startForeground 再按 desiredActive 自停）', () => {
    const keepAliveKt = readFileSync(
      join(ROOT, 'android/app/src/main/java/com/douban/aianalyzer/KeepAliveService.kt'),
      'utf8',
    );
    expect(keepAliveKt).toContain('desiredActive');
    expect(keepAliveKt).toContain('pendingStart');
    expect(keepAliveKt).toContain('stopSelf(startId)');
  });
});

describe('Android 宿主生命周期与并发回归契约', () => {
  const ROOT = process.cwd();
  const BRIDGE_KT = join(ROOT, 'android/app/src/main/java/com/douban/aianalyzer/AppBridge.kt');
  const MAIN_KT = join(ROOT, 'android/app/src/main/java/com/douban/aianalyzer/MainActivity.kt');
  const KEEP_KT = join(ROOT, 'android/app/src/main/java/com/douban/aianalyzer/KeepAliveService.kt');

  it('Activity 销毁时释放 BridgeHost、停止保活并关闭 Cookie flush 线程池', () => {
    const main = readFileSync(MAIN_KT, 'utf8');
    const bridge = readFileSync(BRIDGE_KT, 'utf8');
    expect(main).toContain('bridgeHost.release()');
    expect(main).toContain('KeepAliveService.update(applicationContext, false, "")');
    expect(main).toContain('cookieFlushExecutor.shutdown()');
    expect(bridge).toContain('fun release()');
    expect(bridge).toContain('httpClient.dispatcher.cancelAll()');
    expect(bridge).toContain('ioExecutor.shutdownNow()');
    expect(bridge).toContain('if (released) return@post');
  });

  it('Cookie 落盘不在主线程同步执行（onPause/离开登录页统一走后台单线程 + 合并请求）', () => {
    const main = readFileSync(MAIN_KT, 'utf8');
    expect(main).not.toMatch(/CookieManager\.getInstance\(\)\.flush\(\)\s*\n\s*CookieManager/);
    expect(main).toContain('private fun scheduleCookieFlush()');
    expect(main).toContain('cookieFlushExecutor.execute');
    // 全类只保留后台线程里的这一处 flush，主线程回调不再直接同步落盘
    const flushCalls = main.match(/CookieManager\.getInstance\(\)\.flush\(\)/g) ?? [];
    expect(flushCalls.length).toBe(1);
    const flushAt = main.indexOf('CookieManager.getInstance().flush()');
    const before = main.slice(Math.max(0, flushAt - 220), flushAt);
    expect(before).toContain('cookieFlushExecutor.execute');
  });

  it('KeepAliveService 启动异常会复位 pended 状态，并在划掉任务时停止服务', () => {
    const keep = readFileSync(KEEP_KT, 'utf8');
    expect(keep).toContain('catch (_: Exception)');
    expect(keep).toContain('pendingStart = false');
    expect(keep).toContain('override fun onTaskRemoved');
    expect(keep).toContain('stopSelf()');
  });

  it('Background 消息并发时按消息携带 senderTabId，不再使用全局 currentSenderTabId', () => {
    const src = readFileSync(join(ROOT, 'src/background/index.ts'), 'utf8');
    expect(src).not.toContain('currentSenderTabId');
    expect(src).toContain('void handleMessage(msg, senderTabId)');
    expect(src).toContain('async function handleMessage(msg: Message, senderTabId?: number)');
  });
});
