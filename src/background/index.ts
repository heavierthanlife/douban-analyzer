import type { AnalysisSettings, ConfigV2, HistoryEntry, SeedPreset } from '../shared/types.js';
import { findProvider, CUSTOM_PROVIDER } from '../providers/catalog.js';
import { discoverModels } from '../providers/discovery.js';
import { testConnection } from '../providers/connection-test.js';
import { IdbHistoryStore } from './history.js';
import {
  chromeLexiconStore,
  chromeLexiconSnapshotStore,
  copyLexiconEntries,
  emptyLexicon,
  isUnusedSeedDictionary,
  type LexiconStore,
  applySeed,
} from '../lexicon/store.js';
import {
  BUILTIN_SEED_PRESET_ID,
  findSeedPreset,
  isYinzongGroupName,
  presetEntriesFromLexicon,
  seedPresetForGroup,
} from '../lexicon/presets.js';
import { SEED_ENTRIES } from '../lexicon/seed-cn.js';
import {
  addManualEntry,
  archiveEntry,
  confirmEntry,
  deleteEntry,
  exportText,
  importText,
  mergeEntries,
  renameCanonical,
  setAliases,
  accumulateEvidence,
  promotedTerms,
  prunePending,
  trimPending,
} from '../lexicon/store.js';
import {
  chromeStorage,
  endpointKey,
  findTarget,
  loadConfig,
  migrateFromV1,
  migrateHistoryEntry,
  normalizeBaseUrl,
  saveConfig,
  setApiKey,
  upsertTarget,
  type ConfigPatch,
  type LegacyInput,
  type StorageLike,
} from './storage.js';
import {
  analyzeOne,
  assertModel,
  makeChatFn,
  originPattern,
  resolveApiKey,
  resolvePreset,
  resolveProviderLabel,
  type RunnerResult,
} from './runner.js';
import { buildAliasPrompt, parseAliasTable } from '../analysis/aliases.js';
import { extractJson } from '../shared/json-contract.js';
import { ACTIVE_STATES, TaskRegistry, type TaskControl, type TaskSnapshot } from './tasks.js';
import { BatchRunner, planBatch, type BatchItem, type BatchSnapshot, type BatchThread } from './batch.js';
import { appendLog, clearLogs, filterLogs, readLogs, type LogDeps, type LogLevel } from './logs.js';
import { maybeAutoBackup } from './backup.js';
import { buildHistoryHtml, parseHistoryHtml } from '../shared/export-html.js';
import { registerLexiconContextMenu, handleContextMenuClick, type MenuApi } from './context-menu.js';
import { streamChat } from '../providers/stream.js';
import { normalizeComments } from '../data/normalizer.js';
import { buildGroupDigest } from '../analysis/group-digest.js';
import { applyHistoryEdit, type HistoryEditPatch } from './history-edit.js';
import { fetchThreadWithRetry } from './followup-fetch.js';
import { appendFollowup } from './followup-store.js';
import {
  buildFollowupPrompt,
  extractFloorCitations,
  pickRelatedThreads,
  selectFloors,
  type FollowupFloor,
} from '../analysis/followup.js';
import { FREE_PRESET, buildFreePresetPatch } from '../providers/free-preset.js';
import { DoubanClient } from '../data/douban-client.js';
import { DoubanError, type GroupTopicRow } from '../data/douban-client.js';

interface HistorySummaryRow {
  topicId: string;
  title: string;
  url: string;
  groupId: string;
  groupName: string;
  analyzedAt: number;
  total: number;
  headline: string;
  mode: HistoryEntry['result']['mode'];
  topicCount: number;
  topEntities: string[];
  hotComments: string[];
  highlights: string[];
  postDate?: string;
}

function toHistorySummaryRow(e: HistoryEntry): HistorySummaryRow {
  return {
    topicId: e.topicId,
    title: e.title,
    url: e.url,
    groupId: e.groupId,
    groupName: e.groupName,
    analyzedAt: e.analyzedAt,
    total: e.total,
    headline: e.result.headline,
    mode: e.result.mode,
    topicCount: e.result.topics.length,
    topEntities: e.result.topics.slice(0, 5).map((t) => t.entity),
    hotComments: e.result.hotComments.slice(0, 3).map((h) => h.why),
    highlights: e.result.highlights.slice(0, 5).map((h) => h.quote),
    postDate: e.postDate,
  };
}

const rawHistory = new IdbHistoryStore();
/** 历史列表轻量摘要缓存（几十 KB），写删自动失效，避免每次打开历史都全库扫 IndexedDB */
let cachedHistoryRows: HistorySummaryRow[] | null = null;
const history = {
  get: (topicId: string) => rawHistory.get(topicId),
  list: (limit?: number) => rawHistory.list(limit),
  count: () => rawHistory.count(),
  async put(entry: HistoryEntry): Promise<void> {
    cachedHistoryRows = null;
    await rawHistory.put(entry);
  },
  async remove(topicId: string): Promise<void> {
    if (cachedHistoryRows) {
      cachedHistoryRows = cachedHistoryRows.filter((r) => r.topicId !== topicId);
    }
    await rawHistory.remove(topicId);
  },
  async clear(): Promise<void> {
    cachedHistoryRows = [];
    await rawHistory.clear();
  },
};
/** 最近一次编辑的撤销快照（只保留最近一次，120 秒内可撤） */
const editUndo = new Map<string, { entry: HistoryEntry; at: number }>();
const storage: StorageLike = chromeStorage();
const lexiconStore: LexiconStore = chromeLexiconStore(storage);
const snapshotStore = chromeLexiconSnapshotStore(storage);
const tasks = new TaskRegistry({ storage });
const logDeps: LogDeps = { storage };
let batchConfig: ConfigV2 | null = null;

