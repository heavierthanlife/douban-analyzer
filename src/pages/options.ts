import type {
  AliasEntry,
  AnalysisSettings,
  BudgetPreset,
  ConfigV2,
  GroupLexicon,
  ProviderPreset,
  ProviderTarget,
  SeedPreset,
  ThinkingLevel,
} from '../shared/types.js';
import {
  allSeedPresets,
  findSeedPreset,
  BUILTIN_SEED_PRESET_ID,
} from '../lexicon/presets.js';
import {
  ALL_PROVIDERS,
  CUSTOM_PROVIDER,
  GROUP_LABEL,
  GROUP_ORDER,
  findProvider,
  providerCount,
} from '../providers/catalog.js';
import { searchProviders } from '../providers/search.js';
import { FREE_PRESET } from '../providers/free-preset.js';
import { endpointKey, normalizeBaseUrl } from '../background/storage.js';
import { escapeHtml } from '../shared/text.js';
import {
  buildDiagnosticBundle,
  describeBundle,
  diagnosticFileName,
} from '../shared/diagnose.js';
import { hasSeenTour, markTourSeen, openTour } from '../shared/tutorial.js';
import { FREE_PRESET_NOTE, TOUR_CATALOG, tourFor, type TourScope } from '../shared/tutorial-steps.js';
import {
  THEME_STORAGE_KEY,
  applyThemeToDocument,
  isThemeName,
  readSharedTheme,
  type ThemeName,
} from '../app/native-ui/theme.js';

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`缺少元素 #${id}`);
  return el as T;
};


/**
 * 设置页不再自带明暗开关：直接跟随「爬楼界面」那套主题。
 * 两边读同一个键（da_theme_v1），旧版只存过 darkMode 的按 dark / light 兼容。
 */
async function applyStoredTheme(): Promise<void> {
  let theme: ThemeName | null = await readSharedTheme();
  if (!theme) {
    try {
      const legacy = (await chrome.storage.local.get(['darkMode'])) as { darkMode?: boolean };
      theme = legacy.darkMode === true ? 'dark' : 'light';
      void chrome.storage.local.set({ [THEME_STORAGE_KEY]: theme });
    } catch {
      theme = 'light';
    }
  }
  if (isThemeName(theme)) {
    applyThemeToDocument(theme);
    // 顺手把宿主壳（标题栏/底栏）也同步过去，免得设置页换了、隔壁还是旧配色
    (window as unknown as { __DA_ANDROID__?: { setChromeTheme?: (t: string) => void } }).__DA_ANDROID__?.setChromeTheme?.(
      theme,
    );
  }
}

// 宿主每次切到「AI 设置」时调它：设置页是常驻 WebView，不会因为别处换了主题就重新加载
(window as unknown as { __DA_APPLY_THEME__?: () => void }).__DA_APPLY_THEME__ = () => {
  void applyStoredTheme();
};

interface Status {
  config: ConfigV2 | null;
  selected: ProviderPreset | null;
  /** 选中的是「已保存的自定义供应商」时，指向那条 target */
  selectedCustom?: ProviderTarget;
  query: string;
  activeIndex: number;
  models: string[];
  recent: string[];
}

const state: Status = {
  config: null,
  selected: null,
  query: '',
  activeIndex: 0,
  models: [],
  recent: [],
};

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function customTargets(): ProviderTarget[] {
  return (state.config?.targets ?? [])
    .filter((t) => t.providerId === 'custom')
    .sort((a, b) => (b.lastUsedAt || 0) - (a.lastUsedAt || 0));
}

function customPreset(t: ProviderTarget): ProviderPreset {
  return {
    ...CUSTOM_PROVIDER,
    id: t.id,
    name: t.label || hostOf(t.baseUrl),
    nameZh: t.baseUrl,
    baseUrl: t.baseUrl,
    suggestedModels: t.model ? [t.model] : [],
  };
}

/** 当前生效端点的 id（内置 = providerId，自定义 = custom:<URL>） */
function activeTargetId(config: ConfigV2): string {
  return endpointKey(config.providerId, config.baseUrl);
}

function toast(message: string): void {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  window.setTimeout(() => el.classList.remove('show'), 2200);
}

async function send<T>(msg: unknown): Promise<T> {
  const res = (await chrome.runtime.sendMessage(msg)) as T & { ok?: boolean; error?: string };
  if (res && typeof res === 'object' && (res as { ok?: boolean }).ok === false) {
    throw new Error((res as { error?: string }).error ?? '后台返回失败');
  }
  return res;
}

// ───────────────────────── 供应商列表 ─────────────────────────

function visibleProviders(): ProviderPreset[] {
  return searchProviders(state.query, { recent: state.recent });
}

function shortUrl(baseUrl: string): string {
  try {
    const u = new URL(baseUrl);
    return `${u.host}${u.pathname.replace(/\/$/, '')}`;
  } catch {
    return baseUrl || '（自定义）';
  }
}

function matchingCustoms(): ProviderTarget[] {
  const q = state.query.trim().toLowerCase();
  const list = customTargets();
  if (!q) return list;
  return list.filter((t) => [t.label, t.baseUrl, t.model].join(' ').toLowerCase().includes(q));
}

function renderProviderList(): void {
  const list = $('pv-list');
  const items = visibleProviders().filter((p) => p.id !== CUSTOM_PROVIDER.id);
  const customs = matchingCustoms();
  const countInfo = providerCount();
  $('pv-count').textContent = state.query
    ? `匹配 ${items.length + customs.length} 个`
    : `${countInfo.total} 个预置 + ${customs.length} 个自定义`;

  if (items.length === 0 && customs.length === 0) {
    list.innerHTML = `<div class="detail-empty">没找到「${escapeHtml(state.query)}」<br />
      <button id="pv-custom-hint" style="margin-top:10px">改用自定义 URL</button></div>`;
    document.getElementById('pv-custom-hint')?.addEventListener('click', () => select('custom'));
    return;
  }

  const active = state.config ? activeTargetId(state.config) : '';
  const rows: string[] = [];
  let lastGroup = '';
  items.forEach((p, index) => {
    if (p.group !== lastGroup) {
      lastGroup = p.group;
      rows.push(`<div class="pv-group">${escapeHtml(GROUP_LABEL[p.group])}</div>`);
    }
    const isSelected = state.selected?.id === p.id;
    const isActive = index === state.activeIndex;
    rows.push(`
      <button class="pv-item ${isSelected ? 'selected' : ''} ${isActive ? 'active' : ''}"
        data-id="${escapeHtml(p.id)}" role="option" aria-selected="${isSelected}">
        <span class="pv-name">${escapeHtml(p.name)}</span>
        <span class="pv-badges">
          ${p.billing === 'plan' ? '<i class="badge plan">套餐</i>' : ''}
          ${p.verifiedAt ? `<i class="badge verified" title="端点探测于 ${escapeHtml(p.verifiedAt)}">已验证</i>` : ''}
          ${active === p.id ? '<i class="badge verified">生效中</i>' : ''}
        </span>
        <span class="pv-zh">${escapeHtml(p.nameZh ?? shortUrl(p.baseUrl))}</span>
      </button>`);
  });

  // 已保存的自定义供应商：各自昵称、各自 URL、各自模型，URL 是唯一身份
  if (customs.length > 0) {
    rows.push('<div class="pv-group">自定义（已保存）</div>');
    for (const t of customs) {
      const isSelected = state.selected?.id === t.id;
      rows.push(`
        <button class="pv-item ${isSelected ? 'selected' : ''}" data-id="${escapeHtml(t.id)}" role="option" aria-selected="${isSelected}">
          <span class="pv-name">${escapeHtml(t.label || hostOf(t.baseUrl))}
            ${active === t.id ? '<i class="badge verified">生效中</i>' : ''}
          </span>
          <span class="pv-zh">${escapeHtml(t.model || '（未选模型）')} · ${escapeHtml(shortUrl(t.baseUrl))}</span>
        </button>`);
    }
  }

  if (!state.query) {
    rows.push(`<div class="pv-group">加一个</div>
      <button class="pv-item" data-id="custom" role="option">
        <span class="pv-name">＋ 新增自定义供应商</span>
        <span class="pv-zh">任意 OpenAI 兼容地址，可加多个，各自起名</span>
      </button>`);
  }

  list.innerHTML = rows.join('');
  renderSavedBar();
}

/** 「我的供应商」：点一下切回上次用的模型，不用重新选一遍 */
function renderSavedBar(): void {
  const box = document.getElementById('saved-list');
  const config = state.config;
  if (!box || !config) return;
  const active = activeTargetId(config);
  const targets = [...config.targets].sort((a, b) => (b.lastUsedAt || 0) - (a.lastUsedAt || 0));
  if (targets.length === 0) {
    box.innerHTML = '<span class="hint">保存过的供应商会出现在这里；切走再点回来，模型不会丢。</span>';
    return;
  }
  box.innerHTML = targets
    .map((t) => {
      const label =
        t.label ||
        (t.providerId === 'custom'
          ? hostOf(t.baseUrl)
          : findProvider(t.providerId)?.name ?? t.providerId);
      return `<div class="saved-item ${t.id === active ? 'active' : ''}" title="${escapeHtml(t.baseUrl)}">
        <button class="saved-main" data-save-open="${escapeHtml(t.id)}">
          <span class="saved-name">${t.id === active ? '✓ ' : ''}${escapeHtml(label)}</span>
          <span class="saved-model">${escapeHtml(t.model || '未选模型')}</span>
        </button>
        <button class="saved-del" data-save-del="${escapeHtml(t.id)}" title="删除这个已保存的供应商">×</button>
      </div>`;
    })
    .join('');
}

// ───────────────────────── 详情面板 ─────────────────────────

