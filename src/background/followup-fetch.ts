import type { DoubanClient } from '../data/douban-client.js';
import type { RawComment } from '../shared/types.js';

/**
 * 追问时的抓取：失败重试一次。
 *
 * 追问不像分析那样有 watchdog 兜底——抓一半失败，用户只会看到"少了一层上下文"，
 * 却不知道是网络抖动。这里显式重试一次，仍然失败才交给调用方记 skipped。
 */

export interface ThreadFetchResult {
  title: string;
  comments: RawComment[];
}

export interface FetchThreadDeps {
  client: Pick<DoubanClient, 'getTopic' | 'allComments'>;
  /** 重试前的等待（默认 1500ms）；测试里传 0 */
  retryDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/** 抓一帖的标题 + 楼层；0 层也不算成功。第一次失败会重试一次。 */
export async function fetchThreadWithRetry(
  deps: FetchThreadDeps,
  topicId: string,
): Promise<ThreadFetchResult | null> {
  const sleep = deps.sleep ?? defaultSleep;
  const delay = deps.retryDelayMs ?? 1500;

  const once = async (): Promise<ThreadFetchResult | null> => {
    const topic = await deps.client.getTopic(topicId);
    const got = await deps.client.allComments(topicId);
    if (!got || !Array.isArray(got.comments) || got.comments.length === 0) return null;
    return { title: topic.title, comments: got.comments };
  };

  try {
    const first = await once();
    if (first) return first;
  } catch {
    /* 落到重试 */
  }
  await sleep(delay);
  try {
    return await once();
  } catch {
    return null;
  }
}
