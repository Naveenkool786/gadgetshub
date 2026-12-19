import { CoinIcon, Icon, StarIcon } from '../components/Icon';
import { ProgressBar, ScreenHeader } from '../components/ui';
import { StatusLine, WorldEmblem, WorldSwitcher } from '../components/worlds';
import { useNav } from '../state/nav';
import { usePlayer } from '../state/player';
import { getWorld } from '../worlds/registry';
import { categoryProgress, worldCollection } from '../economy/collection';
import { PHASE_LABEL, venueView } from '../economy/construction';
import { worldStatus } from '../worlds/unlocks';

/** Overview of one world: venues to build and collections to complete. */
export function WorldHubScreen({ worldId }: { worldId?: string }) {
  const { player } = usePlayer();
  const { navigate } = useNav();
  const world = getWorld(worldId ?? player.activeWorld);
  const status = worldStatus(world, player);
  const collection = worldCollection(world, player);
  const open = status.state === 'unlocked';

  return (
    <div className="screen world-hub">
      <ScreenHeader title={world.name} subtitle={world.tagline} />
      <WorldSwitcher onSwitched={(w) => navigate('world', { worldId: w.id })} />

      <section className="card world-hero" style={{ background: `linear-gradient(135deg, ${world.theme.from}cc, ${world.theme.to}aa)` }}>
        <WorldEmblem world={world} size={64} />
        <div className="world-hero__text">
          <p>{world.description}</p>
          {open ? (
            <>
              <div className="xp__row">
                <span>Collection</span>
                <span>
                  {collection.owned} / {collection.total} collected
                </span>
              </div>
              <ProgressBar value={collection.owned} max={collection.total} label="Items collected" />
              <button className="btn btn--ghost btn--sm" onClick={() => navigate('collection', { worldId: world.id })}>
                <Icon name="grid" size={16} /> Open collection{collection.ready ? ` · ${collection.ready} new` : ''}
              </button>
            </>
          ) : (
            <>
              <StatusLine status={status} />
              <button className="btn btn--primary" onClick={() => navigate('puzzle', { levelId: player.unlockedLevel })}>
                <Icon name="play" size={18} /> Play level {player.unlockedLevel}
              </button>
            </>
          )}
        </div>
      </section>

      {world.modules?.map((m) => (
        <section key={m.id} className="module-entries">
          <h2 className="section-title">{m.title}</h2>
          <div className="module-entry-grid">
            {m.entries.map((e) => (
              <button key={e.view} className="module-entry card" onClick={() => navigate('module', { worldId: world.id, moduleId: m.id, view: e.view })}>
                <span className="module-entry__icon" style={{ background: `linear-gradient(135deg, ${world.theme.from}, ${world.theme.to})` }}>
                  <Icon name={e.icon} size={22} />
                </span>
                <span className="module-entry__body">
                  <b>{e.title}</b>
                  <small>{e.description}</small>
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}

      <h2 className="section-title">Places to build</h2>
      <section className="venue-list">
        {world.venues.map((v) => {
          const vv = venueView(world, v, player);
          const items = world.items.filter((i) => v.categoryIds.includes(i.categoryId)).length;
          return (
            <button key={v.id} className={`venue-card card${vv.phase === 'locked' ? ' is-locked' : ''}`} onClick={() => navigate('venue', { worldId: world.id, venueId: v.id })}>
              <span className="venue-card__icon" style={{ background: `linear-gradient(135deg, ${world.theme.from}, ${world.theme.to})` }}>
                <Icon name={v.icon} size={28} />
              </span>
              <span className="venue-card__body">
                <span className="venue-card__name">{v.name}</span>
                <span className="venue-card__meta">
                  {items} items · {vv.progress.level > 0 ? `Level ${vv.progress.level}/${vv.maxLevel}` : `${vv.progress.stagesDone}/${vv.stagesTotal} stages built`}
                </span>
                {vv.phase === 'locked' ? <StatusLine status={vv.unlock} compact /> : <span className={`phase-pill phase-pill--${vv.phase}`}>{PHASE_LABEL[vv.phase]}</span>}
                {vv.phase === 'building' && <ProgressBar value={vv.progress.stagesDone} max={vv.stagesTotal} label="Construction" />}
              </span>
              <Icon name="back" size={18} className="chev" />
            </button>
          );
        })}
      </section>

      <h2 className="section-title">Collections</h2>
      <section className="category-grid">
        {world.categories.map((c) => {
          const cp = categoryProgress(world, c.id, player);
          return (
            <button key={c.id} className="category-tile card" onClick={() => navigate('category', { worldId: world.id, categoryId: c.id })}>
              <span className="category-tile__icon" style={{ background: c.color }}>
                <Icon name={c.icon} size={24} />
              </span>
              <h3>{c.name}</h3>
              <p className="muted">{c.subcategories.map((s) => s.name).join(' · ')}</p>
              <div className="xp__row">
                <span>{cp.claimed ? '✓ Complete' : cp.ready ? `${cp.ready} ready to collect` : 'Collected'}</span>
                <span>
                  {cp.owned}/{cp.total}
                </span>
              </div>
              <ProgressBar value={cp.owned} max={cp.total} label={`${c.name} collected`} />
              <p className="category-tile__reward">
                Complete: <CoinIcon size={16} /> {c.completionReward.coins.toLocaleString()} <StarIcon size={16} /> {c.completionReward.stars} · “{c.completionReward.badge}” badge
              </p>
            </button>
          );
        })}
      </section>
    </div>
  );
}
