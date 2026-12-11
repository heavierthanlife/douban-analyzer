import type { ConfigV2, GroupLexicon, SeedEntry, SeedPreset } from '../shared/types.js';
import { SEED_ENTRIES } from './seed-cn.js';

/**
 * 预设词库。
 *
 * 内置一套「音综圈预设」（51 条，用户逐条确认过）；用户可以把某个小组的
 * 现成词表另存为自定义预设，再绑定到别的小组。
 *
 * 关键规则：**没有绑定就没有预设**。乐子组不绑就保持空表，
 * 不会像以前那样被自动灌进「🐟=周深」。
 */

export const BUILTIN_SEED_PRESET_ID = 'builtin-yinzong';

export const BUILTIN_SEED_PRESETS: SeedPreset[] = [
  {
    id: BUILTIN_SEED_PRESET_ID,
    name: '音综圈预设',
    entries: SEED_ENTRIES,
    builtin: true,
  },
];

export function allSeedPresets(config: Pick<ConfigV2, 'seedPresets'>): SeedPreset[] {
  return [...BUILTIN_SEED_PRESETS, ...(config.seedPresets ?? [])];
}

export function findSeedPreset(
  config: Pick<ConfigV2, 'seedPresets'>,
  presetId: string | undefined,
): SeedPreset | undefined {
  if (!presetId) return undefined;
  return allSeedPresets(config).find((p) => p.id === presetId);
}

/** 识别「我离不开音综」小组名称（自动灌入内置音综预设，其余小组保持按需载入/手动复制） */
export function isYinzongGroupName(groupName?: string): boolean {
  return /我离不开音综/.test((groupName ?? '').trim());
}

/** 这个组绑定了哪套预设；没显式绑定时仅「我离不开音综」自动匹配内置音综预设 */
export function seedPresetForGroup(
  config: Pick<ConfigV2, 'seedPresets' | 'groupSeedBindings'>,
  groupId: string,
  groupName?: string,
): SeedPreset | undefined {
  const explicitId = config.groupSeedBindings?.[groupId];
  if (explicitId) return findSeedPreset(config, explicitId);
  if (isYinzongGroupName(groupName)) return findSeedPreset(config, BUILTIN_SEED_PRESET_ID);
  return undefined;
}

/**
 * 把某个小组词表里「已确认且未归档」的条目转成预设条目。
 *
 * 只收 confirmed：suggested 是还没定论的 AI 建议，带进预设会被固化下来。
 * 这是「存为预设」和「用本组词表更新」共用的同一套规则。
 */
export function presetEntriesFromLexicon(lex: GroupLexicon | null | undefined): SeedEntry[] {
  return (lex?.entries ?? [])
    .filter((e) => e.status === 'confirmed' && !e.archived)
    .map((e) => ({
      canonical: e.canonical,
      kind: e.kind,
      aliases: [...e.aliases],
      ...(e.meaning ? { meaning: e.meaning } : {}),
    }));
}
