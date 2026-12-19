import { useEffect, useRef, type CSSProperties } from 'react';
import { GoalIcon } from '../components/Goals';
import { Icon } from '../components/Icon';
import { ScreenHeader, StarRating } from '../components/ui';
import { LEVELS } from '../data/levels';
import { useNav } from '../state/nav';
import { usePlayer } from '../state/player';
import { totalLevelStars } from '../state/progression';

/** Winding path of level nodes. Locked levels are visible but disabled. */
export function LevelMapScreen() {
  const { player } = usePlayer();
  const { navigate } = useNav();
  const currentRef = useRef<HTMLButtonElement>(null);

  // Bring the player's current level into view when the map opens.
  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, []);

  return (
    <div className="screen">
      <ScreenHeader title="Level Map" subtitle={`${totalLevelStars(player)} level stars earned`} />
      <ol className="level-path">
        {LEVELS.map((lv, i) => {
          const locked = lv.id > player.unlockedLevel;
          const stars = player.levelStars[lv.id] ?? 0;
          const current = lv.id === player.unlockedLevel;
          // Zig-zag offset for a map feel: 0, 1, 2, 1, 0, ...
          const offset = [0, 1, 2, 1][i % 4];
          return (
            <li key={lv.id} className="level-path__row" style={{ '--offset': offset } as CSSProperties}>
              <button
                ref={current ? currentRef : undefined}
                className={`level-node${locked ? ' is-locked' : ''}${current ? ' is-current' : ''}${stars ? ' is-done' : ''}`}
                disabled={locked}
                onClick={() => navigate('puzzle', { levelId: lv.id })}
                aria-label={locked ? `Level ${lv.id}, locked` : `Play level ${lv.id}, ${stars} stars`}
              >
                {locked ? <Icon name="lock" size={22} /> : <span className="level-node__num">{lv.id}</span>}
              </button>
              {!locked && (
                <div className="level-node__meta">
                  <StarRating value={stars} size={14} />
                  <span className="level-node__goals">
                    {lv.goals.map((g, gi) => (
                      <GoalIcon key={gi} goal={g} size={20} />
                    ))}
                    {lv.moves} moves
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
