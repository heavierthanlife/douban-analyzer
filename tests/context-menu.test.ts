import { describe, expect, it } from 'vitest';
import {
  LEXICON_MENU_ID,
  handleContextMenuClick,
  registerLexiconContextMenu,
} from '../src/background/context-menu.js';

/**
 * 右键「加入本组代号词典」的两个纯函数：
 * 1) 注册必须幂等——MV3 的 SW 每次启动都会重新跑，不 removeAll 会叠出重复菜单；
 * 2) 点击只认我们这一个菜单项，且没有选区/没有 tab 时不能瞎转发。
 */

describe('右键菜单：注册', () => {
  it('先清空再创建，重复注册不会叠加', () => {
    const calls: string[] = [];
    const created: { id: string; title: string; contexts: string[] }[] = [];
    const api = {
      removeAll: (cb: () => void) => {
        calls.push('removeAll');
        cb();
      },
      create: (props: { id: string; title: string; contexts: string[] }) => {
        calls.push('create');
        created.push(props);
      },
    };
    registerLexiconContextMenu(api);
    registerLexiconContextMenu(api);
    expect(calls).toEqual(['removeAll', 'create', 'removeAll', 'create']);
    expect(created[0]).toEqual({
      id: LEXICON_MENU_ID,
      title: '加入本组代号词典',
      contexts: ['selection'],
    });
  });
});

describe('右键菜单：点击转发', () => {
  it('只转发我们的菜单项，选区去掉首尾空白', () => {
    const sent: { tabId: number; message: { type: string; text: string } }[] = [];
    const ok = handleContextMenuClick(
      { menuItemId: LEXICON_MENU_ID, selectionText: '  土土 ' },
      { id: 7 },
      (tabId, message) => sent.push({ tabId, message }),
    );
    expect(ok).toBe(true);
    expect(sent).toEqual([{ tabId: 7, message: { type: 'da:selection-add', text: '土土' } }]);
  });

  it('别的菜单项 / 空选区 / 没有 tab 都不转发', () => {
    const sent: unknown[] = [];
    const send = (...args: unknown[]) => sent.push(args);
    expect(handleContextMenuClick({ menuItemId: 'other', selectionText: 'x' }, { id: 1 }, send)).toBe(
      false,
    );
    expect(
      handleContextMenuClick({ menuItemId: LEXICON_MENU_ID, selectionText: '   ' }, { id: 1 }, send),
    ).toBe(false);
    expect(
      handleContextMenuClick({ menuItemId: LEXICON_MENU_ID, selectionText: 'x' }, undefined, send),
    ).toBe(false);
    expect(sent).toEqual([]);
  });
});
