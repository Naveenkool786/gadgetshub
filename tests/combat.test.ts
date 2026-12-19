import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS, getCharacter } from '../src/playerhub/characters/roster.ts';
import { dummyInput } from '../src/playerhub/combat/dummy.ts';
import { COMBO_WINDOW, createMatch, DODGE_FRAMES, GETUP_FRAMES, INTRO_FRAMES, KNOCKDOWN_FRAMES, ROUND_OVER_FRAMES, stepMatch } from '../src/playerhub/combat/engine.ts';
import { buildFighterSpec, dummySpec } from '../src/playerhub/combat/fighterSpec.ts';
import { canTransition, COMBAT_STATES, TRANSITIONS } from '../src/playerhub/combat/stateMachine.ts';
import { FPS, NO_INPUT, type FighterInput, type Match } from '../src/playerhub/combat/types.ts';
import { canAssist, canSwitch, createTeamBattle, damageActive, SWITCH_COOLDOWN, switchActive, TEAM_METER_MAX, teamAbility, tickTeamBattle, useAssist, validateTeam } from '../src/playerhub/team/team.ts';

const daichi = () => buildFighterSpec(getCharacter('daichi-morimura')!, 1);
const bram = () => buildFighterSpec(getCharacter('bram-halvorsen')!, 1);
const press = (k: keyof FighterInput): FighterInput => ({ ...NO_INPUT, [k]: true });

/** Training match with the two fighters standing close enough to hit. */
function closeTraining(gap = 0.9): Match {
  return createMatch(daichi(), dummySpec(), { mode: 'training', startGap: gap });
}

function run(m: Match, frames: number, a: (f: number) => FighterInput = () => NO_INPUT, b: (f: number) => FighterInput = () => NO_INPUT) {
  const events = [];
  for (let i = 0; i < frames; i++) {
    stepMatch(m, a(m.frame), b(m.frame));
    events.push(...m.events);
  }
  return events;
}

// ---------- State machine ----------
test('state machine covers all 12 states and terminal states have no exits', () => {
  assert.equal(COMBAT_STATES.length, 12);
  for (const s of COMBAT_STATES) assert.ok(TRANSITIONS[s], `missing transitions for ${s}`);
  assert.deepEqual(TRANSITIONS.victory, []);
  assert.deepEqual(TRANSITIONS.defeat, []);
  assert.equal(canTransition('knockdown', 'attacking'), false, 'cannot attack while knocked down');
  assert.equal(canTransition('knockdown', 'getting-up'), true);
  assert.equal(canTransition('dodging', 'attacking'), false, 'dodges cannot be cancelled into attacks');
  assert.equal(canTransition('hit', 'blocking'), false, 'cannot block while in hit-stun');
});

// ---------- Movement ----------
test('walking and running move the fighter; running is faster', () => {
  const walk = closeTraining(4);
  run(walk, 30, () => ({ ...NO_INPUT, move: 1 }));
  const runM = closeTraining(4);
  run(runM, 30, () => ({ ...NO_INPUT, move: 1, run: true }));
  assert.equal(walk.fighters[0].state, 'walking');
  assert.equal(runM.fighters[0].state, 'running');
  assert.ok(runM.fighters[0].x > walk.fighters[0].x);
  assert.ok(walk.fighters[0].x > -2);
});

test('fighters never overlap or leave the arena', () => {
  const m = closeTraining(0.9);
  run(m, 300, () => ({ ...NO_INPUT, move: 1, run: true }));
  const [a, b] = m.fighters;
  assert.ok(b.x - a.x >= a.spec.halfWidth + b.spec.halfWidth - 1e-9);
  assert.ok(b.x <= m.config.arenaHalfWidth - b.spec.halfWidth + 1e-9);
});

// ---------- Attacks & hit detection ----------
test('a punch in range hits; out of range it whiffs', () => {
  const near = closeTraining(0.9);
  const ev = run(near, 20, (f) => (f === 0 ? press('punch') : NO_INPUT));
  assert.ok(ev.some((e) => e.type === 'hit' && e.attacker === 0 && e.move === 'jab'));
  assert.equal(near.fighters[1].state, 'hit');
  const far = closeTraining(3.5);
  const ev2 = run(far, 20, (f) => (f === 0 ? press('punch') : NO_INPUT));
  assert.ok(!ev2.some((e) => e.type === 'hit'));
});

