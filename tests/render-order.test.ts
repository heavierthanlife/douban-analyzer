import { describe, expect, it } from 'vitest';
import { renderBody, renderShell, stripCategoryPrefix, type AnalyzePayload } from '../src/ui/panel/render.js';
import type { Stats } from '../src/shared/types.js';

/** 最小统计对象：只填渲染会用到的字段 */
function stats(patch: Partial<Stats> = {}): Stats {
  return {
    total: 300,
    declaredTotal: 320,
    topicCommentsCount: 320,
    authors: 40,
    topSpeakers: [],
    top5Share: 0.4,
    startAt: '',
    endAt: '',
    spanHours: 10,
    avgIntervalMinutes: 2,
    charsTotal: 1000,
    avgChars: 20,
    medianChars: 18,
    shortCount: 10,
    repeatCount: 4,
    noiseCount: 2,
    questionCount: 3,
    linkCount: 1,
    photoComments: 2,
    foldedCount: 0,
    likesSum: 120,
    withLikes: 20,
    maxLikes: 50,
    p50Likes: 1,
    p90Likes: 5,
    zeroLikeRate: 0.5,
    ipDistribution: [],
    heat: [],
    ...patch,
  };
}

function payload(patch: Partial<AnalyzePayload> = {}): AnalyzePayload {
  return {
    result: {
      mode: 'chat',
      headline: '一句话总结',
      topics: [
        { entity: '周可可', description: '话题描述', hotness: '🔥', sentiment: 'neutral', citations: [] },
      ],
      hotComments: [{ commentId: 'c1', floor: 12, why: '值得单看' }],
      highlights: [{ label: '名场面', quote: '金句原文', commentId: 'c1' }],
      caveats: ['注意事项'],
    },
    stats: stats(),
    citations: [{ id: 'c1', floor: 12, authorName: '甲', text: '原文' }],
    aliases: { groups: [{ canonical: '周可可', aliases: ['可可'] }] },
    topLiked: [{ floor: 42, authorName: '乙', text: '最好笑的一层原文', likes: 50 }],
    title: '测试帖子',
    url: 'https://www.douban.com/group/topic/1/',
    total: 300,
    lastCommentId: '',
    incremental: { isIncremental: false, added: 0, note: '' },
    mode: { mode: 'chat', reason: '' },
    warnings: [],
    calls: 3,
    tokens: { prompt: 1, completion: 1 },
    analyzedAt: Date.now(),
    postDate: '2026-06-15',
    ...patch,
  };
}

