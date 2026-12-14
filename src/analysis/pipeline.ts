import type {
  AnalysisResult,
  AnalysisSettings,
  ChatMessage,
  Comment,
  HistoryEntry,
  LlmResponse,
  ProgressEvent,
  SegmentDigest,
  StanceGroup,
  OpinionCluster,
  Stats,
  Topic,
} from '../shared/types.js';
import { computeStats } from '../data/stats.js';
import { maskAuthors, normalizeComments } from '../data/normalizer.js';
import type { DoubanClient, AllCommentsOptions } from '../data/douban-client.js';
import { classifyMode } from './mode.js';
import { mergeIncrementalResult, planIncremental } from './incremental.js';
import {
  buildAliasPrompt,
  collectAliasCandidates,
  mergeAliasTables,
  parseAliasTable,
  renderGlossary,
} from './aliases.js';
import {
  accumulateEvidence,
  addSuggestedGroups,
  bumpUsage,
  emptyLexicon,
  prunePending,
  promotedTerms,
  trimPending,
} from '../lexicon/store.js';
import { novelTerms, renderLexiconGlossary, scanLexicon, type LexiconHit } from '../lexicon/scan.js';
import { segmentComments } from './segmenter.js';
import { planBudget, estimateTokens } from '../shared/token-budget.js';
import {
  costOf,
  describeEstimate,
  estimatePlan,
  spendLimitMessage,
  type Price,
} from '../shared/cost.js';
import {
  buildDirectPrompt,
  buildFallbackPrompt,
  buildMapPrompt,
  buildReducePrompt,
  buildRepairPrompt,
  buildStanceClusterPrompt,
  fallbackResult,
} from './prompts.js';
import { describeIssues, extractJson } from '../shared/json-contract.js';
import { RESULT_SCHEMA, MAP_SCHEMA, validateClusters } from './schema.js';
import { validate } from '../shared/json-contract.js';
import { matchQuoteInText } from '../shared/text.js';

// 有些推理模型（天翼 xing4.1 这类）会把"Let me analyze…"写进正文，把 token 全花在
// 思考过程上，JSON 一个字符都没开始。系统提示里已经写了"只输出 JSON"，但模型更听
// 最后一句 —— 所以把这条钉在 user 消息末尾。
const JSON_ONLY_TAIL =
  '\n\n【最后一条】直接输出 JSON 对象本身：第一个字符必须是 {，最后一个字符必须是 }。\n不要写“Let me analyze…”、不要分析过程、不要解释、不要 Markdown。';

export type ChatFn = (req: {
  messages: ChatMessage[];
  temperature: number;
  maxTokens: number;
  label: string;
  thinking?: import('../shared/types.js').ThinkingLevel;
  jsonMode?: boolean;
  signal?: AbortSignal;
  /**
   * 要流式：每收到一段文本回调一次。
   * 不实现它的调用方（批量 / 测试）照旧走一次性返回，行为不变。
   */
  onDelta?: (text: string) => void;
}) => Promise<LlmResponse>;

export interface RunAnalysisOptions {
  topicId: string;
  url: string;
  client: DoubanClient;
  chat: ChatFn;
  settings: AnalysisSettings;
  /** 由调用方从 provider preset 解析出的上下文窗口 */
  contextWindow: number;
  previous?: HistoryEntry | null;
  signal?: AbortSignal;
  onProgress?: (e: ProgressEvent) => void;
  allCommentsOptions?: Omit<AllCommentsOptions, 'onProgress'>;
  /** 取该小组的代号词典；不传则退回"每帖临时归并"的旧行为 */
  lexiconLoader?: (groupId: string, groupName: string) => Promise<import('../shared/types.js').GroupLexicon | null>;
  /** 词典有更新时回写（累计证据 / 新建议 / 命中次数） */
  onLexiconUpdate?: (lexicon: import('../shared/types.js').GroupLexicon) => Promise<void> | void;
  /**
   * 花钱的边界。price 拿不到就不传 —— 那种情况下不显示金额、也不设上限
   * （没有单价就没有"多少钱"这回事，硬设一个 token 上限对用户没意义）。
   */
  spend?: { price: Price; limitCny?: number };
}

export interface CitationRef {
  id: string;
  floor: number;
  authorName: string;
  text: string;
}

export interface RunAnalysisOutput {
  result: AnalysisResult;
  stats: Stats;
  topic: Topic;
  /** 被引用到的楼层快照，供 UI 点击查看原文 */
  citations: CitationRef[];
  /** 代号对照表 */
  aliases: import('../shared/types.js').AliasTable;
  /** 本楼命中的已确认代号 */
  lexiconHits: LexiconHit[];
  /** 更新后的词典（含累计证据与新建议），调用方负责落库 */
  lexicon: import('../shared/types.js').GroupLexicon | null;
  /** 本楼抽到的候选词（存进历史，供"从历史提取"聚合） */
  candidateTerms: { term: string; count: number }[];
  /** 高赞楼层 Top5（v2 的榜，按真实 vote_count 排序） */
  topLiked: { floor: number; authorName: string; text: string; likes: number }[];
  comments: Comment[];
  idSet: Set<string>;
  calls: number;
  tokens: { prompt: number; completion: number };
  /** 本次估算花费（元）；没有单价时为 undefined */
  costCny?: number;
  mode: { mode: AnalysisResult['mode']; reason: string };
  incremental: { isIncremental: boolean; added: number; note: string };
  total: number;
  lastCommentId: string;
  warnings: string[];
}

/**
 * 分析主流程。
 *
 * 与其他实现的区别：
 *  - 抓全量（为了统计正确），但只把"新增楼层"送进模型
 *  - 单段直出、多段 map-reduce，绝不因为字数超限丢楼层
 *  - 所有引用都要能落回真实楼层，落不回的丢掉并记录告警
 */
