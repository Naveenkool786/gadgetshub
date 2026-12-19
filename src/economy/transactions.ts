/**
 * Centralized, validated game-state transactions.
 *
 * Every change to coins, stars, ownership, rewards and construction goes
 * through applyAction(). It never mutates its input, refuses anything that
 * would break a rule (duplicate ownership, negative balance, double claim …),
 * and records a Transaction entry for every successful change.
 */
import type { PlayerState } from '../state/types.ts';
import { findItem, getWorld } from '../worlds/registry.ts';
import type { BoosterId, WorldId } from '../worlds/types.ts';
import { categoryProgress, collectionKey, itemView } from './collection.ts';
import { venueKey, venueView } from './construction.ts';
import { MAX_TRANSACTIONS, type Badge, type Transaction, type TransactionKind } from './types.ts';

export type GameAction =
  | { type: 'collect-item'; itemId: string }
  | { type: 'purchase-item'; itemId: string }
  | { type: 'claim-collection'; worldId: WorldId; categoryId: string }
  | { type: 'build-stage'; worldId: WorldId; venueId: string }
  | { type: 'upgrade-venue'; worldId: WorldId; venueId: string }
  | { type: 'display-item'; worldId: WorldId; venueId: string; slot: number; itemId: string }
  | { type: 'clear-display'; worldId: WorldId; venueId: string; slot: number };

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
  | 'upgrade-locked'
  | 'max-level'
  | 'not-owned'
  | 'wrong-venue'
  | 'invalid-slot'
  | 'invalid-state';

export interface TxReward {
  coins: number;
  stars: number;
  badge?: Badge;
  boosters?: Partial<Record<BoosterId, number>>;
}

export type TxResult = { ok: true; state: PlayerState; tx: Transaction; reward?: TxReward } | { ok: false; error: TxError; message: string };

const fail = (error: TxError, message: string): TxResult => ({ ok: false, error, message });

/** Negate a cost without producing -0 (keeps saves clean and comparable). */
const neg = (n: number) => (n === 0 ? 0 : -n);

/** Append a history entry (also used for level rewards and life refills). */
export function recordTransaction(state: PlayerState, entry: { kind: TransactionKind; label: string; coins: number; stars: number; ref?: string }, now: number): { state: PlayerState; tx: Transaction } {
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
  return errors;
}

function spend(state: PlayerState, coins: number, stars: number): TxResult | PlayerState {
  if (state.coins < coins) return fail('insufficient-coins', `You need ${(coins - state.coins).toLocaleString()} more coins.`);
  if (state.stars < stars) return fail('insufficient-stars', `You need ${stars - state.stars} more star${stars - state.stars === 1 ? '' : 's'}.`);
  return { ...state, coins: state.coins - coins, stars: state.stars - stars };
}

function finish(next: PlayerState, entry: Parameters<typeof recordTransaction>[1], now: number, reward?: TxReward): TxResult {
  const errors = validateState(next);
  if (errors.length) return fail('invalid-state', errors[0]);
  const { state, tx } = recordTransaction(next, entry, now);
  return { ok: true, state, tx, reward };
}

