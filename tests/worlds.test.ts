import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOTAL_LEVELS } from '../src/data/levels.ts';
import { getWorld, validateWorld, WORLDS } from '../src/worlds/registry.ts';
import { evaluateCondition, itemStatus, venueStatus, worldProgress, worldStatus, type ProgressView } from '../src/worlds/unlocks.ts';

const fresh: ProgressView = { unlockedLevel: 1, levelStars: {} };
/** Player who has completed levels 1..n with the given stars each. */
const done = (n: number, stars = 2): ProgressView => ({
  unlockedLevel: n + 1,
  levelStars: Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, stars])),
});

test('every world passes structural validation', () => {
  for (const w of WORLDS) assert.deepEqual(validateWorld(w, TOTAL_LEVELS), [], `${w.id} has data errors`);
});

test('ids are unique across all worlds', () => {
  const ids = WORLDS.flatMap((w) => w.items.map((i) => i.id));
  assert.equal(new Set(ids).size, ids.length);
  const worldIds = WORLDS.map((w) => w.id);
  assert.equal(new Set(worldIds).size, worldIds.length);
});

test('transport world covers all 7 categories and 37 subcategories', () => {
  const t = getWorld('transport');
  assert.deepEqual(
    t.categories.map((c) => c.id),
    ['aircraft', 'railways', 'road-transport', 'cars', 'motorsport', 'two-wheelers', 'special-vehicles'],
  );
  assert.equal(t.categories.reduce((n, c) => n + c.subcategories.length, 0), 37);
  assert.equal(t.items.length, 37);
  assert.deepEqual(t.venues.map((v) => v.id).sort(), ['airport', 'bus-terminal', 'racing-circuit', 'railway-station', 'vehicle-showroom']);
});

test('gadgets world is open from the start; transport opens after level 10', () => {
  assert.equal(worldStatus(getWorld('gadgets'), fresh).state, 'unlocked');
  const t = getWorld('transport');
  const locked = worldStatus(t, done(9));
  assert.equal(locked.state, 'locked');
  assert.deepEqual(locked.state === 'locked' && locked.progress, { current: 9, target: 10 });
  assert.equal(worldStatus(t, done(10)).state, 'unlocked');
});

test('venues and items stay locked while their world is locked', () => {
  const t = getWorld('transport');
  const bus = t.venues.find((v) => v.id === 'bus-terminal')!;
  const cityBus = t.items.find((i) => i.id === 'urbano-city-bus')!;
  assert.equal(venueStatus(t, bus, done(5)).state, 'locked');
  assert.equal(itemStatus(t, cityBus, done(5)).state, 'locked');
  assert.equal(venueStatus(t, bus, done(10)).state, 'unlocked');
  assert.equal(itemStatus(t, cityBus, done(11)).state, 'unlocked');
});

test('venues open progressively along the level path', () => {
  const t = getWorld('transport');
  const open = (n: number) => t.venues.filter((v) => venueStatus(t, v, done(n)).state === 'unlocked').map((v) => v.id);
  assert.deepEqual(open(10), ['bus-terminal']);
  assert.deepEqual(open(16).sort(), ['bus-terminal', 'railway-station', 'vehicle-showroom']);
  assert.equal(open(30).length, 5);
});

test('unlock condition kinds report the right status', () => {
  const t = getWorld('transport');
  const p = done(12, 3); // 36 stars
  assert.equal(evaluateCondition({ kind: 'stars', stars: 30 }, p).state, 'unlocked');
  const stars = evaluateCondition({ kind: 'stars', stars: 45 }, p);
  assert.deepEqual(stars.state === 'locked' && stars.progress, { current: 36, target: 45 });
  const coins = evaluateCondition({ kind: 'coins', coins: 6000 }, p);
  assert.equal(coins.state, 'purchasable');
  assert.equal(evaluateCondition({ kind: 'quiz-streak', days: 5 }, p).state, 'upcoming');
  const weekly = evaluateCondition({ kind: 'weekly-challenge', challengeId: 'transport-week-supercar' }, p, t);
  assert.equal(weekly.state, 'upcoming');
  assert.match(weekly.state === 'upcoming' ? weekly.reason : '', /Supercar Week/);
});

test('collection condition unlocks when the rest of that category is unlocked', () => {
  const t = getWorld('transport');
  const rescue = t.items.find((i) => i.id === 'rescue-one')!;
  assert.equal(itemStatus(t, rescue, done(15)).state, 'locked', 'road transport not complete yet');
  assert.equal(itemStatus(t, rescue, done(18)).state, 'unlocked', 'all road vehicles unlock by level 18');
});

test('world progress counts unlocked items per category', () => {
  const t = getWorld('transport');
  assert.equal(worldProgress(t, fresh).unlocked, 0);
  const p = worldProgress(t, done(30, 3));
  assert.equal(p.total, 37);
  // Everything except coin purchases and upcoming-module prizes.
  const gated = t.items.filter((i) => ['coins', 'quiz-streak', 'weekly-challenge'].includes(i.unlock.kind)).length;
  assert.equal(p.unlocked, 37 - gated);
});
