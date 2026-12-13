/**
 * 主楼里的互动挂件：填空答题（question）与投票（poll）。
 *
 * 这两样在服务端 HTML 里只有一个壳（`<div data-entity-type="question" data-id="…">`），
 * 真正的输入框、答案、票数都是登录态下的前端再去要的。端点是从页面自己的
 * 打包代码里读出来的（`group-topic/995.c.1cce6.a.js`）：
 *
 *   GET  https://m.douban.com/rexxar/api/v2/ceorl/poll/question/<id>
 *   POST https://m.douban.com/rexxar/api/v2/ceorl/poll/question/<id>/answer   { answer, ck }
 *   GET  https://m.douban.com/rexxar/api/v2/ceorl/poll/<id>
 *   POST https://m.douban.com/rexxar/api/v2/ceorl/poll/<id>/vote             { option_ids, ck }
 *
 * 注意两点（都来自那份代码）：
 *  1. 提交答案时字段值是 `encodeURIComponent(答案)`，不是原文；
 *  2. 投票传的是逗号分隔的 `option_ids`，ck 都要带。
 */

const REXXAR = 'https://m.douban.com/rexxar/api/v2';

export interface QuizState {
  id: string;
  title: string;
  inputType: string;
  /** 我提交过的答案（没提交过是空） */
  postedAnswer: string;
  /** 正确答案（没提交/不允许看时是空） */
  correctAnswer: string;
  hideCorrectAnswer: boolean;
  postedUserCount: number;
  userCorrect: number;
  userWrong: number;
  ownerId: string;
}

export interface PollOption {
  id: string;
  title: string;
  votedUserCount: number;
  isVoted: boolean;
  isCorrect: boolean;
}

export interface PollState {
  id: string;
  title: string;
  voteLimit: number;
  votedUserCount: number;
  hasCorrectAnswer: boolean;
  options: PollOption[];
}

/** 我提交的答案回来是 URL 编码的（客户端提交时就编码过），展示前先还原 */
export function decodeAnswer(raw: string): string {
  if (!raw) return '';
  if (!/%[0-9A-Fa-f]{2}/.test(raw)) return raw;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function str(v: unknown): string {
  return typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
}
function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}
function rec(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
}

/** 页面里的 ck（防跨站令牌）：回复表单的隐藏域最可靠，其次看 URL 参数 */
export function readCk(doc?: Document): string {
  const d = doc ?? (typeof document !== 'undefined' ? document : null);
  const fromForm = d?.querySelector<HTMLInputElement>('form[name="comment_form"] input[name="ck"], input[name="ck"]')?.value;
  if (fromForm) return fromForm.trim();
  try {
    return new URL(location.href).searchParams.get('ck') ?? '';
  } catch {
    return '';
  }
}

export function parseQuiz(json: unknown): QuizState | null {
  const j = rec(json);
  const id = str(j['id']);
  if (!id) return null;
  const stat = rec(j['user_stat'] ?? j['userStat']);
  const correct = rec(stat['correct']);
  const wrong = rec(stat['wrong']);
  return {
    id,
    title: str(j['title']),
    inputType: str(j['input_type'] ?? j['inputType']) || 'text',
    postedAnswer: decodeAnswer(str(j['posted_answer'] ?? j['postedAnswer'])),
    correctAnswer: str(j['correct_answer'] ?? j['correctAnswer']),
    hideCorrectAnswer: Boolean(j['hide_correct_answer'] ?? j['hideCorrectAnswer']),
    postedUserCount: num(j['posted_user_count'] ?? j['postedUserCount']),
    userCorrect: num(correct['user_total'] ?? correct['userTotal']),
    userWrong: num(wrong['user_total'] ?? wrong['userTotal']),
    ownerId: str(j['owner_id'] ?? j['ownerId']),
  };
}

export function parsePoll(json: unknown): PollState | null {
  const j = rec(json);
  const id = str(j['id']);
  if (!id) return null;
  const options: PollOption[] = [];
  for (const raw of Array.isArray(j['options']) ? (j['options'] as unknown[]) : []) {
    const o = rec(raw);
    const oid = str(o['id']);
    if (!oid) continue;
    options.push({
      id: oid,
      title: str(o['title']),
      votedUserCount: num(o['voted_user_count'] ?? o['votedUserCount']),
      isVoted: Boolean(o['is_voted'] ?? o['isVoted']),
      isCorrect: Boolean(o['is_correct'] ?? o['isCorrect']),
    });
  }
  return {
    id,
    title: str(j['title']),
    voteLimit: Math.max(1, num(j['vote_limit'] ?? j['voteLimit']) || 1),
    votedUserCount: num(j['voted_user_count'] ?? j['votedUserCount']),
    hasCorrectAnswer: Boolean(j['has_correct_answer'] ?? j['hasCorrectAnswer']),
    options,
  };
}

