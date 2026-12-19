/**
 * Playable training sandbox: your fighter vs a practice dummy, driven by the
 * real combat engine at a fixed 60 steps per second and drawn by the 3D
 * arena. Keyboard and on-screen touch controls. Lazy-loaded.
 */
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ProgressBar } from '../../components/ui';
import type { CharacterProfile, Costume } from '../characters/types';
import { dummyInput, type DummyMode } from '../combat/dummy';
import { createMatch, MAX_ENERGY, stepMatch } from '../combat/engine';
import { buildFighterSpec, dummySpec } from '../combat/fighterSpec';
import { FPS, NO_INPUT, type FighterInput, type Match } from '../combat/types';
import { ArenaRenderer } from '../render/ArenaRenderer';
import { modelProvider } from '../render/modelProvider';
import { createPlaceholderFighter } from '../render/placeholderFighter';
import { FpsMonitor, lowerQuality, QUALITY, type QualityLevel } from '../render/quality';
import type { TrainingInput } from '../types';

export const SESSION_SECONDS = 60;
const STEP_MS = 1000 / FPS;

/** Neutral practice dummy look (not a roster character). */
const DUMMY_PROFILE = {
  id: 'practice-dummy',
  appearance: { heightCm: 180, build: 'muscular', skin: '#a8a29e', hair: { style: 'buzz', color: '#57534e' }, proportions: { shoulders: 1, limbs: 1, head: 1 } },
} as unknown as CharacterProfile;
const DUMMY_COSTUME: Costume = { id: 'dummy', name: 'Pads', palette: { primary: '#78716c', secondary: '#dc2626', accent: '#fafaf9' }, unlock: { kind: 'default' } };

type Held = { left: boolean; right: boolean; run: boolean; block: boolean };
type Pressed = { punch: boolean; kick: boolean; special: boolean; special2: boolean; dodge: boolean };

const KEYMAP: Record<string, keyof Held | keyof Pressed> = {
  ArrowLeft: 'left',
  a: 'left',
  ArrowRight: 'right',
  d: 'right',
  Shift: 'run',
  l: 'block',
  c: 'block',
  j: 'punch',
  z: 'punch',
  k: 'kick',
  x: 'kick',
  ' ': 'dodge',
  u: 'special',
  v: 'special',
  i: 'special2',
  b: 'special2',
};
const HELD_KEYS = new Set(['left', 'right', 'run', 'block']);

interface Hud {
  health: number;
  maxHealth: number;
  energy: number;
  dummyHealth: number;
  dummyMax: number;
  combo: number;
  secondsLeft: number;
  hits: number;
  maxCombo: number;
  blocks: number;
  dodges: number;
  specials: number;
  fps: number;
  quality: QualityLevel;
  flash: string | null;
}

