import { goalSummary } from '../data/goalText';
import { Icon } from '../components/Icon';
import { ProgressBar, StarRating } from '../components/ui';
import { getLevel, TOTAL_LEVELS } from '../data/levels';
import { MODULES } from '../data/modules';
import { StatusLine, WorldSwitcher } from '../components/worlds';
import { getWorld } from '../worlds/registry';
import { worldCollection } from '../economy/collection';
import { PHASE_LABEL, venueView } from '../economy/construction';
import { useNav } from '../state/nav';
import { usePlayer } from '../state/player';
import { levelInfo, totalLevelStars } from '../state/progression';

export function HomeScreen() {
  const { player } = usePlayer();
  const { navigate } = useNav();
  const xp = levelInfo(player.xp);
  const nextLevel = getLevel(player.unlockedLevel);
  const levelStars = totalLevelStars(player);
  const completed = Object.keys(player.levelStars).length;
  const world = getWorld(player.activeWorld);
  const progress = worldCollection(world, player);

  return (
    <div className="screen home">
      <WorldSwitcher />
      <section className="hero card">
        <div className="hero__text">
          <p className="eyebrow">Welcome back</p>
          <h1>{player.name}</h1>
          <div className="xp">
            <div className="xp__row">
              <span>Player level {xp.level}</span>
              <span>
                {xp.intoLevel} / {xp.needed} XP
              </span>
            </div>
            <ProgressBar value={xp.intoLevel} max={xp.needed} label="Experience" />
          </div>
        </div>
        <div className="hero__play">
          <button className="btn btn--play" onClick={() => navigate('puzzle', { levelId: nextLevel.id })}>
            <Icon name="play" size={28} />
            <span>
              Play
              <small>Level {nextLevel.id}</small>
            </span>
          </button>
          <p className="hero__goal">
            {goalSummary(nextLevel)} · {nextLevel.moves} moves
          </p>
        </div>
      </section>

      <section className="stats-row">
        <div className="stat-card card">
          <span className="stat-card__value">
            {completed}/{TOTAL_LEVELS}
          </span>
          <span className="stat-card__label">Levels cleared</span>
          <ProgressBar value={completed} max={TOTAL_LEVELS} label="Levels cleared" />
        </div>
        <div className="stat-card card">
          <span className="stat-card__value">
            {levelStars}/{TOTAL_LEVELS * 3}
          </span>
          <span className="stat-card__label">Level stars</span>
          <StarRating value={completed ? Math.round(levelStars / completed) : 0} size={16} />
        </div>
        <div className="stat-card card">
          <span className="stat-card__value">{player.stats.gamesWon}</span>
          <span className="stat-card__label">Wins</span>
          <span className="stat-card__sub">{player.stats.gamesPlayed} games played</span>
        </div>
      </section>

      <div className="section-head">
        <h2 className="section-title">{world.name}</h2>
        <button className="link-btn" onClick={() => navigate('world')}>
          {progress.owned}/{progress.total} collected · View all
        </button>
      </div>
      <section className="venue-strip">
        {world.venues.map((v) => {
          const vv = venueView(world, v, player);
          return (
            <button key={v.id} className={`venue-chip${vv.phase === 'locked' ? ' is-locked' : ''}`} onClick={() => navigate('venue', { worldId: world.id, venueId: v.id })}>
              <span className="venue-chip__icon">
                <Icon name={vv.phase === 'locked' ? 'lock' : v.icon} size={22} />
              </span>
              <span className="venue-chip__name">{v.name}</span>
              {vv.phase === 'locked' ? <StatusLine status={vv.unlock} compact /> : <span className={`phase-pill phase-pill--${vv.phase}`}>{PHASE_LABEL[vv.phase]}</span>}
            </button>
          );
        })}
      </section>

      {world.modules?.map((mod) => (
        <section key={mod.id} className="venue-strip" aria-label={mod.title}>
          {mod.entries.map((e) => (
            <button key={e.view} className="venue-chip" onClick={() => navigate('module', { worldId: world.id, moduleId: mod.id, view: e.view })}>
              <span className="venue-chip__icon">
                <Icon name={e.icon} size={22} />
              </span>
              <span className="venue-chip__name">{e.title}</span>
            </button>
          ))}
        </section>
      ))}

      <h2 className="section-title">Explore GadgetsHub</h2>
      <section className="module-grid">
        {MODULES.map((m) => (
          <button
            key={m.id}
            className="module-card"
            style={{ background: `linear-gradient(135deg, ${m.gradient[0]}, ${m.gradient[1]})` }}
            onClick={() => navigate(m.id)}
          >
            <span className="module-card__icon">
              <Icon name={m.icon} size={26} />
            </span>
            <span className="module-card__title">{m.title}</span>
            <span className="module-card__tag">{m.id === 'quiz' ? world.quizLabel : m.tagline}</span>
            {m.milestone > 1 && <span className="module-card__soon">Soon</span>}
          </button>
        ))}
      </section>
    </div>
  );
}
