import { useState, type CSSProperties } from 'react';
import { playSfx } from '../audio/sfx';
import { useNav } from '../state/nav';
import { usePlayer } from '../state/player';
import { WORLDS } from '../worlds/registry';
import type { CollectibleItem, CollectionCategory, WorldDefinition } from '../worlds/types';
import { worldStatus, type UnlockStatus } from '../worlds/unlocks';
import { CoinIcon, Icon } from './Icon';
import { Modal, ProgressBar } from './ui';

/** Gradient tile with the world's icon, used on switchers and cards. */
export function WorldEmblem({ world, size = 44 }: { world: WorldDefinition; size?: number }) {
  return (
    <span className="world-emblem" style={{ width: size, height: size, background: `linear-gradient(135deg, ${world.theme.from}, ${world.theme.to})` }}>
      <Icon name={world.icon} size={size * 0.55} />
    </span>
  );
}

/**
 * Segmented control for switching worlds. Locked worlds stay visible
 * (a teaser) and explain how to open them.
 */
export function WorldSwitcher({ onSwitched }: { onSwitched?: (world: WorldDefinition) => void }) {
  const { player, setActiveWorld } = usePlayer();
  const { navigate } = useNav();
  const [lockedInfo, setLockedInfo] = useState<{ world: WorldDefinition; status: UnlockStatus } | null>(null);

  return (
    <>
      <div className="world-switcher" role="tablist" aria-label="Game worlds">
        {WORLDS.map((w) => {
          const status = worldStatus(w, player);
          const active = player.activeWorld === w.id;
          const locked = status.state !== 'unlocked';
          return (
            <button
              key={w.id}
              role="tab"
              aria-selected={active}
              className={`world-tab${active ? ' is-active' : ''}${locked ? ' is-locked' : ''}`}
              style={{ '--tab-from': w.theme.from, '--tab-to': w.theme.to } as CSSProperties}
              onClick={() => {
                if (locked) {
                  setLockedInfo({ world: w, status });
                  return;
                }
                if (setActiveWorld(w.id)) {
                  playSfx('click');
                  onSwitched?.(w);
                }
              }}
            >
              <Icon name={locked ? 'lock' : w.icon} size={20} />
              <span className="world-tab__long">{w.name}</span>
              <span className="world-tab__short">{w.shortName}</span>
            </button>
          );
        })}
      </div>

      {lockedInfo && (
        <Modal onClose={() => setLockedInfo(null)}>
          <div className="world-locked">
            <WorldEmblem world={lockedInfo.world} size={72} />
            <h2>{lockedInfo.world.name}</h2>
            <p className="muted">{lockedInfo.world.description}</p>
            <StatusLine status={lockedInfo.status} />
            <div className="result__actions">
              <button
                className="btn btn--primary btn--wide"
                onClick={() => {
                  setLockedInfo(null);
                  navigate('puzzle', { levelId: player.unlockedLevel });
                }}
              >
                <Icon name="play" size={18} /> Play level {player.unlockedLevel}
              </button>
              <button
                className="btn btn--ghost btn--wide"
                onClick={() => {
                  setLockedInfo(null);
                  navigate('world', { worldId: lockedInfo.world.id });
                }}
              >
                Preview this world
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}

/** One-line status: unlocked, requirement + progress bar, price, or "coming soon". */
export function StatusLine({ status, compact = false }: { status: UnlockStatus; compact?: boolean }) {
  switch (status.state) {
    case 'unlocked':
      return <span className="status status--open">✓ Unlocked</span>;
    case 'purchasable':
      return (
        <span className="status status--buy">
          <CoinIcon size={16} /> {status.price.toLocaleString()} · shop opens soon
        </span>
      );
    case 'upcoming':
      return <span className="status status--soon">{status.reason}</span>;
    case 'locked':
      return (
        <span className={`status status--locked${compact ? ' is-compact' : ''}`}>
          <span className="status__row">
            <Icon name="lock" size={14} /> {status.reason}
            {status.progress && (
              <b>
                {status.progress.current}/{status.progress.target}
              </b>
            )}
          </span>
          {status.progress && !compact && <ProgressBar value={status.progress.current} max={status.progress.target} label={status.reason} />}
        </span>
      );
  }
}

/** Generated badge art for an item until its illustration exists. */
export function ItemArt({ item, category, size = 64 }: { item: CollectibleItem; category: CollectionCategory; size?: number }) {
  return (
    <span
      className={`item-art rarity--${item.rarity}`}
      style={{ width: size, height: size, background: `linear-gradient(145deg, ${category.color}, color-mix(in srgb, ${category.color} 55%, #0f172a))` }}
      aria-hidden="true"
    >
      <Icon name={category.icon} size={size * 0.5} strokeWidth={1.8} />
    </span>
  );
}
