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
 *   POST /rexxar/api/v2/comment/<cid>/vote          → 楼层赞     /unvote   → 取消
 *
 * 关键原则：**每次动作之后再 GET 一次真值，只有状态真的变了才算成功**。
 * 上一版“点了就翻转 UI”的乐观更新会骗人（刷新后发现根本没收藏），这里不允许再犯。
 */

const REXXAR = 'https://m.douban.com/rexxar/api/v2';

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
    if (!resp.ok) return null;
    return asRecord(await resp.json());
  } catch {
    return null;
  }
}

async function rexxarPost(path: string, ck: string): Promise<{ ok: boolean; code: number; msg: string }> {
  try {
    const body = new URLSearchParams();
    if (ck) body.set('ck', ck);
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
    const msg = String(json['msg'] ?? json['localized_message'] ?? text.slice(0, 80) ?? '');
    return { ok: resp.ok && json['msg'] !== 'need_login' && !/need_login/.test(text), code, msg };
  } catch (err) {
    return { ok: false, code: -1, msg: err instanceof Error ? err.message : String(err) };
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

/** 收藏 / 取消收藏（走 rexxar，并且回读真值校验） */
export async function collectTopic(topicId: string, ck: string, want: boolean): Promise<ActionResult> {
  const before = await readTopicActionState(topicId);
  const post = await rexxarPost(`/group/topic/${topicId}/${want ? 'collect' : 'uncollect'}`, ck);
  const after = await readTopicActionState(topicId);

  if (after) {
    if (after.isCollected === want) return { ok: true, reason: '', state: after };
    return {
      ok: false,
      reason: want ? '豆瓣没有确认收藏成功' : '豆瓣没有确认取消收藏',
      state: before ?? undefined,
    };
  }
  // 读不到真值时不撒谎：只有接口明确返回成功才当成功，否则如实报错
  return post.ok
    ? { ok: false, reason: '收藏接口没有返回可核对的状态，刷新后再看看' }
    : { ok: false, reason: post.msg || '收藏请求被豆瓣拒绝' };
}

/** 赞 / 取消赞这栋楼（用赞数变化校验） */
export async function likeTopic(topicId: string, ck: string, want: boolean): Promise<ActionResult> {
  const before = await readTopicActionState(topicId);
  const post = await rexxarPost(`/group/topic/${topicId}/${want ? 'react' : 'unreact'}`, ck);
  const after = await readTopicActionState(topicId);

  if (after && before) {
    const delta = after.reactionCount - before.reactionCount;
    if (after.reacted === want || (want ? delta > 0 : delta < 0)) return { ok: true, reason: '', state: after };
  }
  if (after && after.reacted === want) return { ok: true, reason: '', state: after };
  return { ok: false, reason: post.msg || '豆瓣没有确认这次点赞', state: after ?? before ?? undefined };
}

export interface CommentVoteResult {
  ok: boolean;
  reason: string;
  /** 回读到的赞数（读不到就是 null） */
  voteCount: number | null;
  liked: boolean | null;
}

async function readCommentVote(cid: string): Promise<{ count: number | null; liked: boolean | null }> {
  const json = await rexxarGet(`/comment/${encodeURIComponent(cid)}`);
  if (!json) return { count: null, liked: null };
  const count = Number(json['vote_count'] ?? json['like_count'] ?? Number.NaN);
  const likedRaw = json['is_voted'] ?? json['is_liked'] ?? json['voted'];
  const liked = likedRaw === undefined || likedRaw === null ? null : Boolean(likedRaw);
  return { count: Number.isFinite(count) ? count : null, liked };
}

/** 楼层赞 / 取消（用回读的赞数投票校验） */
export async function voteComment(cid: string, ck: string, want: boolean): Promise<CommentVoteResult> {
  const before = await readCommentVote(cid);
  const post = await rexxarPost(`/comment/${encodeURIComponent(cid)}/${want ? 'vote' : 'unvote'}`, ck);
  const after = await readCommentVote(cid);

  if (after.liked === want) return { ok: true, reason: '', voteCount: after.count, liked: after.liked };
  if (after.count !== null && before.count !== null) {
    const delta = after.count - before.count;
    if (want ? delta > 0 : delta < 0) return { ok: true, reason: '', voteCount: after.count, liked: want };
  }
  if (post.ok && after.count === null && after.liked === null) {
    // 连真值都读不到：不假装成功
    return { ok: false, reason: '点赞接口没有返回可核对的状态', voteCount: null, liked: null };
  }
  return { ok: false, reason: post.msg || '豆瓣没有确认这次点赞', voteCount: after.count, liked: after.liked };
}
