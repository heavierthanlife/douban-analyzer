import { describe, expect, it } from 'vitest';
import type { AnalysisMode, AnalysisResult, HistoryEntry } from '../src/shared/types.js';
import {
  autoBackupFilename,
  buildHistoryHtml,
  parseHistoryHtml,
} from '../src/shared/export-html.js';
import { maybeAutoBackup } from '../src/background/backup.js';
import { memoryHistoryStore } from '../src/background/history.js';
import { memoryStorage } from '../src/background/storage.js';
import { emptyStats } from './fixtures.js';

const NOW = new Date(2025, 0, 2, 3, 4).getTime();
const DAY_MS = 24 * 60 * 60 * 1000;
const URL_PREFIX = 'data:text/html;charset=utf-8,';
const LAST_AUTO_EXPORT = 'lastAutoExport';

function makeResult(overrides: Partial<AnalysisResult> = {}): AnalysisResult {
  return {
    mode: 'chat',
    headline: '大家在聊节目和日常',
    topics: [
      {
        entity: '张三',
        description: '被反复提到的人物',
        hotness: '🔥🔥',
        sentiment: 'mixed',
        citations: ['c-1'],
      },
    ],
    hotComments: [{ commentId: 'c-1', floor: 3, why: '被多人接话' }],
    highlights: [{ label: '金句', quote: '这就是名场面', commentId: 'c-1' }],
    caveats: ['样本仅覆盖部分楼层'],
    ...overrides,
  };
}

function makeEntry(overrides: Partial<HistoryEntry> = {}): HistoryEntry {
  return {
    schemaVersion: 2,
    topicId: '506773403',
    url: 'https://www.douban.com/group/topic/506773403/',
    title: '一个豆瓣话题',
    groupId: 'g-1',
    groupName: '某小组',
    analyzedAt: NOW,
    total: 120,
    lastCommentId: 'c-1',
    stats: { ...emptyStats, total: 120 },
    result: makeResult(),
    aliases: { groups: [] },
    provider: { id: 'deepseek', model: 'deepseek-chat' },
    ...overrides,
  };
}

interface DownloadCall {
  url: string;
  filename: string;
  saveAs?: boolean;
}

function makeDownload() {
  const calls: DownloadCall[] = [];
  const download = async (options: DownloadCall): Promise<number> => {
    calls.push(options);
    return calls.length;
  };
  return { calls, download };
}

function setupBackup(entries: HistoryEntry[], seed: Record<string, unknown> = {}) {
  const history = memoryHistoryStore(entries);
  const storage = memoryStorage(seed);
  const { calls, download } = makeDownload();
  return { history, storage, download, calls };
}

// ───────────────────────── 导出 ─────────────────────────

