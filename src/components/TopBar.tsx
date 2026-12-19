import { formatCountdown, useNow } from '../hooks/useNow';
import { useSound } from '../hooks/useSound';
import { useNav } from '../state/nav';
import { usePlayer } from '../state/player';
import { levelInfo, livesNow, MAX_LIVES } from '../state/progression';
import { CoinIcon, HeartIcon, Icon, StarIcon } from './Icon';
import { StatPill } from './ui';

/** Persistent header: logo, player level, lives, currencies and sound toggle. */
export function TopBar() {
  const { player } = usePlayer();
  const { navigate } = useNav();
  const { muted, toggle } = useSound();
  const now = useNow();
  const { level } = levelInfo(player.xp);
  const lives = livesNow(player, now);

  return (
    <div className="topbar">
      <button className="brand" onClick={() => navigate('home')} aria-label="GadgetsHub home">
        <span className="brand__mark">G</span>
        <span className="brand__name">
          Gadgets<b>Hub</b>
        </span>
      </button>
      <div className="topbar__stats">
        <button className="level-badge" onClick={() => navigate('profile')} aria-label={`Player level ${level}, open profile`}>
          Lv {level}
        </button>
        <div className="stat-pill lives-pill" title="Lives" aria-label={`Lives: ${lives.lives} of ${MAX_LIVES}`}>
          <HeartIcon filled={lives.lives > 0} />
          <span>{lives.lives}</span>
          {lives.nextInMs !== null && <small>{formatCountdown(lives.nextInMs)}</small>}
        </div>
        <StatPill icon={<CoinIcon />} value={player.coins.toLocaleString()} title="Coins" />
        <StatPill icon={<StarIcon />} value={player.stars} title="Stars" />
        <button className="icon-btn icon-btn--bar" onClick={toggle} aria-label={muted ? 'Turn sound on' : 'Mute sound'} aria-pressed={!muted}>
          <Icon name={muted ? 'mute' : 'sound'} size={20} />
        </button>
      </div>
    </div>
  );
}
