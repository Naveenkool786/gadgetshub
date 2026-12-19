/**
 * Deterministic 1v1 combat engine (60 steps per second).
 *
 * Covers: walking/running, punches, kicks, blocking (with chip damage and
 * block-stun), dodging (with invulnerability frames and cooldown), combos
 * (cancel chains + hit streaks with damage scaling), specials (energy cost),
 * knockdown and getting up, round timer, best-of-three rounds, KOs, time-outs,
 * draws, and victory/defeat states. Training mode keeps fighters from being
 * knocked out and has no timer.
 *
 * The engine owns no rendering: a renderer reads `match` after each step.
 */
import { canTransition, isActionable } from './stateMachine.ts';
import { FPS, NO_INPUT, type CombatState, type Fighter, type FighterInput, type FighterSpec, type Match, type MatchConfig, type MoveId } from './types.ts';

export const INTRO_FRAMES = 60;
export const ROUND_OVER_FRAMES = 120;
export const DODGE_FRAMES = 20;
export const DODGE_INVULN: [number, number] = [2, 14];
export const DODGE_COOLDOWN = 40;
export const DODGE_SPEED = 2.6 / FPS;
export const KNOCKDOWN_FRAMES = 50;
export const GETUP_FRAMES = 30;
export const COMBO_WINDOW = 45;
export const CHIP_DAMAGE = 0.15;
export const MAX_ENERGY = 100;
export const BUFF_FRAMES = 240;

export const DEFAULT_CONFIG: MatchConfig = { mode: 'duel', roundSeconds: 60, roundsToWin: 2, arenaHalfWidth: 5, startGap: 3 };

function createFighter(spec: FighterSpec, x: number, facing: 1 | -1): Fighter {
  return {
    spec,
    x,
    facing,
    health: spec.maxHealth,
    energy: 0,
    state: 'idle',
    stateFrame: 0,
    stun: 0,
    pushVel: 0,
    move: null,
    invulnerable: 0,
    dodgeCooldown: 0,
    guardBuff: 0,
    combo: 0,
    comboTimer: 0,
    stats: { hitsLanded: 0, damageDealt: 0, blocks: 0, dodges: 0, specials: 0, maxCombo: 0 },
  };
}

export function createMatch(a: FighterSpec, b: FighterSpec, config: Partial<MatchConfig> = {}): Match {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const training = cfg.mode === 'training';
  return {
    config: cfg,
    fighters: [createFighter(a, -cfg.startGap / 2, 1), createFighter(b, cfg.startGap / 2, -1)],
    frame: 0,
    round: 1,
    roundFramesLeft: training ? Infinity : cfg.roundSeconds * FPS,
    roundWins: [0, 0],
    phase: training ? 'fighting' : 'intro',
    phaseFrame: 0,
    winner: null,
    events: training ? [] : [{ type: 'round-start', round: 1 }],
    illegalTransitions: 0,
  };
}

function setState(m: Match, f: Fighter, to: CombatState, force = false): void {
  if (f.state === to && to !== 'attacking' && to !== 'hit' && to !== 'blocking') return;
  if (!force && !canTransition(f.state, to)) {
    m.illegalTransitions++;
    return;
  }
  f.state = to;
  f.stateFrame = 0;
}

function startMove(m: Match, f: Fighter, id: MoveId, side: 0 | 1): boolean {
  const spec = f.spec.moves[id];
  if (!spec || f.energy < spec.energyCost) return false;
  f.energy -= spec.energyCost;
  f.move = { spec, frame: 0, connected: false, dodged: false };
  const special = id === 'special' || id === 'special2';
  setState(m, f, special ? 'special' : 'attacking');
  if (special) {
    f.stats.specials++;
    m.events.push({ type: 'special', fighter: side, move: id });
  }
  return true;
}