export async function runAnalysis(opts: RunAnalysisOptions): Promise<RunAnalysisOutput> {
  const { client, chat, settings, previous, signal, onProgress } = opts;
  const warnings: string[] = [];
  let calls = 0;
  /** 因为输出超长而精简重试成功的段数（最后合并成一条提示，不逐段刷屏） */
  const tokens = { prompt: 0, completion: 0 };
  const spend = opts.spend;
  let spentCny = 0;

  /**
   * 发请求之前先算一下"这一发要花多少"，超上限就直接停。
   *
   * 停的方式是抛错而不是静默截断：用户看到的是"上限"和"怎么改"，
   * 而不是一个看起来正常、其实少了几段的总结。
   */
  const guardSpend = (messages: ChatMessage[], maxTokens: number): void => {
    if (!spend) return;
    const promptTokens = messages.reduce((n, m) => n + estimateTokens(m.content), 0) + 24;
    const next = costOf(promptTokens, Math.round(maxTokens * 0.55), spend.price);
    const limit = spend.limitCny ?? 0;
    if (limit > 0 && spentCny + next > limit) {
      throw new Error(spendLimitMessage(spentCny, next, limit, calls));
    }
  };

  const accountSpend = (resp: { usage?: { promptTokens?: number; completionTokens?: number } }, messages: ChatMessage[], maxTokens: number): void => {
    if (!spend) return;
    const promptTokens =
      resp.usage?.promptTokens ?? messages.reduce((n, m) => n + estimateTokens(m.content), 0) + 24;
    const completionTokens = resp.usage?.completionTokens ?? Math.round(maxTokens * 0.55);
    spentCny += costOf(promptTokens, completionTokens, spend.price);
  };

  const emit = (e: ProgressEvent): void => onProgress?.(e);
  const ensureNotAborted = (): void => {
    if (signal?.aborted) throw new Error('已取消');
  };

  const callModel = async (
    messages: ChatMessage[],
    temperature: number,
    maxTokens: number,
    label: string,
    thinking?: import('../shared/types.js').ThinkingLevel,
    jsonMode = false,
  ): Promise<import('../shared/types.js').LlmResponse> => {
    ensureNotAborted();
    guardSpend(messages, maxTokens);
    const resp = await chat({ messages, temperature, maxTokens, label, thinking, jsonMode, signal: opts.signal });
    calls += 1;
    if (resp.usage?.promptTokens) tokens.prompt += resp.usage.promptTokens;
    if (resp.usage?.completionTokens) tokens.completion += resp.usage.completionTokens;
    accountSpend(resp, messages, maxTokens);
    return resp;
  };

  /**
   * 合并阶段专用：能流式就走流式（面板能显示"已生成 N 字"心跳），
   * 调用方没实现 onDelta 就退回普通一次性请求。
   */
  const runChatStream = async (
    messages: ChatMessage[],
    temperature: number,
    maxTokens: number,
    label: string,
    thinking?: import('../shared/types.js').ThinkingLevel,
  ): Promise<string> => {
    ensureNotAborted();
    let streamed = 0;
    let lastEmitAt = 0;
    let emittedOnce = false;
    guardSpend(messages, maxTokens);
    const resp = await chat({
      messages,
      temperature,
      maxTokens,
      label,
      thinking,
      signal: opts.signal,
      onDelta: (text: string) => {
        if (!text) return;
        streamed += text.length;
        const now = Date.now();
        // 首包立即上报，后续流式 token 按 250ms 节流，避免每 token 跨进程广播风暴
        if (!emittedOnce || now - lastEmitAt >= 250) {
          emittedOnce = true;
          lastEmitAt = now;
          emit({
            stage: 'reduce',
            message: `合并中…已生成 ${streamed} 字`,
            percent: 90,
          });
        }
      },
    });
    calls += 1;
    if (resp.usage?.promptTokens) tokens.prompt += resp.usage.promptTokens;
    if (resp.usage?.completionTokens) tokens.completion += resp.usage.completionTokens;
    accountSpend(resp, messages, maxTokens);
    return resp.text;
  };

  const runChat = async (
    messages: ChatMessage[],
    temperature: number,
    maxTokens: number,
    label: string,
    thinking?: import('../shared/types.js').ThinkingLevel,
  ): Promise<string> => (await callModel(messages, temperature, maxTokens, label, thinking)).text;

  // 1. 话题元信息
  emit({ stage: 'fetch-topic', message: '读取话题信息…', percent: 4 });
  const topic = await client.getTopic(opts.topicId);
  ensureNotAborted();

  // 2. 评论（全量拉取是为了统计准确；省 token 靠的是后面只送新增段落）
  emit({ stage: 'fetch-comments', message: '抓取楼层…', percent: 10 });
  const fetched = await client.allComments(opts.topicId, {
    ...opts.allCommentsOptions,
    signal,
    onProgress: (loaded, total, page) =>
      emit({
        stage: 'fetch-comments',
        message: `抓取楼层 ${loaded}/${total || '?'}（第 ${page} 页）`,
        percent: 10 + Math.min(30, (loaded / Math.max(1, total)) * 30),
      }),
  });

  if (fetched.comments.length === 0) {
    // 没楼层就别假装成功：以前这里返回空结果，会被存成历史并计入批量"成功"，
    // 用户看到的就是「0 层 · 0 个话题 / 没有足够内容可供分析」。
    throw new Error(
      '豆瓣没有返回任何可读楼层（可能已被关闭、被折叠或需要登录），这一帖无法分析',
    );
  }

  // 3. 归一化 + 可选脱敏
  emit({ stage: 'normalize', message: '规范化楼层…', percent: 42 });
  let comments = normalizeComments(fetched.comments);
  let title = topic.title;
  if (settings.maskNicknames) {
    const masked = maskAuthors(comments, title);
    comments = masked.comments;
    title = masked.title;
  }
  const maskedTopic: Topic = { ...topic, title };
  ensureNotAborted();

  const stats = computeStats(maskedTopic, comments, fetched.total);

  // 4. 判别 + 预算
  emit({ stage: 'stats', message: '统计完成，准备分段…', percent: 48 });
  const decision = settings.modeDetection
    ? classifyMode(maskedTopic, stats)
    : { mode: 'mixed' as const, reason: '已关闭自动判别' };
  const budget = planBudget(opts.contextWindow, settings.budget, settings.maxTopics, {
    outputTokenCap: settings.outputTokenCap,
    segmentSize: settings.segmentSize,
  });

  // 5. 代号：优先用组级词典（零成本扫描），没有词典才退回每帖临时归并
  let aliases = previous?.aliases ?? { groups: [] };
  let glossary = '';
  let lexiconHits: LexiconHit[] = [];
  let lexicon: import('../shared/types.js').GroupLexicon | null = null;
  let candidateTerms: { term: string; count: number }[] = [];
  /** 所有分段 digest 的原始论点（跨分支共享，供立场聚类用） */
  const digestedPoints: { claim: string; sentiment: string; evidences: string[] }[] = [];

  if (opts.lexiconLoader) {
    emit({ stage: 'lexicon', message: '查本组代号词典…', percent: 49 });
    lexicon = await opts.lexiconLoader(maskedTopic.groupId, maskedTopic.groupName);
    lexicon ??= emptyLexicon(maskedTopic.groupId, maskedTopic.groupName);

    lexiconHits = scanLexicon(lexicon, comments);
    glossary = renderLexiconGlossary(lexiconHits);
    if (lexiconHits.length > 0) {
      emit({
        stage: 'lexicon',
        message: `命中 ${lexiconHits.length} 个已确认代号`,
        percent: 50,
      });
    }

    // 证据累计：把词典里没有的高频词记下来，跨帖够格了才请模型
    if (settings.resolveAliases) {
      const candidates = collectAliasCandidates(
        comments,
        stats.ipDistribution.map((i) => i.location),
      );
      const novel = novelTerms(candidates, lexicon, 2);
      candidateTerms = novel.map((n) => ({ term: n.term, count: n.count }));
      lexicon = trimPending(
        accumulateEvidence(
          lexicon,
          novel.map((n) => ({
            term: n.term,
            count: n.count,
            topicId: opts.topicId,
            samples: n.samples,
          })),
        ),
      );

      const promoted = promotedTerms(lexicon);
      if (promoted.length >= 2) {
        emit({ stage: 'aliases', message: `有 ${promoted.length} 个跨帖高频代号待归并…`, percent: 51 });
        try {
          const prompt = buildAliasPrompt(
            promoted.map((p) => ({ term: p.term, count: p.count, samples: p.samples ?? [] })),
            maskedTopic.title,
          );
          const raw = await runChat(
            [
              { role: 'system', content: prompt.system },
              { role: 'user', content: prompt.user },
            ],
            0.1,
            900,
            '代号对照',
            'off',
          );
          const evidence = Object.fromEntries(
            promoted.map((p) => [p.term, { count: p.count, topicIds: p.topicIds }]),
          );
          const parsed = parseAliasTable(extractJson(raw), new Set(promoted.map((p) => p.term)));
          if (parsed) {
            lexicon = addSuggestedGroups(lexicon, parsed.groups, evidence);
          }
        } catch (err) {
          warnings.push(`代号归并失败（${err instanceof Error ? err.message : String(err)}），继续分析`);
        }
      }
    }

    lexicon = prunePending(bumpUsage(lexicon, lexiconHits.map((h) => h.canonical)));
    // 让 UI 也能看到"本楼命中/新增"的对照
    aliases = mergeAliasTables(aliases, {
      groups: lexiconHits
        .map((h) => ({ canonical: h.canonical, aliases: h.matched.filter((m) => m !== h.canonical) }))
        .filter((g) => g.aliases.length > 0),
    });
  } else if (settings.resolveAliases && comments.length >= 30) {
    emit({ stage: 'aliases', message: '识别楼里的代号与缩写…', percent: 50 });
    const candidates = collectAliasCandidates(
      comments,
      stats.ipDistribution.map((i) => i.location),
    );
    if (candidates.length >= 5) {
      try {
        const prompt = buildAliasPrompt(candidates, maskedTopic.title);
        const raw = await runChat(
          [
            { role: 'system', content: prompt.system },
            { role: 'user', content: prompt.user },
          ],
          0.1,
          900,
          '代号对照',
          'off',
        );
        const parsed = parseAliasTable(
          extractJson(raw),
          new Set(candidates.map((c) => c.term)),
        );
        if (parsed) aliases = mergeAliasTables(aliases, parsed);
        if (!parsed) warnings.push('代号对照返回结果不可用，已跳过');
      } catch (err) {
        warnings.push(`代号识别失败（${err instanceof Error ? err.message : String(err)}），继续分析`);
      }
    }
    glossary = renderGlossary(aliases);
  }

  // 6. 增量
  const plan = planIncremental(comments, previous?.total ?? 0, previous?.lastCommentId ?? null);
  if (plan.isIncremental) {
    emit({
      stage: 'segment',
      message: `检测到新增 ${plan.added} 层，只分析新增部分`,
      percent: 52,
    });
  }

  const idSet = new Set(comments.map((c) => c.id));
  const target = plan.target;
  const segments = segmentComments(target, budget.segmentBudget);

  // 真正开跑之前先把"大概要花多少"报给用户：此刻分段已定，是唯一能算准的时点
  if (spend) {
    const perSegmentText = segments.map((seg) => seg.comments.reduce((n, c) => n + estimateTokens(c.text), 0));
    const est = estimatePlan(perSegmentText, segments.length, budget, spend.price);
    emit({ stage: 'map', message: describeEstimate(est, spend.limitCny), percent: 52 });
  }


  const COMPACT_HINT =
    '\n\n【输出要求】这次请精简：topics 最多 6 条，每条 description ≤ 40 字；hotComments/highlights 各最多 3 条；总输出不超过 1200 字。必须是一个完整、可被 JSON.parse 解析的 JSON 对象，不要 Markdown 代码块。';


  /**
   * 能不能用：不再要求"完全符合 schema"。
   * 模型经常只是某个字段超长（description 写了 300 字），
   * 以前会直接判失败 → 修复 → 还失败 → 降级成纯文本。
   * 现在只要能 coerce 出可用内容就收下，格式问题记一条 warning。
   */
  /** 模型常把结果包一层（数组 / {result:{...}} / {analysis:{...}}），这里拆开 */
  const unwrapShape = (value: unknown, isDigest: boolean): unknown => {
    const looksRight = (v: unknown): boolean => {
      if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
      const o = v as Record<string, unknown>;
      return isDigest ? Array.isArray(o['points']) : Array.isArray(o['topics']) || typeof o['headline'] === 'string';
    };
    if (Array.isArray(value)) {
      // 有的模型直接返回「话题数组」，没有外层对象
      const looksLikeTopic = (x: unknown): boolean => {
        if (!x || typeof x !== 'object' || Array.isArray(x)) return false;
        const o = x as Record<string, unknown>;
        return typeof o['entity'] === 'string' && typeof o['description'] === 'string';
      };
      if (!isDigest && value.length > 0 && value.every(looksLikeTopic)) {
        return { headline: '', topics: value };
      }
      const firstObj = value.find((x) => x && typeof x === 'object' && !Array.isArray(x));
      if (firstObj) return firstObj;
      return value;
    }
    if (!value || typeof value !== 'object') return value;
    const obj = value as Record<string, unknown>;
    for (const key of ['result', 'analysis', 'data', 'output', 'response']) {
      if (looksRight(obj[key])) return obj[key];
    }
    const keys = Object.keys(obj);
    if (keys.length === 1) {
      const only = obj[keys[0] as string];
      if (looksRight(only)) return only;
    }
    return value;
  };

  const acceptable = (value: unknown, isDigest: boolean): boolean => {
    if (isDigest) {
      const digest = coerceDigest(value);
      return Boolean(digest && digest.points.length > 0);
    }
    const result = coerceResult(value, decision.mode);
    if (result.topics.length > 0) return true;
    return result.headline.trim().length >= 4;
  };

  const takeIt = (
    value: unknown,
    label: string,
    isDigest: boolean,
    sink: string[] = warnings,
  ): unknown | null => {
    if (value === null) return null;
    const issues = validate(value, isDigest ? MAP_SCHEMA : RESULT_SCHEMA);
    if (issues.length === 0) return value;
    if (acceptable(value, isDigest)) {
      sink.push(`${label} 有 ${issues.length} 处格式偏差（已自动容错使用）`);
      return value;
    }
    return null;
  };

  const askJson = async (
    system: string,
    user: string,
    label: string,
    isDigest: boolean,
    maxTokens: number,
    sink: string[] = warnings,
  ): Promise<unknown | null> => {
    const userFinal = user + JSON_ONLY_TAIL;
    const messages: ChatMessage[] = [
      { role: 'system', content: system },
      { role: 'user', content: userFinal },
    ];
    let resp: import('../shared/types.js').LlmResponse;
    try {
      resp = await callModel(messages, settings.temperature, maxTokens, label, settings.thinking, true);
    } catch (err) {
      throw new Error(`${label}：${err instanceof Error ? err.message : String(err)}`);
    }
    const raw = resp.text;
    const truncated = resp.finishReason === 'length';

    // 正文不是 JSON 时，很多推理模型会把 JSON 放进 reasoning_content
    let parsed = extractJson(raw);
    if (parsed === null && resp.reasoning) parsed = extractJson(resp.reasoning);
    parsed = unwrapShape(parsed, isDigest);

    // 被 max_tokens 截断：先重发一次精简版（内容更完整），再考虑用补全的残片
    if (truncated) {
      const bigger = Math.min(8_192, Math.max(maxTokens * 2, maxTokens + 2_048));
      const retryThinking = settings.thinking === 'high' ? 'low' : settings.thinking;
      let retry: import('../shared/types.js').LlmResponse;
      try {
        retry = await callModel(
          [
            { role: 'system', content: system },
            { role: 'user', content: userFinal + COMPACT_HINT },
          ],
          Math.min(settings.temperature, 0.2),
          bigger,
          `${label}·精简重试`,
          retryThinking,
          true,
        );
      } catch (err) {
        throw new Error(`${label}·精简重试：${err instanceof Error ? err.message : String(err)}`);
      }
      let retryParsed = extractJson(retry.text);
      if (retryParsed === null && retry.reasoning) retryParsed = extractJson(retry.reasoning);
      retryParsed = unwrapShape(retryParsed, isDigest);
      const retryAccepted = takeIt(retryParsed, label, isDigest, sink);
      if (retryAccepted !== null) {
        return retryAccepted;
      }
      // 精简重试也不行：至少用抢救出来的残片，好过整段丢弃
      const salvaged = takeIt(parsed, label, isDigest, sink);
      if (salvaged !== null) {
        sink.push(`${label} 输出被截断，已用抢救出的部分内容`);
        return salvaged;
      }
    } else {
      const accepted = takeIt(parsed, label, isDigest, sink);
      if (accepted !== null) return accepted;
    }

    const issuesText =
      parsed === null
        ? '输出不是合法 JSON'
        : describeIssues(validate(parsed, isDigest ? MAP_SCHEMA : RESULT_SCHEMA));
    // 注意：失败提示要等所有恢复手段都失败才记 —— 修复成功时不该在结果页
    // 留下一条"未返回可解析 JSON"，那会让用户以为这段丢了。
    const repaired = await tryRepair(raw, issuesText, isDigest, runChat, settings, maxTokens);
    const repairedAccepted = takeIt(repaired, label, isDigest, sink);
    if (repairedAccepted !== null) return repairedAccepted;
    sink.push(
      `${label} ${parsed === null ? '未返回可解析 JSON' : '内容不可用'}（finish=${
        resp.finishReason ?? '未知'
      }，${raw.length} 字）：${raw.replace(/\s+/g, ' ').slice(0, 80)}…`,
    );
    return null;
  };

  // 6. 分析
  let result: AnalysisResult;

  if (segments.length === 1) {
    emit({ stage: 'reduce', message: '一次性分析中…', percent: 60 });
    const prompt = buildDirectPrompt({
      topic: maskedTopic,
      stats,
      comments: segments[0]?.comments ?? [],
      mode: decision.mode,
      maxTopics: settings.maxTopics,
      glossary,
      compressNoise: settings.compressNoise,
    });
    const parsed = await askJson(prompt.system, prompt.user, '分析', false, budget.maxOutputTokens);
    result = parsed ? coerceResult(parsed, decision.mode) : await degrade(maskedTopic, stats, runChat, budget.maxOutputTokens, warnings);
  } else {
    // ── 分段并发 ──
    // 每段独立、只依赖自己的楼层，天然可以同时跑；按 index 回填，
    // 合并阶段拿到的仍是原来的楼层顺序（不是完成顺序）。
    const digests: SegmentDigest[] = [];
    const slots: (SegmentDigest | null)[] = new Array(segments.length).fill(null);
    const concurrency = Math.max(
      1,
      Math.min(segments.length, Math.floor(settings.mapConcurrency || 1)),
    );
    let nextIndex = 0;
    let finished = 0;
    emit({
      stage: 'map',
      message: `分 ${segments.length} 段并发分析（同时 ${concurrency} 段）…`,
      percent: 55,
    });
    const mapTokens = Math.min(
      budget.maxOutputTokens,
      Math.max(1200, Math.floor(budget.maxOutputTokens * 0.55)),
    );

    const runSegment = async (
      comments: Comment[],
      label: string,
      segmentIndex: number,
      sink: string[],
    ): Promise<SegmentDigest | null> => {
      const prompt = buildMapPrompt({
        topic: maskedTopic,
        stats,
        comments,
        segmentIndex,
        segmentCount: segments.length,
        mode: decision.mode,
        glossary,
        compressNoise: settings.compressNoise,
      });
      const parsed = await askJson(prompt.system, prompt.user, label, true, mapTokens, sink);
      return parsed ? coerceDigest(parsed) : null;
    };

    const safeRunSegment = async (
      comments: Comment[],
      label: string,
      segmentIndex: number,
      sink: string[],
    ): Promise<SegmentDigest | null> => {
      try {
        return await runSegment(comments, label, segmentIndex, sink);
      } catch (err) {
        if (signal?.aborted) throw err;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg) sink.push(msg);
        return null;
      }
    };

    const mergeDigests = (parts: SegmentDigest[]): SegmentDigest => ({
      points: parts.flatMap((p) => p.points).slice(0, 12),
      standouts: parts.flatMap((p) => p.standouts).slice(0, 8),
      openQuestions: [...new Set(parts.flatMap((p) => p.openQuestions))].slice(0, 8),
    });

    const summarizeFailReason = (sinks: string[][]): string => {
      const last = sinks.flat().filter(Boolean).pop();
      if (!last) return '模型输出超长或不是 JSON';
      return last.length > 140 ? `${last.slice(0, 140)}…` : last;
    };

    const worker = async (): Promise<void> => {
      for (;;) {
        const i = nextIndex;
        nextIndex += 1;
        if (i >= segments.length) return;
        const segment = segments[i];
        if (!segment) return;
        ensureNotAborted();
        const n = segment.index + 1;
        const sink: string[] = [];
        let digest = await safeRunSegment(segment.comments, `段 ${n}`, segment.index, sink);
        if (digest) {
          // 首轮成功：保留它自己的格式提示（如果有）
          warnings.push(...sink);
        } else if (segment.comments.length >= 8) {
          // 推理模型把 token 写进"Let me analyze…"时，重发一次也未必能收住。
          // 拆成两半再跑：输入减半，输出也跟着短，通常就能完整收尾。
          const mid = Math.ceil(segment.comments.length / 2);
          const halves = [segment.comments.slice(0, mid), segment.comments.slice(mid)];
          const partSinks = halves.map(() => [] as string[]);
          const parts = (
            await Promise.all(
              halves.map((comments, j) =>
                safeRunSegment(comments, `段 ${n}-${j + 1}`, segment.index, partSinks[j] as string[]),
              ),
            )
          ).filter((x): x is SegmentDigest => x !== null);
          if (parts.length > 0) {
            digest = mergeDigests(parts);
            if (parts.length < halves.length) {
              warnings.push(`第 ${n} 段拆成两半重试，只恢复了 ${parts.length}/2 份内容`);
            }
          } else {
            warnings.push(`第 ${n} 段未能产出结构化结果（${summarizeFailReason([sink, ...partSinks])}），已跳过`);
          }
        } else {
          warnings.push(`第 ${n} 段未能产出结构化结果（${summarizeFailReason([sink])}），已跳过`);
        }
        if (digest) slots[i] = digest;
        finished += 1;
        emit({
          stage: 'map',
          message: `已完成 ${finished}/${segments.length} 段（同时 ${concurrency} 段）`,
          percent: 55 + Math.round((finished / segments.length) * 25),
        });
      }
    };
    await Promise.all(
      Array.from({ length: concurrency }, () => worker()),
    );
    for (const slot of slots) {
      if (slot) {
        digests.push(slot);
        // 原始论点另存一份：立场聚类用它比用 reduce 后的摘要更准
        digestedPoints.push(...slot.points);
      }
    }

    if (digests.length === 0) {
      emit({ stage: 'reduce', message: '分段失败，尝试整体分析…', percent: 82 });
      result = await degrade(maskedTopic, stats, runChat, budget.maxOutputTokens, warnings);
    } else {
      emit({ stage: 'reduce', message: '合并各段结论…', percent: 84 });
      const prompt = buildReducePrompt({
        topic: maskedTopic,
        stats,
        digests,
        mode: decision.mode,
        maxTopics: settings.maxTopics,
        glossary,
        previous: previous
          ? {
              aiSummary: previous.result.headline,
              topicNames: previous.result.topics.map((t) => t.entity),
              total: previous.total,
            }
          : null,
      });
      // 合并是唯一的长输出：这里走流式，用户能看到"正在生成"
      let mergedText: string;
      try {
        mergedText = await runChatStream(
          [
            { role: 'system', content: prompt.system },
            { role: 'user', content: prompt.user + JSON_ONLY_TAIL },
          ],
          settings.temperature,
          budget.maxOutputTokens,
          '合并',
        );
      } catch (err) {
        warnings.push(
          `合并阶段流式失败（${err instanceof Error ? err.message : String(err)}），改用普通请求重试`,
        );
        mergedText = await runChat(
          [
            { role: 'system', content: prompt.system },
            { role: 'user', content: prompt.user + JSON_ONLY_TAIL },
          ],
          settings.temperature,
          budget.maxOutputTokens,
          '合并',
        );
      }
      const parsed = extractJson(mergedText);
      result = parsed
        ? coerceResult(parsed, decision.mode)
        : await degrade(maskedTopic, stats, runChat, budget.maxOutputTokens, warnings);
    }
  }

  // 7. 收尾：模式、引用、热评、名场面
  emit({ stage: 'verify', message: '校验引用…', percent: 94 });
  result = sanitizeResult(result, comments, idSet, decision.mode, settings.maxTopics, warnings);
  // 立场聚类：只在事件/混合楼、有 ≥2 方立场时触发一次小调用；失败只降级
  if (
    settings.stanceClustering !== false &&
    decision.mode !== 'chat' &&
    (result.stances?.length ?? 0) >= 2
  ) {
    const clusters = await clusterStances(
      result.stances ?? [],
      maskedTopic.title,
      runChat,
      comments,
      idSet,
      warnings,
      digestedPoints,
    );
    if (clusters && clusters.length > 0) result = { ...result, opinionClusters: clusters };
  }

  /**
   * 增量结果必须**叠加**在旧结论上，而不是替换。
   *
   * 增量只把新楼层送进模型，模型给出的只是这几层的结论；直接覆盖历史就把
   * 原来几百层的分析丢掉了（用户实测到的就是这个）。这里按权重合并：
   * 旧结论作底稿，新话题/新引证/新热评增量叠加。
   */
  if (plan.isIncremental && previous?.result) {
    const merged = mergeIncrementalResult(
      previous.result as unknown as Parameters<typeof mergeIncrementalResult>[0],
      result as unknown as Parameters<typeof mergeIncrementalResult>[1],
      { added: plan.added, previousTotal: previous.total ?? 0, maxTopics: settings.maxTopics },
    );
    result = { ...result, ...(merged as unknown as Partial<typeof result>) } as typeof result;
  }

  const topLiked = [...comments]
    .filter((c) => c.likes > 0)
    .sort((a, b) => b.likes - a.likes)
    .slice(0, 5)
    .map((c) => ({ floor: c.floor, authorName: c.authorName, text: c.text, likes: c.likes }));

  return {
    result,
    topLiked,
    citations: collectCitations(result, comments),
    aliases,
    lexiconHits,
    lexicon,
    candidateTerms,
    stats,
    topic: maskedTopic,
    comments,
    idSet,
    calls,
    tokens,
    ...(spend ? { costCny: spentCny } : {}),
    mode: decision,
    incremental: { isIncremental: plan.isIncremental, added: plan.added, note: plan.note },
    total: comments.length,
    lastCommentId: comments[comments.length - 1]?.id ?? '',
    warnings,
  };
}

