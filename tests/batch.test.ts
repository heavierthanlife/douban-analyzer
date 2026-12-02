import { describe, expect, it } from 'vitest';
import {
  BatchRunner,
  planBatch,
  type BatchItem,
  type BatchSnapshot,
  type BatchThread,
} from '../src/background/batch.js';
import { memoryStorage } from '../src/background/storage.js';

const thread = (id: string, replies = 10, title = `帖 ${id}`): BatchThread => ({
  topicId: id,
  url: `https://www.douban.com/group/topic/${id}/`,
  title,
  replies,
});

function waitDone(runner: BatchRunner): Promise<BatchSnapshot> {
  return new Promise((resolve) => {
    const off = runner.subscribe((snap) => {
      if (snap.phase === 'done' || snap.phase === 'stopped') {
        off();
        resolve(snap);
      }
    });
  });
}

function items(topicIds: string[]): BatchItem[] {
  return topicIds.map((id) => ({
    ...thread(id),
    state: 'pending' as const,
    prevTotal: null,
    diff: 0,
  }));
}

describe('批量分析', () => {
  it('planBatch 把帖子分成：没分析过 / 有新回复 / 没变', () => {
    const plan = planBatch([thread('a', 100), thread('b', 50), thread('c', 130)], new Map([['a', 100], ['c', 100]]));
    expect(plan.fresh.map((i) => i.topicId)).toEqual(['b']);
    expect(plan.changed.map((i) => [i.topicId, i.diff])).toEqual([['c', 30]]);
    expect(plan.unchanged.map((i) => i.topicId)).toEqual(['a']);
  });

  it('0 回复的帖子进 empty 桶（多半是已关闭/还没人回），不进入待分析队列', () => {
    const plan = planBatch([thread('a', 0), thread('b', 12)], new Map());
    expect(plan.empty.map((i) => i.topicId)).toEqual(['a']);
    expect(plan.fresh.map((i) => i.topicId)).toEqual(['b']);
  });

  it('列表里的回复数可能少于已分析楼层（含已删），不应判成"负增长"', () => {
    const plan = planBatch([thread('a', 80)], new Map([['a', 100]]));
    expect(plan.unchanged.map((i) => i.topicId)).toEqual(['a']);
    expect(plan.unchanged[0]?.diff).toBe(0);
  });

  it('顺序跑完，成功计数与完成列表正确', async () => {
    const runner = new BatchRunner({
      storage: memoryStorage(),
      runOne: async () => ({ ok: true, total: 42 }),
    });
    const done = waitDone(runner);
    await runner.start({ groupId: 'g', groupName: '组', items: items(['1', '2', '3']) });
    const snap = await done;
    expect(snap.phase).toBe('done');
    expect(snap.doneCount).toBe(3);
    expect(snap.failedCount).toBe(0);
    expect(snap.items.every((i) => i.state === 'done' && i.total === 42)).toBe(true);
  });

  it('单个失败不影响后续，并可从失败点续跑', async () => {
    let attempts = 0;
    const runner = new BatchRunner({
      storage: memoryStorage(),
      runOne: async (t) => {
        attempts += 1;
        if (t.topicId === '2' && attempts <= 3) return { ok: false, error: '限流' };
        return { ok: true };
      },
    });
    const done1 = waitDone(runner);
    await runner.start({ groupId: 'g', groupName: '组', items: items(['1', '2', '3']) });
    const snap = await done1;
    expect(snap.failedCount).toBe(1);
    expect(snap.failedUrls).toHaveLength(1);

    const done2 = waitDone(runner);
    const next = await runner.retryFailed();
    expect(next).not.toBeNull();
    const snap2 = await done2;
    expect(snap2.items.filter((i) => i.topicId === '2')[0]?.state).toBe('done');
    expect(snap2.items.filter((i) => i.topicId === '1')[0]?.state).toBe('done');
  });

  it('暂停后当前帖子跑完就停住，继续后接着跑', async () => {
    let release: () => void = () => {};
    const started: string[] = [];
    const runner = new BatchRunner({
      storage: memoryStorage(),
      runOne: async (t) => {
        started.push(t.topicId);
        await new Promise<void>((resolve) => {
          release = resolve;
        });
        return { ok: true };
      },
    });
    void runner.start({ groupId: 'g', groupName: '组', items: items(['1', '2']) });
    await new Promise((r) => setTimeout(r, 10));
    runner.pause();
    release();
    await new Promise((r) => setTimeout(r, 20));
    const paused = runner.snapshot();
    expect(paused?.phase).toBe('paused');
    expect(started).toEqual(['1']);
    const done = waitDone(runner);
    runner.resume();
    await new Promise((r) => setTimeout(r, 10));
    release();
    const snap = await done;
    expect(started).toEqual(['1', '2']);
    expect(snap.doneCount).toBe(2);
  });

  it('停止后不再继续，已完成的结果保留', async () => {
    const runner = new BatchRunner({
      storage: memoryStorage(),
      runOne: async () => {
        await new Promise((r) => setTimeout(r, 30));
        return { ok: true };
      },
    });
    await runner.start({ groupId: 'g', groupName: '组', items: items(['1', '2', '3']) });
    await new Promise((r) => setTimeout(r, 5));
    const snap = runner.stop();
    expect(snap?.phase).toBe('stopped');
    expect(snap?.doneCount).toBe(0);
  });

  it('被浏览器回收后恢复：running 变 stopped，并列出可重试的帖子', async () => {
    const storage = memoryStorage({
      batchState: {
        id: 'b1',
        groupId: 'g',
        groupName: '组',
        phase: 'running',
        cursor: 1,
        items: [
          { ...thread('1'), state: 'done', prevTotal: null, diff: 0 },
          { ...thread('2'), state: 'running', prevTotal: null, diff: 0 },
          { ...thread('3'), state: 'pending', prevTotal: null, diff: 0 },
        ],
        doneCount: 1,
        failedCount: 0,
        skippedCount: 0,
        message: '',
        startedAt: 1,
        updatedAt: 2,
        failedUrls: [],
      },
    });
    const runner = new BatchRunner({ storage, runOne: async () => ({ ok: true }) });
    const snap = await runner.restore();
    expect(snap?.phase).toBe('stopped');
    expect(snap?.message).toContain('回收');
    expect(snap?.failedUrls).toHaveLength(2);
  });
});


