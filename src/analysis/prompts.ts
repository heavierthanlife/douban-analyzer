import type { AnalysisResult, StanceGroup } from '../shared/types.js';
import { floorLabel, truncateWithEllipsis } from '../shared/text.js';
import type { Comment, SegmentDigest, Stats, Topic } from '../shared/types.js';

/**
 * Prompt 构造。
 *
 * 三条原则：
 *  1. 事实由代码给（统计层），模型只做归纳 —— 不让它自己数
 *  2. 每个结论必须能指回楼层 id —— 可验证，能跳转
 *  3. 明确列出"禁止的空话"，否则模型一定会写"讨论多元、氛围轻松"
 */

const BANNED_PHRASES = [
  '讨论多元',
  '氛围轻松',
  '各有观点',
  '众说纷纭',
  '引起热议',
  '值得关注',
  '内容丰富',
];

const BANNED_HINT = BANNED_PHRASES.map((p) => `「${p}」`).join('');

export const MAX_COMMENT_CHARS_IN_PROMPT = 300;

/** 纯填充词白名单：只有这些"没有任何语义"的回应才会被聚合 */
const FILLER_WORDS = new Set([
  '啊', '哦', '嗯', '咦', '唉', '呀', '哇', '呃', '额', '噢', '嗷', '诶', '嘿', '哈',
  '好', '顶', '蹲', '占', '前排', '沙发', '板凳', '打卡', 'mark', '支持', '合影', '冲',
  '1', '6', '666', '哈哈哈哈', '哈哈哈', '哈哈', '呵呵', '嘿嘿', '嘻嘻', '笑',
]);

/**
 * 纯填充：**宁可漏掉，也不误伤**。
 *
 * 之前用「≤4 字」一刀切，把「非常好」「使我旋转」这类玩梗固定句式也聚合没了——
 * 那些恰恰是闲聊楼里最有价值的内容。所以现在改成白名单 + 模式匹配：
 * 只有纯表情/纯笑声/单字重复/白名单里的语气词才算填充。
 */
function isFiller(c: Comment): boolean {
  const text = c.text.replace(/\s/g, '');
  if (!text) return false;
  if (c.tags.includes('question') || c.tags.includes('link')) return false;
  if (c.photos > 0) return false;
  if (text.length > 4) return false;

  // 纯符号 / 纯表情
  if (/^[\p{P}\p{S}]+$/u.test(text)) return true;
  // 纯笑声
  if (/^[哈呵嘿嘻]{2,}[！!。.~～]*$/.test(text)) return true;
  // 单字重复（啊啊啊 / ？？？）
  if (/^(.)\1+$/u.test(text)) return true;
  // 白名单语气词（大小写不敏感，去掉尾部标点再比）
  const bare = text.replace(/[！!。.~～]+$/g, '').toLowerCase();
  return FILLER_WORDS.has(bare);
}

/** 纯图（正文为空） */
function isMediaOnly(c: Comment): boolean {
  return c.text.replace(/\s/g, '').length === 0 && c.photos > 0;
}

export interface RenderedComments {
  text: string;
  /** 主列表里逐条列出的楼层数 */
  listed: number;
  /** 被聚合掉的楼层数 */
  aggregated: number;
  mediaCount: number;
  echoCount: number;
}

/**
 * 给 prompt 用的渲染。
 *
 * 关键取舍：**聚合，但不删除**。
 * 707 层的实测里，≤7 字的楼层只占 6.1% 的 token，删掉省不到钱，却会把闲聊楼的氛围判错；
 * 真正的成本是"逐条并列占注意力"。所以：
 *  - 纯图（正文为空）→ 聚合成一行
 *  - ≤4 字纯情绪 → 数量多时聚合成一行（保留若干示例楼层号）
 *  - 短楼层（<8 字）→ 精简格式，省掉时间/属地/赞（格式开销实测占 28.4%）
 */
