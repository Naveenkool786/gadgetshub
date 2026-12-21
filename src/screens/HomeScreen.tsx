import { useEffect, useRef, useState, type ReactNode } from 'react';
import { playSfx } from '../audio/sfx';
import { Celebration } from '../components/collection';
import { CoinIcon, HeartIcon, Icon, StarIcon, type IconName } from '../components/Icon';
import { Modal } from '../components/ui';
import { TOTAL_LEVELS } from '../data/levels';
import { moduleById, type ScreenId } from '../data/modules';
import { worldCollection } from '../economy/collection';
import { venueView } from '../economy/construction';
import { formatCountdown, useNow } from '../hooks/useNow';
import { useSound } from '../hooks/useSound';
import { LivingScene } from '../living/LivingScene';
import { getLivingScene } from '../living/scenes';
import { useNav } from '../state/nav';
import { usePlayer } from '../state/player';
import { levelInfo, livesNow, MAX_LIVES } from '../state/progression';
import { FEATURE_NAME } from '../worlds/labels';
import { getWorld, WORLDS } from '../worlds/registry';
import { worldStatus } from '../worlds/unlocks';
import './home.css';

const HOME_WORLD = 'gadgets';
const HOME_VENUE = 'smartphone-gallery';

/**
 * Home: the Smartphone Gallery fills the screen, with Tara and Bolt at work,
 * and chunky icon buttons around the edges. Names pop up on hover or press-and-hold.
 */
export function HomeScreen() {
  const { player, dispatch } = usePlayer();
  const { navigate } = useNav();
  const { muted, toggle } = useSound();
  const now = useNow();

  const world = getWorld(HOME_WORLD);
  const venue = world.venues.find((v) => v.id === HOME_VENUE) ?? world.venues[0];
  const view = venueView(world, venue, player);
  const scene = getLivingScene(world.id, venue.id);

  const { level } = levelInfo(player.xp);
  const lives = livesNow(player, now);
  const playLevel = Math.min(player.unlockedLevel, TOTAL_LEVELS);
  const pending = WORLDS.reduce((n, w) => {
    const c = worldCollection(w, player);
    return n + c.ready + c.claimable.length;
  }, 0);
  const hubOpen = worldStatus(getWorld('playerhub'), player).state === 'unlocked';
  const soon = (id: ScreenId) => (moduleById(id)?.milestone ?? 1) > 1;

  const [settings, setSettings] = useState(false);
  const [celebrate, setCelebrate] = useState<'built' | 'upgraded' | null>(null);
  // The celebration waits until Tara has finished building.
  const pendingCelebrate = useRef<'built' | 'upgraded' | null>(null);

  const build = () => {
    const r = dispatch({ type: 'build-stage', worldId: world.id, venueId: venue.id });
    if (r.ok && view.progress.stagesDone + 1 === view.stagesTotal) pendingCelebrate.current = 'built';
    return r;
  };
  const upgrade = () => {
    const r = dispatch({ type: 'upgrade-venue', worldId: world.id, venueId: venue.id });
    if (r.ok) pendingCelebrate.current = 'upgraded';
    return r;
  };
  const play = () => navigate('puzzle', { levelId: playLevel });

  const worldsBtn = (tip: TipSide) => <HudButton label="Worlds" icon="globe" color="purple" tip={tip} onClick={() => navigate('world')} />;
  const awardsBtn = (tip: TipSide) => <HudButton label="Rewards" icon="trophy" color="green" tip={tip} locked={soon('rewards')} onClick={() => navigate('rewards')} />;

  return (
    <div className="screen home-v2">
      {scene && (
        <LivingScene
          variant="home"
          scene={scene}
          view={view}
          onBuild={build}
          onUpgrade={upgrade}
          onPlay={play}
          onSequenceDone={() => {
            if (pendingCelebrate.current) {
              playSfx('win');
              setCelebrate(pendingCelebrate.current);
              pendingCelebrate.current = null;
            }
          }}
        />
      )}

      {/* Top: player, lives, stars, coins, settings */}
      <div className="hud-top">
        <button className="hud-avatar" onClick={() => navigate('profile')} aria-label={`${player.name}, player level ${level}. Open profile`}>
          <PlayerFace />
          <span className="hud-avatar__lv">{level}</span>
        </button>
        <div className="hud-pill" aria-label={`Lives: ${lives.lives} of ${MAX_LIVES}`}>
          <span className="hud-pill__icon">
            <HeartIcon size={30} filled={lives.lives > 0} />
          </span>
          <b>{lives.lives}</b>
          <small>{lives.nextInMs === null ? 'Full' : formatCountdown(lives.nextInMs)}</small>
        </div>
        <div className="hud-pill" aria-label={`Stars: ${player.stars}`}>
          <span className="hud-pill__icon">
            <StarIcon size={30} />
          </span>
          <b>{player.stars.toLocaleString()}</b>
        </div>
        <div className="hud-pill" aria-label={`Coins: ${player.coins}`}>
          <span className="hud-pill__icon">
            <CoinIcon size={30} />
          </span>
          <b>{player.coins.toLocaleString()}</b>
          <button className="hud-pill__plus" onClick={() => navigate('map')} aria-label="Earn more coins: open levels">
            +
          </button>
        </div>
        <button className="hud-gear" onClick={() => setSettings(true)} aria-label="Settings">
          <Icon name="gear" size={20} strokeWidth={2.4} />
        </button>
      </div>

      {/* Left side */}
      <div className="hud-side">
        <HudButton label="Daily Quiz" icon="quiz" color="blue" tip="right" locked={soon('quiz')} onClick={() => navigate('quiz')} />
        <HudButton label="Missions" icon="target" color="green" tip="right" locked={soon('missions')} onClick={() => navigate('missions')} />
        <HudButton label="Collection" icon="grid" color="pink" tip="right" badge={pending > 0 ? (pending > 99 ? '99+' : String(pending)) : undefined} onClick={() => navigate('collection')} />
        <span className="hud-only-port">{worldsBtn('right')}</span>
        <span className="hud-only-port">{awardsBtn('right')}</span>
      </div>

      {/* Bottom row */}
      <div className="hud-bottom">
        <span className="hud-only-land">{worldsBtn('up')}</span>
        <HudButton label="Levels" icon="map" color="blue" tip="up" onClick={() => navigate('map')} />
        <HudButton label="PlayerHub" icon="fist" color="pink" tip="up" locked={!hubOpen} onClick={() => navigate('world', { worldId: 'playerhub' })} />
        <span className="hud-only-land">{awardsBtn('up')}</span>
      </div>

      <button className="hud-play" onClick={play}>
        Play
        <small>Level {playLevel}</small>
      </button>

      {settings && (
        <Modal onClose={() => setSettings(false)}>
          <div className="hud-settings">
            <h2>Settings</h2>
            <div className="settings-row">
              <div>
                <h3 className="card-title">Sound effects</h3>
                <p className="muted">{muted ? 'Off' : 'On'}</p>
              </div>
              <button className={`toggle${muted ? '' : ' is-on'}`} onClick={toggle} role="switch" aria-checked={!muted} aria-label="Sound effects">
                <span />
              </button>
            </div>
            <button
              className="btn btn--ghost btn--wide"
              onClick={() => {
                setSettings(false);
                navigate('profile');
              }}
            >
              <Icon name="user" size={18} /> Profile &amp; progress
            </button>
            <button className="btn btn--primary btn--wide" onClick={() => setSettings(false)}>
              Done
            </button>
          </div>
        </Modal>
      )}

      {celebrate && (
        <Celebration
          eyebrow={celebrate === 'built' ? 'Construction complete!' : 'Venue upgraded!'}
          title={celebrate === 'built' ? `${venue.name} is open` : `${venue.name} · Level ${view.progress.level}`}
          onClose={() => setCelebrate(null)}
        >
          <p className="muted">
            {view.slots} display spots ready{celebrate === 'built' ? ` · ${venue.features.map((f) => FEATURE_NAME[f.kind]).join(', ')} unlocked` : ''}.
          </p>
        </Celebration>
      )}
    </div>
  );
}

