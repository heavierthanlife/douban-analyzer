import type { ConfigV2, ProviderTarget } from '../shared/types.js';

/**
 * 内置「免费预设」：天翼 AI 的 OpenAI 兼容端点。
 *
 * 为什么 Key 要编码：用户要求"不要在界面上露明文"。这里只是把它们拆成
 * 几段做了异或 + base64，**不是加密**——扩展是客户端代码，任何人解包都能
 * 还原。它只能挡住"肉眼扫一眼就看到 key"，挡不住有意的提取。
 *
 * 所以设置页必须显眼提示：多人共用同一免费额度会被限流，尽快换成自己的。
 */

const KEY_CHUNKS = [
  '1MyKlvWVn++Sl/Do4f3mleKR',
  '9sWe4dXhlv/A4urhyJ6S35fr',
  '0PTt0tDBxuLhkfTkzJbmktTU',
  '0g==',
];
const XOR_BYTE = 0xa7;

export const FREE_PRESET = {
  targetId: 'custom:https://api-maas.teleai.com.cn/v1',
  label: '天翼AI 免费预设',
  baseUrl: 'https://api-maas.teleai.com.cn/v1',
  model: 'xing4.1-preview',
} as const;

/** 还原内置 Key（只在后台自动激活/保存时调用，不用于展示） */
export function freePresetKey(): string {
  const bin = atob(KEY_CHUNKS.join(''));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  for (let i = 0; i < bytes.length; i += 1) bytes[i] = (bytes[i] as number) ^ XOR_BYTE;
  return new TextDecoder().decode(bytes);
}

export function freePresetTarget(): ProviderTarget {
  return {
    id: FREE_PRESET.targetId,
    providerId: 'custom',
    label: FREE_PRESET.label,
    baseUrl: FREE_PRESET.baseUrl,
    model: FREE_PRESET.model,
    lastUsedAt: Date.now(),
  };
}

/**
 * 生成"确保免费预设存在"的配置补丁。
 * @param activate 新安装时强制激活；更新时只在用户本来就用这个端点时才接管
 */
export function buildFreePresetPatch(
  config: ConfigV2,
  activate: boolean,
): Partial<ConfigV2> | null {
  const existing = config.targets.find((t) => t.id === FREE_PRESET.targetId);
  const keyId = FREE_PRESET.targetId;
  const needsKey = !config.keys[keyId];
  // 用户可能把 Base URL 填成完整端点（.../chat/completions），比较时先剥掉
  const normalize = (url: string): string =>
    url
      .trim()
      .replace(/\/+$/, '')
      .replace(/\/(?:chat\/completions|completions)$/i, '');
  const activeSame =
    config.providerId === 'custom' && normalize(config.baseUrl) === FREE_PRESET.baseUrl;
  if (existing && !needsKey && !activate && !activeSame) return null;

  const target = freePresetTarget();
  const targets = existing
    ? config.targets.map((t) => (t.id === target.id ? { ...t, ...target } : t))
    : [...config.targets, target];
  const patch: Partial<ConfigV2> = { targets };
  if (needsKey) patch.keys = { ...config.keys, [keyId]: freePresetKey() };
  if (activate || activeSame) {
    patch.providerId = 'custom';
    patch.baseUrl = FREE_PRESET.baseUrl;
    patch.model = FREE_PRESET.model;
    patch.protocol = 'openai';
    patch.auth = 'bearer';
  }
  return patch;
}
