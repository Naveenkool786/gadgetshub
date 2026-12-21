/**
 * A venue that comes to life: the shopkeeper and robot pet walk to each spot,
 * build it with a sparkle, and the player picks one of three designs.
 * Building itself goes through the venue's normal, validated transactions.
 */
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { playSfx } from '../audio/sfx';
import { CoinIcon, StarIcon } from '../components/Icon';
import type { VenueView } from '../economy/construction';
import type { TxResult } from '../economy/transactions';
import { usePlayer } from '../state/player';
import { CompareBar, Clutter, Dimmer, FeatureStand, Lights, RobotPet, Room, SceneDefs, Shopkeeper, Tables, type Pose } from './art/smartphoneGallery';
import { PREVIEW_BOX } from './art/previewBoxes';
import { chosenDesign, isSpotBuilt, SCENE_H, SCENE_W, type LivingSceneDef, type SceneSpot } from './scenes';
import './living.css';

const WALK_SPEED = 260; // scene units per second

interface Props {
  scene: LivingSceneDef;
  view: VenueView;
  onBuild: () => TxResult;
  onUpgrade: () => TxResult;
  onPlay: () => void;
  /** Called when a build animation (and design pick) has finished. */
  onSequenceDone: () => void;
  /** 'home' fills the screen behind the Home buttons; 'card' sits inside the venue page. */
  variant?: 'card' | 'home';
}

