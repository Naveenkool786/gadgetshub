import { test } from 'node:test';
import assert from 'node:assert/strict';
import { itemView } from '../src/economy/collection.ts';
import { ACHIEVEMENTS } from '../src/economy/achievements.ts';
import { applyAction, validateState, type GameAction, type TxResult } from '../src/economy/transactions.ts';
import { CHARACTERS, createRoster, DIVISIONS, FIGHTING_STYLES, getCharacter } from '../src/playerhub/characters/roster.ts';
import { MAX_CHARACTER_LEVEL, MAX_TRAINING_XP, PLAYERHUB_UNLOCK_LEVEL } from '../src/playerhub/config.ts';
import { characterProgress, evaluateTraining, statsAt, upgradeCost, xpToNext } from '../src/playerhub/progression.ts';
import type { TrainingInput } from '../src/playerhub/types.ts';
import { createPlayerHubWorld } from '../src/playerhub/world.ts';
import { createDefaultPlayer, migratePlayer, SAVE_VERSION } from '../src/state/storage.ts';
import type { PlayerState } from '../src/state/types.ts';
import { getWorld, validateWorld, WORLDS } from '../src/worlds/registry.ts';
import { worldStatus } from '../src/worlds/unlocks.ts';
import { TOTAL_LEVELS } from '../src/data/levels.ts';

const NOW = 1_800_000_000_000;
const ph = () => getWorld('playerhub');

function player(levels: number, over: Partial<PlayerState> = {}): PlayerState {
  const p = createDefaultPlayer(NOW);
  return { ...p, unlockedLevel: levels + 1, levelStars: Object.fromEntries(Array.from({ length: levels }, (_, i) => [i + 1, 2])), ...over };
}
const ok = (r: TxResult): PlayerState => {
  if (!r.ok) assert.fail(`expected success, got ${r.error}: ${r.message}`);
  return r.state;
};
const run = (p: PlayerState, ...a: GameAction[]) => a.reduce((s, x) => ok(applyAction(s, x, NOW)), p);
const err = (r: TxResult) => (r.ok ? assert.fail('expected refusal') : r.error);
const training = (characterId: string, over: Partial<TrainingInput> = {}): TrainingInput => ({ characterId, durationSec: 60, hits: 40, maxCombo: 4, blocks: 5, dodges: 3, specials: 2, damage: 1500, ...over });

// ---------- Registry ----------
test('eight original characters: four male, four female, all required fields', () => {
  assert.equal(CHARACTERS.length, 8);
  assert.equal(CHARACTERS.filter((c) => c.gender === 'male').length, 4);
  assert.equal(CHARACTERS.filter((c) => c.gender === 'female').length, 4);
  assert.equal(new Set(CHARACTERS.map((c) => c.id)).size, 8);
  assert.equal(new Set(CHARACTERS.map((c) => c.name)).size, 8);
  for (const c of CHARACTERS) {
    assert.ok(c.bio.length > 60 && c.alias && c.origin, `${c.id} profile text`);
    assert.ok(c.appearance.heightCm >= 150 && c.appearance.heightCm <= 210);
    for (const k of ['strength', 'speed', 'defence', 'energy'] as const) assert.ok(c.baseStats[k] >= 1 && c.baseStats[k] <= 100, `${c.id} ${k}`);
    assert.ok(c.baseStats.health >= 800 && c.baseStats.health <= 1300);
    assert.ok(c.specials.length >= 1 && c.specials.some((s) => s.unlockLevel === 1));
    assert.ok(c.costumes.some((k) => k.unlock.kind === 'default'), `${c.id} default costume`);
    assert.equal(c.model.status, 'placeholder');
    assert.match(c.model.high, /\.glb$/);
    assert.match(c.model.low, /\.glb$/);
    assert.equal(Object.keys(c.model.animations).length, 13);
  }
});