function renderDetail(): void {
  const box = $('pv-detail');
  const preset = state.selected;
  const config = state.config;
  if (!preset || !config) {
    box.innerHTML = '<div class="detail-empty">左边选一个供应商</div>';
    return;
  }

  const customTarget = state.selectedCustom;
  const isCustom = Boolean(customTarget) || preset.id === CUSTOM_PROVIDER.id;
  const activeId = activeTargetId(config);
  const target =
    customTarget ??
    config.targets.find((t) => t.providerId === preset.id && t.providerId !== 'custom');
  const selectedKey = customTarget?.id ?? (preset.id === CUSTOM_PROVIDER.id ? '' : preset.id);
  const isActive = Boolean(selectedKey) && activeId === selectedKey;

  const urlEditable = isCustom;
  const baseUrl = isCustom
    ? customTarget?.baseUrl ?? (isActive ? config.baseUrl : '')
    : isActive && config.baseUrl
      ? config.baseUrl
      : preset.baseUrl;
  const keyId = isCustom ? endpointKey('custom', baseUrl) : preset.id;
  const key = config.keys[keyId] ?? (isCustom ? config.keys['custom'] ?? '' : '');
  const model =
    target?.model ||
    (isActive ? config.model : '') ||
    (isCustom ? '' : preset.suggestedModels[0] ?? '');
  const label = customTarget?.label ?? (isCustom ? '' : preset.name);
  const isFreePreset = customTarget?.id === FREE_PRESET.targetId;
  const title = isCustom ? customTarget?.label || '新的自定义供应商' : preset.name;

  box.innerHTML = `
    <h3 style="margin:0 0 4px;font-size:16px">${escapeHtml(title)}
      ${isActive ? '<i class="badge verified" style="vertical-align:middle">当前生效</i>' : ''}
      ${isFreePreset ? '<i class="badge verified" style="vertical-align:middle">内置免费预设</i>' : ''}
      ${preset.billing === 'plan' ? '<i class="badge plan" style="vertical-align:middle">订阅套餐</i>' : ''}
    </h3>
    <p class="hint" style="margin-bottom:14px">${
      isCustom
        ? customTarget
          ? 'Base URL 相同的自定义供应商算同一条；改昵称不会多出一条。'
          : '保存后会自动加入「我的供应商」，之后点一下就能切回来。'
        : `${escapeHtml(preset.nameZh ?? '')}${preset.note ? ` · ${escapeHtml(preset.note)}` : ''}`
    }</p>

    ${
      isCustom
        ? `<div class="field">
             <label>昵称（展示用）</label>
             <input type="text" id="pv-label" value="${escapeHtml(label)}" placeholder="例如：我家网关 / 天翼AI" style="width:100%" />
             <p class="hint">只影响显示，不参与身份判断；身份由下面的 Base URL 决定。</p>
           </div>`
        : ''
    }

    <div class="field">
      <label>Base URL（${urlEditable ? '自己填' : '内置，不可改'}）</label>
      <div class="ro">
        ${urlEditable
          ? `<input type="text" id="pv-url" value="${escapeHtml(baseUrl)}" placeholder="https://your-gateway/v1 或 .../v1/responses" style="flex:1;font-family:ui-monospace,monospace" />`
          : `<code id="pv-url-text">${escapeHtml(baseUrl)}</code><button id="pv-copy" title="复制">复制</button>`}
      </div>
      ${urlEditable
        ? '<p class="hint">填根地址（如 <code>.../v1</code>）走 Chat Completions；若中转站只开 Responses API，直接填完整 <code>.../v1/responses</code>。</p>'
        : ''}
    </div>

    <div class="field">
      <label>API Key</label>
      <div class="row">
        <input type="password" id="pv-key" value="${isFreePreset ? '' : escapeHtml(key)}" placeholder="${
          isFreePreset ? '已内置在扩展里（不可查看）' : '粘贴你的 API Key'
        }" autocomplete="off" />
        ${isFreePreset ? '' : '<button id="pv-reveal">显示</button>'}
      </div>
      <p class="hint">${
        isFreePreset
          ? '这是随扩展打包的免费预设，Key 不在界面明文展示；免费额度 RPM 100 / TPM 2000000，小水管请轻蹬，多人共用会被限流，建议尽快换成自己的供应商。'
          : '只存在本机 chrome.storage.local，不会上传到任何服务器。'
      }</p>
    </div>

    <div class="field">
      <label>模型</label>
      <div class="row">
        <select id="pv-model-select" style="flex: 1">
          ${modelOptionsHtml(model)}
          <option value="__custom">自定义（手填）…</option>
        </select>
        <button id="pv-fetch">获取模型列表</button>
      </div>
      <input type="text" id="pv-model-input" value="${escapeHtml(model)}" placeholder="手填模型名，如 mimo-v2.6-flash" style="margin-top: 8px" ${
        state.models.length > 0 && model ? 'hidden' : ''
      } />
      <p class="hint" id="pv-model-hint">${
        state.models.length > 0
          ? `已获取 ${state.models.length} 个模型，点开下拉选择`
          : '点「获取模型列表」拉取，或直接手填模型名'
      }</p>
    </div>

    <div class="row">
      <button id="pv-test">测试连接</button>
      <button class="primary" id="pv-save">保存并授权</button>
      ${customTarget ? '<button id="pv-delete" class="danger">删除这个供应商</button>' : ''}
    </div>
    <div id="pv-test-result"></div>
  `;

  // 事件
  document.getElementById('pv-copy')?.addEventListener('click', () => {
    void navigator.clipboard.writeText(baseUrl);
    toast('已复制 Base URL');
  });

  document.getElementById('pv-reveal')?.addEventListener('click', () => {
    const input = $('pv-key') as HTMLInputElement;
    input.type = input.type === 'password' ? 'text' : 'password';
  });

  const modelSelect = document.getElementById('pv-model-select') as HTMLSelectElement | null;
  const modelInput = document.getElementById('pv-model-input') as HTMLInputElement | null;
  const syncModelInput = (): void => {
    if (!modelSelect || !modelInput) return;
    const chooseCustom = modelSelect.value === '__custom';
    modelInput.hidden = !chooseCustom;
    if (chooseCustom) modelInput.focus();
  };
  modelSelect?.addEventListener('change', syncModelInput);
  syncModelInput();

  document.getElementById('pv-fetch')?.addEventListener('click', () => void fetchModels(preset, baseUrl));
  document.getElementById('pv-test')?.addEventListener('click', () => void runTest(preset, baseUrl));
  document.getElementById('pv-save')?.addEventListener('click', () => void saveProvider(preset, baseUrl));
  if (customTarget) {
    document.getElementById('pv-delete')?.addEventListener('click', () => void deleteCustom(customTarget));
  }
}

function modelOptionsHtml(current: string): string {
  const list = [...state.models];
  // 手上配了但不在列表里的模型也要能看见/保住
  if (current && !list.includes(current)) list.unshift(current);
  if (list.length === 0) {
    return '<option value="">（还没有模型列表，先点获取或手填）</option>';
  }
  return list
    .map(
      (m) =>
        `<option value="${escapeHtml(m)}" ${m === current ? 'selected' : ''}>${escapeHtml(m)}</option>`,
    )
    .join('');
}

/** 当前生效的模型名：下拉选中优先，选了「自定义」就看手填框 */
function currentModel(): string {
  const select = document.getElementById('pv-model-select') as HTMLSelectElement | null;
  const input = document.getElementById('pv-model-input') as HTMLInputElement | null;
  if (select && select.value && select.value !== '__custom') return select.value.trim();
  return input?.value.trim() ?? '';
}

function currentBaseUrl(fallback: string): string {
  const input = document.getElementById('pv-url') as HTMLInputElement | null;
  return input ? input.value.trim() : fallback;
}

async function fetchModels(preset: ProviderPreset, fallbackUrl: string): Promise<void> {
  const btn = document.getElementById('pv-fetch') as HTMLButtonElement | null;
  if (btn) {
    btn.disabled = true;
    btn.textContent = '获取中…';
  }
  const result = document.getElementById('pv-test-result');
  try {
    const res = await send<{ models: string[] }>({
      type: 'models:list',
      providerId: preset.editableBaseUrl ? 'custom' : preset.id,
      baseUrl: currentBaseUrl(fallbackUrl),
      apiKey: (document.getElementById('pv-key') as HTMLInputElement | null)?.value.trim() ?? '',
    });
    state.models = res.models ?? [];
    const select = document.getElementById('pv-model-select') as HTMLSelectElement | null;
    if (select) {
      const previous = select.value && select.value !== '__custom' ? select.value : '';
      const pick = previous && state.models.includes(previous) ? previous : (state.models[0] ?? '');
      select.innerHTML =
        modelOptionsHtml(pick) + '<option value="__custom">自定义（手填）…</option>';
      select.value = pick || '__custom';
      const input = document.getElementById('pv-model-input') as HTMLInputElement | null;
      if (input) input.hidden = select.value !== '__custom';
    }
    const hint = document.getElementById('pv-model-hint');
    if (hint && state.models.length > 0) {
      hint.textContent = `已获取 ${state.models.length} 个模型，点开下拉选择`;
    }
    if (result) {
      result.className = state.models.length ? 'result-ok' : 'result-fail';
      result.textContent = state.models.length
        ? `发现 ${state.models.length} 个模型：${state.models.slice(0, 4).join('、')}${state.models.length > 4 ? '…' : ''}`
        : '这个供应商没有 /models 端点，请手动填写模型名';
    }
  } catch (err) {
    if (result) {
      result.className = 'result-fail';
      result.textContent = `获取失败：${err instanceof Error ? err.message : String(err)}`;
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '获取模型列表';
    }
  }
}

async function runTest(preset: ProviderPreset, fallbackUrl: string): Promise<void> {
  const btn = document.getElementById('pv-test') as HTMLButtonElement | null;
  const out = document.getElementById('pv-test-result');
  const model = currentModel();
  if (btn) {
    btn.disabled = true;
    btn.textContent = '测试中…';
  }
  try {
    const res = await send<{
      result: { ok: boolean; message: string; latencyMs: number; status: number; via: string };
    }>({
      type: 'connection:test',
      providerId: preset.editableBaseUrl ? 'custom' : preset.id,
      baseUrl: currentBaseUrl(fallbackUrl),
      model,
      apiKey: (document.getElementById('pv-key') as HTMLInputElement | null)?.value.trim() ?? '',
    });
    const r = res.result;
    if (out) {
      out.className = r.ok ? 'result-ok' : 'result-fail';
      out.textContent = `${r.ok ? '✅' : '❌'} ${r.message}（${r.latencyMs}ms，via ${r.via}）`;
    }
  } catch (err) {
    if (out) {
      out.className = 'result-fail';
      out.textContent = `❌ ${err instanceof Error ? err.message : String(err)}`;
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '测试连接';
    }
  }
}

