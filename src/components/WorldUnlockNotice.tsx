import { useEffect } from 'react';
import { playSfx } from '../audio/sfx';
import { useNav } from '../state/nav';
import { usePlayer } from '../state/player';
import { WORLDS } from '../worlds/registry';
import { worldStatus } from '../worlds/unlocks';
import { Modal } from './ui';
import { WorldEmblem } from './worlds';

/**
 * Celebrates a newly opened world once. Waits while a puzzle is on screen so
 * it never covers the level result dialog.
 */
export function WorldUnlockNotice() {
  const { player, setActiveWorld, markWorldAnnounced } = usePlayer();
  const { route, navigate } = useNav();
  const fresh = route.screen === 'puzzle' ? undefined : WORLDS.find((w) => !player.worldsAnnounced.includes(w.id) && worldStatus(w, player).state === 'unlocked');

  useEffect(() => {
    if (fresh) playSfx('win');
  }, [fresh]);

  if (!fresh) return null;

  return (
    <Modal>
      <div className="world-unlocked">
        <p className="eyebrow">New world unlocked!</p>
        <WorldEmblem world={fresh} size={96} />
        <h2>{fresh.name}</h2>
        <p className="muted">{fresh.description}</p>
        <ul className="world-unlocked__facts">
          <li>{fresh.categories.length} collections</li>
          <li>{fresh.items.length} items</li>
          <li>{fresh.venues.length} places to build</li>
        </ul>
        <div className="result__actions">
          <button
            className="btn btn--primary btn--wide"
            onClick={() => {
              setActiveWorld(fresh.id);
              navigate('world', { worldId: fresh.id });
            }}
          >
            Explore {fresh.name}
          </button>
          <button className="btn btn--ghost btn--wide" onClick={() => markWorldAnnounced(fresh.id)}>
            Later
          </button>
        </div>
      </div>
    </Modal>
  );
}