/** Which move a button press asks for, given what the fighter is doing. */
function requestedMove(f: Fighter, input: FighterInput): MoveId | null {
  if (input.special2 && f.spec.moves.special2) return 'special2';
  if (input.special && f.spec.moves.special) return 'special';
  if (input.kick) return 'kick';
  if (input.punch) return f.move?.spec.id === 'jab' ? 'cross' : 'jab';
  return null;
}

function hurtbox(f: Fighter): [number, number] {
  return [f.x - f.spec.halfWidth, f.x + f.spec.halfWidth];
}

function hitbox(f: Fighter): [number, number] {
  const reach = f.move!.spec.reach;
  const near = f.x + f.facing * f.spec.halfWidth * 0.5;
  const far = f.x + f.facing * (f.spec.halfWidth + reach);
  return [Math.min(near, far), Math.max(near, far)];
}

function overlaps(a: [number, number], b: [number, number]): boolean {
  return a[0] < b[1] && b[0] < a[1];
}

function resolveHit(m: Match, side: 0 | 1): void {
  const att = m.fighters[side];
  const def = m.fighters[side === 0 ? 1 : 0];
  const defSide: 0 | 1 = side === 0 ? 1 : 0;
  const mv = att.move!.spec;
  if (mv.kind === 'buff') return;
  if (!overlaps(hitbox(att), hurtbox(def))) return;

  if (def.invulnerable > 0 || def.state === 'knockdown' || def.state === 'getting-up') {
    if (def.state === 'dodging' && !att.move!.dodged) {
      att.move!.dodged = true;
      def.stats.dodges++;
      m.events.push({ type: 'dodged', defender: defSide });
    }
    return;
  }
  att.move!.connected = true;

  const guardMul = def.guardBuff > 0 ? 0.6 : 1;
  const facingAttacker = def.facing === (att.x < def.x ? -1 : 1);
  if (def.state === 'blocking' && facingAttacker) {
    const chip = Math.max(1, Math.round(mv.damage * CHIP_DAMAGE * def.spec.toughness * guardMul));
    applyDamage(m, defSide, chip);
    def.stun = mv.blockstun;
    def.pushVel = (att.facing * mv.knockback * 0.5) / 10;
    setState(m, def, 'blocking');
    def.stats.blocks++;
    att.energy = Math.min(MAX_ENERGY, att.energy + 3 * att.spec.energyGain);
    def.energy = Math.min(MAX_ENERGY, def.energy + 4 * def.spec.energyGain);
    m.events.push({ type: 'blocked', attacker: side, move: mv.id, damage: chip });
    return;
  }

  // Hit streak: consecutive hits within the combo window build the combo.
  att.combo = att.comboTimer > 0 ? att.combo + 1 : 1;
  att.comboTimer = COMBO_WINDOW;
  const scale = Math.max(0.35, 1 - 0.1 * (att.combo - 1));
  const damage = Math.max(1, Math.round(mv.damage * def.spec.toughness * scale * guardMul));
  applyDamage(m, defSide, damage);
  att.stats.hitsLanded++;
  att.stats.damageDealt += damage;
  att.stats.maxCombo = Math.max(att.stats.maxCombo, att.combo);
  att.energy = Math.min(MAX_ENERGY, att.energy + 8 * att.spec.energyGain);
  def.energy = Math.min(MAX_ENERGY, def.energy + 6 * def.spec.energyGain);
  def.combo = 0;
  def.comboTimer = 0;
  def.move = null;
  def.pushVel = (att.facing * mv.knockback) / 10;
  m.events.push({ type: 'hit', attacker: side, move: mv.id, damage, combo: att.combo });

  if (def.health <= 0 && m.config.mode === 'duel') {
    setState(m, def, 'knockdown');
    def.invulnerable = Infinity;
    m.events.push({ type: 'ko', fighter: defSide });
    return;
  }
  if (mv.knockdown) {
    setState(m, def, 'knockdown');
    def.invulnerable = KNOCKDOWN_FRAMES + GETUP_FRAMES;
    m.events.push({ type: 'knockdown', fighter: defSide });
  } else {
    def.stun = mv.hitstun;
    setState(m, def, 'hit');
  }
}

