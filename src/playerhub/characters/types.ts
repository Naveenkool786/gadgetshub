/**
 * Character data model for PlayerHub. Profiles are pure data; the combat
 * engine, renderer, collection and UI all read from them.
 */
import type { IconName } from '../../components/Icon';
import type { Rarity, UnlockCondition } from '../../worlds/types.ts';

export type DivisionId = 'martial-arts' | 'superheroes' | 'sci-fi' | 'fantasy' | 'action-agents' | 'sports';

export type FightingStyleId = 'karate' | 'kung-fu' | 'kickboxing' | 'boxing' | 'super-strength' | 'energy-manipulation' | 'tech-combat' | 'defensive-arts';

export type GenderPresentation = 'male' | 'female' | 'non-binary';

export type Build = 'lean' | 'athletic' | 'muscular' | 'powerhouse';

export interface Division {
  id: DivisionId;
  name: string;
  description: string;
  color: string;
  icon: IconName;
}

export interface FightingStyle {
  id: FightingStyleId;
  name: string;
  description: string;
  /** Names of the three basic attacks for this style. */
  moves: { jab: string; cross: string; kick: string };
  /** Multiplies basic attack reach (long-limbed styles reach further). */
  reach: number;
}

/** Base stats. Health is in hit points; the others are 1–100 ratings. */
export interface StatBlock {
  health: number;
  strength: number;
  speed: number;
  defence: number;
  energy: number;
}

export interface SpecialAbility {
  id: string;
  name: string;
  description: string;
  /** strike: close range · projectile: long range · counter: punishes attacks · buff: temporary boost */
  kind: 'strike' | 'projectile' | 'counter' | 'buff';
  energyCost: number;
  /** Base damage before strength and defence. 0 for buffs. */
  power: number;
  /** Reach in metres. */
  reach: number;
  knockdown: boolean;
  /** Character level that unlocks the ability. */
  unlockLevel: number;
}

export type CostumeUnlock = { kind: 'default' } | { kind: 'character-level'; level: number } | { kind: 'coins'; coins: number };

export interface Costume {
  id: string;
  name: string;
  palette: { primary: string; secondary: string; accent: string };
  unlock: CostumeUnlock;
}

/** Combat/animation states that need an animation clip in the final model. */
export type AnimationKey =
  | 'idle'
  | 'walk'
  | 'run'
  | 'punch'
  | 'kick'
  | 'block'
  | 'dodge'
  | 'hit'
  | 'knockdown'
  | 'getUp'
  | 'special'
  | 'victory'
  | 'defeat';

/**
 * Where the 3D model lives. 'placeholder' means the renderer builds a
 * simple proportional body; switch to 'ready' once GLB files exist.
 */
export interface ModelRef {
  status: 'placeholder' | 'ready';
  /** Full-detail GLB for desktop / high quality. */
  high: string;
  /** Reduced-polygon GLB for mobile / low quality. */
  low: string;
  /** Uniform scale applied after loading. */
  scale: number;
  /** Clip name in the GLB for each animation key. */
  animations: Record<AnimationKey, string>;
}

export interface Appearance {
  heightCm: number;
  build: Build;
  skin: string;
  hair: { style: 'buzz' | 'short' | 'long' | 'ponytail' | 'bun' | 'braids' | 'mohawk' | 'curls'; color: string };
  /** Relative body proportions (1 = average). */
  proportions: { shoulders: number; limbs: number; head: number };
}

export interface CharacterProfile {
  id: string;
  name: string;
  /** Ring name, hero name or callsign. */
  alias: string;
  gender: GenderPresentation;
  division: DivisionId;
  style: FightingStyleId;
  origin: string;
  bio: string;
  appearance: Appearance;
  baseStats: StatBlock;
  /** Added per character level above 1. */
  growth: StatBlock;
  specials: SpecialAbility[];
  rarity: Rarity;
  unlock: UnlockCondition;
  costumes: Costume[];
  model: ModelRef;
}