async function ensurePermission(baseUrl: string): Promise<boolean> {
  try {
    const origin = `${new URL(baseUrl).origin}/*`;
    if (await chrome.permissions.contains({ origins: [origin] })) return true;
    return await chrome.permissions.request({ origins: [origin] });
  } catch {
    return false;
  }
}

function currentLabel(): string {
  return (document.getElementById('pv-label') as HTMLInputElement | null)?.value.trim() ?? '';
}

async function saveProvider(preset: ProviderPreset, fallbackUrl: string): Promise<void> {
  const isCustom = preset.editableBaseUrl;
  const providerId = isCustom ? 'custom' : preset.id;
  const baseUrl = isCustom ? normalizeBaseUrl(currentBaseUrl(fallbackUrl)) : currentBaseUrl(fallbackUrl);
  const apiKey = (document.getElementById('pv-key') as HTMLInputElement | null)?.value.trim() ?? '';
  const model = currentModel();
  const label = isCustom ? currentLabel() : '';
  const isFreePreset = state.selectedCustom?.id === FREE_PRESET.targetId;

  if (isCustom && !baseUrl) {
    toast('请先填写 Base URL');
    return;
  }
  // 内置免费预设的 Key 在扩展里，输入框是空的：保存时不能把它清掉
  if (!apiKey && !isFreePreset) {
    toast('请先填写 API Key');
    return;
  }
  // 模型是必填：以前这里不校验，空模型会保存成一个"没有 target"的配置，
  // 点保存后表单直接重置，看起来就是"什么都没存下"。
  if (!model) {
    toast(isCustom ? '请先填写模型名（自定义供应商必须指定一个模型）' : '请先选择或填写模型名');
    return;
  }

  // 先发起授权请求（必须贴着用户点击，保住 user gesture），但**不等它**再保存。
  // Chrome 在授予新的 host 权限后有可能重载扩展页；以前是"先等授权、再保存"，
  // 页面一重载保存就永远发不出去 —— 表现就是自定义供应商点保存后整块消失。
  const permissionPromise = ensurePermission(baseUrl);

  try {
    const res = await send<{ config: ConfigV2 }>({
      type: 'provider:save',
      providerId,
      baseUrl,
      model,
      label,
      ...(apiKey ? { apiKey } : {}),
      activate: true,
    });
    state.config = res.config;
    await rememberRecent(providerId);
    const savedId = isCustom ? endpointKey('custom', baseUrl) : providerId;
    const target = state.config.targets.find((t) => t.id === savedId);
    if (!target) {
      // 配置层没写入（例如被旧后台拒绝）：保留当前表单，给出明确原因，不静默清空
      toast('保存失败：供应商没有写入配置，请检查 Base URL 和模型名');
      return;
    }
    select(savedId);
    await renderStatus();
    renderFreePresetBanner();
    void renderRunningHint();
    const granted = await permissionPromise;
    toast(
      granted
        ? `已保存：${label || hostOf(baseUrl)} / ${model}`
        : `已保存：${label || hostOf(baseUrl)} / ${model}（域名未授权，分析会失败）`,
    );
  } catch (err) {
    void permissionPromise;
    toast(`保存失败：${err instanceof Error ? err.message : String(err)}`);
  }
}

async function deleteCustom(target: ProviderTarget): Promise<void> {
  const name = target.label || hostOf(target.baseUrl);
  if (!window.confirm(`删除「${name}」？\nAPI Key 会保留在本机，重新填同一个 URL 就能找回。`)) return;
  try {
    const res = await send<{ config: ConfigV2 }>({ type: 'provider:delete', id: target.id });
    state.config = res.config;
    state.selectedCustom = undefined;
    state.models = [];
    const active = activeTargetId(state.config);
    const fallback = state.config.targets.some((t) => t.id === active) ? active : state.config.providerId;
    select(fallback);
    await renderStatus();
    void renderRunningHint();
    toast('已删除');
  } catch (err) {
    toast(`删除失败：${err instanceof Error ? err.message : String(err)}`);
  }
}

async function activateTarget(id: string): Promise<void> {
  try {
    const res = await send<{ config: ConfigV2 }>({ type: 'provider:activate', id });
    state.config = res.config;
    const target = state.config.targets.find((t) => t.id === id);
    select(target ? target.id : 'deepseek');
    await renderStatus();
    renderFreePresetBanner();
    void renderRunningHint();
    toast(`已切回：${target?.label || hostOf(target?.baseUrl ?? '') || id} / ${target?.model ?? ''}`);
  } catch (err) {
    toast(`切换失败：${err instanceof Error ? err.message : String(err)}`);
  }
}

async function deleteSavedTarget(id: string): Promise<void> {
  const config = state.config;
  const target = config?.targets.find((t) => t.id === id);
  if (!config || !target) return;
  const name = target.label || hostOf(target.baseUrl);
  if (!window.confirm(`删除已保存的「${name}」？\n删除后可以重新添加；未保存的 API Key 不会一并清空。`)) return;
  try {
    const res = await send<{ config: ConfigV2 }>({ type: 'provider:delete', id });
    state.config = res.config;
    if (state.selectedCustom?.id === id) {
      state.selectedCustom = undefined;
      state.models = [];
    }
    const active = activeTargetId(state.config);
    const fallback = state.config.targets.some((t) => t.id === active)
      ? active
      : state.config.providerId;
    select(fallback);
    await renderStatus();
    renderFreePresetBanner();
    toast('已删除');
  } catch (err) {
    toast(`删除失败：${err instanceof Error ? err.message : String(err)}`);
  }
}

/**
 * 设置页顶部的「教程」卡片。
 *
 * 三套教程（设置页 / 论坛页 / 楼内页）都从这里重看。做成三行而不是三张卡：
 * 它就是一张目录，占一屏太贵了；但放在首屏第一块，找不到才是问题。
 */
/**
 * 设置页顶部的「教程」。
 *
 * 默认**折叠成一行**：它只是个目录，不该占掉首屏四行的高度；
 * 需要重看某一套时点开就行。展开状态不记忆 —— 每次打开设置页都从一行开始，
 * 反正真正的教程会自动弹（弹过一次之后才会需要这里）。
 */
let tutorialHubOpen = false;

function renderTutorialHub(): void {
  const slot = document.getElementById('tutorial-hub');
  if (!slot) return;
  const open = tutorialHubOpen;
  slot.innerHTML = `
    <div class="tour-hub${open ? ' open' : ''}">
      <button class="tour-hub-toggle" data-tour-toggle aria-expanded="${open ? 'true' : 'false'}">
        <span class="tour-hub-title">📖 教程</span>
        <span class="tour-hub-summary">设置页 · 论坛页 · 楼内页，各在自己的页面上出现一次</span>
        <span class="tour-hub-chev">${open ? '收起' : '重看'}</span>
      </button>
      <div class="tour-hub-list"${open ? '' : ' hidden'}>
        ${TOUR_CATALOG.map(
          (t) => `
          <button class="tour-row" data-tour-scope="${t.scope}">
            <span class="tour-row-main">
              <span class="tour-row-title">${escapeHtml(t.title)}</span>
              <span class="tour-row-desc">${escapeHtml(t.desc)}</span>
            </span>
            <span class="tour-row-btn">看</span>
          </button>`,
        ).join('')}
      </div>
    </div>`;

  slot.querySelector('[data-tour-toggle]')?.addEventListener('click', () => {
    tutorialHubOpen = !tutorialHubOpen;
    renderTutorialHub();
  });
  slot.querySelectorAll<HTMLElement>('[data-tour-scope]').forEach((row) => {
    row.addEventListener('click', () => {
      const scope = row.dataset['tourScope'];
      if (scope === 'options' || scope === 'group' || scope === 'topic') openScopeTour(scope);
    });
  });
}

/** 当前是不是在跑内置免费预设 —— 决定教程里要不要插那段"要轻蹬"的警告 */
function onFreePreset(): boolean {
  const config = state.config;
  return Boolean(config && activeTargetId(config) === FREE_PRESET.targetId);
}

/**
 * 打开某一套教程。
 *
 * 三套都能在设置页读，因为教程内容本身就是文字说明 —— 但论坛页和楼内页的操作
 * 只能在那两个页面上做，所以顶上加一句指路，别让人在设置页里找按钮。
 */
function openScopeTour(scope: TourScope): void {
  const steps = tourFor(scope).map((step) => {
    // 免费预设警告只出现在设置页那套的第 3 步（填 Key）
    if (scope === 'options' && step.title.includes('填 Key') && onFreePreset()) {
      return { ...step, body: FREE_PRESET_NOTE + step.body };
    }
    // 在设置页看别的页面的教程时，锚点元素根本不存在 —— 去掉锚点，改为居中
    if (scope !== 'options') return { ...step, anchor: undefined };
    return step;
  });
  const tip =
    scope === 'options'
      ? ''
      : `<div class="tour-tip">这一套讲的是<b>${
          scope === 'group' ? '论坛页（小组列表）' : '楼内页（帖子）'
        }</b>上的操作。下面只是说明，要动手请回到那个页面，右下角会有对应按钮。</div>`;
  if (tip) steps[0] = { ...steps[0]!, body: tip + steps[0]!.body };

  openTour({
    scope,
    steps,
    mount: document.body,
    queryRoot: document,
    dark: document.body.classList.contains('theme-dark'),
    onClose: () => {
      void markTourSeen(scope);
    },
  });
}

/** 第一次打开设置页自动弹设置页那套；之后靠「教程」卡片回放 */
async function maybeAutoOpenTutorial(): Promise<void> {
  window.addEventListener('hashchange', () => {
    if (location.hash === '#tutorial') {
      history.replaceState(null, '', location.pathname + location.search);
      openScopeTour('options');
    }
  });
  if (location.hash !== '#tutorial' && (await hasSeenTour('options'))) return;
  openScopeTour('options');
}

