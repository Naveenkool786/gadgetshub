import { TOTAL_LEVELS } from '../data/levels.ts';
import type { LevelResultInput, LevelReward, PlayerState } from './types';

// ================= XP =================

/** XP needed to go from player level n to n+1. */
export function xpForNextLevel(level: number): number {
  return 300 + (level - 1) * 150;
}

export function levelInfo(xp: number): { level: number; intoLevel: number; needed: number } {
  let level = 1;
  let remaining = xp;
  while (remaining >= xpForNextLevel(level)) {
    remaining -= xpForNextLevel(level);
    level++;
  }
  return { level, intoLevel: remaining, needed: xpForNextLevel(level) };
}

export function totalLevelStars(p: PlayerState): number {
  return Object.values(p.levelStars).reduce((s, n) => s + n, 0);
}

// ================= Lives =================

export const MAX_LIVES = 5;
export const LIFE_REGEN_MS = 30 * 60 * 1000;
export const LIFE_REFILL_COST = 300;

/** Lives right now, including any regenerated since the last save. */
export function livesNow(p: PlayerState, now: number): { lives: number; nextInMs: number | null } {
  if (p.lives >= MAX_LIVES) return { lives: p.lives, nextInMs: null };
  const elapsed = Math.max(0, now - p.livesUpdatedAt);
  const lives = Math.min(MAX_LIVES, p.lives + Math.floor(elapsed / LIFE_REGEN_MS));
  return { lives, nextInMs: lives >= MAX_LIVES ? null : LIFE_REGEN_MS - (elapsed % LIFE_REGEN_MS) };
}

/** Bake regenerated lives into the state so the regen clock stays exact. */
export function settleLives(p: PlayerState, now: number): PlayerState {
  if (p.lives >= MAX_LIVES) return p;
  const gained = Math.floor(Math.max(0, now - p.livesUpdatedAt) / LIFE_REGEN_MS);
  if (gained <= 0) return p;
  const lives = Math.min(MAX_LIVES, p.lives + gained);
  return { ...p, lives, livesUpdatedAt: lives >= MAX_LIVES ? now : p.livesUpdatedAt + gained * LIFE_REGEN_MS };
}

/** Spend a life to start a level. Returns null if none are left. */
export function consumeLife(p: PlayerState, now: number): PlayerState | null {
  const s = settleLives(p, now);
  if (s.lives <= 0) return null;
  // Regeneration starts counting from the moment lives drop below max.
  return { ...s, lives: s.lives - 1, livesUpdatedAt: s.lives >= MAX_LIVES ? now : s.livesUpdatedAt };
}

/** Give a life back (level won, or quit before the first move). */
export function refundLife(p: PlayerState, now: number): PlayerState {
  const s = settleLives(p, now);
  const lives = Math.min(MAX_LIVES, s.lives + 1);
  return { ...s, lives, livesUpdatedAt: lives >= MAX_LIVES ? now : s.livesUpdatedAt };
}

export function refillLives(p: PlayerState, now: number): PlayerState | null {
  if (p.coins < LIFE_REFILL_COST || livesNow(p, now).lives >= MAX_LIVES) return null;
  return { ...p, coins: p.coins - LIFE_REFILL_COST, lives: MAX_LIVES, livesUpdatedAt: now };
}

// ================= Level results =================

/**
 * Apply a finished puzzle to the player. Pure: returns the new state plus a
 * reward summary for the results screen. The life spent to start the level
 * is refunded on a win.
 *
 * Rewards:
 *  - Win: 40 + 5×level + 10×rating coins, 1 spendable star, unlock next level.
 *  - Loss: 5 consolation coins.
 *  - XP: score / 10 either way.
 */
export function applyLevelResult(p: PlayerState, r: LevelResultInput, now: number): { next: PlayerState; reward: LevelReward } {
  const coins = r.won ? 40 + 5 * r.levelId + 10 * r.rating : 5;
  const stars = r.won ? 1 : 0;
  const xp = Math.round(r.score / 10);
  const prevBest = p.bestScores[r.levelId] ?? 0;
  const newBest = r.score > prevBest;
  const unlockedNext = r.won && r.levelId === p.unlockedLevel && p.unlockedLevel < TOTAL_LEVELS;

  const base = r.won ? refundLife(p, now) : p;
  const next: PlayerState = {
    ...base,
    coins: base.coins + coins,
    stars: base.stars + stars,
    xp: base.xp + xp,
    unlockedLevel: unlockedNext ? base.unlockedLevel + 1 : base.unlockedLevel,
    levelStars: r.won ? { ...base.levelStars, [r.levelId]: Math.max(base.levelStars[r.levelId] ?? 0, r.rating) } : base.levelStars,
    bestScores: newBest ? { ...base.bestScores, [r.levelId]: r.score } : base.bestScores,
    stats: {
      gamesPlayed: base.stats.gamesPlayed + 1,
      gamesWon: base.stats.gamesWon + (r.won ? 1 : 0),
      tilesCleared: base.stats.tilesCleared + r.tilesCleared,
      bestCombo: Math.max(base.stats.bestCombo, r.bestCombo),
      specialsMade: base.stats.specialsMade + r.specialsMade,
    },
  };

  return {
    next,
    reward: { coins, stars, xp, newBest, unlockedNext, leveledUp: levelInfo(next.xp).level > levelInfo(p.xp).level },
  };
}