type TipSide = 'up' | 'right';

/** Round icon button. Its name shows on hover (mouse) or press-and-hold (touch). */
function HudButton({
  label,
  icon,
  color,
  tip,
  onClick,
  badge,
  locked,
}: {
  label: string;
  icon: IconName;
  color: 'blue' | 'green' | 'pink' | 'purple';
  tip: TipSide;
  onClick: () => void;
  badge?: string;
  locked?: boolean;
}) {
  const [showTip, setShowTip] = useState(false);
  const holdTimer = useRef<number | undefined>(undefined);
  const hideTimer = useRef<number | undefined>(undefined);
  const held = useRef(false);

  useEffect(
    () => () => {
      window.clearTimeout(holdTimer.current);
      window.clearTimeout(hideTimer.current);
    },
    [],
  );

  const release = () => {
    window.clearTimeout(holdTimer.current);
    if (held.current) hideTimer.current = window.setTimeout(() => setShowTip(false), 900);
  };

  return (
    <button
      className={`hud-btn hud-btn--${color}${showTip ? ' show-tip' : ''}`}
      aria-label={locked ? `${label} (coming soon)` : label}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse') return;
        held.current = false;
        window.clearTimeout(hideTimer.current);
        holdTimer.current = window.setTimeout(() => {
          held.current = true;
          setShowTip(true);
        }, 420);
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        // A press-and-hold only shows the name; it doesn't open anything.
        if (held.current) {
          held.current = false;
          return;
        }
        onClick();
      }}
    >
      <Icon name={icon} size={26} strokeWidth={2.6} />
      {locked ? (
        <span className="hud-badge hud-badge--lock">
          <Icon name="lock" size={11} strokeWidth={3} />
        </span>
      ) : (
        badge && <span className="hud-badge">{badge}</span>
      )}
      <span className={`hud-tip hud-tip--${tip}`} aria-hidden="true">
        {label}
      </span>
    </button>
  );
}

/** Small original player face for the profile button. */
function PlayerFace(): ReactNode {
  return (
    <svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true">
      <circle cx="20" cy="22" r="13" fill="#f2c094" />
      <path d="M7 20q1-14 14-13 12 1 12 12-6-6-14-5-7 1-12 6z" fill="#3b2314" />
      <circle cx="15.5" cy="22" r="1.8" fill="#1e293b" />
      <circle cx="25" cy="22" r="1.8" fill="#1e293b" />
      <path d="M15 28q5 4 10 0" stroke="#7c2d12" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="12" cy="26" r="2" fill="#fb7185" opacity="0.5" />
      <circle cx="28" cy="26" r="2" fill="#fb7185" opacity="0.5" />
    </svg>
  );
}
