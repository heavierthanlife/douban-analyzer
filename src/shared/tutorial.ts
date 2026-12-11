/**
 * 分页面教程引擎。
 *
 * 为什么不是"一个总教程"：用户在不同页面上要干的事完全不一样。
 * 楼内页要讲怎么分析、怎么看原文、怎么追问；论坛页要讲批量分析和组内汇总；
 * 设置页要讲供应商、Key、预算、词典、导出。把这三套塞进一个向导，
 * 结果就是每一页都在讲另外两页的事，等于没讲。
 *
 * 所以：每套教程只在自己那个页面上自动出现一次，看过（或直接关掉）就不再打扰；
 * 想重看去设置页的「教程」卡片里点。
 *
 * 这个文件不依赖任何页面样式：overlay 自带一份内联 `<style>`，
 * 所以同一套代码在 strategies page（普通 DOM）和面板（Shadow DOM）里长得一样。
 */

import type { TourScope } from './tutorial-steps.js';

export const TOUR_SEEN_KEY = 'tutorialSeen';
/** 旧版「三分钟上手」的标记：已经看过的人不该再被新教程弹一次 */
const LEGACY_SEEN_KEY = 'onboardingSeenAt';

export type TourSeen = Partial<Record<TourScope, number>>;

export interface TourStep {
  title: string;
  /** 步骤正文（静态 HTML 常量，不接受运行时拼接的用户输入） */
  body: string;
  /** 要高亮的元素选择器；不填就居中显示 */
  anchor?: string;
  place?: 'auto' | 'top' | 'bottom';
}

export interface OpenTourOptions {
  scope: TourScope;
  steps: TourStep[];
  /** overlay 挂到哪：面板传 .da-root，设置页传 document.body */
  mount: HTMLElement;
  /** 锚点查找范围 */
  queryRoot: ParentNode;
  /** 宿主是不是深色主题 */
  dark?: boolean;
  /** 关闭（含跳过）时回调，用来记 seen */
  onClose?: () => void;
}

export interface TourHandle {
  close: () => void;
  /** 当前第几步（0 起），给测试用 */
  index: () => number;
}

export function tourScopeLabel(scope: TourScope): string {
  if (scope === 'options') return '设置页';
  if (scope === 'group') return '论坛页（小组列表）';
  return '楼内页（帖子）';
}

export async function readTourSeen(): Promise<TourSeen> {
  try {
    const got = (await chrome.storage.local.get(TOUR_SEEN_KEY)) as Record<string, unknown>;
    const raw = got[TOUR_SEEN_KEY];
    return raw && typeof raw === 'object' ? (raw as TourSeen) : {};
  } catch {
    return {};
  }
}

export async function hasSeenTour(scope: TourScope): Promise<boolean> {
  const seen = await readTourSeen();
  if (typeof seen[scope] === 'number') return true;
  // 兼容：老版本只记了一个 onboardingSeenAt，等价于"看过设置页那套"
  if (scope !== 'options') return false;
  try {
    const got = (await chrome.storage.local.get(LEGACY_SEEN_KEY)) as Record<string, unknown>;
    return typeof got[LEGACY_SEEN_KEY] === 'number';
  } catch {
    return false;
  }
}

export async function markTourSeen(scope: TourScope): Promise<void> {
  try {
    const seen = await readTourSeen();
    await chrome.storage.local.set({ [TOUR_SEEN_KEY]: { ...seen, [scope]: Date.now() } });
  } catch {
    /* 存不进去最多下次再弹一次，不影响使用 */
  }
}

export async function clearTourSeen(): Promise<void> {
  try {
    await chrome.storage.local.set({ [TOUR_SEEN_KEY]: {} });
  } catch {
    /* 忽略 */
  }
}

/** 悬浮卡片的尺寸约束，和 CSS 保持一致 */
const CARD_MAX_W = 460;
const CARD_MARGIN = 12;
const GAP = 14;

