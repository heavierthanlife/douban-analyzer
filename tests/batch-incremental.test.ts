import { afterEach, describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { createBatchPanel } from '../src/ui/panel/batch-panel.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;
const origChrome = (globalThis as unknown as { chrome?: unknown }).chrome;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
  (globalThis as unknown as { chrome?: unknown }).chrome = origChrome;
});

const GROUP_HTML = `<!doctype html><html><body>
  <div id="db-nav-group"></div>
  <h1>我离不开音综</h1>
  <table class="olt">
    <tr><td class="title"><a href="/group/topic/1/">从没分析过的新楼</a></td><td>3</td></tr>
    <tr><td class="title"><a href="/group/topic/2/">分析过而且有新回复</a></td><td>125</td></tr>
    <tr><td class="title"><a href="/group/topic/3/">分析过但没有新回复</a></td><td>90</td></tr>
  </table>
</body></html>`;

function bootPanel(): { dom: JSDOM; container: HTMLElement } {
  const dom = new JSDOM(GROUP_HTML, { url: 'https://www.douban.com/group/728481/' });
  (globalThis as unknown as { window: unknown }).window = dom.window;
  (globalThis as unknown as { document: unknown }).document = dom.window.document;
  (globalThis as unknown as { chrome: unknown }).chrome = {
    runtime: {
      sendMessage: async (msg: { type?: string }) => {
        if (msg?.type === 'batch:threads') {
          return {
            threads: [
              { topicId: '1', title: '从没分析过的新楼', url: '', replies: 3, lastReply: '2026-12-11 10:00' },
              { topicId: '2', title: '分析过而且有新回复', url: '', replies: 125, lastReply: '2026-12-11 11:00' },
              { topicId: '3', title: '分析过但没有新回复', url: '', replies: 90, lastReply: '2026-12-11 09:00' },
            ],
          };
        }
        if (msg?.type === 'batch:plan') {
          return {
            items: [
              { topicId: '1', title: '从没分析过的新楼', url: '', replies: 3, lastReply: '2026-12-11 10:00', state: 'pending', prevTotal: null, diff: 0, total: null, error: null },
              { topicId: '2', title: '分析过而且有新回复', url: '', replies: 125, lastReply: '2026-12-11 11:00', state: 'pending', prevTotal: 120, diff: 5, total: 120, error: null },
              { topicId: '3', title: '分析过但没有新回复', url: '', replies: 90, lastReply: '2026-12-11 09:00', state: 'pending', prevTotal: 90, diff: 0, total: 90, error: null },
            ],
          };
        }
        return { ok: true };
      },
    },
    storage: { local: { get: async () => ({}), set: async () => undefined } },
  };
  const container = dom.window.document.createElement('div');
  dom.window.document.body.appendChild(container);
  return { dom, container };
}

function checkedIds(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll<HTMLInputElement>('.da-batch-check'))
    .filter((c) => c.checked)
    .map((c) => c.dataset['id'] ?? '');
}

describe('批量分析：已分析标记 + 只增量跑新回复', () => {
  it('列出「已分析 N 层 / +M 新回复 / 无新回复」，并默认只勾没分析过和有新回复的楼', async () => {
    const { container } = bootPanel();
    const panel = createBatchPanel({ container, toast: () => undefined, onOpenHistory: () => undefined });
    await panel.refresh();

    expect(container.textContent).toContain('已分析 120层');
    expect(container.textContent).toContain('已分析 90层');
    expect(container.textContent).toContain('+5');
    expect(container.textContent).toContain('未分析');
    expect(container.textContent).toContain('只增量跑新楼层');
    expect(container.textContent).toContain('无新回复（自动跳过）');

    // 默认勾选：没分析过的 + 有新回复的
    expect(checkedIds(container).sort()).toEqual(['1', '2']);
  });

  it('点「🔁 只增量」只勾「已分析且新增回复」的楼', async () => {
    const { container } = bootPanel();
    const panel = createBatchPanel({ container, toast: () => undefined, onOpenHistory: () => undefined });
    await panel.refresh();

    const btn = container.querySelector<HTMLElement>('[data-batch-action="incremental"]')!;
    expect(btn.textContent).toContain('只增量 1');
    btn.click();

    expect(checkedIds(container)).toEqual(['2']);
  });

  it('确认页把「重分析」措辞改成「增量 +N」，并说明只送新楼层', async () => {
    const { container } = bootPanel();
    const panel = createBatchPanel({ container, toast: () => undefined, onOpenHistory: () => undefined });
    await panel.refresh();
    container.querySelector<HTMLElement>('[data-batch-action="incremental"]')!.click();
    container.querySelector<HTMLElement>('[data-batch-action="start"]')!.click();

    expect(container.textContent).toContain('🔁 增量 +5');
    expect(container.textContent).toContain('不是从头重跑');
  });
});