function withCk(url: string, ck: string): string {
  if (!ck) return url;
  return `${url}${url.includes('?') ? '&' : '?'}ck=${encodeURIComponent(ck)}`;
}

async function getJson(url: string): Promise<unknown | null> {
  try {
    const resp = await fetch(url, { credentials: 'include', headers: { Accept: 'application/json' } });
    if (!resp.ok) return null;
    return await resp.json();
  } catch {
    return null;
  }
}

export interface PostOutcome {
  /** 服务端返回的 JSON（成功时是更新后的状态，失败时是错误说明） */
  data: unknown | null;
  /** 失败原因（能读到的服务端提示优先） */
  reason: string;
  status: number;
}

/**
 * 提交用 **表单编码**，不能用 JSON。
 *
 * 现场实测（同一个 ck、同一个端点）：
 *   JSON body        → TypeError: Failed to fetch（跨域到 m.douban.com 会先发 preflight，被挡）
 *   x-www-form-urlencoded → 200 / 400 + 明确的 invalid_parameter
 * 表单编码属于「简单请求」，浏览器不发 preflight，服务端也照收。
 */
async function postForm(url: string, body: Record<string, string>): Promise<PostOutcome> {
  try {
    const resp = await fetch(url, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams(body).toString(),
    });
    let data: unknown = null;
    try {
      data = await resp.json();
    } catch {
      data = null;
    }
    if (resp.ok) return { data, reason: '', status: resp.status };
    const rec0 = rec(data);
    const reason =
      str(rec0['localized_message']) ||
      str(rec0['msg']) ||
      str(rec(rec0['extra'])['field']) ||
      `HTTP ${resp.status}`;
    return { data, reason, status: resp.status };
  } catch (err) {
    return { data: null, reason: err instanceof Error ? err.message : String(err), status: 0 };
  }
}

export async function fetchQuiz(id: string, ck = readCk()): Promise<QuizState | null> {
  return parseQuiz(await getJson(withCk(`${REXXAR}/ceorl/poll/question/${encodeURIComponent(id)}`, ck)));
}

export interface SubmitOutcome<T> {
  ok: boolean;
  state: T | null;
  reason: string;
}

export async function submitQuiz(id: string, answer: string, ck = readCk()): Promise<SubmitOutcome<QuizState>> {
  const url = withCk(`${REXXAR}/ceorl/poll/question/${encodeURIComponent(id)}/answer`, ck);
  // 豆瓣自己的前端就是把答案 encodeURIComponent 之后放进字段里的
  const out = await postForm(url, { answer: encodeURIComponent(answer), ck });
  if (!out.data) return { ok: false, state: null, reason: out.reason };
  if (out.status >= 400) return { ok: false, state: null, reason: out.reason };
  const direct = parseQuiz(out.data);
  if (direct?.postedAnswer) return { ok: true, state: direct, reason: '' };
  // 返回体没带状态就再读一次真值：确认服务端真的记下了
  const fresh = await fetchQuiz(id, ck);
  if (fresh?.postedAnswer) return { ok: true, state: fresh, reason: '' };
  return { ok: false, state: null, reason: out.reason || '豆瓣没有记下这次提交' };
}

export async function fetchPoll(id: string, ck = readCk()): Promise<PollState | null> {
  return parsePoll(await getJson(withCk(`${REXXAR}/ceorl/poll/${encodeURIComponent(id)}`, ck)));
}

export async function submitPoll(id: string, optionIds: string[], ck = readCk()): Promise<SubmitOutcome<PollState>> {
  const url = withCk(`${REXXAR}/ceorl/poll/${encodeURIComponent(id)}/vote`, ck);
  const out = await postForm(url, { option_ids: optionIds.join(','), ck });
  if (!out.data || out.status >= 400) return { ok: false, state: null, reason: out.reason };
  const direct = parsePoll(out.data);
  if (direct?.options.some((o) => o.isVoted)) return { ok: true, state: direct, reason: '' };
  // 投票的返回体不一定带选项状态，回读一次才算数
  const fresh = await fetchPoll(id, ck);
  if (fresh?.options.some((o) => o.isVoted)) return { ok: true, state: fresh, reason: '' };
  return { ok: false, state: null, reason: out.reason || '豆瓣没有记下这一票' };
}

/** 填空题答完之后要展示的一行结论 */
export function quizVerdict(state: QuizState): 'correct' | 'wrong' | 'unknown' {
  if (!state.postedAnswer) return 'unknown';
  if (!state.correctAnswer) return 'unknown';
  const norm = (s: string) => decodeAnswer(s).trim().toLowerCase();
  return norm(state.postedAnswer) === norm(state.correctAnswer) ? 'correct' : 'wrong';
}
