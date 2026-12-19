import { useState, type CSSProperties } from 'react';
import { AcquireActions } from '../../../components/collection';
import { Icon } from '../../../components/Icon';
import { Modal, ProgressBar } from '../../../components/ui';
import { StatusLine } from '../../../components/worlds';
import { itemView } from '../../../economy/collection';
import { usePlayer } from '../../../state/player';
import { RARITY_LABEL } from '../../../worlds/labels';
import { describeCondition } from '../../../worlds/unlocks';
import { DIVISIONS, getCharacter, getDivision, getStyle } from '../../characters/roster';
import { MAX_CHARACTER_LEVEL } from '../../config';
import { canUpgrade, characterProgress, statsAt, xpToNext } from '../../progression';
import { usePH } from '../context';
import { CharacterCard, PHHeader, StatBars } from '../parts';
import { Portrait } from '../Portrait';
import { EmptyRoster, LockedBanner } from './shared';
import { usePlayerHubOpen } from './hooks';

/** 2. Character Collection */
export function RosterView() {
  const { player } = usePlayer();
  const { go } = usePH();
  const { world, open } = usePlayerHubOpen();
  const [division, setDivision] = useState<string>('all');
  const views = world.items.map((i) => itemView(world, i, player)).filter((v) => division === 'all' || v.item.categoryId === division);

  return (
    <div className="screen">
      <PHHeader title="Character Collection" subtitle={`${world.items.filter((i) => player.inventory.owned[i.id]).length} / ${world.items.length} fighters`} />
      {!open && <LockedBanner />}
      <div className="chip-grid filter-row" role="group" aria-label="Filter by division">
        {[{ id: 'all', name: 'All divisions' }, ...DIVISIONS].map((d) => (
          <button key={d.id} className={`chip chip--filter${division === d.id ? ' is-on' : ''}`} aria-pressed={division === d.id} onClick={() => setDivision(d.id)}>
            {d.name}
          </button>
        ))}
      </div>
      <section className="ph-grid">
        {views.map((v) => {
          const profile = getCharacter(v.item.id)!;
          return <CharacterCard key={v.item.id} profile={profile} view={v} level={v.state === 'owned' ? characterProgress(player, profile.id).level : undefined} onClick={() => go('character', profile.id)} />;
        })}
      </section>
    </div>
  );
}

