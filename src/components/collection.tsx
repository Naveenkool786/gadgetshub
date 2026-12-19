import { useState, type CSSProperties, type ReactNode } from 'react';
import { playSfx } from '../audio/sfx';
import type { ItemView } from '../economy/collection';
import { BOOSTER_INFO } from '../economy/types';
import type { TxReward } from '../economy/transactions';
import { useNav } from '../state/nav';
import { usePlayer } from '../state/player';
import { RARITY_LABEL } from '../worlds/labels';
import type { BoosterId } from '../worlds/types';
import { CoinIcon, Icon, StarIcon } from './Icon';
import { Modal, ProgressBar } from './ui';
import { ItemArt } from './worlds';

/** "12 / 20 collected" with a bar. */
export function CollectedCount({ owned, total, label = 'collected' }: { owned: number; total: number; label?: string }) {
  return (
    <div className="collected">
      <div className="xp__row">
        <span>
          <b>{owned}</b> / {total} {label}
        </span>
        <span>{total ? Math.round((owned / total) * 100) : 0}%</span>
      </div>
      <ProgressBar value={owned} max={total} label={`${owned} of ${total} ${label}`} />
    </div>
  );
}

const STATE_BADGE: Record<ItemView['state'], string> = {
  owned: 'Owned',
  ready: 'Collect!',
  'for-sale': 'For sale',
  locked: 'Locked',
  upcoming: 'Coming soon',
};

/** Grid card used in category lists and venues. Opens item details. */
export function ItemTile({ view }: { view: ItemView }) {
  const { navigate } = useNav();
  return (
    <button className={`item-tile is-${view.state}`} onClick={() => navigate('item', { itemId: view.item.id })} aria-label={`${view.item.name}, ${RARITY_LABEL[view.item.rarity]}, ${STATE_BADGE[view.state]}`}>
      <ItemArt item={view.item} category={view.category} size={72} />
      <span className="item-tile__name">{view.item.name}</span>
      <span className={`rarity-tag rarity--${view.item.rarity}`}>{RARITY_LABEL[view.item.rarity]}</span>
      <span className={`item-tile__state state--${view.state}`}>
        {view.state === 'owned' && '✓ '}
        {view.state === 'locked' && <Icon name="lock" size={12} />}
        {view.state === 'for-sale' && view.price !== undefined ? (
          <>
            <CoinIcon size={14} /> {view.price.toLocaleString()}
          </>
        ) : (
          STATE_BADGE[view.state]
        )}
      </span>
      {view.displayed && <span className="item-tile__shown" title="On display" aria-hidden="true" />}
    </button>
  );
}

/** Full-screen celebration used for collecting, buying, rewards and construction. */
export function Celebration({ eyebrow, title, children, onClose, art }: { eyebrow: string; title: string; children?: ReactNode; onClose: () => void; art?: ReactNode }) {
  return (
    <Modal onClose={onClose}>
      <div className="celebration">
        <div className="confetti" aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} style={{ '--i': i } as CSSProperties} />
          ))}
        </div>
        <p className="eyebrow">{eyebrow}</p>
        {art && <div className="celebration__art">{art}</div>}
        <h2>{title}</h2>
        {children}
        <button className="btn btn--primary btn--wide" onClick={onClose}>
          Awesome!
        </button>
      </div>
    </Modal>
  );
}

export function RewardSummary({ reward }: { reward: TxReward }) {
  return (
    <ul className="result__rewards">
      {reward.coins > 0 && (
        <li>
          <CoinIcon /> +{reward.coins.toLocaleString()}
        </li>
      )}
      {reward.stars > 0 && (
        <li>
          <StarIcon /> +{reward.stars}
        </li>
      )}
      {Object.entries(reward.boosters ?? {}).map(([b, n]) => (
        <li key={b}>
          <Icon name="bolt" size={18} /> +{n} {BOOSTER_INFO[b as BoosterId].name}
        </li>
      ))}
    </ul>
  );
}

/**
 * Collect / Buy buttons for one item, with the purchase confirmation,
 * insufficient-funds message and unlock celebration.
 */
export function AcquireActions({ view }: { view: ItemView }) {
  const { player, dispatch } = usePlayer();
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [celebrate, setCelebrate] = useState<'collected' | 'bought' | null>(null);

  const collect = () => {
    const r = dispatch({ type: 'collect-item', itemId: view.item.id });
    if (r.ok) {
      playSfx('upgrade');
      setCelebrate('collected');
    } else setMessage(r.message);
  };

  const buy = () => {
    const r = dispatch({ type: 'purchase-item', itemId: view.item.id });
    setConfirm(false);
    if (r.ok) {
      playSfx('coin');
      setCelebrate('bought');
    } else {
      playSfx('invalid');
      setMessage(r.message);
    }
  };

  const price = view.price ?? 0;
  const short = Math.max(0, price - player.coins);

  return (
    <>
      {view.state === 'ready' && (
        <button className="btn btn--primary btn--wide pulse" onClick={collect}>
          Collect {view.item.name}
        </button>
      )}
      {view.state === 'for-sale' && (
        <button className="btn btn--gold btn--wide" onClick={() => setConfirm(true)}>
          Buy for <CoinIcon size={18} /> {price.toLocaleString()}
        </button>
      )}

      {confirm && (
        <Modal onClose={() => setConfirm(false)}>
          <div className="purchase">
            <p className="eyebrow">Confirm purchase</p>
            <ItemArt item={view.item} category={view.category} size={96} />
            <h2>{view.item.name}</h2>
            <dl className="purchase__lines">
              <div>
                <dt>Price</dt>
                <dd>
                  <CoinIcon size={16} /> {price.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt>Your coins</dt>
                <dd>
                  <CoinIcon size={16} /> {player.coins.toLocaleString()}
                </dd>
              </div>
              <div className={short ? 'is-short' : ''}>
                <dt>After purchase</dt>
                <dd>{short ? `${short.toLocaleString()} coins short` : (player.coins - price).toLocaleString()}</dd>
              </div>
            </dl>
            {short > 0 && <p className="purchase__warn">Not enough coins. Win puzzle levels or claim collection rewards to earn more.</p>}
            <div className="result__actions">
              <button className="btn btn--gold btn--wide" onClick={buy}>
                {short ? 'Try to buy' : 'Confirm purchase'}
              </button>
              <button className="btn btn--ghost btn--wide" onClick={() => setConfirm(false)}>
                Cancel
              </button>
            </div>
          </div>
        </Modal>
      )}

      {message && (
        <Modal onClose={() => setMessage(null)}>
          <div className="purchase">
            <h2>Can't do that yet</h2>
            <p className="muted">{message}</p>
            <button className="btn btn--primary btn--wide" onClick={() => setMessage(null)}>
              OK
            </button>
          </div>
        </Modal>
      )}

      {celebrate && (
        <Celebration
          eyebrow={celebrate === 'bought' ? 'Purchase complete' : 'New item unlocked'}
          title={view.item.name}
          art={<ItemArt item={view.item} category={view.category} size={120} />}
          onClose={() => setCelebrate(null)}
        >
          <p className="muted">{view.location ? `Display it in the ${view.location.name}.` : 'Added to your inventory.'}</p>
        </Celebration>
      )}
    </>
  );
}
