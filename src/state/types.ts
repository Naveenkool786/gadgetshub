import type { Inventory, VenueProgress } from '../economy/types';
import type { CharacterProgress, PlayerHubState } from '../playerhub/types';
import type { WorldId } from '../worlds/types';

export interface PlayerStats {
  gamesPlayed: number;
  gamesWon: number;
  tilesCleared: number;
  bestCombo: number;
  specialsMade: number;
}

export interface PlayerState {
  /** Schema version for save migrations (see storage.ts). */
  version: 5;
  name: string;
  coins: number;
  /** Spendable stars (earned by winning levels, spent in the Showroom later). */
  stars: number;
  xp: number;
  /** Highest puzzle level the player may play. */
  unlockedLevel: number;
  /** Best star rating (1–3) per level id. */
  levelStars: Record<number, number>;
  bestScores: Record<number, number>;
  stats: PlayerStats;
  /** Lives stored as of `livesUpdatedAt`; regeneration is computed on read. */
  lives: number;
  /** Epoch ms when the regeneration clock last started (or when lives were last full). */
  livesUpdatedAt: number;
  /** World shown on Home and the Worlds tab. */
  activeWorld: WorldId;
  /** Worlds whose "unlocked!" announcement the player has already seen. */
  worldsAnnounced: WorldId[];
  /** Owned items, badges, boosters, claimed rewards and transaction history. */
  inventory: Inventory;
  /** Construction progress keyed by `${worldId}:${venueId}`. */
  venues: Record<string, VenueProgress>;
  /** Per-character level/XP/costumes (separate from the shared player XP). */
  characters: Record<string, CharacterProgress>;
  /** Shared achievements, earned once each. */
  achievements: Record<string, { earnedAt: number }>;
  /** PlayerHub preferences: selected fighter, saved team, last training, championship. */
  playerhub: PlayerHubState;
  createdAt: string;
}

export interface LevelResultInput {
  levelId: number;
  score: number;
  won: boolean;
  rating: number;
  tilesCleared: number;
  bestCombo: number;
  specialsMade: number;
}

export interface LevelReward {
  coins: number;
  stars: number;
  xp: number;
  newBest: boolean;
  unlockedNext: boolean;
  leveledUp: boolean;
}
