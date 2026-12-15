/**
 * 全屏图片灯箱（2C）：
 *  - 点击帖子主楼或楼层图片打开，自动汇总本帖/本层图片列表
 *  - 支持左右滑动切换 + 顶部页码 + 双击放大/还原 + 一键保存原图到手机相册
 */

import { setNativeOverlayLock } from '../overlay-lock.js';

const LIGHTBOX_HOST_ID = 'da-lightbox-host';

const LB_CSS = `
:host { all: initial; }
.lb-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483020;
  background: rgba(8, 10, 12, 0.96);
  display: flex;
  flex-direction: column;
  user-select: none;
  font: 14px/1.4 system-ui, -apple-system, "PingFang SC", sans-serif;
}
.lb-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  color: #fff;
}
.lb-count {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.82);
  font-variant-numeric: tabular-nums;
}
.lb-btn {
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  border-radius: 18px;
  padding: 6px 13px;
  font: 500 13px/1.2 system-ui, sans-serif;
  cursor: pointer;
}
.lb-stage {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 8px;
  position: relative;
}
.lb-img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  transition: transform 0.18s ease;
  transform-origin: center center;
}
.lb-img.zoom {
  max-width: none;
  max-height: none;
  width: 185%;
  cursor: zoom-out;
}
.lb-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px calc(16px + env(safe-area-inset-bottom, 0px));
}
.lb-nav {
  display: flex;
  gap: 8px;
}
`;

export function buildDoubanImageFallbacks(rawUrl: string): string[] {
  const trimmed = rawUrl.trim();
  if (!trimmed) return [];
  const candidates: string[] = [trimmed];
  try {
    const u = new URL(trimmed);
    const host = u.hostname.toLowerCase();
    if (host === 'doubanio.com' || host.endsWith('.doubanio.com')) {
      const clean = new URL(u.toString());
      clean.searchParams.delete('sa_cv');
      clean.searchParams.delete('sa_ct');
      for (const fallbackHost of ['img9.doubanio.com', 'img1.doubanio.com']) {
        const alt = new URL(clean.toString());
        alt.hostname = fallbackHost;
        const s = alt.toString();
        if (!candidates.includes(s)) candidates.push(s);
      }
    }
  } catch {
    /* 非标准 URL 保持原样 */
  }
  return candidates;
}

