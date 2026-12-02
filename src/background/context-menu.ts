/**
 * 右键菜单：「加入本组代号词典」。
 *
 * MV3 的 service worker 会被回收，菜单要在每次启动时重建；
 * 注册逻辑做成幂等（先 removeAll 再 create），重复调用不会出现重复菜单。
 */

export const LEXICON_MENU_ID = 'da-add-lexicon';

export interface MenuApi {
  removeAll(callback: () => void): void;
  create(props: { id: string; title: string; contexts: Array<'selection'> }): unknown;
}

export function registerLexiconContextMenu(api: MenuApi): void {
  api.removeAll(() => {
    api.create({
      id: LEXICON_MENU_ID,
      title: '加入本组代号词典',
      contexts: ['selection'],
    });
  });
}

/**
 * 菜单点击 → 转发给页面里的 content script。
 * 返回 true 表示这条菜单点击确实转发了（false = 不是我们的菜单 / 没选中文字 / 拿不到 tab）。
 */
export function handleContextMenuClick(
  info: { menuItemId: string | number; selectionText?: string },
  tab: { id?: number } | undefined,
  send: (tabId: number, message: { type: string; text: string }) => void,
): boolean {
  if (info.menuItemId !== LEXICON_MENU_ID) return false;
  const text = (info.selectionText ?? '').trim();
  if (!text || tab?.id === undefined) return false;
  send(tab.id, { type: 'da:selection-add', text });
  return true;
}