function styleBlock(): string {
  return `
    .tour-root, .tour-root * { box-sizing: border-box; }
    .tour-root {
      position: fixed; inset: 0; z-index: 2147483006;
      pointer-events: auto;
      font: 14px/1.65 system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
    }
    .tour-scrim { position: absolute; inset: 0; background: rgba(12, 16, 20, 0.42); }
    .tour-scrim.cut { background: transparent; box-shadow: 0 0 0 9999px rgba(12, 16, 20, 0.42); }
    .tour-spot {
      position: absolute; border-radius: 10px;
      border: 2px solid #2e7d32;
      box-shadow: 0 0 0 4px rgba(46, 125, 50, 0.22);
      transition: all 0.12s ease;
    }
    .tour-card {
      position: absolute; width: ${CARD_MAX_W}px; max-width: calc(100vw - ${CARD_MARGIN * 2}px);
      max-height: calc(100vh - ${CARD_MARGIN * 2}px);
      overflow-y: auto;
      background: #fff; color: #1f2328;
      border: 1px solid #e3e6ea; border-radius: 14px;
      padding: 16px 18px 14px;
      box-shadow: 0 18px 50px rgba(0, 0, 0, 0.26);
      pointer-events: auto;
    }
    .tour-root.dark .tour-card { background: #22262b; color: #e6e8eb; border-color: #3a4048; }
    .tour-head { display: flex; align-items: flex-start; gap: 10px; }
    .tour-title { flex: 1; font-size: 15.5px; font-weight: 650; line-height: 1.45; }
    .tour-x {
      border: none; background: transparent; cursor: pointer;
      color: #6e7781; font-size: 15px; line-height: 1; padding: 4px;
    }
    .tour-root.dark .tour-x { color: #9aa4af; }
    .tour-dots { display: flex; gap: 5px; margin: 10px 0 12px; flex-wrap: wrap; }
    .tour-dots i { width: 20px; height: 3px; border-radius: 2px; background: #e3e6ea; }
    .tour-dots i.on { background: #2e7d32; }
    .tour-root.dark .tour-dots i { background: #3a4048; }
    .tour-root.dark .tour-dots i.on { background: #81c784; }
    .tour-body { font-size: 13px; }
    .tour-body ul, .tour-body ol { margin: 0 0 8px; padding-left: 20px; }
    .tour-body li { margin-bottom: 4px; }
    .tour-body code {
      background: rgba(127, 127, 127, 0.14); border-radius: 4px;
      padding: 1px 5px; font: 12px/1 ui-monospace, monospace;
    }
    .tour-body kbd {
      border: 1px solid #d5d9dd; border-radius: 4px; padding: 1px 5px;
      font: 11px/1 ui-monospace, monospace; background: #f3f5f7;
    }
    .tour-root.dark .tour-body kbd { border-color: #3a4048; background: #2b3036; }
    .tour-tip {
      font-size: 12.5px; line-height: 1.7; margin-top: 6px;
      border: 1px dashed #d5d9dd; border-radius: 9px; padding: 9px 11px; color: #4a535c;
    }
    .tour-root.dark .tour-tip { border-color: #3a4048; color: #b6bfc8; }
    .tour-warn {
      font-size: 12.5px; line-height: 1.7; margin-bottom: 8px;
      border: 1px solid rgba(179, 38, 30, 0.35); background: rgba(179, 38, 30, 0.07);
      border-radius: 9px; padding: 9px 11px;
    }
    .tour-warn > b { color: #b3261e; }
    .tour-root.dark .tour-warn { border-color: rgba(240, 138, 132, 0.4); background: rgba(240, 138, 132, 0.1); }
    .tour-root.dark .tour-warn > b { color: #f08a84; }
    .tour-foot { display: flex; align-items: center; gap: 8px; margin-top: 14px; }
    .tour-foot .tour-count { flex: 1; text-align: center; font-size: 12px; color: #6e7781; }
    .tour-root.dark .tour-foot .tour-count { color: #9aa4af; }
    .tour-foot button {
      font: inherit; padding: 7px 14px; border-radius: 9px; cursor: pointer;
      border: 1px solid #d5d9dd; background: transparent; color: inherit;
    }
    .tour-root.dark .tour-foot button { border-color: #3a4048; }
    .tour-foot button.primary { background: #2e7d32; border-color: #2e7d32; color: #fff; }
    .tour-root.dark .tour-foot button.primary { background: #4caf50; border-color: #4caf50; color: #10230f; }
    .tour-foot button[disabled] { opacity: 0.45; cursor: default; }
    .tour-hint { margin-top: 8px; font-size: 11.5px; color: #8a939b; text-align: center; }
  `;
}

/**
 * 打开一套教程。返回句柄，调用方一般直接丢掉（关闭由 UI 自己处理）。
 */
