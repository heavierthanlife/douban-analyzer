import type { Comment, RawComment } from '../../shared/types.js';

/**
 * 语料导出。
 *
 * 为什么放在 content script 里跑：豆瓣接口现在要求登录态，而 content script
 * 发请求是"页面上下文 + 同站"，浏览器会自动带登录 cookie；service worker 发则带不上。
 *
 * 输出刻意做紧凑（字段名缩写），20 个千层楼大约 4-6MB，方便你直接丢给人或自己归档。
 */

export interface HarvestOptions {
  groupId: string;
  groupName: string;
  /** 最多导几个楼 */
  maxTopics: number;
  /** 标题过滤，默认「闲聊楼」 */
  titleFilter: string;
  onProgress: (message: string) => void;
  signal?: AbortSignal;
  /** 便于测试注入；默认用全局 fetch（页面上下文，带登录态） */
  fetchImpl?: typeof fetch;
}

export interface HarvestTopicOut {
  id: string;
  title: string;
  commentsCount: number;
  /** 紧凑评论：t=正文, v=赞, c=时间, n=昵称, i=属地 */
  c: { t: string; v: number; c: string; n: string; i?: string }[];
}

export interface HarvestResult {
  json: string;
  filename: string;
  topics: number;
  comments: number;
  /** 结构化语料：抽词典候选时直接用，不必再解析 JSON */
  corpus: HarvestTopicOut[];
}

const API = 'https://m.douban.com/rexxar/api/v2';
const PAGE = 100;

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

async function getJson<T>(
  url: string,
  signal?: AbortSignal,
  fetchImpl: typeof fetch = fetch,
): Promise<T> {
  const resp = await fetchImpl(url, { credentials: 'include', signal });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}（${url.slice(-40)}）`);
  return (await resp.json()) as T;
}

interface TopicRow {
  id: string | number;
  title?: string;
  comments_count?: number;
}

export async function harvestGroup(opts: HarvestOptions): Promise<HarvestResult> {
  const { groupId, groupName, maxTopics, titleFilter, onProgress, signal } = opts;
  const doFetch = opts.fetchImpl ?? fetch;

  // 1) 找目标楼：翻页直到凑够
  const picked: TopicRow[] = [];
  let start = 0;
  while (picked.length < maxTopics && start < 600) {
    if (signal?.aborted) throw new Error('已取消');
    const page = await getJson<{ topics?: TopicRow[] }>(
      `${API}/group/${groupId}/topics?start=${start}&count=50`,
      signal,
      doFetch,
    );
    const rows = page.topics ?? [];
    if (rows.length === 0) break;
    for (const row of rows) {
      const title = String(row.title ?? '');
      const count = Number(row.comments_count ?? 0);
      // 只要标题命中、且楼层数足够（太少没有统计意义）
      if (title.includes(titleFilter) && count >= 50) picked.push(row);
      if (picked.length >= maxTopics) break;
    }
    start += rows.length;
    onProgress(`扫描帖子列表… 已选中 ${picked.length}/${maxTopics}`);
    await sleep(250);
  }

  if (picked.length === 0) throw new Error(`没找到标题包含「${titleFilter}」的帖子`);

  // 2) 逐楼抓全部楼层
  const topics: HarvestTopicOut[] = [];
  let totalComments = 0;
  for (const [index, row] of picked.entries()) {
    if (signal?.aborted) throw new Error('已取消');
    const topicId = String(row.id);
    const title = String(row.title ?? '');
    const out: HarvestTopicOut = { id: topicId, title, commentsCount: 0, c: [] };

    let offset = 0;
    try {
    while (true) {
      const page = await getJson<{ comments?: RawComment[]; total?: number }>(
        `${API}/group/topic/${topicId}/comments?start=${offset}&count=${PAGE}`,
        signal,
        doFetch,
      );
      const list = page.comments ?? [];
      out.commentsCount = Number(page.total ?? 0);
      for (const c of list) {
        const text = String(c.text ?? '')
          .replace(/<br\s*\/?>/gi, '\n')
          .replace(/<[^>]+>/g, '')
          .replace(/\s+/g, ' ')
          .trim();
        if (!text) continue;
        out.c.push({
          t: text,
          v: Number(c.vote_count ?? 0) || 0,
          c: String(c.create_time ?? ''),
          n: String(c.author?.name ?? ''),
          i: String(c.ip_location ?? ''),
        });
      }
      if (list.length === 0) break;
      offset += list.length;
      if (offset >= out.commentsCount) break;
      await sleep(300);
    }

    } catch (err) {
      // 单个楼失败（限流/删帖）不该毁掉整批
      onProgress(
        `跳过「${title.slice(0, 12)}」：${err instanceof Error ? err.message : String(err)}`,
      );
      await sleep(800);
    }

    topics.push(out);
    totalComments += out.c.length;
    onProgress(
      `抓取中 ${index + 1}/${picked.length}：${title.slice(0, 14)}… 累计 ${totalComments} 层`,
    );
    await sleep(300);
  }

  const payload = {
    source: 'douban-rexxar',
    groupId,
    groupName,
    titleFilter,
    harvestedAt: new Date().toISOString(),
    topics,
  };
  return {
    json: JSON.stringify(payload),
    filename: `douban-corpus-${groupId}-${new Date().toISOString().slice(0, 10)}.json`,
    topics: topics.length,
    comments: totalComments,
    corpus: topics,
  };
}

/** 语料 → 评论数组：只填抽候选会用到的字段，正文保持原文 */
export function commentsFromCorpus(corpus: HarvestTopicOut[]): Comment[] {
  const out: Comment[] = [];
  let floor = 0;
  for (const topic of corpus) {
    for (const c of topic.c ?? []) {
      floor += 1;
      out.push({
        id: `${topic.id}-${floor}`,
        floor,
        authorId: '',
        authorName: c.n,
        authorIsManager: false,
        text: c.t,
        likes: c.v,
        createdAt: c.c,
        ipLocation: c.i ?? '',
        folded: false,
        deleted: false,
        photos: 0,
        tags: [],
      });
    }
  }
  return out;
}

/** 读回之前导出的语料 JSON（设置页/抽屉里"导入语料建词典"用） */
export function corpusFromJson(text: string): HarvestTopicOut[] {
  const parsed = JSON.parse(text) as { topics?: unknown };
  if (!Array.isArray(parsed.topics)) throw new Error('不是本插件导出的语料 JSON');
  return parsed.topics as HarvestTopicOut[];
}

/** 在页面上下文里触发下载（content script 没有 chrome.downloads 权限） */
export function downloadJson(filename: string, json: string): void {
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
