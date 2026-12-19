import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { categoryProgress, itemView, worldCollection } from '../src/economy/collection.ts';
import { venueView } from '../src/economy/construction.ts';
import { applyAction, validateState, type GameAction, type TxResult } from '../src/economy/transactions.ts';
import { createDefaultPlayer, loadPlayer, migratePlayer, SAVE_VERSION, savePlayer, STORAGE_KEY } from '../src/state/storage.ts';
import type { PlayerState } from '../src/state/types.ts';
import { findItem, getWorld, WORLDS } from '../src/worlds/registry.ts';

const NOW = 1_800_000_000_000;

/** Player who completed levels 1..n with `starsPerLevel` each, plus wallet overrides. */
function player(levels: number, over: Partial<PlayerState> = {}, starsPerLevel = 2): PlayerState {
  const p = createDefaultPlayer(NOW);
  return {
    ...p,
    unlockedLevel: levels + 1,
    levelStars: Object.fromEntries(Array.from({ length: levels }, (_, i) => [i + 1, starsPerLevel])),
    ...over,
  };
}

function ok(r: TxResult): PlayerState {
  if (!r.ok) assert.fail(`expected success, got ${r.error}: ${r.message}`);
  return r.state;
}

function run(p: PlayerState, ...actions: GameAction[]): PlayerState {
  return actions.reduce((s, a) => ok(applyAction(s, a, NOW)), p);
}

function err(r: TxResult) {
  assert.equal(r.ok, false, 'expected the transaction to be refused');
  return r.ok ? '' : r.error;
}

// ---------- 1. Ownership ----------
test('1. collecting an earned item makes it owned', () => {
  const p = player(3);
  const gw = getWorld('gadgets');
  const buds = gw.items.find((i) => i.id === 'pulse-buds')!;
  assert.equal(itemView(gw, buds, p).state, 'ready');
  const next = run(p, { type: 'collect-item', itemId: 'pulse-buds' });
  assert.equal(next.inventory.owned['pulse-buds'].method, 'earned');
  assert.equal(itemView(gw, buds, next).state, 'owned');
  assert.equal(next.inventory.transactions[0].kind, 'collect');
  // Locked items cannot be collected.
  assert.equal(err(applyAction(p, { type: 'collect-item', itemId: 'frostline-duo' }, NOW)), 'not-unlocked');
  assert.equal(err(applyAction(p, { type: 'collect-item', itemId: 'nope' }, NOW)), 'unknown-item');
});

// ---------- 2. Purchases ----------
test('2. buying an item deducts its price and records the transaction', () => {
  const p = player(1, { coins: 3000 });
  const next = run(p, { type: 'purchase-item', itemId: 'nimbus-fold' });
  assert.equal(next.coins, 500);
  assert.equal(next.inventory.owned['nimbus-fold'].method, 'purchase');
  assert.deepEqual([next.inventory.transactions[0].kind, next.inventory.transactions[0].coins], ['purchase', -2500]);
  // Earned items are not for sale.
  assert.equal(err(applyAction(p, { type: 'purchase-item', itemId: 'volt-phone-s1' }, NOW)), 'not-for-sale');
});

// ---------- 3. Insufficient coins ----------
test('3. purchases with too few coins are refused and nothing changes', () => {
  const p = player(1, { coins: 2499 });
  const r = applyAction(p, { type: 'purchase-item', itemId: 'nimbus-fold' }, NOW);
  assert.equal(err(r), 'insufficient-coins');
  assert.match(r.ok ? '' : r.message, /1 more coins/);
  assert.equal(p.coins, 2499);
  assert.equal(p.inventory.owned['nimbus-fold'], undefined);
});

