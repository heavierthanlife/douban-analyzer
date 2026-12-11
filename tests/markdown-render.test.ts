import { describe, expect, it } from 'vitest';
import { renderFollowupMarkdown } from '../src/shared/markdown-render.js';

/**
 * 追问回答的 Markdown 渲染。
 * 模型输出不可信：所有标签必须先转义，再按白名单加回 <strong>/<ul>/<li> 等。
 */

describe('追问 Markdown 渲染', () => {
  it('加粗、行内代码、列表、标题', () => {
    const html = renderFollowupMarkdown(
      ['## 结论', '**周可可**唱得稳，`#812` 说得好', '- 第一点', '- 第二点', '1. 有序一'].join('\n'),
    );
    expect(html).toContain('<h3>结论</h3>');
    expect(html).toContain('<strong>周可可</strong>');
    expect(html).toContain('<code>#812</code>');
    expect(html).toContain('<ul><li>第一点</li><li>第二点</li></ul>');
    expect(html).toContain('<ol><li>有序一</li></ol>');
  });

  it('HTML 注入被转义，不会生成真实标签', () => {
    const html = renderFollowupMarkdown('<img src=x onerror="alert(1)"> **ok**');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img');
    expect(html).toContain('<strong>ok</strong>');
  });

  it('只把上下文里存在的楼层变成可点按钮', () => {
    const html = renderFollowupMarkdown('见 #812 与 #9999', {
      floorLink: (n) => n === 812,
    });
    expect(html).toContain('data-floor="812"');
    expect(html).not.toContain('data-floor="9999"');
    expect(html).toContain('#9999');
  });

  it('不给 floorLink 时楼层保持纯文本', () => {
    const html = renderFollowupMarkdown('见 #812');
    expect(html).not.toContain('data-floor');
    expect(html).toContain('#812');
  });

  it('空输入返回空串，不抛错', () => {
    expect(renderFollowupMarkdown('')).toBe('');
    expect(renderFollowupMarkdown(undefined as never)).toBe('');
  });

  it('组内汇总用到的引用块、分割线与列表两行缩进能正常渲染', () => {
    const html = renderFollowupMarkdown(
      [
        '> 覆盖 3 个帖子',
        '- **帖一**（20 层）',
        '  一句话总结',
        '---',
      ].join('\n'),
    );
    expect(html).toContain('<blockquote>覆盖 3 个帖子</blockquote>');
    expect(html).toContain('<strong>帖一</strong>（20 层）<div class="da-md-sub">一句话总结</div>');
    expect(html).toContain('<hr />');
  });
});
