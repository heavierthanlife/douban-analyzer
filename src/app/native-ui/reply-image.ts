/**
 * 楼层回复的图片：认豆瓣认的格式，别把服务端会丢的东西发过去。
 *
 * 机制已用真实页面核实（在登录态浏览器里点「发送」，抓到的请求就是答案）：
 *  - 没有单独的图片上传接口，图片随 `add_comment` 一次性 multipart 提交；
 *  - 字段名就是表单里 file 输入的 name，现场是 `img`；
 *  - 提交按钮 `<input type="submit" name="submit_btn">` 也带 name，所以真实请求里
 *    确实有 `submit_btn=发送`（`new FormData(form)` 不含提交者，别被它误导）；
 *  - **表单自己声明的收图类型是** `image/jpg,image/jpeg,image/bmp,image/gif,image/png`
 *    —— 没有 webp、没有 heic。发一张 webp，服务端就把图丢掉，只剩文字。
 *
 * 所以这里只做一件事：把用户选的图对齐到这份白名单（缺 MIME 的按扩展名补上，
 * 不在名单里的明确拒绝并说清楚），**绝不重新编码** —— 动图必须原样发出去。
 */

/** 豆瓣回复表单自己声明的收图类型（现场从 input[accept] 读到的） */
export const DOUBAN_IMAGE_ACCEPT = 'image/jpeg,image/png,image/gif,image/bmp';

const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  jpe: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  bmp: 'image/bmp',
  dib: 'image/bmp',
};

/** 白名单（含几个等价的写法） */
const ACCEPTED_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/apng',
  'image/gif',
  'image/bmp',
  'image/x-bmp',
  'image/x-ms-bmp',
]);

/** 明确不收、但手机相册/浏览器常见的，单独给一句人话 */
const REJECTED_MIME: Record<string, string> = {
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
  'image/tiff': 'tiff',
};

export type NormalizedImage = { ok: true; file: File; type: string } | { ok: false; reason: string };

function extOf(name: string): string {
  const m = /\.([A-Za-z0-9]+)$/.exec(name ?? '');
  return m?.[1] ? m[1].toLowerCase() : '';
}

/**
 * 把要发的那张图对齐到豆瓣的白名单。
 * 缺 MIME（安卓选择器常见）就按扩展名补；补不出来或不在名单里就老实拒绝。
 * 重新包 File 时字节原样搬运，动图不会被压成一帧。
 */
export function normalizeReplyImage(file: File): NormalizedImage {
  const declared = (file.type || '').toLowerCase();
  const ext = extOf(file.name || '');
  const byExt = EXT_TO_MIME[ext];

  if (declared && ACCEPTED_MIME.has(declared)) {
    return { ok: true, file, type: declared };
  }
  if (declared && REJECTED_MIME[declared]) {
    const label = REJECTED_MIME[declared].toUpperCase();
    return { ok: false, reason: `豆瓣不收 ${label}，换成 jpg / png / gif / bmp 再发` };
  }
  if (byExt) {
    // 有扩展名就用它：把 MIME 补对，服务端才认得出这是图
    const fixed = new File([file], file.name, { type: byExt, lastModified: file.lastModified });
    return { ok: true, file: fixed, type: byExt };
  }
  if (declared && declared.startsWith('image/')) {
    return { ok: false, reason: `豆瓣不收 ${declared.replace('image/', '').toUpperCase()}，换成 jpg / png / gif / bmp 再发` };
  }
  return { ok: false, reason: '认不出这张图的格式，换成 jpg / png / gif / bmp 再发' };
}