describe('历史记录 HTML 导出', () => {
  it('导出 → 导入字段一致', () => {
    const entry = makeEntry();
    const html = buildHistoryHtml([entry], { now: NOW });
    const parsed = parseHistoryHtml(html);

    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toEqual(entry);
    expect(parsed[0]?.topicId).toBe(entry.topicId);
    expect(parsed[0]?.title).toBe(entry.title);
    expect(parsed[0]?.total).toBe(entry.total);
    expect(parsed[0]?.result.headline).toBe(entry.result.headline);
    expect(parsed[0]?.result.topics).toEqual(entry.result.topics);
  });

  it('卡片展示模式、时间、楼层、话题与 caveats', () => {
    const html = buildHistoryHtml([makeEntry()], { now: NOW });

    expect(html).toContain('豆瓣AI分析助手 · 历史记录');
    expect(html).toContain('闲聊');
    expect(html).toContain('2025-01-02 03:04');
    expect(html).toContain('120 层');
    expect(html).toContain('1 个话题');
    expect(html).toContain('大家在聊节目和日常');
    expect(html).toContain('张三');
    expect(html).toContain('🔥🔥');
    expect(html).toContain('被反复提到的人物');
    expect(html).toContain('样本仅覆盖部分楼层');
    expect(html).toContain('高赞评论');
    expect(html).toContain('名场面');
    expect(html).toContain('prefers-color-scheme: dark');
    expect(html).toContain('#f5f5f5');
    expect(html).toContain('#121212');
  });

  it('三种模式徽标文案正确', () => {
    const cases: { mode: AnalysisMode; label: string }[] = [
      { mode: 'chat', label: '闲聊' },
      { mode: 'event', label: '事件' },
      { mode: 'mixed', label: '混合' },
    ];
    for (const item of cases) {
      const html = buildHistoryHtml(
        [makeEntry({ result: makeResult({ mode: item.mode }) })],
        { now: NOW },
      );
      expect(html).toContain(`<span class="badge">${item.label}</span>`);
    }
  });

  it('支持自定义标题与自动备份 footer', () => {
    const manual = buildHistoryHtml([makeEntry()], { now: NOW, title: '我的导出' });
    expect(manual).toContain('<title>我的导出</title>');
    expect(manual).toContain('导出于 2025-01-02 03:04');

    const auto = buildHistoryHtml([makeEntry()], { now: NOW, autoBackup: true });
    expect(auto).toContain('每日自动备份生成于 2025-01-02 03:04');
  });

  it('内容里的 </script> 不会破坏 HTML，且能正确回导', () => {
    const nasty = '标题 </script><script>alert("x")</script> & <b>粗</b>';
    const entry = makeEntry({
      title: nasty,
      result: makeResult({
        headline: '他说 </script> 就没了',
        caveats: ['注意 </script> 这种内容'],
      }),
    });
    const html = buildHistoryHtml([entry], { now: NOW });

    // 整个文档里只能有一个真正的 </script>（数据脚本自己的闭合标签）
    expect(html.match(/<\/script/gi)).toHaveLength(1);
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('<\\/script>');

    const parsed = parseHistoryHtml(html);
    expect(parsed[0]?.title).toBe(nasty);
    expect(parsed[0]?.result.headline).toBe('他说 </script> 就没了');
    expect(parsed[0]?.result.caveats).toEqual(['注意 </script> 这种内容']);
  });

  it('解析容忍 BOM、前后空白与属性顺序变化', () => {
    const entry = makeEntry();
    const html = buildHistoryHtml([entry], { now: NOW });

    const reordered = html.replace(
      '<script type="application/json" id="history-data">',
      "<script data-kind='backup' id='history-data' type=\"application/json\">",
    );
    expect(reordered).not.toBe(html);
    expect(parseHistoryHtml(`\uFEFF\n\n  ${reordered}\n\n`)[0]?.topicId).toBe(entry.topicId);

    const idInMiddle = html.replace(
      '<script type="application/json" id="history-data">',
      '<script id="history-data" data-x="1" type="application/json">',
    );
    expect(parseHistoryHtml(idInMiddle)).toHaveLength(1);
  });

  it('过滤缺少 topicId / analyzedAt 的条目', () => {
    const body = JSON.stringify([
      { topicId: 'ok-1', analyzedAt: 1, title: 'OK' },
      { topicId: 'no-time' },
      { analyzedAt: 2 },
      null,
      42,
      ['nested'],
    ]);
    const html = `<script type="application/json" id="history-data">${body}</script>`;
    const parsed = parseHistoryHtml(html);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.topicId).toBe('ok-1');
  });

  it('解析三类坏输入都抛中文错误', () => {
    expect(() => parseHistoryHtml('<html><body>nothing</body></html>')).toThrow(
      '文件格式不正确：没有找到历史数据',
    );
    expect(() => parseHistoryHtml('')).toThrow('文件格式不正确：没有找到历史数据');
    expect(() =>
      parseHistoryHtml('<script type="application/json" id="history-data">{not-json</script>'),
    ).toThrow(/文件格式不正确/);
    expect(() => parseHistoryHtml(buildHistoryHtml([], { now: NOW }))).toThrow(
      '文件里没有有效的历史记录',
    );
    expect(() => parseHistoryHtml('<script id="history-data">{"entries":[]}</script>')).toThrow(
      '文件里没有有效的历史记录',
    );
  });

  it('autoBackupFilename 日期格式与前缀正确', () => {
    const at = new Date(2025, 4, 7, 15, 30).getTime();
    expect(autoBackupFilename(at)).toBe('douban-ai-history/豆瓣AI分析助手-自动备份-2025-05-07.html');
    expect(autoBackupFilename()).toMatch(
      /^douban-ai-history\/豆瓣AI分析助手-自动备份-\d{4}-\d{2}-\d{2}\.html$/,
    );
  });
});

// ───────────────────────── 自动备份 ─────────────────────────

