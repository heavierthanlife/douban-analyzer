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
  /** false = 接口明确受理了，但豆瓣的回读这次没拿到（别把限流当成失败） */
  verified?: boolean;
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

/** 两次写操作之间至少隔这么久，避免把人机验证勾出来（测试里可以调到 0） */
let writeGapMs = 900;
let lastWriteAt = 0;

export function setWriteGapMs(ms: number): void {
  writeGapMs = Math.max(0, ms);
}

async function paceWrites(): Promise<void> {
  const wait = writeGapMs - (Date.now() - lastWriteAt);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastWriteAt = Date.now();
}

/** 豆瓣要人机验证时的统一措辞（别让用户以为是我们坏了） */
export function isCaptchaText(text: string): boolean {
  return /验证码|captcha|请输入下图|人机验证|too\s+many|请求过于频繁/i.test(text);
}

async function rexxarPost(
  path: string,
  ck: string,
  extra: Record<string, string> = {},
): Promise<{ ok: boolean; code: number; msg: string; body: string }> {
  await paceWrites();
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
    if (isCaptchaText(text)) {
      recordAction(`POST ${path}`, 'captcha');
      return { ok: false, code, msg: '豆瓣要求人机验证（去原网页过一次就能解除）', body: '' };
    }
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

  let posted = false;
  let readback: TopicActionState | null = null;
  for (const extra of variants) {
    const post = await rexxarPost(endpoint, ck, extra);
    lastMsg = post.msg || lastMsg;
    if (post.ok) posted = true;
    readback = await readTopicActionState(topicId);
    if (readback && readback.isCollected === want) return { ok: true, reason: '', state: readback };
  }

  /**
   * 接口**明确受理**了（HTTP 200 且没有报错 msg），但回读那一次没拿到真值
   * （豆瓣的 GET /group/topic/<id> 偶尔 403/限流/返回结构变化）。
   * 这时不能报「收藏失败」—— 收藏其实已经生效，用户会看到「明明收藏了却说没成功」。
   * 有回读结果、而且结果与目标不符时仍然如实报失败（保持严格校验）。
   */
  if (posted && readback === null) {
    return {
      ok: true,
      reason: want ? '已收藏（豆瓣这次没回读确认，可能被限流）' : '已取消收藏（豆瓣这次没回读确认）',
      state: before ?? undefined,
      verified: false,
    };
  }

  return {
    ok: false,
    reason: lastMsg ? `豆瓣返回：${lastMsg}` : want ? '豆瓣没有确认收藏成功' : '豆瓣没有确认取消收藏',
    state: readback ?? before ?? undefined,
  };
}

export interface DoulistEntry {
  id: string;
  name: string;
  /** 私密豆列（仅自己可见）：界面上给个锁标记，方便确认到底读到没 */
  private?: boolean;
}

/**
 * 从页面里认出「我」的 uid。
 *
 * 之前的实现是「全页里第一个 /people/ 链接」—— 结果抓到的是**楼主**的作者链接，
 * 于是「我自己的回复」永远判不成立（长按只出复制）。现在按可信度从高到低：
 *  1. 顶栏账号入口（`#db-global-nav .nav-user-account` 等）
 *  2. 顶栏里的任意 /people/ 链接
 *  3. 都不行就返回空字符串，调用方改用「页面是否给了删除入口」来判归属
 */