export function renderPromptComments(
  comments: Comment[],
  opts: { compressNoise: boolean; maxChars?: number } = { compressNoise: true },
): RenderedComments {
  const maxChars = opts.maxChars ?? MAX_COMMENT_CHARS_IN_PROMPT;
  const media = comments.filter(isMediaOnly);
  const echo = comments.filter(isFiller);
  const main = comments.filter((c) => !media.includes(c) && !echo.includes(c));

  const lines: string[] = [];
  let aggregated = 0;

  for (const c of main) {
    const compact = c.tags.includes('short');
    lines.push(compact ? formatCommentLineCompact(c, maxChars) : formatCommentLine(c, maxChars));
  }

  if (!opts.compressNoise) {
    // 不压缩时也要保证一条不丢
    for (const c of echo) lines.push(formatCommentLineCompact(c, maxChars));
    for (const c of media) lines.push(formatCommentLine(c, maxChars));
    return {
      text: lines.join('\n'),
      listed: comments.length,
      aggregated: 0,
      mediaCount: media.length,
      echoCount: echo.length,
    };
  }

  if (media.length > 0) {
    const sample = media
      .slice(0, 6)
      .map((c) => `#${c.floor}${c.photos > 1 ? `×${c.photos}` : ''}`)
      .join(' / ');
    lines.push(
      `[聚合] 纯图片楼层 ${media.length} 层（只有图没有文字）：${sample}${media.length > 6 ? ' …' : ''}`,
    );
    aggregated += media.length;
  }

  if (echo.length >= 8) {
    const sample = echo
      .slice(0, 10)
      .map((c) => `#${c.floor} ${truncateWithEllipsis(c.text, 6)}`)
      .join(' / ');
    lines.push(
      `[聚合] 纯语气/纯笑声 ${echo.length} 层（无任何语义，仅作氛围参考；其余见统计）：${sample}${
        echo.length > 10 ? ' …' : ''
      }`,
    );
    aggregated += echo.length;
  } else {
    for (const c of echo) lines.push(formatCommentLineCompact(c, maxChars));
  }

  return {
    text: lines.join('\n'),
    listed: comments.length - aggregated,
    aggregated,
    mediaCount: media.length,
    echoCount: echo.length,
  };
}

/** 精简格式：楼层号 + 昵称 + 正文（短楼层用；有赞时才带赞） */
export function formatCommentLineCompact(
  c: Comment,
  maxChars = MAX_COMMENT_CHARS_IN_PROMPT,
): string {
  const body = c.text.replace(/\s+/g, ' ').trim() || (c.photos > 0 ? `[图片×${c.photos}]` : '');
  const like = c.likes > 0 ? ` [👍${c.likes}]` : '';
  return `#${c.floor}${like} ${c.authorName}: ${truncateWithEllipsis(body, maxChars)}`;
}

/** 每行只保留"有信息量"的元数据：赞、图片、折叠。
 *  时间与属地不放：它们在统计块里已经以「最热闹时段 / 属地分布」的聚合形式给出，
 *  逐行重复纯属浪费（实测占每种格式 11% 的 token）。 */
export function formatCommentLine(c: Comment, maxChars = MAX_COMMENT_CHARS_IN_PROMPT): string {
  const parts: string[] = [floorLabel(c.floor)];
  const meta: string[] = [];
  if (c.likes > 0) meta.push(`👍${c.likes}`);
  if (c.photos > 0) meta.push(`图${c.photos}`);
  if (c.folded) meta.push('折叠');
  if (meta.length) parts.push(`[${meta.join('|')}]`);
  parts.push(`${c.authorName}:`);
  const body =
    c.text.trim().length > 0
      ? truncateWithEllipsis(c.text, maxChars)
      : c.photos > 0
        ? `[图片×${c.photos}]`
        : '';
  parts.push(body);
  return parts.join(' ');
}

export function formatComments(cs: Comment[], maxChars = MAX_COMMENT_CHARS_IN_PROMPT): string {
  return cs.map((c) => formatCommentLine(c, maxChars)).join('\n');
}

