import type { ScreenId } from '../data/modules';
import { worldCollection } from '../economy/collection';
import { useNav } from '../state/nav';
import { usePlayer } from '../state/player';
import { WORLDS } from '../worlds/registry';
import { Icon, type IconName } from './Icon';

const ITEMS: { id: ScreenId; label: string; icon: IconName }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'map', label: 'Levels', icon: 'map' },
  { id: 'world', label: 'Worlds', icon: 'globe' },
  { id: 'collection', label: 'Collection', icon: 'grid' },
  { id: 'profile', label: 'Profile', icon: 'user' },
];

/** Thumb-friendly bottom bar on phones; becomes a side rail on wide screens (see CSS). */
export function BottomNav() {
  const { route, navigate } = useNav();
  const { player } = usePlayer();
  // Items ready to collect + rewards ready to claim, across all worlds.
  const pending = WORLDS.reduce((n, w) => {
    const c = worldCollection(w, player);
    return n + c.ready + c.claimable.length;
  }, 0);
  return (
    <nav className="bottom-nav" aria-label="Main">
      {ITEMS.map((it) => {
        const active =
          route.screen === it.id ||
          (it.id === 'map' && route.screen === 'puzzle') ||
          (it.id === 'world' && (route.screen === 'venue' || route.screen === 'module')) ||
          (it.id === 'collection' && ['category', 'item', 'inventory'].includes(route.screen));
        return (
          <button
            key={it.id}
            className={`bottom-nav__item${active ? ' is-active' : ''}`}
            onClick={() => navigate(it.id)}
            aria-current={active ? 'page' : undefined}
          >
            <span className="bottom-nav__icon">
              <Icon name={it.icon} size={22} />
              {it.id === 'collection' && pending > 0 && <span className="nav-badge">{pending > 99 ? '99+' : pending}</span>}
            </span>
            <span>{it.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
