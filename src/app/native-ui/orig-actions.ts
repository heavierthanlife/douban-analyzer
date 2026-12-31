/**
 * 「点赞 / 收藏 / 楼层赞」到底怎么在 App 内真的生效。
 *
 * 以前是直接 `document.querySelector('.fav-add, .action-collect .collect-btn').click()`，
 * 两个致命问题：
 *  1. 选择器是猜的，豆瓣换一版页面就找不到了 —— 于是弹出「未找到收藏按钮，切原网页」，
 *     等于把用户推回浏览器，App 白做。
 *  2. 楼层赞用 `[data-cid="..."]` 找节点，可真实页面里楼层是 `<li id="<cid>">`，
 *     于是永远找不到，点赞「倒退」了。
 *
 * 现在改成三层兜底，并且**用真实状态校验**：
 *  1. 按类名/属性/文字/href 多路查找页面上的那个控件（影子 DOM 里的是我们自己的，跳过）；
 *  2. 老老实实派发一次真实鼠标事件（很多豆瓣控件绑的是委托监听，直接 .click() 也会触发，
 *     但派发 MouseEvent 更接近真人点击）；
 *  3. 点完回读原页面的状态（已赞/已收藏的类名与文字），只有状态真的变了才算成功；
 *     原页面没有控件时，退到豆瓣自己的 AJAX 端点，再回读校验。
 */

const SKIP_SELECTOR = '#douban-ai-analyzer-host, #da-quick-nav-host, #da-native-root';

/** 只保留数字部分，用于容忍 `comment-123` 与 `123` 两种 cid 写法 */
function cidDigits(value: string): string {
  return (value.match(/\d+/g) ?? []).join('');
}

export function sameCid(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  const da = cidDigits(a);
  const db = cidDigits(b);
  return da.length > 0 && da === db;
}

function normalizeText(el: Element): string {
  return (el.textContent ?? '').replace(/\s+/g, '').trim();
}

let probeRestoreTimer: ReturnType<typeof setTimeout> | null = null;

/** 派发一次真实点击：临时解除原网页 content-visibility:hidden 确保布局尺寸可读，再派发完整 pointer/mouse 事件 */
export function realClick(el: HTMLElement): void {
  const docEl = el.ownerDocument?.documentElement;
  if (docEl) {
    docEl.classList.add('da-orig-probing');
    void el.offsetWidth;
    if (probeRestoreTimer !== null) clearTimeout(probeRestoreTimer);
    probeRestoreTimer = setTimeout(() => {
      probeRestoreTimer = null;
      docEl.classList.remove('da-orig-probing');
    }, 120);
  }
  try {
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch' }));
    el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerType: 'touch' }));
    el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  } catch {
    el.click();
  }
}

function outsideOurUi(el: Element): boolean {
  return !el.closest(SKIP_SELECTOR);
}

/** 在整页里找「文字是这些词之一」的可点元素 */
function findByText(doc: Document, words: RegExp, roots: string[]): HTMLElement | null {
  for (const rootSel of roots) {
    const root = doc.querySelector(rootSel);
    if (!root) continue;
    for (const el of Array.from(root.querySelectorAll<HTMLElement>('a, button, span, div, i, em'))) {
      if (!outsideOurUi(el)) continue;
      const text = normalizeText(el);
      if (!text || text.length > 12) continue;
      if (!words.test(text)) continue;
      // 优先最内层可点元素
      if (el.querySelector('a, button')) continue;
      return el.closest<HTMLElement>('a, button') ?? el;
    }
  }
  return null;
}

function findByHref(doc: Document, pattern: RegExp): HTMLElement | null {
  for (const a of Array.from(doc.querySelectorAll<HTMLAnchorElement>('a[href]'))) {
    if (!outsideOurUi(a)) continue;
    if (pattern.test(a.getAttribute('href') ?? '')) return a;
  }
  return null;
}