export default function TrainingSession({
  profile,
  costume,
  level,
  dummyMode,
  quality,
  onFinish,
}: {
  profile: CharacterProfile;
  costume: Costume;
  level: number;
  dummyMode: DummyMode;
  quality: QualityLevel;
  onFinish: (r: TrainingInput) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const matchRef = useRef<Match | null>(null);
  const held = useRef<Held>({ left: false, right: false, run: false, block: false });
  const pressed = useRef<Pressed>({ punch: false, kick: false, special: false, special2: false, dodge: false });
  const elapsed = useRef(0);
  const finished = useRef(false);
  const flashRef = useRef<{ text: string; until: number } | null>(null);
  const [hud, setHud] = useState<Hud | null>(null);
  const finishRef = useRef(onFinish);
  useEffect(() => {
    finishRef.current = onFinish;
  });

  const spec = buildFighterSpec(profile, level);
  const hasSpecial2 = !!spec.moves.special2;

  const finish = useCallback(() => {
    const m = matchRef.current;
    if (!m || finished.current) return;
    finished.current = true;
    const s = m.fighters[0].stats;
    finishRef.current({
      characterId: profile.id,
      durationSec: Math.floor(elapsed.current / 1000),
      hits: s.hitsLanded,
      maxCombo: s.maxCombo,
      blocks: s.blocks,
      dodges: s.dodges,
      specials: s.specials,
      damage: s.damageDealt,
    });
  }, [profile.id]);

  const readInput = (): FighterInput => {
    const h = held.current;
    const p = pressed.current;
    const input: FighterInput = {
      ...NO_INPUT,
      move: h.left === h.right ? 0 : h.left ? -1 : 1,
      run: h.run,
      block: h.block,
      ...p,
    };
    pressed.current = { punch: false, kick: false, special: false, special2: false, dodge: false };
    return input;
  };

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    const arena = new ArenaRenderer(el, quality);
    const monitor = new FpsMonitor();
    const match = createMatch(buildFighterSpec(profile, level), dummySpec(), { mode: 'training', startGap: 2.2 });
    matchRef.current = match;
    modelProvider.load(profile, costume, QUALITY[quality]).then((v) => {
      if (disposed) return v.dispose();
      arena.setFighter(0, v);
    });
    arena.setFighter(1, createPlaceholderFighter(DUMMY_PROFILE, DUMMY_COSTUME, QUALITY[quality].geometryDetail));

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let fps = 60;
    const loop = (t: number) => {
      const dt = Math.min(250, t - last); // clamp after tab switches
      last = t;
      if (!document.hidden && !finished.current) {
        acc += dt;
        elapsed.current += dt;
        while (acc >= STEP_MS) {
          stepMatch(match, readInput(), dummyInput(dummyMode, match.frame, match.fighters[1], match.fighters[0]));
          for (const e of match.events) {
            if (e.type === 'hit' && e.attacker === 0 && e.combo >= 3) flashRef.current = { text: `${e.combo} hit combo!`, until: t + 700 };
            if (e.type === 'special' && e.fighter === 0) flashRef.current = { text: match.fighters[0].spec.moves[e.move]?.name ?? 'Special!', until: t + 900 };
            if (e.type === 'dodged' && e.defender === 0) flashRef.current = { text: 'Dodged!', until: t + 600 };
          }
          acc -= STEP_MS;
        }
        if (elapsed.current >= SESSION_SECONDS * 1000) finish();
      }
      const r = monitor.frame(dt);
      fps = r.fps;
      if (r.downgrade && arena.qualityLevel !== 'low') arena.setQuality(lowerQuality(arena.qualityLevel));
      arena.sync(match, t);
      arena.render();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    // HUD refresh at 10 Hz keeps React work off the render loop.
    const hudTimer = window.setInterval(() => {
      const [me, dummy] = match.fighters;
      const now = performance.now();
      const flash = flashRef.current && flashRef.current.until > now ? flashRef.current.text : null;
      setHud({
        health: me.health,
        maxHealth: me.spec.maxHealth,
        energy: me.energy,
        dummyHealth: dummy.health,
        dummyMax: dummy.spec.maxHealth,
        combo: me.combo,
        secondsLeft: Math.max(0, Math.ceil(SESSION_SECONDS - elapsed.current / 1000)),
        hits: me.stats.hitsLanded,
        maxCombo: me.stats.maxCombo,
        blocks: me.stats.blocks,
        dodges: me.stats.dodges,
        specials: me.stats.specials,
        fps: Math.round(fps),
        quality: arena.qualityLevel,
        flash,
      });
    }, 100);

    const onKey = (down: boolean) => (e: KeyboardEvent) => {
      const k = KEYMAP[e.key] ?? KEYMAP[e.key.toLowerCase()];
      if (!k) return;
      e.preventDefault();
      if (HELD_KEYS.has(k)) held.current[k as keyof Held] = down;
      else if (down && !e.repeat) pressed.current[k as keyof Pressed] = true;
    };
    const kd = onKey(true);
    const ku = onKey(false);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearInterval(hudTimer);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      arena.dispose();
    };
    // The session is created once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hold = (k: keyof Held) => ({
    onPointerDown: (e: ReactPointerEvent) => {
      e.preventDefault();
      held.current[k] = true;
    },
    onPointerUp: () => (held.current[k] = false),
    onPointerLeave: () => (held.current[k] = false),
    onPointerCancel: () => (held.current[k] = false),
  });
  const tap = (k: keyof Pressed) => ({
    onPointerDown: (e: ReactPointerEvent) => {
      e.preventDefault();
      pressed.current[k] = true;
    },
  });

  return (
    <div className="training">
      <div className="training__hud">
        <div className="training__bar">
          <span>{profile.name}</span>
          <ProgressBar value={hud?.health ?? 1} max={hud?.maxHealth ?? 1} label="Your health" />
          <div className="energy-bar">
            <ProgressBar value={hud?.energy ?? 0} max={MAX_ENERGY} label="Energy" />
          </div>
        </div>
        <div className="training__timer" aria-label="Seconds left">
          {hud?.secondsLeft ?? SESSION_SECONDS}
        </div>
        <div className="training__bar is-right">
          <span>Practice Dummy</span>
          <ProgressBar value={hud?.dummyHealth ?? 1} max={hud?.dummyMax ?? 1} label="Dummy health" />
        </div>
      </div>
      <div className="training__stage">
        <div ref={host} className="arena-canvas" data-testid="training-canvas" />
        {hud?.flash && <div className="training__flash">{hud.flash}</div>}
        {hud && hud.combo >= 2 && <div className="training__combo">{hud.combo} HITS</div>}
        <div className="training__stats">
          Hits {hud?.hits ?? 0} · Best combo {hud?.maxCombo ?? 0} · Blocks {hud?.blocks ?? 0} · Dodges {hud?.dodges ?? 0} · Specials {hud?.specials ?? 0}
          <span className="training__fps">
            {hud?.fps ?? 60} fps · {hud?.quality ?? quality}
          </span>
        </div>
      </div>

      <div className="touch-pad" aria-label="Fight controls">
        <div className="touch-pad__move">
          <button {...hold('left')} aria-label="Move left">
            ◀
          </button>
          <button {...hold('run')} aria-label="Run (hold)" className="is-small">
            RUN
          </button>
          <button {...hold('right')} aria-label="Move right">
            ▶
          </button>
        </div>
        <div className="touch-pad__act">
          <button {...hold('block')} className="is-block">
            Block
          </button>
          <button {...tap('dodge')}>Dodge</button>
          <button {...tap('punch')} className="is-hit">
            Punch
          </button>
          <button {...tap('kick')} className="is-hit">
            Kick
          </button>
          <button {...tap('special')} className="is-special" disabled={(hud?.energy ?? 0) < (spec.moves.special?.energyCost ?? 999)}>
            {spec.moves.special?.name ?? 'Special'}
          </button>
          {hasSpecial2 && (
            <button {...tap('special2')} className="is-special" disabled={(hud?.energy ?? 0) < (spec.moves.special2?.energyCost ?? 999)}>
              {spec.moves.special2?.name}
            </button>
          )}
        </div>
      </div>
      <p className="muted small training__keys">Keyboard: ← → or A D move · Shift run · J punch · K kick · L block (hold) · Space dodge · U special{hasSpecial2 ? ' · I second special' : ''}</p>
      <button className="btn btn--ghost btn--wide" onClick={finish}>
        End session
      </button>
    </div>
  );
}
