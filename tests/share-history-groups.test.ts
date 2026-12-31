import { beforeEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  appShareUrl,
  copyText,
  shareText,
  shareViaSystem,
  webShareUrl,
} from '../src/app/native-ui/share-link.js';
import { parseGroupSearch } from '../src/app/native-ui/group-search.js';
import {
  HISTORY_TTL_MS,
  clearTopicHistory,
  formatAgo,
  historyUrl,
  recordTopicVisit,
  recentTopics,
  updateHistoryFloor,
} from '../src/app/native-ui/topic-history.js';
import {
  addCustomGroup,
  dragIndexFrom,
  moveGroup,
  removeDirectoryGroup,
  emptyDirectoryMeta,
  isCustomGroup,
  moveCustomGroup,
  parseGroupIdInput,
  removeCustomGroup,
  sortDirectoryGroups,
  type DirectoryGroup,
} from '../src/app/native-ui/my-groups.js';

const NOW = 1_800_000_000_000;

function bootWindow(): JSDOM {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'https://www.douban.com/group/topic/9/',
  });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
  return dom;
}

describe('分享链接：按豆瓣官方格式', () => {
  it('App 链接是 doubanapp/dispatch + dt_dapp=1，不带用户追踪参数', () => {
    const url = appShareUrl('508297693');
    expect(url).toBe(
      'https://www.douban.com/doubanapp/dispatch?uri=/group/topic/508297693/&dt_dapp=1',
    );
    expect(url).not.toContain('_spm_id');
    expect(url).not.toContain('_i=');
  });

  it('网页链接是干净的 topic 地址', () => {
    expect(webShareUrl('508297693')).toBe('https://www.douban.com/group/topic/508297693/');
  });

  it('分享文本 = 标题 + 组名 + 链接', () => {
    const text = shareText('我离不开音综', appShareUrl('1'), '音综组');
    expect(text).toContain('《我离不开音综》');
    expect(text).toContain('音综组');
    expect(text).toContain('/group/topic/1/');
    expect(shareText('标题', webShareUrl('2'))).not.toContain('（豆瓣小组）');
  });

  it('有原生桥就走桥（复制 / 系统分享）', async () => {
    const dom = bootWindow();
    const copied: string[] = [];
    const shared: Array<[string, string]> = [];
    (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
      copyText: (t: string) => copied.push(t),
      shareText: (title: string, text: string) => shared.push([title, text]),
    };
    expect(await copyText('hello')).toBe(true);
    expect(copied).toEqual(['hello']);
    expect(shareViaSystem('t', 'x')).toBe(true);
    expect(shared).toEqual([['t', 'x']]);
  });

  it('没有桥时系统分享返回 false，由调用方退回复制', () => {
    bootWindow();
    expect(shareViaSystem('t', 'x')).toBe(false);
  });
});

