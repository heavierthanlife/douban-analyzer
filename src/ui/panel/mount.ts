import type { ProgressStage } from '../../shared/types.js';
import panelCss from './styles.css';
import { openLexiconDrawer } from './lexicon-drawer.js';
import { openHistoryPanel } from './history-panel.js';
import { hasSeenTour, markTourSeen, openTour } from '../../shared/tutorial.js';
import { tourFor, type TourScope } from '../../shared/tutorial-steps.js';
import { createBatchPanel, type BatchPanelHandle } from './batch-panel.js';
import {
  currentGroupId,
  currentGroupName,
  extractTopicPostDate,
  findGroupFromTopicDom,
  normalizePostDate,
} from './group-scan.js';
import type { BatchSnapshot } from '../../background/batch.js';
import type { TaskSnapshot } from '../../background/tasks.js';
import {
  createTaskWatcher,
  isActive,
  payloadFromHistory,
  sendMsg,
  type TaskWatcher,
} from './task-client.js';
import {
  renderBody,
  renderCitationCard,
  renderPlainText,
  renderShell,
  stripCategoryPrefix,
  type AnalyzePayload,
  type PanelState,
} from './render.js';
import { escapeHtml } from '../../shared/text.js';
import { resultToMarkdown } from '../../shared/export-markdown.js';
import { openDigestDrawer } from './digest-drawer.js';
import { setNativeOverlayLock } from '../../app/overlay-lock.js';
import { buildShareCard } from '../../shared/share-card.js';
import { renderFollowupMarkdown } from '../../shared/markdown-render.js';
import { renderCardToCanvas, canvasToBlob, waitForFonts } from './share-card-render.js';
import { copyTextToClipboard } from './clipboard.js';
import {
  clampPanelPos,
  clampPanelSize,
  layoutCiteCard,
  fromPanelSize,
  fromPosRatio,
  normalizePanelSize,
  normalizePosRatio,
  toPosRatio,
  type Pos,
  type PosRatio,
} from './panel-position.js';
import {
  exceedsTouchSlop,
  isMobileViewport,
  isSwipeDownDismiss,
  mobileButtonInset,
  viewportSizeFrom,
} from './viewport.js';

export interface MountOptions {
  /** topic = 帖子详情页；group = 小组主题列表页 */
  mode: 'topic' | 'group';
  topicId?: string;
  url: string;
  title: string;
  /** 帖子开楼日期（YYYY-MM-DD，仅帖内页面提供） */
  postDate?: string;
}

export interface PanelHandle {
  trigger: () => void;
  /** popup / 快捷键可以指定打开哪一块 */
  open: (target: 'panel' | 'history' | 'batch' | 'lexicon') => void;
  /** 页面浮层提示（右键「加入词典」之类的操作用） */
  toast: (message: string) => void;
  destroy: () => void;
}

const HOST_ID = 'douban-ai-analyzer-host';

/**
 * 面板挂在 Shadow DOM 里（豆瓣全局样式会污染普通节点）。
 *
 * 面板对任务只有"观察权"：进度来自后台任务快照，关面板 ≠ 取消任务。
 * 这一条是 v3 相对 v2 的核心行为差异，也是用户明确要求的那条：
 * 「点击关闭 / 点页面别处 / 去看历史，都不中断，只有明确中止才停」。
 */
