/**
 * Character progression rules: XP curve, upgrade costs, stats per level and
 * training rewards. Pure functions, shared by transactions, UI and tests.
 */
import type { PlayerState } from '../state/types.ts';
import { getCharacter } from './characters/roster.ts';
import type { CharacterProfile, SpecialAbility, StatBlock } from './characters/types.ts';
import { MAX_CHARACTER_LEVEL, MAX_TRAINING_XP, MIN_TRAINING_SECONDS } from './config.ts';
import type { CharacterProgress, TrainingInput } from './types.ts';

/** XP needed to go from `level` to `level + 1`. */
export function xpToNext(level: number): number {
  return 100 + (level - 1) * 60;
}

/** Coins and stars to upgrade from `level` to `level + 1`. */
export function upgradeCost(level: number): { coins: number; stars: number } {
  return { coins: 150 * level, stars: Math.ceil(level / 3) };
}

export function statsAt(profile: CharacterProfile, level: number): StatBlock {
  const n = Math.max(0, Math.min(MAX_CHARACTER_LEVEL, level) - 1);
  const cap = (v: number) => Math.min(100, v);
  return {
    health: profile.baseStats.health + profile.growth.health * n,
    strength: cap(profile.baseStats.strength + profile.growth.strength * n),
    speed: cap(profile.baseStats.speed + profile.growth.speed * n),
    defence: cap(profile.baseStats.defence + profile.growth.defence * n),
    energy: cap(profile.baseStats.energy + profile.growth.energy * n),
  };
}

export function availableSpecials(profile: CharacterProfile, level: number): SpecialAbility[] {
  return profile.specials.filter((s) => s.unlockLevel <= level);
}

export function defaultProgress(profile: CharacterProfile): CharacterProgress {
  const def = profile.costumes.find((c) => c.unlock.kind === 'default') ?? profile.costumes[0];
  return { level: 1, xp: 0, costume: def.id, costumes: [def.id], trainingSessions: 0, bestCombo: 0 };
}

/** Progress for a character, defaulting to level 1 if never trained. */
export function characterProgress(p: PlayerState, characterId: string): CharacterProgress {
  const stored = p.characters[characterId];
  if (stored) return stored;
  const profile = getCharacter(characterId);
  return profile ? defaultProgress(profile) : { level: 1, xp: 0, costume: '', costumes: [], trainingSessions: 0, bestCombo: 0 };
}

export function ownsCharacter(p: PlayerState, characterId: string): boolean {
  return !!getCharacter(characterId) && p.inventory.owned[characterId] !== undefined;
}

/**
 * Validate a training report and compute its XP. Reports come from the
 * client-side sandbox, so impossible values are rejected rather than trusted.
 */
export function evaluateTraining(t: TrainingInput): { ok: true; xp: number; counts: boolean } | { ok: false; message: string } {
  const fields: (keyof Omit<TrainingInput, 'characterId'>)[] = ['durationSec', 'hits', 'maxCombo', 'blocks', 'dodges', 'specials', 'damage'];
  for (const f of fields) {
    const v = t[f];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || !Number.isInteger(v)) return { ok: false, message: `Invalid training value: ${f}.` };
  }
  if (t.durationSec > 600) return { ok: false, message: 'Training sessions last at most 10 minutes.' };
  if (t.hits > t.durationSec * 4) return { ok: false, message: 'More hits than possible in that time.' };
  if (t.maxCombo > t.hits) return { ok: false, message: 'Combo longer than total hits.' };
  if (t.specials > t.durationSec) return { ok: false, message: 'More specials than possible in that time.' };
  if (t.blocks > t.durationSec * 3 || t.dodges > t.durationSec * 2) return { ok: false, message: 'Impossible defence count.' };
  const counts = t.durationSec >= MIN_TRAINING_SECONDS;
  if (!counts) return { ok: true, xp: 0, counts };
  const xp = Math.min(MAX_TRAINING_XP, t.hits * 2 + t.maxCombo * 5 + t.blocks * 3 + t.dodges * 3 + t.specials * 8);
  return { ok: true, xp, counts };
}

export function canUpgrade(progress: CharacterProgress): boolean {
  return progress.level < MAX_CHARACTER_LEVEL && progress.xp >= xpToNext(progress.level);
}