export function applyAction(state: PlayerState, action: GameAction, now = Date.now()): TxResult {
  switch (action.type) {
    case 'collect-item':
    case 'purchase-item': {
      const found = findItem(action.itemId);
      if (!found) return fail('unknown-item', 'That item does not exist.');
      const view = itemView(found.world, found.item, state);
      if (view.state === 'owned') return fail('already-owned', `You already own the ${found.item.name}.`);

      if (action.type === 'collect-item') {
        if (view.state === 'for-sale') return fail('not-earned', 'This item is bought with coins, not earned.');
        if (view.state !== 'ready') return fail('not-unlocked', view.status.state === 'unlocked' ? 'Not available.' : `Locked: ${'reason' in view.status ? view.status.reason : ''}`);
        const next: PlayerState = {
          ...state,
          inventory: { ...state.inventory, owned: { ...state.inventory.owned, [found.item.id]: { worldId: found.world.id, acquiredAt: now, method: 'earned' } } },
        };
        return finish(next, { kind: 'collect', label: `Collected ${found.item.name}`, coins: 0, stars: 0, ref: found.item.id }, now);
      }

      if (view.state !== 'for-sale' || view.price === undefined) return fail('not-for-sale', `The ${found.item.name} can't be bought with coins.`);
      const paid = spend(state, view.price, 0);
      if ('ok' in paid) return paid;
      const next: PlayerState = {
        ...paid,
        inventory: { ...paid.inventory, owned: { ...paid.inventory.owned, [found.item.id]: { worldId: found.world.id, acquiredAt: now, method: 'purchase' } } },
      };
      return finish(next, { kind: 'purchase', label: `Bought ${found.item.name}`, coins: neg(view.price), stars: 0, ref: found.item.id }, now);
    }

    case 'claim-collection': {
      const world = getWorld(action.worldId);
      const category = world.categories.find((c) => c.id === action.categoryId);
      if (world.id !== action.worldId || !category) return fail('unknown-collection', 'That collection does not exist.');
      const cp = categoryProgress(world, category.id, state);
      if (cp.claimed) return fail('already-claimed', 'This reward has already been claimed.');
      if (!cp.complete) return fail('collection-incomplete', `Collect all ${cp.total} items first (${cp.owned}/${cp.total}).`);
      const r = category.completionReward;
      const badge: Badge = { id: `badge:${collectionKey(world.id, category.id)}`, name: r.badge, worldId: world.id, kind: 'collection', earnedAt: now };
      const boosters = { ...state.inventory.boosters };
      for (const [b, n] of Object.entries(r.boosters ?? {})) boosters[b as BoosterId] += n ?? 0;
      const next: PlayerState = {
        ...state,
        coins: state.coins + r.coins,
        stars: state.stars + r.stars,
        inventory: {
          ...state.inventory,
          claimedCollections: [...state.inventory.claimedCollections, collectionKey(world.id, category.id)],
          badges: [...state.inventory.badges, badge],
          boosters,
        },
      };
      return finish(next, { kind: 'collection-reward', label: `${category.name} collection complete`, coins: r.coins, stars: r.stars, ref: badge.id }, now, {
        coins: r.coins,
        stars: r.stars,
        badge,
        boosters: r.boosters,
      });
    }

    case 'build-stage':
    case 'upgrade-venue': {
      const world = getWorld(action.worldId);
      const venue = world.venues.find((v) => v.id === action.venueId);
      if (world.id !== action.worldId || !venue) return fail('unknown-venue', 'That venue does not exist.');
      const view = venueView(world, venue, state);
      if (view.phase === 'locked') return fail('venue-locked', `${venue.name} is locked.`);
      const key = venueKey(world.id, venue.id);

      if (action.type === 'build-stage') {
        if (!view.nextStage) return fail('already-built', `${venue.name} is already built.`);
        const stage = view.nextStage;
        const paid = spend(state, stage.coins, stage.stars);
        if ('ok' in paid) return paid;
        const stagesDone = view.progress.stagesDone + 1;
        const done = stagesDone === view.stagesTotal;
        const next: PlayerState = {
          ...paid,
          venues: {
            ...paid.venues,
            [key]: { stagesDone, level: done ? 1 : 0, displays: done ? Array<string | null>(venue.displaySlots[0]).fill(null) : [] },
          },
        };
        return finish(next, { kind: 'build', label: `${venue.name}: ${stage.name}${done ? ' (completed!)' : ''}`, coins: neg(stage.coins), stars: neg(stage.stars), ref: key }, now);
      }

      if (view.progress.level === 0) return fail('not-built', `Finish building ${venue.name} first.`);
      if (!view.nextUpgrade) return fail('max-level', `${venue.name} is fully upgraded.`);
      if (!view.upgradeLevelMet) return fail('upgrade-locked', `Complete level ${view.nextUpgrade.requiresLevel} to unlock this upgrade.`);
      const up = view.nextUpgrade;
      const paid = spend(state, up.coins, up.stars);
      if ('ok' in paid) return paid;
      const level = view.progress.level + 1;
      const slots = venue.displaySlots[level - 1];
      const displays = [...view.progress.displays, ...Array<string | null>(Math.max(0, slots - view.progress.displays.length)).fill(null)];
      const next: PlayerState = { ...paid, venues: { ...paid.venues, [key]: { ...view.progress, level, displays } } };
      return finish(next, { kind: 'upgrade', label: `${venue.name} upgraded to level ${level}: ${up.name}`, coins: neg(up.coins), stars: neg(up.stars), ref: key }, now);
    }

    case 'display-item':
    case 'clear-display': {
      const world = getWorld(action.worldId);
      const venue = world.venues.find((v) => v.id === action.venueId);
      if (world.id !== action.worldId || !venue) return fail('unknown-venue', 'That venue does not exist.');
      const view = venueView(world, venue, state);
      if (view.progress.level === 0) return fail('not-built', `Build ${venue.name} before displaying items.`);
      if (!Number.isInteger(action.slot) || action.slot < 0 || action.slot >= view.slots) return fail('invalid-slot', 'That display slot does not exist.');
      const key = venueKey(world.id, venue.id);

      if (action.type === 'clear-display') {
        const displays = [...view.progress.displays];
        const removed = displays[action.slot];
        displays[action.slot] = null;
        const next: PlayerState = { ...state, venues: { ...state.venues, [key]: { ...view.progress, displays } } };
        return finish(next, { kind: 'display', label: `Removed item from ${venue.name}`, coins: 0, stars: 0, ref: removed ?? key }, now);
      }

      const item = world.items.find((i) => i.id === action.itemId);
      if (!item) return fail('unknown-item', 'That item does not exist in this world.');
      if (!state.inventory.owned[item.id]) return fail('not-owned', `Collect the ${item.name} before displaying it.`);
      if (!venue.categoryIds.includes(item.categoryId)) return fail('wrong-venue', `The ${item.name} belongs in a different venue.`);

      // An item lives in one display slot at a time: remove it from anywhere else first.
      const venues = { ...state.venues };
      for (const [k, vp] of Object.entries(venues)) {
        if (vp.displays.includes(item.id)) venues[k] = { ...vp, displays: vp.displays.map((d) => (d === item.id ? null : d)) };
      }
      const current = venues[key] ?? view.progress;
      const displays = [...current.displays];
      displays[action.slot] = item.id;
      venues[key] = { ...current, displays };
      return finish({ ...state, venues }, { kind: 'display', label: `Displayed ${item.name} in ${venue.name}`, coins: 0, stars: 0, ref: item.id }, now);
    }
  }
}