test('the roster covers all eight requested fighting styles and all six divisions', () => {
  assert.deepEqual(new Set(CHARACTERS.map((c) => c.style)), new Set(FIGHTING_STYLES.map((s) => s.id)));
  assert.equal(DIVISIONS.length, 6);
  for (const d of DIVISIONS) assert.ok(CHARACTERS.some((c) => c.division === d.id), `${d.id} has a character`);
});

test('PlayerHub registers as a valid world through the shared registry', () => {
  assert.ok(WORLDS.some((w) => w.id === 'playerhub'));
  assert.deepEqual(validateWorld(ph(), TOTAL_LEVELS, new Set(ACHIEVEMENTS.map((a) => a.id))), []);
  for (const w of WORLDS) assert.deepEqual(validateWorld(w, TOTAL_LEVELS, new Set(ACHIEVEMENTS.map((a) => a.id))), [], w.id);
  assert.equal(ph().items.length, 8);
  assert.deepEqual(ph().items.map((i) => i.id), CHARACTERS.map((c) => c.id), 'items come from the roster');
  assert.equal(ph().modules?.[0].id, 'arena');
  const ids = WORLDS.flatMap((w) => w.items.map((i) => i.id));
  assert.equal(new Set(ids).size, ids.length, 'character ids do not clash with gadgets or vehicles');
});

test('the unlock level is configurable', () => {
  assert.equal(PLAYERHUB_UNLOCK_LEVEL, 20);
  const early = createPlayerHubWorld(15);
  assert.deepEqual(early.unlock, { kind: 'level', level: 15 });
  assert.deepEqual(createRoster(15)[0].unlock, { kind: 'level', level: 15 });
  assert.deepEqual(validateWorld(early, TOTAL_LEVELS), []);
  assert.equal(worldStatus(early, player(15)).state, 'unlocked');
  assert.equal(worldStatus(ph(), player(15)).state, 'locked');
});

// ---------- Unlocks ----------
test('PlayerHub and its characters unlock by their conditions', () => {
  const w = ph();
  const view = (p: PlayerState, id: string) => itemView(w, w.items.find((i) => i.id === id)!, p);
  assert.equal(worldStatus(w, player(19)).state, 'locked');
  const p20 = player(20);
  assert.equal(view(p20, 'daichi-morimura').state, 'ready');
  assert.equal(view(p20, 'lan-qiuyue').state, 'ready');
  assert.equal(view(p20, 'tobi-okafor').state, 'locked', 'needs level 22');
  assert.equal(view(player(22), 'tobi-okafor').state, 'ready');
  assert.equal(view(p20, 'ines-delacroix').state, 'for-sale');
  assert.equal(view(p20, 'idris-kalu').state, 'upcoming', 'special event');
  // Player level (shared XP), not puzzle level.
  assert.equal(view(p20, 'bram-halvorsen').state, 'locked');
  assert.equal(view({ ...p20, xp: 50_000 }, 'bram-halvorsen').state, 'ready');
  // Cross-world collection: Gadgets World Smart Tech.
  assert.equal(view(p20, 'elowen-marsh').state, 'locked');
  const smart = getWorld('gadgets').items.filter((i) => i.categoryId === 'smart-tech');
  const owner = { ...p20, inventory: { ...p20.inventory, owned: Object.fromEntries(smart.map((i) => [i.id, { worldId: 'gadgets' as const, acquiredAt: 0, method: 'earned' as const }])) } };
  assert.equal(view(owner, 'elowen-marsh').state, 'ready');
  // Achievement from training.
  assert.equal(view(p20, 'asha-verma').state, 'locked');
});

