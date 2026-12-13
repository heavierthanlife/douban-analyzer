import { describe, expect, it } from 'vitest';
import {
  GROUP_RESUME_COOLDOWN_MS,
  formatSince,
  shouldRefreshGroupOnResume,
} from '../src/app/native-ui/auto-refresh.js';

const NOW = 1_800_000_000_000;

describe('返回组列表时的刷新节流', () => {
  it('首次返回组列表立即允许刷新', () => {
    expect(shouldRefreshGroupOnResume(0, NOW, false)).toBe(true);
  });

  it('正在刷新中时不重入', () => {
    expect(shouldRefreshGroupOnResume(0, NOW, true)).toBe(false);
    expect(shouldRefreshGroupOnResume(NOW - GROUP_RESUME_COOLDOWN_MS - 1000, NOW, true)).toBe(false);
  });

  it('冷却期内不连发重复请求，过了冷却期才放行', () => {
    expect(shouldRefreshGroupOnResume(NOW - 500, NOW, false)).toBe(false);
    expect(shouldRefreshGroupOnResume(NOW - GROUP_RESUME_COOLDOWN_MS + 1, NOW, false)).toBe(false);
    expect(shouldRefreshGroupOnResume(NOW - GROUP_RESUME_COOLDOWN_MS, NOW, false)).toBe(true);
  });
});

describe('刷新时间的说法', () => {
  it('formatSince 说人话', () => {
    expect(formatSince(0, NOW)).toBe('还没刷新过');
    expect(formatSince(NOW - 3_000, NOW)).toBe('刚刚刷新');
    expect(formatSince(NOW - 40_000, NOW)).toBe('40 秒前刷新');
    expect(formatSince(NOW - 5 * 60_000, NOW)).toBe('5 分钟前刷新');
    expect(formatSince(NOW - 2 * 3600_000, NOW)).toBe('2 小时前刷新');
  });
});
