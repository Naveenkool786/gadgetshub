import { useRef, useState, type ReactNode } from 'react';
import { playSfx } from '../audio/sfx';
import { Celebration, ItemTile } from '../components/collection';
import { ItemPicker } from '../components/display';
import { CoinIcon, Icon, StarIcon } from '../components/Icon';
import { Modal, ProgressBar, ScreenHeader } from '../components/ui';
import { VenueFeaturePanel } from '../components/venueFeatures';
import { ItemArt, StatusLine } from '../components/worlds';
import { itemView } from '../economy/collection';
import { PHASE_LABEL, venueView } from '../economy/construction';
import { useNav } from '../state/nav';
import { usePlayer } from '../state/player';
import { FEATURE_NAME } from '../worlds/labels';
import { getWorld } from '../worlds/registry';
import { TOTAL_LEVELS } from '../data/levels';
import { LivingScene } from '../living/LivingScene';
import { getLivingScene } from '../living/scenes';

/**
 * A venue: construction (stage by stage), upgrades, display areas and the
 * interactions it unlocks once built.
 */
export function VenueScreen({ worldId, venueId }: { worldId?: string; venueId?: string }) {
  const { player, dispatch } = usePlayer();
  const { navigate } = useNav();
  const world = getWorld(worldId ?? player.activeWorld);
  const venue = world.venues.find((v) => v.id === venueId) ?? world.venues[0];
  const view = venueView(world, venue, player);
  const built = view.progress.level > 0;

  const [message, setMessage] = useState<string | null>(null);
  const [justBuilt, setJustBuilt] = useState<string | null>(null);
  const [celebrate, setCelebrate] = useState<'built' | 'upgraded' | null>(null);
  const [slotPick, setSlotPick] = useState<number | null>(null);
  const scene = getLivingScene(world.id, venue.id);
  // With a living scene, the celebration waits until the shopkeeper has finished building.
  const pendingCelebrate = useRef<'built' | 'upgraded' | null>(null);
  const celebrateNow = (kind: 'built' | 'upgraded') => {
    if (scene) pendingCelebrate.current = kind;
    else setCelebrate(kind);
  };

  const build = (fromScene = false) => {
    const stage = view.nextStage;
    const r = dispatch({ type: 'build-stage', worldId: world.id, venueId: venue.id });
    if (!r.ok) {
      if (!fromScene) {
        playSfx('invalid');
        setMessage(r.message);
      }
      return r;
    }
    if (!scene) playSfx('bomb');
    setJustBuilt(stage?.name ?? null);
    window.setTimeout(() => setJustBuilt(null), 1200);
    if (view.progress.stagesDone + 1 === view.stagesTotal) {
      if (!scene) playSfx('win');
      celebrateNow('built');
    }
    return r;
  };

  const upgrade = (fromScene = false) => {
    const r = dispatch({ type: 'upgrade-venue', worldId: world.id, venueId: venue.id });
    if (!r.ok) {
      if (!fromScene) {
        playSfx('invalid');
        setMessage(r.message);
      }
      return r;
    }
    if (!scene) playSfx('win');
    celebrateNow('upgraded');
    return r;
  };

  const items = world.items.filter((i) => venue.categoryIds.includes(i.categoryId)).map((i) => itemView(world, i, player));
  const owned = items.filter((v) => v.state === 'owned').length;

  return (
    <div className="screen venue">
      <ScreenHeader title={venue.name} subtitle={world.name} back="world" backParams={{ worldId: world.id }} />

      {scene && view.phase !== 'locked' && (
        <LivingScene
          scene={scene}
          view={view}
          onBuild={() => build(true)}
          onUpgrade={() => upgrade(true)}
          onPlay={() => navigate('puzzle', { levelId: Math.min(player.unlockedLevel, TOTAL_LEVELS) })}
          onSequenceDone={() => {
            if (pendingCelebrate.current) {
              playSfx('win');
              setCelebrate(pendingCelebrate.current);
              pendingCelebrate.current = null;
            }
          }}
        />
      )}

      <section className={`card venue-hero phase--${view.phase}${scene && view.phase !== 'locked' ? ' is-compact' : ''}`} style={{ background: `linear-gradient(135deg, ${world.theme.from}cc, ${world.theme.to}aa)` }}>
        <span className={`venue-hero__icon${justBuilt ? ' is-building' : ''}`}>
          <Icon name={view.phase === 'locked' ? 'lock' : venue.icon} size={40} />
        </span>
        <div>
          <span className={`phase-pill phase-pill--${view.phase}`}>
            {PHASE_LABEL[view.phase]}
            {built && ` · Level ${view.progress.level}/${view.maxLevel}`}
          </span>
          <p>{venue.description}</p>
          {view.phase === 'locked' && <StatusLine status={view.unlock} />}
        </div>
      </section>

      {/* ---------- Construction ---------- */}
      {!built && (
        <section className="card construction">
          <h3 className="card-title">Construction</h3>
          <div className="xp__row">
            <span>
              {view.progress.stagesDone} / {view.stagesTotal} stages built
            </span>
            <span>{Math.round((view.progress.stagesDone / view.stagesTotal) * 100)}%</span>
          </div>
          <ProgressBar value={view.progress.stagesDone} max={view.stagesTotal} label="Construction progress" />
          <ol className="build-stages">
            {venue.buildStages.map((stage, i) => {
              const done = i < view.progress.stagesDone;
              const current = i === view.progress.stagesDone;
              return (
                <li key={stage.name} className={`${done ? 'is-done' : ''}${current ? ' is-current' : ''}${justBuilt === stage.name ? ' just-built' : ''}`}>
                  <span className="build-stages__num">{done ? '✓' : i + 1}</span>
                  <span className="build-stages__name">{stage.name}</span>
                  {!done && (
                    <span className="cost">
                      {stage.stars > 0 && (
                        <>
                          <StarIcon size={14} /> {stage.stars}
                        </>
                      )}{' '}
                      {stage.coins > 0 && (
                        <>
                          <CoinIcon size={14} /> {stage.coins}
                        </>
                      )}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
          {view.phase !== 'locked' && view.nextStage && (
            <button className="btn btn--primary btn--wide" onClick={() => build()}>
              <Icon name="bolt" size={18} /> Build: {view.nextStage.name}
            </button>
          )}
          {view.phase !== 'locked' && view.nextStage && (player.stars < view.nextStage.stars || player.coins < view.nextStage.coins) && (
            <p className="purchase__warn">Not enough {player.stars < view.nextStage.stars ? 'stars' : 'coins'} yet: win puzzle levels to earn more.</p>
          )}
        </section>
      )}

      {/* ---------- Upgrades ---------- */}
      {built && (
        <section className="card">
          <h3 className="card-title">Upgrades</h3>
          <div className="level-dots" aria-label={`Venue level ${view.progress.level} of ${view.maxLevel}`}>
            {Array.from({ length: view.maxLevel }, (_, i) => (
              <span key={i} className={i < view.progress.level ? 'is-on' : ''}>
                Lv {i + 1}
                <small>{venue.displaySlots[i]} spots</small>
              </span>
            ))}
          </div>
          {view.nextUpgrade ? (
            <>
              <p>
                Next: <b>{view.nextUpgrade.name}</b> — {venue.displaySlots[view.progress.level]} display spots
              </p>
              <p className="cost">
                <StarIcon size={16} /> {view.nextUpgrade.stars} <CoinIcon size={16} /> {view.nextUpgrade.coins.toLocaleString()}
                {!view.upgradeLevelMet && <span className="muted"> · needs level {view.nextUpgrade.requiresLevel} completed</span>}
              </p>
              {view.upgradeLevelMet && (
                <button className="btn btn--gold btn--wide" onClick={() => upgrade()}>
                  Upgrade to level {view.progress.level + 1}
                </button>
              )}
            </>
          ) : (
            <p className="status status--open">✓ Fully upgraded</p>
          )}
        </section>
      )}

      {/* ---------- Display areas ---------- */}
      {built && (
        <section className="card">
          <h3 className="card-title">
            Display areas ({view.progress.displays.filter(Boolean).length}/{view.slots})
          </h3>
          <div className="slot-grid">
            {view.progress.displays.map((id, slot) => {
              const v = id ? items.find((x) => x.item.id === id) : undefined;
              return v ? (
                <button key={slot} className={`slot is-filled rarity-glow--${v.item.rarity}`} onClick={() => setSlotPick(slot)}>
                  <ItemArt item={v.item} category={v.category} size={56} />
                  <span>{v.item.name}</span>
                </button>
              ) : (
                <button key={slot} className="slot" onClick={() => setSlotPick(slot)}>
                  <span className="slot__plus">+</span>
                  <span>Spot {slot + 1}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* ---------- Interactions ---------- */}
      {built ? (
        venue.features.map((f, i) => <VenueFeaturePanel key={i} world={world} venue={venue} feature={f} />)
      ) : (
        <section className="card">
          <h3 className="card-title">Unlocks when built</h3>
          <div className="chip-grid">
            {['Display areas', ...venue.features.map((f) => FEATURE_NAME[f.kind])].map((n) => (
              <span key={n} className="chip chip--soft">
                {n}
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="card">
        <h3 className="card-title">Coming later</h3>
        <div className="chip-grid">
          {venue.experiences.map((e) => (
            <span key={e} className="chip chip--soft chip--future">
              {e}
            </span>
          ))}
        </div>
      </section>

      <div className="section-head">
        <h2 className="section-title">Items for this venue</h2>
        <span className="muted small">
          {owned}/{items.length} owned
        </span>
      </div>
      <section className="item-grid">
        {items.map((v) => (
          <ItemTile key={v.item.id} view={v} />
        ))}
      </section>

      {slotPick !== null && (
        <SlotActions
          slot={slotPick}
          itemId={view.progress.displays[slotPick]}
          onClose={() => setSlotPick(null)}
          onRemove={() => {
            dispatch({ type: 'clear-display', worldId: world.id, venueId: venue.id, slot: slotPick });
            setSlotPick(null);
          }}
          onView={(itemId) => navigate('item', { itemId })}
          picker={
            <ItemPicker
              world={world}
              venue={venue}
              slot={slotPick}
              onClose={(m) => {
                setSlotPick(null);
                if (m) setMessage(m);
              }}
            />
          }
        />
      )}

      {message && (
        <Modal onClose={() => setMessage(null)}>
          <h2>Not yet</h2>
          <p className="muted">{message}</p>
          <button className="btn btn--primary btn--wide" onClick={() => setMessage(null)}>
            OK
          </button>
        </Modal>
      )}

      {celebrate && (
        <Celebration
          eyebrow={celebrate === 'built' ? 'Construction complete!' : 'Venue upgraded!'}
          title={celebrate === 'built' ? `${venue.name} is open` : `${venue.name} · Level ${view.progress.level}`}
          art={
            <span className="badge-medal" style={{ background: `linear-gradient(135deg, ${world.theme.from}, ${world.theme.to})` }}>
              <Icon name={venue.icon} size={56} />
            </span>
          }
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

/** Tapping a slot: empty → choose an item; filled → view, swap or remove. */
function SlotActions({
  slot,
  itemId,
  onClose,
  onRemove,
  onView,
  picker,
}: {
  slot: number;
  itemId: string | null;
  onClose: () => void;
  onRemove: () => void;
  onView: (id: string) => void;
  picker: ReactNode;
}) {
  const [swap, setSwap] = useState(false);
  if (!itemId || swap) return <>{picker}</>;
  return (
    <Modal onClose={onClose}>
      <div className="picker">
        <p className="eyebrow">Spot {slot + 1}</p>
        <div className="result__actions">
          <button className="btn btn--primary btn--wide" onClick={() => onView(itemId)}>
            View item
          </button>
          <button className="btn btn--ghost btn--wide" onClick={() => setSwap(true)}>
            Swap item
          </button>
          <button className="btn btn--ghost btn--wide" onClick={onRemove}>
            Remove from display
          </button>
        </div>
      </div>
    </Modal>
  );
}
