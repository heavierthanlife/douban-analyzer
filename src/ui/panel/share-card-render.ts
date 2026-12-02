import { CARD_FONT_STACK, type CardLayout } from '../../shared/share-card.js';

/**
 * 把卡片布局画到 canvas 上。
 * jsdom 没有 canvas 实现（getContext 返回 null），调用方要捕获错误并给明确提示。
 */

/**
 * 等中文字体就绪再画：字体没加载完就 fillText，中文会退化成方块或错字体。
 * 最多等 3 秒——超时也照画，总比点一下没反应好。
 */
export async function waitForFonts(timeoutMs = 3000): Promise<void> {
  const fonts = (document as Document & { fonts?: { ready?: Promise<unknown> } }).fonts;
  if (!fonts?.ready) return;
  await Promise.race([
    fonts.ready,
    new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
}

export function renderCardToCanvas(layout: CardLayout): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('当前环境不支持生成图片（需要浏览器 canvas）');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, layout.width, layout.height);
  // 左侧强调条：给卡片一点品牌色
  ctx.fillStyle = '#2e7d32';
  ctx.fillRect(0, 0, 10, layout.height);

  for (const block of layout.blocks) {
    ctx.font = `${block.weight} ${block.size}px ${CARD_FONT_STACK}`;
    ctx.fillStyle = block.color;
    ctx.fillText(block.text, block.x, block.y);
  }
  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob !== 'function') {
      reject(new Error('当前环境不支持生成图片（缺少 toBlob）'));
      return;
    }
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('生成图片失败：canvas 没有返回数据'))),
      'image/png',
    );
  });
}
