import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Board, RAINBOW_TYPE, type ClearStep, type Step } from '../src/game/logic/Board.ts';
import { LevelSession } from '../src/game/logic/LevelSession.ts';
import { starsFor } from '../src/game/logic/scoring.ts';
import { LEVELS, type LevelConfig } from '../src/data/levels.ts';

/** Deterministic RNG so failures are reproducible. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** A 6×6 board with no matches: pattern of 4 colours that never lines up 3. */
const BASE6 = [
  [0, 1, 2, 3, 0, 1],
  [2, 3, 0, 1, 2, 3],
  [0, 1, 2, 3, 0, 1],
  [2, 3, 0, 1, 2, 3],
  [0, 1, 2, 3, 0, 1],
  [2, 3, 0, 1, 2, 3],
];

function board(types = BASE6, wraps?: number[][]) {
  const b = new Board({ rows: types.length, cols: types[0].length, colors: 4, rng: seeded(7), wraps });
  b.loadTypes(types.map((r) => [...r]));
  return b;
}

const clears = (steps: Step[]) => steps.filter((s): s is ClearStep => s.kind === 'clear');

test('new boards start with no matches and a valid move', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const b = new Board({ rows: 8, cols: 8, colors: 6, rng: seeded(seed) });
    assert.equal(b.findMatches().length, 0);
    assert.ok(b.hasPossibleMove());
  }
});

test('invalid swaps are rejected without changing the board', () => {
  const b = board();
  const before = b.types();
  assert.equal(b.playSwap({ r: 0, c: 0 }, { r: 0, c: 1 }), null);
  assert.equal(b.playSwap({ r: 0, c: 0 }, { r: 2, c: 2 }), null, 'not adjacent');
  assert.deepEqual(b.types(), before);
});

test('a simple 3-match clears 3 tiles and refills the board', () => {
  const t = BASE6.map((r) => [...r]);
  t[0] = [0, 0, 2, 3, 2, 1]; // two 0s, a 0 below col 2 completes the line
  t[1] = [2, 3, 0, 1, 0, 3];
  const b = board(t);
  const steps = b.playSwap({ r: 1, c: 2 }, { r: 0, c: 2 })!;
  assert.ok(steps);
  const first = clears(steps)[0];
  assert.equal(first.cleared.length, 3);
  assert.equal(first.upgraded.length, 0);
  assert.ok(b.types().flat().every((x) => x >= 0), 'board is full after the move');
  assert.equal(b.findMatches().length, 0, 'board is settled');
});

test('match 4 in a row creates a horizontal Line Blaster at the swapped cell', () => {
  const t = BASE6.map((r) => [...r]);
  t[0] = [0, 0, 2, 0, 3, 1];
  t[1] = [2, 3, 0, 1, 2, 3];
  const b = board(t);
  const steps = b.playSwap({ r: 1, c: 2 }, { r: 0, c: 2 })!;
  const first = clears(steps)[0];
  assert.equal(first.cleared.length, 3);
  assert.equal(first.upgraded.length, 1);
  assert.equal(first.upgraded[0].tile.special, 'lineH');
  assert.deepEqual(first.upgraded[0].cell, { r: 0, c: 2 });
});

test('match 5 creates a Power Core', () => {
  const t = BASE6.map((r) => [...r]);
  t[0] = [0, 0, 2, 0, 0, 1];
  t[1] = [2, 3, 0, 1, 2, 3];
  const b = board(t);
  const first = clears(b.playSwap({ r: 1, c: 2 }, { r: 0, c: 2 })!)[0];
  assert.equal(first.upgraded[0].tile.special, 'rainbow');
  assert.equal(first.upgraded[0].tile.type, RAINBOW_TYPE);
});

test('L shape creates a Bomb', () => {
  const t = [
    [1, 2, 0, 3, 1, 2],
    [3, 1, 0, 2, 3, 1],
    [0, 0, 3, 1, 2, 3],
    [2, 3, 1, 2, 3, 1],
    [1, 2, 3, 1, 2, 3],
    [3, 1, 2, 3, 1, 2],
  ];
  // Column 2 rows 0–1 and row 2 cols 0–1 are colour 0; moving a 0 into (2,2) forms an L.
  t[3][2] = 0;
  const b = board(t);
  const first = clears(b.playSwap({ r: 3, c: 2 }, { r: 2, c: 2 })!)[0];
  assert.equal(first.upgraded.length, 1);
  assert.equal(first.upgraded[0].tile.special, 'bomb');
  assert.equal(first.cleared.length, 4);
});

test('Line Blaster clears its whole row when matched', () => {
  const t = BASE6.map((r) => [...r]);
  t[0] = [0, 0, 2, 3, 2, 1];
  t[1] = [2, 3, 0, 1, 0, 3];
  const b = board(t);
  b.setSpecial({ r: 0, c: 0 }, 'lineH');
  const first = clears(b.playSwap({ r: 1, c: 2 }, { r: 0, c: 2 })!)[0];
  assert.ok(first.effects.some((e) => e.kind === 'row' && e.r === 0));
  assert.equal(first.cleared.length, 6, 'whole 6-wide row');
  assert.equal(first.specialsTriggered, 1);
});

