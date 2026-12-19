import { CoinIcon, Icon, StarIcon } from '../../../components/Icon';
import { CollectedCount } from '../../../components/collection';
import { ProgressBar } from '../../../components/ui';
import { ACHIEVEMENTS } from '../../../economy/achievements';
import { worldCollection } from '../../../economy/collection';
import { useNav } from '../../../state/nav';
import { usePlayer } from '../../../state/player';
import { getStyle } from '../../characters/roster';
import { canUpgrade, xpToNext } from '../../progression';
import { MAX_CHARACTER_LEVEL } from '../../config';
import { usePH } from '../context';
import { PHHeader } from '../parts';
import { Portrait } from '../Portrait';
import { LockedBanner } from './shared';
import { useFighter, usePlayerHubOpen } from './hooks';

const MODES = [
  { view: 'roster', title: 'Character Collection', text: 'Unlock and collect fighters', icon: 'users' },
  { view: 'training', title: 'Training', text: 'Playable: earn character XP', icon: 'fist' },
  { view: 'duel', title: 'Duel Mode', text: '1v1, best of three', icon: 'target' },
  { view: 'team', title: 'Team Battle', text: 'Build your 3-fighter team', icon: 'shield' },
  { view: 'championship', title: 'Championship', text: 'Five tiers to the title', icon: 'trophy' },
  { view: 'arena', title: 'Fighting Arena', text: '3D arena preview', icon: 'sparkle' },
] as const;

/** 1. PlayerHub Home */
export function HomeView() {
  const { player } = usePlayer();
  const { navigate } = useNav();
  const { go } = usePH();
  const { world, open } = usePlayerHubOpen();
  const { fighter, progress, costume } = useFighter();
  const col = worldCollection(world, player);
  const earned = ACHIEVEMENTS.filter((a) => a.worldId === 'playerhub' && player.achievements[a.id]).length;

  return (
    <div className="screen">
      <PHHeader title="PlayerHub" subtitle="Fighters & heroes" back="world" />
      {!open && <LockedBanner />}

      <section className="card ph-hero">
        {fighter && costume ? <Portrait profile={fighter} costume={costume} size={130} /> : <div className="ph-hero__empty"><Icon name="users" size={48} /></div>}
        <div className="ph-hero__body">
          {fighter && progress ? (
            <>
              <p className="eyebrow">Your fighter</p>
              <h2>{fighter.name}</h2>
              <p className="muted">
                “{fighter.alias}” · {getStyle(fighter.style)!.name}
              </p>
              <div className="xp__row">
                <span>Level {progress.level}</span>
                <span>{progress.level >= MAX_CHARACTER_LEVEL ? 'Max level' : canUpgrade(progress) ? 'Ready to upgrade!' : `${progress.xp} / ${xpToNext(progress.level)} XP`}</span>
              </div>
              <ProgressBar value={progress.level >= MAX_CHARACTER_LEVEL ? 1 : progress.xp} max={progress.level >= MAX_CHARACTER_LEVEL ? 1 : xpToNext(progress.level)} label="Character XP" />
              <div className="ph-hero__actions">
                <button className="btn btn--primary btn--sm" onClick={() => go('training')}>
                  <Icon name="fist" size={16} /> Train
                </button>
                {canUpgrade(progress) && (
                  <button className="btn btn--gold btn--sm" onClick={() => go('upgrade', fighter.id)}>
                    Upgrade
                  </button>
                )}
                <button className="btn btn--ghost btn--sm" onClick={() => go('character', fighter.id)}>
                  Profile
                </button>
                <button className="btn btn--ghost btn--sm" onClick={() => go('select', 'home')}>
                  Change
                </button>
              </div>
            </>
          ) : (
            <>
              <h2>Build your roster</h2>
              <p className="muted">{open ? 'Collect your first fighter to start training.' : `Preview the ${world.items.length} fighters waiting in PlayerHub.`}</p>
              <button className="btn btn--primary btn--sm" onClick={() => go('roster')}>
                Character Collection
              </button>
            </>
          )}
        </div>
      </section>

      <section className="stats-row">
        <div className="stat-card card">
          <CollectedCount owned={col.owned} total={col.total} label="fighters" />
        </div>
        <div className="stat-card card">
          <span className="stat-card__value">
            {earned}/{ACHIEVEMENTS.filter((a) => a.worldId === 'playerhub').length}
          </span>
          <span className="stat-card__label">Achievements</span>
        </div>
        <div className="stat-card card">
          <span className="stat-card__value">{player.playerhub.championshipTier}/5</span>
          <span className="stat-card__label">Championship tiers</span>
        </div>
      </section>

      <h2 className="section-title">Modes</h2>
      <section className="module-entry-grid">
        {MODES.map((m) => (
          <button key={m.view} className="module-entry card" onClick={() => go(m.view)}>
            <span className="module-entry__icon ph-grad">
              <Icon name={m.icon} size={22} />
            </span>
            <span className="module-entry__body">
              <b>{m.title}</b>
              <small>{m.text}</small>
            </span>
          </button>
        ))}
      </section>

      <h2 className="section-title">Achievements</h2>
      <section className="card">
        <ul className="ph-achievements">
          {ACHIEVEMENTS.filter((a) => a.worldId === 'playerhub').map((a) => (
            <li key={a.id} className={player.achievements[a.id] ? 'is-earned' : ''}>
              <span className="badge-medal badge-medal--sm">
                <Icon name={player.achievements[a.id] ? 'trophy' : 'lock'} size={18} />
              </span>
              <span>
                <b>{a.name}</b>
                <small>{a.description}</small>
              </span>
              <span className="ph-achievements__reward">
                {a.reward.coins > 0 && (
                  <>
                    <CoinIcon size={14} /> {a.reward.coins}
                  </>
                )}{' '}
                {a.reward.stars > 0 && (
                  <>
                    <StarIcon size={14} /> {a.reward.stars}
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <button className="btn btn--ghost btn--wide" onClick={() => navigate('collection', { worldId: world.id })}>
        Open the shared Collection view
      </button>
    </div>
  );
}