// ---------- 4. Duplicate ownership ----------
test('4. an item can never be owned twice', () => {
  let p = player(3, { coins: 5000 });
  p = run(p, { type: 'collect-item', itemId: 'pulse-buds' }, { type: 'purchase-item', itemId: 'hush-pro' });
  assert.equal(err(applyAction(p, { type: 'collect-item', itemId: 'pulse-buds' }, NOW)), 'already-owned');
  assert.equal(err(applyAction(p, { type: 'purchase-item', itemId: 'hush-pro' }, NOW)), 'already-owned');
  assert.equal(err(applyAction(p, { type: 'collect-item', itemId: 'nimbus-fold' }, NOW)), 'not-earned', 'coin items cannot be collected for free');
  assert.equal(p.coins, 5000 - 1100, 'charged only once');
});

// ---------- 5. Collection completion ----------
test('5. owning every item in a category completes the collection', () => {
  const gw = getWorld('gadgets');
  let p = player(9); // 18 level stars → CoolBreeze (15 stars) is earned
  assert.deepEqual(categoryProgress(gw, 'home-appliances', p), { owned: 0, total: 3, ready: 3, complete: false, claimed: false });
  p = run(p, { type: 'collect-item', itemId: 'aquaspin-8' }, { type: 'collect-item', itemId: 'frostline-duo' });
  assert.equal(categoryProgress(gw, 'home-appliances', p).complete, false);
  p = run(p, { type: 'collect-item', itemId: 'coolbreeze-15' });
  assert.equal(categoryProgress(gw, 'home-appliances', p).complete, true);
  assert.deepEqual(worldCollection(gw, p).claimable, ['home-appliances']);
  // Completing it unlocks the HomeNest Hub, which requires owning that collection.
  const hub = gw.items.find((i) => i.id === 'homenest-hub')!;
  assert.equal(itemView(gw, hub, p).state, 'ready');
});

// ---------- 6. Single reward claims ----------
test('6. a collection reward can be claimed exactly once', () => {
  let p = player(9, { coins: 100, stars: 0 });
  assert.equal(err(applyAction(p, { type: 'claim-collection', worldId: 'gadgets', categoryId: 'home-appliances' }, NOW)), 'collection-incomplete');
  p = run(p, ...['aquaspin-8', 'frostline-duo', 'coolbreeze-15'].map((itemId) => ({ type: 'collect-item', itemId }) as GameAction));
  const r = applyAction(p, { type: 'claim-collection', worldId: 'gadgets', categoryId: 'home-appliances' }, NOW);
  const claimed = ok(r);
  assert.equal(claimed.coins, 700);
  assert.equal(claimed.stars, 3);
  assert.equal(claimed.inventory.badges[0].name, 'Home Hero');
  assert.equal(r.ok && r.reward?.badge?.name, 'Home Hero');
  assert.equal(err(applyAction(claimed, { type: 'claim-collection', worldId: 'gadgets', categoryId: 'home-appliances' }, NOW)), 'already-claimed');
  assert.equal(categoryProgress(getWorld('gadgets'), 'home-appliances', claimed).claimed, true);
  // Booster rewards are added to the inventory.
  let q = player(9, { coins: 5000 });
  q = run(q, { type: 'collect-item', itemId: 'glowbulb-lamp' }, { type: 'purchase-item', itemId: 'safeview-doorbell' });
  q = run(q, ...['aquaspin-8', 'frostline-duo', 'coolbreeze-15', 'homenest-hub'].map((itemId) => ({ type: 'collect-item', itemId }) as GameAction));
  q = run(q, { type: 'claim-collection', worldId: 'gadgets', categoryId: 'smart-tech' });
  assert.equal(q.inventory.boosters.hammer, 1);
});

// ---------- 7. Venue unlocking ----------
test('7. venues unlock with level progress and their world', () => {
  const tw = getWorld('transport');
  const bus = tw.venues.find((v) => v.id === 'bus-terminal')!;
  assert.equal(venueView(tw, bus, player(9)).phase, 'locked');
  assert.equal(err(applyAction(player(9, { stars: 50, coins: 5000 }), { type: 'build-stage', worldId: 'transport', venueId: 'bus-terminal' }, NOW)), 'venue-locked');
  assert.equal(venueView(tw, bus, player(10)).phase, 'available');
  const gw = getWorld('gadgets');
  const phases = (n: number) => gw.venues.map((v) => venueView(gw, v, player(n)).phase);
  assert.deepEqual(phases(0), ['available', 'locked', 'locked', 'locked', 'locked']);
  assert.deepEqual(phases(9), ['available', 'available', 'available', 'available', 'available']);
});