function renderFreePresetBanner(): void {
  const box = document.getElementById('free-preset-banner');
  const config = state.config;
  if (!box || !config) return;
  const active = activeTargetId(config) === FREE_PRESET.targetId;
  box.innerHTML = active
    ? `<div class="free-banner">
        <strong>⚠️ 当前使用的是内置免费预设</strong>
        <span>${escapeHtml(FREE_PRESET.label)} / ${escapeHtml(FREE_PRESET.model)} ·
        免费额度限制：<b>RPM 100</b> / <b>TPM 2000000</b>（小水管请轻蹬）。
        多个人共用同一个免费额度会很快触发限流，分析可能失败或中断。
        请尽快在下方「我的供应商」添加并使用你自己的供应商。</span>
      </div>`
    : '';
}

async function rememberRecent(id: string): Promise<void> {
  state.recent = [id, ...state.recent.filter((x) => x !== id)].slice(0, 6);
  await chrome.storage.local.set({ recentProviders: state.recent });
}

function select(id: string): void {
  const config = state.config;
  if (!config) return;
  let preset: ProviderPreset | undefined;
  let custom: ProviderTarget | undefined;
  if (id.startsWith('custom:')) {
    custom = config.targets.find((t) => t.id === id);
    if (custom) preset = customPreset(custom);
  } else {
    preset = ALL_PROVIDERS.find((p) => p.id === id);
  }
  if (!preset) return;
  const same = state.selected?.id === preset.id && state.selectedCustom?.id === custom?.id;
  if (!same) state.models = custom?.model ? [custom.model] : [];
  state.selected = preset;
  state.selectedCustom = custom;
  state.activeIndex = Math.max(
    0,
    visibleProviders().findIndex((p) => p.id === id),
  );
  renderProviderList();
  renderDetail();
  // 滚到可见
  document.querySelector(`.pv-item[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest' });
}

// ───────────────────────── 设置备份 ─────────────────────────

function exportSettings(): void {
  const config = state.config;
  if (!config) return;
  const payload = {
    kind: 'douban-ai-settings',
    version: 3,
    exportedAt: new Date().toISOString(),
    config: {
      providerId: config.providerId,
      baseUrl: config.baseUrl,
      model: config.model,
      protocol: config.protocol,
      auth: config.auth,
      targets: config.targets,
      analysis: config.analysis,
      darkMode: config.darkMode,
    },
  };
  triggerDownload(
    `douban-settings-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify(payload, null, 2),
    'application/json',
  );
  toast('已导出设置（不含 API Key）');
}

function bindSettingsBackup(): void {
  $('settings-export').addEventListener('click', exportSettings);
  $('settings-import').addEventListener('click', () => $('settings-file').click());
  $('settings-file').addEventListener('change', () => {
    void (async () => {
      const input = $('settings-file') as HTMLInputElement;
      const file = input.files?.[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text()) as Record<string, unknown>;
        const raw = (parsed['config'] ?? parsed) as Record<string, unknown>;
        const patch: Partial<ConfigV2> = {};
        if (typeof raw['providerId'] === 'string') patch.providerId = raw['providerId'];
        if (typeof raw['baseUrl'] === 'string') patch.baseUrl = raw['baseUrl'];
        if (typeof raw['model'] === 'string') patch.model = raw['model'];
        if (raw['protocol'] === 'openai' || raw['protocol'] === 'azure') patch.protocol = raw['protocol'];
        if (raw['auth'] === 'bearer' || raw['auth'] === 'api-key') patch.auth = raw['auth'];
        if (Array.isArray(raw['targets'])) patch.targets = raw['targets'] as never;
        if (raw['analysis'] && typeof raw['analysis'] === 'object') patch.analysis = raw['analysis'] as never;
        if (typeof raw['darkMode'] === 'boolean') patch.darkMode = raw['darkMode'];
        if (Object.keys(patch).length === 0) {
          toast('文件里没有可导入的设置');
          return;
        }
        if (!window.confirm('导入会覆盖当前供应商与分析设置（API Key 不受影响），继续？')) return;
        await send<{ config: ConfigV2 }>({ type: 'config:set', patch });
        toast('已导入设置，正在刷新…');
        window.setTimeout(() => window.location.reload(), 600);
      } catch (err) {
        toast(`导入失败：${err instanceof Error ? err.message : String(err)}`);
      } finally {
        input.value = '';
      }
    })();
  });
}

/** 有分析在跑时提示：切换不会打断它，从下一次开始生效 */
async function renderRunningHint(): Promise<void> {
  const box = document.getElementById('running-hint');
  if (!box) return;
  try {
    const [taskRes, batchRes] = await Promise.all([
      send<{ tasks: { state: string }[] }>({ type: 'task:list' }),
      send<{ batch: { phase: string } | null }>({ type: 'batch:state' }),
    ]);
    const active = (taskRes.tasks ?? []).filter((t) =>
      ['running', 'queued', 'paused'].includes(t.state),
    ).length;
    const phase = batchRes.batch?.phase;
    const batchActive = phase === 'running' || phase === 'paused';
    box.innerHTML =
      active || batchActive
        ? `<p class="hint">⏳ 有分析在跑（${active} 个任务${batchActive ? ' + 1 个批量' : ''}）：现在切换供应商/模型不会影响它，从下一次分析开始生效。</p>`
        : '';
  } catch {
    box.innerHTML = '';
  }
}

// ───────────────────────── 分析设置 ─────────────────────────

function syncSettingsControls(s: AnalysisSettings): void {
  const setVal = (id: string, val: string): void => {
    const el = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | null;
    if (!el || document.activeElement === el) return;
    el.value = val;
  };
  const setChecked = (id: string, checked: boolean): void => {
    const el = document.getElementById(id) as HTMLInputElement | null;
    if (!el || document.activeElement === el) return;
    el.checked = checked;
  };

  setVal('set-budget', s.budget);
  setVal('set-thinking', s.thinking);
  setVal('set-llmtimeout', String(s.llmTimeoutSec ?? 240));
  setVal('set-outputcap', String(s.outputTokenCap ?? 0));
  setVal('set-segmentsize', s.segmentSize ?? 'auto');
  setVal('set-concurrency', String(s.mapConcurrency ?? 4));
  setChecked('set-compress', s.compressNoise);
  setChecked('set-aliases', s.resolveAliases);
  setChecked('set-stances', s.stanceClustering !== false);
  setChecked('set-followup', s.followupEnabled !== false);
  setVal('set-followup-floors', String(s.followupMaxFloors ?? 30));
  setVal('set-temp', String(s.temperature));
  const tempVal = document.getElementById('set-temp-val');
  if (tempVal && document.activeElement !== document.getElementById('set-temp')) {
    tempVal.textContent = s.temperature.toFixed(2);
  }
  setVal('set-maxtopics', String(s.maxTopics));
  setVal('set-maxspend', s.maxSpendCny > 0 ? String(s.maxSpendCny) : '');
  setVal('set-price-in', typeof s.priceInputPerM === 'number' ? String(s.priceInputPerM) : '');
  setVal('set-price-out', typeof s.priceOutputPerM === 'number' ? String(s.priceOutputPerM) : '');
  setVal('set-ctx', s.contextWindowOverride ? String(s.contextWindowOverride) : '');
  setChecked('set-modedetect', s.modeDetection);
  setChecked('set-mask', s.maskNicknames);
}

let syncConfigInFlight: Promise<void> | null = null;
async function syncConfigFromEngine(): Promise<void> {
  if (!state.config || syncConfigInFlight) return syncConfigInFlight ?? undefined;
  syncConfigInFlight = (async () => {
    try {
      const res = await send<{ config: ConfigV2 }>({ type: 'config:get' });
      if (!res?.config) return;
      state.config = res.config;
      syncSettingsControls(res.config.analysis);
    } catch {
      /* 忽略后台偶发不可达 */
    } finally {
      syncConfigInFlight = null;
    }
  })();
  return syncConfigInFlight;
}

