import type { ProviderPreset } from '../../shared/types.js';

/**
 * Azure OpenAI。
 *
 * 与其它供应商的三点不同：
 *  1. 鉴权头是 `api-key` 而不是 `Authorization: Bearer`
 *  2. 路径里带部署名：`/openai/deployments/{deployment}/chat/completions`
 *  3. 必须带 `api-version` 查询参数
 */

export const DEFAULT_AZURE_API_VERSION = '2024-10-21';

export function isAzure(preset: ProviderPreset): boolean {
  return preset.protocol === 'azure';
}

export function azureChatUrl(baseUrl: string, apiVersion = DEFAULT_AZURE_API_VERSION): string {
  const base = baseUrl.replace(/\/+$/, '');
  const sep = base.includes('?') ? '&' : '?';
  return `${base}/chat/completions${sep}api-version=${encodeURIComponent(apiVersion)}`;
}

export function azureHeaders(apiKey: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'api-key': apiKey,
  };
}
