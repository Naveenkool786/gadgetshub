/**
 * The list of collection worlds. To add a world: create
 * src/worlds/<id>/world.ts exporting a WorldDefinition, add its id to
 * WorldId in types.ts, and add it here. Every screen and test picks it up.
 */
import { gadgetsWorld } from './gadgets/world.ts';
import { transportWorld } from './transport/world.ts';
import { playerHubWorld } from '../playerhub/world.ts';
import type { WorldDefinition, WorldId } from './types.ts';

export const WORLDS: WorldDefinition[] = [gadgetsWorld, transportWorld, playerHubWorld];

export const DEFAULT_WORLD: WorldId = 'gadgets';

export function getWorld(id: WorldId | string | undefined): WorldDefinition {
  return WORLDS.find((w) => w.id === id) ?? WORLDS[0];
}

export function isWorldId(id: unknown): id is WorldId {
  return WORLDS.some((w) => w.id === id);
}

/**
 * Structural checks for a world's data. Run by the test suite so a typo in
 * a new world (missing category, duplicate id …) fails fast.
 */
export function validateWorld(world: WorldDefinition, maxLevel: number, knownAchievements?: Set<string>): string[] {
  const errors: string[] = [];
  const catIds = new Set(world.categories.map((c) => c.id));
  const subIds = new Map(world.categories.map((c) => [c.id, new Set(c.subcategories.map((s) => s.id))]));
  const itemIds = new Set<string>();
  const challengeIds = new Set(world.weeklyChallenges.map((c) => c.id));

  const checkCondition = (where: string, cond: WorldDefinition['unlock']) => {
    if (cond.kind === 'level' && cond.level > maxLevel) errors.push(`${where}: level ${cond.level} does not exist`);
    if (cond.kind === 'collection' && !catIds.has(cond.categoryId)) errors.push(`${where}: unknown category ${cond.categoryId}`);
    if (cond.kind === 'weekly-challenge' && !challengeIds.has(cond.challengeId)) errors.push(`${where}: unknown challenge ${cond.challengeId}`);
    if (cond.kind === 'player-level' && (cond.level < 1 || cond.level > 100)) errors.push(`${where}: player level ${cond.level} out of range`);
    if (cond.kind === 'world-collection') {
      const other = WORLDS.find((w) => w.id === cond.worldId);
      if (!other || !other.categories.some((c) => c.id === cond.categoryId)) errors.push(`${where}: unknown collection ${cond.worldId}:${cond.categoryId}`);
    }
    if (cond.kind === 'achievement' && knownAchievements && !knownAchievements.has(cond.achievementId)) errors.push(`${where}: unknown achievement ${cond.achievementId}`);
  };

  checkCondition(`world ${world.id}`, world.unlock);
  for (const item of world.items) {
    if (itemIds.has(item.id)) errors.push(`duplicate item id ${item.id}`);
    itemIds.add(item.id);
    if (!catIds.has(item.categoryId)) errors.push(`item ${item.id}: unknown category ${item.categoryId}`);
    else if (!subIds.get(item.categoryId)!.has(item.subcategoryId)) errors.push(`item ${item.id}: unknown subcategory ${item.subcategoryId}`);
    if (!item.name.trim() || !item.description.trim()) errors.push(`item ${item.id}: missing name or description`);
    checkCondition(`item ${item.id}`, item.unlock);
  }
  for (const c of world.categories) {
    for (const s of c.subcategories) {
      if (!world.items.some((i) => i.subcategoryId === s.id)) errors.push(`subcategory ${s.id} has no items`);
    }
  }
  const allSubIds = new Set(world.categories.flatMap((c) => c.subcategories.map((s) => s.id)));
  const venueIds = new Set<string>();
  for (const venue of world.venues) {
    if (venueIds.has(venue.id)) errors.push(`duplicate venue id ${venue.id}`);
    venueIds.add(venue.id);
    for (const cid of venue.categoryIds) if (!catIds.has(cid)) errors.push(`venue ${venue.id}: unknown category ${cid}`);
    checkCondition(`venue ${venue.id}`, venue.unlock);
    if (!venue.buildStages.length) errors.push(`venue ${venue.id}: needs at least one build stage`);
    for (const st of [...venue.buildStages, ...venue.upgrades]) {
      if (st.stars < 0 || st.coins < 0 || !Number.isInteger(st.stars) || !Number.isInteger(st.coins)) errors.push(`venue ${venue.id}: invalid cost for ${st.name}`);
    }
    for (const up of venue.upgrades) if (up.requiresLevel > maxLevel) errors.push(`venue ${venue.id}: upgrade ${up.name} needs missing level ${up.requiresLevel}`);
    if (venue.displaySlots.length !== venue.upgrades.length + 1) errors.push(`venue ${venue.id}: displaySlots must list one value per venue level`);
    if (venue.displaySlots.some((n, i) => n < 1 || (i > 0 && n < venue.displaySlots[i - 1]))) errors.push(`venue ${venue.id}: display slots must be positive and never shrink`);
    for (const f of venue.features) {
      if (f.kind === 'compare') for (const sid of f.subcategoryIds) if (!allSubIds.has(sid)) errors.push(`venue ${venue.id}: compare uses unknown subcategory ${sid}`);
    }
  }
  for (const c of world.categories) {
    if (world.venues.filter((v) => v.categoryIds.includes(c.id)).length > 1) errors.push(`category ${c.id} is displayed in more than one venue`);
  }
  for (const c of world.categories) {
    if (!world.venues.some((v) => v.categoryIds.includes(c.id))) errors.push(`category ${c.id} is not displayed in any venue`);
  }
  for (const ch of world.weeklyChallenges) {
    if (ch.reward.itemId && !itemIds.has(ch.reward.itemId)) errors.push(`challenge ${ch.id}: unknown reward item ${ch.reward.itemId}`);
    if (ch.goal.kind === 'collect-from-category' && !catIds.has(ch.goal.categoryId)) errors.push(`challenge ${ch.id}: unknown category`);
  }
  const moduleIds = new Set<string>();
  for (const m of world.modules ?? []) {
    if (moduleIds.has(m.id)) errors.push(`duplicate module id ${m.id}`);
    moduleIds.add(m.id);
    if (!m.entries.length) errors.push(`module ${m.id}: needs at least one entry`);
  }
  for (const t of world.quizTopics) for (const cid of t.categoryIds) if (!catIds.has(cid)) errors.push(`quiz topic ${t.id}: unknown category ${cid}`);
  return errors;
}

/** Find an item in any world (item ids are unique across worlds). */
export function findItem(itemId: string): { world: WorldDefinition; item: WorldDefinition['items'][number] } | undefined {
  for (const world of WORLDS) {
    const item = world.items.find((i) => i.id === itemId);
    if (item) return { world, item };
  }
  return undefined;
}
