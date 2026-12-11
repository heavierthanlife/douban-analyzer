/**
 * 帖子/小组页面的常驻快捷导航浮控条（Shadow DOM 隔离）：
 *  - ⬆️ 回到顶部（主楼 / AI 按钮）
 *  - 📄 触屏选页翻页（在任意位置直接看当前页/总页数，点击弹出所有页码网格一键跳转）
 *  - ⬇️ 直达底部（最后一楼 / 回复输入框）
 *
 * 位置刻意摆在右下角 AI 按钮正上方（right: 12px; bottom: 64px），
 * 绝不和右下角的 🤖 AI 分析 / 🎵 批量分析按钮重合。
 */

import { setNativeOverlayLock } from './overlay-lock.js';

export interface PaginatorInfo {
  currentPage: number;
  totalPages: number;
  step: number;
  prevUrl: string | null;
  nextUrl: string | null;
  pageUrl: (page: number) => string;
}

const QUICK_NAV_HOST_ID = 'da-quick-nav-host';

/** 从豆瓣桌面版 .paginator DOM 中解析分页状态与跳转规律 */
export function parsePaginator(doc: Document = document, currentHref: string = window.location.href): PaginatorInfo | null {
  const pag = doc.querySelector('.paginator');
  if (!pag) return null;

  const thisEl = pag.querySelector('.thispage');
  const currentPage = Math.max(1, Number.parseInt((thisEl?.textContent ?? '').trim(), 10) || 1);

  const linkMap = new Map<number, string>();
  let maxPage = currentPage;
  let inferredStep = 0;

  const totalAttr = Number.parseInt(thisEl?.getAttribute('data-total-page') ?? '', 10);
  if (totalAttr > maxPage) maxPage = totalAttr;

  const resolveUrl = (href: string): string => {
    try {
      return new URL(href, currentHref).toString();
    } catch {
      return href;
    }
  };

  for (const a of Array.from(pag.querySelectorAll<HTMLAnchorElement>('a[href]'))) {
    if (a.closest('.prev') || a.closest('.next')) continue;
    const label = (a.textContent ?? '').trim();
    const num = Number.parseInt(label, 10);
    if (!Number.isFinite(num) || String(num) !== label || num < 1) continue;
    const abs = resolveUrl(a.getAttribute('href') ?? '');
    linkMap.set(num, abs);
    if (num > maxPage) maxPage = num;

    if (!inferredStep && num >= 2) {
      try {
        const start = Number.parseInt(new URL(abs).searchParams.get('start') ?? '', 10);
        if (Number.isFinite(start) && start > 0) {
          inferredStep = Math.round(start / (num - 1));
        }
      } catch {
        /* 忽略 */
      }
    }
  }

  if (maxPage <= 1 && linkMap.size === 0) return null;
  if (!inferredStep) {
    // 兜底默认步长：帖子 100 / 小组列表 25
    inferredStep = /\/group\/topic\//.test(currentHref) ? 100 : 25;
  }

  const pageUrl = (page: number): string => {
    const p = Math.max(1, Math.min(maxPage, page));
    const exact = linkMap.get(p);
    if (exact) return exact;
    try {
      const u = new URL(currentHref);
      if (p === 1) {
        u.searchParams.delete('start');
      } else {
        u.searchParams.set('start', String((p - 1) * inferredStep));
      }
      return u.toString();
    } catch {
      return currentHref;
    }
  };

  const prevHref = pag.querySelector<HTMLAnchorElement>('.prev a[href]')?.getAttribute('href');
  const nextHref = pag.querySelector<HTMLAnchorElement>('.next a[href]')?.getAttribute('href');

  const prevUrl = prevHref ? resolveUrl(prevHref) : currentPage > 1 ? pageUrl(currentPage - 1) : null;
  const nextUrl = nextHref ? resolveUrl(nextHref) : currentPage < maxPage ? pageUrl(currentPage + 1) : null;

  return {
    currentPage,
    totalPages: maxPage,
    step: inferredStep,
    prevUrl,
    nextUrl,
    pageUrl,
  };
}

