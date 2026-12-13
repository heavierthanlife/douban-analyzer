import { describe, expect, it } from 'vitest';
import { computeWaterRank, waterEntryOf } from '../src/app/native-ui/water-rank.js';

const who = (authorId: string | undefined, authorName: string) => ({ authorId, authorName });

describe('本楼水王榜（按回复数取前三）', () => {
  it('按条数排名，金/银/铜依次挂上', () => {
    const comments = [
      who('a', '甲'), who('b', '乙'), who('a', '甲'), who('c', '丙'),
      who('a', '甲'), who('b', '乙'), who('c', '丙'), who('a', '甲'),
    ];
    const rank = computeWaterRank(comments);
    expect(rank.get('a')?.rank).toBe(1);
    expect(rank.get('a')?.count).toBe(4);
    expect(rank.get('b')?.rank).toBe(2);
    expect(rank.get('c')?.rank).toBe(3);
  });

  it('只发过一条的人不上榜（免得三个路人全成水王）', () => {
    const rank = computeWaterRank([who('a', '甲'), who('b', '乙'), who('c', '丙')]);
    expect(rank.size).toBe(0);
  });

  it('没有 uid 时退回昵称统计；同数按先出现的靠前', () => {
    const rank = computeWaterRank([who(undefined, '甲'), who(undefined, '乙'), who(undefined, '乙'), who(undefined, '甲')]);
    expect(rank.get('甲')?.rank).toBe(1);
    expect(rank.get('乙')?.rank).toBe(2);
  });

  it('waterEntryOf 能按回复找到对应奖牌', () => {
    const rank = computeWaterRank([who('a', '甲'), who('a', '甲'), who('b', '乙'), who('b', '乙')]);
    expect(waterEntryOf(rank, who('a', '甲'))?.rank).toBe(1);
    expect(waterEntryOf(rank, who('b', '乙'))?.rank).toBe(2);
    expect(waterEntryOf(rank, who('z', '路人'))).toBeUndefined();
  });

  it('最多三个名额', () => {
    const comments = ['a', 'b', 'c', 'd'].flatMap((id) => [who(id, id), who(id, id)]);
    const rank = computeWaterRank(comments);
    expect(rank.size).toBe(3);
  });
});
