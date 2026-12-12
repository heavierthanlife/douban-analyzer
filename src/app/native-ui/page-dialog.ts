/**
 * 把豆瓣网页自己弹出来的浮层「接」到 App 界面上来。
 *
 * 有些操作天生要走网页的弹层：最典型的就是「收藏 → 选收藏夹」。原页面被我们挪到视口外之后，
 * 这些弹层如果挂在 `#wrapper` 里就等于看不见；挂在 body 上的又可能被我们的界面盖住。
 *
 * 这里做一件事：监听短时间内的新节点，把看起来是弹层的那个搬到 body、抬到最上层、
 * 恢复可点击，用户就能像原生一样在 App 里完成选择。弹层自己关掉后它会被页面移除，不需要我们收尾。
 */

const DIALOG_CLASS = 'da-adopted-dialog';
const CANDIDATE = [
  '[class*="dialog"]',
  '[class*="Dialog"]',
  '[class*="popup"]',
  '[class*="Popup"]',
  '[class*="modal"]',
  '[class*="Modal"]',
  '[class*="layer"]',
  '[class*="overlay"]',
  '[id*="dialog"]',
  '[id*="popup"]',
].join(',');

const ADOPT_CSS = `
.da-adopted-dialog {
  position: fixed !important;
  left: 50% !important;
  top: 50% !important;
  transform: translate(-50%, -50%) !important;
  width: auto !important;
  max-width: 94vw !important;
  max-height: 86vh !important;
  overflow: auto !important;
  z-index: 2147482000 !important;
  opacity: 1 !important;
  visibility: visible !important;
  pointer-events: auto !important;
  display: block !important;
  background: #fff !important;
  color: #1f2328 !important;
  border-radius: 12px !important;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.35) !important;
  padding: 12px !important;
}
html.da-app-dark .da-adopted-dialog {
  background: #1b1f24 !important;
  color: #e6e8eb !important;
  border: 1px solid #2c3138 !important;
}
html.da-app-dark .da-adopted-dialog input,
html.da-app-dark .da-adopted-dialog textarea {
  background: #22262b !important;
  color: #e6e8eb !important;
  border: 1px solid #3a4048 !important;
}
`;

function ensureAdoptStyle(): void {
  if (document.getElementById('da-adopt-style')) return;
  const style = document.createElement('style');
  style.id = 'da-adopt-style';
  style.textContent = ADOPT_CSS;
  (document.head || document.documentElement).appendChild(style);
}

function looksLikeDialog(el: HTMLElement): boolean {
  if (el.closest('#douban-ai-analyzer-host, #da-quick-nav-host, #da-native-root')) return false;
  const rect = el.getBoundingClientRect();
  const area = Math.max(1, rect.width) * Math.max(1, rect.height);
  // 满屏的遮罩不算弹层本体；太小的也不管
  if (rect.width > 0 && rect.height > 0 && area > window.innerWidth * window.innerHeight * 0.92) return false;
  if (rect.width > 0 && rect.width < 80) return false;
  // 必须有可交互内容，避免把纯样式容器搬上来
  return Boolean(el.querySelector('button, a, input, textarea, select, label'));
}

function adopt(el: HTMLElement): HTMLElement {
  ensureAdoptStyle();
  if (el.parentElement && el.parentElement !== document.body) {
    document.body.appendChild(el);
  }
  el.classList.add(DIALOG_CLASS);
  // 有的弹层自带内联定位，会被我们的类压住；这里再显式抬起
  el.style.setProperty('z-index', '2147482000', 'important');
  el.style.setProperty('position', 'fixed', 'important');
  el.style.setProperty('pointer-events', 'auto', 'important');
  el.style.setProperty('opacity', '1', 'important');
  el.style.setProperty('visibility', 'visible', 'important');
  return el;
}

/**
 * 等一小会儿，看页面上有没有新弹出的浮层；有就接到界面上来。
 *
 * @returns 承接过来的弹层（用不到就自己消失），没有就是 null
 */
export function watchForPageDialog(timeoutMs = 1200): Promise<HTMLElement | null> {
  // 构造器要从页面所在的 realm 取：跨 realm 的 MutationObserver 用不了
  const ObserverCtor =
    (window as unknown as { MutationObserver?: typeof MutationObserver }).MutationObserver ??
    (globalThis as unknown as { MutationObserver?: typeof MutationObserver }).MutationObserver;
  if (!ObserverCtor) return Promise.resolve(null);
  ensureAdoptStyle();

  // 打开前已经存在的弹层不算「这次弹出的」
  const preexisting = new Set<Element>(Array.from(document.body.querySelectorAll(CANDIDATE)));

  return new Promise((resolve) => {
    let settled = false;
    let kickoff: number | null = null;
    const finish = (el: HTMLElement | null): void => {
      if (settled) return;
      settled = true;
      observer.disconnect();
      window.clearTimeout(timer);
      if (kickoff !== null) window.clearTimeout(kickoff);
      resolve(el);
    };

    const check = (): void => {
      // 已经结束的观察者绝不能再动页面：换页/换状态后它读到的会是新的 document
      if (settled) return;
      for (const el of Array.from(document.body.querySelectorAll<HTMLElement>(CANDIDATE))) {
        if (preexisting.has(el)) continue;
        if (el.classList.contains(DIALOG_CLASS)) continue;
        if (!looksLikeDialog(el)) continue;
        finish(adopt(el));
        return;
      }
    };

    const observer = new ObserverCtor(() => check());
    observer.observe(document.body, { childList: true, subtree: true });
    const timer = window.setTimeout(() => finish(null), timeoutMs);
    // 有些弹层是同步插进来的，观察器来不及触发
    kickoff = window.setTimeout(check, 30);
  });
}

/**
 * 找「收藏夹 / 豆列」这类**已经存在于页面里、只是刚被显示出来**的弹层。
 *
 * 实测：点收藏之后页面**一个网络请求都不发**（日志里是 `(页面没发请求)`），
 * 说明收藏夹弹层是服务端预渲染在页面里、点一下只切显示状态。
 * 只监听「新增节点」是抓不到它的，所以这里改成主动扫描。
 */
export function findCollectDialog(doc: Document = document): HTMLElement | null {
  const scope = doc.querySelector('#wrapper') ?? doc.body;
  if (!scope) return null;
  for (const el of Array.from(scope.querySelectorAll<HTMLElement>(CANDIDATE))) {
    if (el.closest('#douban-ai-analyzer-host, #da-quick-nav-host, #da-native-root')) continue;
    const text = (el.textContent ?? '').replace(/\s+/g, '');
    // 必须真的是「选收藏夹 / 豆列」的界面，避免把普通区块搬上来
    if (!/收藏夹|豆列|收藏到/.test(text)) continue;
    if (!el.querySelector('a[href*="/doulist/"], button, input[type="checkbox"], input[type="radio"]')) continue;
    return el;
  }
  return null;
}

/** 把一个已存在的弹层接到界面上（暴露给收藏流程用） */
export function adoptCollectDialog(doc: Document = document): HTMLElement | null {
  const dialog = findCollectDialog(doc);
  if (!dialog) return null;
  return adopt(dialog);
}

/** 测试用：清掉所有已承接的弹层样式与标记 */
export function resetAdoptedDialogs(): void {
  for (const el of Array.from(document.querySelectorAll(`.${DIALOG_CLASS}`))) {
    el.classList.remove(DIALOG_CLASS);
    (el as HTMLElement).removeAttribute('style');
  }
  document.getElementById('da-adopt-style')?.remove();
}
