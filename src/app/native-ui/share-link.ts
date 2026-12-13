/**
 * 帖子分享链接：完全按豆瓣自己的格式来，避免「发出去在官方 App 里打不开」。
 *
 * 豆瓣官方的分享链接有两种：
 *  1. App 专用壳（官方分享面板用的就是这个，App 一定认）
 *     https://www.douban.com/doubanapp/dispatch?uri=/group/topic/<id>/&dt_dapp=1
 *  2. 纯网页链接（浏览器能开，装了 App 时也会被通用链接接住）
 *     https://www.douban.com/group/topic/<id>/
 *
 * 刻意**不带** `_spm_id` / `_i` 这类用户级追踪参数：那是别人的账号指纹，
 * 转发出去没必要跟着跑。
 */

const TOPIC_PATH = (topicId: string): string => `/group/topic/${encodeURIComponent(topicId)}/`;

/** App 内打开的官方链接（默认分享这种） */
export function appShareUrl(topicId: string): string {
  return `https://www.douban.com/doubanapp/dispatch?uri=${TOPIC_PATH(topicId)}&dt_dapp=1`;
}

/** 纯网页链接 */
export function webShareUrl(topicId: string): string {
  return `https://www.douban.com${TOPIC_PATH(topicId)}`;
}

/** 发群里用的整段文本：标题 + 链接 */
export function shareText(title: string, link: string, groupName = ''): string {
  const head = groupName ? `《${title}》 - ${groupName}（豆瓣小组）` : `《${title}》 - 豆瓣小组`;
  return `${head}\n${link}`;
}

interface Bridge {
  copyText?: (text: string) => void;
  shareText?: (title: string, text: string) => void;
}

function bridge(): Bridge | undefined {
  return (window as unknown as { __DA_ANDROID__?: Bridge }).__DA_ANDROID__;
}

/** 复制到剪贴板：优先走原生桥，其次 Clipboard API，最后退回 textarea 选中复制 */
export async function copyText(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    bridge()?.copyText?.(text);
    if (bridge()?.copyText) return true;
  } catch {
    /* 桥挂了就往下走 */
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 没权限继续 */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

/** 调系统分享面板（微信 / QQ / 其他）；没有原生桥就返回 false，由调用方退回复制 */
export function shareViaSystem(title: string, text: string): boolean {
  const fn = bridge()?.shareText;
  if (!fn) return false;
  try {
    fn(title, text);
    return true;
  } catch {
    return false;
  }
}