export function mountPanel(opts: MountOptions): PanelHandle {
  const existing = document.getElementById(HOST_ID);
  if (existing) existing.remove();

  const host = document.createElement('div');
  host.id = HOST_ID;
  const shadow = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = panelCss;
  shadow.appendChild(style);

  const root = document.createElement('div');
  root.className = 'da-root';
  let currentTopicPostDate = opts.mode === 'topic' ? normalizePostDate(opts.postDate) || extractTopicPostDate() : '';
  root.innerHTML = renderShell({ title: opts.title, postDate: currentTopicPostDate, mode: opts.mode });
  shadow.appendChild(root);
  // 若准原生壳已经挂载（App 里为防空白 2s，面板延后到 native-views 之后才加载），立刻隐藏右下角浮动按钮
  if (document.getElementById('da-native-root') || document.getElementById('da-native-hide-orig')) {
    host.classList.add('da-hide-trigger');
  }
  document.body.appendChild(host);

  const panel = root.querySelector<HTMLElement>('.da-panel');
  const body = root.querySelector<HTMLElement>('[data-role="body"]');
  const triggerBtn = root.querySelector<HTMLButtonElement>('.da-btn');

  /**
   * 移动端判定：窄视口即手机布局。
   * 地址栏伸缩、软键盘弹出都会改 visualViewport，所以尺寸一律从它取。
   */
  let mobile = false;

  /**
   * 同步移动端布局状态。首帧调用一次，之后窗口/resize 时再调。
   * 返回是否发生了变化。
   */
  function syncMobileMode(): boolean {
    const vp = viewportSize();
    // 独立手机 App 里永远走全屏抽屉：哪怕切到“电脑原版”缩放网页，
    // 面板也不能退化成缩在 980px 视口里小如蚂蚁的悬浮窗
    const inNativeApp = Boolean((window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__);
    const next = inNativeApp || isMobileViewport({ width: vp.width, height: vp.height });
    if (next === mobile) return false;
    mobile = next;
    root.classList.toggle('mobile', mobile);
    if (!panel) return true;
    if (mobile) {
      // 手机上是全屏抽屉：位置与尺寸全交 CSS，冲掉桌面留下的内联值
      panel.style.removeProperty('left');
      panel.style.removeProperty('top');
      panel.style.right = '';
      panel.style.bottom = '';
      panel.style.removeProperty('width');
      panel.style.removeProperty('height');
      panel.style.maxHeight = 'none';
    } else {
      applySavedSize();
      applySavedPos();
    }
    return true;
  }

  // 首帧就定布局，避免手机上先闪一下桌面样式的 440px 面板
  syncMobileMode();

  const isGroup = opts.mode === 'group';
  const topicId = opts.topicId ?? '';
  const groupId = isGroup ? currentGroupId() : '';

  let state: PanelState = { status: 'idle' };
  let currentPayload: AnalyzePayload | null = null;
  /**
   * 当前结果是从「历史记录」里点开的。
   *
   * 手机的整屏抽屉里点开一条历史后，没有"上一页"可退 —— 页面栈上只有那个抽屉，
   * 而抽屉在点开时已经关掉了。所以要额外给一个「← 历史」把列表原样调回来，
   * 否则用户只能退浏览器、丢掉整个网页。
   */
  let openedFromHistory = false;
  /**
   * 当前面板正在展示哪一帖。
   *
   * 不能直接用挂载时的 topicId：小组列表页的 topicId 永远是空，
   * 用户在那里点历史的「查看」后，追问/编辑/分享图都该对这条历史生效。
   */
  let shownTopicId = topicId;
  /** 追问开关：读取配置一次，结果页据此决定是否显示追问区 */
  let followupEnabled = true;
  /** 「极轻呼吸」只在第一次看到追问条时提示一次，之后永不打扰 */
  const BREATHE_KEY = 'followupBreatheShown';
  let breathePending = false;
  let breatheTimer = 0;

  function startBreathe(btn: HTMLElement): void {
    if (!breathePending) return;
    breathePending = false;
    btn.classList.add('breathe');
    window.clearTimeout(breatheTimer);
    breatheTimer = window.setTimeout(() => btn.classList.remove('breathe'), 6000);
    void chrome.storage.local.set({ [BREATHE_KEY]: true }).catch(() => undefined);
  }
  function setShownTopic(id: string): void {
    shownTopicId = id;
  }
  /** 从历史 payload 的 url 里反推 topicId（历史条目一定带真实 url） */
  function topicIdOf(payload: AnalyzePayload | null): string {
    return payload?.url.match(/\/topic\/(\d+)/)?.[1] ?? '';
  }
  let trail: string[] = [];
  let disposed = false;
  let watcher: TaskWatcher | null = null;
  let batch: BatchPanelHandle | null = null;
  let bodyOwnedByBatch = false;

  // ───────────────────────── 位置 ─────────────────────────
  // 默认用 CSS 的 right/bottom 贴着右下角按钮；拖动过才记位置。
  //
  // 记忆方式是「相对可用空间的比例」而不是像素：像素坐标换个窗口尺寸就会跑到
  // 视口外，r73 之前正是这么把面板一次比一次往上顶、最后上半截看不见的。
  // 取回时一定按当前面板尺寸/视口重算并夹紧，所以刷新多少次都不会漂。
  const POS_KEY = 'panelPosRatio';
  let savedRatio: PosRatio | null = null;

  function panelSize(): { width: number; height: number } | null {
    const rect = panel?.getBoundingClientRect();
    if (!rect || !(rect.width > 0) || !(rect.height > 0)) return null;
    return { width: rect.width, height: rect.height };
  }

  function viewportSize(): { width: number; height: number } {
    return viewportSizeFrom(window);
  }

  function applyInlinePos(pos: Pos): void {
    if (!panel) return;
    panel.style.left = `${pos.left}px`;
    panel.style.top = `${pos.top}px`;
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
  }

  /** 面板当前的像素位置；没拖动过（走 CSS 默认贴边）返回 null */
  function currentInlinePos(): Pos | null {
    if (!panel || !panel.style.left || !panel.style.top) return null;
    const left = Number.parseFloat(panel.style.left);
    const top = Number.parseFloat(panel.style.top);
    if (!Number.isFinite(left) || !Number.isFinite(top)) return null;
    return { left, top };
  }

  /** 按当前尺寸把面板夹回可见区；返回是否真的动了它 */
  function clampIntoView(): boolean {
    const pos = currentInlinePos();
    const size = panelSize();
    if (!pos || !size) return false;
    const fixed = clampPanelPos(pos, size, viewportSize());
    if (fixed.left === pos.left && fixed.top === pos.top) return false;
    applyInlinePos(fixed);
    return true;
  }

  /** 把存下来的比例还原成像素；面板还没布局（宽高为 0）时先不动，等下次 open */
  function applySavedPos(): void {
    if (mobile || !savedRatio) return;
    const size = panelSize();
    if (!size) return;
    const pos = fromPosRatio(savedRatio, size, viewportSize());
    if (pos) applyInlinePos(pos);
  }

  /** 拖动结束后记位置：存比例，不存像素 */
  function savePosRatio(): void {
    // 手机面板是全屏的，没有位置可记（也不要冲掉桌面端的位置）
    if (mobile) return;
    const pos = currentInlinePos();
    const size = panelSize();
    if (!pos || !size) return;
    const ratio = toPosRatio(pos, size, viewportSize());
    if (!ratio) return;
    savedRatio = ratio;
    void chrome.storage.local.set({ [POS_KEY]: ratio }).catch(() => undefined);
  }

  function resetPos(): void {
    if (!panel) return;
    panel.style.left = '';
    panel.style.top = '';
    panel.style.right = '';
    panel.style.bottom = '';
    savedRatio = null;
    void chrome.storage.local.remove(POS_KEY).catch(() => undefined);
  }

  // ── 尺寸记忆：存像素、取回时按视口夹紧 ──
  const SIZE_KEY = 'panelSizePx';
  let savedSize: { width: number; height: number } | null = null;

  /** 面板当前尺寸：优先读内联样式（拖拽时以它为准），没设过再量 DOM */
  function currentPanelSize(): { width: number; height: number } | null {
    const w = panel?.style.width ? Number.parseFloat(panel.style.width) : 0;
    const h = panel?.style.height ? Number.parseFloat(panel.style.height) : 0;
    if (w > 0 && h > 0) return { width: w, height: h };
    return panelSize();
  }

  function applySavedSize(): void {
    // 手机是全屏抽屉，尺寸由 CSS 决定；记住的桌面像素尺寸在这里会溢出
    if (mobile || !savedSize || !panel) return;
    const size = fromPanelSize(savedSize, viewportSize());
    if (!size) return;
    panel.style.width = `${size.width}px`;
    panel.style.height = `${size.height}px`;
    // CSS 的 max-height 只是默认上限；用户明确拖过就按他拖的来
    panel.style.maxHeight = 'none';
  }

  function savePanelSize(): void {
    // 移动端没有 resize 把手，也不覆盖桌面端记住的尺寸
    if (mobile) return;
    const size = currentPanelSize();
    if (!panel || !size) return;
    savedSize = size;
    void chrome.storage.local.set({ [SIZE_KEY]: size }).catch(() => undefined);
  }

  /** 窗口变小后把面板尺寸夹回视口内 */
  function clampSizeIntoView(): boolean {
    if (mobile) return false;
    const size = currentPanelSize();
    if (!size) return false;
    const fixed = clampPanelSize(size, viewportSize());
    if (fixed.width === size.width && fixed.height === size.height) return false;
    if (panel) {
      panel.style.width = `${fixed.width}px`;
      panel.style.height = `${fixed.height}px`;
    }
    return true;
  }

  void chrome.storage.local
    .get([BREATHE_KEY])
    .then((r) => {
      breathePending = r[BREATHE_KEY] !== true;
      // 首次标记还没读过就先把结果画出来了：补一次呼吸
      if (breathePending && state.status === 'result') {
        paint();
      }
    })
    .catch(() => undefined);

  void chrome.storage.local
    .get([POS_KEY, SIZE_KEY])
    .then((r) => {
      savedRatio = normalizePosRatio(r[POS_KEY]);
      savedSize = normalizePanelSize(r[SIZE_KEY]);
      // 面板可能已经因为 popup / 快捷键打开了，补一次
      if (isPanelOpen()) {
        applySavedSize();
        applySavedPos();
      }
    })
    .catch(() => undefined);

  // ───────────────────────── 历史按钮状态 ─────────────────────────
  // 有历史 → 显示条数并描边；当前帖分析过 → 再强一档（实心点）。
  let badgeAt = 0;
  function refreshHistoryBadge(force = false): void {
    const btn = root.querySelector<HTMLElement>('[data-action="history"]');
    if (!btn) return;
    if (!force && Date.now() - badgeAt < 5000) return;
    badgeAt = Date.now();
    void (async () => {
      try {
        const [countRes, peek] = (await Promise.all([
          chrome.runtime.sendMessage({ type: 'history:count' }),
          topicId
            ? chrome.runtime.sendMessage({ type: 'history:peek', topicId })
            : Promise.resolve({ exists: false }),
        ])) as [{ count?: number }, { exists?: boolean }];
        const count = Number(countRes?.count ?? 0);
        const hasCurrent = Boolean(peek?.exists);
        btn.classList.toggle('has-data', count > 0);
        btn.classList.toggle('has-current', hasCurrent);
        const label = count > 0 ? `📜 历史<i class="da-count">${count > 99 ? '99+' : count}</i>` : '📜 历史';
        if (btn.innerHTML !== label) btn.innerHTML = label;
        btn.title = count > 0
          ? `历史记录：共 ${count} 条${hasCurrent ? ' · 本帖已分析过' : ''}`
          : '历史记录';
      } catch {
        /* 读不到就保持原样 */
      }
    })();
  }

  function showToast(message: string): void {
    const el = document.createElement('div');
    el.className = 'da-toast';
    el.textContent = message;
    root.appendChild(el);
    window.setTimeout(() => el.remove(), 2400);
  }

  async function copyText(text: string): Promise<void> {
    const ok = await copyTextToClipboard(text);
    showToast(ok ? '已复制到剪贴板' : '复制失败：请手动选择文本');
  }

  let digestDrawer: { close: () => void } | null = null;

  /** 编辑后的撤销按钮只亮一会儿；后台的撤销窗口是 120 秒 */
  function showUndoFor(seconds: number): void {
    const btn = root.querySelector<HTMLElement>('[data-role="undo"]');
    if (!btn) return;
    btn.style.display = '';
    window.setTimeout(() => {
      if (btn.isConnected) btn.style.display = 'none';
    }, seconds * 1000);
  }

  async function reloadResult(): Promise<void> {
    if (!shownTopicId) return;
    const payload = await payloadFromHistory(shownTopicId);
    if (!payload) return;
    currentPayload = payload;
    state = { status: 'result', payload };
    paint();
  }

  /** 分享图：纯本地 canvas，不花模型钱，也不上传任何东西 */
  async function shareCard(): Promise<void> {
    if (!currentPayload) return;
    try {
      const layout = buildShareCard(currentPayload);
      await waitForFonts();
      const canvas = renderCardToCanvas(layout);
      const blob = await canvasToBlob(canvas);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `douban-ai-${shownTopicId || topicIdOf(currentPayload) || 'analysis'}.png`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 3000);
      showToast(`分享图已生成（${layout.width}×${layout.height}）`);
    } catch (err) {
      showToast(`生成图片失败：${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async function restoreHiddenTopics(): Promise<void> {
    const target = shownTopicId || topicIdOf(currentPayload);
    const count = currentPayload?.hiddenTopics?.length ?? 0;
    if (!target || count === 0) return;
    try {
      await sendMsg({
        type: 'history:update',
        topicId: target,
        patch: { restoreTopics: Array.from({ length: count }, (_, i) => i) },
      });
      await reloadResult();
      showToast(`已恢复 ${count} 个话题`);
    } catch (err) {
      showToast(`恢复失败：${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async function saveEdit(): Promise<void> {
    const target = shownTopicId || topicIdOf(currentPayload);
    if (!target) return;
    const headline = root.querySelector<HTMLInputElement>('[data-role="edit-headline"]')?.value ?? '';
    const note = root.querySelector<HTMLTextAreaElement>('[data-role="edit-note"]')?.value ?? '';
    const hide: number[] = [];
    root.querySelectorAll<HTMLInputElement>('[data-role="edit-hide"]').forEach((el) => {
      if (el.checked) hide.push(Number(el.dataset['index'] ?? -1));
    });
    try {
      await sendMsg({
        type: 'history:update',
        topicId: target,
        patch: { headline, note, hideTopics: hide },
      });
      await reloadResult();
      showToast('已保存（30 秒内可撤销）');
      showUndoFor(30);
    } catch (err) {
      showToast(`保存失败：${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async function undoEdit(): Promise<void> {
    const target = shownTopicId || topicIdOf(currentPayload);
    if (!target) return;
    try {
      await sendMsg({ type: 'history:undoEdit', topicId: target });
      await reloadResult();
      showToast('已撤销编辑');
    } catch (err) {
      showToast(`撤销失败：${err instanceof Error ? err.message : String(err)}`);
    }
  }

  /** 组内汇总：只聚合历史，不调用模型 */
  function openDigest(): void {
    if (!isGroup) {
      showToast('组内汇总只在小组页可用');
      return;
    }
    const groupId = currentGroupId();
    if (!groupId) {
      showToast('没能识别当前小组');
      return;
    }
    digestDrawer?.close();
    digestDrawer = openDigestDrawer({
      groupId,
      groupName: currentGroupName(),
      container: root,
      send: (msg) => sendMsg(msg),
      toast: showToast,
    });
  }

  // ── 追问：独立端口 + 流式回答 ──
  let followupPort: chrome.runtime.Port | null = null;

  function setFollowupBusy(busy: boolean): void {
    const stop = root.querySelector<HTMLElement>('[data-role="followup-stop"]');
    const send = root.querySelector<HTMLElement>('[data-action="followup-send"]');
    if (stop) stop.style.display = busy ? '' : 'none';
    if (send) (send as HTMLButtonElement).disabled = busy;
  }

  /** 追问：逐字写进 DOM（不走 paint，避免流式过程中被重渲染打断） */
  function askFollowup(): void {
    // 结果区的第三张卡（分享图/编辑也一样）用的都是当前展示的这帖
    const targetTopicId = shownTopicId || topicIdOf(currentPayload);
    if (!targetTopicId) {
      showToast(
        isGroup
          ? '先在小组里点开一个帖子分析，或从「历史」里打开某帖的结果，再追问'
          : '没有可追问的帖子：这帖还没分析过，先点「开始分析」',
      );
      return;
    }
    setShownTopic(targetTopicId);
    const q = root.querySelector<HTMLTextAreaElement>('[data-role="followup-q"]')?.value.trim() ?? '';
    if (!q) {
      showToast('先写个问题');
      return;
    }
    const cross =
      root.querySelector<HTMLInputElement>('[data-role="followup-cross"]')?.checked ?? false;
    // 流式期间如果其它状态变化触发 paint()，整个 body 会被重建：每次写入前重新取节点，
    // 不能缓存旧引用，否则 token 会写进已脱离文档的节点，用户看到「跑完了但没内容」
    const findAnswer = (): HTMLElement | null =>
      root.querySelector<HTMLElement>('[data-role="followup-answer"]');
    const findStatus = (): HTMLElement | null =>
      root.querySelector<HTMLElement>('[data-role="followup-status"]');
    const answerEl = findAnswer();
    const statusEl = findStatus();
    followupPort?.disconnect();
    const port = chrome.runtime.connect({ name: 'followup' });
    followupPort = port;
    if (answerEl) answerEl.textContent = '';
    const errorEl = root.querySelector<HTMLElement>('[data-role="followup-error"]');
    if (errorEl) {
      errorEl.style.display = 'none';
      errorEl.textContent = '';
    }
    if (statusEl) statusEl.textContent = '准备中…';
    setFollowupBusy(true);

    let finished = false;
    port.onMessage.addListener(
      (msg: {
        type?: string;
        text?: string;
        message?: string;
        error?: string;
        citations?: { floor: number; excerpt: string }[];
        notes?: string[];
        scope?: { threads: number; floors: number };
        canAnalyze?: boolean;
        answer?: string;
      }) => {
        if (msg?.type === 'status') {
          const liveStatus = findStatus();
          if (liveStatus) liveStatus.textContent = msg.message ?? '';
          return;
        }
        if (msg?.type === 'token') {
          const liveAnswer = findAnswer();
          if (liveAnswer) liveAnswer.textContent += msg.text ?? '';
          return;
        }
        if (msg?.type === 'done') {
          finished = true;
          setFollowupBusy(false);
          const liveStatus = findStatus();
          if (liveStatus) {
            const scope = msg.scope ? `检索 ${msg.scope.threads} 个帖子 · ${msg.scope.floors} 层` : '';
            const notes = msg.notes && msg.notes.length > 0 ? ` · ${msg.notes.join('；')}` : '';
            liveStatus.textContent = `${scope}${notes}`;
          }
          // 流式期间是纯文本（避免半截 HTML），结束后按 Markdown 重渲染一次
          const floors = new Set((msg.citations ?? []).map((c) => c.floor));
          const liveAnswer = findAnswer();
          const full = msg.answer ?? liveAnswer?.textContent ?? '';
          if (liveAnswer) {
            liveAnswer.innerHTML = renderFollowupMarkdown(full, {
              floorLink: (floor) => floors.has(floor),
            });
          }
          // 追问落库：刷新后还能看到问过什么
          void sendMsg({
            type: 'followup:save',
            topicId: targetTopicId,
            q,
            a: full,
            citations: msg.citations ?? [],
          }).catch(() => undefined);
          root.querySelector('[data-role="followup-cites"]')?.remove();
          if (msg.citations && msg.citations.length > 0 && liveAnswer) {
            const box = document.createElement('div');
            box.className = 'da-followup-cites';
            box.dataset['role'] = 'followup-cites';
            for (const c of msg.citations) {
              const chip = document.createElement('button');
              chip.className = 'da-cite';
              chip.dataset['action'] = 'cite';
              chip.dataset['floor'] = String(c.floor);
              chip.textContent = `#${c.floor}`;
              chip.title = c.excerpt;
              box.appendChild(chip);
            }
            liveAnswer.after(box);
          }
          return;
        }
        if (msg?.type === 'error') {
          finished = true;
          setFollowupBusy(false);
          const liveStatus = findStatus();
          if (liveStatus) liveStatus.textContent = '追问没有执行';
          const box = root.querySelector<HTMLElement>('[data-role="followup-error"]');
          if (box) {
            const reason = msg.error ?? '未知错误';
            // 没分析过的楼：直接把「要怎么才能追问」写清楚，并给一个能点的入口
            box.textContent = msg.canAnalyze
              ? `${reason}——先分析一次，之后就能追问。`
              : reason;
            box.style.display = '';
          }
        }
      },
    );
    port.onDisconnect.addListener(() => {
      void chrome.runtime.lastError;
      followupPort = null;
      setFollowupBusy(false);
      const liveStatus = findStatus();
      if (!finished && liveStatus?.textContent && !liveStatus.textContent.startsWith('追问失败')) {
        liveStatus.textContent = '追问连接已断开';
      }
    });
    port.postMessage({
      action: 'ask',
      topicId: targetTopicId,
      question: q,
      scope: cross ? 'group' : 'thread',
    });
  }

  function stopFollowup(): void {
    try {
      followupPort?.postMessage({ action: 'cancel' });
    } catch {
      /* 端口已断 */
    }
    followupPort?.disconnect();
    followupPort = null;
    setFollowupBusy(false);
  }

  // 主题：优先对齐爬楼的六套主题（da_theme_v1），兼容扩展自己的 darkMode 开关。
  // 不读系统偏好——CSS 里也早就没有 prefers-color-scheme 了。
  const applyPanelThemeName = (theme: string): void => {
    const valid = theme === 'light' || theme === 'dark' || theme === 'mint' || theme === 'sepia' || theme === 'ocean' || theme === 'night';
    if (!valid || root.dataset['theme'] === theme) return;
    root.dataset['theme'] = theme;
    root.classList.toggle('dark', theme === 'dark' || theme === 'night');
    syncDarkIcon();
  };

  // 先尝试同步读本地存储，首帧即用对主题
  try {
    const localTheme = window.localStorage?.getItem('da_theme_v1');
    if (localTheme) applyPanelThemeName(localTheme);
  } catch {
    /* ignore */
  }

  void chrome.storage.local.get(['da_theme_v1', 'darkMode']).then((r) => {
    const sharedTheme = typeof r['da_theme_v1'] === 'string' ? r['da_theme_v1'] : '';
    if (sharedTheme === 'light' || sharedTheme === 'dark' || sharedTheme === 'mint' || sharedTheme === 'sepia' || sharedTheme === 'ocean' || sharedTheme === 'night') {
      applyPanelThemeName(sharedTheme);
      return;
    }
    const dark = r['darkMode'] === true;
    root.classList.toggle('dark', dark);
    syncDarkIcon();
    (window as unknown as { __daSetNativeDark?: (d: boolean) => void }).__daSetNativeDark?.(dark);
  });

  const onStorageChanged = (
    changes: Record<string, { newValue?: unknown }>,
    area: string,
  ): void => {
    if (area !== 'local') return;
    const nextTheme = changes['da_theme_v1']?.newValue;
    if (typeof nextTheme === 'string') {
      applyPanelThemeName(nextTheme);
      return;
    }
    if ('darkMode' in changes && !root.dataset['theme']) {
      root.classList.toggle('dark', changes['darkMode']?.newValue === true);
      syncDarkIcon();
    }
  };
  chrome.storage.onChanged?.addListener(onStorageChanged);

  // v2 面板上的「🧠 思考/简单」即时切换，这里换成三档思考预算
  const THINKING_ORDER = ['off', 'low', 'high'] as const;
  type Thinking = (typeof THINKING_ORDER)[number];
  const THINKING_ICON: Record<Thinking, string> = { off: '💤', low: '💡', high: '🧠' };
  let thinking: Thinking = 'off';

  function syncPanelConfig(): void {
    void chrome.runtime
      .sendMessage({ type: 'config:get' })
      .then((res: unknown) => {
        if (disposed) return;
        const conf = (res as {
          config?: { analysis?: { thinking?: Thinking; followupEnabled?: boolean } };
        })?.config;
        const cur = conf?.analysis?.thinking;
        if (cur && THINKING_ORDER.includes(cur)) thinking = cur;
        syncThinkingIcon();
        const nextFollowup = conf?.analysis?.followupEnabled !== false;
        const followupChanged = nextFollowup !== followupEnabled;
        followupEnabled = nextFollowup;
        if (followupChanged && state.status === 'result') paint();
      })
      .catch(() => undefined);
  }
  syncPanelConfig();

  function syncThinkingIcon(): void {
    const btn = root.querySelector<HTMLElement>('[data-action="thinking"]');
    if (btn) btn.textContent = THINKING_ICON[thinking];
  }

  function cycleThinking(): void {
    const idx = THINKING_ORDER.indexOf(thinking);
    thinking = THINKING_ORDER[(idx + 1) % THINKING_ORDER.length] ?? 'off';
    syncThinkingIcon();
    void chrome.runtime
      .sendMessage({ type: 'config:set', patch: { analysis: { thinking } } })
      .then(() => showToast(`思考档位：${thinking === 'off' ? '关闭（最省）' : thinking === 'low' ? '低' : '高（最准）'}`))
      .catch(() => showToast('设置没保存成功'));
  }

  function syncDarkIcon(): void {
    const btn = root.querySelector<HTMLElement>('[data-action="dark"]');
    if (btn) btn.textContent = root.classList.contains('dark') ? '☀️' : '🌙';
  }

  function toggleDark(): void {
    const next = !root.classList.contains('dark');
    root.classList.toggle('dark', next);
    syncDarkIcon();
    void chrome.storage.local.set({ darkMode: next });
    (window as unknown as { __DA_ANDROID__?: { setDarkMode?: (d: boolean) => void } }).__DA_ANDROID__?.setDarkMode?.(next);
    (window as unknown as { __daSetNativeDark?: (d: boolean) => void }).__daSetNativeDark?.(next);
  }

  (window as unknown as { __daSyncPanelDark?: (d: boolean) => void }).__daSyncPanelDark = (dark: boolean) => {
    root.classList.toggle('dark', dark);
    syncDarkIcon();
    void chrome.storage.local.set({ darkMode: dark });
  };

  (window as unknown as { __daSyncPanelTheme?: (t: string) => void }).__daSyncPanelTheme = (theme: string) => {
    applyPanelThemeName(theme);
  };

  function open(): void {
    panel?.classList.add('open');
    syncPanelConfig();
    setNativeOverlayLock('panel', true, minimize);
    if (mobile && triggerBtn) {
      triggerBtn.style.bottom = `${mobileButtonInset(viewportSize())}px`;
    }
    if (opts.mode === 'topic' && !currentTopicPostDate) {
      const probed = extractTopicPostDate();
      if (probed) {
        currentTopicPostDate = probed;
        syncPanelTitle();
      }
    }
    // 先还原尺寸再还原位置：位置夹紧要用面板真实宽高
    applySavedSize();
    applySavedPos();
    refreshHistoryBadge();
  }

  function isPanelOpen(): boolean {
    return Boolean(panel?.classList.contains('open'));
  }

  /** 最小化：保留任务与按钮，随时能点回来 */
  function minimize(): void {
    panel?.classList.remove('open');
    setNativeOverlayLock('panel', false);
  }

  function openHistory(): void {
    openHistoryPanel({
      shadow,
      container: root,
      currentTopicId: topicId,
      toast: showToast,
      onDataChanged: () => refreshHistoryBadge(true),
      onEntryDeleted: (deletedId) => {
        // 删掉的正是面板当前展示的这条历史：不能再让它假装还能看
        const shownId = currentPayload
          ? (currentPayload.url.match(/\/topic\/(\d+)/)?.[1] ?? '')
          : '';
        if (!shownId || shownId !== deletedId) return;
        currentPayload = null;
        state = { status: 'idle' };
        if (isGroup) {
          batch?.destroy();
          batch = null;
          bodyOwnedByBatch = false;
          openBatch();
          const fresh = batch as BatchPanelHandle | null;
          void fresh?.refresh();
        }
        paint();
      },
      onOpen: (payload) => {
        // 小组页的 body 平时归批量面板管；用户点历史「查看」时要把它收回来，
        // 否则结果永远画不出来 —— 表现就是"点了没反应"。
        if (bodyOwnedByBatch) {
          batch?.destroy();
          batch = null;
          bodyOwnedByBatch = false;
        }
        state = { status: 'result', payload };
        currentPayload = payload;
        openedFromHistory = true;
        setShownTopic(topicIdOf(payload));
        paint();
        open();
      },
    });
  }

  function openDrawer(mode: 'list' | 'harvest' = 'list'): void {
    openLexiconDrawer({
      shadow,
      container: root,
      groupName: isGroup ? currentGroupName() : opts.title,
      toast: showToast,
      initialMode: mode,
      resolveGroup: async () => {
        if (isGroup && groupId) return { groupId, groupName: currentGroupName() };
        try {
          const info = (await chrome.runtime.sendMessage({
            type: 'topic:group',
            topicId,
          })) as { ok?: boolean; groupId?: string; groupName?: string; error?: string };
          if (info?.ok && info.groupId) {
            return { groupId: info.groupId, groupName: info.groupName || opts.title };
          }
        } catch {
          /* 落到 DOM 兜底 */
        }
        const domGroup = findGroupFromTopicDom(document);
        if (!domGroup?.groupId) throw new Error('拿不到小组信息（页面里也没找到小组链接）');
        return { groupId: domGroup.groupId, groupName: domGroup.groupName || opts.title };
      },
    });
  }

  // ───────────────────────── 批量（小组页） ─────────────────────────

  function openBatch(): void {
    if (!body) return;
    if (!batch) {
      bodyOwnedByBatch = true;
      batch = createBatchPanel({
        container: body,
        toast: showToast,
        onOpenHistory: () => openHistory(),
      });
    }
  }

  // ───────────────────────── 绘制 ─────────────────────────

  function triggerLabel(): void {
    if (!triggerBtn) return;
    const groupLabel = isGroup ? '🎵 批量分析' : '🤖 AI 分析';
    // 批量在跑时，按钮本身也要能看出任务（关掉小窗后用户只看得见它）
    const batchSnap = batchStateFromWatcher;
    const batchActive =
      isGroup && batchSnap && (batchSnap.phase === 'running' || batchSnap.phase === 'paused');
    if (batchActive && batchSnap) {
      const total = batchSnap.items.length;
      const finished = batchSnap.doneCount + batchSnap.failedCount + batchSnap.skippedCount;
      triggerBtn.textContent =
        batchSnap.phase === 'paused' ? '⏸️ 批量已暂停' : `⏳ 批量 ${finished}/${total}`;
      triggerBtn.classList.add('busy');
      triggerBtn.classList.remove('error');
      return;
    }
    // 运行中 = 浅绿（跟着主题走），失败 = 主题底色 + 红描边
    triggerBtn.classList.toggle('busy', state.status === 'running');
    triggerBtn.classList.toggle('error', state.status === 'error');
    if (state.status === 'running') {
      triggerBtn.textContent = state.paused
        ? '⏸️ 已暂停'
        : `⏳ ${Math.max(1, Math.round(state.stage.percent ?? 5))}%`;
      return;
    }
    if (state.status === 'result') triggerBtn.textContent = '✅ 看结果';
    else if (state.status === 'error') triggerBtn.textContent = '⚠️ 重试';
    else triggerBtn.textContent = groupLabel;
  }

  let lexHintLoaded = false;
  let lexHintLoading = false;

  function groupForLexicon(): { groupId: string; groupName: string } | null {
    if (isGroup && groupId) return { groupId, groupName: currentGroupName() };
    return findGroupFromTopicDom(document);
  }

  async function refreshLexiconHint(): Promise<void> {
    if (lexHintLoaded || lexHintLoading) return;
    lexHintLoading = true;
    try {
      const hint = root.querySelector<HTMLElement>('[data-role="lex-count"]');
      let group: { groupId: string; groupName: string } | null = null;
      if (topicId) {
        try {
          const resolved = await sendMsg<{ groupId?: string; groupName?: string; postDate?: string }>({
            type: 'topic:group',
            topicId,
          });
          if (resolved.postDate && !currentTopicPostDate) {
            currentTopicPostDate = normalizePostDate(resolved.postDate);
            syncPanelTitle();
          }
          if (resolved.groupId) {
            group = { groupId: resolved.groupId, groupName: resolved.groupName ?? '' };
          }
        } catch {
          // 接口不可用时继续尝试已有词典总览。
        }
      }
      group ??= groupForLexicon();
      if (group) {
        const lex = await sendMsg<{
          lexicon: { entries: { status: string; archived?: boolean }[] };
          seedTotal?: number;
        }>({
          type: 'lexicon:get',
          groupId: group.groupId,
          ...(group.groupName ? { groupName: group.groupName } : {}),
        });
        const count = lex.lexicon.entries.filter((entry) => entry.status === 'confirmed' && !entry.archived).length;
        if (hint) {
          // 词典只读查询：不会自动建表/灌预设；0 条时提示去哪载入
          hint.textContent =
            count > 0 ? `本组词典 ${count} 条` : '本组词典 0 条 · 点开可载入预设';
        }
      } else {
        const lex = (await sendMsg<{ groups: { groupId: string; confirmed: number; suggested: number }[] }>({
          type: 'lexicon:list',
        })) as unknown as { groups?: { groupId: string; confirmed: number; suggested: number }[] };
        const list = lex.groups ?? [];
        const total = list.reduce((sum, g) => sum + g.confirmed + g.suggested, 0);
        if (hint) hint.textContent = total > 0 ? `${list.length} 个组、共 ${total} 条` : '还没有记录';
      }
      lexHintLoaded = Boolean(hint);
    } catch {
      /* 读不到就不显示数字 */
    } finally {
      lexHintLoading = false;
    }
  }

  function syncPanelTitle(): void {
    const titleEl = root.querySelector<HTMLElement>('[data-role="title"]');
    if (!titleEl) return;
    const textEl = root.querySelector<HTMLElement>('[data-role="title-text"]');
    const dateEl = root.querySelector<HTMLElement>('[data-role="title-date"]');
    const rawTitle =
      state.status === 'result' && state.payload.title.trim()
        ? state.payload.title.trim()
        : opts.title;
    const isTopicView = opts.mode === 'topic' || state.status === 'result';
    const nextTitle = isTopicView ? stripCategoryPrefix(rawTitle) : rawTitle;
    const nextDate =
      state.status === 'result'
        ? normalizePostDate(state.payload.postDate) || (opts.mode === 'topic' ? currentTopicPostDate : '')
        : opts.mode === 'topic'
          ? currentTopicPostDate
          : '';
    if (textEl) textEl.textContent = nextTitle;
    else titleEl.textContent = nextTitle;
    if (dateEl) {
      dateEl.textContent = nextDate;
      dateEl.hidden = !nextDate;
    }
    titleEl.title = nextDate ? `${nextTitle} · ${nextDate}` : nextTitle;
  }

  function paint(): void {
    syncPanelTitle();
    if (!body) return;
    // 「← 历史」只在"从历史点开的结果页"上出现，别的时候藏起来
    const backBtn = root.querySelector<HTMLElement>('[data-role="history-back"]');
    if (backBtn) backBtn.hidden = !(openedFromHistory && state.status === 'result');
    if (!bodyOwnedByBatch) {
      const nextRunningLayout =
        state.status === 'running' ? `${state.paused ? '1' : '0'}:${state.staleHint ?? ''}` : '';
      if (state.status === 'running' && body.dataset['runningLayout'] === nextRunningLayout) {
        const labelEl = body.querySelector<HTMLElement>('.da-progress-label');
        const barEl = body.querySelector<HTMLElement>('.da-bar > i');
        const stagesEl = body.querySelector<HTMLElement>('.da-stages');
        if (labelEl && barEl && stagesEl) {
          const pct = Math.max(3, Math.min(99, state.stage.percent ?? 5));
          labelEl.textContent = state.stage.message;
          barEl.style.width = `${pct}%`;
          stagesEl.innerHTML = state.trail
            .slice(-4)
            .reverse()
            .map((t) => escapeHtml(t))
            .join('<br>');
          triggerLabel();
          return;
        }
      }
      body.dataset['runningLayout'] = nextRunningLayout;
      // 追问开关是运行期配置，不写进历史
      const view =
        state.status === 'result'
          ? { ...state, payload: { ...state.payload, followupEnabled } }
          : state;
      body.innerHTML = renderBody(view);
      const breatheBtn = body.querySelector<HTMLElement>('[data-role="followup-toggle"]');
      if (breatheBtn) startBreathe(breatheBtn);
    }
    if (state.status === 'idle' && !bodyOwnedByBatch && !lexHintLoaded) void refreshLexiconHint();
    if (state.status === 'result') {
      currentPayload = state.payload;
      refreshHistoryBadge();
    }
    triggerLabel();
  }

  // ───────────────────────── 任务快照 → 面板 ─────────────────────────

  async function applyTask(snap: TaskSnapshot): Promise<void> {
    if (disposed) return;
    if (isActive(snap)) {
      if (!snap) return;
      if (bodyOwnedByBatch) return;
      state = {
        status: 'running',
        taskId: snap.id,
        paused: snap.state === 'paused',
        stage: {
          stage: (snap.stage === 'queued' ? 'fetch-topic' : snap.stage) as ProgressStage,
          message: snap.message,
          percent: snap.percent,
        },
        trail: snap.trail.slice(),
        detached: true,
      };
      paint();
      return;
    }
    if (snap.state === 'done') {
      const payload =
        (snap.payload as AnalyzePayload | undefined) ??
        (await payloadFromHistory(snap.topicId).then((p) => p ?? undefined));
      if (payload) {
        state = { status: 'result', payload };
        paint();
        return;
      }
      // 结果读不到（历史被清了）：给个诚实的提示
      state = { status: 'error', message: '分析完成了，但结果没读出来（历史可能被清理）。点重试可以再跑一次。', canRetry: true };
      paint();
      return;
    }
    if (snap.state === 'cancelled') {
      state = { status: 'error', message: '分析已中止。', canRetry: true };
      paint();
      return;
    }
    if (snap.state === 'interrupted') {
      state = { status: 'error', message: snap.message || '任务被浏览器回收了，点重试可以再跑一次。', canRetry: true };
      paint();
      return;
    }
    if (snap.state === 'error') {
      state = { status: 'error', message: snap.error ?? snap.message ?? '分析失败', canRetry: true };
      paint();
    }
  }

  // ───────────────────────── 动作 ─────────────────────────

  async function startAnalysis(): Promise<void> {
    // 重新分析 / 继续分析都不再是"历史详情"，返回入口要收起来
    openedFromHistory = false;
    if (isGroup) {
      openBatch();
      open();
      return;
    }
    trail = [];
    state = {
      status: 'running',
      paused: false,
      stage: { stage: 'fetch-topic', message: '已提交，等待后台开始…', percent: 2 },
      trail,
      detached: true,
    };
    paint();
    open();
    try {
      const res = await sendMsg<{ task: TaskSnapshot }>({
        type: 'task:start',
        topicId,
        url: opts.url,
        title: opts.title,
      });
      if (res.task) await applyTask(res.task);
    } catch (err) {
      state = {
        status: 'error',
        message: err instanceof Error ? err.message : String(err),
        canRetry: true,
      };
      paint();
    }
  }

  /** 只查历史，不自动开跑（点浮动按钮时用，避免"点一下就开始烧 token"） */
  async function peekHistory(): Promise<boolean> {
    try {
      const peek = (await chrome.runtime.sendMessage({
        type: 'history:peek',
        topicId,
      })) as { ok: boolean; exists: boolean; total: number; analyzedAt: number; title: string };
      if (peek?.ok && peek.exists) {
        state = {
          status: 'prompt-history',
          peek: { total: peek.total, analyzedAt: peek.analyzedAt, title: peek.title },
        };
        paint();
        return true;
      }
    } catch {
      /* 查不到就当没有历史 */
    }
    return false;
  }

  /** 快捷键 / 弹窗的「分析当前帖子」：有历史就问，没有就直接开跑 */
  async function askHistory(): Promise<void> {
    const has = await peekHistory();
    if (!has) await startAnalysis();
  }

  /** 浮动按钮：先把面板打开，空态给出「开始分析 / 词典 / 历史 / 语料」入口 */
  /** 这一页属于哪套教程：小组列表页 / 帖子页 */
  const tourScope: TourScope = isGroup ? 'group' : 'topic';

  /**
   * 打开本页教程。
   *
   * 锚点都在面板内部（Shadow DOM）里，所以 queryRoot 传 root —— 用 document 会找不到。
   */
  function openPageTour(): void {
    openTour({
      scope: tourScope,
      steps: tourFor(tourScope),
      mount: root,
      queryRoot: root,
      dark: root.classList.contains('dark'),
      onClose: () => {
        void markTourSeen(tourScope);
      },
    });
  }

  /** 每页第一次打开面板时自动弹一次；看过（或直接关掉）就不再打扰 */
  let tutorialChecked = false;
  function maybeAutoTour(): void {
    if (tutorialChecked) return;
    tutorialChecked = true;
    void hasSeenTour(tourScope).then((seen) => {
      if (seen || disposed) return;
      // 等面板把尺寸/位置都摆好再弹，否则高亮圈会落在旧坐标上
      setTimeout(() => {
        if (!disposed && isPanelOpen()) openPageTour();
      }, 260);
    });
  }

  function openFromButton(): void {
    open();
    maybeAutoTour();
    if (isGroup) {
      openBatch();
      return;
    }
    if (state.status === 'idle') void peekHistory().then(() => paint());
  }

  /** 打开面板时先看后台有没有这个帖子的任务，有就恢复现场 */
  async function restore(): Promise<void> {
    if (isGroup) {
      openBatch();
      const snap = batchStateFromWatcher;
      if (snap) batch?.apply(snap);
      return;
    }
    try {
      const res = await sendMsg<{ task: TaskSnapshot | null }>({ type: 'task:state', topicId });
      if (res.task) {
        await applyTask(res.task);
        return;
      }
      const payload = await payloadFromHistory(topicId);
      if (payload) {
        state = { status: 'result', payload };
        paint();
      }
    } catch {
      /* 读不到就从 idle 开始 */
    }
  }

  let batchStateFromWatcher: BatchSnapshot | null = null;

  function onBatchUpdate(snap: BatchSnapshot): void {
    batchStateFromWatcher = snap;
    batch?.apply(snap);
    triggerLabel();
  }

  watcher = createTaskWatcher({
    topicId: isGroup ? undefined : topicId,
    groupId: isGroup ? groupId : undefined,
    onTask: (snap) => void applyTask(snap),
    onBatch: onBatchUpdate,
    onReconnect: () => {
      void restore();
    },
  });

  // ───────────────────────── 事件 ─────────────────────────

  const onClick = (ev: Event): void => {
    const target = (ev.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]');
    if (!target) return;
    const action = target.dataset['action'];
    switch (action) {
      case 'toggle':
        if (isPanelOpen()) minimize();
        else openFromButton();
        break;
      case 'start':
        void startAnalysis();
        break;
      case 'lexicon':
        openDrawer('list');
        break;
      case 'export-corpus':
        openDrawer('harvest');
        break;
      case 'history':
        openHistory();
        break;
      case 'history-back':
        // 只把列表重新调出来，不动背后的结果页：用户关掉抽屉还是回到原来那条记录
        openHistory();
        break;
      case 'thinking':
        cycleThinking();
        break;
      case 'dark':
        toggleDark();
        break;
      case 'minimize':
        minimize();
        break;
      case 'close':
        // 跑着的时候"关闭"只是最小化：不做任何会杀任务的事
        minimize();
        break;
      case 'again':
        void startAnalysis();
        break;
      case 'pause':
        if (state.status === 'running' && state.taskId) {
          void sendMsg({ type: 'task:pause', id: state.taskId }).then(
            () => undefined,
            (err) => showToast(err instanceof Error ? err.message : String(err)),
          );
        }
        break;
      case 'resume':
        if (state.status === 'running' && state.taskId) {
          void sendMsg({ type: 'task:resume', id: state.taskId }).then(
            () => undefined,
            (err) => showToast(err instanceof Error ? err.message : String(err)),
          );
        }
        break;
      case 'cancel':
        if (state.status === 'running' && state.taskId) {
          void sendMsg({ type: 'task:cancel', id: state.taskId }).then(
            () => showToast('已中止'),
            (err) => showToast(err instanceof Error ? err.message : String(err)),
          );
        }
        break;
      case 'cite': {
        const id = target.dataset['id'];
        const floor = target.dataset['floor'];
        if (id) showCitation(id);
        else if (floor) showCitation(`#floor:${floor}`);
        break;
      }
      case 'close-cite':
        closeCitation();
        break;
      case 'view-last':
        void viewLast();
        break;
      case 'open-options':
        void chrome.runtime.openOptionsPage();
        break;
      case 'tutorial':
        openPageTour();
        break;
      case 'open-onboarding':
        // 面板里点「教程」：去设置页的教程中心，那里三套都能挑
        void sendMsg({ type: 'options:open', hash: 'tutorial' });
        break;
      case 'copy': {
        if (currentPayload) void copyText(renderPlainText(currentPayload));
        break;
      }
      case 'copy-md': {
        if (currentPayload) void copyText(resultToMarkdown(currentPayload));
        break;
      }
      case 'edit': {
        if (currentPayload) {
          state = { status: 'result', payload: currentPayload, editing: true };
          paint();
        }
        break;
      }
      case 'edit-cancel': {
        if (currentPayload) {
          state = { status: 'result', payload: currentPayload };
          paint();
        }
        break;
      }
      case 'restore-topics': {
        void restoreHiddenTopics();
        break;
      }
      case 'share-card':
        void shareCard();
        break;
      case 'edit-save':
        void saveEdit();
        break;
      case 'edit-undo':
        void undoEdit();
        break;
      case 'digest':
        openDigest();
        break;
      case 'followup-toggle': {
        // 用户已经找到了，不用再提示
        target.classList.remove('breathe');
        breathePending = false;
        window.clearTimeout(breatheTimer);
        const bar = root.querySelector<HTMLElement>('[data-role="followup"]');
        if (bar) {
          bar.classList.toggle('open');
          if (bar.classList.contains('open')) {
            root.querySelector<HTMLTextAreaElement>('[data-role="followup-q"]')?.focus();
          }
        }
        break;
      }
      case 'followup-send':
        askFollowup();
        break;
      case 'followup-stop':
        stopFollowup();
        break;
    }
  };
  shadow.addEventListener('click', onClick);

  // 引用弹层：点遮罩（卡片以外）就关，不冒泡到面板其它按钮
  shadow.addEventListener(
    'click',
    (ev) => {
      const target = ev.target as HTMLElement;
      if (target.dataset?.['role'] !== 'citation-card') return;
      ev.stopPropagation();
      closeCitation();
    },
    true,
  );

  /** 追问引用只带楼层号：优先用历史里该楼层的原文，退化为摘要提示 */
  function findByFloor(token: string): { id: string; floor: number; authorName: string; text: string } | null {
    const floor = Number(token.replace('#floor:', ''));
    if (!Number.isFinite(floor)) return null;
    const hit = currentPayload?.citations.find((c) => c.floor === floor);
    if (hit) return hit;
    const excerpt = root.querySelector<HTMLElement>(`[data-floor="${floor}"]`)?.getAttribute('title') ?? '';
    if (!excerpt) return null;
    return { id: `floor-${floor}`, floor, authorName: '', text: excerpt };
  }

  /**
   * 把引用弹层放到「右边缘贴着分析面板左边缘」的位置。
   * 窗口太窄、左侧放不下时退回面板内侧居中（layoutCiteCard 决定）。
   */
  function positionCiteCard(): void {
    const card = root.querySelector<HTMLElement>('[data-role="cite-card"]');
    const backdrop = root.querySelector<HTMLElement>('[data-role="citation-card"]');
    if (!card || !backdrop) return;
    // 手机上主面板就是全屏的，左侧没有任何空间：弹层直接覆盖整个面板
    if (mobile) {
      card.style.left = '';
      card.style.top = '';
      card.style.width = '';
      card.style.height = '';
      backdrop.classList.add('inside');
      return;
    }
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    const layout = layoutCiteCard({
      panel: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
      viewport: viewportSize(),
      cardWidth: 360,
    });
    card.style.left = `${Math.round(layout.left)}px`;
    card.style.top = `${Math.round(layout.top)}px`;
    card.style.width = `${Math.round(layout.width)}px`;
    card.style.height = `${Math.round(layout.height)}px`;
    backdrop.classList.toggle('inside', layout.side === 'inside');
  }

  /** 关掉引用弹层（点 ✕ / 点遮罩 / 按 Esc 都走这里，结果区原样恢复） */
  function closeCitation(): void {
    root.querySelector('[data-role="citation-card"]')?.remove();
    setNativeOverlayLock('cite', false);
  }

  function showCitation(id: string): void {
    const payload = currentPayload;
    if (!payload) return;
    const ref = payload.citations.find((c) => c.id === id) ?? findByFloor(id);
    if (!ref) {
      showToast('这一层的原文不在快照里（重新分析一次就会有）');
      return;
    }
    closeCitation();
    root.insertAdjacentHTML('beforeend', renderCitationCard(ref, opts.url));
    positionCiteCard();
    setNativeOverlayLock('cite', true, closeCitation);
  }

  async function viewLast(): Promise<void> {
    const payload = await payloadFromHistory(topicId);
    if (!payload) {
      state = { status: 'error', message: '没有找到历史记录', canRetry: true };
      paint();
      return;
    }
    state = { status: 'result', payload };
    paint();
  }

  const onKey = (ev: KeyboardEvent): void => {
    if (ev.key !== 'Escape') return;
    // 有引用弹层时，Esc 先关弹层（用户预期的"退一层"）
    if (root.querySelector('[data-role="citation-card"]')) {
      closeCitation();
      ev.stopPropagation();
      return;
    }
    if (isPanelOpen()) {
      minimize();
      ev.stopPropagation();
    }
  };
  shadow.addEventListener('keydown', onKey as EventListener);
  document.addEventListener('keydown', onKey, true);

  // 点面板外面 → 只最小化，不中断（用户明确要求的行为）
  const onDocClick = (ev: MouseEvent): void => {
    if (!isPanelOpen()) return;
    const path = ev.composedPath();
    if (path.includes(host)) return;
    minimize();
  };
  document.addEventListener('click', onDocClick, true);

  // ── 拖动 / 记忆位置 ──
  let dragX = 0;
  let dragY = 0;
  let dragging = false;
  /** 按下后真的移动过才算「拖动」，只是点一下标题栏不改位置 */
  let hasDragged = false;
  const head = root.querySelector<HTMLElement>('.da-head');
  /**
   * 触摸起止点：手机上「按住标题栏往下拖」应该关闭面板，而不是移动一个全屏抽屉。
   * 这段只在 mobile 分支里用；桌面沿用原来的拖拽逻辑。
   */
  let touchStart = { x: 0, y: 0, at: 0 };
  const onPointerDown = (ev: PointerEvent): void => {
    if (mobile) {
      // 手机上没有别的指针用途：无论落点是不是按钮都要记起点。
      // 之前这条早退写在 mobile 分支之前，落在按钮条上的下滑拿的是**上一次**手势的
      // 起点去算位移，于是"有时能关、有时关不掉" —— 位置越偏越容易失灵。
      touchStart = { x: ev.clientX, y: ev.clientY, at: Date.now() };
      return;
    }
    if ((ev.target as HTMLElement).closest('[data-action]')) return;
    dragging = true;
    hasDragged = false;
    const rect = panel?.getBoundingClientRect();
    dragX = ev.clientX - (rect?.left ?? 0);
    dragY = ev.clientY - (rect?.top ?? 0);
    head?.setPointerCapture?.(ev.pointerId);
  };
  const onPointerMove = (ev: PointerEvent): void => {
    if (mobile) return; // 手机上不移动面板，只认「下滑关闭」
    if (!dragging || !panel) return;
    hasDragged = true;
    const raw = { left: ev.clientX - dragX, top: ev.clientY - dragY };
    const size = panelSize();
    // 夹的是整块面板，而不是「抓住的那个点还在屏幕里」——否则能拖出半截看不见
    applyInlinePos(size ? clampPanelPos(raw, size, viewportSize()) : raw);
  };
  const onPointerUp = (ev: PointerEvent): void => {
    if (mobile) {
      const dx = ev.clientX - touchStart.x;
      const dy = ev.clientY - touchStart.y;
      // 起点必须是这一轮才记的：手指按在标题栏外、松手落在标题栏上的情况不该误关面板
      const fresh = touchStart.at > 0 && Date.now() - touchStart.at < 1500;
      // 往下滑一段就收起面板（面板本身是全屏的，不需要"移动"它）
      if (fresh && isSwipeDownDismiss({ startX: touchStart.x, startY: touchStart.y, endX: ev.clientX, endY: ev.clientY })) {
        minimize();
      } else if (exceedsTouchSlop(dx, dy)) {
        // 横向或向上乱滑：不做事，只是别误触发页面的点击
      }
      touchStart = { x: 0, y: 0, at: 0 };
      return;
    }
    const wasDragging = dragging;
    dragging = false;
    head?.releasePointerCapture?.(ev.pointerId);
    if (wasDragging && hasDragged) savePosRatio();
  };
  head?.addEventListener('pointerdown', onPointerDown);
  head?.addEventListener('pointermove', onPointerMove);
  head?.addEventListener('pointerup', onPointerUp);
  // 手势被系统打断（来电、切后台）：清掉起点，别让残留坐标影响下一次
  head?.addEventListener('pointercancel', () => {
    touchStart = { x: 0, y: 0, at: 0 };
  });
  // 双击标题栏：忘了拖到哪去了就复位到默认右下角（顺手清掉记忆）
  head?.addEventListener('dblclick', (ev) => {
    if ((ev.target as HTMLElement).closest('[data-action]')) return;
    resetPos();
    showToast('面板位置已复位');
  });

  // 窗口变小：夹回可见区，并把夹紧后的位置记下来，下次刷新不会又甩到屏幕外
  let resizeTimer = 0;
  const onWindowResize = (): void => {
    syncMobileMode();
    positionCiteCard();
    clampSizeIntoView();
    const moved = clampIntoView();
    if (!moved) return;
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => savePosRatio(), 250);
  };
  window.addEventListener('resize', onWindowResize);
  // 移动端地址栏收起、软键盘弹出都不一定触发 window.resize，得单独听 visualViewport
  window.visualViewport?.addEventListener('resize', onWindowResize);
  window.visualViewport?.addEventListener('scroll', onWindowResize);

  // 右下角把手：拖拽改面板宽高（松手才落库，拖动过程不写 storage）
  const resizeHandle = root.querySelector<HTMLElement>('[data-role="resize"]');
  let resizing = false;
  let resizeStart = { x: 0, y: 0, width: 0, height: 0 };
  const onResizeDown = (ev: PointerEvent): void => {
    if (!panel) return;
    ev.stopPropagation();
    const size = currentPanelSize() ?? { width: 440, height: 300 };
    resizing = true;
    resizeStart = { x: ev.clientX, y: ev.clientY, width: size.width, height: size.height };
    resizeHandle?.setPointerCapture?.(ev.pointerId);
  };
  const onResizeMove = (ev: PointerEvent): void => {
    if (!resizing || !panel) return;
    const next = clampPanelSize(
      {
        width: resizeStart.width + (ev.clientX - resizeStart.x),
        height: resizeStart.height + (ev.clientY - resizeStart.y),
      },
      viewportSize(),
    );
    panel.style.width = `${next.width}px`;
    panel.style.height = `${next.height}px`;
    panel.style.maxHeight = 'none';
    clampIntoView();
  };
  const onResizeUp = (ev: PointerEvent): void => {
    if (!resizing) return;
    resizing = false;
    resizeHandle?.releasePointerCapture?.(ev.pointerId);
    savePanelSize();
    savePosRatio();
  };
  resizeHandle?.addEventListener('pointerdown', onResizeDown);
  resizeHandle?.addEventListener('pointermove', onResizeMove);
  resizeHandle?.addEventListener('pointerup', onResizeUp);

  // 结果页比初始页高很多：面板变高时也夹一次，别让底部跑出视口
  const resizeObserver =
    typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(() => {
          if (dragging) return;
          clampIntoView();
        });
  if (resizeObserver && panel) resizeObserver.observe(panel);

  paint();
  refreshHistoryBadge(true);

  return {
    trigger: () => {
      if (isGroup) {
        open();
        openBatch();
        if (batchStateFromWatcher && (batchStateFromWatcher.phase === 'running' || batchStateFromWatcher.phase === 'paused')) {
          batch?.apply(batchStateFromWatcher);
        }
        void batch?.sync();
        return;
      }
      open();
      if (state.status === 'idle') void askHistory();
    },
    open: (target) => {
      open();
      if (target === 'history') openHistory();
      else if (target === 'batch') {
        if (isGroup) {
          openBatch();
          if (batchStateFromWatcher && (batchStateFromWatcher.phase === 'running' || batchStateFromWatcher.phase === 'paused')) {
            batch?.apply(batchStateFromWatcher);
          }
          void batch?.sync();
        }
      } else if (target === 'lexicon') openDrawer('list');
      else if (state.status === 'idle' && !isGroup) void peekHistory().then(() => paint());
    },
    toast: (message: string) => showToast(message),
    destroy: () => {
      disposed = true;
      setNativeOverlayLock('panel', false);
      setNativeOverlayLock('cite', false);
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('click', onDocClick, true);
      window.removeEventListener('resize', onWindowResize);
      window.visualViewport?.removeEventListener('resize', onWindowResize);
      window.visualViewport?.removeEventListener('scroll', onWindowResize);
      window.clearTimeout(resizeTimer);
      resizeObserver?.disconnect();
      followupPort?.disconnect();
      digestDrawer?.close();
      watcher?.close();
      batch?.destroy();
      chrome.storage.onChanged?.removeListener?.(onStorageChanged);
      host.remove();
    },
  };
}
