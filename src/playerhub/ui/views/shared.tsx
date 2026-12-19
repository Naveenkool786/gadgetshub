import { Icon } from '../../../components/Icon';
import { StatusLine } from '../../../components/worlds';
import { useNav } from '../../../state/nav';
import { usePlayer } from '../../../state/player';
import { usePH } from '../context';
import { usePlayerHubOpen } from './hooks';

export function LockedBanner() {
  const { status, world } = usePlayerHubOpen();
  const { player } = usePlayer();
  const { navigate } = useNav();
  return (
    <section className="card ph-locked">
      <Icon name="lock" size={28} />
      <div>
        <b>{world.name} is locked</b>
        <StatusLine status={status} />
        <button className="btn btn--primary btn--sm" onClick={() => navigate('puzzle', { levelId: player.unlockedLevel })}>
          <Icon name="play" size={16} /> Play level {player.unlockedLevel}
        </button>
      </div>
    </section>
  );
}

export function EmptyRoster() {
  const { go } = usePH();
  return (
    <section className="card">
      <p>You don't own a fighter yet. Collect one from the Character Collection.</p>
      <button className="btn btn--primary btn--sm" onClick={() => go('roster')}>
        Open Character Collection
      </button>
    </section>
  );
}
