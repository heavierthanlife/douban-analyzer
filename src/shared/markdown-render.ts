import { escapeHtml } from './text.js';

/**
 * 极简 Markdown → HTML（只覆盖模型回答里真正会出现的语法）。
 *
 * 为什么不用完整解析器：① 不引依赖；② 追问回答是模型生成的，
 * **必须全量转义后再上标签**，宁可少渲染几种语法，也不能让 HTML 进来。
 */

export interface MarkdownRenderOptions {
  /** 把 #812 这类楼层号变成可点按钮；返回 false 表示这个楼层不在上下文里 */
  floorLink?: (floor: number) => boolean;
}

function inlineFormat(text: string, opts: MarkdownRenderOptions): string {
  let out = escapeHtml(text);
  // 行内代码优先，避免里面的 * 被当成强调
  out = out.replace(/`([^`\n]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[\s(（])\*([^*\n]+)\*/g, '$1<em>$2</em>');

  if (opts.floorLink) {
    out = out.replace(/(?:#|第\s*)(\d{1,6})(?:\s*(?:楼|层))?/g, (whole, digits: string) => {
      const floor = Number(digits);
      if (!Number.isFinite(floor) || !opts.floorLink!(floor)) return whole;
      return `<button class="da-cite" data-action="cite" data-floor="${floor}">${whole.trim()}</button>`;
    });
  }
  return out;
}

/** 渲染回答：支持标题、无序/有序列表、段落、加粗、斜体、行内代码 */
export function renderFollowupMarkdown(
  markdown: string,
  opts: MarkdownRenderOptions = {},
): string {
  const lines = String(markdown ?? '').replace(/\r/g, '').split('\n');
  const html: string[] = [];
  let list: { type: 'ul' | 'ol'; items: string[] } | null = null;

  const flushList = (): void => {
    if (!list) return;
    html.push(
      `<${list.type}>${list.items.map((i) => `<li>${i}</li>`).join('')}</${list.type}>`,
    );
    list = null;
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flushList();
      continue;
    }
    const heading = /^(#{1,4})\s+(.*)$/.exec(line);
    if (heading) {
      flushList();
      // ## → h3，### → h4：再大的标题也不抢面板自己的层级
      const level = heading[1]!.length <= 2 ? 3 : 4;
      html.push(`<h${level}>${inlineFormat(heading[2]!.trim(), opts)}</h${level}>`);
      continue;
    }
    if (/^-{3,}$/.test(line.trim())) {
      flushList();
      html.push('<hr />');
      continue;
    }
    const bq = /^>\s?(.*)$/.exec(line);
    if (bq) {
      flushList();
      html.push(`<blockquote>${inlineFormat(bq[1]!.trim(), opts)}</blockquote>`);
      continue;
    }
    const ul = /^\s*[-*+]\s+(.*)$/.exec(line);
    if (ul) {
      if (!list || list.type !== 'ul') {
        flushList();
        list = { type: 'ul', items: [] };
      }
      list.items.push(inlineFormat(ul[1]!.trim(), opts));
      continue;
    }
    const ol = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (ol) {
      if (!list || list.type !== 'ol') {
        flushList();
        list = { type: 'ol', items: [] };
      }
      list.items.push(inlineFormat(ol[1]!.trim(), opts));
      continue;
    }
    if (list && list.items.length > 0 && /^\s{2,}\S/.test(raw)) {
      const idx = list.items.length - 1;
      list.items[idx] = `${list.items[idx]}<div class="da-md-sub">${inlineFormat(line.trim(), opts)}</div>`;
      continue;
    }
    flushList();
    html.push(`<p>${inlineFormat(line.trim(), opts)}</p>`);
  }
  flushList();
  return html.join('');
}
