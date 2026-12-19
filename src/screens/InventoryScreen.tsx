import { useState } from 'react';
import { CollectedCount } from '../components/collection';
import { CoinIcon, HeartIcon, Icon, StarIcon } from '../components/Icon';
import { ScreenHeader } from '../components/ui';
import { WorldEmblem } from '../components/worlds';
import { worldCollection } from '../economy/collection';
import { BOOSTER_INFO } from '../economy/types';
import { useNow } from '../hooks/useNow';
import { useNav } from '../state/nav';
import { usePlayer } from '../state/player';
import { livesNow, MAX_LIVES } from '../state/progression';
import { WORLDS } from '../worlds/registry';
import type { BoosterId } from '../worlds/types';

/** Everything the player owns, plus a history of every transaction. */
export function InventoryScreen() {
  const { player } = usePlayer();
  const { navigate } = useNav();
  const now = useNow(10000);
  const [showAll, setShowAll] = useState(false);
  const inv = player.inventory;
  const history = showAll ? inv.transactions : inv.transactions.slice(0, 10);

  return (
    <div className="screen">
      <ScreenHeader title="Inventory" subtitle="Everything you own" back="collection" />

      <section className="wallet">
        <div className="card wallet__item">
          <CoinIcon size={30} />
          <b>{player.coins.toLocaleString()}</b>
          <span>Coins</span>
        </div>
        <div className="card wallet__item">
          <StarIcon size={30} />
          <b>{player.stars}</b>
          <span>Stars</span>
        </div>
        <div className="card wallet__item">
          <HeartIcon size={30} />
          <b>
            {livesNow(player, now).lives}/{MAX_LIVES}
          </b>
          <span>Lives</span>
        </div>
      </section>

      <h2 className="section-title">Collections</h2>
      <section className="venue-list">
        {WORLDS.map((w) => {
          const c = worldCollection(w, player);
          return (
            <button key={w.id} className="card inv-world" onClick={() => navigate('collection', { worldId: w.id })}>
              <WorldEmblem world={w} size={48} />
              <span className="inv-world__body">
                <b>{w.name}</b>
                <CollectedCount owned={c.owned} total={c.total} label={w.id === 'transport' ? 'vehicles' : 'products'} />
              </span>
            </button>
          );
        })}
      </section>

      <h2 className="section-title">Boosters</h2>
      <section className="card">
        <ul className="booster-list">
          {(Object.keys(BOOSTER_INFO) as BoosterId[]).map((b) => (
            <li key={b}>
              <span className="booster-list__icon">
                <Icon name="bolt" size={22} />
              </span>
              <span>
                <b>{BOOSTER_INFO[b].name}</b>
                <small>{BOOSTER_INFO[b].description}</small>
              </span>
              <span className="booster-list__count">×{inv.boosters[b]}</span>
            </li>
          ))}
        </ul>
        <p className="muted small">Earned from collection rewards. Using boosters in puzzles arrives in a later milestone.</p>
      </section>

      <h2 className="section-title">Badges ({inv.badges.length})</h2>
      <section className="card">
        {inv.badges.length ? (
          <ul className="badge-list">
            {inv.badges.map((b) => (
              <li key={b.id}>
                <span className="badge-medal badge-medal--sm">
                  <Icon name="trophy" size={22} />
                </span>
                <span>
                  <b>{b.name}</b>
                  <small>
                    {WORLDS.find((w) => w.id === b.worldId)?.name} · {b.kind === 'collection' ? 'Collection badge' : 'Achievement'}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Complete a collection and claim its reward to earn your first badge.</p>
        )}
      </section>

      <h2 className="section-title">Transaction history</h2>
      <section className="card">
        {history.length ? (
          <ul className="tx-list">
            {history.map((t) => (
              <li key={t.id}>
                <span className="tx-list__label">
                  {t.label}
                  <small>{new Date(t.at).toLocaleString()}</small>
                </span>
                <span className="tx-list__amounts">
                  {t.coins !== 0 && (
                    <span className={t.coins > 0 ? 'plus' : 'minus'}>
                      {t.coins > 0 ? '+' : ''}
                      {t.coins.toLocaleString()} <CoinIcon size={14} />
                    </span>
                  )}
                  {t.stars !== 0 && (
                    <span className={t.stars > 0 ? 'plus' : 'minus'}>
                      {t.stars > 0 ? '+' : ''}
                      {t.stars} <StarIcon size={14} />
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No transactions yet.</p>
        )}
        {inv.transactions.length > 10 && (
          <button className="btn btn--ghost btn--sm" onClick={() => setShowAll((s) => !s)}>
            {showAll ? 'Show latest 10' : `Show all ${inv.transactions.length}`}
          </button>
        )}
      </section>
    </div>
  );
}
