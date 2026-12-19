import { useState } from 'react';
import { categoryProgress, itemView } from '../economy/collection';
import { useNow } from '../hooks/useNow';
import { useNav } from '../state/nav';
import { usePlayer } from '../state/player';
import { RARITIES, type CollectibleItem, type Venue, type VenueFeature, type WorldDefinition } from '../worlds/types';
import { RARITY_LABEL } from '../worlds/labels';
import { CollectedCount } from './collection';
import { Icon } from './Icon';
import { ItemArt } from './worlds';

/** Small deterministic hash so boards look stable between renders. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
}

const TOWNS = ['Riverside', 'Hill View', 'Port Coral', 'Sunvale', 'Lakeshore', 'Maple Junction', 'Old Market', 'Skyline Park', 'Greenfield', 'Harbour Point'];
const CITIES = ['Aurora City', 'Bay Harbor', 'Cedar Falls', 'Dune Valley', 'Emerald Coast', 'Frostpeak', 'Golden Sands', 'Highland'];
const STATUSES = ['On time', 'On time', 'Boarding', 'On time', 'Delayed 5 min', 'Now boarding'];

/** Owned items whose collections this venue shows. */
function ownedHere(world: WorldDefinition, venue: Venue, owned: Record<string, unknown>): CollectibleItem[] {
  return world.items.filter((i) => venue.categoryIds.includes(i.categoryId) && owned[i.id]);
}