test('kicks reach further than punches', () => {
  const spec = daichi();
  assert.ok(spec.moves.kick!.reach > spec.moves.jab!.reach);
  const gap = 0.32 + spec.halfWidth + spec.moves.jab!.reach + 0.05; // centre distance just beyond jab reach
  const m = closeTraining(gap);
  const ev = run(m, 25, (f) => (f === 0 ? press('punch') : NO_INPUT));
  assert.ok(!ev.some((e) => e.type === 'hit'));
  const k = closeTraining(gap);
  const ev2 = run(k, 30, (f) => (f === 0 ? press('kick') : NO_INPUT));
  assert.ok(ev2.some((e) => e.type === 'hit' && e.move === 'kick'));
});

test('blocking from the front reduces damage to chip damage', () => {
  const open = closeTraining(0.9);
  const hit = run(open, 20, (f) => (f === 0 ? press('punch') : NO_INPUT)).find((e) => e.type === 'hit')!;
  const guarded = closeTraining(0.9);
  const ev = run(guarded, 20, (f) => (f === 0 ? press('punch') : NO_INPUT), () => ({ ...NO_INPUT, block: true }));
  const blocked = ev.find((e) => e.type === 'blocked')!;
  assert.ok(blocked && hit);
  assert.ok(blocked.damage < (hit as { damage: number }).damage / 3);
  assert.equal(guarded.fighters[1].stats.blocks, 1);
});

test('a well-timed dodge avoids the hit', () => {
  const m = closeTraining(0.9);
  // Dummy dodges on frame 0; Daichi's jab becomes active around frame 6 (inside the invulnerable window).
  const ev = run(m, 30, (f) => (f === 1 ? press('punch') : NO_INPUT), (f) => (f === 0 ? press('dodge') : NO_INPUT));
  assert.ok(!ev.some((e) => e.type === 'hit'));
  assert.ok(ev.some((e) => e.type === 'dodged'));
  assert.equal(m.fighters[1].stats.dodges, 1);
});

test('dodge has a cooldown', () => {
  const m = closeTraining(3);
  run(m, 2, (f) => (f === 0 ? press('dodge') : NO_INPUT));
  run(m, DODGE_FRAMES + 2);
  stepMatch(m, press('dodge'));
  assert.notEqual(m.fighters[0].state, 'dodging', 'second dodge blocked by cooldown');
});

// ---------- Combos ----------
test('jab → cross → kick chain is a combo with damage scaling', () => {
  const m = closeTraining(0.9);
  // Mash the chain buttons; cancels only happen once each move connects.
  const seq = (f: number): FighterInput => (f % 4 === 0 ? press(f < 12 ? 'punch' : f < 24 ? 'punch' : 'kick') : NO_INPUT);
  const ev = run(m, 70, seq);
  const hits = ev.filter((e) => e.type === 'hit') as { damage: number; combo: number; move: string }[];
  assert.ok(hits.length >= 3, `expected 3 hits, got ${hits.length}`);
  assert.deepEqual(hits.slice(0, 3).map((h) => h.combo), [1, 2, 3]);
  assert.deepEqual(hits.slice(0, 3).map((h) => h.move), ['jab', 'cross', 'kick']);
  const spec = daichi();
  assert.ok(hits[2].damage < spec.moves.kick!.damage, 'third hit is scaled down');
  assert.equal(m.fighters[0].stats.maxCombo, hits.length >= 3 ? Math.max(...hits.map((h) => h.combo)) : 0);
});

test('the combo streak resets after the combo window', () => {
  const m = closeTraining(0.9);
  run(m, 20, (f) => (f === 0 ? press('punch') : NO_INPUT));
  run(m, COMBO_WINDOW + 5);
  const at = m.frame;
  const ev = run(m, 20, (f) => (f === at ? press('punch') : NO_INPUT));
  const hit = ev.find((e) => e.type === 'hit') as { combo: number } | undefined;
  assert.equal(hit?.combo, 1);
});

// ---------- Specials, energy, knockdown ----------
test('specials need energy and Breaking Point knocks down, then the fighter gets up', () => {
  const m = closeTraining(0.9);
  const before = run(m, 10, (f) => (f === 0 ? press('special') : NO_INPUT));
  assert.ok(!before.some((e) => e.type === 'special'), 'no energy yet');
  m.fighters[0].energy = 100;
  const at = m.frame;
  const ev = run(m, 40, (f) => (f === at ? press('special') : NO_INPUT));
  assert.ok(ev.some((e) => e.type === 'special'));
  assert.ok(ev.some((e) => e.type === 'knockdown' && e.fighter === 1));
  assert.ok(m.fighters[0].energy < 100);
  assert.equal(m.fighters[0].stats.specials, 1);
  run(m, KNOCKDOWN_FRAMES + GETUP_FRAMES + 5);
  assert.equal(m.fighters[1].state, 'idle');
});

