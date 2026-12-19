/**
 * Turns a character profile + level into engine numbers. All tuning that
 * links stats to frames and damage lives here.
 */
import { getStyle } from '../characters/roster.ts';
import type { Build, CharacterProfile, SpecialAbility } from '../characters/types.ts';
import { availableSpecials, statsAt } from '../progression.ts';
import type { FighterSpec, MoveId, MoveSpec } from './types.ts';

const HALF_WIDTH: Record<Build, number> = { lean: 0.27, athletic: 0.3, muscular: 0.33, powerhouse: 0.38 };

function scaleFrames(n: number, speedFactor: number): number {
  return Math.max(2, Math.round(n * speedFactor));
}

function specialMove(id: MoveId, s: SpecialAbility, power: number, speedFactor: number): MoveSpec {
  const fast = s.kind === 'counter';
  return {
    id,
    name: s.name,
    startup: scaleFrames(fast ? 5 : s.kind === 'projectile' ? 14 : 12, speedFactor),
    active: s.kind === 'projectile' ? 8 : 5,
    recovery: scaleFrames(s.kind === 'buff' ? 14 : 22, speedFactor),
    damage: Math.round(s.power * power),
    reach: s.reach,
    hitstun: 28,
    blockstun: 16,
    knockback: s.knockdown ? 1.2 : 0.8,
    knockdown: s.knockdown,
    energyCost: s.energyCost,
    chainsInto: [],
    kind: s.kind,
  };
}

export function buildFighterSpec(profile: CharacterProfile, level = 1): FighterSpec {
  const stats = statsAt(profile, level);
  const style = getStyle(profile.style)!;
  const power = 0.6 + stats.strength / 125;
  const speedFactor = 1.15 - stats.speed / 400;
  const reach = style.reach * profile.appearance.proportions.limbs;
  const base = (id: MoveId, name: string, startup: number, active: number, recovery: number, damage: number, r: number, hitstun: number, blockstun: number, knockback: number, chainsInto: MoveId[]): MoveSpec => ({
    id,
    name,
    startup: scaleFrames(startup, speedFactor),
    active,
    recovery: scaleFrames(recovery, speedFactor),
    damage: Math.round(damage * power),
    reach: r * reach,
    hitstun,
    blockstun,
    knockback,
    knockdown: false,
    energyCost: 0,
    chainsInto,
    kind: 'strike',
  });

  const specials = availableSpecials(profile, level);
  const moves: FighterSpec['moves'] = {
    jab: base('jab', style.moves.jab, 5, 3, 8, 30, 0.7, 16, 8, 0.2, ['cross', 'kick', 'special', 'special2']),
    cross: base('cross', style.moves.cross, 7, 3, 12, 45, 0.8, 18, 10, 0.35, ['kick', 'special', 'special2']),
    kick: base('kick', style.moves.kick, 10, 4, 16, 60, 1.0, 20, 12, 0.55, ['special', 'special2']),
  };
  if (specials[0]) moves.special = specialMove('special', specials[0], power, speedFactor);
  if (specials[1]) moves.special2 = specialMove('special2', specials[1], power, speedFactor);

  const walk = 1.2 + stats.speed * 0.02;
  return {
    characterId: profile.id,
    name: profile.name,
    maxHealth: stats.health,
    power,
    toughness: 1 - stats.defence / 250,
    energyGain: 0.6 + stats.energy / 125,
    walkSpeed: walk,
    runSpeed: walk * 1.8,
    halfWidth: HALF_WIDTH[profile.appearance.build],
    height: profile.appearance.heightCm / 100,
    moves,
  };
}

/** A neutral practice dummy (never used as a collectible character). */
export function dummySpec(): FighterSpec {
  return {
    characterId: 'practice-dummy',
    name: 'Practice Dummy',
    maxHealth: 1000,
    power: 0.8,
    toughness: 1,
    energyGain: 0,
    walkSpeed: 1.5,
    runSpeed: 2.5,
    halfWidth: 0.32,
    height: 1.8,
    moves: {
      jab: { id: 'jab', name: 'Pad Jab', startup: 8, active: 3, recovery: 14, damage: 20, reach: 0.7, hitstun: 14, blockstun: 8, knockback: 0.2, knockdown: false, energyCost: 0, chainsInto: [], kind: 'strike' },
    },
  };
}