// ---------- Ownership (shared collection system) ----------
test('characters are owned through the shared collect/purchase transactions', () => {
  let p = player(20, { coins: 5000 });
  p = run(p, { type: 'collect-item', itemId: 'daichi-morimura' });
  assert.equal(p.inventory.owned['daichi-morimura'].worldId, 'playerhub');
  assert.equal(err(applyAction(p, { type: 'collect-item', itemId: 'daichi-morimura' }, NOW)), 'already-owned');
  assert.equal(err(applyAction(p, { type: 'collect-item', itemId: 'tobi-okafor' }, NOW)), 'not-unlocked');
  assert.equal(err(applyAction(player(20, { coins: 100 }), { type: 'purchase-item', itemId: 'ines-delacroix' }, NOW)), 'insufficient-coins');
  const coinsBefore = p.coins;
  p = run(p, { type: 'purchase-item', itemId: 'ines-delacroix' });
  assert.equal(p.coins, coinsBefore - 2000 + 0, 'price deducted (first-fighter reward already paid)');
  assert.equal(err(applyAction(p, { type: 'purchase-item', itemId: 'ines-delacroix' }, NOW)), 'already-owned');
  assert.equal(err(applyAction(p, { type: 'collect-item', itemId: 'idris-kalu' }, NOW)), 'not-unlocked');
});

test('achievements are granted once, with their reward, as an achievement badge', () => {
  const p0 = player(20, { coins: 0, stars: 0 });
  const r = applyAction(p0, { type: 'collect-item', itemId: 'daichi-morimura' }, NOW);
  assert.ok(r.ok && r.achievements?.some((a) => a.id === 'ph-first-fighter'));
  const p1 = ok(r);
  assert.equal(p1.coins, 200);
  assert.ok(p1.achievements['ph-first-fighter']);
  assert.ok(p1.inventory.badges.some((b) => b.kind === 'achievement' && b.name === 'First Fighter'));
  const p2 = run(p1, { type: 'collect-item', itemId: 'lan-qiuyue' });
  assert.equal(p2.coins, 200, 'not granted again');
  assert.equal(p2.inventory.badges.filter((b) => b.name === 'First Fighter').length, 1);
});

// ---------- Progression ----------
test('training awards character XP (capped) and never touches the shared player XP', () => {
  let p = run(player(20), { type: 'collect-item', itemId: 'daichi-morimura' });
  const xpBefore = p.xp;
  p = run(p, { type: 'record-training', result: training('daichi-morimura') });
  const prog = characterProgress(p, 'daichi-morimura');
  const expected = Math.min(MAX_TRAINING_XP, 40 * 2 + 4 * 5 + 5 * 3 + 3 * 3 + 2 * 8);
  assert.equal(prog.xp, expected);
  assert.equal(prog.trainingSessions, 1);
  assert.equal(p.xp, xpBefore, 'shared player XP unchanged');
  assert.equal(p.playerhub.lastTraining?.xpEarned, expected);
  assert.ok(p.achievements['ph-first-training']);
  const huge = evaluateTraining(training('x', { durationSec: 600, hits: 2000, maxCombo: 50, blocks: 100, dodges: 100, specials: 100 }));
  assert.ok(huge.ok && huge.xp === MAX_TRAINING_XP);
});

test('training reports are validated', () => {
  const p = run(player(20), { type: 'collect-item', itemId: 'daichi-morimura' });
  const bad = (o: Partial<TrainingInput>) => err(applyAction(p, { type: 'record-training', result: training('daichi-morimura', o) }, NOW));
  assert.equal(bad({ hits: -1 }), 'invalid-training');
  assert.equal(bad({ hits: 1.5 }), 'invalid-training');
  assert.equal(bad({ hits: 1000, durationSec: 30 }), 'invalid-training');
  assert.equal(bad({ maxCombo: 99, hits: 10 }), 'invalid-training');
  assert.equal(bad({ durationSec: 9999 }), 'invalid-training');
  assert.equal(bad({ damage: Number.NaN }), 'invalid-training');
  assert.equal(err(applyAction(p, { type: 'record-training', result: training('lan-qiuyue') }, NOW)), 'not-owned');
  // Too short: accepted, but no XP and doesn't count as a session.
  const short = run(p, { type: 'record-training', result: training('daichi-morimura', { durationSec: 5, hits: 10, maxCombo: 3, blocks: 0, dodges: 0, specials: 0 }) });
  assert.equal(characterProgress(short, 'daichi-morimura').xp, 0);
  assert.equal(characterProgress(short, 'daichi-morimura').trainingSessions, 0);
});

