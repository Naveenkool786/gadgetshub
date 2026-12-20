/**
 * Shared building blocks of the transaction layer: result types, spending,
 * history, state invariants, and the common "finish" step that validates the
 * new state, records the transaction and grants any newly earned achievements.
 * Used by economy/transactions.ts and by world modules (e.g. PlayerHub).
 */
import { MAX_CHARACTER_LEVEL } from '../playerhub/config.ts';
import { getCharacter } from '../playerhub/characters/roster.ts';
import type { PlayerState } from '../state/types.ts';
import type { BoosterId } from '../worlds/types.ts';
import { grantAchievements } from './achievements.ts';
import type { AchievementDef } from './achievementTypes.ts';
import { MAX_TRANSACTIONS, type Badge, type Transaction, type TransactionKind } from './types.ts';

export type TxError =
  | 'unknown-item'
  | 'unknown-venue'
  | 'unknown-collection'
  | 'already-owned'
  | 'not-unlocked'
  | 'not-for-sale'
  | 'not-earned'
  | 'insufficient-coins'
  | 'insufficient-stars'
  | 'collection-incomplete'
  | 'already-claimed'
  | 'venue-locked'
  | 'already-built'
  | 'not-built'
  | 'unknown-design'
  | 'upgrade-locked'
  | 'max-level'
  | 'not-owned'
  | 'wrong-venue'
  | 'invalid-slot'
  | 'invalid-state'
  | 'unknown-character'
  | 'unknown-costume'
  | 'costume-locked'
  | 'insufficient-xp'
  | 'invalid-training'
  | 'invalid-team';

export interface TxReward {
  coins: number;
  stars: number;
  badge?: Badge;
  boosters?: Partial<Record<BoosterId, number>>;
}

export type TxResult =
  | { ok: true; state: PlayerState; tx?: Transaction; reward?: TxReward; achievements?: AchievementDef[] }
  | { ok: false; error: TxError; message: string };

export type TxEntry = { kind: TransactionKind; label: string; coins: number; stars: number; ref?: string };

export const fail = (error: TxError, message: string): TxResult => ({ ok: false, error, message });

/** Negate a cost without producing -0 (keeps saves clean and comparable). */
export const neg = (n: number) => (n === 0 ? 0 : -n);

/** Append a history entry (also used for level rewards and life refills). */
export function recordTransaction(state: PlayerState, entry: TxEntry, now: number): { state: PlayerState; tx: Transaction } {
  const tx: Transaction = { id: state.inventory.nextTxId, at: now, ...entry };
  return {
    tx,
    state: {
      ...state,
      inventory: {
        ...state.inventory,
        nextTxId: state.inventory.nextTxId + 1,
        transactions: [tx, ...state.inventory.transactions].slice(0, MAX_TRANSACTIONS),
      },
    },
  };
}

/** Invariants every saved state must satisfy. */
export function validateState(s: PlayerState): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(s.coins) || s.coins < 0) errors.push('coins must be a non-negative integer');
  if (!Number.isInteger(s.stars) || s.stars < 0) errors.push('stars must be a non-negative integer');
  for (const [b, n] of Object.entries(s.inventory.boosters)) if (n < 0) errors.push(`booster ${b} is negative`);
  const seen = new Set<string>();
  for (const [key, vp] of Object.entries(s.venues)) {
    for (const id of vp.displays) {
      if (!id) continue;
      if (!s.inventory.owned[id]) errors.push(`${key} displays unowned item ${id}`);
      if (seen.has(id)) errors.push(`item ${id} displayed twice`);
      seen.add(id);
    }
  }
  if (new Set(s.inventory.claimedCollections).size !== s.inventory.claimedCollections.length) errors.push('collection claimed twice');
  for (const [id, c] of Object.entries(s.characters)) {
    const profile = getCharacter(id);
    if (!profile) errors.push(`progress for unknown character ${id}`);
    else if (!s.inventory.owned[id]) errors.push(`progress for unowned character ${id}`);
    if (!Number.isInteger(c.level) || c.level < 1 || c.level > MAX_CHARACTER_LEVEL) errors.push(`${id}: invalid level`);
    if (!Number.isInteger(c.xp) || c.xp < 0) errors.push(`${id}: invalid xp`);
    if (!c.costumes.includes(c.costume)) errors.push(`${id}: equipped costume not owned`);
    if (profile && c.costumes.some((k) => !profile.costumes.some((pc) => pc.id === k))) errors.push(`${id}: unknown costume`);
  }
  const team = s.playerhub.team;
  if (team.length > 3 || new Set(team).size !== team.length || team.some((id) => !s.inventory.owned[id])) errors.push('invalid saved team');
  if (s.playerhub.selectedFighter && !s.inventory.owned[s.playerhub.selectedFighter]) errors.push('selected fighter not owned');
  return errors;
}

/** Deduct a cost, or return a failure if the player can't afford it. */
export type TxFailure = Extract<TxResult, { ok: false }>;

export function spend(state: PlayerState, coins: number, stars: number): TxFailure | PlayerState {
  if (state.coins < coins) return { ok: false, error: 'insufficient-coins', message: `You need ${(coins - state.coins).toLocaleString()} more coins.` };
  if (state.stars < stars) return { ok: false, error: 'insufficient-stars', message: `You need ${stars - state.stars} more star${stars - state.stars === 1 ? '' : 's'}.` };
  return { ...state, coins: state.coins - coins, stars: state.stars - stars };
}

export function isFailure(x: TxFailure | PlayerState): x is TxFailure {
  return 'ok' in x;
}

/**
 * Validate, record the transaction (pass null for pure preference changes
 * that don't belong in the history), then grant newly earned achievements.
 */
export function finish(next: PlayerState, entry: TxEntry | null, now: number, reward?: TxReward): TxResult {
  const errors = validateState(next);
  if (errors.length) return fail('invalid-state', errors[0]);
  const recorded = entry ? recordTransaction(next, entry, now) : { state: next, tx: undefined };
  const { state, granted } = grantAchievements(recorded.state, now);
  return { ok: true, state, tx: recorded.tx, reward, achievements: granted.length ? granted : undefined };
}
