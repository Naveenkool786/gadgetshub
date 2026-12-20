import { test } from 'node:test';
import assert from 'node:assert/strict';
import { venueProgress } from '../src/economy/construction.ts';
import { applyAction, type GameAction, type TxResult } from '../src/economy/transactions.ts';
import { chosenDesign, getLivingScene, isSpotBuilt, LIVING_SCENES } from '../src/living/scenes.ts';
import { createDefaultPlayer, migratePlayer } from '../src/state/storage.ts';
import type { PlayerState } from '../src/state/types.ts';
import { getWorld } from '../src/worlds/registry.ts';

const NOW = 1_800_000_000_000;
const W = 'gadgets' as const;
const V = 'smartphone-gallery';
const build: GameAction = { type: 'build-stage', worldId: W, venueId: V };
const upgrade: GameAction = { type: 'upgrade-venue', worldId: W, venueId: V };
const pick = (spotId: string, design: number): GameAction => ({ type: 'choose-design', worldId: W, venueId: V, spotId, design });

function player(levels: number, over: Partial<PlayerState> = {}): PlayerState {
  const p = createDefaultPlayer(NOW);
  return { ...p, unlockedLevel: levels + 1, levelStars: Object.fromEntries(Array.from({ length: levels }, (_, i) => [i + 1, 3])), ...over };
}
function ok(r: TxResult): PlayerState {
  if (!r.ok) assert.fail(`expected success, got ${r.error}: ${r.message}`);
  return r.state;
}
const run = (p: PlayerState, ...a: GameAction[]) => a.reduce((s, x) => ok(applyAction(s, x, NOW)), p);
const err = (r: TxResult) => (r.ok ? 'ok' : r.error);

test('living scenes point at real venues, stages and upgrades', () => {
  for (const scene of LIVING_SCENES) {
    const venue = getWorld(scene.worldId as 'gadgets').venues.find((v) => v.id === scene.venueId);
    assert.ok(venue, `${scene.venueId} exists`);
    const ids = new Set<string>();
    for (const spot of scene.spots) {
      assert.ok(!ids.has(spot.id), `unique spot ${spot.id}`);
      ids.add(spot.id);
      const list = spot.task.kind === 'stage' ? venue.buildStages : venue.upgrades;
      assert.ok(list[spot.task.index], `${spot.id} maps to a real ${spot.task.kind}`);
      assert.ok(spot.designs.length === 1 || spot.designs.length === 3, `${spot.id} has 1 or 3 designs`);
      assert.ok(spot.at.x >= 0 && spot.at.x <= 1000 && spot.at.y >= 0 && spot.at.y <= 600);
    }
    // Every stage and upgrade of the venue has a spot in the scene.
    assert.equal(scene.spots.filter((s) => s.task.kind === 'stage').length, venue.buildStages.length);
    assert.equal(scene.spots.filter((s) => s.task.kind === 'upgrade').length, venue.upgrades.length);
  }
  assert.ok(getLivingScene(W, V));
  assert.equal(getLivingScene(W, 'computer-centre'), undefined);
});

test('spots appear as their stage or upgrade is paid for', () => {
  const scene = getLivingScene(W, V)!;
  const spot = (id: string) => scene.spots.find((s) => s.id === id)!;
  assert.equal(isSpotBuilt(spot('clear'), { stagesDone: 0, level: 0 }), false);
  assert.equal(isSpotBuilt(spot('clear'), { stagesDone: 1, level: 0 }), true);
  assert.equal(isSpotBuilt(spot('feature'), { stagesDone: 3, level: 0 }), false);
  assert.equal(isSpotBuilt(spot('feature'), { stagesDone: 4, level: 1 }), true);
  assert.equal(isSpotBuilt(spot('lights'), { stagesDone: 4, level: 1 }), false);
  assert.equal(isSpotBuilt(spot('lights'), { stagesDone: 4, level: 2 }), true);
  assert.equal(isSpotBuilt(spot('makeover'), { stagesDone: 4, level: 2 }), false);
  assert.equal(isSpotBuilt(spot('makeover'), { stagesDone: 4, level: 3 }), true);
});

test('picking a design is free, saved, changeable, and only for built spots', () => {
  let p = player(1, { stars: 20, coins: 5000 });
  assert.equal(err(applyAction(p, pick('tables', 1), NOW)), 'not-built');
  p = run(p, build, build); // clear + tables
  const before = { coins: p.coins, stars: p.stars, history: p.inventory.transactions.length };
  p = run(p, pick('tables', 2));
  const scene = getLivingScene(W, V)!;
  const tables = scene.spots.find((s) => s.id === 'tables')!;
  assert.equal(chosenDesign(tables, venueProgress(p, W, V)), 2);
  assert.deepEqual({ coins: p.coins, stars: p.stars, history: p.inventory.transactions.length }, before);
  p = run(p, pick('tables', 0));
  assert.equal(chosenDesign(tables, venueProgress(p, W, V)), 0);
  assert.equal(err(applyAction(p, pick('tables', 3), NOW)), 'unknown-design');
  assert.equal(err(applyAction(p, pick('tables', -1), NOW)), 'unknown-design');
  assert.equal(err(applyAction(p, pick('nope', 0), NOW)), 'unknown-design');
  assert.equal(err(applyAction(p, { type: 'choose-design', worldId: W, venueId: 'computer-centre', spotId: 'tables', design: 0 }, NOW)), 'unknown-venue');
});

test('design picks survive building, upgrading and reloading', () => {
  let p = player(12, { stars: 40, coins: 20000 });
  p = run(p, build, build, pick('tables', 2), build, pick('compare', 1), build, pick('feature', 2));
  p = run(p, upgrade, pick('lights', 1), upgrade, pick('makeover', 2));
  const vp = venueProgress(p, W, V);
  assert.deepEqual(vp.designs, { tables: 2, compare: 1, feature: 2, lights: 1, makeover: 2 });
  assert.equal(vp.level, 3);
  const reloaded = migratePlayer(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(venueProgress(reloaded, W, V).designs, vp.designs);
});

test('bad design data in a save is repaired on load', () => {
  let p = player(1, { stars: 20, coins: 5000 });
  p = run(p, build, build);
  const raw = JSON.parse(JSON.stringify(p));
  raw.venues[`${W}:${V}`].designs = { tables: 9, compare: 1, ghost: 2, clear: 'x' };
  const fixed = migratePlayer(raw);
  // tables index out of range, compare not built yet, unknown spot: all dropped.
  assert.equal(venueProgress(fixed, W, V).designs, undefined);
  raw.venues[`${W}:${V}`].designs = { tables: 1 };
  assert.deepEqual(venueProgress(migratePlayer(raw), W, V).designs, { tables: 1 });
});
