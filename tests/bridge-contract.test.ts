/**
 * 原生桥契约（P0-1：消息桥）。
 *
 * window.__DA_ANDROID__ 现在是 shim.ts 在页面里建的 JS 门面，真正落到原生的是
 * MainActivity 通过 addWebMessageListener 注册的 JsBridgeEndpoint.handleMessage。
 * 这里把三处源码对起来：
 *  1. shim.ts 声明/调用的每个桥方法，JsBridgeEndpoint 都有同名转发方法；
 *  2. 每个方法都在 handleMessage 的 dispatch 分支里（否则网页发消息过去是 unknown method）；
 *  3. JS 门面实现了 AndroidBridgeApi 声明的每个方法；
 *  4. 全仓库 Android 源码不再使用 addJavascriptInterface / @JavascriptInterface，
 *     并且注册消息监听器时必须校验 isMainFrame 与 sourceOrigin。
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const ANDROID_JAVA_DIR = join(ROOT, 'android/app/src/main/java/com/douban/aianalyzer');
const BRIDGE_KT = join(ANDROID_JAVA_DIR, 'AppBridge.kt');
const MAIN_KT = join(ANDROID_JAVA_DIR, 'MainActivity.kt');
const SHIM_TS = join(ROOT, 'src/app/shim.ts');

function bridgeSource(): string {
  return readFileSync(BRIDGE_KT, 'utf8');
}

function endpointBody(): string {
  const src = bridgeSource();
  const start = src.indexOf('class JsBridgeEndpoint');
  expect(start).toBeGreaterThan(-1);
  return src.slice(start);
}

/** JsBridgeEndpoint 上的方法名（现在是消息分发调用的转发方法） */
function endpointMethods(): Set<string> {
  const names = new Set<string>();
  for (const m of endpointBody().matchAll(/fun\s+([A-Za-z_]\w*)\s*\(/g)) names.add(m[1]!);
  return names;
}

/** handleMessage 的 when 分支：能接收哪些消息方法名 */
function dispatchedMethods(): Set<string> {
  const names = new Set<string>();
  for (const m of endpointBody().matchAll(/"([A-Za-z_]\w*)"\s*->/g)) names.add(m[1]!);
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

/** createBridgeFacade 返回对象里实现的 key */
function facadeMethods(): Set<string> {
  const src = readFileSync(SHIM_TS, 'utf8');
  const start = src.indexOf('export function createBridgeFacade');
  expect(start).toBeGreaterThan(-1);
  const end = src.indexOf('\n}', start);
  const body = src.slice(start, end);
  const names = new Set<string>();
  for (const m of body.matchAll(/^\s{4}([A-Za-z_]\w*)\s*:/gm)) names.add(m[1]!);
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

function kotlinFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) kotlinFiles(full, out);
    else if (name.endsWith('.kt')) out.push(full);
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

describe('原生桥契约（消息桥端点必须真的转发）', () => {
  it('网页声明的每个桥方法，JsBridgeEndpoint 都要有转发方法', () => {
    const missing = [...declaredMethods()].filter((m) => !endpointMethods().has(m)).sort();
    expect(missing).toEqual([]);
  });

  it('网页直接点名的桥方法（含内联类型写法）也要在端点里', () => {
    const missing = [...calledMethods()].filter((m) => !endpointMethods().has(m)).sort();
    expect(missing).toEqual([]);
  });

  it('shim 声明的每个桥方法都在 handleMessage 的 dispatch 分支里', () => {
    const missing = [...declaredMethods()].filter((m) => !dispatchedMethods().has(m)).sort();
    expect(missing).toEqual([]);
  });

  it('JS 门面 createBridgeFacade 实现了 AndroidBridgeApi 的每个方法', () => {
    const missing = [...declaredMethods()].filter((m) => !facadeMethods().has(m)).sort();
    expect(missing).toEqual([]);
  });

  it('端点暴露了主题同步/剪贴板/分享方法（v155 丢过 setChromeTheme，v194 前丢过 copyText/shareText）', () => {
    const methods = endpointMethods();
    for (const name of ['setChromeTheme', 'copyText', 'shareText']) {
      expect(methods.has(name)).toBe(true);
      expect(declaredMethods().has(name)).toBe(true);
      expect(dispatchedMethods().has(name)).toBe(true);
    }
  });

  it('协议是带 id 的 JSON 请求-回复：handleMessage 解析 m/a 并返回 ok/v 或 ok:false/error', () => {
    const body = endpointBody();
    expect(body).toContain('fun handleMessage(raw: String): String?');
    expect(body).toContain('optString("m"');
    expect(body).toContain('optJSONArray("a")');
    expect(body).toContain('put("ok", true)');
    expect(body).toContain('put("ok", false)');
    expect(body).toContain('put("error"');
    expect(body).toContain('unknown bridge method');
  });
});

describe('Android 桥不再对所有 frame 暴露', () => {
  it('全仓库 Android 源码没有 addJavascriptInterface / @JavascriptInterface', () => {
    const hits: string[] = [];
    for (const file of kotlinFiles(ANDROID_JAVA_DIR)) {
      const src = readFileSync(file, 'utf8');
      // 注释里允许提旧方案，但代码/注解本身不允许出现
      const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
      if (/\baddJavascriptInterface\s*\(/.test(code) || /@JavascriptInterface\b/.test(code)) hits.push(file);
    }
    expect(hits).toEqual([]);
  });

  it('MainActivity 用 WebViewCompat.addWebMessageListener 并校验主 frame 与来源 origin', () => {
    const main = readFileSync(MAIN_KT, 'utf8');
    expect(main).toContain('WebViewCompat.addWebMessageListener');
    expect(main).toContain('WebViewFeature.WEB_MESSAGE_LISTENER');
    expect(main).toContain('if (!isMainFrame) return');
    expect(main).toContain('isAllowedBridgeOrigin(sourceOrigin)');
    expect(main).toContain('WebMessageCompat.TYPE_STRING');
    // 允许来源只包含豆瓣 + appassets；wildcard 不覆盖裸域，必须同时列 douban.com
    expect(main).toContain('"https://*.douban.com"');
    expect(main).toContain('"https://douban.com"');
    expect(main).toContain('"https://appassets.androidplatform.net"');
    expect(main).toContain('const val BRIDGE_OBJECT_NAME = "__DA_NATIVE__"');
    // 5 个 WebView（engine/options/main/detail/mine）都走同一个安装函数
    const installs = main.match(/installNativeBridge\(/g) ?? [];
    expect(installs.length).toBeGreaterThanOrEqual(6); // 1 个定义 + 5 个调用点
  });

  it('桥的 JS 门面只从消息端口取数据，并保留同步 getter 的宿主状态缓存', () => {
    const shim = readFileSync(SHIM_TS, 'utf8');
    expect(shim).toContain('export function createBridgeFacade');
    expect(shim).toContain('export function ensureAndroidBridge');
    expect(shim).toContain('window.__DA_NATIVE__');
    expect(shim).toContain('__DA_HOST_STATE__');
    expect(shim).toContain('getDarkMode: () => state.darkMode === true');
    expect(shim).toContain('getNativeUiMode: () => state.nativeUiMode !== false');
    expect(shim).toContain('getAppVersion: () => state.appVersion');
    expect(shim).toContain("postMessage(JSON.stringify({ id, m: method, a: args }))");
  });

  it('Boot mask 的 domReady 与 evalAsset 回退走原始消息端口（此时 JS 门面尚未创建）', () => {
    const main = readFileSync(MAIN_KT, 'utf8');
    expect(main).toContain("var n = window.__DA_NATIVE__;");
    expect(main).toContain("n.postMessage(JSON.stringify({m:'domReady',a:[]}))");
    expect(main).toContain("n.postMessage(JSON.stringify({m:'evalAsset',a:['content-app.js']}))");
  });

  it('Android 存储前缀不得含 XML 1.0 非法 NUL 字符，同时保留对 v189 旧前缀的平滑迁移', () => {
    const src = bridgeSource();
    const m = /RAW_JSON_PREFIX\s*=\s*"([^"]+)"/.exec(src);
    expect(m?.[1]).toBeTruthy();
    expect(m?.[1]).not.toContain('\\u0000');
    expect(m?.[1]?.startsWith('{')).toBe(false);
    expect(src).toContain('LEGACY_NUL_RAW_PREFIX');
    expect(src).toContain('migrateLegacyNulPrefixes');
  });

  it('KeepAliveService 具备异步启停竞态保护（先 startForeground 再按 desiredActive 自停）', () => {
    const keepAliveKt = readFileSync(join(ANDROID_JAVA_DIR, 'KeepAliveService.kt'), 'utf8');
    expect(keepAliveKt).toContain('desiredActive');
    expect(keepAliveKt).toContain('pendingStart');
    expect(keepAliveKt).toContain('stopSelf(startId)');
  });
});

describe('Android 宿主生命周期与并发回归契约', () => {
  const KEEP_KT = join(ANDROID_JAVA_DIR, 'KeepAliveService.kt');

  it('Activity 销毁时释放 BridgeHost、停止保活并关闭 Cookie flush 线程池', () => {
    const main = readFileSync(MAIN_KT, 'utf8');
    const bridge = bridgeSource();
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

  it('KeepAliveService 覆盖 Android 14/15 前台服务超时回调并立即自停', () => {
    const keep = readFileSync(KEEP_KT, 'utf8');
    expect(keep).toContain('override fun onTimeout(startId: Int)');
    expect(keep).toContain('override fun onTimeout(startId: Int, fgsType: Int)');
    expect(keep).toContain('private fun handleSystemTimeout()');
    expect(keep).toContain('desiredActive = false');
    expect(keep).toContain('stopForeground(STOP_FOREGROUND_REMOVE)');
    expect(keep).toContain('stopSelf()');
  });

  it('详情层清历史只在 post 真正执行且仍是入口页时置位，导航打断后可重试', () => {
    const main = readFileSync(MAIN_KT, 'utf8');
    const blockStart = main.indexOf('if (layer == "detail" && !detailEntryCleared');
    expect(blockStart).toBeGreaterThan(-1);
    const blockEnd = main.indexOf('view.clearHistory()', blockStart);
    const block = main.slice(blockStart, blockEnd);
    expect(block).toContain('view.post');
    expect(block).toContain('if (!detailEntryCleared && samePage(view.url ?: "", detailEntryUrl))');
    // detailEntryCleared = true 必须在 view.post 之后，且受同一个 samePage 条件保护
    expect(block.indexOf('detailEntryCleared = true')).toBeGreaterThan(block.indexOf('view.post'));
  });

  it('IO 提交统一走 submitIo（release 后并发提交不会抛 RejectedExecutionException）', () => {
    const bridge = bridgeSource();
    expect(bridge).toContain('private fun submitIo(task: () -> Unit): Boolean');
    expect(bridge).toContain('if (released) return false');
    // 全类只在 submitIo 内部直接调用 ioExecutor.execute；其余入口走 submitIo { ... }
    expect((bridge.match(/ioExecutor\.execute\s*[({]/g) ?? []).length).toBe(1);
    expect((bridge.match(/submitIo \{/g) ?? []).length).toBeGreaterThanOrEqual(4);
    // 改成 submitIo 后，lambda 内的早退 label 也必须跟着改（return@execute 会编译失败）
    expect(bridge).not.toContain('return@execute');
  });

  it('Background 消息并发时按消息携带 senderTabId，不再使用全局 currentSenderTabId', () => {
    const src = readFileSync(join(ROOT, 'src/background/index.ts'), 'utf8');
    expect(src).not.toContain('currentSenderTabId');
    expect(src).toContain('void handleMessage(msg, senderTabId)');
    expect(src).toContain('async function handleMessage(msg: Message, senderTabId?: number)');
  });
});
