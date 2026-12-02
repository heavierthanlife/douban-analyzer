import type { ChatMessage, ProviderPreset, ThinkingLevel } from '../shared/types.js';

/**
 * 各厂参数差异的集中处理。
 *
 * 这些差异不是猜的——来自 pi-ai 目录里的 compat 字段与各家文档：
 *  - 通义 / 千问系：思考开关是 `enable_thinking`，预算叫 `thinking_budget`
 *  - 智谱 / DeepSeek / 小米 MiMo 系：`thinking: { type: 'enabled' | 'disabled' }`
 *  - OpenAI / xAI：`reasoning_effort` 而不是开关
 *  - 其余厂商：未知，不猜——不认识就一个参数都不发
 */

export type ThinkingParam = 'enable_thinking' | 'thinking' | 'reasoning_effort' | 'none';

export interface QuirkSpec {
  /** 这个厂商用什么字段表达"思考" */
  thinkingParam: ThinkingParam;
  /** 输出长度字段名 */
  maxTokensField: 'max_tokens' | 'max_completion_tokens';
  /** 回填 assistant 历史时是否必须带 reasoning_content */
  requiresReasoningContent: boolean;
  /** 厂商是否只接受少数几档（例如小米只有 off/high） */
  allowedLevels?: ThinkingLevel[];
}

const DEFAULT_QUIRK: QuirkSpec = {
  thinkingParam: 'none',
  maxTokensField: 'max_tokens',
  requiresReasoningContent: false,
};

/** 只给"确认支持 reasoning_effort"的厂商发这个参数，避免 400 */
const REASONING_EFFORT_PROVIDERS = new Set(['openai', 'xai', 'meta']);

export function quirksFor(presetId: string): QuirkSpec {
  if (presetId.startsWith('qwen') || presetId.startsWith('dashscope')) {
    return { ...DEFAULT_QUIRK, thinkingParam: 'enable_thinking' };
  }
  if (presetId.startsWith('zhipu') || presetId.startsWith('zai') || presetId === 'deepseek') {
    return { ...DEFAULT_QUIRK, thinkingParam: 'thinking' };
  }
  if (presetId.startsWith('xiaomi')) {
    return {
      ...DEFAULT_QUIRK,
      thinkingParam: 'thinking',
      requiresReasoningContent: true,
      // 小米 MiMo 只映射了 off / high，low 要归一到 high
      allowedLevels: ['off', 'high'],
    };
  }
  if (REASONING_EFFORT_PROVIDERS.has(presetId)) {
    return { ...DEFAULT_QUIRK, thinkingParam: 'reasoning_effort' };
  }
  return DEFAULT_QUIRK;
}

/** 把用户选的档位收敛到该厂商真正支持的档位 */
export function normalizeLevel(preset: ProviderPreset, level: ThinkingLevel): ThinkingLevel {
  const quirk = quirksFor(preset.id);
  if (quirk.thinkingParam === 'none') return 'off';
  if (!quirk.allowedLevels) return level;
  if (quirk.allowedLevels.includes(level)) return level;
  // 不在允许列表里：往最近的可用档位靠
  if (level === 'low') return quirk.allowedLevels.includes('high') ? 'high' : 'off';
  return 'off';
}

/**
 * 把思考档位翻译成该厂商认识的请求字段。
 * 返回空对象表示"这个厂商没法控制思考"，调用方不要硬塞参数。
 */
export function thinkingParams(
  preset: ProviderPreset,
  level: ThinkingLevel,
): Record<string, unknown> {
  const quirk = quirksFor(preset.id);
  const effective = normalizeLevel(preset, level);

  switch (quirk.thinkingParam) {
    case 'enable_thinking':
      if (effective === 'off') return { enable_thinking: false };
      return effective === 'high'
        ? { enable_thinking: true, thinking_budget: 4096 }
        : { enable_thinking: true };
    case 'thinking':
      return { thinking: { type: effective === 'off' ? 'disabled' : 'enabled' } };
    case 'reasoning_effort':
      // off 时不发参数：很多模型不认 minimal，干脆交给默认
      if (effective === 'off') return {};
      return { reasoning_effort: effective };
    default:
      return {};
  }
}

/** 兼容旧调用点：按预设+档位写入请求体 */
export function applyThinkingPolicy(
  body: Record<string, unknown>,
  preset: ProviderPreset,
  level: ThinkingLevel = 'off',
): Record<string, unknown> {
  return Object.assign(body, thinkingParams(preset, level));
}

/**
 * 给回填的 assistant 消息补 reasoning_content。
 *
 * 管道基本是单轮（system + user），唯一出现 assistant 历史的地方是
 * "JSON 修复重试"——小米 MiMo 这类要求字段齐全，缺了会 400。
 */
export function prepareMessages(messages: ChatMessage[], preset: ProviderPreset): ChatMessage[] {
  const quirk = quirksFor(preset.id);
  if (!quirk.requiresReasoningContent) return messages;
  return messages.map((m) =>
    m.role === 'assistant' && m.reasoning_content === undefined
      ? { ...m, reasoning_content: '' }
      : m,
  );
}
