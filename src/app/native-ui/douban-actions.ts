/**
 * 豆瓣移动 API（rexxar）驱动的「赞 / 收藏 / 楼层赞」。
 *
 * 为什么不再点网页上的按钮：桌面版页面被我们用 `display:none` 藏起来了，很多控件
 * 的点击处理依赖可见性/布局，点下去静默无效；而且按钮的类名隔三差五就换，
 * 一换就变成「未找到收藏按钮」。这条路必须彻底换掉。
 *
 * 现在的做法是直接打豆瓣自己 App 用的接口（都已实测存在）：
 *
 *   GET  /rexxar/api/v2/group/topic/<id>            → 真值：is_collected / reactions_count
 *   POST /rexxar/api/v2/group/topic/<id>/react      → 赞         /unreact  → 取消赞
 *   POST /rexxar/api/v2/group/topic/<id>/collect    → 收藏       /uncollect → 取消收藏
 *   POST /rexxar/api/v2/group/topic/<id>/comment/<cid>/vote → 楼层赞 /unvote → 取消
 *
 * 关键原则：**每次动作之后再 GET 一次真值，只有状态真的变了才算成功**。
 * 上一版“点了就翻转 UI”的乐观更新会骗人（刷新后发现根本没收藏），这里不允许再犯。
 */

const REXXAR = 'https://m.douban.com/rexxar/api/v2';
const ACTION_LOG_KEY = 'da_action_log_v1';
const ACTION_LOG_MAX = 30;

export interface ActionLogEntry {
  at: number;
  action: string;
  detail: string;
}

/** 记一条动作日志（最近 30 条，出问题时可以一键导出给维护者） */
export function recordAction(action: string, detail: string): void {
  try {
    const raw = window.localStorage.getItem(ACTION_LOG_KEY);
    const list: ActionLogEntry[] = raw ? (JSON.parse(raw) as ActionLogEntry[]) : [];
    list.push({ at: Date.now(), action, detail: detail.slice(0, 400) });
    window.localStorage.setItem(ACTION_LOG_KEY, JSON.stringify(list.slice(-ACTION_LOG_MAX)));
  } catch {
    /* 记不下来也不能影响动作本身 */
  }
}

export function readActionLog(): ActionLogEntry[] {
  try {
    const raw = window.localStorage.getItem(ACTION_LOG_KEY);
    return raw ? (JSON.parse(raw) as ActionLogEntry[]) : [];
  } catch {
    return [];
  }
}

export function clearActionLog(): void {
  try {
    window.localStorage.removeItem(ACTION_LOG_KEY);
  } catch {
    /* ignore */
  }
}

/** 只留数字：豆瓣的评论 id 在 DOM 里可能是 `comment-123`，接口只认 `123` */
export function numericId(value: string): string {
  const digits = (value.match(/\d+/g) ?? []).join('');
  return digits || value;
}

export interface TopicActionState {
  isCollected: boolean;
  /** 赞数（计数变化用来判断赞/取消赞是否生效） */
  reactionCount: number;
  /** 后端给的「我赞过」标记（有的版本是 reaction_type，有的是 is_reacted） */
  reacted: boolean | null;
}

