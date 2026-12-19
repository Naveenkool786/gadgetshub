import { useState } from 'react';
import { CoinIcon, Icon, StarIcon } from '../components/Icon';
import { Modal, ProgressBar, ScreenHeader } from '../components/ui';
import { TOTAL_LEVELS } from '../data/levels';
import { useSound } from '../hooks/useSound';
import { usePlayer } from '../state/player';
import { levelInfo, totalLevelStars } from '../state/progression';

export function ProfileScreen() {
  const { player, setName, resetProgress } = usePlayer();
  const { muted, toggle } = useSound();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(player.name);
  const [confirmReset, setConfirmReset] = useState(false);
  const xp = levelInfo(player.xp);
  const winRate = player.stats.gamesPlayed ? Math.round((player.stats.gamesWon / player.stats.gamesPlayed) * 100) : 0;

  const saveName = () => {
    setName(draft);
    setEditing(false);
  };

  const stats: [string, string | number][] = [
    ['Games played', player.stats.gamesPlayed],
    ['Wins', player.stats.gamesWon],
    ['Win rate', `${winRate}%`],
    ['Tiles cleared', player.stats.tilesCleared.toLocaleString()],
    ['Best combo', `x${player.stats.bestCombo}`],
    ['Power-ups built', player.stats.specialsMade],
    ['Levels unlocked', `${player.unlockedLevel}/${TOTAL_LEVELS}`],
    ['Level stars', `${totalLevelStars(player)}/${TOTAL_LEVELS * 3}`],
    ['Playing since', new Date(player.createdAt).toLocaleDateString()],
  ];

  return (
    <div className="screen">
      <ScreenHeader title="Profile" subtitle="Your stats and progress" />

      <section className="card profile-card">
        <div className="avatar" aria-hidden="true">
          {player.name.slice(0, 1).toUpperCase()}
        </div>
        <div className="profile-card__main">
          {editing ? (
            <form
              className="name-form"
              onSubmit={(e) => {
                e.preventDefault();
                saveName();
              }}
            >
              <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={20} autoFocus aria-label="Player name" />
              <button className="btn btn--primary btn--sm" type="submit">
                Save
              </button>
            </form>
          ) : (
            <h2>
              {player.name}
              <button
                className="icon-btn icon-btn--sm"
                onClick={() => {
                  setDraft(player.name);
                  setEditing(true);
                }}
                aria-label="Edit name"
              >
                <Icon name="edit" size={16} />
              </button>
            </h2>
          )}
          <p className="muted">
            Player level {xp.level} · {xp.intoLevel}/{xp.needed} XP
          </p>
          <ProgressBar value={xp.intoLevel} max={xp.needed} label="Experience" />
          <div className="profile-card__wallet">
            <span>
              <CoinIcon /> {player.coins.toLocaleString()}
            </span>
            <span>
              <StarIcon /> {player.stars}
            </span>
          </div>
        </div>
      </section>

      <section className="card">
        <h3 className="card-title">Statistics</h3>
        <dl className="stat-list">
          {stats.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="card settings-row">
        <div>
          <h3 className="card-title">Sound effects</h3>
          <p className="muted">{muted ? 'Off' : 'On'}</p>
        </div>
        <button className={`toggle${muted ? '' : ' is-on'}`} onClick={toggle} role="switch" aria-checked={!muted} aria-label="Sound effects">
          <span />
        </button>
      </section>

      <section className="card">
        <h3 className="card-title">Achievements</h3>
        <p className="muted">Badges for combos, streaks and collections arrive in a later milestone.</p>
      </section>

      <button className="btn btn--danger" onClick={() => setConfirmReset(true)}>
        Reset progress
      </button>

      {confirmReset && (
        <Modal onClose={() => setConfirmReset(false)}>
          <h2>Reset all progress?</h2>
          <p className="muted">Coins, stars, levels and stats on this device will be erased. This can't be undone.</p>
          <div className="result__actions">
            <button
              className="btn btn--danger"
              onClick={() => {
                resetProgress();
                setConfirmReset(false);
              }}
            >
              Yes, reset
            </button>
            <button className="btn btn--ghost" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
