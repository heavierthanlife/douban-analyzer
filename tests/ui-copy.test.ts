import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * 文案与"别自作主张"的回归。
 *
 * 真实反馈：
 *  1) 「离开这个页面也没关系」被理解成"可以离开整个豆瓣页面"，
 *     实际说的是分析小窗 —— 主语必须写清楚。
 *  2) 插件未经许可往桌面写了 douban-ai-history/自动备份-*.html，
 *     结果必须只存在扩展内部，导出由用户主动触发。
 */

const read = (p: string): string => readFileSync(p, 'utf8');

describe('文案：分得清"小窗"和"整个页面"', () => {
  const files = [
    'src/ui/panel/render.ts',
    'src/ui/panel/batch-panel.ts',
    'src/ui/panel/mount.ts',
  ];

  it('不再出现有歧义的「离开这个页面」', () => {
    for (const file of files) {
      expect(read(file), file).not.toContain('离开这个页面');
    }
  });

  it('后台任务的说明明确写"这个小窗/面板"', () => {
    const all = files.map(read).join('\n');
    expect(all).toMatch(/关掉这个小窗/);
    expect(all).toMatch(/再点开还在|任务在后台跑/);
  });
});

describe('结果只存扩展内部，导出必须用户主动触发', () => {
  const background = read('src/background/index.ts');

  it('分析流程里不再调用自动备份', () => {
    // import 一行 + backup:now 里一次调用；分析流程里不允许出现
    const hits = background.split('maybeAutoBackup').length - 1;
    expect(hits).toBe(2);
    const analyzeBlock = background.slice(
      background.indexOf('async function analyzeTopic'),
      background.indexOf('function toPayload'),
    );
    expect(analyzeBlock).not.toContain('maybeAutoBackup');
    expect(background).toContain("case 'backup:now'");
    expect(background).not.toContain('自动备份 ${res.count} 条');
  });

  it('设置页不再有"每天自动备份"开关', () => {
    const html = read('src/pages/options.html');
    expect(html).not.toContain('set-autobackup');
    expect(html).toContain('不会自己往桌面或下载目录写任何文件');
  });

  it('结果页明确告知结果存在哪', () => {
    const render = read('src/ui/panel/render.ts');
    expect(render).toContain('结果已存在扩展内部（历史记录），不会自动下载任何文件');
  });
});


describe('安装/更新后自动打开设置页', () => {
  it('onInstalled 在 install/update 时调用 openOptionsPage', () => {
    const bg = read('src/background/index.ts');
    expect(bg).toContain("details.reason === 'install' || details.reason === 'update'");
    expect(bg).toContain('chrome.runtime.openOptionsPage()');
  });
});
