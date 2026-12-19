/**
 * Team Battle architecture: three fighters per team (one active, two in
 * reserve), individual health, switching with a cooldown, automatic tag-in
 * after a knockout, a shared team meter for assists, team abilities from
 * the team's make-up, and victory conditions. Pure TypeScript — the future
 * Team Battle arena drives these functions with the duel combat engine.
 */
import { getCharacter } from '../characters/roster.ts';
import type { DivisionId } from '../characters/types.ts';

export const TEAM_SIZE = 3;
/** Frames (60 fps) before the same team may switch again. */
export const SWITCH_COOLDOWN = 120;
export const TEAM_METER_MAX = 100;
/** Reserve fighters recover this much health per second while tagged out. */
export const RESERVE_RECOVERY_PER_SEC = 4;

export interface TeamAbility {
  id: string;
  name: string;
  description: string;
  effect: { damage?: number; energyGain?: number; defence?: number; meterGain?: number };
}

/** Validate a team against the player's owned characters. */
export function validateTeam(members: string[], owned: Record<string, unknown>): string[] {
  const errors: string[] = [];
  if (members.length !== TEAM_SIZE) errors.push(`A team needs exactly ${TEAM_SIZE} fighters.`);
  if (new Set(members).size !== members.length) errors.push('Each fighter can only appear once.');
  for (const id of members) {
    if (!getCharacter(id)) errors.push(`Unknown fighter: ${id}.`);
    else if (owned[id] === undefined) errors.push(`You don't own ${getCharacter(id)!.name}.`);
  }
  return errors;
}

/** Team ability from the divisions of the three members. */
export function teamAbility(members: string[]): TeamAbility {
  const divisions = members.map((id) => getCharacter(id)?.division).filter((d): d is DivisionId => !!d);
  const unique = new Set(divisions);
  const has = (d: DivisionId) => unique.has(d);
  if (divisions.length === TEAM_SIZE && unique.size === 1) {
    return { id: 'division-unity', name: 'Division Unity', description: 'All three share a division: +10% damage.', effect: { damage: 0.1 } };
  }
  if (has('superheroes') && (has('sci-fi') || has('fantasy'))) {
    return { id: 'hero-alliance', name: 'Hero Alliance', description: 'Heroes fighting together: team meter fills 25% faster.', effect: { meterGain: 0.25 } };
  }
  if (has('martial-arts') && has('sports')) {
    return { id: 'fight-camp', name: 'Fight Camp', description: 'Ring and dojo discipline: +8% defence.', effect: { defence: 0.08 } };
  }
  if (unique.size === TEAM_SIZE) {
    return { id: 'versatility', name: 'Versatility', description: 'Three different divisions: +15% energy gain.', effect: { energyGain: 0.15 } };
  }
  return { id: 'teamwork', name: 'Teamwork', description: 'Standard tag-team support: +5% energy gain.', effect: { energyGain: 0.05 } };
}

export interface TeamMemberRuntime {
  characterId: string;
  health: number;
  maxHealth: number;
  ko: boolean;
}

export interface TeamRuntime {
  members: TeamMemberRuntime[];
  active: number;
  switchCooldown: number;
  meter: number;
  ability: TeamAbility;
}

export interface TeamBattleState {
  teams: [TeamRuntime, TeamRuntime];
  framesLeft: number;
  winner: 0 | 1 | 'draw' | null;
}

export function createTeam(members: string[], maxHealth: (id: string) => number): TeamRuntime {
  return {
    members: members.map((id) => ({ characterId: id, health: maxHealth(id), maxHealth: maxHealth(id), ko: false })),
    active: 0,
    switchCooldown: 0,
    meter: 0,
    ability: teamAbility(members),
  };
}

export function createTeamBattle(a: string[], b: string[], maxHealth: (id: string) => number, seconds = 120): TeamBattleState {
  return { teams: [createTeam(a, maxHealth), createTeam(b, maxHealth)], framesLeft: seconds * 60, winner: null };
}