interface Point {
  x: number;
  y: number;
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function LivingScene({ scene, view, onBuild, onUpgrade, onPlay, onSequenceDone, variant = 'card' }: Props) {
  const home = variant === 'home';
  const { player, dispatch } = usePlayer();
  const uid = useId().replace(/:/g, '');
  const progress = view.progress;
  const built = useMemo(() => new Set(scene.spots.filter((s) => isSpotBuilt(s, progress)).map((s) => s.id)), [scene, progress]);

  // Spots the player has already seen appear. New ones stay hidden until the shopkeeper builds them.
  const [shown, setShown] = useState<Set<string>>(() => new Set(built));
  const [tara, setTara] = useState<{ at: Point; ms: number; facing: 1 | -1; pose: Pose }>({ at: scene.shopkeeper.home, ms: 0, facing: 1, pose: 'idle' });
  const [bolt, setBolt] = useState<{ at: Point; ms: number; happy: boolean }>({ at: { x: scene.shopkeeper.home.x + 90, y: scene.shopkeeper.home.y + 6 }, ms: 0, happy: false });
  const [bubble, setBubble] = useState<{ text: string; who: 'tara' | 'bolt' } | null>(() => ({ text: built.has('clear') ? scene.welcomeBack : scene.welcome, who: 'tara' }));
  const [effect, setEffect] = useState<{ at: Point; key: number } | null>(null);
  const [revealing, setRevealing] = useState<string | null>(null);
  const [picker, setPicker] = useState<{ spot: SceneSpot; afterBuild: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const timers = useRef<number[]>([]);
  // Where Tara is heading and which way she faces, for the next walk.
  const taraRef = useRef<{ at: Point; facing: 1 | -1 }>({ at: scene.shopkeeper.home, facing: 1 });

  const later = (ms: number) =>
    new Promise<void>((resolve) => {
      timers.current.push(window.setTimeout(resolve, ms));
    });
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  useEffect(() => {
    if (!bubble || busy) return;
    const t = window.setTimeout(() => setBubble(null), 5200);
    return () => window.clearTimeout(t);
  }, [bubble, busy]);

  const walkTo = async (to: Point) => {
    const from = taraRef.current.at;
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    const ms = reducedMotion() ? 0 : Math.max(350, (dist / WALK_SPEED) * 1000);
    const facing: 1 | -1 = to.x < from.x - 2 ? -1 : to.x > from.x + 2 ? 1 : taraRef.current.facing;
    taraRef.current = { at: to, facing };
    setTara({ at: to, ms, facing, pose: ms ? 'walk' : 'idle' });
    const side = facing === 1 ? -1 : 1;
    setBolt((b) => ({ ...b, at: { x: to.x + side * 78, y: to.y + 6 }, ms: ms + 250, happy: false }));
    await later(ms);
  };

  /** The build sequence for a spot that has just been paid for. */
  const runSequence = async (spot: SceneSpot) => {
    setBusy(true);
    setBubble({ text: spot.line, who: 'tara' });
    await walkTo(spot.at);
    setTara((t) => ({ ...t, pose: 'work' }));
    setEffect({ at: spotCenter(spot), key: Date.now() });
    playSfx('upgrade');
    await later(reducedMotion() ? 200 : 1300);
    setShown((s) => new Set(s).add(spot.id));
    setRevealing(spot.id);
    playSfx('rainbow');
    setTara((t) => ({ ...t, pose: 'cheer' }));
    setBolt((b) => ({ ...b, happy: true }));
    await later(900);
    setRevealing(null);
    setEffect(null);
    if (spot.designs.length > 1) {
      setBubble({ text: 'Which style do you like best?', who: 'tara' });
      setPicker({ spot, afterBuild: true });
      return; // continues in finishSequence when the picker closes
    }
    await finishSequence();
  };

  const finishSequence = async () => {
    setTara((t) => ({ ...t, pose: 'idle' }));
    await walkTo(scene.shopkeeper.home);
    taraRef.current = { ...taraRef.current, facing: 1 };
    setTara((t) => ({ ...t, pose: 'idle', facing: 1 }));
    setBolt((b) => ({ ...b, happy: false }));
    setBusy(false);
    onSequenceDone();
  };

  // React to newly built spots, whichever button paid for them.
  const pending = scene.spots.find((s) => built.has(s.id) && !shown.has(s.id));
  const running = useRef<string | null>(null);
  useEffect(() => {
    if (!pending || running.current === pending.id || busy) return;
    running.current = pending.id;
    void runSequence(pending);
    // runSequence only uses refs and setters; re-running on its identity would restart the animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, busy]);

  // ----- Next task (Gardenscapes-style task card) -----
  const nextSpot = scene.spots.find((s) => !built.has(s.id));
  const task = nextSpot ? taskInfo(nextSpot, view) : null;

  const doTask = () => {
    if (!nextSpot || busy) return;
    const r = nextSpot.task.kind === 'stage' ? onBuild() : onUpgrade();
    if (!r.ok) {
      playSfx('invalid');
      setBubble({ text: r.message ?? 'Not yet!', who: 'tara' });
      setBolt((b) => ({ ...b, happy: false }));
    }
  };

  const choose = (spot: SceneSpot, design: number) => {
    const r = dispatch({ type: 'choose-design', worldId: view.world.id, venueId: view.venue.id, spotId: spot.id, design });
    if (r.ok) playSfx('click');
  };

  const closePicker = async () => {
    const wasBuild = picker?.afterBuild;
    setPicker(null);
    if (wasBuild) {
      setBubble({ text: 'Perfect choice!', who: 'tara' });
      await finishSequence();
    }
  };

  const tapSpot = (spot: SceneSpot) => {
    if (busy || picker || spot.designs.length < 2 || !built.has(spot.id)) return;
    setPicker({ spot, afterBuild: false });
  };

  const tapTara = () => {
    if (busy) return;
    const lines = task
      ? [task.ready ? `Next up: ${task.name}. Ready when you are!` : task.hint, 'Tap anything we built to change its style.', 'Win puzzle levels to earn more stars.']
      : [scene.allDone];
    setBubble({ text: lines[Math.floor(Math.random() * lines.length)], who: 'tara' });
  };

  const tapBolt = () => {
    if (busy) return;
    playSfx('swap');
    setBolt((b) => ({ ...b, happy: true }));
    setBubble({ text: 'Beep boop! ✨', who: 'bolt' });
    timers.current.push(window.setTimeout(() => setBolt((b) => ({ ...b, happy: false })), 1400));
  };

  const design = (id: string): number | null => {
    const spot = scene.spots.find((s) => s.id === id)!;
    return shown.has(id) ? chosenDesign(spot, progress) : null;
  };

  const spotGroup = (id: string, node: ReactNode) => {
    const spot = scene.spots.find((s) => s.id === id)!;
    if (!shown.has(id)) return null;
    const tappable = spot.designs.length > 1 && !busy;
    return (
      <g
        className={`living-spot${revealing === id ? ' is-revealing' : ''}${tappable ? ' is-tappable' : ''}`}
        onClick={() => tapSpot(spot)}
        role={tappable ? 'button' : undefined}
        aria-label={tappable ? `Change ${spot.designs[chosenDesign(spot, progress)].name}` : undefined}
      >
        {node}
      </g>
    );
  };

  const cleared = shown.has('clear');
  const styleable = scene.spots.filter((s) => s.designs.length > 1 && shown.has(s.id));
  const bubbleAt = bubble?.who === 'bolt' ? { x: bolt.at.x, y: bolt.at.y - 96 } : { x: tara.at.x, y: tara.at.y - 172 };

  return (
    <section className={home ? 'living living--home' : 'living living--card card'} aria-label={`${view.venue.name} scene`}>
      <div className="living__stage">
        <div className="living__frame" style={{ '--fx': tara.at.x / SCENE_W, '--fms': `${tara.ms}ms` } as CSSProperties}>
        <svg className="living__svg" viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} role="img" aria-label={`${view.venue.name}, ${built.size} of ${scene.spots.length} tasks done`}>
          <SceneDefs id={uid} />
          <Room id={uid} makeover={design('makeover')} cleared={cleared} />
          {spotGroup('compare', <CompareBar id={uid} design={design('compare') ?? 0} />)}
          {spotGroup('tables', <Tables id={uid} design={design('tables') ?? 0} />)}
          {spotGroup('feature', <FeatureStand id={uid} design={design('feature') ?? 0} />)}
          {!cleared && <Clutter />}
          {shown.has('lights') ? spotGroup('lights', <Lights id={uid} design={design('lights')} />) : <Lights id={uid} design={null} />}
          <Dimmer cleared={cleared} lit={shown.has('lights')} />
          {effect && <BuildEffect key={effect.key} at={effect.at} />}
          <g
            className="living-actor"
            style={{ transform: `translate(${bolt.at.x}px, ${bolt.at.y}px)`, transition: `transform ${bolt.ms}ms ease-in-out` }}
            onClick={tapBolt}
          >
            <RobotPet happy={bolt.happy} />
          </g>
          <g className="living-actor" style={{ transform: `translate(${tara.at.x}px, ${tara.at.y}px)`, transition: `transform ${tara.ms}ms linear` }} onClick={tapTara}>
            <g className="living-facing" style={{ transform: `scaleX(${tara.facing})` }}>
              <Shopkeeper pose={tara.pose} />
            </g>
          </g>
        </svg>
        {bubble && (
          <div
            className={`living__bubble${bubble.who === 'bolt' ? ' is-bolt' : ''}${bubbleAt.x > SCENE_W * 0.62 ? ' is-left' : ''}`}
            style={{ left: `${(bubbleAt.x / SCENE_W) * 100}%`, top: `${(Math.max(40, bubbleAt.y) / SCENE_H) * 100}%`, transition: `left ${tara.ms}ms linear, top ${tara.ms}ms linear` }}
            aria-live="polite"
          >
            <b>{bubble.who === 'bolt' ? scene.pet.name : scene.shopkeeper.name}</b> {bubble.text}
          </div>
        )}
        </div>
        {!home && (
          <span className="living__count">
            ✓ {built.size}/{scene.spots.length}
          </span>
        )}
      </div>

      {picker ? (
        <div className="living__picker">
          <p className="living__picker-title">
            Pick a style · <span className="muted">change it any time for free</span>
          </p>
          <div className="living__options">
            {picker.spot.designs.map((d, i) => {
              const on = chosenDesign(picker.spot, progress) === i;
              return (
                <button key={d.id} className={`living__option${on ? ' is-on' : ''}`} onClick={() => choose(picker.spot, i)} aria-pressed={on}>
                  <DesignPreview id={`${uid}p${i}`} spot={picker.spot} design={i} makeover={design('makeover')} cleared={cleared} />
                  <span>{d.name}</span>
                </button>
              );
            })}
          </div>
          <button className="btn btn--primary btn--wide" onClick={closePicker}>
            Done
          </button>
        </div>
      ) : task ? (
        <div className="living__task">
          <div className="living__task-info">
            <span className="eyebrow">Next task</span>
            <b>{task.name}</b>
            {task.ready ? (
              <span className="cost">
                {task.stars > 0 && (
                  <>
                    <StarIcon size={15} /> {task.stars}
                  </>
                )}{' '}
                {task.coins > 0 && (
                  <>
                    <CoinIcon size={15} /> {task.coins.toLocaleString()}
                  </>
                )}
              </span>
            ) : (
              <span className="muted small">{task.hint}</span>
            )}
          </div>
          {task.ready ? (
            player.stars >= task.stars && player.coins >= task.coins ? (
              <button className="btn btn--primary" onClick={doTask} disabled={busy}>
                Build
              </button>
            ) : home ? null : (
              <button className="btn btn--gold" onClick={onPlay} disabled={busy}>
                Earn {player.stars < task.stars ? 'stars' : 'coins'}
              </button>
            )
          ) : home ? null : (
            <button className="btn btn--gold" onClick={onPlay} disabled={busy}>
              Play
            </button>
          )}
        </div>
      ) : (
        <div className="living__task is-done">
          <span>🎉 {scene.allDone}</span>
        </div>
      )}

      {!home && !picker && styleable.length > 0 && (
        <div className="living__styles" aria-label="Change styles">
          <span className="muted small">Restyle:</span>
          {styleable.map((spot) => (
            <button key={spot.id} className="chip chip--soft" onClick={() => tapSpot(spot)} disabled={busy}>
              {spotName(spot, view)}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/** Dust puffs and sparkles while building. */
function BuildEffect({ at }: { at: Point }) {
  return (
    <g className="living-effect" transform={`translate(${at.x} ${at.y})`} pointerEvents="none">
      {[
        [-40, 10, 22],
        [30, 14, 26],
        [-8, -14, 30],
        [52, -20, 18],
        [-58, -18, 16],
      ].map(([x, y, r], i) => (
        <circle key={i} className="living-effect__puff" cx={x} cy={y} r={r} fill="#ffffff" style={{ animationDelay: `${i * 90}ms` }} />
      ))}
      {[
        [-60, -70],
        [64, -60],
        [0, -100],
        [-30, 40],
        [44, 34],
      ].map(([x, y], i) => (
        <path
          key={`s${i}`}
          className="living-effect__spark"
          d="M0 -14 L4 -4 L14 0 L4 4 L0 14 L-4 4 L-14 0 L-4 -4 Z"
          transform={`translate(${x} ${y})`}
          fill="#facc15"
          style={{ animationDelay: `${300 + i * 120}ms` }}
        />
      ))}
    </g>
  );
}

/** A small preview of one design, cropped around its spot. */
function DesignPreview({ id, spot, design, makeover, cleared }: { id: string; spot: SceneSpot; design: number; makeover: number | null; cleared: boolean }) {
  return (
    <svg viewBox={PREVIEW_BOX[spot.id]} className="living__preview" aria-hidden="true">
      <SceneDefs id={id} />
      <Room id={id} makeover={spot.id === 'makeover' ? design : makeover} cleared={cleared} />
      {spot.id === 'tables' && <Tables id={id} design={design} />}
      {spot.id === 'compare' && <CompareBar id={id} design={design} />}
      {spot.id === 'feature' && <FeatureStand id={id} design={design} />}
      {spot.id === 'lights' && <Lights id={id} design={design} />}
    </svg>
  );
}

const SPOT_CENTER: Record<string, Point> = {
  clear: { x: 480, y: 470 },
  tables: { x: 370, y: 450 },
  compare: { x: 790, y: 380 },
  feature: { x: 216, y: 420 },
  lights: { x: 520, y: 110 },
  makeover: { x: 500, y: 200 },
};

function spotCenter(spot: SceneSpot): Point {
  return SPOT_CENTER[spot.id] ?? spot.at;
}

interface TaskInfo {
  name: string;
  stars: number;
  coins: number;
  ready: boolean;
  hint: string;
}

function taskInfo(spot: SceneSpot, view: VenueView): TaskInfo {
  if (view.phase === 'locked') return { name: spotName(spot, view), stars: 0, coins: 0, ready: false, hint: 'This venue is still locked.' };
  if (spot.task.kind === 'stage') {
    const stage = view.venue.buildStages[spot.task.index];
    return { name: stage.name, stars: stage.stars, coins: stage.coins, ready: true, hint: '' };
  }
  const up = view.venue.upgrades[spot.task.index];
  const isNext = view.progress.level === spot.task.index + 1;
  const ready = isNext && view.upgradeLevelMet;
  return {
    name: up.name,
    stars: up.stars,
    coins: up.coins,
    ready,
    hint: ready ? '' : `Opens after you complete level ${up.requiresLevel}.`,
  };
}

function spotName(spot: SceneSpot, view: VenueView): string {
  return spot.task.kind === 'stage' ? view.venue.buildStages[spot.task.index].name : view.venue.upgrades[spot.task.index].name;
}
