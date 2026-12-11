import { copyTextToClipboard } from './clipboard.js';
import { escapeHtml } from '../../shared/text.js';
import { renderFollowupMarkdown } from '../../shared/markdown-render.js';
import { setNativeOverlayLock } from '../../app/overlay-lock.js';

/**
 * 组内汇总抽屉：只读历史里的分析结果，不调用模型。
 * 展示 Markdown 源码（可直接复制走），并提供 7/30 天切换。
 */

export interface DigestDrawerDeps {
  groupId: string;
  groupName: string;
  /** 挂到 Shadow DOM 里的根节点，主题变量才生效 */
  container: HTMLElement;
  send: <T>(msg: unknown) => Promise<T>;
  toast: (message: string) => void;
}

interface DigestResponse {
  ok?: boolean;
  error?: string;
  markdown?: string;
  posts?: number;
  floors?: number;
  missing?: number;
}

export function openDigestDrawer(deps: DigestDrawerDeps): { close: () => void } {
  const backdrop = document.createElement('div');
  backdrop.className = 'da-drawer-backdrop';
  backdrop.innerHTML = `<section class="da-drawer" role="dialog" aria-label="组内汇总">
    <header class="da-drawer-head">
      <div>
        <div class="da-drawer-title">📅 组内汇总</div>
        <div class="da-drawer-sub" data-role="sub">只汇总已有分析结果，不调用模型</div>
      </div>
      <button class="da-icon" data-act="close" title="关闭">✕</button>
    </header>
    <div class="da-drawer-toolbar">
      <select class="da-input" data-role="days" aria-label="汇总范围">
        <option value="7">最近 7 天</option>
        <option value="30">最近 30 天</option>
        <option value="90">最近 90 天</option>
        <option value="limit:10">最近 10 帖</option>
        <option value="limit:20">最近 20 帖</option>
        <option value="limit:50">最近 50 帖</option>
      </select>
      <button class="da-mini" data-act="refresh">重新生成</button>
      <button class="da-mini" data-act="copy">📋 复制 Markdown</button>
    </div>
    <div class="da-drawer-body" data-role="body">
      <div class="da-muted">读取中…</div>
    </div>
  </section>`;

  const body = backdrop.querySelector<HTMLElement>('[data-role="body"]');
  const sub = backdrop.querySelector<HTMLElement>('[data-role="sub"]');
  const daysSel = backdrop.querySelector<HTMLSelectElement>('[data-role="days"]');
  let markdown = '';

  const close = (): void => {
    setNativeOverlayLock('digest', false);
    backdrop.remove();
  };

  async function load(): Promise<void> {
    if (body) body.innerHTML = '<div class="da-muted">读取中…</div>';
    try {
      const raw = daysSel?.value ?? '7';
      const limitMode = raw.startsWith('limit:');
      const limit = limitMode ? Number(raw.slice(6)) || 20 : undefined;
      const res = await deps.send<DigestResponse>({
        type: 'digest:group',
        groupId: deps.groupId,
        groupName: deps.groupName,
        ...(limitMode ? { limit } : { days: Number(raw) || 7 }),
      });
      if (res.ok === false) throw new Error(res.error ?? '生成失败');
      markdown = res.markdown ?? '';
      if (body) {
        body.innerHTML = `<div class="da-digest-rich" data-role="md">${renderFollowupMarkdown(markdown)}</div>`;
      }
      if (sub) {
        const gap = res.missing && res.missing > 0 ? ` · ⚠️ 还有 ${res.missing} 帖没分析` : '';
        sub.textContent = `覆盖 ${res.posts ?? 0} 个帖子 · ${res.floors ?? 0} 层 · 只汇总已有分析结果，不调用模型${gap}`;
      }
    } catch (err) {
      if (body) {
        body.innerHTML = `<div class="da-muted">生成失败：${escapeHtml(
          err instanceof Error ? err.message : String(err),
        )}</div>`;
      }
    }
  }

  backdrop.addEventListener('click', (ev) => {
    const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-act]');
    const act = el?.dataset['act'];
    if (act === 'close') {
      close();
      return;
    }
    if (act === 'refresh') {
      void load();
      return;
    }
    if (act === 'copy') {
      if (!markdown) {
        deps.toast('还没有可复制的内容');
        return;
      }
      void copyTextToClipboard(markdown).then((ok) =>
        deps.toast(ok ? '已复制汇总 Markdown' : '复制失败：请手动选择文本'),
      );
    }
  });
  // 点背景关闭
  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) close();
  });
  daysSel?.addEventListener('change', () => void load());

  deps.container.appendChild(backdrop);
  setNativeOverlayLock('digest', true, close);
  void load();
  return { close };
}