describe('每日自动备份', () => {
  it('首次执行下载一次，写回时间戳，data URL 可还原完整 HTML', async () => {
    const entry = makeEntry();
    const { history, storage, download, calls } = setupBackup([entry]);

    const result = await maybeAutoBackup({ history, storage, download, now: () => NOW });

    expect(result).toEqual({ ok: true, count: 1, filename: autoBackupFilename(NOW) });
    expect(calls).toHaveLength(1);

    const call = calls[0];
    expect(call).toBeDefined();
    const url = call?.url ?? '';
    expect(url.startsWith(URL_PREFIX)).toBe(true);

    const decoded = decodeURIComponent(url.slice(URL_PREFIX.length));
    expect(decoded.startsWith('<!DOCTYPE html>')).toBe(true);
    const parsed = parseHistoryHtml(decoded);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.topicId).toBe(entry.topicId);
    expect(parsed[0]?.result.headline).toBe(entry.result.headline);

    expect(call?.filename).toBe(autoBackupFilename(NOW));
    expect(call?.filename.startsWith('douban-ai-history/')).toBe(true);
    expect(call?.saveAs).toBe(false);

    const stored = await storage.get([LAST_AUTO_EXPORT, 'lastExportTime']);
    expect(stored[LAST_AUTO_EXPORT]).toBe(NOW);
    expect(stored['lastExportTime']).toBe(NOW);
  });

  it('24 小时内的第二次调用跳过；满 24h 重新备份', async () => {
    const { history, storage, download, calls } = setupBackup([makeEntry()]);

    await maybeAutoBackup({ history, storage, download, now: () => NOW });
    const second = await maybeAutoBackup({
      history,
      storage,
      download,
      now: () => NOW + 60 * 60 * 1000,
    });
    expect(second).toEqual({ ok: true, skipped: '最近 24 小时内已备份' });
    expect(calls).toHaveLength(1);

    const third = await maybeAutoBackup({ history, storage, download, now: () => NOW + DAY_MS });
    expect(third.ok).toBe(true);
    expect(third.count).toBe(1);
    expect(calls).toHaveLength(2);
  });

  it('force:true 忽略节流并更新时间戳', async () => {
    const { history, storage, download, calls } = setupBackup([makeEntry()]);
    await maybeAutoBackup({ history, storage, download, now: () => NOW });

    const forcedAt = NOW + 60 * 60 * 1000;
    const result = await maybeAutoBackup({
      history,
      storage,
      download,
      now: () => forcedAt,
      force: true,
    });

    expect(result).toEqual({ ok: true, count: 1, filename: autoBackupFilename(forcedAt) });
    expect(calls).toHaveLength(2);
    const stored = await storage.get(LAST_AUTO_EXPORT);
    expect(stored[LAST_AUTO_EXPORT]).toBe(forcedAt);
  });

  it('download 抛错时返回 ok:false 且不更新时间戳', async () => {
    const history = memoryHistoryStore([makeEntry()]);
    const storage = memoryStorage();
    const download = async (): Promise<number> => {
      throw new Error('下载被拒绝');
    };

    const result = await maybeAutoBackup({ history, storage, download, now: () => NOW });

    expect(result).toEqual({ ok: false, skipped: '备份失败: 下载被拒绝' });
    const stored = await storage.get(LAST_AUTO_EXPORT);
    expect(stored[LAST_AUTO_EXPORT]).toBeUndefined();
    const exportTime = await storage.get('lastExportTime');
    expect(exportTime['lastExportTime']).toBeUndefined();
  });

  it('失败不写时间戳，下一次调用会重试', async () => {
    const history = memoryHistoryStore([makeEntry()]);
    const storage = memoryStorage();
    const calls: DownloadCall[] = [];
    let shouldFail = true;
    const download = async (options: DownloadCall): Promise<number> => {
      calls.push(options);
      if (shouldFail) throw new Error('网络断开');
      return calls.length;
    };

    const failed = await maybeAutoBackup({ history, storage, download, now: () => NOW });
    expect(failed.ok).toBe(false);

    shouldFail = false;
    const retried = await maybeAutoBackup({ history, storage, download, now: () => NOW + 1000 });
    expect(retried).toEqual({
      ok: true,
      count: 1,
      filename: autoBackupFilename(NOW + 1000),
    });
    expect(calls).toHaveLength(2);
  });

  it('历史为空时跳过且不下载', async () => {
    const { history, storage, download, calls } = setupBackup([]);

    const result = await maybeAutoBackup({ history, storage, download, now: () => NOW });

    expect(result).toEqual({ ok: false, skipped: '没有历史记录' });
    expect(calls).toHaveLength(0);
  });

  it('并发调用只触发一次下载', async () => {
    const { history, storage, download, calls } = setupBackup([makeEntry()]);
    const deps = { history, storage, download, now: () => NOW };

    const [first, second] = await Promise.all([maybeAutoBackup(deps), maybeAutoBackup(deps)]);

    expect(calls).toHaveLength(1);
    expect(first).toEqual(second);
    expect(first.ok).toBe(true);
  });
});