function applyDamage(m: Match, side: 0 | 1, amount: number): void {
  const f = m.fighters[side];
  f.health = Math.max(0, f.health - amount);
  // Training: nobody can be knocked out; the bar refills.
  if (m.config.mode === 'training' && f.health <= 0) {
    f.health = f.spec.maxHealth;
    m.events.push({ type: 'dummy-reset', fighter: side });
  }
}

function stepFighter(m: Match, side: 0 | 1, input: FighterInput): void {
  const f = m.fighters[side];
  const other = m.fighters[side === 0 ? 1 : 0];
  f.stateFrame++;
  if (f.invulnerable > 0 && f.invulnerable !== Infinity) f.invulnerable--;
  if (f.dodgeCooldown > 0) f.dodgeCooldown--;
  if (f.guardBuff > 0) f.guardBuff--;
  if (f.comboTimer > 0) f.comboTimer--;
  else f.combo = 0;
  f.energy = Math.min(MAX_ENERGY, f.energy + (2 * f.spec.energyGain) / FPS);

  switch (f.state) {
    case 'victory':
    case 'defeat':
      return;
    case 'knockdown':
      if (f.invulnerable === Infinity) return; // KO'd: stays down
      if (f.stateFrame >= KNOCKDOWN_FRAMES) setState(m, f, 'getting-up');
      return;
    case 'getting-up':
      if (f.stateFrame >= GETUP_FRAMES) setState(m, f, 'idle');
      return;
    case 'hit':
      if (--f.stun <= 0) setState(m, f, 'idle');
      return;
    case 'dodging': {
      if (f.stateFrame <= DODGE_INVULN[1]) f.x -= f.facing * DODGE_SPEED;
      if (f.stateFrame === DODGE_INVULN[0]) f.invulnerable = DODGE_INVULN[1] - DODGE_INVULN[0];
      if (f.stateFrame >= DODGE_FRAMES) setState(m, f, 'idle');
      return;
    }
    case 'attacking':
    case 'special': {
      const mv = f.move!;
      mv.frame++;
      const { startup, active, recovery } = mv.spec;
      if (mv.spec.kind === 'buff' && mv.frame === startup) f.guardBuff = BUFF_FRAMES;
      if (mv.frame > startup && mv.frame <= startup + active && !mv.connected) resolveHit(m, side);
      // Combo cancel: once a move connects, a chained button cancels its recovery.
      if (mv.connected && mv.frame > startup) {
        const next = requestedMove(f, input);
        if (next && mv.spec.chainsInto.includes(next) && startMove(m, f, next, side)) return;
      }
      if (mv.frame >= startup + active + recovery) {
        f.move = null;
        setState(m, f, 'idle');
      }
      return;
    }
    case 'blocking':
      if (f.stun > 0) {
        f.stun--;
        return;
      }
      break;
    default:
      break;
  }

  // Actionable states: idle, walking, running, blocking (out of block-stun).
  if (!isActionable(f.state)) return;
  f.facing = other.x >= f.x ? 1 : -1;

  if (input.dodge && f.dodgeCooldown === 0) {
    setState(m, f, 'dodging');
    f.dodgeCooldown = DODGE_FRAMES + DODGE_COOLDOWN;
    return;
  }
  const wanted = requestedMove(f, input);
  if (wanted && startMove(m, f, wanted, side)) return;
  if (input.block) {
    setState(m, f, 'blocking');
    return;
  }
  if (input.move !== 0) {
    const running = input.run;
    setState(m, f, running ? 'running' : 'walking');
    f.x += (input.move * (running ? f.spec.runSpeed : f.spec.walkSpeed)) / FPS;
  } else {
    setState(m, f, 'idle');
  }
}

