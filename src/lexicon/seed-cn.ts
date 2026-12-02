import type { SeedEntry } from '../shared/types.js';

export type { SeedEntry } from '../shared/types.js';

/**
 * 内置预设词典（首批）。
 *
 * 来源：用 20 个「闲聊楼」约 1.97 万层语料做候选抽取 + **用户逐条确认**。
 * 全部按「用户手动」写入，优先级高于任何 AI 建议。
 *
 * 三类：
 *  - person 人：canonical 是正式写法，aliases 是楼里的叫法
 *  - show   节目/作品：同上，合并逻辑一样，只是提示词措辞不同
 *  - jargon 圈内黑话：只给释义，**不参与人物合并**（把「gly」并进某个人是灾难）
 *
 * 注意：`zxz` 用户确认「两个人都有可能，要看语境」，所以这里**故意不收**——
 * 词典是一对一映射，收进去反而会把两个人串味。这类歧义代号在提示词里靠上下文判断。
 */

export const SEED_ENTRIES: SeedEntry[] = [
  // ── 人 ──
  { canonical: '陈楚生', kind: 'person', aliases: ['ccs'], note: '与 zpc 粉丝互撕' },
  { canonical: '曾沛慈', kind: 'person', aliases: ['zpc'], note: '唱《开始懂了》被讨论' },
  { canonical: '赵露思', kind: 'person', aliases: ['zls'], note: '用户确认（注意不是张靓颖）' },
  { canonical: '白小纯', kind: 'person', aliases: ['bxc'], note: '节目里被剪的那位' },
  { canonical: '刘端端', kind: 'person', aliases: ['ldd'], note: 'ldd 唱斗破苍穹' },
  { canonical: '黄丽玲', kind: 'person', aliases: ['alin', 'A-Lin'], note: '馆巡女歌手' },
  { canonical: '容祖儿', kind: 'person', aliases: ['rze'], note: '节目里夸人/方言梗' },
  { canonical: '郁可唯', kind: 'person', aliases: ['ykw'], note: '唱过青云志 OST' },
  { canonical: '谢娜', kind: 'person', aliases: ['xn'], note: '巡演被点名、发过长文' },
  { canonical: '成毅', kind: 'person', aliases: ['cy', 'ee'], note: 'cy/ee 都指他' },
  { canonical: '青稚', kind: 'person', aliases: ['qz'], note: '预告片出场，用户确认为人名' },
  { canonical: '马天宇', kind: 'person', aliases: ['mty'], note: '原生家庭那段采访' },
  { canonical: '虞书欣', kind: 'person', aliases: ['ysx'], note: '与 zls 并列讨论' },
  { canonical: '黄子弘凡', kind: 'person', aliases: ['123'], note: 'hhyq 相关讨论' },
  { canonical: '厉娜', kind: 'person', aliases: ['厉'], note: '一字简写，用户确认合并' },
  { canonical: '许飞', kind: 'person', aliases: ['许', '许f'], note: '简写，用户确认合并' },
  // emoji 代号（用户逐个确认）
  { canonical: '周深', kind: 'person', aliases: ['🐟'], note: '小🐟' },
  { canonical: '刘宇宁', kind: 'person', aliases: ['🐭', '🦵', '三阿哥'], note: '三个叫法指同一人（用户逐个确认）' },
  { canonical: '薛之谦', kind: 'person', aliases: ['❄️'], note: '❄️粉、与土土打架' },
  { canonical: '张碧晨', kind: 'person', aliases: ['💎'], note: '与 ykw 同句出现' },
  { canonical: '马嘉祺', kind: 'person', aliases: ['mjq'], note: '第三批确认' },
  { canonical: '王俊凯', kind: 'person', aliases: ['wjk'], note: '第三批确认' },
  { canonical: '张杰', kind: 'person', aliases: ['土土'], note: '❄️和土土打架' },
  { canonical: '汪苏泷', kind: 'person', aliases: ['杜鹃'], note: '“zxz也是杜鹃一枚”指翻唱/原唱争议' },
  { canonical: '王一博', kind: 'person', aliases: ['脖子哥'], note: '第三批确认' },
  { canonical: '王赫野', kind: 'person', aliases: ['瓜哥'], note: '第三批确认' },
  { canonical: '盛李豪', kind: 'person', aliases: ['干饭哥'], note: '射击运动员' },
  { canonical: '肖战', kind: 'person', aliases: ['土豆', '🥔'], note: '“三个土豆粉”' },
  { canonical: '周可可', kind: 'person', aliases: ['可可'], note: '周深所拥有的 IP 虚拟角色，是独立实体，不要并到周深' },

  // ── 节目 / 作品 ──
  { canonical: '中国唱将', kind: 'show', aliases: ['zgcj'], note: '导师有齐豫' },
  { canonical: '音乐源计划', kind: 'show', aliases: ['扁计划', '缘计划', '⭕'], note: '用户确认这几个都是它' },
  { canonical: '后会友期', kind: 'show', aliases: ['hhyq'], note: '用户确认' },
  { canonical: '声生不息', kind: 'show', aliases: ['yyyx'], note: '用户确认（修音被吐槽）' },

  // ── 圈内黑话（只释义） ──
  { canonical: '小红书', kind: 'jargon', aliases: ['xhs', '🍠'], meaning: '小红书' },
  { canonical: '芒果台', kind: 'jargon', aliases: ['🥭'], meaning: '芒果台（湖南卫视）' },
  { canonical: '演唱会', kind: 'jargon', aliases: ['ych'], meaning: '演唱会' },
  { canonical: 'IP', kind: 'jargon', aliases: ['ip'], meaning: 'IP／作品或选题' },
  { canonical: '耽美', kind: 'jargon', aliases: ['BL'], meaning: 'BL／耽美' },
  { canonical: '人工智能', kind: 'jargon', aliases: ['AI'], meaning: 'AI（常见“滥用AI”语境）' },
  { canonical: '微博', kind: 'jargon', aliases: ['wb'], meaning: '微博' },
  { canonical: '热搜', kind: 'jargon', aliases: ['rs'], meaning: '微博热搜' },
  { canonical: '影视原声', kind: 'jargon', aliases: ['ost'], meaning: '影视剧/游戏原声音乐' },
  { canonical: '营销号', kind: 'jargon', aliases: ['yxh'], meaning: '营销号' },
  { canonical: '营销', kind: 'jargon', aliases: ['yx'], meaning: '营销（也常见于“大yx”）' },
  { canonical: '管理员', kind: 'jargon', aliases: ['gly'], meaning: '小组管理员' },
  { canonical: '评论区', kind: 'jargon', aliases: ['plq'], meaning: '评论区' },
  { canonical: '粉丝', kind: 'jargon', aliases: ['fs'], meaning: '粉丝' },
  { canonical: '配对', kind: 'jargon', aliases: ['cp'], meaning: 'CP/配对（不等于某个人）' },
  { canonical: '环大陆', kind: 'jargon', aliases: ['hdl'], meaning: '被软封杀、只能在“环大陆”范围活动的艺人群体' },
  { canonical: '电竞赛事', kind: 'jargon', aliases: ['KPL', 'PEL', 'pel'], meaning: '王者荣耀/和平精英职业联赛' },
  { canonical: '乐评人', kind: 'jargon', aliases: ['ypr'], meaning: '乐评人（群体，常指下场带节奏的那批账号）' },
];

/**
 * emoji 代号：候选抽取已支持（单 emoji、≥3 次、排除纯语气 emoji），
 * 但**含义一律靠用户确认**——机器最多能数出 🐟 出现 275 次，不可能推出它指周深。
 * 🐶 经用户确认是普通狗头，不是代号，已排除。
 */

/** 已知歧义、故意不收录的代号——供 UI 提示，避免以后又被人加进去 */
export const SEED_AMBIGUOUS = [
  'zxz', // 用户确认「两个人都有可能，要看语境」（候选：张信哲 / 周兴哲）
  '🐱', // 有时指罗小黑（动画角色），有时指毛不易
];
