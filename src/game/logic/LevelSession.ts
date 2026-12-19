import type { LevelConfig } from '../../data/levels.ts';
import { parseWraps } from '../../data/levels.ts';
import { Board, RAINBOW_TYPE, type Cell, type Rng, type Step } from './Board.ts';
import type { GoalProgress } from './goals.ts';
import { starsFor } from './scoring.ts';

export interface SessionSnapshot {
  score: number;
  movesLeft: number;
  goals: GoalProgress[];
  chain: number;
}

/** A step plus the session stats right after it, so the HUD can update in sync with animation. */
export interface PlayedStep {
  step: Step;
  snapshot: SessionSnapshot;
}

export interface SessionResult {
  won: boolean;
  score: number;
  rating: number;
  tilesCleared: number;
  bestCombo: number;
  specialsMade: number;
}

/** Maximum leftover moves converted in the Sale Rush bonus. */
export const MAX_BONUS_MOVES = 15;

/**
 * One attempt at one level: wraps a Board with moves, score and goals.
 * Pure TypeScript, so the same rules run in the game, tests and simulations.
 */
export class LevelSession {
  readonly board: Board;
  readonly level: LevelConfig;
  readonly wrapTotal: number;
  score = 0;
  movesLeft: number;
  tilesCleared = 0;
  bestCombo = 0;
  specialsMade = 0;
  private collected: number[] = [0, 0, 0, 0, 0, 0];

  constructor(level: LevelConfig, rng?: Rng) {
    this.level = level;
    this.movesLeft = level.moves;
    this.board = new Board({ rows: level.rows, cols: level.cols, colors: level.colors, rng, wraps: parseWraps(level) });
    this.wrapTotal = this.board.wrapsRemaining();
  }

  goalProgress(): GoalProgress[] {
    return this.level.goals.map((goal) => {
      switch (goal.kind) {
        case 'score':
          return { goal, current: this.score, target: goal.target, done: this.score >= goal.target };
        case 'collect': {
          const current = Math.min(goal.count, this.collected[goal.tileType] ?? 0);
          return { goal, current, target: goal.count, done: current >= goal.count };
        }
        case 'wrap': {
          const current = this.wrapTotal - this.board.wrapsRemaining();
          return { goal, current, target: this.wrapTotal, done: current >= this.wrapTotal };
        }
      }
    });
  }

  get goalsMet(): boolean {
    return this.goalProgress().every((g) => g.done);
  }

  get finished(): boolean {
    return this.goalsMet || this.movesLeft <= 0;
  }

  snapshot(chain = 1): SessionSnapshot {
    return { score: this.score, movesLeft: this.movesLeft, goals: this.goalProgress(), chain };
  }

  /** Attempt a swap. Null means the swap was rejected and nothing changed. */
  trySwap(a: Cell, b: Cell): PlayedStep[] | null {
    if (this.finished) return null;
    const steps = this.board.playSwap(a, b);
    if (!steps) return null;
    this.movesLeft--;
    return this.commit(steps);
  }

  /** Sale Rush: leftover moves become Line Blasters once all goals are met. */
  playBonus(): PlayedStep[] {
    if (!this.goalsMet || this.movesLeft <= 0) return [];
    const n = Math.min(this.movesLeft, MAX_BONUS_MOVES);
    this.movesLeft = 0;
    return this.commit(this.board.bonusRound(n));
  }

  result(): SessionResult {
    const won = this.goalsMet;
    return {
      won,
      score: this.score,
      rating: won ? Math.max(1, starsFor(this.score, this.level.starScore)) : 0,
      tilesCleared: this.tilesCleared,
      bestCombo: this.bestCombo,
      specialsMade: this.specialsMade,
    };
  }

  private commit(steps: Step[]): PlayedStep[] {
    // Snapshots are built progressively; wrap progress reads the (already final)
    // board, which is fine because wraps never come back.
    let wrapsHitSoFar = 0;
    const wrapsAtStart = this.board.wrapsRemaining() + steps.reduce((n, s) => n + (s.kind === 'clear' ? s.wrapsHit.length : 0), 0);
    return steps.map((step) => {
      let chain = 1;
      if (step.kind === 'clear') {
        chain = step.chain;
        this.score += step.points;
        this.tilesCleared += step.cleared.length;
        this.bestCombo = Math.max(this.bestCombo, step.chain);
        this.specialsMade += step.upgraded.length;
        for (const { tile } of step.cleared) if (tile.type !== RAINBOW_TYPE && tile.type < this.collected.length) this.collected[tile.type]++;
        wrapsHitSoFar += step.wrapsHit.length;
      }
      const snap = this.snapshot(chain);
      // Correct wrap progress for the point in time of this step.
      const wrapDone = this.wrapTotal - (wrapsAtStart - wrapsHitSoFar);
      snap.goals = snap.goals.map((g) => (g.goal.kind === 'wrap' ? { ...g, current: wrapDone, done: wrapDone >= g.target } : g));
      return { step, snapshot: snap };
    });
  }
}
