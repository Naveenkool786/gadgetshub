/**
 * Unlock evaluation for worlds, venues and items. Pure functions over a
 * small view of player progress, so they are unit-tested in Node and reused
 * by every screen.
 */
import { levelInfo } from '../state/progression.ts';
import { WORLDS } from './registry.ts';
import type { CollectibleItem, UnlockCondition, Venue, WorldDefinition } from './types.ts';

/** The parts of player progress that unlocks depend on. */
export interface ProgressView {
  unlockedLevel: number;
  levelStars: Record<number, number>;
  /**
   * Owned item ids. When present, 'collection' conditions require owning the
   * other items of the category; without it they fall back to those items
   * being unlockable (used for previews and data checks).
   */
  owned?: Record<string, unknown>;
  /** Shared player XP (for 'player-level' conditions). */
  xp?: number;
  /** Earned shared achievements. */
  achievements?: Record<string, unknown>;
}

/** Display names for achievements, registered by economy/achievements.ts. */
const achievementNames = new Map<string, string>();
export function registerAchievementNames(entries: { id: string; name: string }[]): void {
  for (const e of entries) achievementNames.set(e.id, e.name);
}

export type UnlockStatus =
  | { state: 'unlocked' }
  /** Reachable through play; `progress` shows how close the player is. */
  | { state: 'locked'; reason: string; progress?: { current: number; target: number } }
  /** Can be bought (purchasing opens with the Collection milestone). */
  | { state: 'purchasable'; reason: string; price: number }
  /** Needs a module that is still being built (quiz, weekly challenge). */
  | { state: 'upcoming'; reason: string };

export function totalStars(p: ProgressView): number {
  return Object.values(p.levelStars).reduce((s, n) => s + n, 0);
}

export function levelsCompleted(p: ProgressView): number {
  return Math.max(0, p.unlockedLevel - 1, ...Object.keys(p.levelStars).map(Number));
}

export function isLevelCompleted(p: ProgressView, level: number): boolean {
  return level <= 0 || p.unlockedLevel > level || (p.levelStars[level] ?? 0) > 0;
}

export function describeCondition(cond: UnlockCondition, world?: WorldDefinition): string {
  switch (cond.kind) {
    case 'level':
      return cond.level <= 0 ? 'Available from the start' : `Complete level ${cond.level}`;
    case 'stars':
      return `Earn ${cond.stars} level stars`;
    case 'coins':
      return `Buy for ${cond.coins.toLocaleString()} coins`;
    case 'quiz-streak':
      return `${cond.days}-day Daily Quiz streak`;
    case 'weekly-challenge': {
      const ch = world?.weeklyChallenges.find((c) => c.id === cond.challengeId);
      return ch ? `Weekly challenge: ${ch.title}` : 'Weekly challenge prize';
    }
    case 'collection': {
      const cat = world?.categories.find((c) => c.id === cond.categoryId);
      return `Complete the ${cat?.name ?? cond.categoryId} collection`;
    }
    case 'mission':
      return 'Special mission reward';
    case 'player-level':
      return `Reach player level ${cond.level}`;
    case 'world-collection': {
      const w = WORLDS.find((x) => x.id === cond.worldId);
      const cat = w?.categories.find((c) => c.id === cond.categoryId);
      return `Complete the ${cat?.name ?? cond.categoryId} collection (${w?.name ?? cond.worldId})`;
    }
    case 'achievement':
      return `Earn the “${achievementNames.get(cond.achievementId) ?? cond.achievementId}” achievement`;
    case 'event':
      return 'Special event reward';
  }
}

/**
 * Evaluate one condition. `world` is needed for 'collection' conditions,
 * which depend on the other items of a category.
 */
export function evaluateCondition(cond: UnlockCondition, p: ProgressView, world?: WorldDefinition, depth = 0): UnlockStatus {
  const reason = describeCondition(cond, world);
  switch (cond.kind) {
    case 'level': {
      if (isLevelCompleted(p, cond.level)) return { state: 'unlocked' };
      return { state: 'locked', reason, progress: { current: Math.min(levelsCompleted(p), cond.level), target: cond.level } };
    }
    case 'stars': {
      const stars = totalStars(p);
      return stars >= cond.stars ? { state: 'unlocked' } : { state: 'locked', reason, progress: { current: stars, target: cond.stars } };
    }
    case 'coins':
      return { state: 'purchasable', reason, price: cond.coins };
    case 'quiz-streak':
    case 'weekly-challenge':
    case 'mission':
    case 'event':
      return { state: 'upcoming', reason: `${reason} (coming soon)` };
    case 'player-level': {
      const level = levelInfo(p.xp ?? 0).level;
      return level >= cond.level ? { state: 'unlocked' } : { state: 'locked', reason, progress: { current: level, target: cond.level } };
    }
    case 'world-collection': {
      const w = WORLDS.find((x) => x.id === cond.worldId);
      const items = w?.items.filter((i) => i.categoryId === cond.categoryId) ?? [];
      const done = items.filter((i) => p.owned?.[i.id] !== undefined).length;
      return items.length && done === items.length ? { state: 'unlocked' } : { state: 'locked', reason, progress: { current: done, target: items.length } };
    }
    case 'achievement':
      return p.achievements?.[cond.achievementId] !== undefined ? { state: 'unlocked' } : { state: 'locked', reason };
    case 'collection': {
      if (!world || depth > 2) return { state: 'locked', reason };
      const others = world.items.filter((i) => i.categoryId === cond.categoryId && !(i.unlock.kind === 'collection' && i.unlock.categoryId === cond.categoryId));
      const done = p.owned
        ? others.filter((i) => p.owned![i.id] !== undefined).length
        : others.filter((i) => evaluateCondition(i.unlock, p, world, depth + 1).state === 'unlocked').length;
      return done === others.length ? { state: 'unlocked' } : { state: 'locked', reason, progress: { current: done, target: others.length } };
    }
  }
}

export function worldStatus(world: WorldDefinition, p: ProgressView): UnlockStatus {
  return evaluateCondition(world.unlock, p, world);
}

/** A venue needs its world open and its own condition met. */
export function venueStatus(world: WorldDefinition, venue: Venue, p: ProgressView): UnlockStatus {
  const w = worldStatus(world, p);
  if (w.state !== 'unlocked') return w;
  return evaluateCondition(venue.unlock, p, world);
}

export function itemStatus(world: WorldDefinition, item: CollectibleItem, p: ProgressView): UnlockStatus {
  const w = worldStatus(world, p);
  if (w.state !== 'unlocked') return w;
  return evaluateCondition(item.unlock, p, world);
}

export interface WorldProgress {
  unlocked: number;
  total: number;
  byCategory: Record<string, { unlocked: number; total: number }>;
}

export function worldProgress(world: WorldDefinition, p: ProgressView): WorldProgress {
  const byCategory: WorldProgress['byCategory'] = {};
  for (const c of world.categories) byCategory[c.id] = { unlocked: 0, total: 0 };
  let unlocked = 0;
  for (const item of world.items) {
    const ok = itemStatus(world, item, p).state === 'unlocked';
    byCategory[item.categoryId].total++;
    if (ok) {
      byCategory[item.categoryId].unlocked++;
      unlocked++;
    }
  }
  return { unlocked, total: world.items.length, byCategory };
}