test('second special unlocks at character level 5', () => {
  const lv1 = buildFighterSpec(getCharacter('daichi-morimura')!, 1);
  const lv5 = buildFighterSpec(getCharacter('daichi-morimura')!, 5);
  assert.equal(lv1.moves.special2, undefined);
  assert.ok(lv5.moves.special2);
  assert.ok(lv5.maxHealth > lv1.maxHealth);
  assert.ok(lv5.moves.jab!.damage >= lv1.moves.jab!.damage);
});

// ---------- Rounds & match ----------
test('round timer ends the round and the healthier fighter wins it', () => {
  const m = createMatch(daichi(), bram(), { roundSeconds: 2, startGap: 0.9 });
  run(m, INTRO_FRAMES + 5, () => NO_INPUT);
  run(m, 20, (f) => (f === INTRO_FRAMES + 6 ? press('punch') : NO_INPUT));
  const ev = run(m, 2 * FPS);
  const end = ev.find((e) => e.type === 'round-end');
  assert.deepEqual(end, { type: 'round-end', winner: 0, reason: 'time' });
  assert.deepEqual(m.roundWins, [1, 0]);
});

test('best of three: two round wins take the match; states become victory/defeat', () => {
  const m = createMatch(daichi(), bram(), { roundSeconds: 99, startGap: 0.9 });
  m.fighters[1].health = 1;
  const kill = () => {
    run(m, INTRO_FRAMES + 2);
    m.fighters[1].health = 1;
    return run(m, 30, (f) => (f % 20 === 0 ? press('punch') : NO_INPUT));
  };
  const r1 = kill();
  assert.ok(r1.some((e) => e.type === 'ko' && e.fighter === 1));
  assert.ok(r1.some((e) => e.type === 'round-end' && e.winner === 0 && e.reason === 'ko'));
  run(m, ROUND_OVER_FRAMES + 1);
  assert.equal(m.round, 2);
  assert.equal(m.fighters[1].health, m.fighters[1].spec.maxHealth, 'health restored for round 2');
  const r2 = kill();
  assert.ok(r2.some((e) => e.type === 'match-end' && e.winner === 0));
  assert.equal(m.phase, 'match-over');
  assert.equal(m.fighters[0].state, 'victory');
  assert.equal(m.fighters[1].state, 'defeat');
});

test('a timed-out round with equal health is a draw (both score)', () => {
  const m = createMatch(daichi(), daichi(), { roundSeconds: 1 });
  const ev = run(m, INTRO_FRAMES + FPS + 2);
  assert.ok(ev.some((e) => e.type === 'round-end' && e.winner === 'draw'));
  assert.deepEqual(m.roundWins, [1, 1]);
});

test('training mode: no KO, no timer; health refills', () => {
  const m = closeTraining(0.9);
  m.fighters[1].health = 5;
  const ev = run(m, 20, (f) => (f === 0 ? press('kick') : NO_INPUT));
  assert.ok(ev.some((e) => e.type === 'dummy-reset'));
  assert.ok(m.fighters[1].health > 5);
  assert.equal(m.phase, 'fighting');
  run(m, FPS * 120);
  assert.equal(m.phase, 'fighting');
});

test('the engine is deterministic and never makes an illegal state change', () => {
  const script = (seed: number) => (f: number): FighterInput => {
    const r = (f * 9301 + seed * 49297) % 233280;
    const k = r % 11;
    return {
      move: (k % 3) - 1 as -1 | 0 | 1,
      run: k === 4,
      block: k === 5 || k === 6,
      punch: k === 1,
      kick: k === 2,
      special: k === 7,
      special2: k === 8,
      dodge: k === 9,
    };
  };
  const play = () => {
    const m = createMatch(buildFighterSpec(getCharacter('lan-qiuyue')!, 6), buildFighterSpec(getCharacter('idris-kalu')!, 6), { roundSeconds: 30 });
    run(m, 60 * 200, script(1), script(2));
    return m;
  };
  const a = play();
  const b = play();
  assert.deepEqual(JSON.stringify(a.fighters.map((f) => [f.x, f.health, f.state, f.stats])), JSON.stringify(b.fighters.map((f) => [f.x, f.health, f.state, f.stats])));
  assert.equal(a.illegalTransitions, 0);
  assert.equal(a.phase, 'match-over', 'random play still finishes a best-of-three');
});

test('every character builds a valid fighter', () => {
  for (const c of CHARACTERS) {
    for (const level of [1, 5, 10]) {
      const s = buildFighterSpec(c, level);
      assert.ok(s.maxHealth > 0 && s.walkSpeed > 0 && s.runSpeed > s.walkSpeed);
      for (const mv of Object.values(s.moves)) {
        assert.ok(mv.startup >= 2 && mv.active >= 1 && mv.recovery >= 2, `${c.id} ${mv.id} frames`);
        assert.ok(mv.damage >= 0 && mv.reach >= 0);
      }
    }
  }
});