describe('结果排版：先看结论，代号对照放最后', () => {
  it('顺序是 总结 → 话题 → 值得单看 → 名场面 → 高赞 → 代号对照', () => {
    const html = renderBody({ status: 'result', payload: payload() });
    const order = [
      html.indexOf('一句话总结'),
      html.indexOf('热议话题'),
      html.indexOf('值得单看'),
      html.indexOf('名场面'),
      html.indexOf('楼内最高赞'),
      html.indexOf('代号对照'),
    ];
    expect(order.every((n) => n >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('高赞块展示原文，不是只露 80 字', () => {
    const long = '很长的原文'.repeat(40);
    const html = renderBody({
      status: 'result',
      payload: payload({ topLiked: [{ floor: 7, authorName: '丙', text: long, likes: 9 }] }),
    });
    expect(html).toContain('很长的原文'.repeat(18));
    expect(html).toContain('👍 9');
    expect(html).toContain('#7');
  });

  it('全楼没人点赞时也给出说明，而不是整块消失', () => {
    const html = renderBody({
      status: 'result',
      payload: payload({ topLiked: [], stats: stats({ likesSum: 0 }) }),
    });
    expect(html).toContain('楼内最高赞');
    expect(html).toContain('还没有人点过赞');
  });

  it('代号对照里有「周可可 ← 可可」', () => {
    const html = renderBody({ status: 'result', payload: payload() });
    expect(html).toContain('周可可');
    expect(html).toContain('可可');
  });

  it('模型写进正文的长串 commentId 会被剥掉', () => {
    const html = renderBody({
      status: 'result',
      payload: payload({
        result: {
          ...payload().result,
          headline: '结论 5611611078452452',
          topics: [
            {
              entity: '🐧云包场 7518766398020529',
              description: '描述里混了 26224195914879126114 这种长串 id',
              hotness: '🔥',
              sentiment: 'neutral',
              citations: [],
            },
          ],
          caveats: ['未定论 6611611078452452'],
        },
      }),
    });
    expect(html).not.toContain('5611611078452452');
    expect(html).not.toContain('7518766398020529');
    expect(html).not.toContain('26224195914879126114');
    expect(html).toContain('🐧云包场');
  });

  it('未定论问题默认折叠，标题只显示条数', () => {
    const html = renderBody({
      status: 'result',
      payload: payload({
        result: { ...payload().result, caveats: ['问题一', '问题二', '问题三'] },
      }),
    });
    const fold = html.slice(html.indexOf('data-role="caveat-fold"'));
    expect(fold).toContain('未定论的 3 个问题');
    expect(fold).toContain('点开查看');
    expect(fold.slice(0, fold.indexOf('>') + 1)).not.toContain('open');
  });

  it('代号对照默认折叠，点开才看（太长、看几次就重复）', () => {
    const html = renderBody({ status: 'result', payload: payload() });
    const start = html.indexOf('data-role="alias-fold"');
    const fold = html.slice(start, html.indexOf('</details>', start) + 10);
    expect(fold).toContain('代号对照（1）');
    expect(fold).toContain('点开查看');
    // 没有 open 属性 = 默认收起
    expect(fold.slice(0, fold.indexOf('>') + 1)).not.toContain('open');
    // 条目本身仍在 DOM 里（只是收起），点开后能看到
    expect(fold).toContain('周可可');
  });
});

describe('结果页显示「本次使用」哪个端点', () => {
  it('provider 有模型时输出昵称 / 模型，防止用户误以为切换没生效', () => {
    const html = renderBody({
      status: 'result',
      payload: payload({ provider: { id: 'custom', model: 'mimo-v2.6-flash', label: '我家网关' } }),
    });
    expect(html).toContain('我家网关 / mimo-v2.6-flash');
  });

  it('老记录没有 provider 字段时不会多出一个空 chip', () => {
    const html = renderBody({ status: 'result', payload: payload() });
    expect(html).not.toContain('da-chip-provider');
  });

  it('方案 A：抬头 Meta 默认收进极简折叠条（da-meta-fold），首屏不占两排标签', () => {
    const html = renderBody({ status: 'result', payload: payload() });
    expect(html).toContain('class="da-fold da-meta-fold"');
    expect(html).not.toContain('class="da-fold da-meta-fold" open');
    expect(html).toContain('data-role="meta-fold"');
  });

  it('App 内引用弹窗隐藏「在豆瓣打开这一页」，浏览器扩展保留', async () => {
    const { renderCitationCard } = await import('../src/ui/panel/render.js');
    const ref = { id: 'c1', floor: 12, authorName: 'A', text: '正文' };
    const extHtml = renderCitationCard(ref, 'https://www.douban.com/group/topic/1/');
    expect(extHtml).toContain('在豆瓣打开这一页');

    const prevWin = (globalThis as { window?: unknown }).window;
    (globalThis as { window: unknown }).window = { __DA_ANDROID__: {} };
    try {
      const appHtml = renderCitationCard(ref, 'https://www.douban.com/group/topic/1/');
      expect(appHtml).not.toContain('在豆瓣打开这一页');
    } finally {
      (globalThis as { window?: unknown }).window = prevWin;
    }
  });
});

describe('立场分布：比例条、论点与观点聚类', () => {
  it('渲染在话题之后、值得单看之前，比例和楼层按钮都在', () => {
    const base = payload();
    const html = renderBody({
      status: 'result',
      payload: payload({
        result: {
          ...base.result,
          stances: [
            {
              label: '支持周可可',
              side: 'pro',
              share: 60,
              points: [{ claim: '唱功稳', citations: ['c1'] }],
            },
            {
              label: '认为靠剪辑',
              side: 'con',
              share: 40,
              points: [{ claim: '靠修音', citations: ['c1'] }],
            },
          ],
          opinionClusters: [
            {
              label: '唱功之争',
              side: 'mixed',
              summary: '一方觉得稳，一方觉得修音',
              citations: ['c1'],
            },
          ],
        },
      }),
    });
    expect(html).toContain('立场分布');
    expect(html).toContain('支持周可可');
    expect(html).toContain('60%');
    expect(html).toContain('width:60%');
    expect(html).toContain('观点聚类');
    expect(html).toContain('唱功之争');
    expect(html).toContain('data-action="cite"');
    expect(html.indexOf('立场分布')).toBeGreaterThan(html.indexOf('话题描述'));
    expect(html.indexOf('立场分布')).toBeLessThan(html.indexOf('值得单看'));
  });

  it('没有立场时不出现空标题', () => {
    const html = renderBody({ status: 'result', payload: payload() });
    expect(html).not.toContain('立场分布');
  });
});

describe('追问：结果区底部的常驻条', () => {
  it('追问条在结果内容之后，用 sticky 常驻（不打断阅读顺序）', () => {
    const html = renderBody({ status: 'result', payload: payload() });
    expect(html).toContain('data-role="followup"');
    expect(html).toContain('da-followup-bar');
    // 固定在内容最后、操作按钮之前；靠 CSS sticky 常驻，而不是插在总结上方
    expect(html.indexOf('话题描述')).toBeLessThan(html.indexOf('data-role="followup"'));
    expect(html.indexOf('data-role="followup"')).toBeLessThan(html.indexOf('data-action="again"'));
  });

  it('默认收起，点击标题展开输入框', () => {
    const html = renderBody({ status: 'result', payload: payload() });
    expect(html).toContain('data-action="followup-toggle"');
    // 显眼的入口 + 标语
    expect(html).toContain('有疑问？来问我！');
    expect(html).toContain('💬 追问');
  });

  it('设置里关掉追问后不渲染追问区', () => {
    const html = renderBody({
      status: 'result',
      payload: { ...payload(), followupEnabled: false },
    });
    expect(html).not.toContain('data-role="followup"');
  });
});

describe('标题栏布局：动态标题单独占上方一行，不跟按钮挤在一起', () => {
  it('标题在 .da-head 第一行，所有功能按钮收在下面的 .da-head-actions 行', () => {
    const html = renderShell({ title: '我离不开音综小组', mode: 'group' });
    // 手机端要在标题行右端常驻一个 ✕（按钮条会横滚，排在里面等于没有出口）
    expect(html).toContain(
      '<div class="da-title" data-role="title" title="我离不开音综小组"><span class="da-title-text" data-role="title-text">我离不开音综小组</span><span class="da-title-date" data-role="title-date" hidden></span><button class="da-title-close" data-action="minimize" data-role="title-close" title="收起面板" aria-label="收起面板"></button></div>',
    );
    // 抓手在标题上面一行，且不是按钮（否则一只手滑下去会被当成点按钮）
    expect(html).toContain('<div class="da-grab" data-role="grab" aria-hidden="true"><span></span></div>');
    expect(html.indexOf('data-role="grab"')).toBeLessThan(html.indexOf('data-role="title"'));
    expect(html).toContain('<div class="da-head-actions">');
    expect(html.indexOf('data-role="title"')).toBeLessThan(html.indexOf('da-head-actions'));
    expect(html.indexOf('da-head-actions')).toBeLessThan(html.indexOf('data-action="history"'));
  });

  it('帖内传入 postDate 时去掉分类前缀，在帖子名后附带 yyyy-mm-dd 开楼日期', () => {
    const html = renderShell({
      title: '生活水🍮｜我离不开音综闲聊楼',
      postDate: '2026-12-02 09:37:51',
      mode: 'topic',
    });
    expect(html).toContain('title="我离不开音综闲聊楼 · 2026-12-02"');
    expect(html).toContain('<span class="da-title-text" data-role="title-text">我离不开音综闲聊楼</span>');
    expect(html).toContain('<span class="da-title-date" data-role="title-date">2026-12-02</span>');
  });

  it('stripCategoryPrefix 只去掉开头短分类名和分隔符，不误伤普通标题', () => {
    expect(stripCategoryPrefix('生活水🍮｜我离不开音综闲聊楼')).toBe('我离不开音综闲聊楼');
    expect(stripCategoryPrefix('讨论 | 今天舞台谁最稳')).toBe('今天舞台谁最稳');
    expect(stripCategoryPrefix('吐槽｜上半场｜下半场记录')).toBe('上半场｜下半场记录');
    expect(stripCategoryPrefix('太好笑了！｜全程高能')).toBe('太好笑了！｜全程高能');
    expect(stripCategoryPrefix('第 12 期舞台谁最稳')).toBe('第 12 期舞台谁最稳');
  });
});

describe('结果页脚：把这次花多少钱说清楚', () => {
  it('有估算金额时显示「约 ¥x」，token 用可读写法', () => {
    const html = renderBody({
      status: 'result',
      payload: { ...payload(), calls: 9, tokens: { prompt: 82_800, completion: 5_400 }, costCny: 0.12 },
    });
    expect(html).toContain('9 次调用');
    expect(html).toContain('输入 83k');
    expect(html).toContain('约 ¥0.12');
  });

  it('单价未知时一个字都不提钱（不给假数字）', () => {
    const html = renderBody({ status: 'result', payload: payload() });
    expect(html).not.toContain('约 ¥');
  });
});
