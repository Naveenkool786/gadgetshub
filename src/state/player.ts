import { createContext, useContext } from 'react';
import type { GameAction, TxResult } from '../economy/transactions';
import type { WorldId } from '../worlds/types';
import type { LevelResultInput, LevelReward, PlayerState } from './types';

export interface PlayerContextValue {
  player: PlayerState;
  /** Spend a life to start a level. False if no lives are left. */
  startLevel: () => boolean;
  /** Give back the life for a level quit before any move. */
  refundStart: () => void;
  refillLives: () => boolean;
  recordLevelResult: (r: LevelResultInput) => LevelReward;
  setName: (name: string) => void;
  /** Switch world; ignored if the world is still locked. */
  setActiveWorld: (id: WorldId) => boolean;
  markWorldAnnounced: (id: WorldId) => void;
  /** The single entry point for collection, purchase, reward and construction changes. */
  dispatch: (action: GameAction) => TxResult;
  resetProgress: () => void;
}

export const PlayerContext = createContext<PlayerContextValue | null>(null);

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used inside PlayerProvider');
  return ctx;
}
