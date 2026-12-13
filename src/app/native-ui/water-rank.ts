/**
 * 本楼「水王榜」：按回复条数取前三（金 / 银 / 铜）。
 *
 * 只在**当前已加载的楼层**里统计——我们不会为了排名去把整楼抓一遍，
 * 那既费流量又容易招风控。楼没读完时榜单是「截至目前」的。
 */

export interface WaterEntry {
  /** 作者唯一键（优先 uid，取不到就退回昵称） */
  key: string;
  name: string;
  count: number;
  rank: 1 | 2 | 3;
}

export interface WaterInput {
  authorId?: string;
  authorName: string;
}

/** 少于这个回复数就不上榜，免得三个人一人一句全都成「水王」 */
export const MIN_WATER_COUNT = 2;

export function computeWaterRank(comments: WaterInput[]): Map<string, WaterEntry> {
  const counts = new Map<string, { name: string; count: number; firstAt: number }>();
  comments.forEach((c, index) => {
    const name = (c.authorName ?? '').trim();
    const key = (c.authorId ?? '').trim() || name;
    if (!key) return;
    const hit = counts.get(key);
    if (hit) {
      hit.count += 1;
      return;
    }
    counts.set(key, { name: name || key, count: 1, firstAt: index });
  });

  const ranked = [...counts.entries()]
    .filter(([, v]) => v.count >= MIN_WATER_COUNT)
    .sort((a, b) => b[1].count - a[1].count || a[1].firstAt - b[1].firstAt)
    .slice(0, 3);

  const out = new Map<string, WaterEntry>();
  ranked.forEach(([key, v], i) => {
    out.set(key, {
      key,
      name: v.name,
      count: v.count,
      rank: (i + 1) as 1 | 2 | 3,
    });
  });
  return out;
}

/** 给某条回复找它该挂的奖牌（作者键一致就挂） */
export function waterEntryOf(
  rank: Map<string, WaterEntry>,
  comment: WaterInput,
): WaterEntry | undefined {
  const key = (comment.authorId ?? '').trim() || (comment.authorName ?? '').trim();
  return key ? rank.get(key) : undefined;
}

export const WATER_MEDALS: Record<1 | 2 | 3, string> = {
  1: '🥇',
  2: '🥈',
  3: '🥉',
};

export const WATER_TITLES: Record<1 | 2 | 3, string> = {
  1: '本楼水王',
  2: '本楼第二水',
  3: '本楼第三水',
};