// ---------- 8. Construction ----------
test('8. venues are built stage by stage with stars and coins', () => {
  const gw = getWorld('gadgets');
  const gallery = gw.venues.find((v) => v.id === 'smartphone-gallery')!;
  const build: GameAction = { type: 'build-stage', worldId: 'gadgets', venueId: 'smartphone-gallery' };
  let p = player(1, { stars: 4, coins: 450 });
  p = run(p, build);
  assert.equal(venueView(gw, gallery, p).phase, 'building');
  assert.equal(p.stars, 3);
  p = run(p, build, build);
  assert.equal(venueView(gw, gallery, p).phase, 'building');
  const before = { stars: p.stars, coins: p.coins };
  p = run(p, build);
  const v = venueView(gw, gallery, p);
  assert.equal(v.progress.level, 1);
  assert.notEqual(v.phase, 'building');
  assert.equal(v.slots, gallery.displaySlots[0]);
  assert.equal(p.stars, before.stars - 1);
  assert.equal(p.coins, before.coins - 200);
  assert.equal(err(applyAction(p, build, NOW)), 'already-built');
  // Not enough stars.
  assert.equal(err(applyAction(player(1, { stars: 0 }), build, NOW)), 'insufficient-stars');
});

// ---------- 9. Upgrades ----------
test('9. upgrades need a built venue, the level requirement, and resources', () => {
  const gw = getWorld('gadgets');
  const gallery = gw.venues.find((v) => v.id === 'smartphone-gallery')!;
  const build: GameAction = { type: 'build-stage', worldId: 'gadgets', venueId: 'smartphone-gallery' };
  const upgrade: GameAction = { type: 'upgrade-venue', worldId: 'gadgets', venueId: 'smartphone-gallery' };
  assert.equal(err(applyAction(player(9, { stars: 20, coins: 5000 }), upgrade, NOW)), 'not-built');
  let p = run(player(1, { stars: 20, coins: 5000 }), build, build, build, build);
  assert.equal(venueView(gw, gallery, p).phase, 'completed', 'upgrade needs level 4');
  assert.equal(err(applyAction(p, upgrade, NOW)), 'upgrade-locked');
  p = { ...p, unlockedLevel: 10, levelStars: { ...p.levelStars, 4: 1, 9: 1 } };
  assert.equal(venueView(gw, gallery, p).phase, 'upgrade-available');
  p = run(p, upgrade);
  assert.equal(venueView(gw, gallery, p).progress.level, 2);
  assert.equal(venueView(gw, gallery, p).slots, gallery.displaySlots[1]);
  assert.equal(venueView(gw, gallery, p).progress.displays.length, gallery.displaySlots[1]);
  p = run(p, upgrade);
  assert.equal(err(applyAction(p, upgrade, NOW)), 'max-level');
  assert.equal(err(applyAction({ ...p, venues: {} , stars: 0}, build, NOW)), 'insufficient-stars');
});

