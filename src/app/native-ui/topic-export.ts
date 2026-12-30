/**
 * 帖子纯本地离线导出（Markdown / 单文件离线 HTML）。
 *
 * 零 AI、零外链依赖：
 *  - Markdown 适合 Obsidian / Notion 留档，或直接复制到任意外部 AI 网页自己做深度分析；
 *  - 单文件 HTML 内置简洁明暗样式 + 顶部统计概览 + 离线「只看楼主 / 关键词过滤」小工具，双击即可离线阅读。
 */
import type { ParsedTopicComment, ParsedTopicPost } from './topic-parser.js';
import { HOT_LIKE_MIN, computeTopicInsights, stripHtmlTags } from './topic-stats.js';

export interface TopicExportOptions {
  loadedPages: number;
  totalPages: number;
  exportedAt?: number;
  includeStats?: boolean;
}

function escapeHtml(s: string): string {
  return (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Markdown 里对正文/标题做 HTML 转义，防止评论中的 <script> / <img onerror> 被阅读器当标签执行 */
function escapeMdHtml(s: string): string {
  return (s || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function isHttpImageUrl(url: string): boolean {
  return /^https?:\/\//i.test((url || '').trim());
}

/** 同一批评论在一份导出里只剥离一次 HTML（统计与正文共用缓存） */
function makeTextExtractor(): (c: ParsedTopicComment) => string {
  const cache = new WeakMap<ParsedTopicComment, string>();
  return (c: ParsedTopicComment): string => {
    const hit = cache.get(c);
    if (hit !== undefined) return hit;
    const text = stripHtmlTags(c.contentHtml);
    cache.set(c, text);
    return text;
  };
}

function imageHtml(url: string): string {
  if (!isHttpImageUrl(url)) return '';
  const safe = escapeHtml(url);
  return `<a href="${safe}" target="_blank" rel="noreferrer"><img src="${safe}" loading="lazy" alt=""></a>`;
}

function formatDateStamp(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => (n < 10 ? `0${n}` : String(n));
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** 构造安全的导出文件名 */
export function buildTopicExportFilename(post: Pick<ParsedTopicPost, 'title' | 'topicId'>, ext: 'md' | 'html'): string {
  const cleanTitle = (post.title || '豆瓣话题')
    .replace(/[\\/:*?"<>|\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 32);
  const tid = (post.topicId || '0').replace(/\D+/g, '') || '0';
  return `豆瓣-${cleanTitle || '话题'}-${tid}.${ext}`;
}

/** 导出整楼为干净 Markdown */
export function exportTopicMarkdown(
  post: ParsedTopicPost,
  comments: ParsedTopicComment[],
  opts: TopicExportOptions,
): string {
  const now = opts.exportedAt ?? Date.now();
  const textOf = makeTextExtractor();
  const lines: string[] = [];
  lines.push(`# ${escapeMdHtml(post.title || '豆瓣话题')}`);
  lines.push('');
  const metaParts: string[] = [];
  if (post.groupName) metaParts.push(`- 小组：${escapeMdHtml(post.groupName)}`);
  metaParts.push(`- 楼主：${escapeMdHtml(post.authorName || '匿名')}${post.ipLocation ? `（${escapeMdHtml(post.ipLocation)}）` : ''}`);
  if (post.createTime) metaParts.push(`- 发帖时间：${escapeMdHtml(post.createTime)}`);
  if (post.url) metaParts.push(`- 原帖链接：${escapeMdHtml(post.url)}`);
  metaParts.push(`- 导出范围：${comments.length} 层（已缓存 ${opts.loadedPages}/${opts.totalPages} 页）· 导出于 ${formatDateStamp(now)}`);
  lines.push(...metaParts, '');

  if (opts.includeStats !== false && comments.length > 0) {
    const ins = computeTopicInsights(post, comments, {
      loadedPages: opts.loadedPages,
      totalPages: opts.totalPages,
      textOf,
    });
    const top5 = ins.topSpeakers
      .slice(0, 5)
      .map((s) => `${escapeMdHtml(s.authorName)}${s.isOp ? '[楼主]' : ''}(${s.count}层/${s.sharePct}%)`)
      .join('、');
    const ip5 = ins.ipLocations
      .slice(0, 5)
      .map((i) => `${escapeMdHtml(i.location)}(${i.count})`)
      .join('、');
    lines.push('## 本楼统计');
    lines.push('');
    lines.push(
      `- 发言人数：${ins.uniqueSpeakers} 人 · 楼主回复：${ins.opFloors} 层 · 含图：${ins.imageFloors} 层（共 ${ins.totalImages} 张图） · 累计获赞：${ins.totalLikes} · 时间跨度：${ins.spanLabel}`,
    );
    if (top5) lines.push(`- 活跃发言 Top5：${top5}`);
    if (ip5) lines.push(`- IP 属地 Top5：${ip5}`);
    lines.push('');
  }

  lines.push('## 主楼');
  lines.push('');
  const opText = escapeMdHtml(stripHtmlTags(post.contentHtml));
  if (opText) lines.push(opText, '');
  if (post.images.length > 0) {
    let imgNo = 0;
    for (const u of post.images) {
      if (!isHttpImageUrl(u)) continue;
      imgNo += 1;
      lines.push(`![主楼配图${imgNo}](${u})`);
    }
    if (imgNo > 0) lines.push('');
  }

  lines.push(`## 回复（${comments.length} 层）`);
  lines.push('');
  for (const c of comments) {
    const header = [
      `### #${c.floor} ${escapeMdHtml(c.authorName || '匿名')}${c.isOp ? ' [楼主]' : ''}`,
      escapeMdHtml(c.createdAt || ''),
      escapeMdHtml(c.ipLocation || ''),
      c.likes > 0 ? `👍${c.likes}` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    lines.push(header);
    if (c.quoteText) {
      const qLine = c.quoteAuthor
        ? `> 引用 ${escapeMdHtml(c.quoteAuthor)}：${escapeMdHtml(c.quoteText)}`
        : `> 引用：${escapeMdHtml(c.quoteText)}`;
      lines.push(qLine);
    }
    const body = escapeMdHtml(textOf(c));
    if (body) lines.push(body);
    if (c.images.length > 0) {
      let imgNo = 0;
      for (const u of c.images) {
        if (!isHttpImageUrl(u)) continue;
        imgNo += 1;
        lines.push(`![#${c.floor}配图${imgNo}](${u})`);
      }
    }
    lines.push('');
  }
  return lines.join('\n');
}

/** 导出单文件离线 HTML 存档（自带轻量明暗排版、统计概览与本地筛选） */
export function exportTopicHtml(
  post: ParsedTopicPost,
  comments: ParsedTopicComment[],
  opts: TopicExportOptions,
): string {
  const now = opts.exportedAt ?? Date.now();
  const textOf = makeTextExtractor();
  const ins = computeTopicInsights(post, comments, {
    loadedPages: opts.loadedPages,
    totalPages: opts.totalPages,
    textOf,
  });
  const opBody = escapeHtml(stripHtmlTags(post.contentHtml)).replace(/\n/g, '<br>');
  const opImgs = post.images.map((u) => imageHtml(u)).join('');

  const top5Html = ins.topSpeakers
    .slice(0, 8)
    .map(
      (s) =>
        `<span class="pill">${escapeHtml(s.authorName)}${s.isOp ? ' <b>楼主</b>' : ''} · ${s.count}层 (${s.sharePct}%)</span>`,
    )
    .join('');

  const rowsHtml = comments
    .map((c) => {
      const body = escapeHtml(textOf(c)).replace(/\n/g, '<br>');
      const imgs = c.images.map((u) => imageHtml(u)).join('');
      const safeFloor = escapeHtml(String(c.floor));
      const safeLikes = escapeHtml(String(c.likes));
      const hasValidImage = c.images.some(isHttpImageUrl);
      const quote = c.quoteText
        ? `<blockquote class="quote">${c.quoteAuthor ? `<strong>${escapeHtml(c.quoteAuthor)}：</strong>` : ''}${escapeHtml(c.quoteText)}</blockquote>`
        : '';
      return `<article class="cmt" id="floor-${safeFloor}" data-op="${c.isOp ? '1' : '0'}" data-img="${hasValidImage ? '1' : '0'}" data-likes="${safeLikes}">
  <header class="cmt-hd">
    <span class="floor">#${safeFloor}</span>
    <strong class="author">${escapeHtml(c.authorName || '匿名')}${c.isOp ? '<i class="badge">楼主</i>' : ''}</strong>
    <span class="meta">${escapeHtml(c.createdAt || '')}${c.ipLocation ? ` · ${escapeHtml(c.ipLocation)}` : ''}</span>
    ${c.likes > 0 ? `<span class="likes">👍 ${safeLikes}</span>` : ''}
  </header>
  ${quote}
  ${body ? `<div class="body">${body}</div>` : ''}
  ${imgs ? `<div class="imgs">${imgs}</div>` : ''}
</article>`;
    })
    .join('\n');

  const safeTitle = escapeHtml(post.title || '豆瓣话题');
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${safeTitle} · 离线存档</title>
<style>
:root{--bg:#f5f6f7;--card:#fff;--fg:#1f2328;--muted:#68717a;--line:#e5e7eb;--accent:#007722;--quote:#f2f4f6}
@media(prefers-color-scheme:dark){:root{--bg:#121417;--card:#1b1e23;--fg:#e6edf3;--muted:#8b949e;--line:#2d333b;--accent:#43c66b;--quote:#22272e}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.65 system-ui,-apple-system,sans-serif}
.wrap{max-width:820px;margin:0 auto;padding:16px 12px 48px}
.card,.cmt{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin-bottom:10px}
h1{margin:0 0 8px;font-size:20px;line-height:1.35}
.meta{font-size:12px;color:var(--muted)}
.pills{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.pill{font-size:12px;padding:2px 8px;border-radius:999px;background:var(--quote);color:var(--fg)}
.bar{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 10px;margin:10px 0;background:var(--card);border:1px solid var(--line);border-radius:10px}
.bar input{flex:1;min-width:140px;padding:6px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--fg);font:inherit}
.bar button{padding:5px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--fg);cursor:pointer;font-size:12.5px}
.bar button.on{background:var(--accent);color:#fff;border-color:var(--accent)}
.cmt-hd{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px}
.floor{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
.badge{font-style:normal;font-size:11px;padding:1px 5px;margin-left:4px;border-radius:4px;background:var(--accent);color:#fff}
.likes{margin-left:auto;font-size:12px;color:var(--muted)}
.quote{margin:4px 0 8px;padding:6px 10px;border-left:3px solid var(--accent);background:var(--quote);border-radius:6px;font-size:13px;color:var(--muted)}
.body{word-break:break-word}
.imgs{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.imgs img{max-width:220px;max-height:220px;border-radius:8px;object-fit:cover}
</style>
</head>
<body>
<div class="wrap">
  <section class="card">
    <div class="meta">${escapeHtml(post.groupName || '豆瓣小组')} · 导出于 ${escapeHtml(formatDateStamp(now))} · 覆盖 ${opts.loadedPages}/${opts.totalPages} 页（${comments.length} 层）</div>
    <h1>${safeTitle}</h1>
    <div class="meta">楼主：${escapeHtml(post.authorName || '匿名')}${post.createTime ? ` · ${escapeHtml(post.createTime)}` : ''}${post.ipLocation ? ` · ${escapeHtml(post.ipLocation)}` : ''}${post.url ? ` · <a href="${escapeHtml(post.url)}" target="_blank" rel="noreferrer">查看原帖</a>` : ''}</div>
    ${opBody ? `<div class="body" style="margin-top:10px">${opBody}</div>` : ''}
    ${opImgs ? `<div class="imgs">${opImgs}</div>` : ''}
    <div class="meta" style="margin-top:10px">统计：${ins.uniqueSpeakers} 人发言 · 楼主 ${ins.opFloors} 层 · 含图 ${ins.imageFloors} 层（${ins.totalImages} 图）· 累计获赞 ${ins.totalLikes} · 跨度 ${escapeHtml(ins.spanLabel)}</div>
    ${top5Html ? `<div class="pills">${top5Html}</div>` : ''}
  </section>
  <div class="bar">
    <input id="q" placeholder="筛选关键词或作者名…" />
    <button data-f="all" class="on">全部</button>
    <button data-f="op">只看楼主</button>
    <button data-f="img">只看含图</button>
    <button data-f="hot">高赞</button>
    <span id="cnt" class="meta"></span>
  </div>
  <main id="list">
${rowsHtml}
  </main>
</div>
<script>
(function(){
  var mode='all',q=document.getElementById('q'),cnt=document.getElementById('cnt'),rows=Array.from(document.querySelectorAll('.cmt'));
  function apply(){
    var terms=(q.value||'').trim().toLowerCase().split(/\\s+/).filter(Boolean),shown=0;
    for(var i=0;i<rows.length;i++){
      var el=rows[i],ok=true;
      if(mode==='op'&&el.dataset.op!=='1')ok=false;
      else if(mode==='img'&&el.dataset.img!=='1')ok=false;
      else if(mode==='hot'&&(Number(el.dataset.likes)||0)<${HOT_LIKE_MIN})ok=false;
      if(ok&&terms.length){var txt=(el.textContent||'').toLowerCase();for(var j=0;j<terms.length;j++){if(txt.indexOf(terms[j])<0){ok=false;break;}}}
      el.hidden=!ok;if(ok)shown++;
    }
    cnt.textContent=shown+'/'+rows.length+' 层';
  }
  q.addEventListener('input',apply);
  document.querySelectorAll('.bar button').forEach(function(b){
    b.addEventListener('click',function(){
      mode=b.dataset.f||'all';
      document.querySelectorAll('.bar button').forEach(function(x){x.classList.toggle('on',x===b);});
      apply();
    });
  });
  apply();
})();
</script>
</body>
</html>
`;
}
