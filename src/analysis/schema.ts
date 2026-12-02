import type { AnalysisResult, SegmentDigest } from '../shared/types.js';
import { describeIssues, validate, type SchemaNode, type ValidationIssue } from '../shared/json-contract.js';

export const SENTIMENTS = ['pos', 'neg', 'neutral', 'mixed'] as const;
export const HOTNESS = ['🔥🔥🔥', '🔥🔥', '🔥', '👍'] as const;

export const MAP_SCHEMA: SchemaNode = {
  type: 'object',
  required: ['points'],
  properties: {
    points: {
      type: 'array',
      items: {
        type: 'object',
        required: ['claim'],
        properties: {
          claim: { type: 'string', minLength: 2, maxLength: 120 },
          quotes: { type: 'array', items: { type: 'string', maxLength: 200 } },
          speakers: { type: 'array', items: { type: 'string' } },
          sentiment: { type: 'string', enum: SENTIMENTS },
          evidences: { type: 'array', items: { type: 'string' } },
        },
      },
    },
    standouts: {
      type: 'array',
      items: {
        type: 'object',
        required: ['commentId'],
        properties: {
          commentId: { type: 'string' },
          reason: { type: 'string', maxLength: 120 },
        },
      },
    },
    openQuestions: { type: 'array', items: { type: 'string', maxLength: 120 } },
  },
};

export const RESULT_SCHEMA: SchemaNode = {
  type: 'object',
  required: ['headline', 'topics'],
  properties: {
    mode: { type: 'string', enum: ['chat', 'event', 'mixed'] },
    headline: { type: 'string', minLength: 4, maxLength: 160 },
    topics: {
      type: 'array',
      maxItems: 30,
      items: {
        type: 'object',
        required: ['entity', 'description'],
        properties: {
          entity: { type: 'string', minLength: 1, maxLength: 40 },
          description: { type: 'string', minLength: 8, maxLength: 260 },
          hotness: { type: 'string', enum: HOTNESS },
          sentiment: { type: 'string', enum: SENTIMENTS },
          citations: { type: 'array', items: { type: 'string' } },
        },
      },
    },
    hotComments: {
      type: 'array',
      items: {
        type: 'object',
        required: ['commentId'],
        properties: {
          commentId: { type: 'string' },
          why: { type: 'string', maxLength: 120 },
        },
      },
    },
    highlights: {
      type: 'array',
      items: {
        type: 'object',
        required: ['quote', 'commentId'],
        properties: {
          label: { type: 'string', maxLength: 30 },
          quote: { type: 'string', maxLength: 200 },
          commentId: { type: 'string' },
        },
      },
    },
    caveats: { type: 'array', items: { type: 'string', maxLength: 160 } },
    stances: {
      type: 'array',
      maxItems: 6,
      items: {
        type: 'object',
        required: ['label', 'side', 'points'],
        properties: {
          label: { type: 'string', minLength: 2, maxLength: 40 },
          side: { type: 'string', enum: ['pro', 'con', 'mixed'] },
          share: { type: 'number', min: 0, max: 100 },
          points: {
            type: 'array',
            maxItems: 8,
            items: {
              type: 'object',
              required: ['claim'],
              properties: {
                claim: { type: 'string', minLength: 4, maxLength: 160 },
                citations: { type: 'array', items: { type: 'string' } },
              },
            },
          },
        },
      },
    },
  },
};

/** 第二次小调用（观点聚类）的返回结构 */
export const CLUSTER_SCHEMA: SchemaNode = {
  type: 'object',
  required: ['clusters'],
  properties: {
    clusters: {
      type: 'array',
      maxItems: 8,
      items: {
        type: 'object',
        required: ['label', 'side', 'summary'],
        properties: {
          label: { type: 'string', minLength: 2, maxLength: 40 },
          side: { type: 'string', enum: ['pro', 'con', 'mixed'] },
          summary: { type: 'string', minLength: 4, maxLength: 160 },
          citations: { type: 'array', items: { type: 'string' } },
        },
      },
    },
  },
};

export function validateDigest(value: unknown): ValidationIssue[] {
  return validate(value, MAP_SCHEMA);
}

export function validateResult(value: unknown): ValidationIssue[] {
  return validate(value, RESULT_SCHEMA);
}

export function digestErrors(value: unknown): string {
  return describeIssues(validateDigest(value));
}

export function resultErrors(value: unknown): string {
  return describeIssues(validateResult(value));
}

export function validateClusters(value: unknown): ValidationIssue[] {
  return validate(value, CLUSTER_SCHEMA);
}

export const EMPTY_RESULT: AnalysisResult = {
  mode: 'mixed',
  headline: '没有足够内容可供分析',
  topics: [],
  hotComments: [],
  highlights: [],
  caveats: ['楼层过少或正文为空'],
};

export type { SegmentDigest };
