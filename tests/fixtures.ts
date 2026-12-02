import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import type { Comment, RawComment, Stats, Topic } from '../src/shared/types.js';

const here = dirname(fileURLToPath(import.meta.url));

export interface FixtureComment {
  id: string;
  floor: number;
  authorId: string;
  authorName: string;
  authorIsManager: boolean;
  text: string;
  likes: number;
  createdAt: string;
  ipLocation: string;
  folded: boolean;
  deleted: boolean;
  photos: number;
}

export interface Fixture {
  topic: Topic;
  comments: FixtureComment[];
  expected: {
    totalDeclared: number;
    fetched: number;
    authors: number;
    charsTotal: number;
    avgChars: number;
    shortCount: number;
    withLikes: number;
    maxLikes: number;
    zeroLikeRate: number;
    top5Floors: number;
    top5Share: number;
    foldedCount: number;
    photoComments: number;
    firstCreatedAt: string;
    lastCreatedAt: string;
  };
}

let cached: Fixture | null = null;

export function loadFixture(): Fixture {
  if (!cached) {
    const raw = readFileSync(join(here, '..', 'fixtures', 'topic-506773403.json'), 'utf8');
    cached = JSON.parse(raw) as Fixture;
  }
  return cached;
}

/** fixture 里的评论 → 豆瓣接口原始形状，方便喂给 normalizer */
export function toRawComments(fixture: Fixture): RawComment[] {
  return fixture.comments.map((c) => ({
    id: c.id,
    text: c.text,
    create_time: c.createdAt,
    ip_location: c.ipLocation,
    vote_count: c.likes,
    is_folded: c.folded,
    is_deleted: c.deleted,
    photos: Array.from({ length: c.photos }, () => ({})),
    author: { id: c.authorId, name: c.authorName, is_manager: c.authorIsManager },
  }));
}

export function asComments(fixture: Fixture): Comment[] {
  return fixture.comments.map((c) => ({
    id: c.id,
    floor: c.floor,
    authorId: c.authorId,
    authorName: c.authorName,
    authorIsManager: c.authorIsManager,
    text: c.text,
    likes: c.likes,
    createdAt: c.createdAt,
    ipLocation: c.ipLocation,
    folded: c.folded,
    deleted: c.deleted,
    photos: c.photos,
    tags: [],
  }));
}

export const emptyStats: Stats = {
  total: 0,
  declaredTotal: 0,
  topicCommentsCount: 0,
  authors: 0,
  topSpeakers: [],
  top5Share: 0,
  startAt: '',
  endAt: '',
  spanHours: 0,
  avgIntervalMinutes: 0,
  charsTotal: 0,
  avgChars: 0,
  medianChars: 0,
  shortCount: 0,
  repeatCount: 0,
  noiseCount: 0,
  questionCount: 0,
  linkCount: 0,
  photoComments: 0,
  foldedCount: 0,
  likesSum: 0,
  withLikes: 0,
  maxLikes: 0,
  p50Likes: 0,
  p90Likes: 0,
  zeroLikeRate: 0,
  ipDistribution: [],
  heat: [],
};