test('display slots hold owned items of the right category, one slot each', () => {
  const build: GameAction = { type: 'build-stage', worldId: 'gadgets', venueId: 'smartphone-gallery' };
  let p = run(player(4, { stars: 10, coins: 2000 }), build, build, build, build, { type: 'collect-item', itemId: 'volt-phone-s1' }, { type: 'collect-item', itemId: 'pulse-buds' });
  p = run(p, { type: 'display-item', worldId: 'gadgets', venueId: 'smartphone-gallery', slot: 0, itemId: 'volt-phone-s1' });
  assert.equal(itemView(getWorld('gadgets'), findItem('volt-phone-s1')!.item, p).displayed?.slot, 0);
  // Moving to another slot clears the old one.
  p = run(p, { type: 'display-item', worldId: 'gadgets', venueId: 'smartphone-gallery', slot: 2, itemId: 'volt-phone-s1' });
  assert.deepEqual(p.venues['gadgets:smartphone-gallery'].displays, [null, null, 'volt-phone-s1']);
  assert.equal(err(applyAction(p, { type: 'display-item', worldId: 'gadgets', venueId: 'smartphone-gallery', slot: 1, itemId: 'pulse-buds' }, NOW)), 'wrong-venue');
  assert.equal(err(applyAction(p, { type: 'display-item', worldId: 'gadgets', venueId: 'smartphone-gallery', slot: 1, itemId: 'slate-tab-10' }, NOW)), 'not-owned');
  assert.equal(err(applyAction(p, { type: 'display-item', worldId: 'gadgets', venueId: 'smartphone-gallery', slot: 9, itemId: 'volt-phone-s1' }, NOW)), 'invalid-slot');
  p = run(p, { type: 'clear-display', worldId: 'gadgets', venueId: 'smartphone-gallery', slot: 2 });
  assert.deepEqual(p.venues['gadgets:smartphone-gallery'].displays, [null, null, null]);
  assert.deepEqual(validateState(p), []);
});

// ---------- 10. Save and reload ----------
const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  } as Storage;
});

test('10. inventory, construction and history survive save and reload', () => {
  const build: GameAction = { type: 'build-stage', worldId: 'gadgets', venueId: 'smartphone-gallery' };
  const p = run(player(4, { stars: 10, coins: 3000 }), build, build, build, build, { type: 'collect-item', itemId: 'volt-phone-s1' }, { type: 'purchase-item', itemId: 'slate-tab-pro' }, {
    type: 'display-item',
    worldId: 'gadgets',
    venueId: 'smartphone-gallery',
    slot: 1,
    itemId: 'slate-tab-pro',
  });
  savePlayer(p);
  assert.ok(store.get(STORAGE_KEY));
  const loaded = loadPlayer();
  assert.deepEqual(loaded, p);
  assert.equal(loaded.inventory.transactions.length, 7);
});

// ---------- 11. Save migration ----------
test('11. v1, v2 and v3 saves migrate to the current version without losing progress', () => {
  const v1 = { version: 1, name: 'Old', coins: 900, stars: 4, xp: 250, unlockedLevel: 10, levelStars: { 1: 2 }, bestScores: {}, stats: { gamesPlayed: 3 }, createdAt: '2026-01-01' };
  const v2 = { ...v1, version: 2, lives: 3, livesUpdatedAt: NOW };
  const v3 = { ...v2, version: 3, activeWorld: 'transport', worldsAnnounced: ['gadgets', 'transport'] };
  for (const save of [v1, v2, v3]) {
    const m = migratePlayer(save, NOW);
    assert.equal(m.version, SAVE_VERSION);
    assert.equal(m.coins, 900);
    assert.equal(m.unlockedLevel, 10);
    assert.deepEqual(m.inventory.owned, {});
    assert.deepEqual(m.venues, {});
    assert.deepEqual(validateState(m), []);
  }
  assert.equal(migratePlayer(v3, NOW).activeWorld, 'transport');
  assert.equal(migratePlayer(v2, NOW).lives, 3);
  // Unknown future versions and junk fall back to a fresh profile.
  assert.equal(migratePlayer({ version: 99, coins: 5 }, NOW).coins, 500);
  assert.equal(migratePlayer('junk', NOW).coins, 500);
});