const clone = (s: TeamBattleState): TeamBattleState => ({
  ...s,
  teams: s.teams.map((t) => ({ ...t, members: t.members.map((m) => ({ ...m })) })) as [TeamRuntime, TeamRuntime],
});

/** Can `side` tag in reserve `to` right now? */
export function canSwitch(s: TeamBattleState, side: 0 | 1, to: number): boolean {
  const t = s.teams[side];
  return s.winner === null && t.switchCooldown === 0 && to !== t.active && to >= 0 && to < t.members.length && !t.members[to].ko;
}

export function switchActive(s: TeamBattleState, side: 0 | 1, to: number): TeamBattleState {
  if (!canSwitch(s, side, to)) return s;
  const next = clone(s);
  next.teams[side].active = to;
  next.teams[side].switchCooldown = SWITCH_COOLDOWN;
  return next;
}

/** Damage the active fighter; on KO the next fighter standing tags in automatically. */
export function damageActive(s: TeamBattleState, side: 0 | 1, amount: number): TeamBattleState {
  if (s.winner !== null || amount <= 0) return s;
  const next = clone(s);
  const t = next.teams[side];
  const m = t.members[t.active];
  m.health = Math.max(0, m.health - amount);
  // Taking damage builds the meter (comeback mechanic).
  t.meter = Math.min(TEAM_METER_MAX, t.meter + amount * 0.05 * (1 + (t.ability.effect.meterGain ?? 0)));
  if (m.health === 0) {
    m.ko = true;
    const replacement = t.members.findIndex((x) => !x.ko);
    if (replacement >= 0) {
      t.active = replacement;
      t.switchCooldown = 0;
    }
  }
  return resolveWinner(next);
}

/** Spend a full meter on an assist attack from a reserve fighter. */
export function canAssist(s: TeamBattleState, side: 0 | 1): boolean {
  const t = s.teams[side];
  return s.winner === null && t.meter >= TEAM_METER_MAX && t.members.some((m, i) => i !== t.active && !m.ko);
}

export function useAssist(s: TeamBattleState, side: 0 | 1): TeamBattleState {
  if (!canAssist(s, side)) return s;
  const next = clone(s);
  next.teams[side].meter = 0;
  return next;
}

/** Advance one frame: cooldowns, reserve recovery, timer. */
export function tickTeamBattle(s: TeamBattleState): TeamBattleState {
  if (s.winner !== null) return s;
  const next = clone(s);
  for (const t of next.teams) {
    t.switchCooldown = Math.max(0, t.switchCooldown - 1);
    t.members.forEach((m, i) => {
      if (i !== t.active && !m.ko) m.health = Math.min(m.maxHealth, m.health + RESERVE_RECOVERY_PER_SEC / 60);
    });
  }
  next.framesLeft = Math.max(0, next.framesLeft - 1);
  return resolveWinner(next);
}

export function teamDefeated(t: TeamRuntime): boolean {
  return t.members.every((m) => m.ko);
}

export function teamHealthRatio(t: TeamRuntime): number {
  const max = t.members.reduce((n, m) => n + m.maxHealth, 0);
  return max ? t.members.reduce((n, m) => n + m.health, 0) / max : 0;
}

/** Victory: the other team is all knocked out, or the higher health share at time-out. */
export function resolveWinner(s: TeamBattleState): TeamBattleState {
  const [a, b] = s.teams;
  const aDown = teamDefeated(a);
  const bDown = teamDefeated(b);
  let winner: TeamBattleState['winner'] = null;
  if (aDown && bDown) winner = 'draw';
  else if (bDown) winner = 0;
  else if (aDown) winner = 1;
  else if (s.framesLeft === 0) {
    const ra = teamHealthRatio(a);
    const rb = teamHealthRatio(b);
    winner = Math.abs(ra - rb) < 1e-9 ? 'draw' : ra > rb ? 0 : 1;
  }
  return winner === s.winner ? s : { ...s, winner };
}
