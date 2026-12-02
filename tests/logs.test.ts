import { describe, expect, it } from 'vitest';
import { appendLog, clearLogs, filterLogs, logKeyFor, readLogs, type LogEntry } from '../src/background/logs.js';
import { memoryStorage } from '../src/background/storage.js';

const NOW = Date.parse('2026-06-18T10:00:00Z');

describe('分析日志', () => {
  it('按月分 key 落盘，按时间倒序读出', async () => {
    const storage = memoryStorage();
    const deps = { storage, now: () => NOW };
    await appendLog(deps, { level: 'info', step: 'start', topicId: '1', title: '张杰演唱会', time: NOW });
    await appendLog(deps, { level: 'error', step: 'error', topicId: '2', detail: '超时', time: NOW + 1000 });
    const raw = await storage.get(null);
    const keys = Object.keys(raw).filter((k) => k.startsWith('analysisLog_'));
    expect(keys).toHaveLength(1);
    expect(keys[0]).toBe(logKeyFor(NOW));
    const logs = await readLogs(deps);
    expect(logs).toHaveLength(2);
    expect(logs[0]?.step).toBe('error');
  });

  it('每月有上限，超了挤掉最旧的', async () => {
    const storage = memoryStorage();
    const deps = { storage, now: () => NOW, perMonth: 3 };
    for (let i = 0; i < 5; i += 1) {
      await appendLog(deps, { level: 'info', step: 'map', detail: `#${i}`, time: NOW + i });
    }
    const logs = await readLogs(deps);
    expect(logs).toHaveLength(3);
    expect(logs.map((l) => l.detail)).toEqual(['#4', '#3', '#2']);
  });

  it('搜索支持拼音缩写和等级', async () => {
    const storage = memoryStorage();
    const deps = { storage, now: () => NOW };
    await appendLog(deps, { level: 'info', step: 'map', title: '张杰 演唱会', time: NOW });
    await appendLog(deps, { level: 'error', step: 'error', title: '周深', detail: '超时', time: NOW + 1 });
    const logs = await readLogs(deps);
    expect(filterLogs(logs, 'zj').map((l) => l.title)).toEqual(['张杰 演唱会']);
    expect(filterLogs(logs, 'zs').map((l) => l.title)).toEqual(['周深']);
    expect(filterLogs(logs, '演唱会').map((l) => l.title)).toEqual(['张杰 演唱会']);
    expect(filterLogs(logs, '', { level: 'error' }).map((l) => l.title)).toEqual(['周深']);
    expect(filterLogs(logs, 'error').map((l) => l.title)).toEqual(['周深']);
  });

  it('超过保留月数的旧月份被清空', async () => {
    const storage = memoryStorage({ 'analysisLog_2025-01': [{ id: 'x', time: 1, level: 'info', step: 'old' }] });
    const deps = { storage, now: () => NOW, keepMonths: 4 };
    await appendLog(deps, { level: 'info', step: 'start', time: NOW });
    const raw = await storage.get(null);
    expect((raw['analysisLog_2025-01'] as LogEntry[]).length).toBe(0);
  });

  it('清空日志返回条数', async () => {
    const storage = memoryStorage();
    const deps = { storage, now: () => NOW };
    await appendLog(deps, { level: 'info', step: 'a', time: NOW });
    await appendLog(deps, { level: 'info', step: 'b', time: NOW + 1 });
    const removed = await clearLogs(deps);
    expect(removed).toBe(2);
    expect(await readLogs(deps)).toHaveLength(0);
  });
});