export function openLightbox(images: string[], startIndex = 0): void {
  const list = images.filter(Boolean);
  if (list.length === 0) return;

  document.getElementById(LIGHTBOX_HOST_ID)?.remove();

  let index = Math.max(0, Math.min(list.length - 1, startIndex));

  const host = document.createElement('div');
  host.id = LIGHTBOX_HOST_ID;
  const shadow = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = LB_CSS;
  shadow.appendChild(style);

  const backdrop = document.createElement('div');
  backdrop.className = 'lb-backdrop';
  backdrop.innerHTML = `
    <div class="lb-top">
      <span class="lb-count" data-role="count"></span>
      <button class="lb-btn" data-act="close">关闭</button>
    </div>
    <div class="lb-stage" data-role="stage">
      <img class="lb-img" data-role="img" alt="大图预览" />
    </div>
    <div class="lb-foot">
      <div class="lb-nav">
        <button class="lb-btn" data-act="prev">‹ 上一张</button>
        <button class="lb-btn" data-act="next">下一张 ›</button>
      </div>
      <button class="lb-btn" data-act="save">保存原图</button>
    </div>
  `;

  const imgEl = backdrop.querySelector<HTMLImageElement>('[data-role="img"]')!;
  const countEl = backdrop.querySelector<HTMLElement>('[data-role="count"]')!;
  const prevBtn = backdrop.querySelector<HTMLButtonElement>('[data-act="prev"]')!;
  const nextBtn = backdrop.querySelector<HTMLButtonElement>('[data-act="next"]')!;
  const saveBtn = backdrop.querySelector<HTMLButtonElement>('[data-act="save"]')!;

  let fallbackCandidates: string[] = [];
  let fallbackCursor = 0;

  imgEl.addEventListener('error', () => {
    if (fallbackCursor + 1 < fallbackCandidates.length) {
      fallbackCursor += 1;
      imgEl.src = fallbackCandidates[fallbackCursor]!;
    }
  });

  const sync = (): void => {
    resetTransform();
    fallbackCandidates = buildDoubanImageFallbacks(list[index]!);
    fallbackCursor = 0;
    imgEl.src = fallbackCandidates[0] ?? list[index]!;
    countEl.textContent = `${index + 1} / ${list.length}`;
    prevBtn.disabled = index <= 0;
    nextBtn.disabled = index >= list.length - 1;
    prevBtn.style.opacity = prevBtn.disabled ? '0.35' : '1';
    nextBtn.style.opacity = nextBtn.disabled ? '0.35' : '1';
  };

  /*
   * 手势：双指缩放 / 放大后单指拖动 / 单击退出 / 未放大时左右滑动翻页。
   *
   * 以前只有「双击缩放 + pointer 翻页」，而且单击图片没有任何反应；
   * 现在按用户要求：二指放大，放大后可以拖着看超出屏幕的部分，单击直接退出。
   * 单击退出和「滑动翻页」靠位移区分：位移超过 10px 就不算单击。
   */
  const stage = backdrop.querySelector<HTMLElement>('[data-role="stage"]')!;
  let scale = 1;
  let tx = 0;
  let ty = 0;
  let pinchStartDist = 0;
  let pinchStartScale = 1;
  let panStartX = 0;
  let panStartY = 0;
  let panTx = 0;
  let panTy = 0;
  let tapInfo: { x: number; y: number; t: number } | null = null;
  let moved = false;
  let stageW = 0;
  let stageH = 0;

  const applyTransform = (): void => {
    imgEl.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;
    imgEl.style.cursor = scale > 1 ? 'move' : 'pointer';
  };

  /** 拖到边界就停住，别把图拖没（触摸期间复用缓存宽高，避免每帧同步强制回流） */
  const clampPan = (): void => {
    const w = stageW || stage.clientWidth;
    const h = stageH || stage.clientHeight;
    const maxX = Math.max(0, (w * scale - w) / 2);
    const maxY = Math.max(0, (h * scale - h) / 2);
    tx = Math.min(maxX, Math.max(-maxX, tx));
    ty = Math.min(maxY, Math.max(-maxY, ty));
  };

  function resetTransform(): void {
    scale = 1;
    tx = 0;
    ty = 0;
    imgEl.style.transition = 'transform 0.18s ease';
    applyTransform();
  }

  stage.addEventListener(
    'touchstart',
    (ev) => {
      const touches = ev.touches;
      moved = false;
      stageW = stage.clientWidth;
      stageH = stage.clientHeight;
      // 手指拖动与双指缩放期间关掉 0.18s CSS transition，消除滞后橡皮筋感
      imgEl.style.transition = 'none';
      if (touches.length >= 2) {
        const [a, b] = [touches[0]!, touches[1]!];
        pinchStartDist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1;
        pinchStartScale = scale;
        tapInfo = null;
        return;
      }
      const t = touches[0];
      if (!t) return;
      tapInfo = { x: t.clientX, y: t.clientY, t: Date.now() };
      panStartX = t.clientX;
      panStartY = t.clientY;
      panTx = tx;
      panTy = ty;
    },
    { passive: true },
  );

  stage.addEventListener(
    'touchmove',
    (ev) => {
      const touches = ev.touches;
      if (touches.length >= 2 && pinchStartDist > 0) {
        const [a, b] = [touches[0]!, touches[1]!];
        const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1;
        scale = Math.min(4, Math.max(1, (pinchStartScale * dist) / pinchStartDist));
        clampPan();
        applyTransform();
        moved = true;
        return;
      }
      const t = touches[0];
      if (!t || scale <= 1) return;
      tx = panTx + (t.clientX - panStartX);
      ty = panTy + (t.clientY - panStartY);
      if (Math.abs(t.clientX - panStartX) > 6 || Math.abs(t.clientY - panStartY) > 6) moved = true;
      clampPan();
      applyTransform();
    },
    { passive: true },
  );

  stage.addEventListener(
    'touchend',
    (ev) => {
      if (ev.touches.length > 0) return;
      pinchStartDist = 0;
      imgEl.style.transition = 'transform 0.18s ease';
      if (scale <= 1.02 && (scale !== 1 || tx !== 0 || ty !== 0)) {
        resetTransform();
      }
      const changed = ev.changedTouches[0];
      const tap = tapInfo;
      tapInfo = null;
      if (!changed || !tap) return;

      const dx = changed.clientX - tap.x;
      const dy = changed.clientY - tap.y;
      const isTap = !moved && Date.now() - tap.t < 320 && Math.abs(dx) < 10 && Math.abs(dy) < 10;
      if (isTap) {
        // 单击退出（用户要求：点一下就关）
        closeLightbox();
        return;
      }
      // 未放大时才用左右滑动翻页
      if (scale <= 1 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0 && index < list.length - 1) {
          index += 1;
          sync();
        } else if (dx > 0 && index > 0) {
          index -= 1;
          sync();
        }
      }
    },
    { passive: true },
  );

  // 桌面端兜底：没有 touch 事件时，点图片也能关
  imgEl.addEventListener('click', () => {
    closeLightbox();
  });

  const closeLightbox = (): void => {
    setNativeOverlayLock('lightbox', false);
    host.remove();
  };

  backdrop.addEventListener('click', (ev) => {
    const act = (ev.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset['act'];
    if (act === 'close' || ev.target === stage) {
      closeLightbox();
      return;
    }
    if (act === 'prev' && index > 0) {
      index -= 1;
      sync();
    } else if (act === 'next' && index < list.length - 1) {
      index += 1;
      sync();
    } else if (act === 'save') {
      void saveCurrentImage(list[index]!, saveBtn);
    }
  });

  shadow.appendChild(backdrop);
  document.body.appendChild(host);
  setNativeOverlayLock('lightbox', true, closeLightbox);
  sync();
}