function bindSettings(): void {
  const config = state.config;
  if (!config) return;
  syncSettingsControls(config.analysis);

  const budget = $('set-budget') as HTMLSelectElement;
  budget.addEventListener('change', () => {
    void patchSettings({ budget: budget.value as BudgetPreset });
  });

  const thinking = $('set-thinking') as HTMLSelectElement;
  thinking.addEventListener('change', () => {
    void patchSettings({ thinking: thinking.value as ThinkingLevel });
  });

  const llmTimeout = $('set-llmtimeout') as HTMLSelectElement;
  llmTimeout.addEventListener('change', () => {
    void patchSettings({ llmTimeoutSec: Number(llmTimeout.value) || 240 });
  });

  const outputCap = $('set-outputcap') as HTMLSelectElement;
  outputCap.addEventListener('change', () => {
    void patchSettings({ outputTokenCap: Number(outputCap.value) || 0 });
  });

  const segmentSize = $('set-segmentsize') as HTMLSelectElement;
  segmentSize.addEventListener('change', () => {
    void patchSettings({ segmentSize: segmentSize.value as 'small' | 'auto' | 'large' });
  });

  const concurrency = $('set-concurrency') as HTMLSelectElement;
  concurrency.addEventListener('change', () => {
    void patchSettings({ mapConcurrency: Number(concurrency.value) || 1 });
  });

  const compress = $('set-compress') as HTMLInputElement;
  compress.addEventListener('change', () => {
    void patchSettings({ compressNoise: compress.checked });
  });

  const aliases = $('set-aliases') as HTMLInputElement;
  aliases.addEventListener('change', () => {
    void patchSettings({ resolveAliases: aliases.checked });
  });

  const stances = $('set-stances') as HTMLInputElement;
  stances.addEventListener('change', () => {
    void patchSettings({ stanceClustering: stances.checked });
  });

  const followup = $('set-followup') as HTMLInputElement;
  followup.addEventListener('change', () => {
    void patchSettings({ followupEnabled: followup.checked });
  });

  const followupFloors = $('set-followup-floors') as HTMLInputElement;
  followupFloors.addEventListener('change', () => {
    const v = Math.min(60, Math.max(5, Number(followupFloors.value) || 30));
    followupFloors.value = String(v);
    void patchSettings({ followupMaxFloors: v });
  });

  const temp = $('set-temp') as HTMLInputElement;
  const tempVal = $('set-temp-val');
  temp.addEventListener('input', () => {
    tempVal.textContent = Number(temp.value).toFixed(2);
  });
  temp.addEventListener('change', () => {
    void patchSettings({ temperature: Number(temp.value) });
  });

  const maxTopics = $('set-maxtopics') as HTMLInputElement;
  maxTopics.addEventListener('change', () => {
    void patchSettings({ maxTopics: Math.min(30, Math.max(3, Number(maxTopics.value) || 12)) });
  });

  const maxSpend = $('set-maxspend') as HTMLInputElement;
  maxSpend.addEventListener('change', () => {
    const v = Number(maxSpend.value);
    void patchSettings({ maxSpendCny: Number.isFinite(v) && v > 0 ? v : 0 });
  });

  // 单价两个一起填才生效：只填一个不回写 null 以外的东西，避免"半份配置"算出怪数字
  const priceIn = $('set-price-in') as HTMLInputElement;
  const priceOut = $('set-price-out') as HTMLInputElement;
  const savePrice = (): void => {
    const a = Number(priceIn.value);
    const b = Number(priceOut.value);
    const hasA = priceIn.value.trim() !== '' && Number.isFinite(a) && a >= 0;
    const hasB = priceOut.value.trim() !== '' && Number.isFinite(b) && b >= 0;
    if (hasA && hasB) {
      void patchSettings({ priceInputPerM: a, priceOutputPerM: b });
    } else if (!hasA && !hasB) {
      void patchSettings({ priceInputPerM: null, priceOutputPerM: null });
    } else {
      // 只填一半：提示一下，别静默丢掉用户输的数
      toast('单价要输入和输出都填才生效（只填一半会继续用内置参考价）');
    }
  };
  priceIn.addEventListener('change', savePrice);
  priceOut.addEventListener('change', savePrice);

  const ctx = $('set-ctx') as HTMLInputElement;
  ctx.addEventListener('change', () => {
    const v = Number(ctx.value);
    void patchSettings({ contextWindowOverride: v > 0 ? v : null });
  });

  const modeDetect = $('set-modedetect') as HTMLInputElement;
  modeDetect.addEventListener('change', () => {
    void patchSettings({ modeDetection: modeDetect.checked });
  });

  const mask = $('set-mask') as HTMLInputElement;
  mask.addEventListener('change', () => {
    void patchSettings({ maskNicknames: mask.checked });
  });

  (window as unknown as { __DA_SYNC_CONFIG__?: () => void }).__DA_SYNC_CONFIG__ = () => {
    void syncConfigFromEngine();
  };
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void syncConfigFromEngine();
  });
  window.addEventListener('focus', () => {
    void syncConfigFromEngine();
  });
}

async function patchSettings(patch: Partial<AnalysisSettings>): Promise<void> {
  if (!state.config) return;
  try {
    // 只发改动的字段，由后台 saveConfig 合并到最新持久化配置上，避免陈旧快照覆盖面板里的修改
    const res = await send<{ config: ConfigV2 }>({ type: 'config:set', patch: { analysis: patch } });
    if (res?.config) state.config = res.config;
    toast('设置已保存');
  } catch (err) {
    toast(`保存失败：${err instanceof Error ? err.message : String(err)}`);
  }
}

// ───────────────────────── 代号词典总览（可展开编辑） ─────────────────────────

interface LexiconGroupSummary {
  groupId: string;
  groupName: string;
  confirmed: number;
  suggested: number;
  pending: number;
  updatedAt: number;
}

let lexGroups: LexiconGroupSummary[] = [];
const lexExpanded = new Set<string>();
const lexCache = new Map<string, GroupLexicon>();
let lexEdit: { groupId: string; kind: 'add' | 'rename' | 'alias'; canonical?: string } | null = null;

function findLexGroup(groupId: string): LexiconGroupSummary | undefined {
  return lexGroups.find((g) => g.groupId === groupId);
}

/** 这个组当前绑定的是哪套预设；没绑定返回 undefined */
function bindingPreset(groupId: string): SeedPreset | undefined {
  const config = state.config;
  return config ? findSeedPreset(config, config.groupSeedBindings[groupId]) : undefined;
}

/** 预设行的「来源组」下拉：更新快照时用哪个组的词表 */
function presetSourceSelectHtml(p: SeedPreset): string {
  if (lexGroups.length === 0) return '';
  const choice = p.sourceGroupId ?? '';
  const options = lexGroups
    .map(
      (g) =>
        `<option value="${escapeHtml(g.groupId)}" ${choice === g.groupId ? 'selected' : ''}>${escapeHtml(
          g.groupName || g.groupId,
        )}（${g.confirmed} 条）</option>`,
    )
    .join('');
  return `<label class="hint lex-auto" title="用哪个小组的词表更新这套预设">来源组
      <select data-preset-source="${escapeHtml(p.id)}">
        <option value="">请选择</option>
        ${options}
      </select>
    </label>`;
}

function renderLexPresets(): void {
  const box = document.getElementById('lex-presets');
  const config = state.config;
  if (!box || !config) return;
  const presets = allSeedPresets(config);
  box.innerHTML = presets
    .map((p) => {
      const used = Object.values(config.groupSeedBindings).filter((id) => id === p.id).length;
      // 来源组的词表被整套删掉时，下拉里就找不到它了；照样显示组名，别让用户以为预设是凭空来的
      const sourceGone =
        !!p.sourceGroupId && !lexGroups.some((g) => g.groupId === p.sourceGroupId);
      return `<div class="lex-preset-row">
        <strong>${escapeHtml(p.name)}</strong>
        <span class="hint">${p.entries.length} 条${
          p.builtin ? ' · 内置' : ''
        }${used ? ` · 已绑定 ${used} 个组` : ''}${
          p.sourceGroupName ? ` · 来自「${escapeHtml(p.sourceGroupName)}」` : ''
        }${sourceGone ? '（来源组词表已删除）' : ''}</span>
        <span style="flex: 1"></span>
        ${
          p.builtin
            ? ''
            : `${presetSourceSelectHtml(p)}
               <button data-preset-update="${escapeHtml(p.id)}" ${
                 lexGroups.length === 0
                   ? 'disabled title="先打开一个小组的词表，才有词可以更新"'
                   : 'title="用所选小组当前已确认的词表覆盖这套预设的快照"'
               }>用本组词表更新</button>
               <button data-preset-rename="${escapeHtml(p.id)}">改名</button>
               <button data-preset-delete="${escapeHtml(p.id)}" class="danger">删除</button>`
        }
      </div>`;
    })
    .join('');
}

async function loadLexGroup(groupId: string): Promise<void> {
  try {
    const res = await send<{ lexicon: GroupLexicon | null }>({ type: 'lexicon:get', groupId });
    if (res.lexicon) lexCache.set(groupId, res.lexicon);
  } catch {
    /* 读不到就沿用缓存 */
  }
}

function lexEntryHtml(e: AliasEntry): string {
  const stateBadge = e.archived
    ? '<i class="badge">已归档</i>'
    : e.status === 'suggested'
      ? '<i class="badge">待确认</i>'
      : '';
  return `<div class="lex-entry">
    <div class="lex-entry-main">
      <strong>${escapeHtml(e.canonical)}</strong>
      ${stateBadge}
      ${e.usedIn > 0 ? `<i class="badge">用过 ${e.usedIn} 次</i>` : ''}
      <div class="hint lex-entry-aliases">${
        e.aliases.length ? escapeHtml(e.aliases.join('、')) : '（无其它叫法）'
      }</div>
    </div>
    <div class="lex-entry-actions">
      <button data-lex-action="rename" data-name="${escapeHtml(e.canonical)}">改名</button>
      <button data-lex-action="alias" data-name="${escapeHtml(e.canonical)}">＋叫法</button>
      <button data-lex-action="delete" data-name="${escapeHtml(e.canonical)}" class="danger">删除</button>
    </div>
  </div>`;
}

function lexEditFormHtml(groupId: string): string {
  const edit = lexEdit;
  if (!edit || edit.groupId !== groupId) return '';
  const label =
    edit.kind === 'add'
      ? '添加一个新条目'
      : edit.kind === 'rename'
        ? `把「${edit.canonical ?? ''}」改名`
        : `给「${edit.canonical ?? ''}」再加一个叫法`;
  const value = edit.kind === 'rename' ? edit.canonical ?? '' : '';
  return `<div class="lex-edit" data-lex-edit="${escapeHtml(groupId)}">
    <div class="hint">${escapeHtml(label)}</div>
    <input data-lex-field="name" value="${escapeHtml(value)}" placeholder="${
      edit.kind === 'alias' ? '新叫法，如 zzx' : '正式名称，如 厉娜'
    }" />
    ${
      edit.kind === 'add'
        ? '<input data-lex-field="aliases" placeholder="其它叫法，用、或 , 分隔（可留空）" />'
        : ''
    }
    <div class="row">
      <button data-lex-action="save">保存</button>
      <button data-lex-action="cancel">取消</button>
    </div>
  </div>`;
}