test('three sessions graduate a fighter and unlock Asha Verma', () => {
  let p = run(player(20), { type: 'collect-item', itemId: 'daichi-morimura' });
  for (let i = 0; i < 3; i++) p = run(p, { type: 'record-training', result: training('daichi-morimura') });
  assert.ok(p.achievements['ph-training-graduate']);
  const w = ph();
  assert.equal(itemView(w, w.items.find((i) => i.id === 'asha-verma')!, p).state, 'ready');
  p = run(p, { type: 'collect-item', itemId: 'asha-verma' });
  assert.ok(p.inventory.owned['asha-verma']);
});

test('upgrading needs XP, coins and stars, and raises stats', () => {
  let p = run(player(20, { coins: 10_000, stars: 50 }), { type: 'collect-item', itemId: 'daichi-morimura' });
  assert.equal(err(applyAction(p, { type: 'upgrade-character', characterId: 'daichi-morimura' }, NOW)), 'insufficient-xp');
  p = run(p, { type: 'record-training', result: training('daichi-morimura') });
  const cost = upgradeCost(1);
  const before = { coins: p.coins, stars: p.stars, xp: characterProgress(p, 'daichi-morimura').xp };
  p = run(p, { type: 'upgrade-character', characterId: 'daichi-morimura' });
  const prog = characterProgress(p, 'daichi-morimura');
  assert.equal(prog.level, 2);
  assert.equal(prog.xp, before.xp - xpToNext(1));
  assert.equal(p.coins, before.coins - cost.coins);
  assert.equal(p.stars, before.stars - cost.stars);
  const c = getCharacter('daichi-morimura')!;
  assert.ok(statsAt(c, 2).health > statsAt(c, 1).health);
  // Not enough coins.
  const broke = { ...p, coins: 0, characters: { ...p.characters, 'daichi-morimura': { ...prog, xp: 10_000 } } };
  assert.equal(err(applyAction(broke, { type: 'upgrade-character', characterId: 'daichi-morimura' }, NOW)), 'insufficient-coins');
  // Max level.
  const maxed = { ...p, characters: { ...p.characters, 'daichi-morimura': { ...prog, level: MAX_CHARACTER_LEVEL, xp: 10_000 } } };
  assert.equal(err(applyAction(maxed, { type: 'upgrade-character', characterId: 'daichi-morimura' }, NOW)), 'max-level');
  assert.equal(err(applyAction(p, { type: 'upgrade-character', characterId: 'lan-qiuyue' }, NOW)), 'not-owned');
});

test('costumes: level costumes unlock free at the level, premium ones cost coins', () => {
  let p = run(player(20, { coins: 3000 }), { type: 'collect-item', itemId: 'daichi-morimura' });
  const [classic, alt, premium] = getCharacter('daichi-morimura')!.costumes;
  assert.equal(characterProgress(p, 'daichi-morimura').costume, classic.id);
  assert.equal(err(applyAction(p, { type: 'buy-costume', characterId: 'daichi-morimura', costumeId: alt.id }, NOW)), 'costume-locked');
  assert.equal(err(applyAction(p, { type: 'equip-costume', characterId: 'daichi-morimura', costumeId: premium.id }, NOW)), 'costume-locked');
  const coins = p.coins;
  p = run(p, { type: 'buy-costume', characterId: 'daichi-morimura', costumeId: premium.id }, { type: 'equip-costume', characterId: 'daichi-morimura', costumeId: premium.id });
  assert.equal(p.coins, coins - (premium.unlock.kind === 'coins' ? premium.unlock.coins : 0));
  assert.equal(characterProgress(p, 'daichi-morimura').costume, premium.id);
  assert.equal(err(applyAction(p, { type: 'buy-costume', characterId: 'daichi-morimura', costumeId: premium.id }, NOW)), 'already-owned');
  assert.equal(err(applyAction(p, { type: 'buy-costume', characterId: 'daichi-morimura', costumeId: 'nope' }, NOW)), 'unknown-costume');
  const lvl3 = { ...p, characters: { ...p.characters, 'daichi-morimura': { ...characterProgress(p, 'daichi-morimura'), level: 3 } } };
  const freeAlt = run(lvl3, { type: 'buy-costume', characterId: 'daichi-morimura', costumeId: alt.id });
  assert.equal(freeAlt.coins, lvl3.coins);
});

