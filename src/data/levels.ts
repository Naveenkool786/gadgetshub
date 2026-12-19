/**
 * Level definitions. Each level has goals, a move limit and a star score.
 * Move counts and star scores come from `npm run tune`: a "casual player"
 * bot plays each level hundreds of times and moves are set so its win rate
 * falls smoothly from ~93% (level 1) to ~43% (level 30). See README.
 *
 * Note: imports use explicit `.ts` extensions so this file also runs under
 * Node's built-in TypeScript support for tests and simulations.
 */
import type { Goal } from '../game/logic/goals.ts';

export interface LevelConfig {
  id: number;
  rows: number;
  cols: number;
  colors: number;
  moves: number;
  goals: Goal[];
  /** Score for 1 star (2 and 3 stars at 1.35× and 1.7×). Winning always gives ≥1 star. */
  starScore: number;
  /** Optional bubble-wrap layout name from WRAP_LAYOUTS. */
  wraps?: WrapLayout;
}

/** 8×8 bubble-wrap layouts: '.' none, '1' one layer, '2' two layers. */
export const WRAP_LAYOUTS = {
  center: ['........', '........', '..1111..', '..1111..', '..1111..', '..1111..', '........', '........'],
  stripes: ['........', '........', '11111111', '........', '........', '11111111', '........', '........'],
  ring: ['........', '.111111.', '.1....1.', '.1....1.', '.1....1.', '.1....1.', '.111111.', '........'],
  pillars: ['........', '.1....1.', '.1....1.', '.1....1.', '.1....1.', '.1....1.', '.1....1.', '........'],
  cross: ['...11...', '...11...', '...11...', '11122111', '11122111', '...11...', '...11...', '...11...'],
  checker: ['........', '.1.1.1..', '..1.1.1.', '.1.1.1..', '..1.1.1.', '.1.1.1..', '..1.1.1.', '........'],
  core: ['........', '.111111.', '.122221.', '.12..21.', '.12..21.', '.122221.', '.111111.', '........'],
  diamond: ['...11...', '..1111..', '.111111.', '11122111', '11122111', '.111111.', '..1111..', '...11...'],
  band: ['........', '........', '11111111', '11222211', '11222211', '11111111', '........', '........'],
} as const;

export type WrapLayout = keyof typeof WRAP_LAYOUTS;

export function parseWraps(level: Pick<LevelConfig, 'rows' | 'cols' | 'wraps'>): number[][] {
  const empty = () => Array.from({ length: level.rows }, () => Array<number>(level.cols).fill(0));
  if (!level.wraps) return empty();
  return WRAP_LAYOUTS[level.wraps].map((row) => [...row].map((ch) => (ch === '.' ? 0 : Number(ch))));
}

export function wrapCount(level: Pick<LevelConfig, 'rows' | 'cols' | 'wraps'>): number {
  return parseWraps(level).flat().reduce((s, n) => s + n, 0);
}

// Tile types: 0 phone, 1 laptop, 2 headphones, 3 watch, 4 TV, 5 camera.
const score = (target: number): Goal => ({ kind: 'score', target });
const collect = (tileType: number, count: number): Goal => ({ kind: 'collect', tileType, count });
const wrap: Goal = { kind: 'wrap' };

type Def = [colors: number, moves: number, starScore: number, goals: Goal[], wraps?: WrapLayout];

/* prettier-ignore */
const DEFS: Def[] = [
  /*  1 */ [5, 15, 1500, [score(1500)]],
  /*  2 */ [5, 15, 2400, [collect(0, 15)]],
  /*  3 */ [5, 16, 2000, [score(2000)]],
  /*  4 */ [5, 17, 2950, [wrap], 'center'],
  /*  5 */ [5, 15, 2650, [collect(1, 18), collect(3, 18)]],
  /*  6 */ [5, 27, 4350, [wrap], 'stripes'],
  /*  7 */ [5, 16, 2600, [score(2600)]],
  /*  8 */ [5, 24, 4050, [wrap, collect(2, 15)], 'pillars'],
  /*  9 */ [5, 22, 4000, [wrap], 'checker'],
  /* 10 */ [5, 29, 5350, [wrap], 'cross'],
  /* 11 */ [6, 18, 2000, [collect(4, 16)]],
  /* 12 */ [6, 19, 1800, [score(1800)]],
  /* 13 */ [6, 20, 2200, [wrap], 'center'],
  /* 14 */ [6, 19, 2150, [collect(0, 16), collect(5, 16)]],
  /* 15 */ [6, 33, 3250, [wrap], 'ring'],
  /* 16 */ [6, 36, 3500, [wrap, collect(1, 14)], 'stripes'],
  /* 17 */ [6, 21, 2100, [score(2100)]],
  /* 18 */ [6, 33, 3400, [wrap], 'core'],
  /* 19 */ [6, 22, 2450, [collect(2, 20), collect(3, 20)]],
  /* 20 */ [6, 38, 3950, [wrap], 'diamond'],
  /* 21 */ [6, 26, 2900, [wrap, collect(4, 16)], 'checker'],
  /* 22 */ [6, 21, 2400, [score(2400)]],
  /* 23 */ [6, 22, 2400, [wrap], 'pillars'],
  /* 24 */ [6, 22, 2600, [collect(0, 22), collect(1, 22)]],
  /* 25 */ [6, 34, 3550, [wrap, collect(5, 18)], 'cross'],
  /* 26 */ [6, 33, 3550, [wrap], 'band'],
  /* 27 */ [6, 23, 2700, [score(2700)]],
  /* 28 */ [6, 30, 3400, [wrap, collect(2, 20)], 'core'],
  /* 29 */ [6, 24, 2950, [collect(3, 24), collect(4, 24), collect(5, 24)]],
  /* 30 */ [6, 33, 3550, [wrap], 'diamond'],
];

export const LEVELS: LevelConfig[] = DEFS.map(([colors, moves, starScore, goals, wraps], i) => ({
  id: i + 1,
  rows: 8,
  cols: 8,
  colors,
  moves,
  goals,
  starScore,
  wraps,
}));

export const TOTAL_LEVELS = LEVELS.length;

export function getLevel(id: number): LevelConfig {
  return LEVELS[Math.min(Math.max(1, id), TOTAL_LEVELS) - 1];
}