function lexEditorHtml(g: LexiconGroupSummary): string {
  if (!lexExpanded.has(g.groupId)) return '';
  const lex = lexCache.get(g.groupId);
  if (!lex) return `<div class="lex-editor" data-lex-group="${escapeHtml(g.groupId)}"><span class="hint">读取词表…</span></div>`;
  const entries = [...lex.entries].sort(
    (a, b) => Number(a.archived) - Number(b.archived) || a.canonical.localeCompare(b.canonical, 'zh'),
  );
  const bound = bindingPreset(g.groupId);
  const seedLabel = bound ? `载入「${bound.name}」（${bound.entries.length} 条）` : '载入内置预设';
  return `<div class="lex-editor" data-lex-group="${escapeHtml(g.groupId)}">
    <div class="row lex-editor-bar">
      <button data-lex-action="add">＋ 添加条目</button>
      <button data-lex-action="seed">${escapeHtml(seedLabel)}</button>
      <button data-lex-action="save-preset" title="把本组已确认的词条存成一套可复用的预设">存为预设</button>
      <span class="hint">${
        lex.seededAt
          ? `已载入过${lex.seededPreset ? `「${escapeHtml(
              findSeedPreset(state.config!, lex.seededPreset)?.name ?? lex.seededPreset,
            )}」` : '预设'}，删掉的条目不会被复活`
          : '还没载入过预设'
      }</span>
    </div>
    ${lexEditFormHtml(g.groupId)}
    ${
      entries.length
        ? entries.map((e) => lexEntryHtml(e)).join('')
        : `<div class="hint">这个组的词表还是空的；可以点「＋ 添加条目」或「${escapeHtml(
            seedLabel,
          )}」。</div>`
    }
  </div>`;
}

function lexRowHtml(g: LexiconGroupSummary): string {
  const open = lexExpanded.has(g.groupId);
  const config = state.config;
  const binding = config?.groupSeedBindings[g.groupId] ?? '';
  const options = (config ? allSeedPresets(config) : [])
    .map(
      (p) =>
        `<option value="${escapeHtml(p.id)}" ${binding === p.id ? 'selected' : ''}>${escapeHtml(
          p.name,
        )}（${p.entries.length} 条）</option>`,
    )
    .join('');
  return `<div class="lex-group">
    <div class="lex-group-head">
      <button class="lex-group-name" data-lex-toggle="${escapeHtml(g.groupId)}" title="展开/收起词表">
        ${open ? '▾' : '▸'} ${escapeHtml(g.groupName || g.groupId)}
      </button>
      <span class="hint">已确认 ${g.confirmed} · 待确认 ${g.suggested} · 候选 ${g.pending}</span>
      <label class="hint lex-auto" title="绑定哪套预设；选「不载入」就保持空表">
        载入预设
        <select data-lex-binding="${escapeHtml(g.groupId)}">
          <option value="">不载入</option>
          ${options}
        </select>
      </label>
      <span style="flex: 1"></span>
      <button data-lex-export="${escapeHtml(g.groupId)}">导出</button>
      <button data-lex-forget="${escapeHtml(g.groupId)}" class="danger">删除</button>
    </div>
    ${lexEditorHtml(g)}
  </div>`;
}

async function renderLexicons(): Promise<void> {
  const box = $('lex-groups');
  try {
    const res = await send<{ groups: LexiconGroupSummary[] }>({ type: 'lexicon:list' });
    lexGroups = res.groups ?? [];
    if (lexGroups.length === 0) {
      box.innerHTML =
        '<span class="hint">还没有词表。词表按小组独立：打开话题页 → 面板「📖 词典」，点一下预设即可载入；用过的组会出现在这里，可展开逐条增删改。</span>';
      renderLexPresets();
      return;
    }
    // 展开的组重新拉一遍（可能有别的页面刚改过）
    await Promise.all([...lexExpanded].map((id) => loadLexGroup(id)));
    box.innerHTML = lexGroups.map(lexRowHtml).join('');
    renderLexPresets();
  } catch (err) {
    box.innerHTML = `<span class="hint">读取失败：${escapeHtml(err instanceof Error ? err.message : String(err))}</span>`;
  }
}

async function saveLexEdit(groupId: string): Promise<void> {
  const edit = lexEdit;
  if (!edit || edit.groupId !== groupId) return;
  // groupId 是豆瓣数字 id；只用引号转义即可，不依赖 CSS.escape（老浏览器/jsdom 没有）
  const form = document.querySelector<HTMLElement>(
    `[data-lex-edit="${groupId.replace(/["\\]/g, '\\$&')}"]`,
  );
  const name = (form?.querySelector('[data-lex-field="name"]') as HTMLInputElement | null)?.value.trim() ?? '';
  if (!name) {
    toast('请先填写名称');
    return;
  }
  const group = findLexGroup(groupId);
  try {
    let res: { lexicon: GroupLexicon };
    if (edit.kind === 'add') {
      const aliasText =
        (form?.querySelector('[data-lex-field="aliases"]') as HTMLInputElement | null)?.value ?? '';
      const aliases = aliasText
        .split(/[、,，\s]+/)
        .map((a) => a.trim())
        .filter(Boolean);
      res = await send<{ lexicon: GroupLexicon }>({
        type: 'lexicon:add',
        groupId,
        groupName: group?.groupName ?? '',
        canonical: name,
        aliases,
      });
    } else if (edit.kind === 'rename') {
      res = await send<{ lexicon: GroupLexicon }>({
        type: 'lexicon:rename',
        groupId,
        from: edit.canonical ?? '',
        to: name,
      });
    } else {
      const entry = lexCache.get(groupId)?.entries.find((e) => e.canonical === edit.canonical);
      const aliases = [...(entry?.aliases ?? []), name];
      res = await send<{ lexicon: GroupLexicon }>({
        type: 'lexicon:setAliases',
        groupId,
        canonical: edit.canonical ?? '',
        aliases,
      });
    }
    lexCache.set(groupId, res.lexicon);
    lexEdit = null;
    toast('已保存');
    await renderLexicons();
  } catch (err) {
    toast(`保存失败：${err instanceof Error ? err.message : String(err)}`);
  }
}

async function setLexBinding(groupId: string, presetId: string): Promise<void> {
  const config = state.config;
  if (!config) return;
  const bindings = { ...config.groupSeedBindings };
  if (presetId) bindings[groupId] = presetId;
  else delete bindings[groupId];
  try {
    const saved = await send<{ config: ConfigV2 }>({
      type: 'config:set',
      patch: { groupSeedBindings: bindings },
    });
    state.config = saved.config;
    if (presetId) {
      const group = findLexGroup(groupId);
      const res = await send<{ lexicon: GroupLexicon }>({
        type: 'lexicon:applySeed',
        groupId,
        groupName: group?.groupName ?? '',
        presetId,
      });
      lexCache.set(groupId, res.lexicon);
    }
    toast(
      presetId
        ? '已绑定：这个组下次打开/分析会自动带这套预设'
        : '已取消绑定：这个组不再自动载入',
    );
    await renderLexPresets();
    await renderLexicons();
  } catch (err) {
    toast(`设置失败：${err instanceof Error ? err.message : String(err)}`);
  }
}

/** 把本组已确认的词条存成一套可复用预设 */
async function saveGroupAsPreset(groupId: string): Promise<void> {
  const config = state.config;
  const lex = lexCache.get(groupId);
  if (!config || !lex) return;
  const group = findLexGroup(groupId);
  const entries = lex.entries
    .filter((e) => e.status === 'confirmed' && !e.archived)
    .map((e) => ({
      canonical: e.canonical,
      kind: e.kind,
      aliases: [...e.aliases],
      ...(e.meaning ? { meaning: e.meaning } : {}),
    }));
  if (entries.length === 0) {
    toast('本组词表还没有已确认的条目');
    return;
  }
  const name = window.prompt('预设名称', `${group?.groupName || groupId}预设`);
  if (!name?.trim()) return;
  const preset: SeedPreset = {
    id: `preset-${Date.now().toString(36)}`,
    name: name.trim(),
    entries,
    sourceGroupId: groupId,
    ...(group?.groupName ? { sourceGroupName: group.groupName } : {}),
  };
  try {
    const saved = await send<{ config: ConfigV2 }>({
      type: 'config:set',
      patch: { seedPresets: [...config.seedPresets, preset] },
    });
    state.config = saved.config;
    toast('已保存为预设，可在任意组的下拉里选择');
    renderLexPresets();
    await renderLexicons();
  } catch (err) {
    toast(`保存失败：${err instanceof Error ? err.message : String(err)}`);
  }
}

/** 用来源组当前的词表重拍预设快照（预设本身是快照，不会自己跟着源组变） */
async function updatePresetFromGroup(presetId: string): Promise<void> {
  const config = state.config;
  const preset = config?.seedPresets.find((p) => p.id === presetId);
  if (!config || !preset) return;
  const select = document.querySelector<HTMLSelectElement>(
    `[data-preset-source="${presetId.replace(/["\\]/g, '\\$&')}"]`,
  );
  const groupId = (select?.value || preset.sourceGroupId || '').trim();
  if (!groupId) {
    toast('先选一个来源组');
    return;
  }
  const group = findLexGroup(groupId);
  const groupName = group?.groupName || preset.sourceGroupName || groupId;
  if (
    !window.confirm(
      `用「${groupName}」当前${group ? ` ${group.confirmed} 条` : ''}已确认的词表，覆盖预设「${
        preset.name
      }」现有的 ${preset.entries.length} 条？`,
    )
  ) {
    return;
  }
  try {
    const res = await send<{
      preset: SeedPreset;
      config: ConfigV2;
      count: number;
      groupName: string;
    }>({ type: 'preset:updateFromGroup', presetId, groupId });
    state.config = res.config;
    toast(
      `「${preset.name}」已更新为 ${res.count} 条（来自「${
        res.groupName || groupName
      }」）；已绑定它的组要再点「载入预设」才带上新词`,
    );
    renderLexPresets();
    await renderLexicons();
  } catch (err) {
    toast(`更新失败：${err instanceof Error ? err.message : String(err)}`);
  }
}

async function renameSeedPreset(presetId: string): Promise<void> {
  const config = state.config;
  const preset = config?.seedPresets.find((p) => p.id === presetId);
  if (!config || !preset) return;
  const name = window.prompt('预设名称', preset.name);
  if (!name?.trim() || name.trim() === preset.name) return;
  try {
    const next = config.seedPresets.map((p) =>
      p.id === presetId ? { ...p, name: name.trim() } : p,
    );
    const saved = await send<{ config: ConfigV2 }>({
      type: 'config:set',
      patch: { seedPresets: next },
    });
    state.config = saved.config;
    toast('已改名');
    renderLexPresets();
    await renderLexicons();
  } catch (err) {
    toast(`改名失败：${err instanceof Error ? err.message : String(err)}`);
  }
}