describe('批量不会卡死（用户反馈：第一个跑完就停住）', () => {
  it('某一帖永远不返回时，超时判失败并继续下一帖', async () => {
    const runner = new BatchRunner({
      storage: memoryStorage(),
      itemTimeoutMs: 40,
      runOne: async (t) => {
        if (t.topicId === '1') {
          // 模拟网络黑洞/供应商不响应：这个 promise 永远不 resolve
          return new Promise(() => {});
        }
        return { ok: true, total: 12 };
      },
    });
    const done = waitDone(runner);
    await runner.start({ groupId: 'g', groupName: '组', items: items(['1', '2']) });
    const snap = await done;
    expect(snap.phase).toBe('done');
    expect(snap.items[0]?.state).toBe('failed');
    expect(snap.items[0]?.error).toMatch(/超时|没有结果/);
    expect(snap.items[1]?.state).toBe('done');
    expect(snap.doneCount).toBe(1);
    expect(snap.failedCount).toBe(1);
  }, 3000);

  it('runOne 报 skipped（0 回复/已关闭）时记为跳过，不算失败，并继续下一帖', async () => {
    const runner = new BatchRunner({
      storage: memoryStorage(),
      runOne: async (t) => {
        if (t.topicId === '1') return { ok: false, skipped: true, error: '0 回复（可能已被站方关闭），已跳过' };
        return { ok: true, total: 5 };
      },
    });
    const done = waitDone(runner);
    await runner.start({ groupId: 'g', groupName: '组', items: items(['1', '2']) });
    const snap = await done;
    expect(snap.items[0]?.state).toBe('skipped');
    expect(snap.skippedCount).toBe(1);
    expect(snap.failedCount).toBe(0);
    expect(snap.items[1]?.state).toBe('done');
  });

  it('落盘失败（storage 同步抛错）也不会把循环带死，照样跑到 done', async () => {
    const brokenStorage = {
      get: async () => ({}),
      set: () => {
        throw new Error('storage boom');
      },
    };
    const runner = new BatchRunner({
      storage: brokenStorage as never,
      runOne: async () => ({ ok: true }),
    });
    await runner.start({ groupId: 'g', groupName: '组', items: items(['1', '2']) });
    await new Promise((r) => setTimeout(r, 60));
    const after = runner.snapshot();
    expect(after?.phase).toBe('done');
    expect(after?.doneCount).toBe(2);
  });
});
