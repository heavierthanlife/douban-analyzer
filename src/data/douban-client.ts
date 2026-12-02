import type { RawComment, Topic } from '../shared/types.js';
import { legacyToRaw, parseLegacyHtml } from './legacy-html.js';
import { htmlToText } from '../shared/text.js';

export const DOUBAN_API_BASE = 'https://m.douban.com/rexxar/api/v2/group/topic';
export const PAGE_SIZE = 100;
const MAX_PAGES = 200;

export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;

export type DoubanErrorCode = 'forbidden' | 'not-found' | 'rate-limited' | 'network' | 'parse' | 'aborted';

export class DoubanError extends Error {
  readonly code: DoubanErrorCode;
  readonly status: number | undefined;

  constructor(code: DoubanErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'DoubanError';
    this.code = code;
    this.status = status;
  }
}

export interface DoubanClientOptions {
  fetchImpl: FetchLike;
  pageSize?: number;
  /** 单次请求超时（毫秒）。网络黑洞时不能让一切永远挂着。 */
  timeoutMs?: number;
  /** 页间基础间隔，实际会加抖动 */
  delayMs?: number;
  sleep?: (ms: number) => Promise<void>;
  maxRetries?: number;
}

/** 小组主题列表里的一行（批量分析用，只需要判断"有没有新回复"） */
export interface GroupTopicRow {
  topicId: string;
  title: string;
  url: string;
  /** 列表接口给的回复数（与话题接口的 comments_count 同口径，可能含已删） */
  replies: number;
  lastReply: string;
  createTime: string;
}

export interface AllCommentsOptions {
  signal?: AbortSignal;
  onProgress?: (loaded: number, total: number, page: number) => void;
  /** 增量：跳过前面的 start 之前的楼层 */
  skipBefore?: number;
}

export interface AllCommentsResult {
  comments: RawComment[];
  total: number;
  pages: number;
}

const defaultSleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export class DoubanClient {
  private readonly fetchImpl: FetchLike;
  private readonly timeoutMs: number;
  private readonly pageSize: number;
  private readonly delayMs: number;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly maxRetries: number;

  constructor(opts: DoubanClientOptions) {
    this.fetchImpl = opts.fetchImpl;
    this.timeoutMs = opts.timeoutMs && opts.timeoutMs > 0 ? opts.timeoutMs : 20_000;
    this.pageSize = opts.pageSize ?? PAGE_SIZE;
    this.delayMs = opts.delayMs ?? 300;
    this.sleep = opts.sleep ?? defaultSleep;
    this.maxRetries = opts.maxRetries ?? 3;
  }

  async getTopic(topicId: string): Promise<Topic> {
    const json = await this.requestJson(`${DOUBAN_API_BASE}/${encodeURIComponent(topicId)}`);
    const obj = json as Record<string, unknown>;
    if (obj['id'] === undefined) throw new DoubanError('parse', '话题数据缺少 id');
    const group = (obj['group'] ?? {}) as Record<string, unknown>;
    return {
      id: String(obj['id']),
      title: String(obj['title'] ?? ''),
      content: htmlToText(String(obj['content'] ?? '')),
      groupId: String(group['id'] ?? ''),
      groupName: String(group['name'] ?? ''),
      abstract: String(obj['abstract'] ?? ''),
      createTime: String(obj['create_time'] ?? ''),
      updateTime: String(obj['update_time'] ?? ''),
      commentsCount: Number(obj['comments_count'] ?? 0),
      readCount: Number(obj['read_count'] ?? 0),
      likeCount: Number(obj['like_count'] ?? 0),
      isPrivate: Boolean(obj['is_private']),
      isEvent: Boolean(obj['is_event']),
      ipLocation: String(obj['ip_location'] ?? ''),
    };
  }

  async listComments(
    topicId: string,
    start: number,
    count = PAGE_SIZE,
  ): Promise<{ comments: RawComment[]; total: number }> {
    const url = `${DOUBAN_API_BASE}/${encodeURIComponent(topicId)}/comments?start=${start}&count=${count}`;
    const json = (await this.requestJson(url)) as Record<string, unknown>;
    const list = Array.isArray(json['comments']) ? (json['comments'] as RawComment[]) : [];
    return { comments: list, total: Number(json['total'] ?? 0) };
  }

  /**
   * 小组主题列表。批量分析的"选帖"界面靠它拿准确回复数；
   * 接口不可用时调用方退回 DOM 抓取（页面上的 a[href*="/topic/"]）。
   */
  async listGroupTopics(
    groupId: string,
    opts: { start?: number; count?: number; signal?: AbortSignal } = {},
  ): Promise<{ topics: GroupTopicRow[]; total: number }> {
    const start = opts.start ?? 0;
    const count = opts.count ?? 50;
    const url = `https://m.douban.com/rexxar/api/v2/group/${encodeURIComponent(groupId)}/topics?start=${start}&count=${count}`;
    const json = (await this.requestJson(url)) as Record<string, unknown>;
    const list = Array.isArray(json['topics'])
      ? (json['topics'] as Record<string, unknown>[])
      : Array.isArray(json['items'])
        ? (json['items'] as Record<string, unknown>[])
        : [];
    const topics: GroupTopicRow[] = [];
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const id = String(item['id'] ?? item['topic_id'] ?? '');
      if (!id) continue;
      const rawTitle = item['title'] ?? item['name'] ?? '';
      topics.push({
        topicId: id,
        title: htmlToText(String(rawTitle)).trim() || `话题 ${id}`,
        url: String(item['url'] ?? `https://www.douban.com/group/topic/${id}/`),
        replies: Number(item['comments_count'] ?? item['comment_count'] ?? item['replies'] ?? 0),
        lastReply: String(item['update_time'] ?? item['last_comment_time'] ?? ''),
        createTime: String(item['create_time'] ?? ''),
      });
    }
    return { topics, total: Number(json['total'] ?? topics.length) };
  }

  async allComments(topicId: string, opts: AllCommentsOptions = {}): Promise<AllCommentsResult> {
    const { signal, onProgress, skipBefore = 0 } = opts;
    const collected: RawComment[] = [];
    let total = 0;
    let pages = 0;
    let start = Math.max(0, skipBefore);

    while (pages < MAX_PAGES) {
      if (signal?.aborted) throw new DoubanError('aborted', '已取消');
      let page: { comments: RawComment[]; total: number };
      try {
        page = await this.listComments(topicId, start, this.pageSize);
      } catch (err) {
        // 只在"接口返回了看不懂的东西"时降级；403/404 说明是权限问题，降级也没用
        if (err instanceof DoubanError && err.code === 'parse' && collected.length === 0) {
          const legacy = await this.tryLegacyParse(topicId, signal);
          if (legacy.length > 0) return { comments: legacy, total: legacy.length, pages: 1 };
        }
        throw err;
      }
      total = page.total;
      pages += 1;
      collected.push(...page.comments);

      onProgress?.(start + page.comments.length, total, pages);

      if (page.comments.length === 0) break;
      start += page.comments.length;
      if (start >= total) break;

      // 限速：基础间隔 + 抖动，避免被判断为脚本
      await this.sleep(this.delayMs + Math.round(Math.random() * 150));
    }

    return { comments: collected, total, pages };
  }

  /** 极端降级：抓页面 HTML 用旧解析器，合成 id。失败返回空数组，不覆盖原始错误 */
  private async tryLegacyParse(topicId: string, signal?: AbortSignal): Promise<RawComment[]> {
    const all: RawComment[] = [];
    try {
      for (let start = 0; start < MAX_PAGES * this.pageSize; start += this.pageSize) {
        if (signal?.aborted) break;
        const url = `https://www.douban.com/group/topic/${encodeURIComponent(topicId)}/?start=${start}`;
        const resp = await this.fetchImpl(url, { credentials: 'include' });
        if (!resp.ok) break;
        const parsed = legacyToRaw(parseLegacyHtml(await resp.text()), all.length);
        if (parsed.length === 0) break;
        all.push(...parsed);
        await this.sleep(this.delayMs);
      }
    } catch {
      return all;
    }
    return all;
  }

  // ── 内部 ──

  /** 带超时的 fetch：20 秒没有任何响应就放弃，让重试/下一步接手 */
  private async timedFetch(url: string): Promise<Response> {
    const timeoutMs = this.timeoutMs;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        Promise.resolve().then(() =>
          this.fetchImpl(url, {
            credentials: 'include',
            signal: AbortSignal.timeout(timeoutMs),
          }),
        ),
        new Promise<Response>((_, reject) => {
          timer = setTimeout(() => {
            const err = new Error(`豆瓣接口超时（${Math.round(timeoutMs / 1000)} 秒无响应）`);
            err.name = 'TimeoutError';
            reject(err);
          }, timeoutMs);
        }),
      ]);
    } catch (err) {
      if (err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError')) {
        throw new DoubanError(
          'network',
          `豆瓣接口超时（${Math.round(this.timeoutMs / 1000)} 秒无响应），会自动重试`,
        );
      }
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  /** 读响应体也纳入超时：大页面读一半超时同样会抛原生 "signal timed out" */
  private async timedText(resp: Response): Promise<string> {
    const timeoutMs = this.timeoutMs;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        resp.text(),
        new Promise<string>((_, reject) => {
          timer = setTimeout(() => {
            const err = new Error(`豆瓣响应读取超时（${Math.round(timeoutMs / 1000)} 秒）`);
            err.name = 'TimeoutError';
            reject(err);
          }, timeoutMs);
        }),
      ]);
    } catch (err) {
      if (err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError')) {
        throw new DoubanError(
          'network',
          `豆瓣接口超时（${Math.round(timeoutMs / 1000)} 秒无响应），会自动重试`,
        );
      }
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  private async requestJson(url: string): Promise<unknown> {
    let lastError: DoubanError | null = null;
    for (let attempt = 0; attempt <= this.maxRetries; attempt += 1) {
      try {
        return await this.requestOnce(url);
      } catch (err) {
        const e = err instanceof DoubanError ? err : new DoubanError('network', String(err));
        lastError = e;
        const retriable = e.code === 'rate-limited' || e.code === 'network';
        if (!retriable || attempt === this.maxRetries) throw e;
        await this.sleep(1_000 * 2 ** attempt);
      }
    }
    throw lastError ?? new DoubanError('network', '请求失败');
  }

  private async requestOnce(url: string): Promise<unknown> {
    let resp: Response;
    try {
      resp = await this.timedFetch(url);
    } catch (err) {
      if (err instanceof DoubanError) throw err;
      throw new DoubanError('network', `网络错误：${String(err)}`);
    }

    if (resp.status === 403) {
      const text = await this.timedText(resp);
      // 豆瓣在匿名/风控状态下会回 {"msg":"need_permission","code":1000}
      if (text.includes('need_permission')) {
        throw new DoubanError(
          'forbidden',
          '豆瓣要求登录后才能读取这个楼（need_permission）。请确认浏览器里已登录豆瓣；如果刚批量抓过，可能是临时限流，等几分钟再试。',
          403,
        );
      }
      throw new DoubanError('forbidden', '无权访问（可能是私密小组，需要先加入或登录）', 403);
    }
    if (resp.status === 404) throw new DoubanError('not-found', '话题不存在或已删除', 404);
    if (resp.status === 429) throw new DoubanError('rate-limited', '请求过于频繁', 429);
    if (resp.status >= 500) {
      throw new DoubanError('network', `豆瓣服务异常（HTTP ${resp.status}）`, resp.status);
    }
    if (!resp.ok) throw new DoubanError('parse', `HTTP ${resp.status}`, resp.status);

    const text = await this.timedText(resp);
    try {
      return JSON.parse(text);
    } catch {
      throw new DoubanError('parse', '返回内容不是 JSON（可能被登录页或验证码拦截）');
    }
  }
}