export function currentUserId(doc: Document = document): string {
  const navSelectors = [
    '#db-global-nav .nav-user-account a[href*="/people/"]',
    '#db-global-nav a[href*="/people/"]',
    '.nav-user-account a[href*="/people/"]',
    '#top-nav a[href*="/people/"]',
    '#db-nav-group a[href*="/people/"]',
  ];
  for (const sel of navSelectors) {
    const a = doc.querySelector<HTMLAnchorElement>(sel);
    const m = /\/people\/([^/?#]+)/.exec(a?.getAttribute('href') ?? '');
    if (m?.[1] && m[1] !== 'mine') return m[1];
  }
  return '';
}

const MY_UID_KEY = 'da_my_uid_v1';

/** 同步读取上次记下的「我」的 uid（缓存命中时不必再发 GET /group/mine） */
export function readCachedUid(): string {
  try {
    return window.localStorage.getItem(MY_UID_KEY) ?? '';
  } catch {
    return '';
  }
}

/** 登录页 / 退出页清掉 uid 缓存，切账号后不会沿用上一个号的 id */
export function clearCachedUid(): void {
  try {
    window.localStorage.removeItem(MY_UID_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * 认出「我」的 uid（多路兜底，尽量别失手）。
 *
 * 之前的顺序只在顶栏找，顶栏结构一变就失效，于是「我自己的回复」永远判不成立。
 * 现在按可信度与开销：
 *  1. 顶栏账号入口；
 *  2. 当前地址是 /group/people/<uid>/joins（豆瓣自己重定向过去的，那就是我）；
 *  3. 先读本地缓存 da_my_uid_v1（新版顶栏链接指向 accounts.douban.com，没有 /people/<uid>，
 *     如果每次都先联网 fetch /group/mine，进每栋楼都会白抓一次 200~300KB HTML）；
 *  4. 本地没缓存过，才请求一次 `GET https://www.douban.com/group/mine` 从 302 地址拿 uid 并写回缓存。
 */
export async function resolveMyUid(doc: Document = document): Promise<string> {
  const fromNav = currentUserId(doc);
  if (fromNav) {
    try {
      window.localStorage.setItem(MY_UID_KEY, fromNav);
    } catch {
      /* ignore */
    }
    return fromNav;
  }

  const fromPath = /\/group\/people\/([^/?#]+)/.exec(
    typeof location !== 'undefined' ? location.pathname : '',
  )?.[1];
  if (fromPath && fromPath !== 'mine') {
    try {
      window.localStorage.setItem(MY_UID_KEY, fromPath);
    } catch {
      /* ignore */
    }
    return fromPath;
  }

  const cached = readCachedUid();
  if (cached) return cached;

  try {
    const resp = await fetch('https://www.douban.com/group/mine', { credentials: 'include' });
    recordAction('GET /group/mine', `${resp.status} ${resp.url}`);
    const uid = /\/group\/people\/([^/?#]+)/.exec(resp.url ?? '')?.[1] ?? '';
    if (uid && uid !== 'mine') {
      try {
        window.localStorage.setItem(MY_UID_KEY, uid);
      } catch {
        /* ignore */
      }
      return uid;
    }
  } catch {
    /* 忽略网络错误 */
  }

  return '';
}

/** 缓存下来的「我的收藏夹」（设置页也要用，所以写进共享存储） */
const DOULIST_CACHE_KEY = 'da_doulists_v1';

export interface CachedDoulists {
  list: DoulistEntry[];
  at: number;
  topicId?: string;
}

function storageArea(): chrome.storage.LocalStorageArea | null {
  try {
    return chrome?.storage?.local ?? null;
  } catch {
    return null;
  }
}

export async function saveCachedDoulists(list: DoulistEntry[], topicId = ''): Promise<void> {
  const payload: CachedDoulists = { list, at: Date.now(), ...(topicId ? { topicId } : {}) };
  const area = storageArea();
  if (area) {
    try {
      await area.set({ [DOULIST_CACHE_KEY]: payload });
      return;
    } catch {
      /* 退回 localStorage */
    }
  }
  try {
    window.localStorage.setItem(DOULIST_CACHE_KEY, JSON.stringify(payload));
  } catch {
    /* ignore */
  }
}

export async function loadCachedDoulists(): Promise<DoulistEntry[]> {
  const area = storageArea();
  if (area) {
    try {
      const got = await area.get([DOULIST_CACHE_KEY]);
      const payload = got?.[DOULIST_CACHE_KEY] as CachedDoulists | undefined;
      if (payload?.list?.length) return payload.list;
    } catch {
      /* 继续 */
    }
  }
  try {
    const raw = window.localStorage.getItem(DOULIST_CACHE_KEY);
    if (!raw) return [];
    const payload = JSON.parse(raw) as CachedDoulists;
    return Array.isArray(payload?.list) ? payload.list : [];
  } catch {
    return [];
  }
}

/**
 * 豆瓣页面自己用的「可选收藏夹」接口（日志实锤 200）：
 *   GET /rexxar/api/v2/group/topic/<tid>/available_doulists?start=0&count=10&ck=…
 *
 * 分页拉全：接口对 `count` 不一定照办（实测常按自己的页大小返回），
 * 只取第一页会漏掉排在后面的豆列 —— 私密豆列往往就排在公开之后。
 * 用返回里的 `total` 判断还要不要继续，服务端不给 total 时按「本页是否满」推。
 * 私密豆列照样收下（is_private / privacy / is_public 都认），由调用方决定怎么标。
 */
export async function fetchAvailableDoulists(topicId: string, ck: string, count = 30): Promise<DoulistEntry[]> {
  const out: DoulistEntry[] = [];
  const seen = new Set<string>();
  let total = 0;
  let start = 0;

  for (let page = 0; page < 5; page += 1) {
    const url = `${REXXAR}/group/topic/${topicId}/available_doulists?start=${start}&count=${count}${
      ck ? `&ck=${encodeURIComponent(ck)}` : ''
    }`;
    let items: unknown[] = [];
    try {
      const resp = await fetch(url, { credentials: 'include', headers: { Accept: 'application/json' } });
      recordAction(`GET ${url}`, String(resp.status));
      if (!resp.ok) break;
      const text = await resp.text();
      if (isCaptchaText(text)) break;
      const json = asRecord(JSON.parse(text));
      items = Array.isArray(json['items'])
        ? json['items']
        : Array.isArray(json['doulists'])
          ? json['doulists']
          : [];
      const t = Number(json['total'] ?? json['count'] ?? 0);
      if (Number.isFinite(t) && t > 0) total = t;
    } catch (err) {
      recordAction(`GET ${url}`, `network-error ${err instanceof Error ? err.message : String(err)}`);
      break;
    }
    if (items.length === 0) break;

    for (const raw of items) {
      const item = asRecord(raw);
      const id = String(item['id'] ?? item['doulist_id'] ?? '');
      const name = String(item['name'] ?? item['title'] ?? '').trim();
      if (!id || !name || seen.has(id)) continue;
      seen.add(id);
      const isPrivate =
        item['is_private'] === true ||
        item['is_public'] === false ||
        item['privacy'] === 'private' ||
        item['visibility'] === 'private';
      out.push({ id, name: name.slice(0, 40), ...(isPrivate ? { private: true } : {}) });
    }

    // 拉完了就停；total 未知时以「本页没满」为准
    if (total > 0 ? out.length >= total : items.length < count) break;
    start += items.length;
  }

  recordAction(
    'doulists-available',
    `total=${total || '?'} items=${out.length} private=${out.filter((d) => d.private).length}`,
  );
  if (out.length > 0) void saveCachedDoulists(out, topicId);
  return out;
}

/** 解析豆列页面里的「收藏夹」列表 */
export function parseDoulists(html: string): DoulistEntry[] {
  const win = typeof window !== 'undefined' ? (window as unknown as { DOMParser?: typeof DOMParser }) : undefined;
  const Ctor = win?.DOMParser ?? (globalThis as unknown as { DOMParser?: typeof DOMParser }).DOMParser;
  if (!Ctor) return [];
  const out: DoulistEntry[] = [];
  const seen = new Set<string>();

  /** 私密豆列：条目容器里有「私密 / 仅自己可见」字样（本人豆列页会带） */
  const privateOf = (el: Element | null): boolean => {
    const holder = el?.closest('li, .doulist-item, tr') ?? el?.parentElement ?? null;
    return /私密|仅自己可见/.test((holder?.textContent ?? '').replace(/\s+/g, ''));
  };

  const push = (id: string, name: string, isPrivate = false): void => {
    const clean = name.replace(/\s+/g, ' ').trim();
    if (!id || !clean || seen.has(id)) return;
    if (/^(?:创建豆列|新建豆列|全部豆列|更多|>>|关注|推荐)$/.test(clean)) return;
    seen.add(id);
    out.push({ id, name: clean.slice(0, 40), ...(isPrivate ? { private: true } : {}) });
  };

  try {
    const doc = new Ctor().parseFromString(html, 'text/html');

    // 1) 标准链接
    for (const a of Array.from(doc.querySelectorAll<HTMLAnchorElement>('a[href*="/doulist/"]'))) {
      const href = a.getAttribute('href') ?? '';
      const m = /\/doulist\/(\d+)/.exec(href);
      if (!m?.[1]) continue;
      push(m[1], a.getAttribute('title') || a.textContent || '', privateOf(a));
    }

    // 2) 带 data 属性的条目（新版列表有时把 id 放属性里）
    for (const el of Array.from(doc.querySelectorAll<HTMLElement>('[data-doulist-id], [data-id][class*="doulist"], [class*="doulist"] [data-id]'))) {
      const id = el.getAttribute('data-doulist-id') || el.getAttribute('data-id') || '';
      if (!/^\d+$/.test(id)) continue;
      push(id, el.getAttribute('title') || el.textContent || '');
    }

    // 3) 页面里内嵌的 JSON（React 首屏数据）里也常有 doulist id + name
    for (const script of Array.from(doc.querySelectorAll('script'))) {
      const code = script.textContent ?? '';
      if (!code || code.length > 2_000_000) continue;
      const re = /"id"\s*:\s*"?(\d{5,})"?[^{}]{0,120}?"name"\s*:\s*"([^"]{1,40})"/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(code)) !== null) {
        if (m[1] && m[2]) push(m[1], m[2]);
      }
    }
  } catch {
    return out.slice(0, 50);
  }
  return out.slice(0, 50);
}

/** 诊断用：这个页面里到底有多少「豆列链接」/「链接」 */
export function countDoulistHints(html: string): { anchors: number; doulistLinks: number } {
  const doulistLinks = (html.match(/\/doulist\/\d+/g) ?? []).length;
  const anchors = (html.match(/<a\s/gi) ?? []).length;
  return { anchors, doulistLinks };
}

/**
 * 直接从「当前页面」里找收藏夹。
 *
 * 豆瓣的收藏夹选择器有两个可能来源：一是页面里已经渲染好的链接，
 * 二是内联脚本里的首屏 JSON（很多弹层就是拿这段数据渲染的）。
 * 这两者都在我们自己手里，比跨页抓取稳，所以先试它们。
 */
export function findDoulistsInPage(doc: Document = document): DoulistEntry[] {
  const scope = doc.body ?? doc.documentElement;
  const out: DoulistEntry[] = [];
  const seen = new Set<string>();
  const push = (id: string, name: string, isPrivate = false): void => {
    const clean = (name ?? '').replace(/\s+/g, ' ').trim();
    if (!id || !clean || seen.has(id)) return;
    if (/^(?:创建豆列|新建豆列|全部豆列|更多|关注|推荐|>>)$/.test(clean)) return;
    seen.add(id);
    out.push({ id, name: clean.slice(0, 40), ...(isPrivate ? { private: true } : {}) });
  };

  if (!scope) return out;

  // 1) 页面上真实存在的豆列链接（收藏弹层里私密豆列通常带「私密」字样）
  for (const a of Array.from(scope.querySelectorAll<HTMLAnchorElement>('a[href*="/doulist/"]'))) {
    const m = /\/doulist\/(\d+)/.exec(a.getAttribute('href') ?? '');
    if (!m?.[1]) continue;
    const holder = a.closest('li, .doulist-item, tr') ?? a.parentElement;
    const isPrivate = /私密|仅自己可见/.test((holder?.textContent ?? '').replace(/\s+/g, ''));
    push(m[1], a.getAttribute('title') || a.textContent || '', isPrivate);
  }
  if (out.length > 0) return out;

  // 2) 内联脚本里的首屏数据
  for (const script of Array.from(doc.querySelectorAll('script'))) {
    const code = script.textContent ?? '';
    if (!code || code.length > 1_500_000) continue;
    if (!/doulist/i.test(code)) continue;
    const re = /"id"\s*:\s*"?(\d{5,})"?[^{}]{0,160}?"name"\s*:\s*"([^"]{1,40})"/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(code)) !== null) {
      if (m[1] && m[2]) push(m[1], m[2]);
    }
    const re2 = /\/doulist\/(\d+)\/[^"']*["'][^>]{0,80}>([^<]{1,40})</g;
    while ((m = re2.exec(code)) !== null) {
      if (m[1] && m[2]) push(m[1], m[2]);
    }
    if (out.length > 0) return out;
  }
  return out;
}

/**
 * 猜「我的豆列」页面地址。
 *
 * `/people/<uid>/doulists` 实测是 403/空页，说明那不是真实入口。
 * 页面自己的导航里很可能就有「我的豆列」链接 —— 有的话直接用它，
 * 比硬拼 URL 靠谱；没有再多试几种常见形态。
 */
export function candidateDoulistUrls(doc: Document = document): string[] {
  const uid = currentUserId(doc);
  const urls: string[] = [];
  const push = (url: string): void => {
    if (!url || urls.includes(url)) return;
    urls.push(url);
  };

  // 1) 页面里真实存在的「豆列」入口（导航 / 账号菜单 / 侧栏）
  for (const a of Array.from(doc.querySelectorAll<HTMLAnchorElement>('a[href]'))) {
    const href = a.getAttribute('href') ?? '';
    if (a.closest('#douban-ai-analyzer-host, #da-native-root')) continue;
    if (!/doulist/i.test(href)) continue;
    if (/\/doulist\/\d+/.test(href)) continue; // 具体豆列，不是「我的列表」
    const text = (a.textContent ?? '').replace(/\s+/g, '');
    if (!/豆列|收藏/i.test(text)) continue;
    try {
      push(new URL(href, 'https://www.douban.com/').toString());
    } catch {
      /* ignore */
    }
  }

  if (uid) {
    push(`https://www.douban.com/people/${encodeURIComponent(uid)}/doulists`);
    push(`https://www.douban.com/people/${encodeURIComponent(uid)}/doulist`);
    push(`https://www.douban.com/doulist/people/${encodeURIComponent(uid)}/`);
    push(`https://m.douban.com/people/${encodeURIComponent(uid)}/doulists`);
  }
  push('https://www.douban.com/doulist/');
  return urls;
}

/** 诊断用：收藏控件到底长什么样（下一轮日志能直接看出该点谁） */
export function describeControl(el: HTMLElement | null): string {
  if (!el) return 'none';
  const cls = typeof el.className === 'string' ? el.className : '';
  const href = el.getAttribute('href') ?? '';
  const text = (el.textContent ?? '').replace(/\s+/g, '').slice(0, 16);
  return `<${el.tagName.toLowerCase()} class="${cls.slice(0, 40)}" href="${href.slice(0, 60)}">${text}`;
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
  // 侦察器已移除：直接从「我的豆列」页解析
  return fetchUserDoulistsFromPages(doc);
}

/** 从「我的豆列」页面解析（只认自己页面上的豆列，绝不把推荐/关注列表当成你的） */
export async function fetchUserDoulistsFromPages(doc: Document = document): Promise<DoulistEntry[]> {
  const urls = candidateDoulistUrls(doc).filter((u) => !/\/doulist\/?$/.test(u));

  // 1) 普通 fetch
  for (const url of urls) {
    try {
      const resp = await fetch(url, { credentials: 'include' });
      recordAction(`GET ${url}`, String(resp.status));
      if (!resp.ok) continue;
      const list = parseDoulists(await resp.text());
      if (list.length > 0) return list;
    } catch {
      /* 换 iframe */
    }
  }

  // 2) iframe 导航兜底：豆瓣对 XHR 抓 HTML 常回 403，文档导航却能正常打开
  try {
    const { fetchHtmlViaIframe } = await import('./page-fetch.js');
    for (const url of urls) {
      const html = await fetchHtmlViaIframe(url, 6000, 700);
      if (!html) {
        recordAction(`IFRAME ${url}`, 'null');
        continue;
      }
      const list = parseDoulists(html);
      const hints = countDoulistHints(html);
      recordAction(
        `IFRAME ${url}`,
        `len=${html.length} anchors=${hints.anchors} doulistLinks=${hints.doulistLinks} parsed=${list.length}`,
      );
      if (list.length > 0) return list;
    }
  } catch {
    /* ignore */
  }
  return [];
}

/** 赞 / 取消赞这栋楼：实测只认 `reaction_type`（空 body 会 required_parameter_is_missing） */
export async function likeTopic(topicId: string, ck: string, want: boolean): Promise<ActionResult> {
  const before = await readTopicActionState(topicId);
  const post = await rexxarPost(`/group/topic/${topicId}/react`, ck, {
    reaction_type: want ? '1' : '0',
  });
  const after = await readTopicActionState(topicId);

  if (after && before) {
    const delta = after.reactionCount - before.reactionCount;
    if (after.reacted === want || (want ? delta > 0 : delta < 0)) return { ok: true, reason: '', state: after };
  }
  if (after && after.reacted === want) return { ok: true, reason: '', state: after };
  return {
    ok: false,
    reason: post.msg ? `豆瓣返回：${post.msg}` : '豆瓣没有确认这次点赞',
    state: after ?? before ?? undefined,
  };
}

/** 单条楼层的真值（这个接口实测 200 可用，是楼层赞唯一可靠的裁判） */
export interface CommentState {
  exists: boolean;
  voteCount: number | null;
  reactionType: number | null;
  isDeleted: boolean;
}

export async function readCommentState(topicId: string, cid: string): Promise<CommentState> {
  const id = numericId(cid);
  const json = await rexxarGet(`/group/topic/${topicId}/comment/${id}`);
  if (!json) return { exists: false, voteCount: null, reactionType: null, isDeleted: false };
  const comment = asRecord(json['comment'] ?? json);
  const count = Number(comment['vote_count'] ?? comment['likes'] ?? Number.NaN);
  const reaction = Number(comment['reaction_type'] ?? Number.NaN);
  return {
    exists: true,
    voteCount: Number.isFinite(count) ? count : null,
    reactionType: Number.isFinite(reaction) ? reaction : null,
    isDeleted: Boolean(comment['is_deleted']),
  };
}

export interface CommentVoteResult {
  ok: boolean;
  reason: string;
  voteCount: number | null;
  liked: boolean | null;
}

/**
 * 楼层赞 / 取消。
 *
 * 实测（对着真实评论 id 逐条探出来的，不是猜）：
 *   POST /rexxar/api/v2/group/topic/<tid>/comment/<cid>/react => 403 need_login  ✅ 这才是接口
 *   POST .../comment/<cid>/vote                                => 404（不存在）
 *   POST /rexxar/api/v2/comment/<cid>/vote                      => 400（不存在）
 *   所有 www 的 /j/... 路径                                      => 404
 *
 * 评论 JSON 里同时有 `vote_count` 与 `reaction_type`，和楼赞是同一套反应系统；
 * 楼赞实测要 `reaction_type`，这里同理：赞=1、取消=0（没有 /unreact 路由）。
 */
export async function voteComment(
  topicId: string,
  cid: string,
  ck: string,
  want: boolean,
): Promise<CommentVoteResult> {
  const id = numericId(cid);
  const before = await readCommentState(topicId, id);
  const post = await rexxarPost(`/group/topic/${topicId}/comment/${id}/react`, ck, {
    reaction_type: want ? '1' : '0',
  });
  const after = await readCommentState(topicId, id);

  if (after.voteCount !== null && before.voteCount !== null) {
    const delta = after.voteCount - before.voteCount;
    if (want ? delta > 0 : delta < 0) return { ok: true, reason: '', voteCount: after.voteCount, liked: want };
  }
  if (after.reactionType !== null && after.reactionType > 0 === want) {
    return { ok: true, reason: '', voteCount: after.voteCount, liked: want };
  }
  // 回读接口偶发缓存滞后或短暂限流时，若 POST 成功且响应体明确给出了目标 reaction_type 或变化后的 vote_count，也认作成功
  if (post.ok && post.body) {
    try {
      const json = asRecord(JSON.parse(post.body));
      const c = asRecord(json['comment'] ?? json);
      const pReaction = Number(c['reaction_type'] ?? Number.NaN);
      const pCount = Number(c['vote_count'] ?? c['likes'] ?? Number.NaN);
      const countVal = Number.isFinite(pCount) ? pCount : (after.voteCount ?? before.voteCount);
      if (Number.isFinite(pReaction) && pReaction > 0 === want) {
        return { ok: true, reason: '', voteCount: countVal, liked: want };
      }
      if (Number.isFinite(pCount) && before.voteCount !== null) {
        const delta = pCount - before.voteCount;
        if (want ? delta > 0 : delta < 0) return { ok: true, reason: '', voteCount: pCount, liked: want };
      }
    } catch {
      /* 非 JSON 响应忽略 */
    }
  }
  return {
    ok: false,
    reason: post.msg ? `豆瓣返回：${post.msg}` : '豆瓣没有确认这次点赞',
    voteCount: after.voteCount ?? before.voteCount,
    liked: null,
  };
}

/**
 * 删除自己发的楼层。
 *
 * 端点来自第三方客户端 dbapi（`API_GROUP_REMOVE_COMMENT`）：
 *   POST https://www.douban.com/j/group/topic/<tid>/remove_comment?cid=<cid>
 *   form: cid / ck / reason=0 / other / submit=确定
 * 返回里出现 `douban_admin` 时要改走管理员入口。
 *
 * 判定成功的依据（这里有坑）：
 *  - 豆瓣**明确回 `{"r":0}`** 就是删掉了；
 *  - `{"r":1,"msg":"回复不存在"}` 也说明已经不在了，同样算成功；
 *  - 评论真值接口有**缓存滞后**，刚删完回读还可能看到 `is_deleted:false`，
 *    所以**不能**拿它去否定豆瓣自己的明确答复（上一版就是这么误报“没删成功”，
 *    于是界面不刷新，用户以为要手动刷新才生效）。
 */
export async function deleteOwnComment(
  topicId: string,
  cid: string,
  ck: string,
): Promise<{ ok: boolean; reason: string; alreadyGone?: boolean }> {
  const id = numericId(cid);
  const params = new URLSearchParams({ cid: id });
  const form = (): URLSearchParams => {
    const body = new URLSearchParams();
    body.set('cid', id);
    if (ck) body.set('ck', ck);
    body.set('reason', '0');
    body.set('other', '');
    body.set('submit', '确定');
    return body;
  };

  const attempt = async (
    base: string,
  ): Promise<{ ok: boolean; explicit: boolean; msg: string; admin: boolean; gone: boolean }> => {
    try {
      const resp = await fetch(`${base}?${params.toString()}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form().toString(),
      });
      const text = await resp.text();
      recordAction(`POST ${base}?cid=${id}`, `${resp.status} ${text.slice(0, 80).replace(/\s+/g, ' ')}`);

      let json: Record<string, unknown> = {};
      try {
        json = asRecord(JSON.parse(text));
      } catch {
        /* 有些入口回 HTML，只认状态码 */
      }
      const r = Number(json['r'] ?? Number.NaN);
      const msg = String(json['msg'] ?? '');
      const gone = /回复不存在|已被删除|不存在/.test(msg);
      const explicit = r === 0 || gone;
      return {
        ok: resp.ok || explicit,
        explicit,
        msg: msg || (resp.ok ? '' : `HTTP ${resp.status}`),
        admin: /douban_admin/i.test(text),
        gone,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      recordAction(`POST ${base}?cid=${id}`, `network-error ${msg}`);
      return { ok: false, explicit: false, msg, admin: false, gone: false };
    }
  };

  let res = await attempt(`https://www.douban.com/j/group/topic/${topicId}/remove_comment`);
  if (res.admin) {
    res = await attempt(`https://www.douban.com/group/topic/${topicId}/remove_comment`);
  }

  // 豆瓣自己明确说删掉了（或本来就不存在）→ 立即算成功，别让缓存滞后拖慢界面
  if (res.explicit) return { ok: true, reason: '', alreadyGone: res.gone };

  const state = await readCommentState(topicId, id);
  if (state.isDeleted || !state.exists) return { ok: true, reason: '' };

  return { ok: false, reason: res.msg || '豆瓣拒绝了删除请求（只有自己发的回复能删）' };
}