// ───────────────────────── 内部工具 ─────────────────────────

/** 收集所有被引用到的楼层，UI 用它做"点开看原文 + 跳页" */
export function collectCitations(result: AnalysisResult, comments: Comment[]): CitationRef[] {
  const byId = new Map(comments.map((c) => [c.id, c]));
  const ids = new Set<string>();
  for (const t of result.topics) for (const id of t.citations) ids.add(id);
  for (const h of result.hotComments) ids.add(h.commentId);
  for (const h of result.highlights) ids.add(h.commentId);
  for (const s of result.stances ?? []) for (const p of s.points) for (const id of p.citations) ids.add(id);
  for (const c of result.opinionClusters ?? []) for (const id of c.citations) ids.add(id);

  const out: CitationRef[] = [];
  for (const id of ids) {
    const c = byId.get(id);
    if (!c) continue;
    out.push({ id, floor: c.floor, authorName: c.authorName, text: c.text });
  }
  out.sort((a, b) => a.floor - b.floor);
  return out;
}

/**
 * 第二次小调用：把各方立场里的论点归并成观点簇。
 *
 * 失败只降级（写一条 warning），绝不能影响主结果——立场分布本身还能用。
 */
async function clusterStances(
  stances: StanceGroup[],
  title: string,
  runChat: RunChatFn,
  comments: Comment[],
  idSet: Set<string>,
  warnings: string[],
  rawPoints?: { claim: string; sentiment: string; evidences: string[] }[],
): Promise<OpinionCluster[] | null> {
  try {
    const prompt = buildStanceClusterPrompt(stances, title, rawPoints);
    const raw = await runChat(
      [
        { role: 'system', content: prompt.system },
        { role: 'user', content: prompt.user },
      ],
      0.1,
      700,
      '立场聚类',
    );
    const parsed = extractJson(raw);
    if (parsed === null) {
      warnings.push('观点聚类返回不可解析，已跳过（立场分布仍然可用）');
      return null;
    }
    if (validateClusters(parsed).length > 0) {
      warnings.push('观点聚类返回格式不对，已跳过（立场分布仍然可用）');
      return null;
    }
    const resolveRef = makeRefResolver(comments, idSet);
    const rawClusters = (parsed as { clusters?: unknown[] }).clusters ?? [];
    const clusters: OpinionCluster[] = [];
    let dropped = 0;
    for (const item of rawClusters) {
      const c = item as Record<string, unknown>;
      const label = typeof c['label'] === 'string' ? c['label'].trim() : '';
      const summary = typeof c['summary'] === 'string' ? c['summary'].trim() : '';
      if (!label || !summary) {
        dropped += 1;
        continue;
      }
      const sideRaw = String(c['side'] ?? 'mixed');
      const side = (['pro', 'con', 'mixed'] as const).includes(sideRaw as 'pro' | 'con' | 'mixed')
        ? (sideRaw as 'pro' | 'con' | 'mixed')
        : 'mixed';
      const citations = [
        ...new Set(
          (Array.isArray(c['citations']) ? c['citations'] : [])
            .map((r) => resolveRef(String(r)))
            .filter((x): x is string => Boolean(x)),
        ),
      ];
      if (citations.length === 0) {
        dropped += 1;
        continue;
      }
      clusters.push({ label, side, summary, citations });
    }
    if (dropped > 0) warnings.push(`${dropped} 个观点簇没有可验证楼层，已丢弃`);
    return clusters;
  } catch (err) {
    warnings.push(
      `观点聚类失败（${err instanceof Error ? err.message : String(err)}），已跳过（立场分布仍然可用）`,
    );
    return null;
  }
}