export function shouldShowQuickNav(href: string): boolean {
  // 仅在具体小组、帖子楼内与搜索页显示跳楼/翻页胶囊；私信（豆邮）、设置与我的小组目录不需要
  try {
    const u = new URL(href);
    if (!/douban\.com$/i.test(u.hostname)) return false;
    const p = u.pathname;
    if (/^\/group\/(?:mine\/?|people\/[^/]+(?:\/joins)?\/?)?$/i.test(p)) return false;
    return /^\/(?:group\/.+|search\/?)/i.test(p);
  } catch {
    return false;
  }
}

const NAV_CSS = `
:host { all: initial; }
.qn-stack {
  position: fixed;
  right: 12px;
  bottom: 62px;
  z-index: 2147482900;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  font: 12px/1.2 system-ui, -apple-system, "PingFang SC", sans-serif;
}
.qn-btn {
  min-width: 40px;
  height: 34px;
  padding: 0 8px;
  border-radius: 17px;
  border: 1px solid rgba(0, 0, 0, 0.12);
  background: rgba(255, 255, 255, 0.92);
  color: #1f2328;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
  backdrop-filter: blur(6px);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font: inherit;
  font-weight: 600;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.qn-btn:active {
  transform: scale(0.94);
  background: #eaf6ec;
}
.qn-page {
  color: #008f17;
  border-color: rgba(0, 181, 29, 0.35);
  font-variant-numeric: tabular-nums;
}
.qn-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483010;
  background: rgba(0, 0, 0, 0.38);
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.qn-sheet {
  width: 100%;
  max-width: 520px;
  max-height: 70vh;
  background: #fff;
  color: #1f2328;
  border-radius: 16px 16px 0 0;
  padding: 14px 14px calc(22px + env(safe-area-inset-bottom, 0px));
  box-shadow: 0 -6px 28px rgba(0, 0, 0, 0.18);
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-sizing: border-box;
}
.qn-sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14px;
  font-weight: 650;
}
.qn-close {
  border: none;
  background: transparent;
  font-size: 18px;
  color: #6b7770;
  padding: 4px 8px;
  cursor: pointer;
}
.qn-bar {
  display: flex;
  gap: 8px;
}
.qn-bar button {
  flex: 1;
  height: 38px;
  border-radius: 9px;
  border: 1px solid #dfe8df;
  background: #f6faf6;
  color: #1f2328;
  font: 600 13.5px/1 system-ui, sans-serif;
  cursor: pointer;
}
.qn-bar button:disabled {
  opacity: 0.4;
}
.qn-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(52px, 1fr));
  gap: 8px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 2px 0;
}
.qn-cell {
  height: 38px;
  border-radius: 8px;
  border: 1px solid #e3e8e3;
  background: #fff;
  color: #1f2328;
  font: 500 14px/1 system-ui, sans-serif;
  cursor: pointer;
}
.qn-cell.active {
  background: #00b51d;
  border-color: #00b51d;
  color: #fff;
  font-weight: 700;
}
`;