async function deleteSeedPreset(presetId: string): Promise<void> {
  const config = state.config;
  const preset = config?.seedPresets.find((p) => p.id === presetId);
  if (!config || !preset) return;
  if (!window.confirm(`删除预设「${preset.name}」？已绑定它的组会恢复成「不载入」。`)) return;
  try {
    const bindings = { ...config.groupSeedBindings };
    for (const [groupId, id] of Object.entries(bindings)) {
      if (id === presetId) delete bindings[groupId];
    }
    const saved = await send<{ config: ConfigV2 }>({
      type: 'config:set',
      patch: {
        seedPresets: config.seedPresets.filter((p) => p.id !== presetId),
        groupSeedBindings: bindings,
      },
    });
    state.config = saved.config;
    toast('预设已删除');
    renderLexPresets();
    await renderLexicons();
  } catch (err) {
    toast(`删除失败：${err instanceof Error ? err.message : String(err)}`);
  }
}

async function forgetLexGroup(groupId: string): Promise<void> {
  const group = findLexGroup(groupId);
  if (!window.confirm(`删除「${group?.groupName || groupId}」的整套代号词表？不可恢复。`)) return;
  await send({ type: 'lexicon:forget', groupId });
  lexExpanded.delete(groupId);
  lexCache.delete(groupId);
  // 后台会把该组从自动载入白名单里摘掉，这里同步一下配置
  const conf = await send<{ config: ConfigV2 }>({ type: 'config:get' });
  state.config = conf.config;
  toast('已删除');
  await renderLexicons();
}

async function deleteLexEntry(groupId: string, canonical: string): Promise<void> {
  if (!window.confirm(`删除「${canonical}」？`)) return;
  try {
    const res = await send<{ lexicon: GroupLexicon }>({
      type: 'lexicon:delete',
      groupId,
      canonical,
    });
    lexCache.set(groupId, res.lexicon);
    toast('已删除');
    await renderLexicons();
  } catch (err) {
    toast(`删除失败：${err instanceof Error ? err.message : String(err)}`);
  }
}

async function applySeedToGroup(groupId: string): Promise<void> {
  try {
    const group = findLexGroup(groupId);
    const preset = bindingPreset(groupId);
    const res = await send<{ lexicon: GroupLexicon; added?: number }>({
      type: 'lexicon:applySeed',
      groupId,
      groupName: group?.groupName ?? '',
      ...(preset ? { presetId: preset.id } : { presetId: BUILTIN_SEED_PRESET_ID }),
    });
    lexCache.set(groupId, res.lexicon);
    toast(`已载入内置预设${res.added ? `（新增 ${res.added} 条）` : ''}`);
    await renderLexicons();
  } catch (err) {
    toast(`载入失败：${err instanceof Error ? err.message : String(err)}`);
  }
}

async function exportLexGroup(groupId: string): Promise<void> {
  const out = await send<{ text: string }>({ type: 'lexicon:exportText', groupId });
  const blob = new Blob([out.text ?? ''], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `douban-lexicon-${groupId}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  toast('已导出');
}

/** 事件委托只绑一次：列表会频繁重渲染，逐次绑会重复触发 */
function bindLexGroups(): void {
  const box = $('lex-groups');
  box.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement;
    const toggle = target.closest<HTMLElement>('[data-lex-toggle]');
    if (toggle?.dataset['lexToggle']) {
      const groupId = toggle.dataset['lexToggle'];
      void (async () => {
        if (lexExpanded.has(groupId)) {
          lexExpanded.delete(groupId);
          lexEdit = null;
        } else {
          lexExpanded.add(groupId);
          await loadLexGroup(groupId);
        }
        await renderLexicons();
      })();
      return;
    }
    const exportBtn = target.closest<HTMLElement>('[data-lex-export]');
    if (exportBtn?.dataset['lexExport']) {
      void exportLexGroup(exportBtn.dataset['lexExport']);
      return;
    }
    const forget = target.closest<HTMLElement>('[data-lex-forget]');
    if (forget?.dataset['lexForget']) {
      void forgetLexGroup(forget.dataset['lexForget']);
      return;
    }
    const groupWrap = target.closest<HTMLElement>('[data-lex-group]');
    const groupId = groupWrap?.dataset['lexGroup'];
    const actionEl = target.closest<HTMLElement>('[data-lex-action]');
    if (!groupId || !actionEl) return;
    const action = actionEl.dataset['lexAction'];
    const name = actionEl.dataset['name'] ?? '';
    if (action === 'add') {
      lexEdit = { groupId, kind: 'add' };
      void renderLexicons();
    } else if (action === 'rename') {
      lexEdit = { groupId, kind: 'rename', canonical: name };
      void renderLexicons();
    } else if (action === 'alias') {
      lexEdit = { groupId, kind: 'alias', canonical: name };
      void renderLexicons();
    } else if (action === 'delete') {
      void deleteLexEntry(groupId, name);
    } else if (action === 'seed') {
      void applySeedToGroup(groupId);
    } else if (action === 'save-preset') {
      void saveGroupAsPreset(groupId);
    } else if (action === 'save') {
      void saveLexEdit(groupId);
    } else if (action === 'cancel') {
      lexEdit = null;
      void renderLexicons();
    }
  });

  // 绑定下拉：change 不冒泡到 click，单独监听
  box.addEventListener('change', (ev) => {
    const select = ev.target;
    if (select instanceof HTMLSelectElement && select.dataset['lexBinding']) {
      void setLexBinding(select.dataset['lexBinding'], select.value);
    }
  });
}

/** 预设词库的改名/删除按钮 */
function bindLexPresets(): void {
  const box = document.getElementById('lex-presets');
  if (!box) return;
  box.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement;
    const rename = target.closest<HTMLElement>('[data-preset-rename]');
    if (rename?.dataset['presetRename']) {
      void renameSeedPreset(rename.dataset['presetRename']);
      return;
    }
    const del = target.closest<HTMLElement>('[data-preset-delete]');
    if (del?.dataset['presetDelete']) {
      void deleteSeedPreset(del.dataset['presetDelete']);
      return;
    }
    const update = target.closest<HTMLElement>('[data-preset-update]');
    if (update?.dataset['presetUpdate']) {
      void updatePresetFromGroup(update.dataset['presetUpdate']);
    }
  });
}

// ───────────────────────── 数据 ─────────────────────────

// ───────────────────────── 我的豆列 ─────────────────────────

interface DoulistRow {
  id: string;
  name: string;
}

const DOULIST_CACHE_KEY = 'da_doulists_v1';

/**
 * 我的豆列（只读）。
 *
 * 豆列列表来自帖子页收藏时缓存下来的 `available_doulists` 结果 —— 设置页是扩展自己的
 * 源，跨域抓豆瓣会被 CORS/403 挡住，所以这里只读缓存、不假装能联网刷新。
 * 打开/复制链接不受影响，直接用豆列页地址。
 */
async function renderDoulists(): Promise<void> {
  const box = $('doulist-list');
  if (!box) return;
  let list: DoulistRow[] = [];
  try {
    const got = await chrome.storage.local.get([DOULIST_CACHE_KEY]);
    const payload = got?.[DOULIST_CACHE_KEY] as { list?: DoulistRow[] } | undefined;
    if (Array.isArray(payload?.list)) list = payload.list;
  } catch {
    list = [];
  }

  if (list.length === 0) {
    box.innerHTML =
      '<span class="hint">还没有记录。去任意帖子页点一次「收藏」，选好收藏夹后这里就会出现。</span>';
    return;
  }

  box.innerHTML = `
    <div class="doulist-rows">
      ${list
        .map(
          (d) => `<div class="doulist-row" data-doulist-id="${d.id}">
            <span class="doulist-name">${d.name}</span>
            <span class="doulist-id hint">#${d.id}</span>
            <span style="flex:1"></span>
            <button class="doulist-open" data-id="${d.id}">打开</button>
            <button class="doulist-copy" data-id="${d.id}">复制链接</button>
          </div>`,
        )
        .join('')}
    </div>`;
}

function doulistUrl(id: string): string {
  return `https://www.douban.com/doulist/${encodeURIComponent(id)}/`;
}

/** 在 App 内打开（有原生桥就用桥，否则新标签页） */
function openDoulistInApp(id: string): void {
  const url = doulistUrl(id);
  const bridge = (globalThis as unknown as { __DA_ANDROID__?: { openInApp?: (u: string) => void } }).__DA_ANDROID__;
  if (bridge?.openInApp) {
    bridge.openInApp(url);
    return;
  }
  try {
    void chrome.tabs.create({ url });
  } catch {
    window.open(url, '_blank');
  }
}

function bindDoulistActions(): void {
  $('doulist-list')?.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement;
    const openBtn = target.closest<HTMLElement>('.doulist-open');
    if (openBtn?.dataset['id']) {
      openDoulistInApp(openBtn.dataset['id']);
      return;
    }
    const copyBtn = target.closest<HTMLElement>('.doulist-copy');
    if (copyBtn?.dataset['id']) {
      const url = doulistUrl(copyBtn.dataset['id']);
      void navigator.clipboard
        ?.writeText(url)
        .then(() => toast('豆列链接已复制'))
        .catch(() => toast(url));
    }
  });

  $('doulist-refresh')?.addEventListener('click', () => {
    void renderDoulists().then(() => toast('已读取本地记录'));
  });

  $('doulist-clear')?.addEventListener('click', () => {
    void (async () => {
      try {
        await chrome.storage.local.remove([DOULIST_CACHE_KEY]);
      } catch {
        /* ignore */
      }
      await renderDoulists();
      toast('已清空本地豆列记录');
    })();
  });
}

async function refreshDataCount(): Promise<void> {
  void renderDoulists().catch(() => undefined);
  try {
    const stats = await send<{
      count: number;
      floors: number;
      groups: number;
      lastExportTime: number;
    }>({ type: 'history:stats' });
    $('data-count').textContent = `${stats.count} 条`;
    $('data-floors').textContent = `${stats.floors.toLocaleString('zh-CN')} 层`;
    $('data-groups').textContent = `${stats.groups} 个`;
    $('data-backup').textContent = stats.lastExportTime
      ? new Date(stats.lastExportTime).toLocaleString('zh-CN')
      : '还没有备份过';
  } catch {
    $('data-count').textContent = '读取失败';
  }
  try {
    const res = await send<{ logs: unknown[] }>({ type: 'logs:list', limit: 300 });
    $('log-count').textContent = `${res.logs.length} 条（按月存储，自动清理旧月份）`;
  } catch {
    $('log-count').textContent = '读取失败';
  }
}

