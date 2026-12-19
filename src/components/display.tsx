import { playSfx } from '../audio/sfx';
import { itemView } from '../economy/collection';
import { venueView } from '../economy/construction';
import { usePlayer } from '../state/player';
import type { Venue, WorldDefinition } from '../worlds/types';
import { RARITY_LABEL } from '../worlds/labels';
import { Icon } from './Icon';
import { Modal } from './ui';
import { ItemArt } from './worlds';

/** Choose which display slot of a venue an item goes into. */
export function SlotPicker({ world, venue, itemId, onClose }: { world: WorldDefinition; venue: Venue; itemId: string; onClose: (message?: string) => void }) {
  const { player, dispatch } = usePlayer();
  const view = venueView(world, venue, player);
  const pick = (slot: number) => {
    const r = dispatch({ type: 'display-item', worldId: world.id, venueId: venue.id, slot, itemId });
    if (r.ok) playSfx('upgrade');
    onClose(r.ok ? undefined : r.message);
  };
  return (
    <Modal onClose={() => onClose()}>
      <div className="picker">
        <p className="eyebrow">{venue.name}</p>
        <h2>Choose a display spot</h2>
        <div className="slot-grid">
          {view.progress.displays.map((id, slot) => {
            const occupant = id ? world.items.find((i) => i.id === id) : undefined;
            return (
              <button key={slot} className={`slot${occupant ? ' is-filled' : ''}`} onClick={() => pick(slot)}>
                {occupant ? (
                  <>
                    <ItemArt item={occupant} category={world.categories.find((c) => c.id === occupant.categoryId)!} size={48} />
                    <span>{occupant.id === itemId ? 'Here now' : `Replace ${occupant.name}`}</span>
                  </>
                ) : (
                  <>
                    <Icon name="play" size={20} />
                    <span>Spot {slot + 1} (empty)</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
        <button className="btn btn--ghost btn--wide" onClick={() => onClose()}>
          Cancel
        </button>
      </div>
    </Modal>
  );
}

/** Choose an owned item for an empty (or occupied) display slot. */
export function ItemPicker({ world, venue, slot, onClose }: { world: WorldDefinition; venue: Venue; slot: number; onClose: (message?: string) => void }) {
  const { player, dispatch } = usePlayer();
  const candidates = world.items.filter((i) => venue.categoryIds.includes(i.categoryId) && player.inventory.owned[i.id]).map((i) => itemView(world, i, player));
  const pick = (itemId: string) => {
    const r = dispatch({ type: 'display-item', worldId: world.id, venueId: venue.id, slot, itemId });
    if (r.ok) playSfx('upgrade');
    onClose(r.ok ? undefined : r.message);
  };
  return (
    <Modal onClose={() => onClose()}>
      <div className="picker">
        <p className="eyebrow">
          {venue.name} · spot {slot + 1}
        </p>
        <h2>Put an item on display</h2>
        {candidates.length ? (
          <ul className="pick-list">
            {candidates.map((v) => (
              <li key={v.item.id}>
                <button onClick={() => pick(v.item.id)}>
                  <ItemArt item={v.item} category={v.category} size={44} />
                  <span className="pick-list__body">
                    <b>{v.item.name}</b>
                    <small>
                      {RARITY_LABEL[v.item.rarity]}
                      {v.displayed ? (v.displayed.venueId === venue.id ? ` · now in spot ${v.displayed.slot + 1}` : ' · on display elsewhere') : ''}
                    </small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">You don't own any items for this venue yet. Collect or buy some first.</p>
        )}
        <button className="btn btn--ghost btn--wide" onClick={() => onClose()}>
          Cancel
        </button>
      </div>
    </Modal>
  );
}
