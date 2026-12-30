/**
 * 豆瓣小组 URL 解析（纯函数、无 DOM / 无 AI 依赖）。
 *
 * 放在 shared 下：既供扩展/面板的 group-scan 使用，也供 Android 准原生解析器使用，
 * 避免 reader 变体为了一个正则把整个 ui/panel 模块拖进打包依赖图。
 */

/** 豆瓣 /group/<slug>/ 下不是具体小组的保留子路由 */
const RESERVED_GROUP_PATHS = new Set([
  'topic',
  'search',
  'mine',
  'explore',
  'people',
  'all',
  'new_topic',
  'invitation',
  'join',
  'about',
  'manage',
  'rec',
  'rss',
]);

/**
 * 判断 URL 是否是一个豆瓣小组主页/讨论列表页（兼容数字 ID 和字母个性域名）。
 * 注意排除 /group/topic/、/group/search、/group/mine 等保留路由。
 */
export function matchGroupSlug(urlOrPath: string): string {
  let pathname = urlOrPath;
  try {
    if (/^https?:\/\//i.test(urlOrPath)) pathname = new URL(urlOrPath).pathname;
  } catch {
    /* 按原始串匹配 */
  }
  const m = pathname.match(/^\/group\/([a-zA-Z0-9_-]+)(?:\/(?:discussion)?)?(?:\/|$)/);
  const slug = m?.[1] ?? '';
  if (!slug || RESERVED_GROUP_PATHS.has(slug.toLowerCase())) return '';
  return slug;
}