function triggerDownload(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * 导出诊断包。
 *
 * 汇总三方信息：页面自己知道的配置、后台的日志、历史库的计数。
 * 脱敏在 shared/diagnose.ts 里做（有单测），这里只负责组织取数。
 */
async function exportDiagnostics(): Promise<void> {
  try {
    const [info, logs, stats] = await Promise.all([
      send<{
        providerId?: string;
        providerName?: string;
        baseUrl?: string;
        model?: string;
        hasKey?: boolean;
        permission?: boolean;
        targets?: number;
      }>({ type: 'providers:info' }),
      send<{ logs?: { time: number; level: string; step: string; detail?: string }[] }>({
        type: 'logs:list',
        level: 'all',
        limit: 500,
      }),
      send<{ count?: number; floors?: number; groups?: number }>({ type: 'history:stats' }),
    ]);
    const bundle = buildDiagnosticBundle({
      version: chrome.runtime.getManifest().version,
      userAgent: navigator.userAgent,
      provider: {
        id: info.providerId ?? state.config?.providerId ?? '',
        name: info.providerName ?? '',
        baseUrl: info.baseUrl ?? state.config?.baseUrl ?? '',
        model: info.model ?? state.config?.model ?? '',
        hasKey: Boolean(info.hasKey),
        permission: Boolean(info.permission),
        targets: Number(info.targets ?? 0),
      },
      settings: (state.config?.analysis ?? {}) as unknown as Record<string, unknown>,
      logs: logs.logs ?? [],
      history: {
        count: Number(stats.count ?? 0),
        floors: Number(stats.floors ?? 0),
        groups: Number(stats.groups ?? 0),
      },
    });
    triggerDownload(diagnosticFileName(), JSON.stringify(bundle, null, 2), 'application/json');
    toast(`已导出诊断包：${describeBundle(bundle)}`);
  } catch (err) {
    toast(`导出失败：${err instanceof Error ? err.message : String(err)}`);
  }
}

function bindDiagnostics(): void {
  const btn = document.getElementById('diag-export');
  btn?.addEventListener('click', () => {
    void exportDiagnostics();
  });
}

function bindData(): void {
  $('data-export-html').addEventListener('click', () => {
    void (async () => {
      try {
        const res = await send<{ html: string; count: number }>({ type: 'history:exportHtml' });
        if (!res.count) {
          toast('还没有历史记录');
          return;
        }
        triggerDownload(
          `douban-history-${new Date().toISOString().slice(0, 10)}.html`,
          res.html,
          'text/html;charset=utf-8',
        );
        toast(`已导出 ${res.count} 条 HTML（可直接回导）`);
      } catch (err) {
        toast(`导出失败：${err instanceof Error ? err.message : String(err)}`);
      }
    })();
  });

  $('data-backup-now').addEventListener('click', () => {
    void (async () => {
      try {
        const res = await send<{ ok: boolean; count?: number; skipped?: string }>({
          type: 'backup:now',
        });
        toast(res.ok ? `已备份 ${res.count} 条到下载目录` : res.skipped ?? '备份失败');
        await refreshDataCount();
      } catch (err) {
        toast(`备份失败：${err instanceof Error ? err.message : String(err)}`);
      }
    })();
  });

  bindDoulistActions();

  $('data-clear-logs').addEventListener('click', () => {
    void (async () => {
      if (!window.confirm('清空所有分析日志？')) return;
      const res = await send<{ removed: number }>({ type: 'logs:clear' });
      toast(`已清空 ${res.removed} 条日志`);
      await refreshDataCount();
    })();
  });

  $('data-export').addEventListener('click', () => {
    void (async () => {
      const res = await send<{ entries: unknown[] }>({ type: 'history:export' });
      const blob = new Blob([JSON.stringify({ schemaVersion: 2, entries: res.entries }, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `douban-ai-history-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast(`已导出 ${res.entries.length} 条`);
    })();
  });

  $('data-import').addEventListener('click', () => $('data-file').click());

  $('data-file').addEventListener('change', () => {
    void (async () => {
      const input = $('data-file') as HTMLInputElement;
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
        const res = await send<{ imported: number }>({ type: 'history:import', entries });
        toast(`已导入 ${res.imported} 条`);
        await refreshDataCount();
      } catch (err) {
        toast(`导入失败：${err instanceof Error ? err.message : String(err)}`);
      } finally {
        input.value = '';
      }
    })();
  });

  $('data-clear').addEventListener('click', () => {
    void (async () => {
      if (!window.confirm('确定清空所有历史记录？不可恢复。')) return;
      await send({ type: 'history:clear' });
      toast('历史已清空');
      await refreshDataCount();
    })();
  });
}

// ───────────────────────── 状态 ─────────────────────────

async function renderStatus(): Promise<void> {
  try {
    const info = await send<{
      providerName: string;
      model: string;
      baseUrl: string;
      hasKey: boolean;
      permission: boolean;
      originPattern: string;
    }>({ type: 'providers:info' });
    const count = providerCount();
    $('status-body').innerHTML = `
      <div class="kv"><span>当前供应商</span><span>${escapeHtml(info.providerName)}</span></div>
      <div class="kv"><span>模型</span><span>${escapeHtml(info.model || '（未选）')}</span></div>
      <div class="kv"><span>Base URL</span><span>${escapeHtml(info.baseUrl || '（未设）')}</span></div>
      <div class="kv"><span>API Key</span><span>${info.hasKey ? '已配置' : '未配置'}</span></div>
      <div class="kv"><span>域名授权</span><span>${info.permission ? '已授权' : `未授权（${escapeHtml(info.originPattern || '—')}）`}</span></div>
      <div class="kv"><span>预置供应商</span><span>${count.total} 家</span></div>
      <div class="kv"><span>我的供应商</span><span>${state.config?.targets.length ?? 0} 个（点上方卡片一键切回）</span></div>
    `;
  } catch (err) {
    $('status-body').textContent = `读取失败：${err instanceof Error ? err.message : String(err)}`;
  }
}

// ───────────────────────── 启动 ─────────────────────────

async function loadInitialConfig(): Promise<ConfigV2> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    try {
      const res = await Promise.race([
        send<{ config: ConfigV2 }>({ type: 'config:get' }),
        new Promise<never>((_, rej) => window.setTimeout(() => rej(new Error('后台尚未响应')), 2500)),
      ]);
      if (res?.config) return res.config;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => window.setTimeout(r, 250));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('读取设置超时');
}

async function init(): Promise<void> {
  // 先把左边 49 家供应商列表画出来，避免后台冷启动期间一整块白屏
  renderProviderList();
  try {
    state.config = await loadInitialConfig();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const saved = $('saved-list');
    saved.innerHTML = `<span class="result-fail">读取失败：${escapeHtml(msg)}</span> <button id="cfg-retry" style="margin-left:8px">重试</button>`;
    document.getElementById('cfg-retry')?.addEventListener('click', () => {
      saved.innerHTML = '<span class="hint">读取中…</span>';
      void init();
    });
    select('deepseek');
    return;
  }

  const stored = (await chrome.storage.local.get(['recentProviders'])) as {
    recentProviders?: string[];
  };
  state.recent = stored.recentProviders ?? [];

  // 明暗/配色统一由爬楼界面的主题决定，这里只负责套上
  await applyStoredTheme();

  renderProviderList();
  bindSettings();
  bindData();
  bindSettingsBackup();
  $('saved-list').addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement;
    const del = target.closest<HTMLElement>('[data-save-del]');
    if (del?.dataset['saveDel']) {
      void deleteSavedTarget(del.dataset['saveDel']);
      return;
    }
    const open = target.closest<HTMLElement>('[data-save-open]');
    if (open?.dataset['saveOpen'] && open.dataset['saveOpen'] !== activeTargetId(state.config!)) {
      void activateTarget(open.dataset['saveOpen']);
    }
  });
  void renderRunningHint();
  void refreshDataCount();
  void renderStatus();
  renderFreePresetBanner();
  renderTutorialHub();
  void maybeAutoOpenTutorial();
  bindDiagnostics();
  bindLexGroups();
  bindLexPresets();
  renderLexPresets();
  void renderLexicons();

  const activeId = activeTargetId(state.config);
  const initial =
    state.config.targets.some((t) => t.id === activeId) && activeId.startsWith('custom:')
      ? activeId
      : findProvider(state.config.providerId)
        ? state.config.providerId
        : 'deepseek';
  select(initial);

  // 搜索 + 键盘
  const search = $('pv-search') as HTMLInputElement;
  const onSearch = (): void => {
    state.query = search.value;
    state.activeIndex = 0;
    renderProviderList();
  };
  search.addEventListener('input', onSearch);
  search.addEventListener('keydown', (ev) => {
    const items = visibleProviders();
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      state.activeIndex = Math.min(items.length - 1, state.activeIndex + 1);
      renderProviderList();
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      state.activeIndex = Math.max(0, state.activeIndex - 1);
      renderProviderList();
    } else if (ev.key === 'Enter') {
      const pick = items[state.activeIndex] ?? items[0];
      if (pick) select(pick.id);
    } else if (ev.key === 'Escape') {
      search.value = '';
      onSearch();
    }
  });

  $('pv-list').addEventListener('click', (ev) => {
    const item = (ev.target as HTMLElement).closest<HTMLElement>('.pv-item');
    if (item?.dataset['id']) {
      select(item.dataset['id']);
      if (window.innerWidth <= 680) {
        document.getElementById('pv-detail')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      }
    }
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === '/' && document.activeElement !== search) {
      ev.preventDefault();
      search.focus();
    }
  });

  // 组顺序仅用于文档：GROUP_ORDER 已在 search 内部使用
  void GROUP_ORDER;
}

void init();
