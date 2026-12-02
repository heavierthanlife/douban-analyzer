import type { AnalysisMode, Stats, Topic } from '../shared/types.js';

export interface ModeDecision {
  mode: AnalysisMode;
  reason: string;
}

/**
 * 帖子类型判别。
 *
 * 依据不是拍脑袋，而是这个试验案例暴露出来的形态差异：
 *  - 事件楼：有明确对象、有立场、单条较长、赞数有区分度
 *  - 闲聊楼：短回复为主、零赞率极高、人多但话题分散
 *
 * 判错的代价是模型开始写"讨论多元、氛围轻松"这种空话，所以宁可走 mixed。
 */
export function classifyMode(topic: Topic, stats: Stats): ModeDecision {
  if (topic.isEvent) return { mode: 'event', reason: '豆瓣标记为事件帖' };

  const entities = stats.topSpeakers.length;
  const concentration = stats.top5Share;

  // 闲聊楼特征：短、无赞、人多、单层字数低
  const chatScore =
    (stats.avgChars < 45 ? 2 : 0) +
    (stats.zeroLikeRate > 0.6 ? 2 : 0) +
    (stats.authors >= 30 ? 1 : 0) +
    (stats.maxLikes <= 30 ? 1 : 0) +
    (stats.shortCount / Math.max(1, stats.total) > 0.12 ? 1 : 0);

  // 事件楼特征：单层长、赞有区分度、发言集中
  const eventScore =
    (stats.avgChars > 80 ? 2 : 0) +
    (stats.zeroLikeRate < 0.5 ? 2 : 0) +
    (stats.maxLikes > 60 ? 1 : 0) +
    (concentration > 0.35 && entities >= 3 ? 1 : 0);

  if (chatScore >= eventScore + 2) {
    return {
      mode: 'chat',
      reason: `闲聊特征明显：均长 ${stats.avgChars} 字、零赞率 ${(stats.zeroLikeRate * 100).toFixed(0)}%、最高赞 ${stats.maxLikes}`,
    };
  }
  if (eventScore >= chatScore + 2) {
    return {
      mode: 'event',
      reason: `事件特征明显：均长 ${stats.avgChars} 字、最高赞 ${stats.maxLikes}、Top5 集中度 ${(concentration * 100).toFixed(0)}%`,
    };
  }
  return { mode: 'mixed', reason: '特征不明显，混合模式' };
}