test('selected fighter and team are validated and saved', () => {
  let p = run(player(22, { coins: 5000 }), { type: 'collect-item', itemId: 'daichi-morimura' }, { type: 'collect-item', itemId: 'lan-qiuyue' });
  assert.equal(err(applyAction(p, { type: 'select-fighter', characterId: 'tobi-okafor' }, NOW)), 'not-owned');
  p = run(p, { type: 'select-fighter', characterId: 'lan-qiuyue' });
  assert.equal(p.playerhub.selectedFighter, 'lan-qiuyue');
  assert.equal(err(applyAction(p, { type: 'save-team', members: ['daichi-morimura', 'lan-qiuyue', 'tobi-okafor'] }, NOW)), 'invalid-team');
  p = run(p, { type: 'collect-item', itemId: 'tobi-okafor' }, { type: 'save-team', members: ['tobi-okafor', 'daichi-morimura', 'lan-qiuyue'] });
  assert.deepEqual(p.playerhub.team, ['tobi-okafor', 'daichi-morimura', 'lan-qiuyue']);
  assert.deepEqual(validateState(p), []);
});

// ---------- Saves ----------
test('v4 saves migrate to v5 and damaged PlayerHub data is repaired', () => {
  const v4 = { ...createDefaultPlayer(NOW), version: 4 } as Record<string, unknown>;
  delete v4.characters;
  delete v4.achievements;
  delete v4.playerhub;
  const m = migratePlayer(v4, NOW);
  assert.equal(m.version, SAVE_VERSION);
  assert.equal(SAVE_VERSION, 5);
  assert.deepEqual(m.characters, {});
  assert.deepEqual(m.achievements, {});
  assert.deepEqual(m.playerhub, { selectedFighter: null, team: [], lastTraining: null, championshipTier: 0 });

  const owned = { 'daichi-morimura': { acquiredAt: 1, method: 'earned' } };
  const bad = {
    ...createDefaultPlayer(NOW),
    inventory: { owned },
    characters: {
      'daichi-morimura': { level: 99, xp: -5, costume: 'ghost', costumes: ['ghost', 'daichi-morimura-premium'], trainingSessions: 2, bestCombo: 4 },
      'lan-qiuyue': { level: 3, xp: 10, costume: 'x', costumes: [], trainingSessions: 0, bestCombo: 0 },
      fake: { level: 1 },
    },
    achievements: { 'ph-first-fighter': { earnedAt: 5 }, 'not-real': { earnedAt: 1 } },
    playerhub: { selectedFighter: 'lan-qiuyue', team: ['daichi-morimura', 'daichi-morimura'], championshipTier: 99 },
  };
  const r = migratePlayer(bad, NOW);
  assert.deepEqual(Object.keys(r.characters), ['daichi-morimura'], 'unowned and unknown characters dropped');
  const d = r.characters['daichi-morimura'];
  assert.equal(d.level, MAX_CHARACTER_LEVEL);
  assert.equal(d.xp, 0);
  assert.equal(d.costume, 'daichi-morimura-classic');
  assert.deepEqual(d.costumes, ['daichi-morimura-classic', 'daichi-morimura-premium']);
  assert.deepEqual(Object.keys(r.achievements), ['ph-first-fighter']);
  assert.equal(r.playerhub.selectedFighter, null);
  assert.deepEqual(r.playerhub.team, []);
  assert.equal(r.playerhub.championshipTier, 5);
  assert.deepEqual(validateState(r), []);
});
