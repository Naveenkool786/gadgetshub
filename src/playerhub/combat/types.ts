/**
 * Combat engine types. The engine is plain TypeScript with no rendering or
 * physics library: fighters move along one lane (classic 2.5D fighting
 * layout) and hits are resolved with hitboxes at a fixed 60 steps per second,
 * so the same inputs always give the same result.
 */

export const FPS = 60;

export type CombatState =
  | 'idle'
  | 'walking'
  | 'running'
  | 'attacking'
  | 'blocking'
  | 'dodging'
  | 'hit'
  | 'knockdown'
  | 'getting-up'
  | 'special'
  | 'victory'
  | 'defeat';

/** One frame of player intent. Action buttons are "pressed this frame". */
export interface FighterInput {
  /** -1 move left, 0 none, 1 move right (screen direction). */
  move: -1 | 0 | 1;
  run: boolean;
  block: boolean;
  punch: boolean;
  kick: boolean;
  special: boolean;
  special2: boolean;
  dodge: boolean;
}

export const NO_INPUT: FighterInput = { move: 0, run: false, block: false, punch: false, kick: false, special: false, special2: false, dodge: false };

export type MoveId = 'jab' | 'cross' | 'kick' | 'special' | 'special2';

export interface MoveSpec {
  id: MoveId;
  name: string;
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  /** Reach in metres beyond the attacker's body. */
  reach: number;
  hitstun: number;
  blockstun: number;
  /** Push-back distance in metres. */
  knockback: number;
  knockdown: boolean;
  energyCost: number;
  /** Moves this one can cancel into once it connects. */
  chainsInto: MoveId[];
  /** 'buff' specials apply a guard effect instead of striking. */
  kind: 'strike' | 'projectile' | 'counter' | 'buff';
}

/** Everything the engine needs about a fighter (built from a character profile + level). */
export interface FighterSpec {
  characterId: string;
  name: string;
  maxHealth: number;
  /** Damage multiplier from strength. */
  power: number;
  /** Damage-taken multiplier from defence (lower = tougher). */
  toughness: number;
  /** Energy gain multiplier. */
  energyGain: number;
  walkSpeed: number;
  runSpeed: number;
  /** Half-width of the body in metres. */
  halfWidth: number;
  height: number;
  moves: Partial<Record<MoveId, MoveSpec>>;
}

export interface FighterStats {
  hitsLanded: number;
  damageDealt: number;
  blocks: number;
  dodges: number;
  specials: number;
  maxCombo: number;
}

export interface Fighter {
  spec: FighterSpec;
  x: number;
  facing: 1 | -1;
  health: number;
  energy: number;
  state: CombatState;
  stateFrame: number;
  /** Frames left in hit/block stun. */
  stun: number;
  /** Knock-back velocity (m/frame), decays each frame. */
  pushVel: number;
  /** Current move. `connected` = hit or blocked (enables cancels); `dodged` = avoided by a dodge. */
  move: { spec: MoveSpec; frame: number; connected: boolean; dodged: boolean } | null;
  invulnerable: number;
  dodgeCooldown: number;
  guardBuff: number;
  combo: number;
  comboTimer: number;
  stats: FighterStats;
}

export type MatchMode = 'duel' | 'training';
export type MatchPhase = 'intro' | 'fighting' | 'round-over' | 'match-over';

export type MatchEvent =
  | { type: 'hit'; attacker: 0 | 1; move: MoveId; damage: number; combo: number }
  | { type: 'blocked'; attacker: 0 | 1; move: MoveId; damage: number }
  | { type: 'dodged'; defender: 0 | 1 }
  | { type: 'knockdown'; fighter: 0 | 1 }
  | { type: 'special'; fighter: 0 | 1; move: MoveId }
  | { type: 'dummy-reset'; fighter: 0 | 1 }
  | { type: 'ko'; fighter: 0 | 1 }
  | { type: 'round-start'; round: number }
  | { type: 'round-end'; winner: 0 | 1 | 'draw'; reason: 'ko' | 'time' }
  | { type: 'match-end'; winner: 0 | 1 | 'draw' };

export interface MatchConfig {
  mode: MatchMode;
  roundSeconds: number;
  roundsToWin: number;
  /** Arena runs from -halfWidth to +halfWidth metres. */
  arenaHalfWidth: number;
  startGap: number;
}

export interface Match {
  config: MatchConfig;
  fighters: [Fighter, Fighter];
  frame: number;
  round: number;
  roundFramesLeft: number;
  roundWins: [number, number];
  phase: MatchPhase;
  phaseFrame: number;
  winner: 0 | 1 | 'draw' | null;
  /** Events produced by the most recent step. */
  events: MatchEvent[];
  /** Attempted illegal state changes (should always stay 0; checked by tests). */
  illegalTransitions: number;
}