export interface ActionResult {
  ok: boolean;
  reason: string;
  state?: TopicActionState;
  /** true = 页面上本来就是目标状态，这次没有真的发请求 */
  unchanged?: boolean;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

async function rexxarGet(path: string): Promise<Record<string, unknown> | null> {
  try {
    const resp = await fetch(`${REXXAR}${path}`, {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) {
      recordAction(`GET ${path}`, String(resp.status));
      return null;
    }
    const json = asRecord(await resp.json());
    return json;
  } catch (err) {
    recordAction(`GET ${path}`, `network-error ${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
}

async function rexxarPost(
  path: string,
  ck: string,
  extra: Record<string, string> = {},
): Promise<{ ok: boolean; code: number; msg: string; body: string }> {
  try {
    const body = new URLSearchParams();
    if (ck) body.set('ck', ck);
    for (const [k, v] of Object.entries(extra)) body.set(k, v);
    const resp = await fetch(`${REXXAR}${path}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: body.toString(),
    });
    const text = await resp.text();
    let json: Record<string, unknown> = {};
    try {
      json = asRecord(JSON.parse(text));
    } catch {
      /* 非 JSON 响应按失败处理，但要带上原文片段 */
    }
    const code = Number(json['code'] ?? (resp.ok ? 0 : resp.status));
    // 没有 msg 字段（例如成功时返回 {"r":0}）就当没有错误信息，别把整个 body 塞进提示
    const rawMsg = json['msg'] ?? json['localized_message'];
    const msg = typeof rawMsg === 'string' && rawMsg ? rawMsg : '';
    const ok = resp.ok && !/need_login|required_parameter_is_missing|traversal_error/.test(msg);
    recordAction(`POST ${path}`, `${resp.status} ${msg} ${JSON.stringify(extra)}`);
    return { ok, code, msg, body: text.slice(0, 200) };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    recordAction(`POST ${path}`, `network-error ${msg}`);
    return { ok: false, code: -1, msg, body: '' };
  }
}

/** 读这栋楼的真值（is_collected / 赞数）。读不到返回 null，绝不猜。 */
export async function readTopicActionState(topicId: string): Promise<TopicActionState | null> {
  const json = await rexxarGet(`/group/topic/${topicId}`);
  if (!json) return null;
  const reactionCount = Number(json['reactions_count'] ?? json['like_count'] ?? Number.NaN);
  if (!Number.isFinite(reactionCount) && json['is_collected'] === undefined) return null;
  const reactedRaw = json['is_reacted'] ?? json['reaction_type'];
  const reacted =
    reactedRaw === undefined || reactedRaw === null
      ? null
      : typeof reactedRaw === 'boolean'
        ? reactedRaw
        : Number(reactedRaw) > 0;
  return {
    isCollected: Boolean(json['is_collected']),
    reactionCount: Number.isFinite(reactionCount) ? reactionCount : 0,
    reacted,
  };
}

/**
 * 收藏 / 取消收藏。
 *
 * 三条铁律：
 *  1. 动作前先读真值；**已经在目标状态就直说「本来就是」**，不吹成「收藏成功」；
 *  2. 动作后用真值校验，没变就如实报错（带上豆瓣原始错误，方便定位缺哪个参数）；
 *  3. 缺参数时换几种 body 再试（豆瓣没文档，只能试，但每次都校验）。
 */
export async function collectTopic(
  topicId: string,
  ck: string,
  want: boolean,
  doulistId = '',
): Promise<ActionResult> {
  const before = await readTopicActionState(topicId);
  if (before && before.isCollected === want) {
    return {
      ok: true,
      reason: want ? '这栋楼本来就已经收藏了' : '这栋楼本来就没有收藏',
      state: before,
      unchanged: true,
    };
  }

  // 实测：不带 doulist_id 会返回 400 `can't collect to doulist`，所以收藏必须先选收藏夹
  if (want && !doulistId) {
    return { ok: false, reason: 'need-doulist', state: before ?? undefined };
  }

  let lastMsg = '';
  const endpoint = `/group/topic/${topicId}/${want ? 'collect' : 'uncollect'}`;
  const variants: Array<Record<string, string>> = want
    ? [{ doulist_id: doulistId }]
    : [{ doulist_id: doulistId }, {}];

  for (const extra of variants) {
    const post = await rexxarPost(endpoint, ck, extra);
    lastMsg = post.msg || lastMsg;
    const after = await readTopicActionState(topicId);
    if (after && after.isCollected === want) return { ok: true, reason: '', state: after };
  }

  const after = await readTopicActionState(topicId);
  return {
    ok: false,
    reason: lastMsg ? `豆瓣返回：${lastMsg}` : want ? '豆瓣没有确认收藏成功' : '豆瓣没有确认取消收藏',
    state: after ?? before ?? undefined,
  };
}

export interface DoulistEntry {
  id: string;
  name: string;
}

/** 从页面里认出「我」的 uid（顶栏账号入口） */
export function currentUserId(doc: Document = document): string {
  const links = Array.from(doc.querySelectorAll<HTMLAnchorElement>('a[href*="/people/"]'));
  for (const a of links) {
    if (a.closest('#douban-ai-analyzer-host, #da-native-root')) continue;
    const m = /\/people\/([^/?#]+)/.exec(a.getAttribute('href') ?? '');
    if (m?.[1] && m[1] !== 'mine') return m[1];
  }
  return '';
}

/** 解析豆列页面里的「收藏夹」列表 */
export function parseDoulists(html: string): DoulistEntry[] {
  const Ctor =
    (window as unknown as { DOMParser?: typeof DOMParser }).DOMParser ??
    (globalThis as unknown as { DOMParser?: typeof DOMParser }).DOMParser;
  if (!Ctor) return [];
  const out: DoulistEntry[] = [];
  const seen = new Set<string>();
  try {
    const doc = new Ctor().parseFromString(html, 'text/html');
    for (const a of Array.from(doc.querySelectorAll<HTMLAnchorElement>('a[href*="/doulist/"]'))) {
      const href = a.getAttribute('href') ?? '';
      const m = /\/doulist\/(\d+)/.exec(href);
      const id = m?.[1] ?? '';
      const name = (a.textContent ?? '').replace(/\s+/g, ' ').trim();
      if (!id || !name || seen.has(id)) continue;
      // 跳过「创建豆列 / 全部豆列」这类入口
      if (/^(?:创建豆列|新建豆列|全部豆列|更多|>>)$/.test(name)) continue;
      seen.add(id);
      out.push({ id, name: name.slice(0, 40) });
    }
  } catch {
    return [];
  }
  return out.slice(0, 50);
}

/** 拉取「我的收藏夹」：优先个人豆列页，失败再试豆列首页 */
/**
 * 拉收藏夹列表（三路兜底）。
 *
 * 实测 `/people/<uid>/doulists` 会 403（豆瓣对非浏览器抓取很严），
 * 所以优先从「页面自己请求过的选收藏夹接口」里学：点一次收藏 → 侦察器记下那个 URL →
 * 我们再 fetch 一次，从返回的 HTML 里解析豆列。
 */
export async function fetchUserDoulists(doc: Document = document): Promise<DoulistEntry[]> {
  // 1) 侦察器学到的「选收藏夹」接口
  try {
    const { takeRequests } = await import('./net-spy.js');
    const learned = takeRequests(6000).filter(
      (e) => e.method === 'GET' && /collection|doulist/i.test(e.url) && /douban\.com/.test(e.url),
    );
    for (const entry of learned.reverse()) {
      try {
        const resp = await fetch(entry.url, { credentials: 'include' });
        recordAction(`GET ${entry.url}`, String(resp.status));
        if (!resp.ok) continue;
        const list = parseDoulists(await resp.text());
        if (list.length > 0) return list;
      } catch {
        /* 换下一条 */
      }
    }
  } catch {
    /* 侦察器不可用时继续走页面解析 */
  }
  return fetchUserDoulistsFromPages(doc);
}

/** 从「我的豆列」页面解析（兜底路线） */
export async function fetchUserDoulistsFromPages(doc: Document = document): Promise<DoulistEntry[]> {
  const uid = currentUserId(doc);
  const urls = [
    ...(uid ? [`https://www.douban.com/people/${encodeURIComponent(uid)}/doulists`] : []),
    ...(uid ? [`https://www.douban.com/people/${encodeURIComponent(uid)}/doulist/`] : []),
    'https://www.douban.com/doulist/',
  ];
  for (const url of urls) {
    try {
      const resp = await fetch(url, { credentials: 'include' });
      recordAction(`GET ${url}`, String(resp.status));
      if (!resp.ok) continue;
      const list = parseDoulists(await resp.text());
      if (list.length > 0) return list;
    } catch {
      /* 换下一个 */
    }
  }
  return [];
}

/**
 * 赞 / 取消赞这栋楼。
 *
 * 豆瓣 `/react` 接口在「登录态正常但缺参数」时会返回 `required_parameter_is_missing`
 * —— 具体要哪个参数官方没有文档，所以这里按最可能的几种 body 依次试，
 * 一旦返回的不是「缺参数」就停下，最后**仍然用 GET 真值校验**，
 * 没变化就是没变化，绝不再假装成功。
 */
export async function likeTopic(topicId: string, ck: string, want: boolean): Promise<ActionResult> {
  const before = await readTopicActionState(topicId);
  const endpoint = `/group/topic/${topicId}/react`;

  // 实测：空 body 与 type=1 都会被拒（required_parameter_is_missing），
  // 唯一被接受的是 reaction_type=1；取消赞没有 /unreact 路由，改用 reaction_type=0。
  const variants: Array<Record<string, string>> = want
    ? [{ reaction_type: '1' }]
    : [{ reaction_type: '0' }];

  let lastMsg = '';
  for (const extra of variants) {
    const post = await rexxarPost(endpoint, ck, extra);
    lastMsg = post.msg || lastMsg;
    const after = await readTopicActionState(topicId);
    if (after && before) {
      const delta = after.reactionCount - before.reactionCount;
      if (after.reacted === want || (want ? delta > 0 : delta < 0)) return { ok: true, reason: '', state: after };
    }
    if (after && after.reacted === want) return { ok: true, reason: '', state: after };
    if (post.msg && !/required_parameter_is_missing/.test(post.msg)) break;
  }

  const after = await readTopicActionState(topicId);
  return {
    ok: false,
    reason: lastMsg ? `豆瓣返回：${lastMsg}` : '豆瓣没有确认这次点赞',
    state: after ?? before ?? undefined,
  };
}

export interface CommentVoteResult {
  ok: boolean;
  reason: string;
  /** 回读到的赞数（读不到就是 null） */
  voteCount: number | null;
  liked: boolean | null;
}

/** 单条楼层的真值（这个接口实测 200 可用，是点赞唯一可靠的裁判） */
export interface CommentState {
  exists: boolean;
  voteCount: number | null;
}

export async function readCommentState(topicId: string, cid: string): Promise<CommentState> {
  const id = numericId(cid);
  const json = await rexxarGet(`/group/topic/${topicId}/comment/${id}`);
  if (!json) return { exists: false, voteCount: null };
  const comment = asRecord(json['comment'] ?? json);
  const count = Number(comment['vote_count'] ?? comment['likes'] ?? Number.NaN);
  return { exists: true, voteCount: Number.isFinite(count) ? count : null };
}

/**
 * 楼层赞 / 取消。
 *
 * 试错记录（都是实测，不是猜）：
 *   POST /rexxar/api/v2/comment/<cid>/vote                     → 400 invalid_request（路由不对）
 *   POST /rexxar/api/v2/group/topic/<tid>/comment/<cid>/vote    → 404 traversal_error（不存在）
 * 但 `GET /rexxar/api/v2/group/topic/<tid>/comment/<cid>` 是 **200**，能读到 vote_count。
 *
 * 所以策略是：**用能读到的真值当裁判，把候选写接口逐个试**，
 * 只有赞数真的朝目标方向变了才算成功。写接口猜错也不会骗人。
 */
export function commentVoteCandidates(topicId: string, cid: string, want: boolean): string[] {
  const id = numericId(cid);
  const action = want ? 'vote' : 'unvote';
  const www = 'https://www.douban.com';
  const rex = 'https://m.douban.com/rexxar/api/v2';
  return [
    `${www}/j/group/topic/${topicId}/comment/${id}/${action}`,
    `${www}/j/group/comment/${id}/${action}`,
    `${www}/j/comment/${id}/${action}`,
    `${www}/group/topic/${topicId}/comment/${id}/${action}`,
    `${rex}/comment/${id}/${action}`,
  ];
}

export async function voteComment(
  topicId: string,
  cid: string,
  ck: string,
  want: boolean,
): Promise<CommentVoteResult> {
  const before = await readCommentState(topicId, cid);
  let lastMsg = '';

  for (const url of commentVoteCandidates(topicId, cid, want)) {
    let status = 0;
    try {
      const body = new URLSearchParams();
      if (ck) body.set('ck', ck);
      const resp = await fetch(url, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json, text/plain, */*' },
        body: body.toString(),
      });
      status = resp.status;
      const text = await resp.text();
      let msg = '';
      try {
        const json = asRecord(JSON.parse(text));
        msg = String(json['msg'] ?? '');
      } catch {
        msg = text.slice(0, 60).replace(/<[^>]+>/g, ' ').trim();
      }
      recordAction(`POST ${url}`, `${status} ${msg}`.trim());
      if (!resp.ok) {
        lastMsg = msg || `HTTP ${status}`;
        continue;
      }
    } catch (err) {
      recordAction(`POST ${url}`, `network-error ${err instanceof Error ? err.message : String(err)}`);
      continue;
    }

    // 关键：只认「赞数真的朝目标方向变了」
    const after = await readCommentState(topicId, cid);
    if (before.voteCount !== null && after.voteCount !== null) {
      const delta = after.voteCount - before.voteCount;
      if (want ? delta > 0 : delta < 0) {
        return { ok: true, reason: '', voteCount: after.voteCount, liked: want };
      }
    }
    lastMsg = status === 200 ? '接口返回成功但赞数没变' : lastMsg;
  }

  return { ok: false, reason: lastMsg || '豆瓣没有确认这次点赞', voteCount: before.voteCount, liked: null };
}
