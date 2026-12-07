/**
 * 全局类型定义。所有跨模块的数据都从这里来，避免各层自己造形状。
 */

// ───────────────────────── 供应商 ─────────────────────────

export type ProviderGroup = 'cn' | 'intl' | 'aggregator' | 'local' | 'custom';

/** 计费形态：按量付费 vs 订阅套餐（token plan / coding plan） */
export type BillingKind = 'metered' | 'plan';

export type ProtocolKind = 'openai' | 'azure';
export type AuthKind = 'bearer' | 'api-key';

export interface ProviderPreset {
  id: string;
  /** 展示名 */
  name: string;
  /** 中文名（搜索用，也用于展示副标题） */
  nameZh?: string;
  /** 模糊搜索别名：拼音全拼、首字母、常见误写 */
  aliases: string[];
  group: ProviderGroup;
  billing: BillingKind;
  baseUrl: string;
  /** 仅自定义供应商为 true */
  editableBaseUrl: boolean;
  protocol: ProtocolKind;
  auth: AuthKind;
  /** 模型发现路径，默认 /models */
  modelsPath: string;
  /** 预算计算用的上下文窗口估计值，用户可在设置里覆盖 */
  contextWindow: number;
  /** 只有确证过的模型才写在这里，其余靠 /models 自动发现 */
  suggestedModels: string[];
  docsUrl?: string;
  /** 端点探测日期 YYYY-MM-DD */
  verifiedAt?: string;
  /** 探测时返回的状态码：401/400 表示端点存在 */
  probeStatus?: number;
  /** 同分排序权重：同一家族里主推的入口给高值，保证排序确定 */
  priority?: number;
  note?: string;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  /** 部分厂商（DeepSeek 系、小米 MiMo）要求回填 assistant 历史时带上 */
  reasoning_content?: string;
}

export interface LlmRequest {
  preset: ProviderPreset;
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  temperature: number;
  maxTokens: number;
  /** 思考档位；不传等同 off，传 null 表示"一个思考参数都别发" */
  thinking?: ThinkingLevel | null;
  /** 要求厂商按 JSON 对象返回（OpenAI 兼容的 response_format） */
  jsonMode?: boolean;
  signal?: AbortSignal;
}

export interface LlmUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export interface LlmResponse {
  text: string;
  usage?: LlmUsage;
  latencyMs: number;
  /** stop / length / content_filter …；length 表示被 max_tokens 截断 */
  finishReason?: string;
  /** 推理模型的思考正文（content 为空或不是 JSON 时，JSON 可能在这里） */
  reasoning?: string;
}

// ───────────────────────── 豆瓣数据 ─────────────────────────

export type CommentTag = 'short' | 'repeat' | 'noise' | 'question' | 'link';

export interface Comment {
  /** 豆瓣评论 id，去重主键 */
  id: string;
  /** 全局楼层序号（1-based） */
  floor: number;
  authorId: string;
  authorName: string;
  authorIsManager: boolean;
  /** 规范化后的正文 */
  text: string;
  likes: number;
  /** 'YYYY-MM-DD HH:mm:ss' */
  createdAt: string;
  ipLocation: string;
  folded: boolean;
  deleted: boolean;
  photos: number;
  /** 打标结果，只用于统计与提示，不会因为标签被丢弃 */
  tags: CommentTag[];
}

export interface Topic {
  id: string;
  title: string;
  /** 主楼正文（HTML 转纯文本）——梗、固定句式大多在这里 */
  content: string;
  /** 所属小组 id，代号词典按这个分桶 */
  groupId: string;
  groupName: string;
  abstract: string;
  createTime: string;
  updateTime: string;
  /** 话题接口的 comments_count（含已删/不可见，通常大于可读楼层数） */
  commentsCount: number;
  readCount: number;
  likeCount: number;
  isPrivate: boolean;
  isEvent: boolean;
  ipLocation: string;
}

/** 评论分页接口的原始形状（豆瓣 rexxar） */
export interface RawComment {
  id: string;
  text: string;
  create_time: string;
  ip_location?: string;
  vote_count?: number;
  is_folded?: boolean;
  is_deleted?: boolean;
  photos?: unknown[];
  author?: {
    id: string;
    name: string;
    is_manager?: boolean;
  };
}

export interface CommentPage {
  comments: RawComment[];
  total: number;
  start: number;
}

// ───────────────────────── 统计 ─────────────────────────

