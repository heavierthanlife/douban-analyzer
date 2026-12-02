const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

/**
 * 弹窗跟插件主题走：读 storage.darkMode（面板里 🌙/☀️ 写的同一个键），
 * 没设置过才跟随系统。之前只认系统偏好，所以「不管明暗弹窗都是暗的」。
 */
async function initTheme(): Promise<void> {
  // 默认亮色；只有用户主动切过才变暗，不跟随系统偏好
  let current = false;
  try {
    const stored = (await chrome.storage.local.get(['darkMode']))['darkMode'];
    if (typeof stored === 'boolean') current = stored;
  } catch {
    /* 读不到就保持亮色 */
  }
  document.body.classList.toggle('dark', current);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !('darkMode' in changes)) return;
    document.body.classList.toggle('dark', changes['darkMode']?.newValue === true);
  });
}

void initTheme();

interface ProviderInfo {
  providerName: string;
  model: string;
  hasKey: boolean;
  permission: boolean;
  originPattern: string;
}

interface TaskSnap {
  state: string;
  percent: number;
  message: string;
  title: string;
}

interface BatchSnap {
  phase: string;
  doneCount: number;
  failedCount: number;
  items: unknown[];
}

function setText(id: string, text: string): void {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

async function send<T>(msg: unknown): Promise<T> {
  return (await chrome.runtime.sendMessage(msg)) as T;
}

function download(filename: string, content: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function activeTab(): Promise<chrome.tabs.Tab | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function pageKindOf(url: string | undefined): 'topic' | 'group' | 'other' {
  if (!url) return 'other';
  if (/douban\.com\/group\/topic\/\d+/.test(url)) return 'topic';
  if (/douban\.com\/group\/\d+/.test(url)) return 'group';
  return 'other';
}

async function refresh(): Promise<void> {
  try {
    const info = await send<ProviderInfo & { ok?: boolean }>({ type: 'providers:info' });
    setText('p-name', info.providerName ?? '—');
    setText('p-model', info.model || '（未选）');
    setText('p-key', info.hasKey ? '已配置' : '未配置');
    setText('p-perm', info.permission ? '已授权' : '未授权');

    const tab = await activeTab();
    const kind = pageKindOf(tab?.url);
    setText(
      'page-kind',
      kind === 'topic' ? '帖子详情' : kind === 'group' ? '小组列表' : '不是豆瓣小组页',
    );
    setText('p-ver', `v${chrome.runtime.getManifest().version}`);

    const analyzeBtn = $<HTMLButtonElement>('act-analyze');
    const batchBtn = $<HTMLButtonElement>('act-batch');
    const panelBtn = $<HTMLButtonElement>('act-panel');
    analyzeBtn.disabled = kind !== 'topic' || !info.hasKey || !info.model;
    analyzeBtn.textContent = kind === 'group' ? '小组页：用「批量分析」' : '分析当前帖子';
    batchBtn.hidden = kind !== 'group';
    batchBtn.disabled = kind !== 'group';
    panelBtn.disabled = kind === 'other';

    let taskLabel = '空闲';
    let busy = false;
    if (kind === 'topic' && tab?.url) {
      const topicId = tab.url.match(/\/topic\/(\d+)/)?.[1] ?? '';
      if (topicId) {
        const res = await send<{ task: TaskSnap | null }>({ type: 'task:state', topicId });
        const task = res.task;
        if (task?.state === 'running' || task?.state === 'queued') {
          taskLabel = `运行中 ${task.percent}%`;
          busy = true;
        } else if (task?.state === 'paused') {
          taskLabel = '已暂停（点面板继续）';
          busy = true;
        } else if (task?.state === 'done') {
          taskLabel = '已完成（可看结果）';
        } else if (task?.state === 'error' || task?.state === 'interrupted') {
          taskLabel = '上次失败，可重试';
        }
      }
    } else if (kind === 'group') {
      const res = await send<{ batch: BatchSnap | null }>({ type: 'batch:state' });
      const batch = res.batch;
      if (batch?.phase === 'running') {
        taskLabel = `批量运行中 ${batch.doneCount}/${batch.items.length}`;
        busy = true;
      } else if (batch?.phase === 'paused') {
        taskLabel = '批量已暂停';
        busy = true;
      } else if (batch?.phase === 'done') {
        taskLabel = '批量已完成';
      }
    }
    const stateEl = $('task-state');
    stateEl.innerHTML = `<span class="pill${busy ? ' busy' : ''}">${taskLabel}</span>`;

    const stats = await send<{ count: number; lastExportTime: number }>({ type: 'history:stats' });
    setText('h-count', `${stats.count} 条`);
    setText(
      'h-backup',
      stats.lastExportTime ? new Date(stats.lastExportTime).toLocaleString('zh-CN') : '还没有备份',
    );

    setText(
      'hint',
      !info.hasKey
        ? '还没配置 API Key，先打开设置页'
        : !info.model
          ? '还没选择模型，先打开设置页'
          : !info.permission
            ? `未授权访问 ${info.originPattern}，请在设置页点保存并授权`
            : '',
    );
  } catch (err) {
    setText('hint', `读取失败：${err instanceof Error ? err.message : String(err)}`);
  }
}

async function openInPanel(target: 'panel' | 'history' | 'batch' | 'lexicon'): Promise<void> {
  const tab = await activeTab();
  if (!tab?.id) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'panel:open', target });
    window.close();
  } catch {
    setText('hint', '页面还没加载扩展脚本，刷新一下试试');
  }
}

