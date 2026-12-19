import { useState } from 'react';
import { AcquireActions } from '../components/collection';
import { SlotPicker } from '../components/display';
import { CoinIcon, Icon } from '../components/Icon';
import { Modal, ScreenHeader } from '../components/ui';
import { ItemArt, StatusLine } from '../components/worlds';
import { itemView } from '../economy/collection';
import { venueView } from '../economy/construction';
import { useNav } from '../state/nav';
import { usePlayer } from '../state/player';
import { RARITY_LABEL } from '../worlds/labels';
import { findItem } from '../worlds/registry';
import { describeCondition } from '../worlds/unlocks';

/** Product / vehicle details with every action available for it. */
export function ItemScreen({ itemId }: { itemId?: string }) {
  const { player, dispatch } = usePlayer();
  const { navigate } = useNav();
  const [picking, setPicking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const found = itemId ? findItem(itemId) : undefined;

  if (!found) {
    return (
      <div className="screen">
        <ScreenHeader title="Item not found" back="collection" />
        <p className="muted">This item doesn't exist.</p>
      </div>
    );
  }

  const { world, item } = found;
  const view = itemView(world, item, player);
  const sub = view.category.subcategories.find((s) => s.id === item.subcategoryId);
  const venue = view.location;
  const venueState = venue ? venueView(world, venue, player) : undefined;
  const built = !!venueState && venueState.progress.level > 0;

  return (
    <div className="screen item-detail">
      <ScreenHeader title={item.name} subtitle={`${view.category.name} · ${sub?.name ?? ''}`} back="category" backParams={{ worldId: world.id, categoryId: item.categoryId }} />

      <section className={`card item-hero rarity-glow--${item.rarity}`}>
        <ItemArt item={item} category={view.category} size={140} />
        <span className={`rarity-tag rarity--${item.rarity}`}>{RARITY_LABEL[item.rarity]}</span>
        <p className="item-hero__desc">{item.description}</p>
        {view.state === 'owned' ? <span className="status status--open">✓ In your inventory</span> : <StatusLine status={view.status} />}
        <AcquireActions view={view} />
      </section>

      {item.specs && (
        <section className="card">
          <h3 className="card-title">Specs</h3>
          <dl className="spec-table">
            {Object.entries(item.specs).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="card">
        <h3 className="card-title">Details</h3>
        <dl className="spec-table">
          <div>
            <dt>World</dt>
            <dd>{world.name}</dd>
          </div>
          <div>
            <dt>How to get it</dt>
            <dd>
              {view.method === 'purchase' ? (
                <>
                  Buy with coins · <CoinIcon size={14} /> {view.price?.toLocaleString()}
                </>
              ) : (
                `Earn it: ${describeCondition(item.unlock, world)}`
              )}
            </dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{view.state === 'owned' ? `Owned (${view.owned?.method === 'purchase' ? 'bought' : 'earned'})` : { ready: 'Ready to collect', 'for-sale': 'For sale', locked: 'Locked', upcoming: 'Coming soon' }[view.state]}</dd>
          </div>
          <div>
            <dt>Displayed in</dt>
            <dd>{venue?.name ?? '—'}</dd>
          </div>
          <div>
            <dt>On display</dt>
            <dd>{view.displayed ? `Yes, spot ${view.displayed.slot + 1}` : 'No'}</dd>
          </div>
          {item.customizable && (
            <div>
              <dt>Customizable</dt>
              <dd>{item.customizable.join(', ')} (customization studio coming later)</dd>
            </div>
          )}
        </dl>
      </section>

      {world.modules
        ?.filter((m) => m.itemView)
        .map((m) => (
          <button key={m.id} className="btn btn--primary btn--wide" onClick={() => navigate('module', { worldId: world.id, moduleId: m.id, view: m.itemView, itemId: item.id })}>
            <Icon name={m.icon} size={18} /> Open in {m.title}
          </button>
        ))}

      {venue && (
        <section className="card display-panel">
          <h3 className="card-title">Display</h3>
          {view.state !== 'owned' ? (
            <p className="muted">Own this item to display it in the {venue.name}.</p>
          ) : !built ? (
            <p className="muted">Build the {venue.name} to put this item on display.</p>
          ) : view.displayed ? (
            <p>
              On display in the {venue.name}, spot {view.displayed.slot + 1}.
            </p>
          ) : (
            <p className="muted">Not on display yet.</p>
          )}
          <div className="result__actions">
            {view.state === 'owned' && built && (
              <button className="btn btn--primary btn--wide" onClick={() => setPicking(true)}>
                {view.displayed ? 'Move to another spot' : `Display in ${venue.name}`}
              </button>
            )}
            {view.displayed && (
              <button
                className="btn btn--ghost btn--wide"
                onClick={() => {
                  const r = dispatch({ type: 'clear-display', worldId: world.id, venueId: view.displayed!.venueId, slot: view.displayed!.slot });
                  if (!r.ok) setMessage(r.message);
                }}
              >
                Remove from display
              </button>
            )}
            <button className="btn btn--ghost btn--wide" onClick={() => navigate('venue', { worldId: world.id, venueId: venue.id })}>
              <Icon name={venue.icon} size={18} /> Go to {venue.name}
            </button>
          </div>
        </section>
      )}

      {picking && venue && (
        <SlotPicker
          world={world}
          venue={venue}
          itemId={item.id}
          onClose={(m) => {
            setPicking(false);
            if (m) setMessage(m);
          }}
        />
      )}
      {message && (
        <Modal onClose={() => setMessage(null)}>
          <h2>Can't do that</h2>
          <p className="muted">{message}</p>
          <button className="btn btn--primary btn--wide" onClick={() => setMessage(null)}>
            OK
          </button>
        </Modal>
      )}
    </div>
  );
}