export interface SpeakerStat {
  authorName: string;
  floors: number;
  share: number;
}

export interface IpStat {
  location: string;
  count: number;
}

export interface HeatSlot {
  /** HH:00 或 HH:30 */
  slot: string;
  count: number;
}

export interface Stats {
  /** 可读楼层数 */
  total: number;
  /** 评论接口声明的总数（含已删） */
  declaredTotal: number;
  /** 话题接口的 comments_count */
  topicCommentsCount: number;
  authors: number;
  topSpeakers: SpeakerStat[];
  top5Share: number;
  startAt: string;
  endAt: string;
  spanHours: number;
  avgIntervalMinutes: number;
  charsTotal: number;
  avgChars: number;
  medianChars: number;
  shortCount: number;
  repeatCount: number;
  noiseCount: number;
  questionCount: number;
  linkCount: number;
  photoComments: number;
  foldedCount: number;
  likesSum: number;
  withLikes: number;
  maxLikes: number;
  p50Likes: number;
  p90Likes: number;
  zeroLikeRate: number;
  ipDistribution: IpStat[];
  heat: HeatSlot[];
}

// ───────────────────────── 分析结果 ─────────────────────────

export type AnalysisMode = 'chat' | 'event' | 'mixed';

export interface AnalysisTopic {
  entity: string;
  description: string;
  /** 🔥🔥🔥 / 🔥🔥 / 🔥 / 👍 */
  hotness: string;
  sentiment: 'pos' | 'neg' | 'neutral' | 'mixed';
  /** 必须指向真实存在的 commentId，UI 可点击跳转 */
  citations: string[];
}

export interface HotComment {
  commentId: string;
  floor: number;
  why: string;
}

export interface Highlight {
  label: string;
  quote: string;
  commentId: string;
}

export type StanceSide = 'pro' | 'con' | 'mixed';

/** 一条论点：claim + 支撑楼层（sanitize 后是 commentId） */
export interface StancePoint {
  claim: string;
  citations: string[];
}

/** 一方立场：支持 / 反对 / 混合，带粗略占比与论点 */
export interface StanceGroup {
  label: string;
  side: StanceSide;
  /** 0-100；模型没给时由有效引用数推算 */
  share?: number;
  points: StancePoint[];
}

/** 第二次小调用把各方论点归并成观点簇 */
export interface OpinionCluster {
  label: string;
  side: StanceSide;
  summary: string;
  citations: string[];
}

export interface AnalysisResult {
  mode: AnalysisMode;
  headline: string;
  topics: AnalysisTopic[];
  hotComments: HotComment[];
  highlights: Highlight[];
  caveats: string[];
  /** 立场/争议分布：只有事件/混合楼会生成 */
  stances?: StanceGroup[];
  /** 观点聚类：事件/混合楼且开启时，多一次小调用生成 */
  opinionClusters?: OpinionCluster[];
}

/** Map 阶段的单段产出 */
export interface SegmentDigest {
  points: {
    claim: string;
    quotes: string[];
    speakers: string[];
    sentiment: 'pos' | 'neg' | 'neutral' | 'mixed';
    /** 这条结论依据的楼层 commentId（从输入行首的 #楼层 取） */
    evidences: string[];
  }[];
  standouts: { commentId: string; reason: string }[];
  openQuestions: string[];
}

// ───────────────────────── 配置与历史 ─────────────────────────

export type BudgetPreset = 'eco' | 'balanced' | 'deep';

/** 思考档位：off 省钱最快，high 最准最贵 */
export type ThinkingLevel = 'off' | 'low' | 'high';

export interface AnalysisSettings {
  modeDetection: boolean;
  budget: BudgetPreset;
  temperature: number;
  maxTopics: number;
  /** 压缩无意义回复（纯情绪/纯图聚合展示），不删任何数据 */
  compressNoise: boolean;
  maskNicknames: boolean;
  contextWindowOverride: number | null;
  /** 思考档位，默认关闭 */
  thinking: ThinkingLevel;
  /** 是否让模型先做代号/别名归并（娱乐圈缩写问题） */
  resolveAliases: boolean;
  /** 分段并发数：多段 map 阶段同时发几条请求（1 = 串行） */
  mapConcurrency: number;
  /** 单次模型请求的超时（秒）：大模型长输出时可以调大 */
  llmTimeoutSec: number;
  /** 单次输出上限（token）；0 = 按预算自动算 */
  outputTokenCap: number;
  /** 分段大小：small 每段更小（请求更多但每次更快），large 反之 */
  segmentSize: 'small' | 'auto' | 'large';
  /** 立场/争议分布 + 观点聚类（事件楼多花一次小调用；默认开） */
  stanceClustering: boolean;
  /** 追问时一次最多发多少层原文（默认 30，夹在 5–60） */
  followupMaxFloors: number;
  /** 追问总开关（关掉后结果页不显示追问区，也不会有额外调用） */
  followupEnabled: boolean;
  /** 单次分析的花费上限（元）；0 = 不限 */
  maxSpendCny: number;
  /**
   * 自己填的单价（元 / 百万 token）。
   * null = 用内置参考价（本地模型算 0）；两个都填才生效，只填一个不猜。
   */
  priceInputPerM: number | null;
  priceOutputPerM: number | null;
}