test('spar dummy steps in and jabs; guard dummy always blocks', () => {
  const m = createMatch(daichi(), dummySpec(), { mode: 'training', startGap: 3 });
  const ev = run(m, 400, () => NO_INPUT, (f) => dummyInput('spar', f, m.fighters[1], m.fighters[0]));
  assert.ok(ev.some((e) => e.type === 'hit' && e.attacker === 1));
  assert.equal(dummyInput('guard', 0, m.fighters[1], m.fighters[0]).block, true);
});

// ---------- Team battle ----------
const hp = () => 1000;
const TEAM_A = ['daichi-morimura', 'lan-qiuyue', 'tobi-okafor'];
const TEAM_B = ['bram-halvorsen', 'elowen-marsh', 'idris-kalu'];

test('team validation: exactly three distinct owned fighters', () => {
  const owned = Object.fromEntries(TEAM_A.map((id) => [id, {}]));
  assert.deepEqual(validateTeam(TEAM_A, owned), []);
  assert.ok(validateTeam(TEAM_A.slice(0, 2), owned).length);
  assert.ok(validateTeam([TEAM_A[0], TEAM_A[0], TEAM_A[1]], owned).length);
  assert.ok(validateTeam(TEAM_B, owned).length, 'not owned');
});

test('team abilities depend on team make-up', () => {
  assert.equal(teamAbility(['daichi-morimura', 'lan-qiuyue', 'daichi-morimura']).id, 'division-unity');
  assert.equal(teamAbility(TEAM_B).id, 'hero-alliance');
  assert.equal(teamAbility(TEAM_A).id, 'fight-camp');
  assert.equal(teamAbility(['asha-verma', 'idris-kalu', 'daichi-morimura']).id, 'versatility');
});

test('switching respects the cooldown and knocked-out fighters', () => {
  let s = createTeamBattle(TEAM_A, TEAM_B, hp);
  assert.ok(canSwitch(s, 0, 1));
  s = switchActive(s, 0, 1);
  assert.equal(s.teams[0].active, 1);
  assert.equal(s.teams[0].switchCooldown, SWITCH_COOLDOWN);
  assert.equal(canSwitch(s, 0, 2), false, 'cooldown');
  for (let i = 0; i < SWITCH_COOLDOWN; i++) s = tickTeamBattle(s);
  assert.ok(canSwitch(s, 0, 2));
  assert.equal(canSwitch(s, 0, 1), false, 'already active');
});

test('a knocked-out fighter is replaced automatically; whole team out = defeat', () => {
  let s = createTeamBattle(TEAM_A, TEAM_B, hp);
  s = damageActive(s, 1, 1000);
  assert.equal(s.teams[1].members[0].ko, true);
  assert.equal(s.teams[1].active, 1);
  assert.equal(s.winner, null);
  s = damageActive(s, 1, 1000);
  s = damageActive(s, 1, 1000);
  assert.equal(s.winner, 0);
  assert.equal(damageActive(s, 0, 50), s, 'no changes after the battle ends');
});

test('reserve fighters recover health; time-out goes to the higher health share', () => {
  let s = createTeamBattle(TEAM_A, TEAM_B, hp, 1);
  s = damageActive(s, 0, 300);
  s = switchActive(s, 0, 1);
  const before = s.teams[0].members[0].health;
  for (let i = 0; i < 60; i++) s = tickTeamBattle(s);
  assert.ok(s.teams[0].members[0].health > before);
  assert.equal(s.winner, 1, 'team B took no damage');
});

test('team meter fills from damage taken and powers an assist', () => {
  let s = createTeamBattle(TEAM_A, TEAM_B, hp);
  assert.equal(canAssist(s, 0), false);
  s = damageActive(s, 0, 400);
  assert.ok(s.teams[0].meter > 0, 'damage builds meter');
  // Hero Alliance fills the meter 25% faster.
  let h = createTeamBattle(TEAM_B, TEAM_A, hp);
  h = damageActive(h, 0, 400);
  assert.ok(h.teams[0].meter > s.teams[0].meter);
  s.teams[0].meter = TEAM_METER_MAX;
  assert.ok(canAssist(s, 0));
  s = useAssist(s, 0);
  assert.equal(s.teams[0].meter, 0);
  // No assist without a reserve still standing.
  let lone = createTeamBattle(TEAM_A, TEAM_B, hp);
  lone = damageActive(damageActive(lone, 0, 1000), 0, 1000);
  lone.teams[0].meter = TEAM_METER_MAX;
  assert.equal(canAssist(lone, 0), false);
});
