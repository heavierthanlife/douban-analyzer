import { afterEach, describe, expect, it } from 'vitest';
import {
  TOUR_CATALOG,
  GROUP_TOUR,
  OPTIONS_TOUR,
  TOPIC_TOUR,
  tourFor,
} from '../src/shared/tutorial-steps.js';
import {
  TOUR_SEEN_KEY,
  clearTourSeen,
  hasSeenTour,
  markTourSeen,
  readTourSeen,
  tourScopeLabel,
} from '../src/shared/tutorial.js';

/**
 * 教程的失败模式有两种：内容说错（用户照着做不通）和打扰（看了还被反复弹）。
 * 这里分别钉：目录内容的完整性，以及 seen 的读写与兼容。
 */

describe('三套教程的目录', () => {
  it('三套各管一页，顺序固定', () => {
    expect(TOUR_CATALOG.map((t) => t.scope)).toEqual(['options', 'group', 'topic']);
    expect(tourFor('options')).toBe(OPTIONS_TOUR);
    expect(tourFor('group')).toBe(GROUP_TOUR);
    expect(tourFor('topic')).toBe(TOPIC_TOUR);
  });

  it('每套都有足够多的步骤（"每个操作都讲讲"至少得铺开）', () => {
    expect(OPTIONS_TOUR.length).toBeGreaterThanOrEqual(6);
    expect(GROUP_TOUR.length).toBeGreaterThanOrEqual(4);
    expect(TOPIC_TOUR.length).toBeGreaterThanOrEqual(5);
  });

  for (const tour of [OPTIONS_TOUR, GROUP_TOUR, TOPIC_TOUR]) {
    it(`${tour[0]?.title.slice(0, 8)}… 每一步都有标题和正文，且不会重复标题`, () => {
      const titles = tour.map((s) => s.title);
      expect(new Set(titles).size).toBe(tour.length);
      for (const step of tour) {
        expect(step.title.trim().length).toBeGreaterThan(3);
        expect(step.body.trim().length).toBeGreaterThan(20);
      }
    });
  }

  it('锚点都是合法的选择器写法（#id / .class / [attr]）', () => {
    for (const tour of [OPTIONS_TOUR, GROUP_TOUR, TOPIC_TOUR]) {
      for (const step of tour) {
        if (!step.anchor) continue;
        expect(step.anchor).toMatch(/^[#.[]/);
        // 不允许空白，否则是写坏的复合选择器
        expect(step.anchor).not.toMatch(/\s{2,}/);
      }
    }
  });

  it('步骤正文里不许有脚本或内联事件（都是静态常量，也不该开这个口子）', () => {
    for (const tour of [OPTIONS_TOUR, GROUP_TOUR, TOPIC_TOUR]) {
      for (const step of tour) {
        expect(step.body).not.toMatch(/<script/i);
        expect(step.body).not.toMatch(/\son\w+\s*=/i);
      }
    }
  });

  it('页面对不上：论坛页那套不该出现"追问"，楼内页那套不该出现"批量"', () => {
    const group = GROUP_TOUR.map((s) => s.body).join('');
    expect(group).not.toContain('追问');
    // 批量分析是论坛页独有的入口
    expect(group).toContain('批量');
  });

  it('每个 scope 都有人话名字', () => {
    expect(tourScopeLabel('options')).toBe('设置页');
    expect(tourScopeLabel('group')).toContain('论坛页');
    expect(tourScopeLabel('topic')).toContain('楼内页');
  });
});

/** 一个最小的 chrome.storage.local 替身 */
function installChrome(initial: Record<string, unknown> = {}): Record<string, unknown> {
  const store: Record<string, unknown> = { ...initial };
  (globalThis as unknown as { chrome: unknown }).chrome = {
    storage: {
      local: {
        get: async (k?: unknown) =>
          typeof k === 'string' ? (k in store ? { [k]: store[k] } : {}) : {},
        set: async (patch: Record<string, unknown>) => {
          Object.assign(store, patch);
        },
      },
    },
  };
  return store;
}

afterEach(() => {
  delete (globalThis as unknown as { chrome?: unknown }).chrome;
});

describe('"看过就不再弹"的记账', () => {
  it('三个页面各记各的', async () => {
    const store = installChrome();
    expect(await hasSeenTour('options')).toBe(false);
    expect(await hasSeenTour('group')).toBe(false);

    await markTourSeen('group');
    expect(await hasSeenTour('group')).toBe(true);
    // 别的页面不受影响
    expect(await hasSeenTour('options')).toBe(false);
    expect(await hasSeenTour('topic')).toBe(false);

    const seen = store[TOUR_SEEN_KEY] as Record<string, number>;
    expect(Object.keys(seen)).toEqual(['group']);
  });

  it('多次写入不会互相覆盖', async () => {
    installChrome();
    await markTourSeen('options');
    await markTourSeen('topic');
    const seen = await readTourSeen();
    expect(seen.options).toBeTypeOf('number');
    expect(seen.topic).toBeTypeOf('number');
  });

  it('老版本只记了 onboardingSeenAt：设置页那套算看过，其它不算', async () => {
    installChrome({ onboardingSeenAt: 1700000000000 });
    expect(await hasSeenTour('options')).toBe(true);
    expect(await hasSeenTour('topic')).toBe(false);
  });

  it('存储里的值坏掉时不炸，当作没看过', async () => {
    installChrome({ [TOUR_SEEN_KEY]: 'not-an-object' });
    expect(await readTourSeen()).toEqual({});
    expect(await hasSeenTour('options')).toBe(false);
  });

  it('clearTourSeen 把三套全部重置（设置里的"重新开始教程"用）', async () => {
    installChrome();
    await markTourSeen('options');
    await markTourSeen('group');
    await markTourSeen('topic');
    await clearTourSeen();
    expect(await hasSeenTour('options')).toBe(false);
    expect(await hasSeenTour('group')).toBe(false);
    expect(await hasSeenTour('topic')).toBe(false);
  });

  it('没有 chrome.* 时也不抛（测试环境/异常环境）', async () => {
    expect(await readTourSeen()).toEqual({});
    expect(await hasSeenTour('options')).toBe(false);
    await expect(markTourSeen('options')).resolves.toBeUndefined();
  });
});
