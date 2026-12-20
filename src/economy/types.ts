/** Inventory, construction and transaction records stored in the save file. */
import type { BoosterId, WorldId } from '../worlds/types.ts';

export type AcquisitionMethod = 'earned' | 'purchase' | 'reward';

export interface OwnedItem {
  worldId: WorldId;
  acquiredAt: number;
  method: AcquisitionMethod;
}

export interface Badge {
  id: string;
  name: string;
  worldId: WorldId;
  kind: 'collection' | 'achievement';
  earnedAt: number;
}

export type TransactionKind =
  | 'collect'
  | 'purchase'
  | 'collection-reward'
  | 'build'
  | 'upgrade'
  | 'display'
  | 'level-reward'
  | 'lives-refill'
  | 'achievement'
  | 'training'
  | 'character-upgrade'
  | 'costume'
  | 'playerhub';

export interface Transaction {
  id: number;
  at: number;
  kind: TransactionKind;
  label: string;
  /** Signed change in coins (negative = spent). */
  coins: number;
  /** Signed change in stars. */
  stars: number;
  ref?: string;
}

export interface Inventory {
  owned: Record<string, OwnedItem>;
  /** `${worldId}:${categoryId}` of collections whose reward was claimed. */
  claimedCollections: string[];
  badges: Badge[];
  boosters: Record<BoosterId, number>;
  /** Newest first, capped at MAX_TRANSACTIONS. */
  transactions: Transaction[];
  nextTxId: number;
}

export interface VenueProgress {
  /** Build stages paid so far. */
  stagesDone: number;
  /** 0 = not built, 1 = built, 2+ = upgraded. */
  level: number;
  /** Item id per display slot (null = empty). */
  displays: (string | null)[];
  /** Living scene: chosen design index per spot (missing = first design). */
  designs?: Record<string, number>;
}

export const MAX_TRANSACTIONS = 100;

export function emptyInventory(): Inventory {
  return {
    owned: {},
    claimedCollections: [],
    badges: [],
    boosters: { hammer: 0, shuffle: 0, 'extra-moves': 0 },
    transactions: [],
    nextTxId: 1,
  };
}

export const BOOSTER_INFO: Record<BoosterId, { name: string; description: string }> = {
  hammer: { name: 'Hammer', description: 'Smash any one gadget on the board.' },
  shuffle: { name: 'Shuffle', description: 'Mix up the whole board.' },
  'extra-moves': { name: '+5 Moves', description: 'Five extra moves when you run out.' },
};
