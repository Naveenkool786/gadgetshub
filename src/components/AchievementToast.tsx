import { useEffect, useRef, useState } from 'react';
import { playSfx } from '../audio/sfx';
import { getAchievement } from '../economy/achievements';
import { usePlayer } from '../state/player';
import { CoinIcon, Icon, StarIcon } from './Icon';

/**
 * App-wide notice when a shared achievement is earned (by any action, in any
 * world). Watches the saved achievements, so it needs no wiring per screen.
 */
export function AchievementToast() {
  const { player } = usePlayer();
  const seen = useRef<Set<string>>(new Set(Object.keys(player.achievements)));
  const [queue, setQueue] = useState<string[]>([]);

  useEffect(() => {
    const fresh = Object.keys(player.achievements).filter((id) => !seen.current.has(id));
    if (!fresh.length) return;
    fresh.forEach((id) => seen.current.add(id));
    setQueue((q) => [...q, ...fresh]);
    playSfx('coin');
  }, [player.achievements]);

  useEffect(() => {
    if (!queue.length) return;
    const t = window.setTimeout(() => setQueue((q) => q.slice(1)), 3200);
    return () => window.clearTimeout(t);
  }, [queue]);

  const current = queue[0] ? getAchievement(queue[0]) : undefined;
  if (!current) return null;
  return (
    <div className="achievement-toast" role="status" aria-live="polite">
      <span className="badge-medal badge-medal--sm">
        <Icon name="trophy" size={20} />
      </span>
      <span className="achievement-toast__body">
        <small>Achievement unlocked</small>
        <b>{current.name}</b>
      </span>
      <span className="achievement-toast__reward">
        {current.reward.coins > 0 && (
          <>
            +{current.reward.coins} <CoinIcon size={14} />
          </>
        )}
        {current.reward.stars > 0 && (
          <>
            {' '}
            +{current.reward.stars} <StarIcon size={14} />
          </>
        )}
      </span>
    </div>
  );
}