test('11b. damaged v4 saves are repaired, never crash', () => {
  const bad = {
    ...createDefaultPlayer(NOW),
    coins: -50,
    stars: 3.7,
    inventory: { owned: { 'volt-phone-s1': { acquiredAt: 1, method: 'earned' }, ghost: { acquiredAt: 1 } }, claimedCollections: ['a', 'a'], boosters: { hammer: -2 } },
    venues: {
      'gadgets:smartphone-gallery': { stagesDone: 99, level: 7, displays: ['volt-phone-s1', 'volt-phone-s1', 'nimbus-fold'] },
      'gadgets:not-a-venue': { stagesDone: 1, level: 0, displays: [] },
    },
  };
  const m = migratePlayer(bad, NOW);
  assert.equal(m.coins, 0);
  assert.equal(m.stars, 3);
  assert.deepEqual(Object.keys(m.inventory.owned), ['volt-phone-s1']);
  assert.deepEqual(m.inventory.claimedCollections, ['a']);
  assert.equal(m.inventory.boosters.hammer, 0);
  assert.deepEqual(Object.keys(m.venues), ['gadgets:smartphone-gallery']);
  assert.equal(m.venues['gadgets:smartphone-gallery'].level, 3);
  assert.deepEqual(m.venues['gadgets:smartphone-gallery'].displays.slice(0, 3), ['volt-phone-s1', null, null]);
  assert.deepEqual(validateState(m), []);
});

// ---------- 12. Cross-world handling ----------
test('12. collections, ownership and venues stay separate across worlds', () => {
  const ids = WORLDS.flatMap((w) => w.items.map((i) => i.id));
  assert.equal(new Set(ids).size, ids.length, 'item ids are unique across worlds');
  let p = player(12, { coins: 10000, stars: 40 });
  p = run(p, { type: 'collect-item', itemId: 'volt-phone-s1' }, { type: 'collect-item', itemId: 'urbano-city-bus' }, { type: 'purchase-item', itemId: 'velora-jet-7' });
  assert.equal(p.inventory.owned['urbano-city-bus'].worldId, 'transport');
  assert.equal(p.inventory.owned['volt-phone-s1'].worldId, 'gadgets');
  assert.equal(worldCollection(getWorld('gadgets'), p).owned, 1);
  assert.equal(worldCollection(getWorld('transport'), p).owned, 2);
  // A gadget can't go into a transport venue.
  const bus: GameAction = { type: 'build-stage', worldId: 'transport', venueId: 'bus-terminal' };
  p = run(p, bus, bus, bus, bus, bus);
  assert.equal(err(applyAction(p, { type: 'display-item', worldId: 'transport', venueId: 'bus-terminal', slot: 0, itemId: 'volt-phone-s1' }, NOW)), 'unknown-item');
  p = run(p, { type: 'display-item', worldId: 'transport', venueId: 'bus-terminal', slot: 0, itemId: 'urbano-city-bus' });
  // Transport items stay locked while Transport World is closed.
  const early = player(5);
  assert.equal(err(applyAction(early, { type: 'collect-item', itemId: 'urbano-city-bus' }, NOW)), 'not-unlocked');
  assert.equal(itemView(getWorld('transport'), findItem('velora-jet-7')!.item, early).state, 'locked');
  assert.deepEqual(validateState(p), []);
});

test('no transaction can produce a negative balance', () => {
  // Fuzz: random actions from random states never break invariants.
  const actions: GameAction[] = [];
  for (const w of WORLDS) {
    for (const i of w.items) actions.push({ type: 'collect-item', itemId: i.id }, { type: 'purchase-item', itemId: i.id });
    for (const v of w.venues) actions.push({ type: 'build-stage', worldId: w.id, venueId: v.id }, { type: 'upgrade-venue', worldId: w.id, venueId: v.id });
    for (const c of w.categories) actions.push({ type: 'claim-collection', worldId: w.id, categoryId: c.id });
  }
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  let p = player(30, { coins: 4000, stars: 30 }, 3);
  for (let i = 0; i < 3000; i++) {
    const r = applyAction(p, actions[Math.floor(rnd() * actions.length)], NOW);
    if (r.ok) p = r.state;
    assert.ok(p.coins >= 0 && p.stars >= 0);
  }
  assert.deepEqual(validateState(p), []);
});
