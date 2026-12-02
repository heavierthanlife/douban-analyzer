import type { Comment, HeatSlot, IpStat, SpeakerStat, Stats, Topic } from '../shared/types.js';
import { charLength, median, parseDoubanTime, percentile } from '../shared/text.js';
import { tagCount } from './normalizer.js';

/**
 * 零 token 统计层。
 *
 * 这些数字会直接进 Reduce prompt 当"事实"，模型不用自己数——这是压幻觉最便宜的手段。
 * 同时它们也是 UI 的展示内容，以及 fixture 回归测试的断言基准。
 */
export function computeStats(
  topic: Topic,
  comments: Comment[],
  declaredTotal = comments.length,
): Stats {
  const total = comments.length;
  const speakerMap = new Map<string, number>();
  const ipMap = new Map<string, number>();
  const heatMap = new Map<string, number>();
  const lengths: number[] = [];
  const likes: number[] = [];
  const times: number[] = [];

  for (const c of comments) {
    speakerMap.set(c.authorName, (speakerMap.get(c.authorName) ?? 0) + 1);
    const ip = c.ipLocation || '未知';
    ipMap.set(ip, (ipMap.get(ip) ?? 0) + 1);
    lengths.push(charLength(c.text));
    likes.push(c.likes);

    const t = parseDoubanTime(c.createdAt);
    if (!Number.isNaN(t)) {
      times.push(t);
      const d = new Date(t);
      const slot = `${String(d.getHours()).padStart(2, '0')}:${d.getMinutes() < 30 ? '00' : '30'}`;
      heatMap.set(slot, (heatMap.get(slot) ?? 0) + 1);
    }
  }

  const speakers: SpeakerStat[] = [...speakerMap.entries()]
    .map(([authorName, floors]) => ({ authorName, floors, share: total ? floors / total : 0 }))
    .sort((a, b) => b.floors - a.floors);

  const ipDistribution: IpStat[] = [...ipMap.entries()]
    .map(([location, count]) => ({ location, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const heat: HeatSlot[] = [...heatMap.entries()]
    .map(([slot, count]) => ({ slot, count }))
    .sort((a, b) => a.slot.localeCompare(b.slot));

  const sortedTimes = [...times].sort((a, b) => a - b);
  const first = sortedTimes[0] ?? Number.NaN;
  const last = sortedTimes[sortedTimes.length - 1] ?? Number.NaN;
  const spanMs = Number.isNaN(first) || Number.isNaN(last) ? 0 : last - first;
  const spanHours = spanMs / 3_600_000;
  const avgIntervalMinutes = total > 1 && spanMs > 0 ? spanMs / 60_000 / (total - 1) : 0;

  const withLikes = likes.filter((x) => x > 0).length;
  const top5 = speakers.slice(0, 5).reduce((sum, s) => sum + s.floors, 0);

  return {
    total,
    declaredTotal,
    topicCommentsCount: topic.commentsCount,
    authors: speakerMap.size,
    topSpeakers: speakers.slice(0, 10),
    top5Share: total ? top5 / total : 0,
    startAt: comments[0]?.createdAt ?? '',
    endAt: comments[total - 1]?.createdAt ?? '',
    spanHours: Math.round(spanHours * 10) / 10,
    avgIntervalMinutes: Math.round(avgIntervalMinutes * 10) / 10,
    charsTotal: lengths.reduce((a, b) => a + b, 0),
    avgChars: total ? Math.round((lengths.reduce((a, b) => a + b, 0) / total) * 100) / 100 : 0,
    medianChars: median(lengths),
    shortCount: tagCount(comments, 'short'),
    repeatCount: tagCount(comments, 'repeat'),
    noiseCount: tagCount(comments, 'noise'),
    questionCount: tagCount(comments, 'question'),
    linkCount: tagCount(comments, 'link'),
    photoComments: comments.filter((c) => c.photos > 0).length,
    foldedCount: comments.filter((c) => c.folded).length,
    likesSum: likes.reduce((a, b) => a + b, 0),
    withLikes,
    maxLikes: likes.length ? Math.max(...likes) : 0,
    p50Likes: percentile(likes, 50),
    p90Likes: percentile(likes, 90),
    zeroLikeRate: total ? Math.round(((total - withLikes) / total) * 10000) / 10000 : 0,
    ipDistribution,
    heat,
  };
}
