import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyLevelResult,
  consumeLife,
  LIFE_REFILL_COST,
  LIFE_REGEN_MS,
  livesNow,
  MAX_LIVES,
  refillLives,
  refundLife,
} from '../src/state/progression.ts';
import type { PlayerState } from '../src/state/types.ts';

const T0 = 1_000_000_000_000;

function player(over: Partial<PlayerState> = {}): PlayerState {
  return {
    version: 3,
    name: 'T',
    coins: 500,
    stars: 0,
    xp: 0,
    unlockedLevel: 1,
    levelStars: {},
    bestScores: {},
    stats: { gamesPlayed: 0, gamesWon: 0, tilesCleared: 0, bestCombo: 0, specialsMade: 0 },
    lives: MAX_LIVES,
    livesUpdatedAt: T0,
    activeWorld: 'gadgets',
    worldsAnnounced: ['gadgets'],
    createdAt: '',
    ...over,
  };
}

test('starting a level spends a life and starts the regen clock', () => {
  const p = consumeLife(player(), T0 + 5000)!;
  assert.equal(p.lives, MAX_LIVES - 1);
  assert.equal(p.livesUpdatedAt, T0 + 5000);
  assert.deepEqual(livesNow(p, T0 + 5000), { lives: 4, nextInMs: LIFE_REGEN_MS });
});

test('lives regenerate one per interval and cap at max', () => {
  const p = player({ lives: 1, livesUpdatedAt: T0 });
  assert.equal(livesNow(p, T0 + LIFE_REGEN_MS * 2 + 10).lives, 3);
  assert.equal(livesNow(p, T0 + LIFE_REGEN_MS * 99).lives, MAX_LIVES);
  assert.equal(livesNow(p, T0 + LIFE_REGEN_MS * 99).nextInMs, null);
});

test('no lives means the level cannot start', () => {
  assert.equal(consumeLife(player({ lives: 0, livesUpdatedAt: T0 }), T0 + 1000), null);
  assert.ok(consumeLife(player({ lives: 0, livesUpdatedAt: T0 }), T0 + LIFE_REGEN_MS));
});

test('regen clock keeps partial progress when a life is spent mid-countdown', () => {
  let p = player({ lives: 3, livesUpdatedAt: T0 });
  p = consumeLife(p, T0 + LIFE_REGEN_MS / 2)!;
  assert.equal(p.lives, 2);
  assert.equal(livesNow(p, T0 + LIFE_REGEN_MS).lives, 3, 'first life still arrives on schedule');
});

test('winning refunds the life; losing does not', () => {
  const started = consumeLife(player(), T0)!;
  const win = applyLevelResult(started, { levelId: 1, score: 2000, won: true, rating: 2, tilesCleared: 50, bestCombo: 3, specialsMade: 2 }, T0 + 1000);
  assert.equal(win.next.lives, MAX_LIVES);
  assert.equal(win.next.unlockedLevel, 2);
  assert.equal(win.next.stats.specialsMade, 2);
  const lose = applyLevelResult(started, { levelId: 1, score: 100, won: false, rating: 0, tilesCleared: 5, bestCombo: 1, specialsMade: 0 }, T0 + 1000);
  assert.equal(lose.next.lives, MAX_LIVES - 1);
  assert.equal(lose.next.unlockedLevel, 1);
});

test('refund never exceeds max; refill costs coins', () => {
  assert.equal(refundLife(player(), T0).lives, MAX_LIVES);
  const empty = player({ lives: 0, livesUpdatedAt: T0 });
  const filled = refillLives(empty, T0)!;
  assert.equal(filled.lives, MAX_LIVES);
  assert.equal(filled.coins, 500 - LIFE_REFILL_COST);
  assert.equal(refillLives(player({ lives: 0, coins: 10 }), T0), null, 'not enough coins');
  assert.equal(refillLives(player(), T0), null, 'already full');
});
