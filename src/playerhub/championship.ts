/**
 * Championship ladder data. Each tier is a series of best-of-three duels
 * against roster characters. Progress (playerhub.championshipTier) and the
 * related achievements are already stored; tiers become playable when the
 * Duel Mode opponent AI ships.
 */
import type { PlayerState } from '../state/types.ts';

export interface ChampionshipTier {
  id: string;
  name: string;
  /** Opponent character ids, fought in order. */
  opponents: string[];
  /** Minimum level of the player's chosen fighter. */
  minFighterLevel: number;
  reward: { coins: number; stars: number };
}

export const CHAMPIONSHIP: ChampionshipTier[] = [
  { id: 'bronze', name: 'Bronze Circuit', opponents: ['daichi-morimura', 'lan-qiuyue'], minFighterLevel: 1, reward: { coins: 400, stars: 2 } },
  { id: 'silver', name: 'Silver Circuit', opponents: ['tobi-okafor', 'ines-delacroix'], minFighterLevel: 3, reward: { coins: 700, stars: 3 } },
  { id: 'gold', name: 'Gold Circuit', opponents: ['asha-verma', 'elowen-marsh'], minFighterLevel: 5, reward: { coins: 1000, stars: 4 } },
  { id: 'platinum', name: 'Platinum Circuit', opponents: ['bram-halvorsen', 'idris-kalu'], minFighterLevel: 7, reward: { coins: 1500, stars: 5 } },
  { id: 'grand-final', name: 'Grand Final', opponents: ['idris-kalu', 'bram-halvorsen', 'elowen-marsh'], minFighterLevel: 9, reward: { coins: 3000, stars: 8 } },
];

export type TierStatus = 'cleared' | 'next' | 'locked';

export function tierStatus(p: Pick<PlayerState, 'playerhub'>, index: number): TierStatus {
  const cleared = p.playerhub.championshipTier;
  return index < cleared ? 'cleared' : index === cleared ? 'next' : 'locked';
}