export function formatStats(stats: Stats): string {
  const speakers = stats.topSpeakers
    .slice(0, 5)
    .map((s) => `${s.authorName}(${s.floors}层)`)
    .join('、');
  const heatTop = [...stats.heat].sort((a, b) => b.count - a.count).slice(0, 3);
  const heat = heatTop.map((h) => `${h.slot} ${h.count}层`).join('、');
  const ips = stats.ipDistribution
    .slice(0, 4)
    .map((i) => `${i.location}${i.count}`)
    .join('、');
  return [
    `- 楼层数 ${stats.total}（豆瓣显示总数 ${stats.topicCommentsCount || stats.declaredTotal}）`,
    `- 时间跨度 ${stats.spanHours} 小时，平均每 ${stats.avgIntervalMinutes} 分钟一层`,
    `- 发言者 ${stats.authors} 人，Top5 占 ${(stats.top5Share * 100).toFixed(0)}%：${speakers}`,
    `- 每层平均 ${stats.avgChars} 字（中位 ${stats.medianChars} 字），短回复(<8字) ${stats.shortCount} 层`,
    `- 零赞率 ${(stats.zeroLikeRate * 100).toFixed(0)}%，最高赞 ${stats.maxLikes}，P90 赞 ${stats.p90Likes}`,
    `- 提问 ${stats.questionCount} 层，含图 ${stats.photoComments} 层，重复发言 ${stats.repeatCount} 层`,
    heat ? `- 最热闹时段：${heat}` : '',
    ips ? `- IP 属地分布：${ips}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

const JSON_RULES = `【输出格式】
只输出一个 JSON 对象，不要 markdown 代码块，不要任何解释文字。`;

const EVIDENCE_RULES = `【证据要求】
- 每条结论都必须能指向具体楼层：citations / evidences 里填**楼层号**（就是每行开头 # 后面那串数字，例如 "1072"）
- 楼层号必须是输入里真实出现过的，禁止编造
- quotes 必须是原文里的连续片段，不能改写、不能拼接
- 严禁编造输入里没有的人物关系、事件、数据`;

const STYLE_RULES = `【表达要求】
- 禁止使用这些空话：${BANNED_HINT}
- 每条描述必须包含至少一个具体信息：谁、说了什么、什么数据
- 中文输出，长度控制在要求范围内`;

export interface MapPromptInput {
  topic: Topic;
  stats: Stats;
  comments: Comment[];
  segmentIndex: number;
  segmentCount: number;
  mode: 'chat' | 'event' | 'mixed';
  /** 代号对照表（可为空） */
  glossary?: string;
  /** 是否压缩无意义回复（纯情绪/纯图聚合） */
  compressNoise?: boolean;
}

export function buildMapPrompt(input: MapPromptInput): { system: string; user: string } {
  const { topic, stats, comments, segmentIndex, segmentCount, mode } = input;
  const system = `你是豆瓣小组讨论的分析助手。你只负责把【一段】评论归纳成结构化要点，不做最终总结。

【你的任务】
把这段评论里出现的观点、事件、人物态度，归纳成若干条 claim；标出值得单独看的楼层；记录这段里没有答案的问题。

【帖子类型提示】${mode === 'chat' ? '这是一个闲聊楼（短回复多、无中心话题），重点抓"名场面/情绪/在场的人"，不要硬找中心实体。' : '这是一个有明确讨论对象的帖子，注意区分不同人物/事件，不要张冠李戴。'}

${EVIDENCE_RULES}

${STYLE_RULES}

${JSON_RULES}
【必须带楼层号】
- 输入每行都以 #楼层 开头（例如 \`#1072 [12:03|上海|3] 昵称: 正文\`）
- 每条 point 都要有 evidences 数组，元素是这条结论依据的**楼层号**（就填 # 后面那串数字），至少 1 个
- 没有楼层号支撑的结论不要输出；禁止编造楼层号

【长度控制】points 最多 8 条；每条最多 1 条 quotes（≤60 字）；standouts 最多 5 条；openQuestions 最多 5 条。
超长会被截断，宁可少写几条也要保证 JSON 完整。

格式：
{"points":[{"claim":"一句话","quotes":["原文片段"],"speakers":["昵称"],"sentiment":"pos|neg|neutral|mixed","evidences":["1072","1083"]}],"standouts":[{"commentId":"6843683312","reason":"为什么值得看"}],"openQuestions":["..."]}`;

  const user = `帖子标题：${topic.title}
主楼正文：${truncateWithEllipsis(topic.content || topic.abstract || '（无）', 1200)}
${input.glossary ? `\n${input.glossary}\n` : ''}
帖子统计（由程序统计，可直接引用）：
${formatStats(stats)}

这是第 ${segmentIndex + 1}/${segmentCount} 段评论，共 ${comments.length} 层（格式：#楼层 [时间|属地|赞] 昵称: 正文）：
${renderPromptComments(comments, { compressNoise: input.compressNoise ?? true }).text}`;

  return { system, user };
}

export interface DirectPromptInput {
  topic: Topic;
  stats: Stats;
  comments: Comment[];
  mode: 'chat' | 'event' | 'mixed';
  maxTopics: number;
  glossary?: string;
  compressNoise?: boolean;
}

/** 单段场景：一次调用直接出最终结果，省一次 round trip */
export function buildDirectPrompt(input: DirectPromptInput): { system: string; user: string } {
  const { topic, stats, comments, mode, maxTopics } = input;
  const system = resultSystemPrompt(mode, maxTopics);
  const user = `帖子标题：${topic.title}
主楼正文：${truncateWithEllipsis(topic.content || topic.abstract || '（无）', 1200)}
${input.glossary ? `\n${input.glossary}\n` : ''}
帖子统计（由程序统计，可直接引用）：
${formatStats(stats)}

评论（共 ${comments.length} 层，格式：#楼层 [时间|属地|赞] 昵称: 正文）：
${renderPromptComments(comments, { compressNoise: input.compressNoise ?? true }).text}`;
  return { system, user };
}

export interface ReducePromptInput {
  topic: Topic;
  stats: Stats;
  digests: SegmentDigest[];
  mode: 'chat' | 'event' | 'mixed';
  maxTopics: number;
  previous?: { aiSummary: string; topicNames: string[]; total: number } | null;
  glossary?: string;
}

export function buildReducePrompt(input: ReducePromptInput): { system: string; user: string } {
  const { topic, stats, digests, mode, maxTopics, previous } = input;

  const points = digests
    .flatMap((d) => d.points)
    .map((p, i) => {
      const quotes = p.quotes.slice(0, 2).map((q) => `「${truncateWithEllipsis(q, 60)}」`).join('');
      const ids = p.evidences.slice(0, 6).join(',');
      return `${i + 1}. ${truncateWithEllipsis(p.claim, 60)}${quotes ? ` ${quotes}` : ''}(${p.sentiment})${
        ids ? ` [楼层 ${ids}]` : ' [未标注楼层]'
      }`;
    })
    .join('\n');

  const standouts = digests
    .flatMap((d) => d.standouts)
    .slice(0, 20)
    .map((s) => `${s.commentId} ${truncateWithEllipsis(s.reason ?? '', 40)}`)
    .join('\n');

  const openQuestions = digests
    .flatMap((d) => d.openQuestions)
    .slice(0, 10)
    .map((q) => `- ${truncateWithEllipsis(q, 60)}`)
    .join('\n');

  const incremental = previous
    ? `\n\n【增量上下文】上次分析时 ${previous.total} 层，上次结论：「${truncateWithEllipsis(previous.aiSummary, 160)}」。
本次只分析了新增楼层。请把新增信息合并进上次的结论框架，输出完整结果（旧话题若无新信息可保留原描述）。`
    : '';

  const user = `帖子标题：${topic.title}
主楼正文：${truncateWithEllipsis(topic.content || topic.abstract || '（无）', 1200)}
${input.glossary ? `\n${input.glossary}\n` : ''}
帖子统计（由程序统计，可直接引用）：
${formatStats(stats)}${incremental}

各段归纳出来的要点（已按段落整理，括号里是情绪倾向）：
${points || '（无）'}

各段选出的值得单看的楼层：
${standouts || '（无）'}

各段留下的未解问题：
${openQuestions || '（无）'}

请合并成最终分析结果。`;

  return { system: resultSystemPrompt(mode, maxTopics), user };
}

function resultSystemPrompt(mode: 'chat' | 'event' | 'mixed', maxTopics: number): string {
  const entityRule = `【引用规则】
- topics[].citations 里填**楼层号**（就是上面每条要点后「[楼层 1072,1083]」里的数字），只能从这里或「值得单看的楼层」里挑
- 没标楼层的要点不要硬编 citations，宁可留空数组
- 不要因为"部分要点没有楼层号"而把这件事写进 caveats，程序侧会自行统计
- 【输入说明】合并阶段本来就只有"各段要点 + 引语 + 楼层号"，没有原始楼层正文；这是正常设计，不要据此写 caveats

【人物命名】
- 同一个人只用一种写法作为 entity，优先用全名；其次用楼里出现频率最高的称呼
- 如果给了「代号对照」，务必按对照把不同叫法合并到同一个人身上，不要再拆成多个 entity
- 拿不准是不是同一人时，宁可分开写并在 caveats 里说明，也不要猜
- 「用户12」「用户43」这类是**脱敏后的发言人编号**（隐私处理），不是艺人代号，不要写进代号对照，也不必在 caveats 里抱怨对不上

【统计口径】
- 程序给的「可读楼层」会小于接口声明的总数，差额是已删/被折叠/不可见的楼层，属正常现象，不要写进 caveats`;

  const stanceBlock =
    mode === 'chat'
      ? ''
      : `
【立场/争议】
- 楼里有明显的正反两方争论时，输出 stances：一方一条，label 写清是哪一方（如「支持 A」「反对 A」）
- side 只能是 pro / con / mixed；share 是大概占比（0-100 的整数，各方加起来接近 100）
- points 每条写一句 claim，citations 填真实楼层号；只写给定要点里出现过的论据，不要补充楼里没出现的理由
- 没有明显对立就不要硬造，stances 留空数组
- stances 不是话题列表：同一件事的双方各一条，不要把不同话题混在一起`;

  const stanceJson =
    mode === 'chat'
      ? ''
      : `,
  "stances": [
    {"label":"支持 A","side":"pro|con|mixed","share":60,"points":[{"claim":"...","citations":["1072"]}]}
  ]`;

  const modeGuide =
    mode === 'chat'
      ? `这是一个闲聊楼：没有中心议题，主体是碎片化的日常互动。
- 不要硬凑"话题图谱"；topics 应该写"在场的人和他们的角色/梗"、"反复出现的情绪"、"被玩起来的段子"
- hotComments 用"名场面"的标准选：好笑、有梗、被多人回应
- headline 要像一个看过这楼的人说的一句话`
      : `这是一个有明确讨论对象的帖子。
- topics 按"人物/事件"组织，一个人物只出现一次，不重复、不合并不同人
- hotComments 选"有信息量"或"代表某方立场"的楼层
- headline 要点出讨论热度的走向和主要情绪`;

  return `你是豆瓣小组讨论的分析助手。你的任务是把一个帖子的讨论总结成结构化结果。

${modeGuide}

${entityRule}
${stanceBlock}

${EVIDENCE_RULES}

${STYLE_RULES}

${JSON_RULES}
格式：
{
  "mode": "chat|event|mixed",
  "headline": "一句话结论",
  "topics": [
    {"entity":"人物或议题名","description":"50-120字，含具体信息","hotness":"🔥🔥🔥|🔥🔥|🔥|👍","sentiment":"pos|neg|neutral|mixed","citations":["6843683312"]}
  ],
  "hotComments": [{"commentId":"6843683312","why":"为什么值得看"}],
  "highlights": [{"label":"名场面/金句","quote":"原文片段","commentId":"6843683312"}],
  "caveats": ["信息不足或无法确认的地方"]${stanceJson}
}

最多 ${maxTopics} 个 topics；如果讨论确实分散，宁可少写也不要凑数。
citations 只放真实存在的楼层编号，且每个 topic 至少 1 个。`;
}

export function buildRepairPrompt(
  raw: string,
  errors: string,
  isDigest: boolean,
): { system: string; user: string } {
  const shape = isDigest
    ? '{"points":[{"claim":"...","quotes":["..."],"speakers":["..."],"sentiment":"pos|neg|neutral|mixed"}],"standouts":[{"commentId":"...","reason":"..."}],"openQuestions":["..."]}'
    : '{"mode":"chat|event|mixed","headline":"...","topics":[{"entity":"...","description":"...","hotness":"🔥🔥🔥","sentiment":"neutral","citations":["..."]}],"hotComments":[{"commentId":"...","why":"..."}],"highlights":[{"label":"...","quote":"...","commentId":"..."}],"caveats":["..."]}';
  return {
    system: `你是 JSON 修复器。用户会给你一段不合规的输出和具体错误，你只输出修复后的 JSON，不要任何解释、不要 Markdown 代码块。

目标结构示例：
${shape}`,
    user: `错误：${errors}

待修复内容：
${truncateWithEllipsis(raw, 4000)}`,
  };
}

/** 全部失败时的兜底：要一段纯文本，至少别让用户空手而归 */
export function buildFallbackPrompt(topic: Topic, stats: Stats): { system: string; user: string } {
  return {
    system: '你是豆瓣小组讨论的总结助手。用 3-5 句话说清这个帖子在聊什么、主要情绪是什么。中文，不要 Markdown。',
    user: `帖子标题：${topic.title}
主楼正文：${truncateWithEllipsis(topic.content || topic.abstract || '（无）', 800)}
统计：${stats.total} 层，${stats.authors} 人参与，零赞率 ${(stats.zeroLikeRate * 100).toFixed(0)}%。`,
  };
}

export function fallbackResult(text: string): AnalysisResult {
  return {
    mode: 'mixed',
    headline: truncateWithEllipsis(text.replace(/\s+/g, ' ').trim(), 120) || '分析未完成',
    topics: [],
    hotComments: [],
    highlights: [],
    caveats: ['模型未能返回结构化结果，已降级为纯文本摘要'],
  };
}

/**
 * 第二次小调用：把各方立场里的论点归并成观点簇。
 *
 * 为什么单独一次：论点散落在多个 topic 里，一次 reduce 很难"跨话题聚类"；
 * 单独喂「立场 + 论点 + 楼层」给它做归并，输入小、输出小，也就便宜。
 */
export function buildStanceClusterPrompt(
  stances: StanceGroup[],
  topicTitle: string,
  /** 各段 digest 的原始论点：比 reduce 后的摘要更细，聚类质量更好 */
  rawPoints?: { claim: string; sentiment: string; evidences: string[] }[],
): { system: string; user: string } {
  const system = `你在帮一个豆瓣小组讨论的分析器整理「观点聚类」。

给你的是同一个帖子里正反双方的立场和各自论点。请把意思相近的论点归并成 3-6 个观点簇，让读者一眼看懂大家在争什么。

【铁律】
- 只能合并给定材料里出现过的论点，不要新增观点
- 每个簇的 side 只能是 pro / con / mixed，和它主要来自的立场一致
- citations 只能填材料里出现过的楼层号，不许编
- summary 一句话说清这个观点簇在主张什么，不要评价谁对
- 材料太少就少写，不要凑数

【输出】
只输出 JSON，不要解释，不要 Markdown：
{"clusters":[{"label":"...","side":"pro|con|mixed","summary":"...","citations":["1072"]}]}`;

  const list = stances
    .map((s) => {
      const side = s.side === 'pro' ? '支持' : s.side === 'con' ? '反对' : '混合';
      const points = s.points
        .map(
          (p) =>
            `  - ${p.claim}${p.citations.length ? ` [楼层 ${p.citations.join(',')}]` : ' [无楼层]'}`,
        )
        .join('\n');
      return `【${s.label}】（${side}）\n${points}`;
    })
    .join('\n');

  const raw = (rawPoints ?? []).slice(0, 40);
  const rawBlock =
    raw.length > 0
      ? `\n\n各段原始要点（未合并，供归并参考）：\n${raw
          .map(
            (p) =>
              `- ${p.claim}（${p.sentiment}）${p.evidences.length ? `[楼层 ${p.evidences.slice(0, 6).join(',')}]` : ''}`,
          )
          .join('\n')}`
      : '';

  return {
    system,
    user: `帖子标题：${topicTitle}

${list}${rawBlock}`,
  };
}