/** 3. Character Details */
export function CharacterView({ characterId }: { characterId?: string }) {
  const { player, dispatch } = usePlayer();
  const { go } = usePH();
  const { world } = usePlayerHubOpen();
  const [msg, setMsg] = useState<string | null>(null);
  const profile = characterId ? getCharacter(characterId) : undefined;
  if (!profile) {
    return (
      <div className="screen">
        <PHHeader title="Character not found" back="roster" />
      </div>
    );
  }
  const item = world.items.find((i) => i.id === profile.id)!;
  const view = itemView(world, item, player);
  const owned = view.state === 'owned';
  const prog = characterProgress(player, profile.id);
  const costume = profile.costumes.find((c) => c.id === prog.costume) ?? profile.costumes[0];
  const div = getDivision(profile.division)!;
  const style = getStyle(profile.style)!;
  const level = owned ? prog.level : 1;
  const selected = player.playerhub.selectedFighter === profile.id;

  return (
    <div className="screen ph-detail">
      <PHHeader title={profile.name} subtitle={`“${profile.alias}”`} back="roster" />
      <section className={`card ph-detail__hero rarity-glow--${profile.rarity}`} style={{ '--div': div.color } as CSSProperties}>
        <Portrait profile={profile} costume={costume} size={190} locked={!owned && view.state !== 'ready'} />
        <div className="ph-detail__info">
          <span className={`rarity-tag rarity--${profile.rarity}`}>{RARITY_LABEL[profile.rarity]}</span>
          <dl className="spec-table">
            <div>
              <dt>Division</dt>
              <dd>{div.name}</dd>
            </div>
            <div>
              <dt>Fighting style</dt>
              <dd>{style.name}</dd>
            </div>
            <div>
              <dt>Origin</dt>
              <dd>{profile.origin}</dd>
            </div>
            <div>
              <dt>Height · build</dt>
              <dd>
                {profile.appearance.heightCm} cm · {profile.appearance.build}
              </dd>
            </div>
            <div>
              <dt>Presentation</dt>
              <dd>{profile.gender}</dd>
            </div>
            <div>
              <dt>3D model</dt>
              <dd>{profile.model.status === 'ready' ? 'Ready' : 'Placeholder (pro model planned)'}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="card">
        <h3 className="card-title">Biography</h3>
        <p>{profile.bio}</p>
        <p className="muted small">{style.description}</p>
      </section>

      {owned ? (
        <section className="card">
          <h3 className="card-title">Level {prog.level}</h3>
          <div className="xp__row">
            <span>Character XP</span>
            <span>{prog.level >= MAX_CHARACTER_LEVEL ? 'Max level' : canUpgrade(prog) ? 'Ready to upgrade!' : `${prog.xp} / ${xpToNext(prog.level)}`}</span>
          </div>
          <ProgressBar value={prog.level >= MAX_CHARACTER_LEVEL ? 1 : prog.xp} max={prog.level >= MAX_CHARACTER_LEVEL ? 1 : xpToNext(prog.level)} label="Character XP" />
          <p className="muted small">
            {prog.trainingSessions} training session{prog.trainingSessions === 1 ? '' : 's'} · best combo {prog.bestCombo}
          </p>
          <div className="ph-actions">
            <button
              className="btn btn--primary btn--sm"
              onClick={() => {
                const r = dispatch({ type: 'select-fighter', characterId: profile.id });
                if (r.ok) go('training');
                else setMsg(r.message);
              }}
            >
              <Icon name="fist" size={16} /> Train
            </button>
            <button className="btn btn--gold btn--sm" onClick={() => go('upgrade', profile.id)}>
              Upgrade
            </button>
            <button className="btn btn--ghost btn--sm" onClick={() => go('costumes', profile.id)}>
              Costumes
            </button>
            <button
              className="btn btn--ghost btn--sm"
              disabled={selected}
              onClick={() => {
                const r = dispatch({ type: 'select-fighter', characterId: profile.id });
                if (!r.ok) setMsg(r.message);
              }}
            >
              {selected ? '✓ Selected fighter' : 'Set as my fighter'}
            </button>
          </div>
        </section>
      ) : (
        <section className="card ph-unlock">
          <h3 className="card-title">How to unlock</h3>
          <p>{describeCondition(profile.unlock, world)}</p>
          <StatusLine status={view.status} />
          <AcquireActions view={view} />
        </section>
      )}

      <section className="card">
        <h3 className="card-title">Stats{owned ? ` at level ${level}` : ' (level 1)'}</h3>
        <StatBars stats={statsAt(profile, level)} />
      </section>

      <section className="card">
        <h3 className="card-title">Special abilities</h3>
        <ul className="ph-specials">
          {profile.specials.map((s) => {
            const ready = owned && prog.level >= s.unlockLevel;
            return (
              <li key={s.id} className={ready ? 'is-ready' : ''}>
                <span className="ph-specials__icon">
                  <Icon name={s.kind === 'projectile' ? 'bolt' : s.kind === 'buff' ? 'shield' : s.kind === 'counter' ? 'refresh' : 'fist'} size={20} />
                </span>
                <span>
                  <b>{s.name}</b>
                  <small>
                    {s.description} · {s.energyCost} energy{s.power ? ` · power ${s.power}` : ''}
                    {s.knockdown ? ' · knockdown' : ''}
                  </small>
                </span>
                <span className="ph-specials__lvl">{ready ? '✓' : `Lv ${s.unlockLevel}`}</span>
              </li>
            );
          })}
        </ul>
      </section>

      {msg && (
        <Modal onClose={() => setMsg(null)}>
          <p>{msg}</p>
          <button className="btn btn--primary btn--wide" onClick={() => setMsg(null)}>
            OK
          </button>
        </Modal>
      )}
    </div>
  );
}

/** 4. Character Selection */
export function SelectView({ returnTo = 'home' }: { returnTo?: string }) {
  const { player, dispatch } = usePlayer();
  const { go } = usePH();
  const { owned } = useOwned();
  return (
    <div className="screen">
      <PHHeader title="Choose your fighter" subtitle="Used for training, duels and the Championship" back={returnTo} />
      {owned.length === 0 ? (
        <EmptyRoster />
      ) : (
        <section className="ph-grid">
          {owned.map((c) => (
            <CharacterCard
              key={c.id}
              profile={c}
              level={characterProgress(player, c.id).level}
              selected={player.playerhub.selectedFighter === c.id}
              onClick={() => {
                if (dispatch({ type: 'select-fighter', characterId: c.id }).ok) go(returnTo);
              }}
            />
          ))}
        </section>
      )}
    </div>
  );
}

function useOwned() {
  const { player } = usePlayer();
  const { world } = usePlayerHubOpen();
  return { owned: world.items.filter((i) => player.inventory.owned[i.id]).map((i) => getCharacter(i.id)!) };
}
