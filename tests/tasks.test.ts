import { describe, expect, it } from 'vitest';
import { TaskRegistry } from '../src/background/tasks.js';
import { memoryStorage } from '../src/background/storage.js';

const tick = (ms = 5): Promise<void> => new Promise((r) => setTimeout(r, ms));

function make(): TaskRegistry {
  return new TaskRegistry({ storage: memoryStorage(), persistDelayMs: 0 });
}

describe('后台任务注册表（关窗口不中断的底座）', () => {
  it('跑完是 done，并把结果挂在快照上', async () => {
    const reg = make();
    const { snapshot, reused } = reg.create({ topicId: '100', url: 'https://x/1' });
    expect(reused).toBe(false);
    const snap = await reg.run(snapshot.id, async (ctl) => {
      ctl.progress({ stage: 'fetch-comments', message: '抓到 100 层', percent: 40 });
      return { headline: '结论' };
    });
    expect(snap?.state).toBe('done');
    expect(snap?.percent).toBe(100);
    expect((snap?.payload as { headline: string }).headline).toBe('结论');
    expect(snap?.trail).toContain('抓到 100 层');
  });

  it('同一个帖子重复点：复用正在跑的任务，不会开两个（不烧两倍 token）', () => {
    const reg = make();
    const first = reg.create({ topicId: '200', url: 'https://x/2' });
    void reg.run(first.snapshot.id, () => new Promise(() => undefined));
    const second = reg.create({ topicId: '200', url: 'https://x/2' });
    expect(second.reused).toBe(true);
    expect(second.snapshot.id).toBe(first.snapshot.id);
  });

  it('暂停是真的暂停：checkpoint 挂起，恢复后继续跑完，不重跑', async () => {
    const reg = make();
    const { snapshot } = reg.create({ topicId: '300', url: 'https://x/3' });
    let afterPause = 0;
    const runPromise = reg.run(snapshot.id, async (ctl) => {
      await tick();
      await ctl.checkpoint('第一步');
      afterPause += 1;
      await tick();
      return 'done';
    });
    await reg.pause(snapshot.id);
    await tick(20);
    expect(reg.get(snapshot.id)?.state).toBe('paused');
    expect(afterPause).toBe(0);
    await reg.resume(snapshot.id);
    const snap = await runPromise;
    expect(snap?.state).toBe('done');
    expect(afterPause).toBe(1);
  });

  it('只有显式 cancel 才会中止，且 checkpoint 抛 AbortError', async () => {
    const reg = make();
    const { snapshot } = reg.create({ topicId: '400', url: 'https://x/4' });
    const runPromise = reg.run(snapshot.id, async (ctl) => {
      await tick();
      await ctl.checkpoint('x');
      return 'never';
    });
    await reg.cancel(snapshot.id);
    const snap = await runPromise;
    expect(snap?.state).toBe('cancelled');
    expect(snap?.message).toBe('已中止');
  });

  it('浏览器把 Service Worker 回收后：落盘的 running 变 interrupted，不谎报进行中', async () => {
    const storage = memoryStorage({
      tasks: [
        {
          id: 't1',
          topicId: '500',
          url: 'https://x/5',
          title: '旧任务',
          groupId: '',
          groupName: '',
          state: 'running',
          stage: 'map',
          message: '正在跑',
          percent: 60,
          trail: [],
          startedAt: 1,
          updatedAt: 2,
        },
      ],
    });
    const reg = new TaskRegistry({ storage, persistDelayMs: 0 });
    await reg.init();
    const snap = reg.findForTopic('500');
    expect(snap?.state).toBe('interrupted');
    expect(snap?.message).toContain('重试');
  });

  it('落盘不带 payload（历史里已有结果，避免双份占空间）', async () => {
    const storage = memoryStorage();
    const reg = new TaskRegistry({ storage, persistDelayMs: 0 });
    const { snapshot } = reg.create({ topicId: '600', url: 'https://x/6' });
    await reg.run(snapshot.id, async () => ({ big: 'x'.repeat(1000) }));
    const saved = (await storage.get(['tasks']))['tasks'] as Record<string, unknown>[];
    expect(saved[0]?.['state']).toBe('done');
    expect(saved[0]?.['payload']).toBeUndefined();
  });

  it('订阅者能收到进度快照', async () => {
    const reg = make();
    const seen: string[] = [];
    reg.subscribe((s) => seen.push(s.state));
    const { snapshot } = reg.create({ topicId: '700', url: 'https://x/7' });
    await reg.run(snapshot.id, async (ctl) => {
      ctl.progress({ stage: 'reduce', message: '合并中', percent: 80 });
      return 1;
    });
    expect(seen).toContain('done');
  });
});
