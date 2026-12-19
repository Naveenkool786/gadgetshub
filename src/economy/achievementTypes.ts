import type { PlayerState } from '../state/types.ts';
import type { WorldId } from '../worlds/types.ts';

/** A shared achievement: granted once, with an optional coin/star reward. */
export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  worldId: WorldId;
  reward: { coins: number; stars: number };
  check: (state: PlayerState) => boolean;
}