describe('最近看过（一周内）', () => {
  beforeEach(() => {
    bootWindow();
    clearTopicHistory();
  });

  it('进楼登记、按时间倒序、同楼只留一条', () => {
    recordTopicVisit({ topicId: '1', title: '第一楼', groupName: 'A', groupUrl: 'g1', lastFloor: 0 }, NOW - 3000);
    recordTopicVisit({ topicId: '2', title: '第二楼', groupName: 'B', groupUrl: 'g2', lastFloor: 0 }, NOW - 1000);
    recordTopicVisit({ topicId: '1', title: '第一楼（改名）', groupName: 'A', groupUrl: 'g1', lastFloor: 0 }, NOW);
    const list = recentTopics(NOW);
    expect(list.map((x) => x.topicId)).toEqual(['1', '2']);
    expect(list[0]?.title).toBe('第一楼（改名）');
  });

  it('超过 7 天的自动不显示（不删数据，只是过滤）', () => {
    recordTopicVisit({ topicId: 'old', title: '旧楼', groupName: '', groupUrl: '', lastFloor: 0 }, NOW - HISTORY_TTL_MS - 1000);
    recordTopicVisit({ topicId: 'new', title: '新楼', groupName: '', groupUrl: '', lastFloor: 0 }, NOW - 1000);
    expect(recentTopics(NOW).map((x) => x.topicId)).toEqual(['new']);
  });

  it('记「读到第几层」，跳转链接带 da_floor', () => {
    recordTopicVisit({ topicId: '77', title: '楼', groupName: '', groupUrl: '', spmId: 'MTg5NzQzNjMz', lastFloor: 0 }, NOW);
    updateHistoryFloor('77', 42);
    const entry = recentTopics(NOW)[0]!;
    expect(entry.lastFloor).toBe(42);
    expect(historyUrl(entry)).toBe('https://www.douban.com/group/topic/77/?_spm_id=MTg5NzQzNjMz#da_floor=42');
    expect(historyUrl({ ...entry, lastFloor: 0 })).toBe('https://www.douban.com/group/topic/77/?_spm_id=MTg5NzQzNjMz');
    expect(historyUrl({ ...entry, spmId: undefined, lastFloor: 0 })).toBe('https://www.douban.com/group/topic/77/');
  });

  it('超过 200 条会截断，formatAgo 说人话', () => {
    for (let i = 0; i < 210; i += 1) {
      recordTopicVisit({ topicId: `t${i}`, title: `楼${i}`, groupName: '', groupUrl: '', lastFloor: 0 }, NOW - i * 1000);
    }
    expect(recentTopics(NOW, 500)).toHaveLength(200);
    expect(formatAgo(NOW - 20_000, NOW)).toBe('刚刚');
    expect(formatAgo(NOW - 5 * 60_000, NOW)).toBe('5 分钟前');
    expect(formatAgo(NOW - 3 * 3600_000, NOW)).toBe('3 小时前');
    expect(formatAgo(NOW - 2 * 86_400_000, NOW)).toBe('2 天前');
  });
});

describe('自定义小组：添加 / 移除 / 拖动排序', () => {
  const g = (id: string, name = `组${id}`): DirectoryGroup => ({
    groupId: id,
    name,
    url: `https://www.douban.com/group/${id}/`,
    icon: '',
    membersText: '',
  });

  it('能从组号 / 链接里认出组 id', () => {
    expect(parseGroupIdInput('728481')).toBe('728481');
    expect(parseGroupIdInput('https://www.douban.com/group/728481/')).toBe('728481');
    expect(parseGroupIdInput('  https://www.douban.com/group/728481/?x=1  ')).toBe('728481');
    expect(parseGroupIdInput('随便写的')).toBe('');
    expect(parseGroupIdInput('')).toBe('');
  });

  it('添加进去、重复添加只更新不重复、可移除', () => {
    let meta = emptyDirectoryMeta();
    meta = addCustomGroup(meta, g('1'));
    meta = addCustomGroup(meta, g('2'));
    meta = addCustomGroup(meta, g('1', '组1改名'));
    expect(meta.customGroups).toHaveLength(2);
    expect(meta.customGroups?.find((x) => x.groupId === '1')?.name).toBe('组1改名');
    expect(isCustomGroup(meta, '1')).toBe(true);

    meta = removeCustomGroup(meta, '1');
    expect(isCustomGroup(meta, '1')).toBe(false);
    expect(meta.customOrder).toEqual(['2']);
  });

  it('拖动排序：移到第 0 位 / 移到最后 / 越界夹紧', () => {
    let meta = emptyDirectoryMeta();
    for (const id of ['a', 'b', 'c']) meta = addCustomGroup(meta, g(id));
    meta = moveCustomGroup(meta, 'c', 0);
    expect(meta.customOrder).toEqual(['c', 'a', 'b']);
    meta = moveCustomGroup(meta, 'c', 99);
    expect(meta.customOrder).toEqual(['a', 'b', 'c']);
    meta = moveCustomGroup(meta, 'b', -5);
    expect(meta.customOrder).toEqual(['b', 'a', 'c']);
  });

  it('排序结果里自定义组按手动顺序排在普通组之前（置顶仍然最优先）', () => {
    let meta = emptyDirectoryMeta();
    meta = addCustomGroup(meta, g('x'));
    meta = addCustomGroup(meta, g('y'));
    meta = moveCustomGroup(meta, 'y', 0); // y, x
    const groups = [g('joined1'), g('joined2'), g('x'), g('y')];
    const ids = sortDirectoryGroups(groups, meta).map((s) => s.groupId);
    // 默认音综组会自动置顶，所以这里只断言相对顺序：
    // 自定义组 y → x 按手动顺序，且都排在普通已加入组之前
    expect(ids.indexOf('y')).toBeLessThan(ids.indexOf('x'));
    expect(ids.indexOf('x')).toBeLessThan(ids.indexOf('joined1'));
  });
});