const batch = new BatchRunner({
  storage,
  runOne: async (thread, ctx) => {
    void appendLog(logDeps, {
      level: 'info',
      step: 'batch-item',
      topicId: thread.topicId,
      title: thread.title,
      detail: '开始',
    });

    // 先把话题本身探一次：被站方关闭/还没人回复的楼，0 层可分析，
    // 直接标"跳过"，别浪费 AI 调用也别污染历史。
    try {
      const probe = new DoubanClient({ fetchImpl: doubanFetchVia(batchTabId) });
      const topic = await probe.getTopic(thread.topicId);
      if (topic.commentsCount === 0) {
        void appendLog(logDeps, {
          level: 'warn',
          step: 'batch-item',
          topicId: thread.topicId,
          title: thread.title,
          detail: '0 回复（可能已关闭），跳过',
        });
        return { ok: false, skipped: true, error: '0 回复（可能已被站方关闭），已跳过' };
      }
    } catch (err) {
      if (err instanceof DoubanError && (err.code === 'not-found' || err.code === 'forbidden')) {
        const reason = err.code === 'not-found' ? '话题已删除，已跳过' : '无权限访问（私密/已关闭），已跳过';
        void appendLog(logDeps, {
          level: 'warn',
          step: 'batch-item',
          topicId: thread.topicId,
          title: thread.title,
          detail: reason,
        });
        return { ok: false, skipped: true, error: reason };
      }
      // 探测本身超时/网络抖动：继续走正常分析（它有自己更强的重试）
    }

    const attempt = async (): Promise<{ ok: true; total: number }> => {
      const result = await analyzeTopic({
        topicId: thread.topicId,
        url: thread.url,
        title: thread.title,
        tabId: batchTabId,
        batchId: ctx.batchId,
        signal: ctx.signal,
        config: batchConfig ?? undefined,
      });
      return { ok: true, total: result.total };
    };

    try {
      const out = await attempt();
      void appendLog(logDeps, {
        level: 'info',
        step: 'batch-item',
        topicId: thread.topicId,
        title: thread.title,
        detail: `完成 ${out.total} 层`,
      });
      return { ...out, ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const transient = /超时|timed?\s?out|aborted|abort|限流|429|网络|network|socket|ECONN/i.test(
        message,
      );
      if (/没有返回任何可读楼层|没有足够内容/.test(message)) {
        void appendLog(logDeps, {
          level: 'warn',
          step: 'batch-item',
          topicId: thread.topicId,
          title: thread.title,
          detail: `无可读楼层，跳过：${message}`,
        });
        return { ok: false, skipped: true, error: '没有可读楼层（可能已关闭/被折叠），已跳过' };
      }
      const permanent =
        err instanceof DoubanError && (err.code === 'not-found' || err.code === 'forbidden');
      if (permanent) {
        const reason =
          err.code === 'not-found' ? '话题已删除，已跳过' : '无权限访问（私密/已关闭），已跳过';
        void appendLog(logDeps, {
          level: 'warn',
          step: 'batch-item',
          topicId: thread.topicId,
          title: thread.title,
          detail: reason,
        });
        return { ok: false, skipped: true, error: reason };
      }
      if (transient && !ctx.signal.aborted) {
        void appendLog(logDeps, {
          level: 'warn',
          step: 'batch-item',
          topicId: thread.topicId,
          title: thread.title,
          detail: `第一次失败（${message}），3 秒后重试一次`,
        });
        await new Promise((r) => setTimeout(r, 3000));
        try {
          const out = await attempt();
          return { ...out, ok: true };
        } catch (err2) {
          const message2 = err2 instanceof Error ? err2.message : String(err2);
          void appendLog(logDeps, {
            level: 'error',
            step: 'batch-item',
            topicId: thread.topicId,
            title: thread.title,
            detail: `重试仍失败：${message2}`,
          });
          return { ok: false, error: message2 };
        }
      }
      void appendLog(logDeps, {
        level: 'error',
        step: 'batch-item',
        topicId: thread.topicId,
        title: thread.title,
        detail: message,
      });
      return { ok: false, error: message };
    }
  },
  onItemDone: (item, snap) => {
    broadcastBatch(snap);
    if (item.state === 'failed') {
      console.warn('[batch] 失败', item.url, item.error);
    }
  },
});

let batchTabId: number | undefined;

type Port = chrome.runtime.Port;

// ───────────────────────── 启动 ─────────────────────────

void (async () => {
  await tasks.init();
  await batch.restore();
})();

tasks.subscribe((snap) => broadcastTask(snap));
batch.subscribe((snap) => broadcastBatch(snap));

// 右键「加入本组代号词典」：SW 每次启动都重建（幂等），onInstalled 里也再挂一次兜底
const contextMenuApi: MenuApi = {
  removeAll: (cb) => chrome.contextMenus.removeAll(cb),
  create: (props) =>
    chrome.contextMenus.create({ id: props.id, title: props.title, contexts: props.contexts }),
};
try {
  registerLexiconContextMenu(contextMenuApi);
  chrome.contextMenus.onClicked.addListener((info, tab) => {
    handleContextMenuClick(info, tab, (tabId, message) => {
      void chrome.tabs.sendMessage(tabId, message).catch(() => undefined);
    });
  });
} catch {
  /* 没有 contextMenus 权限时不要影响其它功能 */
}

chrome.runtime.onInstalled.addListener(async (details) => {
  try {
    registerLexiconContextMenu(contextMenuApi);
  } catch {
    /* 同上 */
  }
  await runMigration();
  await logDeps.storage.set({ installedAt: Date.now() });
  // 内置免费预设：新安装直接激活；更新时只在用户本来就用这个端点时才接管，
  // 不覆盖用户自己选的供应商。Key 只在缺失时写入（用户改过就不动）。
  try {
    const config = await loadConfig(storage);
    const activate = details.reason === 'install';
    const dismissed = (await storage.get(['freePresetDismissed']))['freePresetDismissed'];
    // 用户手动删过免费预设：更新时不要又给他加回去；重装才重置
    if (activate) await storage.set({ freePresetDismissed: false });
    else if (dismissed === true) {
      /* 尊重删除 */
    } else {
      const patch = buildFreePresetPatch(config, false);
      if (patch) await saveConfig(patch, storage);
    }
  } catch {
    /* 预置失败不影响扩展启动 */
  }
  // 首次安装 / 每次更新后自动打开设置页：让用户先看到"换供应商"的提醒和当前配置
  if (details.reason === 'install' || details.reason === 'update') {
    try {
      await chrome.runtime.openOptionsPage();
    } catch {
      /* 打不开就算了（比如无痕模式） */
    }
  }
});

chrome.runtime.onStartup.addListener(async () => {
  await runMigration();
});

/** 幂等：只在发现 v1 数据且尚未迁移时动手 */
async function runMigration(): Promise<void> {
  try {
    const raw = await storage.get(null);
    const hasV2 = Boolean(raw['configV2']);
    const hasV1 =
      'aiProvider' in raw || 'aiApiKey' in raw || 'providerKeys' in raw || 'analysisHistory' in raw;
    if (hasV2 || !hasV1) return;

    const result = migrateFromV1(raw as LegacyInput);
    await saveConfig(result.config, storage);

    const legacy = raw['analysisHistory'];
    if (Array.isArray(legacy)) {
      let migrated = 0;
      for (const item of legacy) {
        const entry = migrateHistoryEntry(item);
        if (!entry) continue;
        const topicId = String(entry['topicId']);
        const existing = await history.get(topicId);
        if (existing) continue;
        await history.put({
          schemaVersion: 2,
          topicId,
          url: String(entry['url'] ?? ''),
          title: String(entry['title'] ?? ''),
          analyzedAt: Number(entry['date'] ?? Date.now()),
          total: Number(entry['totalComments'] ?? 0),
          lastCommentId: '',
          stats: entry['stats'] as never,
          result: {
            mode: 'mixed',
            headline: String(entry['aiSummary'] ?? ''),
            topics: Array.isArray(entry['topTopics'])
              ? (entry['topTopics'] as string[]).map((name) => ({
                  entity: name.split(/[:：]/)[0] ?? name,
                  description: name,
                  hotness: '🔥',
                  sentiment: 'neutral' as const,
                  citations: [],
                }))
              : [],
            hotComments: [],
            highlights: [],
            caveats: ['由旧版本记录迁移而来，缺少统计数据'],
          } as never,
          aliases: { groups: [] },
          groupId: '',
          groupName: '',
          provider: { id: 'legacy', model: '' },
        });
        migrated += 1;
      }
      console.log(`[migrate] 迁移 ${migrated} 条历史记录`);
    }
  } catch (err) {
    console.warn('[migrate] 迁移失败（不影响使用）', err);
  }
}

// ───────────────────────── 订阅广播 ─────────────────────────

interface Watcher {
  port: Port;
  topicId?: string;
  groupId?: string;
  batchWatch: boolean;
}

const watchers = new Set<Watcher>();

function broadcastTask(snap: TaskSnapshot): void {
  for (const w of watchers) {
    if (w.topicId && w.topicId !== snap.topicId) continue;
    if (!w.topicId && !w.batchWatch) continue;
    safePost(w.port, { type: 'task', task: stripPayload(snap) });
  }
}

function broadcastBatch(snap: BatchSnapshot): void {
  for (const w of watchers) {
    if (!w.batchWatch) continue;
    if (w.groupId && snap.groupId && w.groupId !== snap.groupId) continue;
    safePost(w.port, { type: 'batch', batch: snap });
  }
}

function stripPayload(snap: TaskSnapshot): TaskSnapshot {
  const { payload, ...rest } = snap;
  void payload;
  return rest;
}

function safePost(port: Port, msg: unknown): void {
  try {
    port.postMessage(msg);
  } catch {
    /* 端口已断：面板关了而已，任务不受影响 */
  }
}

/**
 * 追问：独立端口 + SSE 流式回答。
 *
 * 设计：
 * - 原文不落库，按需重抓（用户选定方案 A）；一次最多发给模型 followupMaxFloors 层
 * - 「同时查相关历史帖」只在同组历史里按标题/问题词挑最多 2 个，不做全组扫描
 * - 所有楼层引用都要能对上真实楼层，模型编的楼层不显示
 */
function setupFollowupPort(port: Port): void {
  let aborter: AbortController | null = null;
  let runSeq = 0;
  port.onMessage.addListener((msg: { action?: string; topicId?: string; question?: string; scope?: string }) => {
    if (msg?.action === 'cancel') {
      aborter?.abort();
      return;
    }
    if (msg?.action !== 'ask') return;
    aborter?.abort();
    aborter = new AbortController();
    const runId = ++runSeq;
    const isCurrent = (): boolean => runId === runSeq;
    void runFollowup(port, msg, aborter, isCurrent).catch((err) => {
      if (!isCurrent()) return;
      safePost(port, { type: 'error', error: err instanceof Error ? err.message : String(err) });
    });
  });
  port.onDisconnect.addListener(() => {
    aborter?.abort();
    runSeq++;
    void chrome.runtime.lastError;
  });
}

/** 抓一帖（带一次重试）；0 层不算成功 */
function fetchThread(
  client: DoubanClient,
  topicId: string,
): ReturnType<typeof fetchThreadWithRetry> {
  return fetchThreadWithRetry({ client }, topicId);
}

async function runFollowup(
  port: Port,
  msg: { topicId?: string; question?: string; scope?: string },
  aborter: AbortController,
  isCurrent: () => boolean,
): Promise<void> {
  // 连续 ask 时上一轮可能还在 catch/收尾：runId 过期的那一轮一律不再写这个 port，
  // 否则旧的「已停止」会落到新一次回答里
  const post = (payload: unknown): void => {
    if (isCurrent()) safePost(port, payload);
  };
  const question = String(msg.question ?? '').trim();
  const topicId = String(msg.topicId ?? '').trim();
  if (!question) {
    post({ type: 'error', error: '问题不能为空' });
    return;
  }
  if (!topicId) {
    post({ type: 'error', error: '找不到当前帖子' });
    return;
  }
  const config = await loadConfig(storage);
  if (config.analysis.followupEnabled === false) {
    post({
      type: 'error',
      error: '追问已在设置里关闭。想用的话去设置页打开「允许追问」',
    });
    return;
  }
  const preset = resolvePreset(config);
  if (!(await hasPermissionSafe(preset.baseUrl))) {
    post({
      type: 'error',
      error: `还没有授权访问 ${originPattern(preset.baseUrl)}：先在设置里点「保存并授权」`,
    });
    return;
  }
  const apiKey = resolveApiKey(config);
  const model = assertModel(config);
  const maxFloors = Math.max(5, Math.min(60, Number(config.analysis.followupMaxFloors) || 30));
  const tabId = port.sender?.tab?.id;
  const client = new DoubanClient({ fetchImpl: doubanFetchVia(tabId) });

  post({ type: 'status', message: '抓取楼层…' });
  const threadIds: string[] = [];
  const threadTitles = new Map<string, string>();
  const notes: string[] = [];
  const skipped: string[] = [];

  // 主帖：抓得到才算数；0 层不要拼进提示词
  let mainOk = false;
  try {
    const main = await fetchThread(client, topicId);
    if (main && main.comments.length > 0) {
      mainOk = true;
      threadIds.push(topicId);
      threadTitles.set(topicId, main.title);
    }
  } catch (err) {
    notes.push(`本帖抓取失败：${err instanceof Error ? err.message : String(err)}`);
  }

  if (msg.scope === 'group') {
    try {
      const group = await lookupGroup(topicId, tabId);
      if (group.groupId) {
        const entries = await history.list(200);
        const related = pickRelatedThreads(
          entries
            .filter((e) => e.groupId === group.groupId)
            .map((e) => ({
            topicId: e.topicId,
            title: e.title,
            keywords: [e.result.headline ?? '', ...(e.result.topics ?? []).map((t) => t.entity)],
          })),
          question,
          2,
          topicId,
        );
        for (const r of related) {
          threadIds.push(r.topicId);
          threadTitles.set(r.topicId, r.title);
        }
        if (related.length > 0) notes.push(`同时检索 ${related.length} 个历史帖`);
        else notes.push('历史里没有同主题的帖子，只查本帖');
      } else {
        notes.push('没能确定所属小组，只查本帖');
      }
    } catch {
      notes.push('没能确定所属小组，只查本帖');
    }
  }

  // 没有任何可查的楼：这帖还没分析过（或已关闭），要求先跑分析
  if (threadIds.length === 0) {
    const entry = await history.get(topicId);
    post({
      type: 'error',
      error: entry
        ? '这帖的历史还在，但现在抓不到楼层（可能已被关闭、折叠或需要登录）'
        : '这帖还没有分析过，暂时没有可追问的内容',
      canAnalyze: !entry,
    });
    return;
  }

  const perThread = Math.max(3, Math.floor(maxFloors / threadIds.length));
  const floors: FollowupFloor[] = [];
  for (const id of threadIds) {
    if (aborter.signal.aborted) return;
    try {
      const got = await fetchThread(client, id);
      if (!got || got.comments.length === 0) {
        skipped.push(threadTitles.get(id) || id);
        continue;
      }
      floors.push(
        ...selectFloors(normalizeComments(got.comments), question, perThread, {
          id,
          title: got.title || threadTitles.get(id) || '',
        }),
      );
    } catch (err) {
      skipped.push(threadTitles.get(id) || id);
      notes.push(`「${threadTitles.get(id) || id}」抓取失败：${err instanceof Error ? err.message : String(err)}`);
    }
    if (floors.length >= maxFloors) break;
  }
  if (skipped.length > 0) notes.push(`${skipped.length} 个帖子没有可读楼层，已跳过`);
  const picked = floors.slice(0, maxFloors);
  if (picked.length === 0) {
    post({
      type: 'error',
      error: mainOk
        ? '没有找到和问题相关的楼层（帖子可能已被关闭、折叠或需要登录）'
        : '这帖还没有分析过，暂时没有可追问的内容',
      canAnalyze: !mainOk && !(await history.get(topicId)),
    });
    return;
  }

  const entry = await history.get(topicId);
  const prompt = buildFollowupPrompt({
    question,
    floors: picked,
    threadTitles: Object.fromEntries(threadTitles),
    context: entry
      ? { headline: entry.result.headline, topics: entry.result.topics.map((t) => t.entity) }
      : undefined,
  });
  post({
    type: 'status',
    message: `检索到 ${picked.length} 层相关楼层，正在回答…`,
    floors: picked.length,
    threads: threadIds.length,
  });

  let answer = '';
  try {
    for await (const delta of streamChat(
      {
        preset,
        apiKey,
        model,
        messages: [
          { role: 'system', content: prompt.system },
          { role: 'user', content: prompt.user },
        ],
        temperature: 0.2,
        maxTokens: 900,
        signal: aborter.signal,
      },
      undefined,
      { timeoutMs: 120_000 },
    )) {
      answer += delta;
      post({ type: 'token', text: delta });
    }
  } catch (err) {
    if (aborter.signal.aborted) {
      post({ type: 'error', error: '已停止' });
      return;
    }
    throw err;
  }

  post({
    type: 'done',
    answer,
    citations: extractFloorCitations(answer, picked),
    notes,
    scope: { threads: threadIds.length, floors: picked.length },
  });
}

chrome.runtime.onConnect.addListener((port: Port) => {
  if (port.name === 'followup') {
    setupFollowupPort(port);
    return;
  }
  if (port.name !== 'task-watch') return;
  const watcher: Watcher = { port, batchWatch: false };
  watchers.add(watcher);

  port.onMessage.addListener((msg: { action?: string; topicId?: string; groupId?: string }) => {
    if (msg.action === 'ping') {
      safePost(port, { type: 'pong', at: Date.now() });
      return;
    }
    if (msg.action === 'watch') {
      watcher.topicId = msg.topicId;
      watcher.groupId = msg.groupId;
      watcher.batchWatch = Boolean(msg.groupId);
      // 立刻回一份当前状态，避免面板空等
      if (msg.topicId) {
        const snap = tasks.findForTopic(msg.topicId);
        if (snap) safePost(port, { type: 'task', task: stripPayload(snap) });
      }
      const snap = batch.snapshot();
      // 批量里的帖子页也要看到批量进度；同一份快照只发一次，别让面板双跑 apply
      if (snap && (watcher.batchWatch || msg.topicId)) {
        safePost(port, { type: 'batch', batch: snap });
      }
    }
  });

  port.onDisconnect.addListener(() => {
    void chrome.runtime.lastError;
    watchers.delete(watcher);
    // 注意：这里什么都不做。面板关闭不等于取消分析。
  });
});

// ───────────────────────── 单帖分析 ─────────────────────────

export interface AnalyzeTopicInput {
  topicId: string;
  url: string;
  title?: string;
  /** 调用方提前拍好的配置快照；批量整批共用同一份 */
  config?: ConfigV2;
  tabId?: number;
  batchId?: string;
  signal?: AbortSignal;
  checkpoint?: (label?: string) => Promise<void>;
  onProgress?: Parameters<typeof analyzeOne>[0]['deps']['onProgress'];
}

/** 真正干活的地方：抓取 → 统计 → 词典 → 模型 → 落库。单帖和批量共用。 */
async function analyzeTopic(input: AnalyzeTopicInput): Promise<RunnerResult> {
  // 分析一开始就把配置拍死：中途在设置页切供应商/模型，不会影响这一轮，
  // 下一次分析才生效（用户明确要求的行为）。
  const rawConfig = input.config ?? (await loadConfig(storage));
  const presetUrl = resolvePreset(rawConfig).baseUrl;
  const config: ConfigV2 =
    input.batchId && presetUrl.includes('api-maas.teleai.com.cn') && rawConfig.analysis.mapConcurrency > 1
      ? { ...rawConfig, analysis: { ...rawConfig.analysis, mapConcurrency: 1 } }
      : rawConfig;
  const started = Date.now();
  void appendLog(logDeps, {
    level: 'info',
    step: 'start',
    topicId: input.topicId,
    title: input.title,
    detail: `${config.providerId} / ${config.model}`,
  });

  const fetchImpl = doubanFetchVia(input.tabId);
  try {
    const result = await analyzeOne({
      topicId: input.topicId,
      url: input.url,
      deps: {
        config,
        storage,
        history,
        lexiconStore,
        // 豆瓣走页面代理；模型请求用扩展自己的 fetch（不经过豆瓣标签页）
        doubanFetch: fetchImpl,
        signal: input.signal,
        llmTimeoutMs: Math.max(30, config.analysis.llmTimeoutSec || 240) * 1000,
        beforeCall: input.checkpoint,
        onProgress: (e) => {
          input.onProgress?.(e);
          const isStreamHeartbeat = e.stage === 'reduce' && e.message.startsWith('合并中…已生成');
          if (!isStreamHeartbeat && (e.stage === 'map' || e.stage === 'reduce' || e.stage === 'fetch-comments')) {
            void appendLog(logDeps, {
              level: 'info',
              step: e.stage,
              topicId: input.topicId,
              title: input.title,
              detail: e.message,
            });
          }
        },
      },
    });

    // 注意：这里**不做**任何自动下载/自动备份。
    // 结果已经落在扩展内部的 IndexedDB 里（历史记录），
    // 用户想带走时自己点「导出」；不打招呼往桌面写文件是越界。

    void appendLog(logDeps, {
      level: 'info',
      step: 'done',
      topicId: input.topicId,
      title: result.topic.title,
      detail: `${result.total} 层 · ${Date.now() - started}ms · ${result.calls} 次调用`,
    });

    // 角标：这个帖子多少页（v2 的体验，一眼看出楼有多长）
    if (input.tabId && !input.batchId) {
      const pages = Math.max(1, Math.ceil(result.total / 100));
      void chrome.action
        .setBadgeText({ tabId: input.tabId, text: pages > 999 ? '999+' : String(pages) })
        .catch(() => undefined);
      void chrome.action
        .setBadgeBackgroundColor({ tabId: input.tabId, color: '#00B51D' })
        .catch(() => undefined);
    }
    return result;
  } catch (err) {
    void appendLog(logDeps, {
      level: 'error',
      step: 'error',
      topicId: input.topicId,
      title: input.title,
      detail: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}

function toPayload(result: RunnerResult, url: string): Record<string, unknown> {
  return {
    result: result.result,
    stats: result.stats,
    citations: result.citations,
    topLiked: result.topLiked,
    aliases: result.aliases,
    lexiconHits: result.lexiconHits,
    lexiconSuggestions: result.lexicon
      ? result.lexicon.entries.filter((e) => e.status === 'suggested' && !e.archived).length
      : 0,
    groupId: result.topic.groupId,
    groupName: result.topic.groupName,
    title: result.topic.title,
    url,
    total: result.total,
    lastCommentId: result.lastCommentId,
    incremental: result.incremental,
    mode: result.mode,
    warnings: result.warnings,
    calls: result.calls,
    tokens: result.tokens,
    ...(result.history.costCny !== undefined ? { costCny: result.history.costCny } : {}),
    analyzedAt: result.history.analyzedAt,
    postDate: result.topic.createTime,
    provider: result.history.provider,
  };
}

/**
 * 同时最多跑 1 个：AI 供应商都有速率限制，并行跑只会互相 429。
 * 多出来的任务进排队，前一个结束自动接上（v2 的分析队列）。
 */
const MAX_ACTIVE_TASKS = 1;
const pendingRuns = new Map<string, (ctl: TaskControl) => Promise<unknown>>();

function launchTask(id: string, runFn: (ctl: TaskControl) => Promise<unknown>): void {
  const active = tasks
    .list()
    .filter((t) => t.id !== id && ACTIVE_STATES.includes(t.state) && t.state !== 'queued');
  if (active.length >= MAX_ACTIVE_TASKS) {
    pendingRuns.set(id, runFn);
    void tasks.update(id, {
      state: 'queued',
      message: `排队中…（前面还有 ${active.length} 个任务）`,
    }).then(() => undefined, () => undefined);
    return;
  }
  void tasks.run(id, runFn).then(() => drainQueue(), () => drainQueue());
}

function drainQueue(): void {
  if (pendingRuns.size === 0) return;
  const running = tasks.list().filter((t) => t.state === 'running');
  if (running.length >= MAX_ACTIVE_TASKS) return;
  // 只挑"排队中"的；被用户暂停/中止过的留在 pendingRuns 里等 resume 或直接丢掉
  for (const [id, runFn] of [...pendingRuns]) {
    const snap = tasks.get(id);
    if (!snap) {
      pendingRuns.delete(id);
      continue;
    }
    if (snap.state !== 'queued') continue;
    pendingRuns.delete(id);
    void tasks.run(id, runFn).then(() => drainQueue(), () => drainQueue());
    return;
  }
}

/**
 * 开一个任务并（不等待地）跑起来。
 * 关键：任务的存活与面板无关——面板关了分析照跑。
 */
async function startTask(input: {
  topicId: string;
  url: string;
  title?: string;
  tabId?: number;
  settings?: Partial<AnalysisSettings>;
}): Promise<{ ok: true; task: TaskSnapshot; reused: boolean } | { ok: false; error: string }> {
  let config = await loadConfig(storage);
  if (input.settings) {
    await saveConfig({ analysis: { ...config.analysis, ...input.settings } }, storage);
    config = await loadConfig(storage);
  }
  const { snapshot, reused } = tasks.create({
    topicId: input.topicId,
    url: input.url,
    title: input.title,
    tabId: input.tabId,
  });
  if (reused) {
    // 同一个帖子正在跑：直接把现有任务交回去，不重复烧 token
    return { ok: true, task: stripPayload(snapshot), reused: true };
  }

  launchTask(snapshot.id, async (ctl: TaskControl) => {
    await ctl.checkpoint('开始前');
    const result = await analyzeTopic({
      topicId: input.topicId,
      url: input.url,
      title: input.title,
      tabId: input.tabId,
      config,
      signal: ctl.signal,
      checkpoint: (label) => ctl.checkpoint(label),
      onProgress: (e) => {
        ctl.progress(e);
        if (e.stage === 'fetch-topic' || e.stage === 'normalize') {
          ctl.describe({
            title: e.message.includes('《') ? e.message : undefined,
          });
        }
      },
    });
    ctl.describe({
      title: result.topic.title,
      groupId: result.topic.groupId,
      groupName: result.topic.groupName,
    });
    const payload = toPayload(result, input.url);
    return payload;
  });

  return { ok: true, task: stripPayload(snapshot), reused: false };
}

// ───────────────────────── 豆瓣请求（走页面上下文） ─────────────────────────

function doubanFetchVia(preferredTabId: number | undefined) {
  let goodTab: number | undefined;
  return async (url: string, init?: RequestInit): Promise<Response> => {
    const isAndroidEngine =
      typeof window !== 'undefined' &&
      Boolean((window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__);
    if (!isAndroidEngine) {
      const tried = new Set<number>();
      const candidates: number[] = [];
      if (goodTab !== undefined) candidates.push(goodTab);
      if (preferredTabId !== undefined) candidates.push(preferredTabId);
      try {
        const tabs = await chrome.tabs.query({
          url: ['https://www.douban.com/*', 'https://m.douban.com/*'],
        });
        for (const t of tabs) if (t.id !== undefined) candidates.push(t.id);
      } catch {
        /* 没有 tabs 权限时忽略，退到直连 */
      }
      for (const tabId of candidates) {
        if (tried.has(tabId)) continue;
        tried.add(tabId);
        try {
          const res = (await chrome.tabs.sendMessage(tabId, { type: 'douban:fetch', url })) as
            | { ok?: boolean; status?: number; body?: string }
            | undefined;
          if (res?.ok && typeof res.status === 'number' && typeof res.body === 'string') {
            goodTab = tabId;
            return new Response(res.body, { status: res.status });
          }
        } catch {
          /* 页面没响应（标签页关了/还没注入），换下一个 */
        }
      }
    }
    // Android Engine（原生 OkHttp 自带 CookieManager 登录态）或扩展直连兜底：限时，且不覆盖调用方已有的 signal
    const timeout = AbortSignal.timeout(30_000);
    const outer = init?.signal;
    const signal =
      outer && typeof AbortSignal.any === 'function' ? AbortSignal.any([outer, timeout]) : outer ?? timeout;
    return fetch(url, { ...init, signal });
  };
}

const groupCache = new Map<string, { groupId: string; groupName: string; title: string; postDate: string }>();

async function lookupGroup(
  topicId: string,
  tabId?: number,
): Promise<{ groupId: string; groupName: string; title: string; postDate: string }> {
  const cached = groupCache.get(topicId);
  if (cached) return cached;
  const client = new DoubanClient({ fetchImpl: doubanFetchVia(tabId) });
  const topic = await client.getTopic(topicId);
  const dateMatch = String(topic.createTime ?? '').match(/^(\d{4}-\d{2}-\d{2})/);
  const info = {
    groupId: topic.groupId,
    groupName: topic.groupName,
    title: topic.title,
    postDate: dateMatch?.[1] ?? '',
  };
  groupCache.set(topicId, info);
  return info;
}

/** 小组帖子列表：接口优先，失败返回 ok:false 让 content 退回 DOM 抓取 */
async function listGroupThreads(
  groupId: string,
  tabId: number | undefined,
  limit = 100,
): Promise<{ ok: boolean; threads: GroupTopicRow[]; error?: string }> {
  try {
    const client = new DoubanClient({ fetchImpl: doubanFetchVia(tabId) });
    const page = await client.listGroupTopics(groupId, { count: Math.min(limit, 100) });
    if (page.topics.length > 0) return { ok: true, threads: page.topics };
    return { ok: false, threads: [], error: '接口没有返回帖子（可能不是小组页面）' };
  } catch (err) {
    return { ok: false, threads: [], error: err instanceof Error ? err.message : String(err) };
  }
}

// ───────────────────────── 消息处理 ─────────────────────────

type Message =
  | { type: 'config:get' }
  | { type: 'config:set'; patch: ConfigPatch }
  | { type: 'key:set'; providerId: string; baseUrl?: string; apiKey: string }
  | { type: 'provider:save'; providerId: string; baseUrl?: string; model: string; label?: string; apiKey?: string; activate?: boolean }
  | { type: 'provider:activate'; id: string }
  | { type: 'provider:delete'; id: string }
  | { type: 'models:list'; providerId: string; baseUrl?: string; apiKey?: string }
  | { type: 'connection:test'; providerId: string; baseUrl?: string; model?: string; apiKey?: string }
  | { type: 'history:peek'; topicId: string }
  | { type: 'history:peekMany'; topicIds: string[] }
  | { type: 'history:get'; topicId: string }
  | { type: 'history:import'; entries: HistoryEntry[] }
  | { type: 'history:list' }
  | { type: 'history:remove'; topicId: string }
  | { type: 'history:clear' }
  | { type: 'history:export'; topicIds?: string[] }
  | { type: 'history:exportHtml'; topicIds?: string[] }
  | { type: 'history:parseHtml'; text: string }
  | { type: 'history:stats' }
  | { type: 'history:count' }
  | { type: 'task:start'; topicId: string; url: string; title?: string; settings?: Partial<AnalysisSettings> }
  | { type: 'task:state'; topicId: string }
  | { type: 'task:list' }
  | { type: 'task:pause'; id: string }
  | { type: 'task:resume'; id: string }
  | { type: 'task:cancel'; id: string }
  | { type: 'task:clearFinished' }
  | { type: 'batch:threads'; groupId: string; limit?: number }
  | { type: 'batch:plan'; groupId: string; threads: BatchThread[] }
  | { type: 'batch:start'; groupId: string; groupName: string; threads: BatchThread[] }
  | { type: 'batch:state' }
  | { type: 'batch:pause' }
  | { type: 'batch:resume' }
  | { type: 'batch:stop' }
  | { type: 'batch:retryFailed' }
  | { type: 'logs:list'; query?: string; level?: LogLevel | 'all'; limit?: number }
  | { type: 'logs:clear' }
  | { type: 'backup:now' }
  | { type: 'options:open'; hash?: string }
  | { type: 'providers:info' }
  | { type: 'topic:group'; topicId: string }
  | { type: 'lexicon:list' }
  | { type: 'lexicon:get'; groupId: string; groupName?: string }
  | { type: 'lexicon:add'; groupId: string; groupName: string; canonical: string; aliases: string[] }
  | { type: 'lexicon:confirm'; groupId: string; canonical: string }
  | { type: 'lexicon:delete'; groupId: string; canonical: string }
  | { type: 'lexicon:archive'; groupId: string; canonical: string; archived: boolean }
  | { type: 'lexicon:setAliases'; groupId: string; canonical: string; aliases: string[] }
  | { type: 'lexicon:rename'; groupId: string; from: string; to: string }
  | { type: 'lexicon:merge'; groupId: string; keep: string; merge: string }
  | { type: 'lexicon:importText'; groupId: string; groupName: string; text: string }
  | { type: 'lexicon:exportText'; groupId: string }
  | { type: 'lexicon:extract'; groupId: string; groupName: string }
  | { type: 'lexicon:forget'; groupId: string }
  | { type: 'lexicon:applySeed'; groupId: string; groupName: string; presetId?: string }
  | {
      type: 'lexicon:copyFromGroup';
      sourceGroupId: string;
      targetGroupId: string;
      targetGroupName?: string;
      mode?: 'merge' | 'replace';
    }
  | { type: 'lexicon:snapshots'; groupId: string }
  | { type: 'lexicon:rollback'; groupId: string; snapshotId?: string }
  | {
      type: 'lexicon:propose';
      groupId: string;
      groupName: string;
      candidates: { term: string; count: number; samples: string[] }[];
    }
  | {
      type: 'preset:createFromGroup';
      groupId: string;
      groupName: string;
      name?: string;
      bind?: boolean;
    }
  | {
      /** 保存一条追问到历史（刷新后还能看到） */
      type: 'followup:save';
      topicId: string;
      q: string;
      a: string;
      citations?: { floor: number; excerpt: string }[];
    }
  | {
      /** 手动编辑结果（结论/备注/隐藏话题），白名单字段 */
      type: 'history:update';
      topicId: string;
      patch: HistoryEditPatch;
    }
  | {
      /** 撤销最近一次手动编辑（同一 SW 会话内，120 秒内有效） */
      type: 'history:undoEdit';
      topicId: string;
    }
  | {
      /** 组内汇总：只聚合历史分析结果，不调用模型 */
      type: 'digest:group';
      groupId: string;
      groupName?: string;
      days?: number;
      limit?: number;
    }
  | {
      /**
       * 用某个小组当前的词表重拍这套预设的快照。
       * 不传 groupId 就用预设自己记住的来源组。
       */
      type: 'preset:updateFromGroup';
      presetId: string;
      groupId?: string;
    };

chrome.runtime.onMessage.addListener((msg: Message, sender, sendResponse) => {
  // 每次消息各自携带来源 tabId：不要写进全局变量，否则两条异步消息并发时后到的会覆盖前一条
  const senderTabId = sender.tab?.id;
  void handleMessage(msg, senderTabId).then(
    (res) => sendResponse(res),
    (err) => sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) }),
  );
  return true; // 异步响应
});

async function handleMessage(msg: Message, senderTabId?: number): Promise<unknown> {
  switch (msg.type) {
    case 'config:get': {
      const config = await loadConfig(storage);
      return { ok: true, config, hasKey: Boolean(config.keys[endpointKey(config.providerId, config.baseUrl)]) };
    }
    case 'config:set': {
      const config = await saveConfig(msg.patch, storage);
      return { ok: true, config };
    }
    case 'key:set': {
      await setApiKey(msg.providerId, msg.apiKey, storage, msg.baseUrl ?? '');
      return { ok: true };
    }
    case 'provider:save': {
      const config = await loadConfig(storage);
      const providerId = msg.providerId;
      const preset = findProvider(providerId);
      if (!preset) return { ok: false, error: `未知供应商：${providerId}` };
      const rawUrl = providerId === 'custom' ? String(msg.baseUrl ?? '') : preset.baseUrl;
      const baseUrl = providerId === 'custom' ? normalizeBaseUrl(rawUrl) : rawUrl;
      if (providerId === 'custom' && !baseUrl) {
        return { ok: false, error: '自定义供应商还没填 Base URL' };
      }
      const model = String(msg.model ?? '').trim();
      // 先校验再写任何东西：空模型曾导致"key 写进去了、target 没建、界面重置"的半截状态
      if (!model) return { ok: false, error: '还没选模型（填写模型名后再保存）' };
      if (msg.apiKey !== undefined) await setApiKey(providerId, msg.apiKey, storage, baseUrl);
      let fallbackLabel = preset.name;
      if (providerId === 'custom') {
        try {
          fallbackLabel = new URL(baseUrl).host;
        } catch {
          fallbackLabel = baseUrl;
        }
      }
      const label = String(msg.label ?? '').trim() || fallbackLabel;
      const targets = upsertTarget(config.targets, {
        id: endpointKey(providerId, baseUrl),
        providerId,
        baseUrl,
        model,
        label,
        lastUsedAt: Date.now(),
      });
      const patch: Partial<ConfigV2> = { targets };
      if (msg.activate !== false) {
        patch.providerId = providerId;
        patch.baseUrl = baseUrl;
        patch.model = model;
        patch.protocol = preset.protocol;
        patch.auth = preset.auth;
      }
      const next = await saveConfig(patch, storage);
      return { ok: true, config: next };
    }
    case 'provider:activate': {
      const config = await loadConfig(storage);
      const target = config.targets.find((t) => t.id === msg.id);
      if (!target) return { ok: false, error: '这条供应商记录不存在了，刷新设置页再试' };
      const preset = findProvider(target.providerId) ?? CUSTOM_PROVIDER;
      const targets = config.targets.map((t) =>
        t.id === target.id ? { ...t, lastUsedAt: Date.now() } : t,
      );
      const next = await saveConfig(
        {
          providerId: target.providerId,
          baseUrl: target.baseUrl,
          model: target.model,
          protocol: preset.protocol,
          auth: preset.auth,
          targets,
        },
        storage,
      );
      return { ok: true, config: next };
    }
    case 'provider:delete': {
      if (msg.id === FREE_PRESET.targetId) {
        await storage.set({ freePresetDismissed: true });
      }
      const config = await loadConfig(storage);
      if (!config.targets.some((t) => t.id === msg.id)) {
        return { ok: false, error: '这条供应商记录不存在了' };
      }
      const patch: Partial<ConfigV2> = {
        targets: config.targets.filter((t) => t.id !== msg.id),
      };
      // 删掉的正好是当前生效的那条：别让配置继续指着一个不存在的端点，
      // 退回内置默认（模型留空，等用户重新选），否则下一次分析会莫名报 key/URL 错。
      if (endpointKey(config.providerId, config.baseUrl) === msg.id) {
        const fallback = findProvider('deepseek') ?? CUSTOM_PROVIDER;
        patch.providerId = fallback.id;
        patch.baseUrl = fallback.baseUrl;
        patch.model = '';
        patch.protocol = fallback.protocol;
        patch.auth = fallback.auth;
      }
      const next = await saveConfig(patch, storage);
      return { ok: true, config: next };
    }
    case 'models:list': {
      const config = await loadConfig(storage);
      const baseUrl = msg.baseUrl ?? (config.providerId === msg.providerId ? config.baseUrl : '');
      const preset = resolvePreset({ ...config, providerId: msg.providerId, baseUrl });
      const apiKey =
        msg.apiKey ||
        config.keys[endpointKey(msg.providerId, baseUrl)] ||
        config.keys[msg.providerId] ||
        resolveApiKey(config);
      if (!(await hasPermissionSafe(preset.baseUrl))) {
        return {
          ok: false,
          error: `还没有授权访问 ${originPattern(preset.baseUrl)}：先在设置里点「保存并授权」`,
        };
      }
      const models = await discoverModels(
        preset,
        apiKey,
        (url, init) => fetch(url, init),
        preset.baseUrl,
      );
      return { ok: true, models: models.map((m) => m.id) };
    }
    case 'connection:test': {
      const config = await loadConfig(storage);
      const baseUrl = msg.baseUrl ?? (config.providerId === msg.providerId ? config.baseUrl : '');
      const preset = resolvePreset({ ...config, providerId: msg.providerId, baseUrl });
      const apiKey =
        msg.apiKey ||
        config.keys[endpointKey(msg.providerId, baseUrl)] ||
        config.keys[msg.providerId] ||
        resolveApiKey(config);
      if (!(await hasPermissionSafe(preset.baseUrl))) {
        return {
          ok: false,
          error: `还没有授权访问 ${originPattern(preset.baseUrl)}：先在设置里点「保存并授权」`,
        };
      }
      const result = await testConnection({
        preset,
        apiKey,
        model: msg.model ?? config.model,
        baseUrl: preset.baseUrl,
      });
      return { ok: true, result };
    }
    // ── 历史 ──
    case 'history:peek': {
      const entry = await history.get(msg.topicId);
      return {
        ok: true,
        exists: Boolean(entry),
        total: entry?.total ?? 0,
        analyzedAt: entry?.analyzedAt ?? 0,
        title: entry?.title ?? '',
      };
    }
    case 'history:peekMany': {
      const totals: Record<string, number> = {};
      for (const topicId of msg.topicIds ?? []) {
        const entry = await history.get(topicId);
        if (entry) totals[topicId] = entry.total;
      }
      return { ok: true, totals };
    }
    case 'followup:save': {
      const entry = await history.get(msg.topicId);
      if (!entry) return { ok: false, error: '找不到这条历史，先分析一次再追问' };
      const followups = appendFollowup(entry.followups, {
        q: msg.q,
        a: msg.a,
        citations: msg.citations,
      });
      if (followups === (entry.followups ?? null) || followups.length === 0) {
        return { ok: false, error: '这条追问内容为空，没有保存' };
      }
      const next: HistoryEntry = { ...entry, followups };
      await history.put(next);
      return { ok: true, followups };
    }
    case 'history:update': {
      const entry = await history.get(msg.topicId);
      if (!entry) return { ok: false, error: '找不到这条历史' };
      const result = applyHistoryEdit(entry, msg.patch);
      if (!result.ok) return { ok: false, error: result.error };
      if (result.changed) {
        editUndo.set(msg.topicId, { entry, at: Date.now() });
        await history.put(result.entry);
        void appendLog(logDeps, {
          level: 'info',
          step: 'history-edit',
          topicId: msg.topicId,
          detail: `手动编辑：结论/备注/隐藏话题（${entry.result.topics.length} → ${result.entry.result.topics.length} 个话题）`,
        });
      }
      return { ok: true, entry: result.entry, changed: result.changed };
    }
    case 'history:undoEdit': {
      const snap = editUndo.get(msg.topicId);
      if (!snap || Date.now() - snap.at > 120_000) {
        editUndo.delete(msg.topicId);
        return { ok: false, error: '没有可撤销的编辑（超过 120 秒或后台已重启）' };
      }
      await history.put(snap.entry);
      editUndo.delete(msg.topicId);
      return { ok: true, entry: snap.entry };
    }
    case 'history:get': {
      const entry = await history.get(msg.topicId);
      return { ok: true, entry };
    }
    case 'history:import': {
      return importEntries(msg.entries ?? []);
    }
    case 'history:list': {
      if (cachedHistoryRows === null) {
        const list = await history.list(200);
        cachedHistoryRows = list.map(toHistorySummaryRow);
      }
      return { ok: true, entries: cachedHistoryRows };
    }
    case 'history:remove': {
      const entry = await history.get(msg.topicId);
      await history.remove(msg.topicId);
      return { ok: true, entry };
    }
    case 'history:clear': {
      await history.clear();
      return { ok: true };
    }
    case 'history:export': {
      const list = await history.list(10_000);
      const entries = msg.topicIds?.length
        ? list.filter((e) => msg.topicIds?.includes(e.topicId))
        : list;
      return { ok: true, entries };
    }
    case 'history:exportHtml': {
      const list = await history.list(10_000);
      const entries = msg.topicIds?.length
        ? list.filter((e) => msg.topicIds?.includes(e.topicId))
        : list;
      return { ok: true, html: buildHistoryHtml(entries), count: entries.length };
    }
    case 'history:parseHtml': {
      const entries = parseHistoryHtml(msg.text);
      return { ok: true, entries };
    }
    case 'history:count': {
      if (cachedHistoryRows !== null && cachedHistoryRows.length < 200) {
        return { ok: true, count: cachedHistoryRows.length };
      }
      return { ok: true, count: await history.count() };
    }
    case 'history:stats': {
      const entries = await history.list(10_000);
      const lastExport = (await storage.get(['lastExportTime']))['lastExportTime'];
      return {
        ok: true,
        count: entries.length,
        floors: entries.reduce((sum, e) => sum + e.total, 0),
        groups: new Set(entries.map((e) => e.groupId).filter(Boolean)).size,
        lastExportTime: typeof lastExport === 'number' ? lastExport : 0,
      };
    }
    // ── 任务 ──
    case 'task:start': {
      return startTask({
        topicId: msg.topicId,
        url: msg.url,
        title: msg.title,
        tabId: senderTabId,
        settings: msg.settings,
      });
    }
    case 'task:state': {
      const snap = tasks.findForTopic(msg.topicId);
      return { ok: true, task: snap ? stripPayload(snap) : null };
    }
    case 'task:list': {
      return { ok: true, tasks: tasks.list().map(stripPayload) };
    }
    case 'task:pause': {
      const snap = await tasks.pause(msg.id);
      return { ok: Boolean(snap), task: snap };
    }
    case 'task:resume': {
      const snap = await tasks.resume(msg.id);
      if (snap && pendingRuns.has(msg.id)) {
        // 还没真正开跑就暂停了：改回"排队中"，让 drainQueue 接到
        await tasks.update(msg.id, { state: 'queued', message: '排队中，马上开始…' });
        drainQueue();
      }
      return { ok: Boolean(snap), task: snap };
    }
    case 'task:cancel': {
      pendingRuns.delete(msg.id);
      const snap = await tasks.cancel(msg.id);
      drainQueue();
      return { ok: Boolean(snap), task: snap };
    }
    case 'task:clearFinished': {
      await tasks.clearFinished();
      return { ok: true };
    }
    // ── 批量 ──
    case 'batch:threads': {
      batchTabId = senderTabId;
      const res = await listGroupThreads(msg.groupId, senderTabId, msg.limit ?? 100);
      return { ok: res.ok, threads: res.threads, error: res.error };
    }
    case 'batch:plan': {
      const totals = await historyTotals(msg.threads.map((t) => t.topicId));
      const plan = planBatch(msg.threads, totals);
      return {
        ok: true,
        fresh: plan.fresh.length,
        changed: plan.changed.length,
        unchanged: plan.unchanged.length,
        items: [...plan.fresh, ...plan.changed, ...plan.unchanged],
      };
    }
    case 'batch:start': {
      batchTabId = senderTabId;
      return startBatch(msg.groupId, msg.groupName, msg.threads);
    }
    case 'batch:state': {
      return { ok: true, batch: batch.snapshot() };
    }
    case 'batch:pause': {
      return { ok: true, batch: batch.pause() };
    }
    case 'batch:resume': {
      return { ok: true, batch: batch.resume() };
    }
    case 'batch:stop': {
      return { ok: true, batch: batch.stop() };
    }
    case 'batch:retryFailed': {
      const snap = await batch.retryFailed();
      return { ok: Boolean(snap), batch: snap };
    }
    // ── 日志 ──
    case 'logs:list': {
      const logs = await readLogs(logDeps, msg.limit ?? 300);
      return { ok: true, logs: filterLogs(logs, msg.query ?? '', { level: msg.level ?? 'all' }) };
    }
    case 'logs:clear': {
      const removed = await clearLogs(logDeps);
      return { ok: true, removed };
    }
    // ── 备份 ──
    case 'options:open': {
      // 用 tabs.create 而不是 openOptionsPage：后者没法带 #tutorial，教程就只能靠自动弹
      const hash = typeof msg.hash === 'string' && /^[a-z-]+$/.test(msg.hash) ? msg.hash : '';
      const url = chrome.runtime.getURL(`options.html${hash ? `#${hash}` : ''}`);
      await chrome.tabs.create({ url });
      return { ok: true };
    }
    case 'backup:now': {
      const res = await maybeAutoBackup({
        history,
        storage,
        download: (opts) => chrome.downloads.download(opts),
        force: true,
      });
      return { ...res, ok: res.ok };
    }
    case 'topic:group': {
      const group = await lookupGroup(msg.topicId, senderTabId);
      return { ok: true, ...group };
    }
    case 'digest:group': {
      const all = await history.list(500);
      const entries = all.filter((e) => e.groupId === msg.groupId);
      const groupName =
        msg.groupName || entries[0]?.groupName || msg.groupId;
      // 组帖总数只用来提示缺口；拿不到就算了，不影响汇总本身
      let groupTotal = 0;
      try {
        const listed = await listGroupThreads(msg.groupId, senderTabId, 100);
        if (listed.ok) groupTotal = listed.threads.length;
      } catch {
        groupTotal = 0;
      }
      const digest = buildGroupDigest(
        groupName,
        entries.map((e) => ({
          topicId: e.topicId,
          title: e.title,
          url: e.url,
          analyzedAt: e.analyzedAt,
          total: e.total,
          likes: e.stats?.likesSum ?? 0,
          result: {
            headline: e.result.headline,
            topics: e.result.topics,
            caveats: e.result.caveats,
            opinionClusters: e.result.opinionClusters,
          },
        })),
        { days: msg.days, limit: msg.limit, groupTotal },
      );
      void appendLog(logDeps, {
        level: 'info',
        step: 'digest',
        detail: `${groupName}：${digest.posts} 帖 / ${digest.floors} 层（不调用模型）`,
      });
      return { ok: true, groupName, ...digest };
    }
    case 'lexicon:list': {
      // 等一次性清理跑完，避免设置页第一次打开时还看到幽灵词表
      await lexiconPrune;
      const list = await lexiconStore.list();
      return {
        ok: true,
        groups: list
          .map((l) => ({
            groupId: l.groupId,
            groupName: l.groupName,
            confirmed: l.entries.filter((e) => e.status === 'confirmed' && !e.archived).length,
            suggested: l.entries.filter((e) => e.status === 'suggested' && !e.archived).length,
            pending: Object.keys(l.pending).length,
            updatedAt: l.updatedAt,
          }))
          // 空壳（0 确认 / 0 待确认 / 0 候选）不放到设置页里占位
          .filter((g) => g.confirmed + g.suggested + g.pending > 0),
        seedTotal: SEED_ENTRIES.length,
      };
    }
    case 'lexicon:get': {
      const existing = await lexiconStore.get(msg.groupId);
      const config = await loadConfig(storage);
      const resolvedName = msg.groupName || existing?.groupName || '';
      // 显式绑定了预设、或群名为「我离不开音综」时才自动灌入；其它小组保持空表按需手动载入/复制。
      const preset = seedPresetForGroup(config, msg.groupId, resolvedName);
      let lexicon = existing ?? emptyLexicon(msg.groupId, resolvedName);
      let seededNow = false;
      if (preset && !lexicon.seededAt) {
        const seeded = applySeed(lexicon, preset.entries);
        lexicon = {
          ...seeded.lexicon,
          groupName: resolvedName || lexicon.groupName,
          seededAt: Date.now(),
          seededPreset: preset.id,
        };
        await lexiconStore.save(lexicon);
        seededNow = true;
      } else if (existing && msg.groupName && existing.groupName !== msg.groupName) {
        lexicon = { ...existing, groupName: msg.groupName };
        await lexiconStore.save(lexicon);
      }
      return {
        ok: true,
        lexicon,
        seededNow,
        seedPreset: preset ? { id: preset.id, name: preset.name, count: preset.entries.length } : null,
      };
    }
    case 'lexicon:add':
    case 'lexicon:confirm':
    case 'lexicon:delete':
    case 'lexicon:archive':
    case 'lexicon:setAliases':
    case 'lexicon:rename':
    case 'lexicon:merge':
    case 'lexicon:importText':
    case 'lexicon:exportText': {
      const current = (await lexiconStore.get(msg.groupId)) ?? {
        groupId: msg.groupId,
        groupName: '',
        entries: [],
        pending: {},
        updatedAt: Date.now(),
      };
      if (msg.type === 'lexicon:exportText') {
        return { ok: true, text: exportText(current) };
      }
      const snapReason = (() => {
        switch (msg.type) {
          case 'lexicon:add':
            return `新增「${msg.canonical}」前`;
          case 'lexicon:confirm':
            return `确认「${msg.canonical}」前`;
          case 'lexicon:delete':
            return `删除「${msg.canonical}」前`;
          case 'lexicon:archive':
            return `${msg.archived ? '归档' : '恢复'}「${msg.canonical}」前`;
          case 'lexicon:setAliases':
            return `修改「${msg.canonical}」叫法前`;
          case 'lexicon:rename':
            return `改名「${msg.from}」前`;
          case 'lexicon:merge':
            return `合并「${msg.merge}」→「${msg.keep}」前`;
          case 'lexicon:importText':
            return '批量导入词典前';
        }
      })();
      await snapshotStore.push(msg.groupId, current, snapReason);
      let next = current;
      switch (msg.type) {
        case 'lexicon:add':
          next = addManualEntry(
            { ...current, groupName: msg.groupName || current.groupName },
            msg.canonical,
            msg.aliases,
          );
          break;
        case 'lexicon:confirm':
          next = confirmEntry(current, msg.canonical);
          break;
        case 'lexicon:delete':
          next = deleteEntry(current, msg.canonical);
          break;
        case 'lexicon:archive':
          next = archiveEntry(current, msg.canonical, msg.archived);
          break;
        case 'lexicon:setAliases':
          next = setAliases(current, msg.canonical, msg.aliases);
          break;
        case 'lexicon:rename':
          next = renameCanonical(current, msg.from, msg.to);
          break;
        case 'lexicon:merge':
          next = mergeEntries(current, msg.keep, msg.merge);
          break;
        case 'lexicon:importText': {
          const result = importText(
            { ...current, groupName: msg.groupName || current.groupName },
            msg.text,
          );
          next = result.lexicon;
          await lexiconStore.save(next);
          return { ok: true, lexicon: next, added: result.added };
        }
      }
      // 词条已经建了，对应的候选词就没必要继续攒着
      next = prunePending(next);
      await lexiconStore.save(next);
      return { ok: true, lexicon: next };
    }
    case 'lexicon:applySeed': {
      const config = await loadConfig(storage);
      const preset =
        findSeedPreset(config, msg.presetId) ??
        seedPresetForGroup(config, msg.groupId, msg.groupName) ??
        findSeedPreset(config, BUILTIN_SEED_PRESET_ID);
      if (!preset) return { ok: false, error: '找不到要载入的预设' };
      const current = (await lexiconStore.get(msg.groupId)) ?? {
        groupId: msg.groupId,
        groupName: msg.groupName,
        entries: [],
        pending: {},
        updatedAt: Date.now(),
      };
      await snapshotStore.push(msg.groupId, current, `载入「${preset.name}」前`);
      const result = applySeed(current, preset.entries);
      const lexicon = {
        ...result.lexicon,
        groupName: msg.groupName || result.lexicon.groupName,
        seededAt: Date.now(),
        seededPreset: preset.id,
      };
      await lexiconStore.save(lexicon);
      return { ok: true, lexicon, added: result.added, skipped: result.skipped };
    }
    case 'lexicon:copyFromGroup': {
      const source = await lexiconStore.get(msg.sourceGroupId);
      if (!source || source.entries.filter((e) => !e.archived).length === 0) {
        return { ok: false, error: '来源小组的词典是空的' };
      }
      const current = (await lexiconStore.get(msg.targetGroupId)) ?? {
        groupId: msg.targetGroupId,
        groupName: msg.targetGroupName ?? '',
        entries: [],
        pending: {},
        updatedAt: Date.now(),
      };
      const mode = msg.mode === 'replace' ? 'replace' : 'merge';
      await snapshotStore.push(
        msg.targetGroupId,
        current,
        `${mode === 'replace' ? '覆盖' : '合并'}复制自「${source.groupName || source.groupId}」前`,
      );
      const result = copyLexiconEntries(
        { ...current, groupName: msg.targetGroupName || current.groupName },
        source,
        mode,
      );
      await lexiconStore.save(result.lexicon);
      return { ok: true, lexicon: result.lexicon, added: result.added, skipped: result.skipped };
    }
    case 'lexicon:snapshots': {
      const list = await snapshotStore.list(msg.groupId);
      return {
        ok: true,
        snapshots: list.map(({ id, at, reason, count }) => ({ id, at, reason, count })),
      };
    }
    case 'lexicon:rollback': {
      const snap = await snapshotStore.get(msg.groupId, msg.snapshotId);
      if (!snap) return { ok: false, error: '没有可回滚的历史快照' };
      const current = (await lexiconStore.get(msg.groupId)) ?? emptyLexicon(msg.groupId, '');
      await snapshotStore.push(msg.groupId, current, `回滚到「${snap.reason}」前`);
      const restored = {
        ...current,
        entries: snap.entries.map((e) => ({ ...e, aliases: [...e.aliases] })),
        seededAt: current.seededAt ?? Date.now(),
        updatedAt: Date.now(),
      };
      await lexiconStore.save(restored);
      return { ok: true, lexicon: restored, restoredFrom: { id: snap.id, reason: snap.reason, count: snap.count } };
    }
    case 'lexicon:propose': {
      const candidates = (Array.isArray(msg.candidates) ? msg.candidates : []).filter(
        (c) => c && typeof c.term === 'string' && c.term.trim(),
      );
      if (candidates.length === 0) return { ok: true, groups: [] };
      try {
        const config = await loadConfig(storage);
        const preset = resolvePreset(config);
        if (!(await hasPermissionSafe(preset.baseUrl))) {
          return {
            ok: false,
            error: `还没有授权访问 ${originPattern(preset.baseUrl)}：先在设置里点「保存并授权」`,
          };
        }
        const apiKey = resolveApiKey(config);
        const model = assertModel(config);
        const chat = makeChatFn(
          preset,
          apiKey,
          model,
          undefined,
          undefined,
          Math.max(30, config.analysis.llmTimeoutSec || 240) * 1000,
        );
        const prompt = buildAliasPrompt(candidates, `小组：${msg.groupName || msg.groupId}`);
        const raw = await chat({
          messages: [
            { role: 'system', content: prompt.system },
            { role: 'user', content: prompt.user },
          ],
          temperature: 0.1,
          maxTokens: 1200,
          label: '词典草稿-归并',
          thinking: 'off',
          jsonMode: true,
        });
        const parsed = parseAliasTable(
          extractJson(raw.text),
          new Set(candidates.map((c) => c.term)),
        );
        void appendLog(logDeps, {
          level: 'info',
          step: 'lexicon-propose',
          detail: `候选 ${candidates.length} 个 → 建议 ${parsed?.groups.length ?? 0} 组`,
        });
        return { ok: true, groups: parsed?.groups ?? [], model };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : String(err) };
      }
    }
    case 'preset:createFromGroup': {
      const config = await loadConfig(storage);
      const lexicon = await lexiconStore.get(msg.groupId);
      const entries = presetEntriesFromLexicon(lexicon);
      if (entries.length === 0) {
        return { ok: false, error: '本组词表还没有已确认的条目' };
      }
      const name = String(msg.name ?? '').trim() || `${msg.groupName || '本组'}预设`;
      const groupName = lexicon?.groupName || msg.groupName || '';
      const preset: SeedPreset = {
        id: `preset-${Date.now().toString(36)}`,
        name,
        entries,
        sourceGroupId: msg.groupId,
        ...(groupName ? { sourceGroupName: groupName } : {}),
      };
      const bindings =
        msg.bind === false
          ? config.groupSeedBindings
          : { ...config.groupSeedBindings, [msg.groupId]: preset.id };
      const next = await saveConfig(
        { seedPresets: [...config.seedPresets, preset], groupSeedBindings: bindings },
        storage,
      );
      void appendLog(logDeps, {
        level: 'info',
        step: 'preset-create',
        detail: `${msg.groupName || msg.groupId} → 「${name}」（${entries.length} 条${msg.bind === false ? '' : '，已绑定本组'}）`,
      });
      return { ok: true, preset, config: next };
    }
    case 'preset:updateFromGroup': {
      const config = await loadConfig(storage);
      const preset = config.seedPresets.find((p) => p.id === msg.presetId);
      if (!preset) {
        return { ok: false, error: '找不到这套预设；内置预设不能改，需要先「存为预设」' };
      }
      const groupId = String(msg.groupId || preset.sourceGroupId || '').trim();
      if (!groupId) {
        return { ok: false, error: '这套预设还没有来源组，先在设置页选一个组' };
      }
      const lexicon = await lexiconStore.get(groupId);
      const entries = presetEntriesFromLexicon(lexicon);
      const groupName = lexicon?.groupName || preset.sourceGroupName || groupId;
      if (entries.length === 0) {
        return { ok: false, error: `「${groupName}」的词表还没有已确认的条目` };
      }
      const updated: SeedPreset = {
        ...preset,
        entries,
        sourceGroupId: groupId,
        sourceGroupName: groupName,
      };
      const next = await saveConfig(
        { seedPresets: config.seedPresets.map((p) => (p.id === preset.id ? updated : p)) },
        storage,
      );
      void appendLog(logDeps, {
        level: 'info',
        step: 'preset-update',
        detail: `「${preset.name}」← ${groupName}（${entries.length} 条）`,
      });
      return { ok: true, preset: updated, config: next, count: entries.length, groupName };
    }
    case 'lexicon:forget': {
      const existing = await lexiconStore.get(msg.groupId);
      if (existing) {
        await snapshotStore.push(msg.groupId, existing, '清空本组词典前');
      }
      if (existing && isYinzongGroupName(existing.groupName)) {
        await lexiconStore.save({
          ...existing,
          entries: [],
          pending: {},
          seededAt: existing.seededAt ?? Date.now(),
          seededPreset: undefined,
          updatedAt: Date.now(),
        });
      } else {
        await lexiconStore.remove(msg.groupId);
      }
      // 删除整套词表时顺手解除绑定，否则下次进这个组又会自己长回来
      const config = await loadConfig(storage);
      if (config.groupSeedBindings[msg.groupId]) {
        const bindings = { ...config.groupSeedBindings };
        delete bindings[msg.groupId];
        await saveConfig({ groupSeedBindings: bindings }, storage);
      }
      return { ok: true };
    }
    case 'lexicon:extract': {
      const current = (await lexiconStore.get(msg.groupId)) ?? {
        groupId: msg.groupId,
        groupName: msg.groupName,
        entries: [],
        pending: {},
        updatedAt: Date.now(),
      };
      const entries = await history.list(500);
      const terms: { term: string; count: number; topicId: string }[] = [];
      for (const e of entries) {
        if (e.groupId !== msg.groupId) continue;
        for (const c of e.candidateTerms ?? []) {
          terms.push({ term: c.term, count: c.count, topicId: e.topicId });
        }
      }
      const next = trimPending(
        accumulateEvidence(
          { ...current, groupName: msg.groupName || current.groupName },
          terms,
        ),
      );
      await lexiconStore.save(next);
      return {
        ok: true,
        lexicon: next,
        promoted: promotedTerms(next).map((p) => p.term),
        scanned: entries.filter((e) => e.groupId === msg.groupId).length,
      };
    }
    case 'providers:info': {
      const config = await loadConfig(storage);
      const preset = findProvider(config.providerId);
      return {
        ok: true,
        providerId: config.providerId,
        providerName:
          findTarget(config, config.providerId, config.baseUrl)?.label ||
          (config.providerId === CUSTOM_PROVIDER.id
            ? resolveProviderLabel(config, CUSTOM_PROVIDER)
            : preset?.name ?? config.providerId),
        baseUrl: config.baseUrl,
        model: config.model,
        targets: config.targets.length,
        hasKey: Boolean(config.keys[endpointKey(config.providerId, config.baseUrl)]),
        permission: await hasPermissionSafe(config.baseUrl),
        originPattern: config.baseUrl ? originPattern(config.baseUrl) : '',
      };
    }
    default:
      return { ok: false, error: '未知消息类型' };
  }
}

async function historyTotals(topicIds: string[]): Promise<Map<string, number>> {
  const totals = new Map<string, number>();
  for (const topicId of topicIds) {
    const entry = await history.get(topicId);
    if (entry) totals.set(topicId, entry.total);
  }
  return totals;
}

async function importEntries(entries: HistoryEntry[]): Promise<{ ok: true; imported: number }> {
  let imported = 0;
  for (const entry of entries ?? []) {
    if (!entry || typeof entry !== 'object' || !entry.topicId) continue;
    const exists = await history.get(String(entry.topicId));
    if (exists) continue; // 已有的不覆盖：用户自己分析出来的更可信
    await history.put({ ...entry, schemaVersion: 2 });
    imported += 1;
  }
  return { ok: true, imported };
}

/**
 * 批量开始：把选中的帖子按"没分析过/有新回复"排好，其余标 skipped。
 * 跳过的不删，只是不跑——面板上仍然看得见，重试时还能用。
 */
async function startBatch(
  groupId: string,
  groupName: string,
  threads: BatchThread[],
): Promise<{ ok: boolean; batch?: BatchSnapshot; error?: string }> {
  if (batch.snapshot()?.phase === 'running') {
    return { ok: false, error: '已经有一批在跑了，先暂停或停止它' };
  }
  const totals = await historyTotals(threads.map((t) => t.topicId));
  const plan = planBatch(threads, totals);
  const items: BatchItem[] = [
    ...plan.fresh,
    ...plan.changed,
    ...plan.unchanged.map((i) => ({
      ...i,
      state: 'skipped' as const,
      error: '回复数没变，已跳过',
    })),
    ...plan.empty.map((i) => ({
      ...i,
      state: 'skipped' as const,
      error: '0 回复（可能已被站方关闭），已跳过',
    })),
  ];
  if (!items.some((i) => i.state === 'pending')) {
    return { ok: false, error: '这些帖子都没有新回复，没什么可分析的' };
  }
  void appendLog(logDeps, {
    level: 'info',
    step: 'batch-start',
    detail: `${groupName || groupId}：待跑 ${items.filter((i) => i.state === 'pending').length} / 共 ${items.length}`,
  });
  // 整批用同一份配置快照：批量跑到一半切供应商，后面的帖子不会被换掉。
  batchConfig = await loadConfig(storage);
  const snap = await batch.start({ groupId, groupName, items });
  return { ok: true, batch: snap };
}

/**
 * 一次性清理幽灵词表：升级前「打开任意话题页就自动灌 51 条预设」留下的。
 * 只删同时满足「逐条等于内置预设」「该组从没分析过」「没攒过候选词」的，
 * 用户真正用过的词表一条都动不到（见 isUnusedSeedDictionary）。
 */
async function prunePhantomSeedLexicons(): Promise<void> {
  try {
    const marker = await storage.get(['lexiconPruneV1']);
    if (marker['lexiconPruneV1']) return;
    const [list, entries] = await Promise.all([lexiconStore.list(), history.list(10_000)]);
    const usedGroups = new Set(entries.map((e) => e.groupId).filter(Boolean));
    const removable = list.filter(
      (l) => !usedGroups.has(l.groupId) && isUnusedSeedDictionary(l, SEED_ENTRIES),
    );
    for (const l of removable) await lexiconStore.remove(l.groupId);
    // marker 成功后才写：中途失败下次启动还能重试
    await storage.set({ lexiconPruneV1: { at: Date.now(), removed: removable.length } });
    // 把「真正用过预设的组」记进白名单：升级后音综组继续自动带 51 条，
    // 不用用户再去点一次「内置预设」。
    const removedIds = new Set(removable.map((l) => l.groupId));
    const historyCount = new Map<string, number>();
    for (const e of entries) {
      if (e.groupId) historyCount.set(e.groupId, (historyCount.get(e.groupId) ?? 0) + 1);
    }
    const config = await loadConfig(storage);
    if (Object.keys(config.groupSeedBindings).length === 0) {
      // 老用户升级：把「用得最多、且之前灌过预设」的那一个组绑定到内置音综预设
      //（通常就是音综组）。其它组不绑——乐子组这类内容不适用，绑了等于换种方式串味。
      const keptSeeded = list
        .filter((l) => !removedIds.has(l.groupId) && l.seededAt)
        .sort((a, b) => (historyCount.get(b.groupId) ?? 0) - (historyCount.get(a.groupId) ?? 0));
      const main = keptSeeded[0];
      if (main && (historyCount.get(main.groupId) ?? 0) > 0) {
        await saveConfig(
          { groupSeedBindings: { [main.groupId]: BUILTIN_SEED_PRESET_ID } },
          storage,
        );
      }
    }
    if (removable.length > 0) {
      await appendLog(logDeps, {
        level: 'info',
        step: 'lexicon-prune',
        detail: `清理 ${removable.length} 个只有内置预设、从未分析过的词表：${removable
          .map((l) => l.groupName || l.groupId)
          .join('、')}`,
      });
    }
  } catch {
    /* 清理失败不影响分析；下次启动再试 */
  }
}

async function hasPermissionSafe(baseUrl: string): Promise<boolean> {
  try {
    if (!baseUrl) return false;
    return await chrome.permissions.contains({ origins: [originPattern(baseUrl)] });
  } catch {
    return false;
  }
}

// ───────────────────────── 快捷键 ─────────────────────────

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'trigger-analysis') return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url || !/douban\.com\/group\/topic\/\d+/.test(tab.url)) {
    return;
  }
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'trigger-analysis' });
  } catch {
    /* content script 不在（比如页面刚刷新），静默忽略 */
  }
});

/** 批量跑完给个系统通知：v2 有，用户会离开页面等结果 */
batch.subscribe((snap) => {
  if (snap.phase === 'done' || snap.phase === 'stopped') batchConfig = null;
  if (snap.phase !== 'done' && snap.phase !== 'stopped') return;
  if (snap.finishedAt && Date.now() - snap.finishedAt > 2_000) return;
  try {
    void chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: '豆瓣AI分析助手',
      message:
        snap.phase === 'done'
          ? `批量分析完成：成功 ${snap.doneCount} · 失败 ${snap.failedCount} · 跳过 ${snap.skippedCount}`
          : `批量分析已停止：已完成 ${snap.doneCount}`,
    });
  } catch {
    /* 通知不可用就算了 */
  }
});

const lexiconPrune = prunePhantomSeedLexicons();

export { analyzeTopic, startTask, tasks, batch };