export function openTour(opts: OpenTourOptions): TourHandle {
  opts.mount.querySelector('.tour-root')?.remove();

  let index = 0;
  let closed = false;

  const root = document.createElement('div');
  root.className = 'tour-root';
  if (opts.dark) root.classList.add('dark');
  root.innerHTML = `
    <style>${styleBlock()}</style>
    <div class="tour-scrim"></div>
    <div class="tour-spot" hidden></div>
    <section class="tour-card" role="dialog" aria-modal="true" aria-label="教程">
      <div class="tour-head">
        <strong class="tour-title"></strong>
        <button class="tour-x" data-tour="close" aria-label="关闭教程">✕</button>
      </div>
      <div class="tour-dots" data-tour="dots"></div>
      <div class="tour-body"></div>
      <div class="tour-foot">
        <button data-tour="prev">上一步</button>
        <span class="tour-count"></span>
        <button class="primary" data-tour="next"></button>
      </div>
      <div class="tour-hint">关掉之后不再自动出现，设置页「教程」里随时能重看</div>
    </section>`;

  const q = <T extends HTMLElement>(sel: string): T =>
    root.querySelector<T>(sel) as T;

  const close = (): void => {
    if (closed) return;
    closed = true;
    root.remove();
    document.removeEventListener('keydown', onKey, true);
    opts.onClose?.();
  };

  /** 把卡片摆到锚点旁边；没有锚点就居中 */
  const place = (): void => {
    const card = q<HTMLElement>('.tour-card');
    const spot = q<HTMLElement>('.tour-spot');
    const scrim = q<HTMLElement>('.tour-scrim');
    const step = opts.steps[index];
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardW = Math.min(CARD_MAX_W, vw - CARD_MARGIN * 2);

    const anchor = step?.anchor;
    const target = anchor ? opts.queryRoot.querySelector<HTMLElement>(anchor) : null;
    if (!target) {
      spot.hidden = true;
      scrim.classList.remove('cut');
      card.style.left = `${Math.round((vw - cardW) / 2)}px`;
      card.style.top = '';
      card.style.bottom = '';
      // 居中：用 transform 更稳，但这里直接用 top 计算，避免和 clamp 冲突
      const h = card.offsetHeight;
      card.style.top = `${Math.max(CARD_MARGIN, Math.round((vh - h) / 2))}px`;
      return;
    }

    const rect = target.getBoundingClientRect();
    spot.hidden = false;
    spot.style.left = `${Math.round(rect.left - 6)}px`;
    spot.style.top = `${Math.round(rect.top - 6)}px`;
    spot.style.width = `${Math.round(rect.width + 12)}px`;
    spot.style.height = `${Math.round(rect.height + 12)}px`;

    const cardH = card.offsetHeight;
    const spaceBelow = vh - rect.bottom;
    const spaceAbove = rect.top;
    const prefer = step?.place ?? 'auto';
    const below =
      prefer === 'bottom' ||
      (prefer === 'auto' && (spaceBelow >= cardH + GAP + CARD_MARGIN || spaceBelow >= spaceAbove));
    let top = below ? rect.bottom + GAP : rect.top - cardH - GAP;
    top = Math.max(CARD_MARGIN, Math.min(top, vh - cardH - CARD_MARGIN));

    let left = rect.left + rect.width / 2 - cardW / 2;
    left = Math.max(CARD_MARGIN, Math.min(left, vw - cardW - CARD_MARGIN));

    card.style.left = `${Math.round(left)}px`;
    card.style.top = `${Math.round(top)}px`;
    card.style.bottom = '';
  };

  const render = (): void => {
    const step = opts.steps[index];
    if (!step) {
      close();
      return;
    }
    q('.tour-title').textContent = step.title;
    q('.tour-body').innerHTML = step.body;
    const isLast = index >= opts.steps.length - 1;
    q<HTMLButtonElement>('[data-tour="next"]').textContent = isLast ? '知道了' : '下一步';
    q<HTMLButtonElement>('[data-tour="prev"]').disabled = index === 0;
    q('.tour-count').textContent = `${index + 1} / ${opts.steps.length}`;
    q('[data-tour="dots"]').innerHTML = opts.steps
      .map((_, i) => `<i class="${i === index ? 'on' : ''}"></i>`)
      .join('');

    // 先把卡片放出来再量高度，否则 offsetHeight 恒为 0
    if (step.anchor) {
      const target = opts.queryRoot.querySelector<HTMLElement>(step.anchor);
      target?.scrollIntoView?.({ block: 'center', behavior: 'auto' });
    }
    place();
  };

  const onKey = (ev: KeyboardEvent): void => {
    if (ev.key === 'Escape') {
      ev.stopPropagation();
      close();
    } else if (ev.key === 'ArrowRight' && index < opts.steps.length - 1) {
      index += 1;
      render();
    } else if (ev.key === 'ArrowLeft' && index > 0) {
      index -= 1;
      render();
    }
  };

  root.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement;
    const act = target.closest<HTMLElement>('[data-tour]')?.dataset['tour'];
    if (act === 'close') close();
    else if (act === 'prev' && index > 0) {
      index -= 1;
      render();
    } else if (act === 'next') {
      if (index >= opts.steps.length - 1) close();
      else {
        index += 1;
        render();
      }
    }
  });
  // 点遮罩也能逃出去：教程不该把人关在里面
  root.querySelector('.tour-scrim')?.addEventListener('click', close);

  document.addEventListener('keydown', onKey, true);
  opts.mount.appendChild(root);
  render();
  // 首帧量高度可能还没算完（字体/布局），下一帧再摆一次
  if (typeof globalThis.requestAnimationFrame === 'function') {
    globalThis.requestAnimationFrame(() => !closed && place());
  }

  return { close, index: () => index };
}
