/**
 * Scripted practice-dummy behaviour for Training (not an AI opponent).
 * Patterns are fixed and deterministic so drills are repeatable.
 */
import { NO_INPUT, type Fighter, type FighterInput } from './types.ts';

export type DummyMode = 'stand' | 'guard' | 'spar';

export const DUMMY_MODES: { id: DummyMode; name: string; description: string }[] = [
  { id: 'stand', name: 'Stand still', description: 'Practise combos and specials on a target that never moves.' },
  { id: 'guard', name: 'Always block', description: 'Practise breaking guard and landing chip damage.' },
  { id: 'spar', name: 'Light sparring', description: 'The dummy steps in and jabs every 1.5 s: practise blocking and dodging.' },
];

export function dummyInput(mode: DummyMode, frame: number, dummy: Fighter, player: Fighter): FighterInput {
  if (mode === 'stand') return NO_INPUT;
  if (mode === 'guard') return { ...NO_INPUT, block: true };
  const dist = Math.abs(player.x - dummy.x) - dummy.spec.halfWidth - player.spec.halfWidth;
  const towards: -1 | 1 = player.x > dummy.x ? 1 : -1;
  const cycle = frame % 90;
  if (cycle === 0 && dist < 0.75) return { ...NO_INPUT, punch: true };
  if (dist > 0.5) return { ...NO_INPUT, move: towards };
  return NO_INPUT;
}