/** Keep fighters inside the arena and from overlapping. */
function separate(m: Match): void {
  const [a, b] = m.fighters;
  const lim = m.config.arenaHalfWidth;
  for (const f of m.fighters) {
    if (f.pushVel !== 0) {
      f.x += f.pushVel;
      f.pushVel *= 0.8;
      if (Math.abs(f.pushVel) < 0.001) f.pushVel = 0;
    }
    f.x = Math.max(-lim + f.spec.halfWidth, Math.min(lim - f.spec.halfWidth, f.x));
  }
  const minGap = a.spec.halfWidth + b.spec.halfWidth;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap) {
    const dir = gap >= 0 ? 1 : -1;
    const push = (minGap - Math.abs(gap)) / 2;
    a.x -= dir * push;
    b.x += dir * push;
    // If either is pinned against a wall, the other gets pushed the full distance.
    const clampA = Math.max(-lim + a.spec.halfWidth, Math.min(lim - a.spec.halfWidth, a.x));
    const clampB = Math.max(-lim + b.spec.halfWidth, Math.min(lim - b.spec.halfWidth, b.x));
    if (clampA !== a.x) {
      a.x = clampA;
      b.x = a.x + dir * minGap;
    } else if (clampB !== b.x) {
      b.x = clampB;
      a.x = b.x - dir * minGap;
    }
  }
}

function endRound(m: Match, winner: 0 | 1 | 'draw', reason: 'ko' | 'time'): void {
  m.phase = 'round-over';
  m.phaseFrame = 0;
  if (winner === 'draw') {
    m.roundWins[0]++;
    m.roundWins[1]++;
  } else m.roundWins[winner]++;
  m.events.push({ type: 'round-end', winner, reason });
  const need = m.config.roundsToWin;
  if (m.roundWins[0] >= need || m.roundWins[1] >= need) {
    const w: 0 | 1 | 'draw' = m.roundWins[0] >= need && m.roundWins[1] >= need ? 'draw' : m.roundWins[0] >= need ? 0 : 1;
    m.winner = w;
    m.phase = 'match-over';
    m.fighters.forEach((f, i) => {
      f.move = null;
      setState(m, f, w === 'draw' ? 'defeat' : w === i ? 'victory' : 'defeat', true);
    });
    m.events.push({ type: 'match-end', winner: w });
  }
}

function resetRound(m: Match): void {
  m.round++;
  m.roundFramesLeft = m.config.roundSeconds * FPS;
  m.phase = 'intro';
  m.phaseFrame = 0;
  m.fighters.forEach((f, i) => {
    Object.assign(f, createFighter(f.spec, i === 0 ? -m.config.startGap / 2 : m.config.startGap / 2, i === 0 ? 1 : -1), { stats: f.stats });
  });
  m.events.push({ type: 'round-start', round: m.round });
}

/** Advance the match by one frame (1/60 s). */
export function stepMatch(m: Match, inputA: FighterInput = NO_INPUT, inputB: FighterInput = NO_INPUT): Match {
  m.events = [];
  m.frame++;
  m.phaseFrame++;

  if (m.phase === 'match-over') return m;
  if (m.phase === 'intro') {
    if (m.phaseFrame >= INTRO_FRAMES) {
      m.phase = 'fighting';
      m.phaseFrame = 0;
    }
    return m;
  }
  if (m.phase === 'round-over') {
    if (m.phaseFrame >= ROUND_OVER_FRAMES) resetRound(m);
    return m;
  }

  stepFighter(m, 0, inputA);
  stepFighter(m, 1, inputB);
  separate(m);

  if (m.config.mode === 'training') return m;

  const [a, b] = m.fighters;
  const aKO = a.health <= 0;
  const bKO = b.health <= 0;
  if (aKO || bKO) {
    endRound(m, aKO && bKO ? 'draw' : aKO ? 1 : 0, 'ko');
    return m;
  }
  m.roundFramesLeft--;
  if (m.roundFramesLeft <= 0) {
    const ra = a.health / a.spec.maxHealth;
    const rb = b.health / b.spec.maxHealth;
    endRound(m, Math.abs(ra - rb) < 1e-9 ? 'draw' : ra > rb ? 0 : 1, 'time');
  }
  return m;
}