/**
 * 一个"存过的供应商端点"。
 *
 * 身份（id）的规则：
 *  - 内置供应商：就是 providerId（deepseek / moonshot …）
 *  - 自定义供应商：`custom:<规范化URL>`，**URL 是唯一区分标准**，昵称只做展示
 *
 * 有了这条记录，切走再切回时模型不会丢成 suggestedModels[0]，
 * 自定义供应商也能加任意多个、各自起名、各自存 key。
 */
export interface ProviderTarget {
  /** 唯一键：内置 = providerId；自定义 = custom:<规范化URL> */
  id: string;
  providerId: string;
  /** 展示昵称；自定义留空时用 host */
  label: string;
  /** 规范化后的 base URL（自定义的身份来源） */
  baseUrl: string;
  /** 这个端点上次选的模型 */
  model: string;
  lastUsedAt: number;
}

/** 一条预设词条（内置预设 / 自定义预设共用） */
export interface SeedEntry {
  canonical: string;
  kind: AliasKind;
  aliases: string[];
  meaning?: string;
  /** 来源说明，方便复核 */
  note?: string;
}

/** 一套可命名的预设词表；按 groupId 绑定后，该组首次打开/分析时自动带入 */
export interface SeedPreset {
  id: string;
  name: string;
  entries: SeedEntry[];
  /** 内置预设不可删改 */
  builtin?: boolean;
  /**
   * 这套预设是从哪个小组的词表「存为预设」存下来的。
   *
   * 预设是快照：源组的词表后来改了不会自动同步。记住来源组，才能在设置页
   * 点「用本组词表更新」重新拍一张快照。内置预设没有来源组。
   */
  sourceGroupId?: string;
  /** 来源组名，只用于展示（组词表删了也还认得它从哪来） */
  sourceGroupName?: string;
}

export interface ConfigV2 {
  schemaVersion: 2;
  providerId: string;
  baseUrl: string;
  model: string;
  protocol: ProtocolKind;
  auth: AuthKind;
  /** keyId → apiKey；自定义供应商的 keyId 是 custom:<规范化URL> */
  keys: Record<string, string>;
  /** 存过的端点（切走再切回不丢模型、多自定义各自独立） */
  targets: ProviderTarget[];
  /** 用户自定义的预设词表（内置那套在代码里，见 BUILTIN_SEED_PRESETS） */
  seedPresets: SeedPreset[];
  /**
   * 小组 → 预设 id 的绑定。
   *
   * 一个小组只认自己绑定的那套预设：音综组绑「音综圈预设」，
   * 乐子组要么绑自己的预设（🐟=虞书欣），要么不绑（保持空表）。
   * 没有绑定就绝不自动灌，避免把别组的叫法带进来。
   */
  groupSeedBindings: Record<string, string>;
  analysis: AnalysisSettings;
  darkMode: boolean;
}

/** 代号对照表：把「同一个人的不同叫法」归到一组 */
export interface AliasGroup {
  /** 最正式/最常见的写法，作为 entity 名 */
  canonical: string;
  /** 其它叫法：拼音缩写、谐音、昵称 */
  aliases: string[];
}

export interface AliasTable {
  groups: AliasGroup[];
}

/** 词典条目来源 */
export type LexiconSource = 'manual' | 'ai' | 'import';
/** confirmed 才参与分析注入；suggested 只是待确认建议 */
export type LexiconStatus = 'confirmed' | 'suggested';
export type LexiconArchived = boolean;

/** person=人；show=节目/赛事/作品；jargon=圈内黑话（只释义，不合并） */
export type AliasKind = 'person' | 'show' | 'jargon';