$('act-analyze').addEventListener('click', () => {
  void (async () => {
    const tab = await activeTab();
    if (!tab?.id) return;
    try {
      await chrome.tabs.sendMessage(tab.id, { type: 'panel:open', target: 'panel' });
      await chrome.tabs.sendMessage(tab.id, { type: 'trigger-analysis' });
      window.close();
    } catch {
      setText('hint', '页面还没加载扩展脚本，刷新一下试试');
    }
  })();
});

$('act-batch').addEventListener('click', () => void openInPanel('batch'));
$('act-panel').addEventListener('click', () => void openInPanel('panel'));
$('act-history').addEventListener('click', () => void openInPanel('history'));
$('act-lexicon').addEventListener('click', () => void openInPanel('lexicon'));

$('act-export').addEventListener('click', () => {
  void (async () => {
    try {
      const res = await send<{ html: string; count: number }>({ type: 'history:exportHtml' });
      if (!res.count) {
        setText('hint', '还没有历史记录');
        return;
      }
      download(`douban-ai-history-${new Date().toISOString().slice(0, 10)}.html`, res.html, 'text/html;charset=utf-8');
      setText('hint', `已导出 ${res.count} 条到下载目录`);
      await refresh();
    } catch (err) {
      setText('hint', `导出失败：${err instanceof Error ? err.message : String(err)}`);
    }
  })();
});

$('act-backup').addEventListener('click', () => {
  void (async () => {
    try {
      const res = await send<{ ok: boolean; count?: number; skipped?: string }>({ type: 'backup:now' });
      setText('hint', res.ok ? `已备份 ${res.count} 条` : res.skipped ?? '备份失败');
      await refresh();
    } catch (err) {
      setText('hint', `备份失败：${err instanceof Error ? err.message : String(err)}`);
    }
  })();
});

$('act-import').addEventListener('click', () => $('import-file').click());

$('import-file').addEventListener('change', () => {
  void (async () => {
    const input = $('import-file') as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      let entries: unknown[] = [];
      if (/\.html?$/i.test(file.name)) {
        const parsed = await send<{ entries: unknown[] }>({ type: 'history:parseHtml', text });
        entries = parsed.entries ?? [];
      } else {
        const parsed = JSON.parse(text) as { entries?: unknown[] } | unknown[];
        entries = Array.isArray(parsed) ? parsed : (parsed.entries ?? []);
      }
      if (entries.length === 0) {
        setText('hint', '文件里没有可导入的记录');
        return;
      }
      const res = await send<{ imported: number }>({ type: 'history:import', entries });
      setText('hint', `已导入 ${res.imported} 条（已存在的不覆盖）`);
      await refresh();
    } catch (err) {
      setText('hint', `导入失败：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      input.value = '';
    }
  })();
});

$('act-options').addEventListener('click', () => {
  void chrome.runtime.openOptionsPage();
});

void refresh();