type RunChatFn = (
  messages: ChatMessage[],
  temperature: number,
  maxTokens: number,
  label: string,
) => Promise<string>;

async function tryRepair(
  raw: string,
  errors: string,
  isDigest: boolean,
  runChat: RunChatFn,
  settings: AnalysisSettings,
  maxTokens: number,
): Promise<unknown | null> {
  try {
    const prompt = buildRepairPrompt(raw, errors, isDigest);
    const repaired = await runChat(
      [
        { role: 'system', content: prompt.system },
        { role: 'user', content: prompt.user + JSON_ONLY_TAIL },
      ],
      Math.min(settings.temperature, 0.2),
      maxTokens,
      '修复 JSON',
    );
    const parsed = extractJson(repaired);
    if (parsed === null) return null;
    const issues = validate(parsed, isDigest ? MAP_SCHEMA : RESULT_SCHEMA);
    return issues.length === 0 ? parsed : null;
  } catch {
    return null;
  }
}

async function degrade(
  topic: Topic,
  stats: Stats,
  runChat: RunChatFn,
  maxTokens: number,
  warnings: string[],
): Promise<AnalysisResult> {
  try {
    const prompt = buildFallbackPrompt(topic, stats);
    const text = await runChat(
      [
        { role: 'system', content: prompt.system },
        { role: 'user', content: prompt.user },
      ],
      0.4,
      Math.min(maxTokens, 800),
      '兜底摘要',
    );
    const fb = fallbackResult(text);
    if (fb.headline.trim().length < 4 || fb.headline === '分析未完成') {
      throw new Error('模型返回了空摘要（结构化输出和纯文本都不可用）');
    }
    warnings.push('结构化输出失败，已降级为纯文本摘要');
    return fb;
  } catch (err) {
    warnings.push('兜底摘要也失败');
    throw new Error(
      `模型调用失败（兜底摘要也没成功）：${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

function coerceDigest(value: unknown): SegmentDigest | null {
  const obj = value as Record<string, unknown> | null;
  if (!obj) return null;
  const points = Array.isArray(obj['points']) ? obj['points'] : [];
  const normalized = points
    .map((p) => {
      const o = p as Record<string, unknown>;
      const claim = typeof o['claim'] === 'string' ? o['claim'] : '';
      if (!claim) return null;
      const sentimentRaw = String(o['sentiment'] ?? 'neutral');
      const sentiment = (['pos', 'neg', 'neutral', 'mixed'] as const).includes(
        sentimentRaw as 'pos' | 'neg' | 'neutral' | 'mixed',
      )
        ? (sentimentRaw as 'pos' | 'neg' | 'neutral' | 'mixed')
        : 'neutral';
      const evidences = (Array.isArray(o['evidences']) ? o['evidences'] : [])
        .map((v) => String(v).replace(/[^0-9]/g, ''))
        .filter(Boolean)
        .slice(0, 12);
      return {
        claim,
        quotes: Array.isArray(o['quotes']) ? o['quotes'].map(String) : [],
        speakers: Array.isArray(o['speakers']) ? o['speakers'].map(String) : [],
        sentiment,
        evidences,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const standouts = (Array.isArray(obj['standouts']) ? obj['standouts'] : [])
    .map((s) => {
      const o = s as Record<string, unknown>;
      const commentId = typeof o['commentId'] === 'string' ? o['commentId'] : '';
      if (!commentId) return null;
      return { commentId, reason: typeof o['reason'] === 'string' ? o['reason'] : '' };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const openQuestions = (Array.isArray(obj['openQuestions']) ? obj['openQuestions'] : []).map(String);
  if (normalized.length === 0) return null;
  return { points: normalized, standouts, openQuestions };
}

function coerceResult(value: unknown, decidedMode: AnalysisResult['mode']): AnalysisResult {
  const obj = (value ?? {}) as Record<string, unknown>;
  const topics = (Array.isArray(obj['topics']) ? obj['topics'] : [])
    .map((t) => {
      const o = t as Record<string, unknown>;
      const entity = typeof o['entity'] === 'string' ? o['entity'] : '';
      const description = typeof o['description'] === 'string' ? o['description'] : '';
      if (!entity || !description) return null;
      const sentimentRaw = String(o['sentiment'] ?? 'neutral');
      const sentiment = (['pos', 'neg', 'neutral', 'mixed'] as const).includes(
        sentimentRaw as 'pos' | 'neg' | 'neutral' | 'mixed',
      )
        ? (sentimentRaw as 'pos' | 'neg' | 'neutral' | 'mixed')
        : 'neutral';
      return {
        entity,
        description,
        hotness: typeof o['hotness'] === 'string' ? o['hotness'] : '🔥',
        sentiment,
        citations: Array.isArray(o['citations']) ? o['citations'].map(String) : [],
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return {
    mode: decidedMode,
    headline: typeof obj['headline'] === 'string' ? obj['headline'] : '',
    topics,
    hotComments: (Array.isArray(obj['hotComments']) ? obj['hotComments'] : [])
      .map((h) => {
        const o = h as Record<string, unknown>;
        const commentId = typeof o['commentId'] === 'string' ? o['commentId'] : '';
        if (!commentId) return null;
        return { commentId, floor: 0, why: typeof o['why'] === 'string' ? o['why'] : '' };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null),
    highlights: (Array.isArray(obj['highlights']) ? obj['highlights'] : [])
      .map((h) => {
        const o = h as Record<string, unknown>;
        const quote = typeof o['quote'] === 'string' ? o['quote'] : '';
        const commentId = typeof o['commentId'] === 'string' ? o['commentId'] : '';
        if (!quote || !commentId) return null;
        return { label: typeof o['label'] === 'string' ? o['label'] : '金句', quote, commentId };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null),
    caveats: (Array.isArray(obj['caveats']) ? obj['caveats'] : []).map(String),
    stances: (Array.isArray(obj['stances']) ? obj['stances'] : [])
      .map((s) => {
        const o = s as Record<string, unknown>;
        const label = typeof o['label'] === 'string' ? o['label'].trim() : '';
        if (!label) return null;
        const sideRaw = String(o['side'] ?? 'mixed');
        const side = (['pro', 'con', 'mixed'] as const).includes(sideRaw as 'pro' | 'con' | 'mixed')
          ? (sideRaw as 'pro' | 'con' | 'mixed')
          : 'mixed';
        const points = (Array.isArray(o['points']) ? o['points'] : [])
          .map((p) => {
            const po = p as Record<string, unknown>;
            const claim = typeof po['claim'] === 'string' ? po['claim'].trim() : '';
            if (!claim) return null;
            return {
              claim,
              citations: Array.isArray(po['citations']) ? po['citations'].map(String) : [],
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);
        const shareRaw = Number(o['share']);
        return {
          label,
          side,
          ...(Number.isFinite(shareRaw) ? { share: shareRaw } : {}),
          points,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null),
  };
}

/** 引用解析：模型看到的是 #楼层，填的字符串可能是 id / 楼层 / "1072,1083" */
function makeRefResolver(
  comments: Comment[],
  idSet: Set<string>,
): (raw: string) => string | null {
  const floorToId = new Map(comments.map((c) => [String(c.floor), c.id]));
  return (raw: string): string | null => {
    const text = String(raw ?? '').trim();
    if (!text) return null;
    if (idSet.has(text)) return text;
    const parts = text.match(/\d+/g) ?? [];
    for (const digits of parts) {
      if (idSet.has(digits)) return digits;
      const byFloor = floorToId.get(digits);
      if (byFloor) return byFloor;
    }
    return null;
  };
}

/** 引用校验：不存在的 id 一律丢掉；名场面还要求 quote 是原文子串 */
function sanitizeResult(
  result: AnalysisResult,
  comments: Comment[],
  idSet: Set<string>,
  mode: AnalysisResult['mode'],
  maxTopics: number,
  warnings: string[],
): AnalysisResult {
  const byId = new Map(comments.map((c) => [c.id, c]));
  // 模型看到的是 #楼层，所以它填的"引用"往往是楼层号；这里统一换成 commentId
  const resolveRef = makeRefResolver(comments, idSet);
  let uncited = 0;

  const topics = result.topics.slice(0, maxTopics).map((t) => {
    const citations = [
      ...new Set(
        t.citations
          .map((id) => resolveRef(id))
          .filter((x): x is string => Boolean(x)),
      ),
    ];
    if (citations.length === 0) uncited += 1;
    return { ...t, citations };
  });
  // 不写"没有可验证引用"这种像失败一样的提示：话题内容仍然保留，
  // 只是少一个跳转按钮，降级成一条普通说明。
  if (uncited > 0) warnings.push(`${uncited} 个话题未标注可跳转楼层（内容保留）`);

  const hotComments = result.hotComments
    .map((h) => {
      const id = resolveRef(h.commentId);
      const c = id ? byId.get(id) : undefined;
      if (!id || !c) return null;
      return { ...h, commentId: id, floor: c.floor };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
  const droppedHot = result.hotComments.length - hotComments.length;
  if (droppedHot > 0) warnings.push(`${droppedHot} 条热评指向了不存在的楼层，已丢弃`);

  const highlights = result.highlights
    .map((h) => {
      const id = resolveRef(h.commentId);
      const c = id ? byId.get(id) : undefined;
      if (!id || !c) return null;
      const quote = matchQuoteInText(h.quote, c.text);
      if (!quote) return null;
      // 回填成原文里的真实片段：模型可能改了标点/空格，展示的必须是原文
      return { ...h, quote, commentId: id };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
  const droppedHighlights = result.highlights.length - highlights.length;
  if (droppedHighlights > 0) warnings.push(`${droppedHighlights} 处"名场面"引文与原文不符，已丢弃`);

  // 立场：论点必须指到真实楼层；没有楼层的论点直接丢（编造的论据比缺失更糟）
  const rawStances = result.stances ?? [];
  const stances = rawStances
    .slice(0, 6)
    .map((s) => ({
      ...s,
      points: s.points
        .slice(0, 8)
        .map((p) => ({
          claim: p.claim,
          citations: [
            ...new Set(
              p.citations.map((r) => resolveRef(r)).filter((x): x is string => Boolean(x)),
            ),
          ],
        }))
        .filter((p) => p.citations.length > 0),
    }))
    .filter((s) => s.points.length > 0);
  const droppedStances = rawStances.length - stances.length;
  if (droppedStances > 0) {
    warnings.push(`${droppedStances} 条立场没有可验证的论点楼层，已丢弃`);
  }
  // 比例：模型给了就夹到 0-100；没给就按有效引用数推算，保证比例条能画出来
  const weights = stances.map((s) => s.points.reduce((n, p) => n + p.citations.length, 0));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const withShare = stances.map((s, i) => {
    const share = Number.isFinite(s.share)
      ? Math.round(Math.min(100, Math.max(0, s.share as number)))
      : totalWeight > 0
        ? Math.round(((weights[i] ?? 0) / totalWeight) * 100)
        : undefined;
    return share === undefined ? s : { ...s, share };
  });

  return { ...result, mode, topics, hotComments, highlights, stances: withShare };
}