test('two Line Blasters swapped together blast a cross', () => {
  const b = board();
  b.setSpecial({ r: 2, c: 2 }, 'lineH');
  b.setSpecial({ r: 2, c: 3 }, 'lineV');
  const first = clears(b.playSwap({ r: 2, c: 2 }, { r: 2, c: 3 })!)[0];
  assert.equal(first.cleared.length, 11, 'row 2 + column 2 (6 + 6 - 1 overlap)');
});

test('Power Core swapped with a tile clears that colour', () => {
  const b = board();
  b.setSpecial({ r: 0, c: 0 }, 'rainbow');
  const colour = b.get(0, 1)!.type; // 1
  const count = BASE6.flat().filter((x) => x === colour).length;
  const first = clears(b.playSwap({ r: 0, c: 0 }, { r: 0, c: 1 })!)[0];
  assert.equal(first.cleared.filter((p) => p.tile.type === colour).length, count);
  assert.ok(first.effects.some((e) => e.kind === 'color'));
});

test('two Power Cores clear the whole board', () => {
  const b = board();
  b.setSpecial({ r: 0, c: 0 }, 'rainbow');
  b.setSpecial({ r: 0, c: 1 }, 'rainbow');
  const first = clears(b.playSwap({ r: 0, c: 0 }, { r: 0, c: 1 })!)[0];
  assert.equal(first.cleared.length, 36);
});

test('bubble wrap loses a layer when its tile is cleared', () => {
  const t = BASE6.map((r) => [...r]);
  t[0] = [0, 0, 2, 3, 2, 1];
  t[1] = [2, 3, 0, 1, 0, 3];
  const wraps = Array.from({ length: 6 }, () => Array(6).fill(0));
  wraps[0][0] = 2;
  const b = board(t, wraps);
  const first = clears(b.playSwap({ r: 1, c: 2 }, { r: 0, c: 2 })!)[0];
  assert.deepEqual(first.wrapsHit, [{ cell: { r: 0, c: 0 }, remaining: 1 }]);
  assert.equal(b.wrapAt(0, 0), 1);
});

test('tile ids stay unique and match the board after many moves', () => {
  const b = new Board({ rows: 8, cols: 8, colors: 5, rng: seeded(3) });
  for (let i = 0; i < 60; i++) {
    const mv = b.findPossibleMove();
    assert.ok(mv);
    assert.ok(b.playSwap(mv[0], mv[1]));
    const ids = b.allTiles().map((p) => p.tile.id);
    assert.equal(new Set(ids).size, 64);
    assert.equal(b.findMatches().length, 0);
  }
});

test('shuffle keeps the same tiles and leaves a playable board', () => {
  const b = new Board({ rows: 8, cols: 8, colors: 6, rng: seeded(9) });
  const before = b.allTiles().map((p) => p.tile.id).sort();
  const step = b.shuffle();
  assert.deepEqual(step.tiles.map((p) => p.tile.id).sort(), before);
  assert.equal(b.findMatches().length, 0);
  assert.ok(b.hasPossibleMove());
});

test('session: moves, goals, win and Sale Rush bonus', () => {
  const level: LevelConfig = { id: 99, rows: 8, cols: 8, colors: 5, moves: 30, goals: [{ kind: 'score', target: 300 }], starScore: 300 };
  const s = new LevelSession(level, seeded(5));
  while (!s.finished) {
    const mv = s.board.findPossibleMove()!;
    assert.ok(s.trySwap(mv[0], mv[1]));
  }
  assert.ok(s.goalsMet, 'easy target reached');
  assert.ok(s.movesLeft > 0);
  const before = s.score;
  const bonus = s.playBonus();
  assert.ok(bonus.length > 0);
  assert.equal(s.movesLeft, 0);
  assert.ok(s.score > before);
  const r = s.result();
  assert.equal(r.won, true);
  assert.ok(r.rating >= 1);
});

test('session: wrap goal progress is reported per step', () => {
  const level = LEVELS.find((l) => l.wraps)!;
  const s = new LevelSession(level, seeded(11));
  const mv = s.board.findPossibleMove()!;
  const played = s.trySwap(mv[0], mv[1])!;
  const wrapGoal = (i: number) => played[i].snapshot.goals.find((g) => g.goal.kind === 'wrap')!;
  for (let i = 1; i < played.length; i++) assert.ok(wrapGoal(i).current >= wrapGoal(i - 1).current);
});

test('all 30 levels are well formed', () => {
  assert.equal(LEVELS.length, 30);
  for (const l of LEVELS) {
    assert.ok(l.goals.length >= 1);
    assert.ok(l.moves > 0 && l.starScore > 0);
    if (l.goals.some((g) => g.kind === 'wrap')) assert.ok(l.wraps, `level ${l.id} wrap goal needs a layout`);
    for (const g of l.goals) if (g.kind === 'collect') assert.ok(g.tileType < l.colors, `level ${l.id} collects a missing colour`);
  }
});

test('star rating', () => {
  assert.equal(starsFor(999, 1000), 0);
  assert.equal(starsFor(1000, 1000), 1);
  assert.equal(starsFor(1700, 1000), 3);
});
