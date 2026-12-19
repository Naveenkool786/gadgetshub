import { useState, type CSSProperties } from 'react';
import { playSfx } from '../audio/sfx';
import { Celebration, CollectedCount, RewardSummary } from '../components/collection';
import { CoinIcon, Icon, StarIcon } from '../components/Icon';
import { ScreenHeader } from '../components/ui';
import { StatusLine } from '../components/worlds';
import { categoryProgress, worldCollection } from '../economy/collection';
import type { TxReward } from '../economy/transactions';
import { useNav } from '../state/nav';
import { usePlayer } from '../state/player';
import { getWorld, WORLDS } from '../worlds/registry';
import type { CollectionCategory } from '../worlds/types';
import { worldStatus } from '../worlds/unlocks';

/** Gadgets Collection / Transport Collection: one screen for any world. */
export function CollectionScreen({ worldId }: { worldId?: string }) {
  const { player, dispatch } = usePlayer();
  const { navigate } = useNav();
  const world = getWorld(worldId ?? player.activeWorld);
  const summary = worldCollection(world, player);
  const status = worldStatus(world, player);
  const [celebration, setCelebration] = useState<{ category: CollectionCategory; reward: TxReward } | null>(null);
  const [collectedAll, setCollectedAll] = useState<number | null>(null);

  const claim = (category: CollectionCategory) => {
    const r = dispatch({ type: 'claim-collection', worldId: world.id, categoryId: category.id });
    if (r.ok && r.reward) {
      playSfx('win');
      setCelebration({ category, reward: r.reward });
    }
  };

  const collectAll = () => {
    let n = 0;
    for (const item of world.items) {
      if (dispatch({ type: 'collect-item', itemId: item.id }).ok) n++;
    }
    if (n) {
      playSfx('upgrade');
      setCollectedAll(n);
    }
  };

  return (
    <div className="screen collection">
      <ScreenHeader title="Collection" subtitle={world.name}>
        <button className="btn btn--ghost btn--sm" onClick={() => navigate('inventory')}>
          <Icon name="grid" size={16} /> Inventory
        </button>
      </ScreenHeader>

      <div className="world-switcher" role="tablist" aria-label="Collections by world">
        {WORLDS.map((w) => (
          <button
            key={w.id}
            role="tab"
            aria-selected={w.id === world.id}
            className={`world-tab${w.id === world.id ? ' is-active' : ''}`}
            style={{ '--tab-from': w.theme.from, '--tab-to': w.theme.to } as CSSProperties}
            onClick={() => navigate('collection', { worldId: w.id })}
          >
            <Icon name={w.icon} size={18} />
            <span>{w.id === 'gadgets' ? 'Gadgets' : w.id === 'transport' ? 'Transport' : w.name}</span>
          </button>
        ))}
      </div>

      <section className="card collection-summary" style={{ background: `linear-gradient(135deg, ${world.theme.from}bb, ${world.theme.to}99)` }}>
        <CollectedCount owned={summary.owned} total={summary.total} label={world.id === 'transport' ? 'vehicles collected' : 'products collected'} />
        {status.state !== 'unlocked' && <StatusLine status={status} />}
        <div className="collection-summary__chips">
          <span>
            <Icon name="gift" size={16} /> {summary.claimable.length} reward{summary.claimable.length === 1 ? '' : 's'} to claim
          </span>
          <span>{player.inventory.badges.filter((b) => b.worldId === world.id).length} badges</span>
        </div>
        {summary.ready > 0 && (
          <button className="btn btn--primary btn--wide pulse" onClick={collectAll}>
            Collect {summary.ready} new item{summary.ready === 1 ? '' : 's'}
          </button>
        )}
      </section>

      <h2 className="section-title">Collections</h2>
      <section className="category-list">
        {world.categories.map((c) => {
          const cp = categoryProgress(world, c.id, player);
          return (
            <div key={c.id} className={`category-row card${cp.complete ? ' is-complete' : ''}`}>
              <button className="category-row__main" onClick={() => navigate('category', { worldId: world.id, categoryId: c.id })}>
                <span className="category-tile__icon" style={{ background: c.color }}>
                  <Icon name={c.icon} size={24} />
                </span>
                <span className="category-row__body">
                  <span className="category-row__name">
                    {c.name}
                    {cp.ready > 0 && <span className="pill pill--new">{cp.ready} new</span>}
                  </span>
                  <CollectedCount owned={cp.owned} total={cp.total} />
                </span>
                <Icon name="back" size={18} className="chev" />
              </button>
              <div className="category-row__reward">
                {cp.claimed ? (
                  <span className="status status--open">✓ “{c.completionReward.badge}” badge earned</span>
                ) : cp.complete ? (
                  <button className="btn btn--gold btn--sm pulse" onClick={() => claim(c)}>
                    Claim reward: <CoinIcon size={16} /> {c.completionReward.coins} <StarIcon size={16} /> {c.completionReward.stars}
                  </button>
                ) : (
                  <span className="muted small">
                    Reward: <CoinIcon size={14} /> {c.completionReward.coins.toLocaleString()} · <StarIcon size={14} /> {c.completionReward.stars} · “{c.completionReward.badge}” badge
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {celebration && (
        <Celebration
          eyebrow="Collection complete!"
          title={`“${celebration.reward.badge?.name}” badge`}
          art={
            <span className="badge-medal" style={{ background: celebration.category.color }}>
              <Icon name={celebration.category.icon} size={56} />
            </span>
          }
          onClose={() => setCelebration(null)}
        >
          <p className="muted">You collected every item in {celebration.category.name}.</p>
          <RewardSummary reward={celebration.reward} />
        </Celebration>
      )}

      {collectedAll !== null && (
        <Celebration eyebrow="Items collected" title={`${collectedAll} new item${collectedAll === 1 ? '' : 's'}!`} onClose={() => setCollectedAll(null)} art={<Icon name="gift" size={72} />}>
          <p className="muted">They're in your inventory, ready to display in your venues.</p>
        </Celebration>
      )}
    </div>
  );
}
