import type { ProviderPreset } from '../shared/types.js';
import { modelsUrl, headersFor, type FetchLike, LlmHttpError, describeHttpError } from './adapters/openai.js';

export interface ModelInfo {
  id: string;
  ownedBy?: string;
}

const NON_CHAT = /embed|tts|whisper|moderation|dall-?e|rerank|speech|transcri|ocr|audio|image-gen|flux|stable-diffusion/i;

/** 越像聊天模型越靠前，方便用户不用翻几十条 */
function chatRank(id: string): number {
  const s = id.toLowerCase();
  if (/(chat|instruct|turbo)/.test(s)) return 0;
  if (/(flash|mini|plus|pro|max|large|medium|small)/.test(s)) return 1;
  return 2;
}

export function parseModelList(payload: unknown): ModelInfo[] {
  const raw: unknown[] = Array.isArray(payload)
    ? payload
    : (() => {
        const obj = payload as Record<string, unknown> | null;
        for (const key of ['data', 'models', 'items']) {
          const v = obj?.[key];
          if (Array.isArray(v)) return v;
        }
        return [];
      })();

  const out: ModelInfo[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    let id: string | undefined;
    let ownedBy: string | undefined;
    if (typeof item === 'string') id = item;
    else if (item && typeof item === 'object') {
      const o = item as Record<string, unknown>;
      const candidate = o['id'] ?? o['model'] ?? o['name'];
      if (typeof candidate === 'string') id = candidate;
      if (typeof o['owned_by'] === 'string') ownedBy = o['owned_by'];
    }
    if (!id || seen.has(id)) continue;
    seen.add(id);
    if (NON_CHAT.test(id)) continue;
    out.push({ id, ownedBy });
  }
  out.sort((a, b) => {
    const r = chatRank(a.id) - chatRank(b.id);
    return r !== 0 ? r : a.id.localeCompare(b.id);
  });
  return out;
}

/**
 * 拉取模型列表。**免费**——不消耗生成额度，所以"连接测试"优先走这个。
 * 返回空数组表示该供应商没有 /models 端点，需要退回最小请求探测。
 */
export async function discoverModels(
  preset: ProviderPreset,
  apiKey: string,
  fetchImpl?: FetchLike,
  baseUrl = preset.baseUrl,
): Promise<ModelInfo[]> {
  const doFetch = fetchImpl ?? ((url: string, init?: RequestInit) => fetch(url, init));
  const url = modelsUrl(preset, baseUrl);
  const resp = await doFetch(url, { method: 'GET', headers: headersFor(preset, apiKey) });
  const text = await resp.text();

  if (resp.status === 404) return [];
  if (!resp.ok) {
    throw new LlmHttpError(resp.status, describeHttpError(resp.status, text), text);
  }
  try {
    return parseModelList(JSON.parse(text));
  } catch {
    return [];
  }
}