export function InfoBoard({ world, venue, feature }: { world: WorldDefinition; venue: Venue; feature: Extract<VenueFeature, { kind: 'info-board' }> }) {
  const { player } = usePlayer();
  const now = useNow(30000);
  const vehicles = ownedHere(world, venue, player.inventory.owned);
  const start = Math.ceil(now / (5 * 60000)) * 5 * 60000;
  const rows = vehicles.slice(0, 8).map((v, i) => {
    const h = hash(v.id);
    const time = new Date(start + i * 12 * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    const dest = feature.mode === 'flights' ? CITIES[h % CITIES.length] : TOWNS[h % TOWNS.length];
    const where = feature.mode === 'flights' ? `Gate ${String.fromCharCode(65 + (h % 4))}${1 + (h % 9)}` : `${venue.id === 'bus-terminal' ? 'Bay' : 'Platform'} ${1 + (h % 6)}`;
    return { id: v.id, time, name: v.name, dest, where, status: STATUSES[(h + Math.floor(now / 600000)) % STATUSES.length] };
  });
  return (
    <section className="card feature">
      <h3 className="card-title">
        <Icon name={feature.mode === 'flights' ? 'plane' : venue.icon} size={18} /> {feature.title}
      </h3>
      {rows.length ? (
        <div className="led-board" role="table" aria-label={feature.title}>
          <div className="led-board__row led-board__head" role="row">
            <span>Time</span>
            <span>{feature.mode === 'flights' ? 'Aircraft' : 'Service'}</span>
            <span>To</span>
            <span>{feature.mode === 'flights' ? 'Gate' : 'Stop'}</span>
            <span>Status</span>
          </div>
          {rows.map((r) => (
            <div key={r.id} className="led-board__row" role="row">
              <span>{r.time}</span>
              <span>{r.name}</span>
              <span>{r.dest}</span>
              <span>{r.where}</span>
              <span className={r.status.startsWith('Delayed') ? 'is-late' : ''}>{r.status}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="muted">No services yet. Collect vehicles for this venue to fill the board.</p>
      )}
      <p className="muted small">{vehicles.length} of your vehicles run from here. Every vehicle you collect joins the timetable.</p>
    </section>
  );
}

export function Compare({ world, feature }: { world: WorldDefinition; feature: Extract<VenueFeature, { kind: 'compare' }> }) {
  const { player } = usePlayer();
  const candidates = world.items.filter((i) => feature.subcategoryIds.includes(i.subcategoryId) && player.inventory.owned[i.id] && i.specs);
  const [a, setA] = useState(candidates[0]?.id ?? '');
  const [b, setB] = useState(candidates[1]?.id ?? '');
  const ia = candidates.find((i) => i.id === a);
  const ib = candidates.find((i) => i.id === b);
  const names = feature.subcategoryIds.map((sid) => world.categories.flatMap((c) => c.subcategories).find((s) => s.id === sid)?.name).join(' & ');
  const keys = [...new Set([...Object.keys(ia?.specs ?? {}), ...Object.keys(ib?.specs ?? {})])];

  return (
    <section className="card feature">
      <h3 className="card-title">
        <Icon name="grid" size={18} /> Compare {names}
      </h3>
      {candidates.length < 2 ? (
        <p className="muted">Own at least two {names.toLowerCase()} to compare them side by side ({candidates.length} owned).</p>
      ) : (
        <>
          <div className="compare-pickers">
            <select value={a} onChange={(e) => setA(e.target.value)} aria-label="First item">
              {candidates.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <span>vs</span>
            <select value={b} onChange={(e) => setB(e.target.value)} aria-label="Second item">
              {candidates.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <table className="compare-table">
            <thead>
              <tr>
                <th />
                <th>{ia?.name}</th>
                <th>{ib?.name}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>Rarity</th>
                <td>{ia && RARITY_LABEL[ia.rarity]}</td>
                <td>{ib && RARITY_LABEL[ib.rarity]}</td>
              </tr>
              {keys.map((k) => (
                <tr key={k}>
                  <th>{k}</th>
                  <td>{ia?.specs?.[k] ?? '—'}</td>
                  <td>{ib?.specs?.[k] ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

/** Featured item of the day: displayed items first, rarest first, rotating daily. */
export function Showcase({ world, venue }: { world: WorldDefinition; venue: Venue }) {
  const { player } = usePlayer();
  const { navigate } = useNav();
  const now = useNow(60000);
  const owned = ownedHere(world, venue, player.inventory.owned).map((i) => itemView(world, i, player));
  const rank = (r: string) => RARITIES.indexOf(r as (typeof RARITIES)[number]);
  const pool = [...owned].sort((x, y) => Number(!!y.displayed) - Number(!!x.displayed) || rank(y.item.rarity) - rank(x.item.rarity));
  const top = pool.filter((v) => !!v.displayed === !!pool[0]?.displayed && v.item.rarity === pool[0]?.item.rarity);
  const featured = top.length ? top[Math.floor(now / 86400000) % top.length] : undefined;

  return (
    <section className="card feature showcase">
      <h3 className="card-title">
        <Icon name="trophy" size={18} /> Featured showcase
      </h3>
      {featured ? (
        <button className={`showcase__item rarity-glow--${featured.item.rarity}`} onClick={() => navigate('item', { itemId: featured.item.id })}>
          <ItemArt item={featured.item} category={featured.category} size={96} />
          <span>
            <span className={`rarity-tag rarity--${featured.item.rarity}`}>{RARITY_LABEL[featured.item.rarity]}</span>
            <b>{featured.item.name}</b>
            <small>{featured.item.description}</small>
          </span>
        </button>
      ) : (
        <p className="muted">Collect an item for this venue to feature it here.</p>
      )}
    </section>
  );
}

const RIVALS: [string, number][] = [
  ['A. Mehra', 84.215],
  ['L. Fontaine', 85.902],
  ['K. Osei', 87.344],
  ['S. Tanaka', 88.71],
  ['M. Rivera', 90.058],
];

const LAP_BY_RARITY: Record<string, number> = { common: 95.4, uncommon: 92.1, rare: 89.6, epic: 86.3, legendary: 83.9 };

export function Leaderboard({ world, venue, feature }: { world: WorldDefinition; venue: Venue; feature: Extract<VenueFeature, { kind: 'leaderboard' }> }) {
  const { player } = usePlayer();
  const racers = ownedHere(world, venue, player.inventory.owned);
  const best = racers.reduce<CollectibleItem | undefined>((b, r) => (!b || LAP_BY_RARITY[r.rarity] < LAP_BY_RARITY[b.rarity] ? r : b), undefined);
  const rows = [...RIVALS.map(([name, t]) => ({ name, car: 'Rival team', t, you: false }))];
  if (best) rows.push({ name: player.name, car: best.name, t: LAP_BY_RARITY[best.rarity] + (hash(best.id) % 500) / 1000, you: true });
  rows.sort((x, y) => x.t - y.t);
  const fmt = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(3).padStart(6, '0')}`;

  return (
    <section className="card feature">
      <h3 className="card-title">
        <Icon name="flag" size={18} /> {feature.title}
      </h3>
      <ol className="leaderboard">
        {rows.map((r, i) => (
          <li key={`${r.name}-${i}`} className={r.you ? 'is-you' : ''}>
            <span className="leaderboard__pos">{i + 1}</span>
            <span className="leaderboard__name">
              {r.name}
              <small>{r.car}</small>
            </span>
            <span className="leaderboard__time">{fmt(r.t)}</span>
          </li>
        ))}
      </ol>
      <p className="muted small">{best ? 'Your lap uses your fastest racer. Rarer racers lap quicker.' : 'Collect a racer to set your first practice lap.'} Sample rivals; live time trials arrive in a later milestone.</p>
    </section>
  );
}

export function ProgressPanel({ world, venue }: { world: WorldDefinition; venue: Venue }) {
  const { player } = usePlayer();
  const { navigate } = useNav();
  return (
    <section className="card feature">
      <h3 className="card-title">
        <Icon name="target" size={18} /> Collection progress
      </h3>
      <div className="progress-list">
        {venue.categoryIds.map((cid) => {
          const cat = world.categories.find((c) => c.id === cid)!;
          const cp = categoryProgress(world, cid, player);
          return (
            <button key={cid} className="progress-list__row" onClick={() => navigate('category', { worldId: world.id, categoryId: cid })}>
              <span className="dot" style={{ background: cat.color }} />
              <span className="progress-list__body">
                <b>{cat.name}</b>
                <CollectedCount owned={cp.owned} total={cp.total} />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function VenueFeaturePanel({ world, venue, feature }: { world: WorldDefinition; venue: Venue; feature: VenueFeature }) {
  switch (feature.kind) {
    case 'info-board':
      return <InfoBoard world={world} venue={venue} feature={feature} />;
    case 'compare':
      return <Compare world={world} feature={feature} />;
    case 'showcase':
      return <Showcase world={world} venue={venue} />;
    case 'leaderboard':
      return <Leaderboard world={world} venue={venue} feature={feature} />;
    case 'progress':
      return <ProgressPanel world={world} venue={venue} />;
  }
}