export interface AliasEntry {
  canonical: string;
  /** jargon 条目用：这个缩写是什么意思 */
  meaning?: string;
  kind: AliasKind;
  aliases: string[];
  source: LexiconSource;
  status: LexiconStatus;
  archived: LexiconArchived;
  /** 注入/命中过多少次 */
  usedIn: number;
  createdAt: number;
  updatedAt: number;
}

/** 还没形成结论的候选词证据：靠"跨帖累计"决定要不要请模型归并 */
export interface PendingTerm {
  term: string;
  count: number;
  /** 出现过这个话题 id 的集合（最多留 10 个） */
  topicIds: string[];
  /**
   * 出现过的原句样本（最多 2 条、每条 ≤60 字）。
   *
   * 之前只存次数，等用户回来审阅时已经没有语境了，只能把「词 + 次数」丢给模型，
   * 归并质量全靠猜。留着原句，AI 归并和手动填写才有依据。
   */
  samples?: string[];
}

export interface GroupLexicon {
  groupId: string;
  groupName: string;
  entries: AliasEntry[];
  /** 候选词的累计证据 */
  pending: Record<string, PendingTerm>;
  /** 预设灌入时间：灌过一次就不再自动补，避免把用户删掉的条目又拉回来 */
  seededAt?: number;
  /** 灌的是哪套预设（预设改动后用于展示/重新载入） */
  seededPreset?: string;
  updatedAt: number;
}

/** 一条已保存的追问 */
export interface HistoryFollowup {
  q: string;
  a: string;
  citations: { floor: number; excerpt: string }[];
  at: number;
}

export interface HistoryEntry {
  schemaVersion: 2;
  topicId: string;
  url: string;
  title: string;
  groupId: string;
  groupName: string;
  analyzedAt: number;
  /** 帖子创建日期（v2 的「📅 帖子 2026-06-15」） */
  postDate?: string;
  /** 用户手动备注（只给自己看，不参与分析） */
  note?: string;
  /** 最近一次手动编辑的时间 */
  editedAt?: number;
  /**
   * 追问记录（最近的在前，最多 20 条）。
   * 追问往往比总结更有价值，刷新后应该还找得到，所以跟历史一起落库。
   */
  followups?: HistoryFollowup[];
  /**
   * 被用户手动隐藏的话题（不是删除）。
   * 之前隐藏是直接 splice 掉，撤销窗口一过就再也找不回来；现在留在历史里可恢复。
   */
  hiddenTopics?: AnalysisTopic[];
  /** 真实楼层数 */
  total: number;
  /** 增量锚点：最后一次分析到的评论 id */
  lastCommentId: string;
  stats: Stats;
  result: AnalysisResult;
  /** 代号对照，增量分析时复用 */
  aliases: AliasTable;
  /** 本楼抽到的候选代号词（供"从历史提取"聚合，可选） */
  candidateTerms?: { term: string; count: number }[];
  /** 高赞 Top5 快照：不存的话从历史回看时这一块会凭空消失 */
  topLiked?: { floor: number; authorName: string; text: string; likes: number }[];
  /** 调用统计：历史回看时页脚别再显示 0 次调用 */
  calls?: number;
  tokens?: { prompt: number; completion: number };
  /** 本次估算花费（元）：单价未知时不写这个字段 */
  costCny?: number;
  /** 分析时的告警（含 JSON 失败原因/原始片段），回看时也要能看到 */
  warnings?: string[];
  /** 引用快照：不存的话历史回看的引用按钮只能显示「引用」 */
  citations?: { id: string; floor: number; authorName: string; text: string }[];
  /** 本次用的端点：label 是昵称（自定义），老记录没有 label 就退回 id */
  provider: { id: string; model: string; label?: string };
}

// ───────────────────────── 进度事件 ─────────────────────────

export type ProgressStage =
  | 'fetch-topic'
  | 'fetch-comments'
  | 'normalize'
  | 'stats'
  | 'aliases'
  | 'lexicon'
  | 'segment'
  | 'map'
  | 'reduce'
  | 'verify'
  | 'done';

export interface ProgressEvent {
  stage: ProgressStage;
  message: string;
  /** 0-100 */
  percent?: number;
  detail?: string;
}

export interface AnalyzeOptions {
  topicId: string;
  url: string;
  previous?: HistoryEntry | null;
  signal?: AbortSignal;
  onProgress?: (e: ProgressEvent) => void;
}
