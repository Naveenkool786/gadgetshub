import { useState } from 'react';
import { CollectedCount, ItemTile } from '../components/collection';
import { CoinIcon, StarIcon } from '../components/Icon';
import { ScreenHeader } from '../components/ui';
import { categoryProgress, itemView, type ItemState } from '../economy/collection';
import { useNav } from '../state/nav';
import { usePlayer } from '../state/player';
import { getWorld } from '../worlds/registry';

type StateFilter = 'all' | 'owned' | 'available' | 'locked';

const FILTERS: { id: StateFilter; label: string; match: (s: ItemState) => boolean }[] = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'owned', label: 'Owned', match: (s) => s === 'owned' },
  { id: 'available', label: 'Available', match: (s) => s === 'ready' || s === 'for-sale' },
  { id: 'locked', label: 'Locked', match: (s) => s === 'locked' || s === 'upcoming' },
];

/** All items of one collection, filterable by sub-type and by state. */
export function CategoryScreen({ worldId, categoryId }: { worldId?: string; categoryId?: string }) {
  const { player } = usePlayer();
  const { navigate } = useNav();
  const world = getWorld(worldId ?? player.activeWorld);
  const category = world.categories.find((c) => c.id === categoryId) ?? world.categories[0];
  const [sub, setSub] = useState<string>('all');
  const [filter, setFilter] = useState<StateFilter>('all');
  const cp = categoryProgress(world, category.id, player);
  const views = world.items.filter((i) => i.categoryId === category.id).map((i) => itemView(world, i, player));
  const shown = views.filter((v) => (sub === 'all' || v.item.subcategoryId === sub) && FILTERS.find((f) => f.id === filter)!.match(v.state));

  return (
    <div className="screen">
      <ScreenHeader title={category.name} subtitle={world.name} back="collection" backParams={{ worldId: world.id }} />

      <section className="card" style={{ borderColor: category.color }}>
        <CollectedCount owned={cp.owned} total={cp.total} />
        <p className="muted small reward-line">
          {cp.claimed ? (
            <>✓ Reward claimed — “{category.completionReward.badge}” badge</>
          ) : (
            <>
              Complete for <CoinIcon size={14} /> {category.completionReward.coins.toLocaleString()} · <StarIcon size={14} /> {category.completionReward.stars} · “
              {category.completionReward.badge}” badge
            </>
          )}
        </p>
        {cp.complete && !cp.claimed && (
          <button className="btn btn--gold btn--wide pulse" onClick={() => navigate('collection', { worldId: world.id })}>
            Claim your reward
          </button>
        )}
      </section>

      <div className="chip-grid filter-row" role="group" aria-label="Filter by type">
        {[{ id: 'all', name: 'All types' }, ...category.subcategories].map((s) => (
          <button key={s.id} className={`chip chip--filter${sub === s.id ? ' is-on' : ''}`} aria-pressed={sub === s.id} onClick={() => setSub(s.id)}>
            {s.name}
          </button>
        ))}
      </div>
      <div className="chip-grid filter-row" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button key={f.id} className={`chip chip--filter${filter === f.id ? ' is-on' : ''}`} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label} ({views.filter((v) => f.match(v.state)).length})
          </button>
        ))}
      </div>

      {shown.length ? (
        <section className="item-grid">
          {shown.map((v) => (
            <ItemTile key={v.item.id} view={v} />
          ))}
        </section>
      ) : (
        <p className="muted empty">No items match these filters.</p>
      )}
    </div>
  );
}
