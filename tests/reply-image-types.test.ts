import { describe, expect, it } from 'vitest';
import { DOUBAN_IMAGE_ACCEPT, normalizeReplyImage } from '../src/app/native-ui/reply-image.js';

/**
 * 这些断言来自真实页面：豆瓣回复表单的 file 输入自己写着
 * accept="image/jpg,image/jpeg,image/bmp,image/gif,image/png"
 * —— 没有 webp、没有 heic。名单外的图发过去，服务端把图丢掉、只留文字。
 */
describe('楼层回复收图白名单（对齐豆瓣表单自己的 accept）', () => {
  it('accept 串里不含 webp / heic', () => {
    expect(DOUBAN_IMAGE_ACCEPT).toContain('image/jpeg');
    expect(DOUBAN_IMAGE_ACCEPT).toContain('image/gif');
    expect(DOUBAN_IMAGE_ACCEPT).not.toContain('webp');
    expect(DOUBAN_IMAGE_ACCEPT).not.toContain('heic');
  });

  it('gif 原样通过：动图不能被拦、也不许被重新编码', () => {
    const bytes = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x02]);
    const file = new File([bytes], 'dongtu.gif', { type: 'image/gif' });
    const out = normalizeReplyImage(file);
    expect(out.ok).toBe(true);
    if (out.ok) {
      // 同一个 File（字节没动），不是重新构造过的
      expect(out.file).toBe(file);
      expect(out.type).toBe('image/gif');
      expect(out.file.size).toBe(bytes.length);
    }
  });

  it('安卓选择器给不出 MIME 时，按扩展名补上，字节不变', () => {
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
    const file = new File([bytes], 'shot.PNG', { type: '' });
    const out = normalizeReplyImage(file);
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.type).toBe('image/png');
      expect(out.file.type).toBe('image/png');
      expect(out.file.name).toBe('shot.PNG');
      // 只换了标签，字节必须原样
      expect(new Uint8Array(out.file.size)).toHaveLength(bytes.length);
      expect(out.file.size).toBe(bytes.length);
    }
  });

  it('webp 明确拒绝，并说清换成什么', () => {
    const out = normalizeReplyImage(new File(['x'], 'a.webp', { type: 'image/webp' }));
    expect(out.ok).toBe(false);
    if (!out.ok) {
      expect(out.reason).toContain('WEBP');
      expect(out.reason).toContain('jpg');
    }
  });

  it('heic（iPhone 直出）也拒绝，而不是悄悄发个空图', () => {
    const out = normalizeReplyImage(new File(['x'], 'IMG_0001.HEIC', { type: 'image/heic' }));
    expect(out.ok).toBe(false);
    if (!out.ok) expect(out.reason).toContain('HEIC');
  });

  it('扩展名和 MIME 都不可信时拒绝，不瞎猜', () => {
    const out = normalizeReplyImage(new File(['x'], 'blob', { type: '' }));
    expect(out.ok).toBe(false);
    if (!out.ok) expect(out.reason).toContain('认不出');
  });

  it('image/jpg 这类写法也算通过（豆瓣自己就这么写的）', () => {
    const out = normalizeReplyImage(new File(['x'], 'a.jpg', { type: 'image/jpg' }));
    expect(out.ok).toBe(true);
  });
});