describe('拖动排序的落点计算', () => {
  const rects = [
    { top: 0, height: 100 },
    { top: 100, height: 100 },
    { top: 200, height: 100 },
  ];
  it('落在某张卡片上半部分就插到它前面', () => {
    expect(dragIndexFrom(rects, 10)).toBe(0);
    expect(dragIndexFrom(rects, 120)).toBe(1);
    expect(dragIndexFrom(rects, 220)).toBe(2);
  });
  it('落在下半部分算下一张；超出底部算最后一张', () => {
    expect(dragIndexFrom(rects, 80)).toBe(1);
    expect(dragIndexFrom(rects, 999)).toBe(2);
  });
  it('没有卡片时不炸', () => {
    expect(dragIndexFrom([], 50)).toBe(0);
  });
});

describe('按名字搜小组：解析搜索结果', () => {
  const html = `<!doctype html><html><body><div class="group-list"><ul>
    <li><div class="pic"><a class="nbg" href="https://www.douban.com/group/728481/" title="我离不开音综"><img src="https://img/a.jpg" alt="我离不开音综"></a></div>
      <div class="title"><h3><a href="https://www.douban.com/group/728481/">我离不开音综</a></h3></div>
      <div class="num">12,345 人</div></li>
    <li><div class="pic"><a class="nbg" href="/group/687169/" title="影子音综组"><img src="https://img/b.jpg"></a></div>
      <div class="title"><h3><a href="/group/687169/">影子音综组</a></h3></div>
      <div class="num">99 人</div></li>
  </ul></div></body></html>`;

  it('取到 id / 名字 / 图标 / 人数，重复的只留一个', () => {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://www.douban.com/' });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    const hits = parseGroupSearch(html);
    expect(hits).toHaveLength(2);
    expect(hits[0]).toMatchObject({ groupId: '728481', name: '我离不开音综' });
    expect(hits[0]?.icon).toContain('img/a.jpg');
    expect(hits[0]?.membersText).toContain('12,345');
    expect(hits[1]?.url).toBe('https://www.douban.com/group/687169/');
  });
});

describe('删除 / 拖动任意未加入的组', () => {
  const g = (id: string): DirectoryGroup => ({
    groupId: id,
    name: `组${id}`,
    url: `https://www.douban.com/group/${id}/`,
    icon: '',
    membersText: '',
  });

  it('删除会把 visits / cachedGroups 里的痕迹一起清掉（否则重新进页面又冒出来）', () => {
    const meta = {
      visits: { '555': { count: 3, lastVisitedAt: 1, name: '逛过的组' } },
      pinnedIds: ['555'],
      pinnedInitialized: true,
      cachedGroups: [g('555')],
      customGroups: [g('666')],
      customOrder: ['666'],
    };
    const next = removeDirectoryGroup(meta, '555');
    expect(next.visits['555']).toBeUndefined();
    expect(next.pinnedIds).toEqual([]);
    expect(next.cachedGroups).toEqual([]);

    const afterCustom = removeDirectoryGroup(next, '666');
    expect(afterCustom.customGroups).toEqual([]);
    expect(afterCustom.customOrder).toEqual([]);
  });

  it('拖动一个没进过自定义列表的组：先收进自定义列表，再按新顺序排', () => {
    let meta = emptyDirectoryMeta();
    meta = addCustomGroup(meta, g('a'));
    meta = moveGroup(meta, g('555'), 0);
    expect(meta.customOrder).toEqual(['555', 'a']);
    expect(meta.customGroups?.some((x) => x.groupId === '555')).toBe(true);
  });
});