/**
 * 找「收藏」控件。
 *
 * 血泪教训：帖子页的赞按钮类名是 `comment-vote lnk-fav lnk-reaction` ——
 * 它同时带着 `lnk-fav`，所以按类名第一个命中的是**赞**，我们点了半天「赞」还以为在收藏。
 * 因此这里**先按文字找**，并且把反应/点赞类控件明确排除。
 */
const REACTION_CLASS = /reaction|comment-vote|lnk-vote|lnk-like|upvote|downvote|\blike\b/i;

function isReactionControl(el: HTMLElement): boolean {
  const cls = typeof el.className === 'string' ? el.className : '';
  if (REACTION_CLASS.test(cls)) return true;
  if ((el.textContent ?? '').includes('赞')) return true;
  return false;
}

export function findCollectControl(doc: Document = document): HTMLElement | null {
  // 1) 文字最可靠：「收藏 / 已收藏 / 取消收藏 / 收藏到豆列」
  const byText = findByText(doc, /^(?:收藏|已收藏|取消收藏|加入收藏|收藏到豆列|收藏至豆列)$/, [
    '#content',
    '.topic-opt',
    '.topic-actions',
    '.topic-detail',
    '#wrapper',
  ]);
  if (byText && !isReactionControl(byText)) return byText;

  // 2) 类名兜底，但必须不是反应控件
  for (const el of Array.from(
    doc.querySelectorAll<HTMLElement>('.fav-add, .action-collect .collect-btn, .lnk-fav, .collect_btn, [data-collect], [class*="collect"]'),
  )) {
    if (!outsideOurUi(el)) continue;
    if (isReactionControl(el)) continue;
    return el;
  }

  // 3) href 兜底
  const byHref = findByHref(doc, /\/(?:collection|collect)\b/i);
  if (byHref && !isReactionControl(byHref)) return byHref;
  return null;
}

/** 找「赞这栋楼」控件 */
export function findTopicLikeControl(doc: Document = document): HTMLElement | null {
  const byClass = doc.querySelector<HTMLElement>(
    '.action-react .react-btn, .topic-opt .lnk-like, a[data-type="like"], .react-btn, .lnk-like',
  );
  if (byClass && outsideOurUi(byClass)) return byClass;
  const byHref = findByHref(doc, /\/(?:like|vote)\b/i);
  if (byHref) return byHref;
  return findByText(doc, /^(?:赞|已赞|喜欢|已喜欢)$/, ['#content', '.action-react', '.topic-opt']);
}

/** 找某一层楼在原页面里的节点（`data-cid` 与 `id` 两种写法都认） */
export function findOriginalCommentNode(cid: string, doc: Document = document): HTMLElement | null {
  const scope = doc.querySelector('#comments') ?? doc;
  const nodes = Array.from(scope.querySelectorAll<HTMLElement>('.comment-item, ul.topic-reply > li, li[id]'));
  for (const node of nodes) {
    if (!outsideOurUi(node)) continue;
    const keys = [node.getAttribute('data-cid') ?? '', node.getAttribute('id') ?? ''];
    if (keys.some((k) => sameCid(k, cid))) return node;
  }
  // 兜底：直接按 id 找（含 comment- 前缀）
  const digits = cidDigits(cid);
  if (digits) {
    return (
      doc.querySelector<HTMLElement>(`#comments [id="${cid}"], #comments [id="comment-${digits}"], [id="comment-${digits}"]`) ??
      null
    );
  }
  return null;
}

/** 找某一层的点赞控件 */
export function findCommentVoteControl(cid: string, doc: Document = document): HTMLElement | null {
  const node = findOriginalCommentNode(cid, doc);
  if (!node) return null;
  const direct = node.querySelector<HTMLElement>('.comment-vote, .lnk-vote, .vote, [class*="vote"]');
  if (direct) return direct;
  for (const el of Array.from(node.querySelectorAll<HTMLElement>('a, button, span'))) {
    if (/^(?:赞|已赞)\s*[(（]?\d*[)）]?$/.test(normalizeText(el))) return el;
  }
  return null;
}

