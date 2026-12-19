/**
 * Collection engine: the state of every item for a player, in any world.
 * Pure functions; screens and transactions both use them.
 */
import type { PlayerState } from '../state/types.ts';
import type { CollectibleItem, CollectionCategory, Venue, WorldDefinition } from '../worlds/types.ts';
import { itemStatus, type ProgressView, type UnlockStatus } from '../worlds/unlocks.ts';
import type { OwnedItem } from './types.ts';

/**
 * - locked:    requirement reachable through play, not met yet
 * - upcoming:  needs a module that is not built yet (quiz, weekly, mission)
 * - ready:     earned — tap to collect
 * - for-sale:  can be bought with coins
 * - owned:     in the inventory
 */
export type ItemState = 'locked' | 'upcoming' | 'ready' | 'for-sale' | 'owned';

export interface ItemView {
  item: CollectibleItem;
  world: WorldDefinition;
  category: CollectionCategory;
  state: ItemState;
  status: UnlockStatus;
  method: 'earned' | 'purchase';
  price?: number;
  owned?: OwnedItem;
  /** Venue where this item can be displayed. */
  location?: Venue;
  displayed?: { venueId: string; slot: number };
}

export function progressView(p: PlayerState): ProgressView {
  return { unlockedLevel: p.unlockedLevel, levelStars: p.levelStars, owned: p.inventory.owned, xp: p.xp, achievements: p.achievements };
}

export function acquisitionMethod(item: CollectibleItem): 'earned' | 'purchase' {
  return item.unlock.kind === 'coins' ? 'purchase' : 'earned';
}

export function locationOf(world: WorldDefinition, item: CollectibleItem): Venue | undefined {
  return world.venues.find((v) => v.categoryIds.includes(item.categoryId));
}

export function displayedAt(p: PlayerState, worldId: string, itemId: string): { venueId: string; slot: number } | undefined {
  for (const [key, vp] of Object.entries(p.venues)) {
    const [w, venueId] = key.split(':');
    if (w !== worldId) continue;
    const slot = vp.displays.indexOf(itemId);
    if (slot >= 0) return { venueId, slot };
  }
  return undefined;
}

export function itemView(world: WorldDefinition, item: CollectibleItem, p: PlayerState): ItemView {
  const category = world.categories.find((c) => c.id === item.categoryId)!;
  const owned = p.inventory.owned[item.id];
  const status = itemStatus(world, item, progressView(p));
  const method = acquisitionMethod(item);
  let state: ItemState;
  if (owned) state = 'owned';
  else if (status.state === 'unlocked') state = 'ready';
  else if (status.state === 'purchasable') state = 'for-sale';
  else if (status.state === 'upcoming') state = 'upcoming';
  else state = 'locked';
  return {
    item,
    world,
    category,
    state,
    status,
    method,
    price: item.unlock.kind === 'coins' ? item.unlock.coins : undefined,
    owned,
    location: locationOf(world, item),
    displayed: owned ? displayedAt(p, world.id, item.id) : undefined,
  };
}

export const collectionKey = (worldId: string, categoryId: string) => `${worldId}:${categoryId}`;

export interface CategoryProgress {
  owned: number;
  total: number;
  ready: number;
  complete: boolean;
  claimed: boolean;
}

export function categoryProgress(world: WorldDefinition, categoryId: string, p: PlayerState): CategoryProgress {
  const views = world.items.filter((i) => i.categoryId === categoryId).map((i) => itemView(world, i, p));
  const owned = views.filter((v) => v.state === 'owned').length;
  return {
    owned,
    total: views.length,
    ready: views.filter((v) => v.state === 'ready').length,
    complete: owned === views.length,
    claimed: p.inventory.claimedCollections.includes(collectionKey(world.id, categoryId)),
  };
}

export interface WorldCollection {
  owned: number;
  total: number;
  ready: number;
  claimable: string[];
}

export function worldCollection(world: WorldDefinition, p: PlayerState): WorldCollection {
  let owned = 0;
  let ready = 0;
  const claimable: string[] = [];
  for (const c of world.categories) {
    const cp = categoryProgress(world, c.id, p);
    owned += cp.owned;
    ready += cp.ready;
    if (cp.complete && !cp.claimed) claimable.push(c.id);
  }
  return { owned, total: world.items.length, ready, claimable };
}
