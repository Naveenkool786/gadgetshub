/** PlayerHub data stored in the shared save file. */

/** Per-character progress. Character XP is separate from the shared player XP. */
export interface CharacterProgress {
  level: number;
  /** XP towards the next level. */
  xp: number;
  /** Equipped costume id. */
  costume: string;
  /** Owned costume ids (the default costume is always owned). */
  costumes: string[];
  /** Completed training sessions (10 s or longer). */
  trainingSessions: number;
  bestCombo: number;
}

/** What a training session reports (validated before XP is awarded). */
export interface TrainingInput {
  characterId: string;
  durationSec: number;
  hits: number;
  maxCombo: number;
  blocks: number;
  dodges: number;
  specials: number;
  damage: number;
}

export interface TrainingSummary extends TrainingInput {
  xpEarned: number;
  leveledUpReady: boolean;
  at: number;
}

export interface PlayerHubState {
  /** Fighter used for training (and later duels). */
  selectedFighter: string | null;
  /** Saved team: [active, reserve, reserve]. */
  team: string[];
  lastTraining: TrainingSummary | null;
  /** Championship tiers cleared (0 = none). Advances when Duel Mode ships. */
  championshipTier: number;
}

export function defaultPlayerHubState(): PlayerHubState {
  return { selectedFighter: null, team: [], lastTraining: null, championshipTier: 0 };
}