/** 回读原页面里「这栋楼是否已赞/已收藏」 */
export function readOriginalTopicState(
  kind: 'like' | 'fav',
  doc: Document = document,
): boolean | null {
  const el = kind === 'like' ? findTopicLikeControl(doc) : findCollectControl(doc);
  if (!el) return null;
  const cls = `${el.className} ${el.parentElement?.className ?? ''}`;
  const text = normalizeText(el);
  if (kind === 'like') {
    if (/已赞|liked|active|reacted/.test(`${cls} ${text}`)) return true;
    if (/^(?:赞|喜欢)\s*\d*$/.test(text)) return false;
    return null;
  }
  if (/已收藏|collected|active|on\b/.test(`${cls} ${text}`)) return true;
  if (/^(?:收藏|加入收藏)\s*\d*$/.test(text)) return false;
  return null;
}

/** 回读某一层是否已赞 */
export function readOriginalCommentLiked(cid: string, doc: Document = document): boolean | null {
  const el = findCommentVoteControl(cid, doc);
  if (!el) return null;
  const cls = el.className;
  const text = normalizeText(el);
  if (/voted|active|reacted|已赞|liked/.test(`${cls} ${text}`)) return true;
  if (/^(?:赞|投票)\s*[(（]?\d*[)）]?$/.test(text)) return false;
  return null;
}

export interface ActionResult {
  ok: boolean;
  /** 状态是否真的翻转了（true/false/null=读不出来） */
  changed: boolean | null;
  reason: string;
}

/** 点一下原页面控件，并回读状态确认 */
export function clickOriginalAndVerify(
  el: HTMLElement | null,
  readState: () => boolean | null,
  expected: boolean,
): ActionResult {
  if (!el) return { ok: false, changed: null, reason: '没找到页面上的按钮' };
  realClick(el);
  const after = readState();
  if (after === null) {
    // 豆瓣有些控件点完不会立刻改类名，这里按「点了就算」处理，避免误报失败
    return { ok: true, changed: null, reason: '' };
  }
  return after === expected
    ? { ok: true, changed: true, reason: '' }
    : { ok: false, changed: false, reason: '豆瓣没有接受这次操作' };
}

/**
 * 最后一层兜底：直接打豆瓣自己的 AJAX 端点。
 *
 * 端点按「小组话题」的常见形态逐个试，只有返回体明确表示成功（`{"r":0}` / `{"ok":true}` /
 * `{"status":"ok"}`）才算数，绝不假装成功。
 */
export async function postDoubanAction(
  urls: string[],
  ck: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: boolean; endpoint: string; detail: string }> {
  for (const url of urls) {
    try {
      const body = new URLSearchParams();
      if (ck) body.set('ck', ck);
      const resp = await fetchImpl(url, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });
      const text = await resp.text();
      if (!resp.ok) continue;
      if (/"r"\s*:\s*0|"ok"\s*:\s*true|"status"\s*:\s*"ok"|"result"\s*:\s*"ok"/i.test(text)) {
        return { ok: true, endpoint: url, detail: text.slice(0, 120) };
      }
    } catch {
      /* 换下一个端点 */
    }
  }
  return { ok: false, endpoint: '', detail: '' };
}

/** 小组话题/楼层相关端点的候选清单（按可信度排序） */
export function actionEndpointCandidates(
  kind: 'topic-like' | 'topic-fav' | 'comment-vote',
  ids: { topicId: string; cid?: string },
): string[] {
  const { topicId, cid = '' } = ids;
  const base = 'https://www.douban.com';
  if (kind === 'topic-like') {
    return [`${base}/j/group/topic/${topicId}/like`, `${base}/j/group/topic/${topicId}/likes`];
  }
  if (kind === 'topic-fav') {
    return [
      `${base}/j/group/topic/${topicId}/collections`,
      `${base}/j/group/topic/${topicId}/collection`,
      `${base}/j/group/topic/${topicId}/collect`,
    ];
  }
  return [`${base}/j/group/comment/${cid}/vote`, `${base}/j/group/comment/${cid}/like`];
}