export function mountQuickNav(doc: Document = document): void {
  if (!shouldShowQuickNav(window.location.href)) return;
  // 准原生界面自带页码胶囊与上下翻页；再挂一份原网页胶囊会被误点成「跳页 → 新页面」，
  // 返回键就会变成「回退到楼的上一页」而不是回小组。
  if (doc.getElementById('da-native-root')) return;
  if (doc.getElementById(QUICK_NAV_HOST_ID)) return;

  const host = doc.createElement('div');
  host.id = QUICK_NAV_HOST_ID;
  const shadow = host.attachShadow({ mode: 'open' });

  const info = parsePaginator(doc, window.location.href);

  const styleEl = doc.createElement('style');
  styleEl.textContent = NAV_CSS;
  shadow.appendChild(styleEl);

  const stack = doc.createElement('div');
  stack.className = 'qn-stack';

  const topBtn = doc.createElement('button');
  topBtn.className = 'qn-btn';
  topBtn.type = 'button';
  topBtn.setAttribute('aria-label', '回到顶部');
  topBtn.title = '回到顶部';
  topBtn.textContent = '⬆️';
  topBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  stack.appendChild(topBtn);

  let pageBtn: HTMLButtonElement | null = null;
  if (info && info.totalPages > 1) {
    pageBtn = doc.createElement('button');
    pageBtn.className = 'qn-btn qn-page';
    pageBtn.type = 'button';
    pageBtn.setAttribute('aria-label', '选页翻页');
    pageBtn.textContent = `${info.currentPage}/${info.totalPages}`;
    pageBtn.addEventListener('click', () => openPagePicker(shadow, info));
    stack.appendChild(pageBtn);
  }

  const botBtn = doc.createElement('button');
  botBtn.className = 'qn-btn';
  botBtn.type = 'button';
  botBtn.setAttribute('aria-label', '到底部');
  botBtn.title = '直达底部 / 回复区';
  botBtn.textContent = '⬇️';
  botBtn.addEventListener('click', () => {
    // 优先滚到回复框或页脚，无回复框则滚到底部
    const target =
      doc.querySelector<HTMLElement>('.comment-form, #reply_form, .paginator') ??
      doc.documentElement;
    if (target === doc.documentElement) {
      window.scrollTo({ top: Math.max(doc.body.scrollHeight, doc.documentElement.scrollHeight), behavior: 'smooth' });
    } else {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });
  stack.appendChild(botBtn);

  shadow.appendChild(stack);
  (doc.body || doc.documentElement).appendChild(host);
}

function openPagePicker(shadow: ShadowRoot, info: PaginatorInfo): void {
  shadow.querySelector('.qn-backdrop')?.remove();

  // 打开翻页栏时让右下角 AI 分析按钮暂避，绝不挡住第 5 / 10 页
  const aiHost = document.getElementById('douban-ai-analyzer-host');
  const prevAiVis = aiHost?.style.visibility ?? '';
  if (aiHost) aiHost.style.visibility = 'hidden';

  const closePicker = (): void => {
    setNativeOverlayLock('qnav', false);
    backdrop.remove();
    if (aiHost) aiHost.style.visibility = prevAiVis;
  };

  const backdrop = document.createElement('div');
  backdrop.className = 'qn-backdrop';

  const sheet = document.createElement('div');
  sheet.className = 'qn-sheet';

  const head = document.createElement('div');
  head.className = 'qn-sheet-head';
  head.innerHTML = `<span>跳转页码（第 ${info.currentPage} / ${info.totalPages} 页）</span>`;
  const closeBtn = document.createElement('button');
  closeBtn.className = 'qn-close';
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', closePicker);
  head.appendChild(closeBtn);
  sheet.appendChild(head);

  const bar = document.createElement('div');
  bar.className = 'qn-bar';
  const prevBtn = document.createElement('button');
  prevBtn.textContent = '‹ 上一页';
  prevBtn.disabled = !info.prevUrl;
  prevBtn.addEventListener('click', () => {
    if (info.prevUrl) {
      closePicker();
      window.location.href = info.prevUrl;
    }
  });
  const nextBtn = document.createElement('button');
  nextBtn.textContent = '下一页 ›';
  nextBtn.disabled = !info.nextUrl;
  nextBtn.addEventListener('click', () => {
    if (info.nextUrl) {
      closePicker();
      window.location.href = info.nextUrl;
    }
  });
  bar.appendChild(prevBtn);
  bar.appendChild(nextBtn);
  sheet.appendChild(bar);

  const grid = document.createElement('div');
  grid.className = 'qn-grid';
  for (let p = 1; p <= info.totalPages; p += 1) {
    const cell = document.createElement('button');
    cell.className = p === info.currentPage ? 'qn-cell active' : 'qn-cell';
    cell.textContent = String(p);
    cell.addEventListener('click', () => {
      closePicker();
      if (p !== info.currentPage) window.location.href = info.pageUrl(p);
    });
    grid.appendChild(cell);
  }
  sheet.appendChild(grid);

  backdrop.appendChild(sheet);
  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) closePicker();
  });
  shadow.appendChild(backdrop);
  setNativeOverlayLock('qnav', true, closePicker);
}
