import { Icon } from '../components/Icon';
import { ScreenHeader } from '../components/ui';
import type { ModuleInfo } from '../data/modules';
import { useNav } from '../state/nav';
import { usePlayer } from '../state/player';

/**
 * Real screen for modules scheduled in later milestones: shows what the
 * module will do and, where data already exists, a live preview of it.
 */
export function ComingSoonScreen({ module }: { module: ModuleInfo }) {
  const { navigate } = useNav();
  const { player } = usePlayer();

  return (
    <div className="screen">
      <ScreenHeader title={module.title} subtitle={module.tagline} />

      <section className="card soon-card" style={{ background: `linear-gradient(135deg, ${module.gradient[0]}, ${module.gradient[1]})` }}>
        <span className="soon-card__icon">
          <Icon name={module.icon} size={40} />
        </span>
        <div>
          <p className="eyebrow">Arriving in Milestone {module.milestone}</p>
          <ul className="soon-card__list">
            {module.planned.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      </section>


      <section className="card soon-cta">
        <p>
          Meanwhile, win puzzle levels to stock up. You have <b>{player.coins.toLocaleString()} coins</b> and <b>{player.stars} stars</b> ready to spend
          when this opens.
        </p>
        <button className="btn btn--primary" onClick={() => navigate('puzzle', { levelId: player.unlockedLevel })}>
          <Icon name="play" size={18} /> Play level {player.unlockedLevel}
        </button>
      </section>
    </div>
  );
}