function resolveImageExt(mime: string, url: string): string {
  const sub = (mime.split('/')[1] ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
  if (sub === 'jpeg' || sub === 'jpg') return 'jpg';
  if (sub === 'png' || sub === 'webp' || sub === 'gif' || sub === 'avif' || sub === 'bmp') return sub;
  const pathMatch = url.split(/[?#]/)[0]?.match(/\.([a-z0-9]{2,5})$/i);
  if (pathMatch?.[1]) {
    const ext = pathMatch[1].toLowerCase();
    return ext === 'jpeg' ? 'jpg' : ext;
  }
  return 'jpg';
}

function downloadViaNativeBridge(
  bridge: { downloadImage: (reqId: string, url: string) => void },
  url: string,
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const reqId = `dl_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const cb = (window.__daAppCallbacks ??= {});
    const prevHandler = cb.onDownloadDone;
    const cbHolder = cb as unknown as {
      __dlMap?: Map<string, { resolve: () => void; reject: (e: Error) => void }>;
      __dlInstalled?: boolean;
    };
    const pendingMap = (cbHolder.__dlMap ??= new Map<string, { resolve: () => void; reject: (e: Error) => void }>());

    if (!cb.onDownloadDone || !cbHolder.__dlInstalled) {
      cbHolder.__dlInstalled = true;
      cb.onDownloadDone = (id, ok, error) => {
        const entry = pendingMap.get(id);
        if (entry) {
          pendingMap.delete(id);
          if (ok) entry.resolve();
          else entry.reject(new Error(error || '保存失败'));
          return;
        }
        prevHandler?.(id, ok, error);
      };
    }

    const timer = window.setTimeout(() => {
      if (pendingMap.delete(reqId)) {
        reject(new Error('下载超时'));
      }
    }, 45_000);

    pendingMap.set(reqId, {
      resolve: () => {
        window.clearTimeout(timer);
        resolve();
      },
      reject: (err: Error) => {
        window.clearTimeout(timer);
        reject(err);
      },
    });

    try {
      bridge.downloadImage(reqId, url);
    } catch (err) {
      window.clearTimeout(timer);
      pendingMap.delete(reqId);
      reject(err instanceof Error ? err : new Error(String(err)));
    }
  });
}

export async function saveCurrentImage(url: string, btn: HTMLButtonElement): Promise<void> {
  const orig = btn.textContent;
  btn.textContent = '保存中…';
  btn.disabled = true;
  try {
    const bridge = (window as unknown as {
      __DA_ANDROID__?: {
        saveDownload?: (f: string, m: string, b64: string) => void;
        downloadImage?: (reqId: string, u: string) => void;
      };
    }).__DA_ANDROID__;

    if (bridge?.downloadImage) {
      await downloadViaNativeBridge({ downloadImage: bridge.downloadImage.bind(bridge) }, url);
    } else {
      const candidates = buildDoubanImageFallbacks(url);
      let resp: Response | null = null;
      let usedUrl = url;
      let lastStatus = 0;
      for (const candidate of candidates) {
        const r = await fetch(candidate);
        if (r.ok) {
          resp = r;
          usedUrl = candidate;
          break;
        }
        lastStatus = r.status;
      }
      if (!resp) throw new Error(`HTTP ${lastStatus || 'ERR'}`);
      const blob = await resp.blob();
      const mime = blob.type && blob.type.startsWith('image/') ? blob.type : resp.headers.get('content-type') || 'image/jpeg';
      const ext = resolveImageExt(mime, usedUrl);
      const filename = `douban-img-${Date.now()}.${ext}`;
      if (bridge?.saveDownload) {
        const bytes = new Uint8Array(await blob.arrayBuffer());
        let bin = '';
        for (let i = 0; i < bytes.length; i += 0x8000) {
          bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        }
        bridge.saveDownload(filename, mime, btoa(bin));
      } else {
        const objUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objUrl;
        a.download = filename;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL?.(objUrl), 5000);
      }
    }
    btn.textContent = '已保存';
  } catch {
    btn.textContent = '保存失败';
  } finally {
    window.setTimeout(() => {
      btn.textContent = orig;
      btn.disabled = false;
    }, 1500);
  }
}
