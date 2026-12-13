import { beforeEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  ACTIVE_WINDOW_MS,
  BASE_INTERVAL_MS,
  GLOBAL_COOLDOWN_MS,
  formatSince,
  pollDecision,
  readAutoRefresh,
  writeAutoRefresh,
  type PollInput,
} from '../src/app/native-ui/auto-refresh.js';

const NOW = 1_800_000_000_000;

const base: PollInput = {
  enabled: true,
  visible: true,
  atBottom: true,
  canReply: true,
  lastReplyAt: NOW - 5 * 60_000, // 5 分钟前还有人回复
  now: NOW,
  lastPollAt: NOW - BASE_INTERVAL_MS - 1000,
  globalLastPollAt: NOW - GLOBAL_COOLDOWN_MS - 1000,
  emptyStreak: 0,
  errorStreak: 0,
};

describe('自动刷新的节奏控制', () => {
  it('条件都满足时才轮询，且到点返回 0', () => {
    expect(pollDecision(base)).toBe(0);
  });

  it('默认关：开关没开就不轮询', () => {
    expect(pollDecision({ ...base, enabled: false })).toBeNull();
  });

  it('切后台 / 没滚到底 都不刷（避免打断阅读、白耗流量）', () => {
    expect(pollDecision({ ...base, visible: false })).toBeNull();
    expect(pollDecision({ ...base, atBottom: false })).toBeNull();
  });

  it('禁止回应的楼不再刷；12 小时没人回复的老楼也不刷', () => {
    expect(pollDecision({ ...base, canReply: false })).toBeNull();
    expect(pollDecision({ ...base, lastReplyAt: NOW - ACTIVE_WINDOW_MS - 1 })).toBeNull();
  });

  it('刚刷过就返回还要等多久，而不是立刻再刷', () => {
    const wait = pollDecision({ ...base, lastPollAt: NOW - 5_000 });
    expect(wait).toBeGreaterThan(BASE_INTERVAL_MS - 6_000);
  });

  it('连续没新内容会退避（45s → 90s → 180s）', () => {
    const lastPollAt = NOW - BASE_INTERVAL_MS - 1000; // 刚好过了基础间隔
    const zero = pollDecision({ ...base, emptyStreak: 0, lastPollAt });
    const one = pollDecision({ ...base, emptyStreak: 1, lastPollAt });
    const three = pollDecision({ ...base, emptyStreak: 3, lastPollAt });
    expect(zero).toBe(0); // 正常节奏：到点就刷
    expect(one).toBeGreaterThan(30_000); // 空一次 → 2 倍间隔，还要再等
    expect(three).toBeGreaterThan(one!); // 空三次 → 4 倍间隔
  });

  it('全 App 冷却：别的楼刚自动刷过，这里要等', () => {
    const wait = pollDecision({ ...base, globalLastPollAt: NOW - 3_000 });
    expect(wait).toBeGreaterThan(GLOBAL_COOLDOWN_MS - 4_000);
  });

  it('连续失败两次就停手，交给手动', () => {
    expect(pollDecision({ ...base, errorStreak: 2 })).toBeNull();
  });
});

describe('刷新时间的说法 + 开关持久化', () => {
  beforeEach(() => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/group/topic/9/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
  });

  it('formatSince 说人话', () => {
    expect(formatSince(0, NOW)).toBe('还没刷新过');
    expect(formatSince(NOW - 3_000, NOW)).toBe('刚刚刷新');
    expect(formatSince(NOW - 40_000, NOW)).toBe('40 秒前刷新');
    expect(formatSince(NOW - 5 * 60_000, NOW)).toBe('5 分钟前刷新');
    expect(formatSince(NOW - 2 * 3600_000, NOW)).toBe('2 小时前刷新');
  });

  it('开关读写走 localStorage', () => {
    expect(readAutoRefresh()).toBe(false);
    writeAutoRefresh(true);
    expect(readAutoRefresh()).toBe(true);
    writeAutoRefresh(false);
    expect(readAutoRefresh()).toBe(false);
  });
});
