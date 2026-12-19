import type { CombatState } from './types.ts';

export const COMBAT_STATES: CombatState[] = ['idle', 'walking', 'running', 'attacking', 'blocking', 'dodging', 'hit', 'knockdown', 'getting-up', 'special', 'victory', 'defeat'];

const MOBILE: CombatState[] = ['idle', 'walking', 'running', 'attacking', 'blocking', 'dodging', 'hit', 'knockdown', 'special', 'victory', 'defeat'];

/**
 * Which state may follow which. The engine refuses (and counts) any other
 * change, so animation and gameplay can rely on these rules.
 */
export const TRANSITIONS: Record<CombatState, CombatState[]> = {
  idle: MOBILE,
  walking: MOBILE,
  running: MOBILE,
  attacking: ['idle', 'attacking', 'special', 'hit', 'knockdown', 'victory', 'defeat'],
  blocking: ['idle', 'walking', 'running', 'blocking', 'attacking', 'dodging', 'hit', 'knockdown', 'special', 'victory', 'defeat'],
  dodging: ['idle', 'hit', 'knockdown', 'victory', 'defeat'],
  hit: ['idle', 'hit', 'knockdown', 'victory', 'defeat'],
  knockdown: ['getting-up', 'victory', 'defeat'],
  'getting-up': ['idle', 'victory', 'defeat'],
  special: ['idle', 'hit', 'knockdown', 'victory', 'defeat'],
  victory: [],
  defeat: [],
};

export function canTransition(from: CombatState, to: CombatState): boolean {
  return from === to ? TRANSITIONS[from].includes(to) || ['idle', 'walking', 'running'].includes(from) : TRANSITIONS[from].includes(to);
}

/** States in which the fighter accepts new commands. */
export function isActionable(s: CombatState): boolean {
  return s === 'idle' || s === 'walking' || s === 'running' || s === 'blocking';
}
