import { lazy, Suspense, useState } from 'react';
import { playSfx } from '../../../audio/sfx';
import { Celebration } from '../../../components/collection';
import { CoinIcon, Icon, StarIcon } from '../../../components/Icon';
import { Modal } from '../../../components/ui';
import { ACHIEVEMENTS } from '../../../economy/achievements';
import { usePlayer } from '../../../state/player';
import { getCharacter } from '../../characters/roster';
import { DUMMY_MODES, type DummyMode } from '../../combat/dummy';
import { MAX_CHARACTER_LEVEL, MAX_TRAINING_XP, MIN_TRAINING_SECONDS } from '../../config';
import { canUpgrade, characterProgress, statsAt, upgradeCost, xpToNext } from '../../progression';
import { loadQualityPreference, resolveQuality } from '../../render/quality';
import type { TrainingInput } from '../../types';
import { usePH } from '../context';
import { PHHeader, StatBars } from '../parts';
import { Portrait } from '../Portrait';
import { EmptyRoster, LockedBanner } from './shared';
import { useFighter, usePlayerHubOpen } from './hooks';

const TrainingSession = lazy(() => import('../TrainingSession'));

/** 8. Character Training (playable) */
export function TrainingView() {
  const { dispatch } = usePlayer();
  const { go } = usePH();
  const { open } = usePlayerHubOpen();
  const { fighter, progress, costume } = useFighter();
  const [mode, setMode] = useState<DummyMode>('stand');
  const [running, setRunning] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (!open) {
    return (
      <div className="screen">
        <PHHeader title="Training" />
        <LockedBanner />
      </div>
    );
  }
  if (!fighter || !progress || !costume) {
    return (
      <div className="screen">
        <PHHeader title="Training" />
        <EmptyRoster />
      </div>
    );
  }

  const done = (r: TrainingInput) => {
    const res = dispatch({ type: 'record-training', result: r });
    setRunning(false);
    if (res.ok) {
      playSfx('win');
      go('results');
    } else setMsg(res.message);
  };

  if (running) {
    return (
      <div className="screen">
        <PHHeader title={`Training · ${fighter.name}`} subtitle={DUMMY_MODES.find((d) => d.id === mode)!.name} back="training" />
        <Suspense
          fallback={
            <div className="screen loading" role="status">
              <div className="spinner" />
              <p className="muted">Loading the 3D arena…</p>
            </div>
          }
        >
          <TrainingSession profile={fighter} costume={costume} level={progress.level} dummyMode={mode} quality={resolveQuality(loadQualityPreference())} onFinish={done} />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="screen">
      <PHHeader title="Training" subtitle="Practise against a dummy and earn character XP" />
      <section className="card ph-hero">
        <Portrait profile={fighter} costume={costume} size={110} />
        <div className="ph-hero__body">
          <h2>{fighter.name}</h2>
          <p className="muted">
            Level {progress.level} · {progress.level >= MAX_CHARACTER_LEVEL ? 'max level' : `${progress.xp}/${xpToNext(progress.level)} XP`} · {progress.trainingSessions} sessions
          </p>
          <button className="btn btn--ghost btn--sm" onClick={() => go('select', 'training')}>
            Change fighter
          </button>
        </div>
      </section>
      <section className="card">
        <h3 className="card-title">Dummy behaviour</h3>
        <div className="ph-modes">
          {DUMMY_MODES.map((d) => (
            <button key={d.id} className={`ph-mode${mode === d.id ? ' is-on' : ''}`} aria-pressed={mode === d.id} onClick={() => setMode(d.id)}>
              <b>{d.name}</b>
              <small>{d.description}</small>
            </button>
          ))}
        </div>
      </section>
      <section className="card">
        <h3 className="card-title">How XP works</h3>
        <ul className="ph-rules">
          <li>A session lasts up to 60 seconds; at least {MIN_TRAINING_SECONDS} s to count</li>
          <li>XP for hits, combos, blocks, dodges and specials — up to {MAX_TRAINING_XP} XP per session</li>
          <li>Character XP is separate from your player level</li>
          <li>Three sessions with one fighter earns “Training Graduate” and unlocks Asha Verma</li>
        </ul>
      </section>
      <button className="btn btn--primary btn--wide" onClick={() => setRunning(true)}>
        <Icon name="play" size={18} /> Start training
      </button>
      {msg && (
        <Modal onClose={() => setMsg(null)}>
          <p>{msg}</p>
          <button className="btn btn--primary btn--wide" onClick={() => setMsg(null)}>
            OK
          </button>
        </Modal>
      )}
    </div>
  );
}

/** 12. Battle Results (training sessions today; duels later) */
export function ResultsView() {
  const { player } = usePlayer();
  const { go } = usePH();
  const r = player.playerhub.lastTraining;
  const profile = r ? getCharacter(r.characterId) : undefined;
  if (!r || !profile) {
    return (
      <div className="screen">
        <PHHeader title="Battle Results" />
        <p className="muted">No results yet. Finish a training session to see them here.</p>
        <button className="btn btn--primary btn--wide" onClick={() => go('training')}>
          Go to Training
        </button>
      </div>
    );
  }
  const prog = characterProgress(player, profile.id);
  const newAchievements = ACHIEVEMENTS.filter((a) => player.achievements[a.id]?.earnedAt === r.at);
  const rows: [string, string | number][] = [
    ['Time', `${r.durationSec} s`],
    ['Hits landed', r.hits],
    ['Best combo', r.maxCombo],
    ['Damage', r.damage.toLocaleString()],
    ['Blocks', r.blocks],
    ['Dodges', r.dodges],
    ['Specials', r.specials],
  ];
  return (
    <div className="screen">
      <PHHeader title="Battle Results" subtitle={`Training · ${profile.name}`} />
      <section className="card ph-results">
        <Portrait profile={profile} costume={profile.costumes.find((c) => c.id === prog.costume)} size={120} />
        <div>
          <p className="eyebrow">Session complete</p>
          <h2 className="ph-results__xp">+{r.xpEarned} XP</h2>
          {r.durationSec < MIN_TRAINING_SECONDS && <p className="purchase__warn">Sessions shorter than {MIN_TRAINING_SECONDS} s don't earn XP.</p>}
          {r.leveledUpReady && <p className="result__badge">Ready to upgrade!</p>}
        </div>
      </section>
      <section className="card">
        <dl className="stat-list">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </section>
      {newAchievements.length > 0 && (
        <section className="card">
          <h3 className="card-title">Achievements earned</h3>
          <ul className="ph-achievements">
            {newAchievements.map((a) => (
              <li key={a.id} className="is-earned">
                <span className="badge-medal badge-medal--sm">
                  <Icon name="trophy" size={18} />
                </span>
                <span>
                  <b>{a.name}</b>
                  <small>{a.description}</small>
                </span>
                <span className="ph-achievements__reward">
                  +{a.reward.coins} <CoinIcon size={14} /> {a.reward.stars ? <>+{a.reward.stars} <StarIcon size={14} /></> : null}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="result__actions">
        {r.leveledUpReady && (
          <button className="btn btn--gold btn--wide" onClick={() => go('upgrade', profile.id)}>
            Upgrade {profile.name}
          </button>
        )}
        <button className="btn btn--primary btn--wide" onClick={() => go('training')}>
          Train again
        </button>
        <button className="btn btn--ghost btn--wide" onClick={() => go('home')}>
          PlayerHub Home
        </button>
      </div>
    </div>
  );
}

/** 9. Character Upgrade */
export function UpgradeView({ characterId }: { characterId?: string }) {
  const { player, dispatch } = usePlayer();
  const { go } = usePH();
  const [msg, setMsg] = useState<string | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const profile = characterId ? getCharacter(characterId) : undefined;
  if (!profile || !player.inventory.owned[profile.id]) {
    return (
      <div className="screen">
        <PHHeader title="Upgrade" back="roster" />
        <EmptyRoster />
      </div>
    );
  }
  const prog = characterProgress(player, profile.id);
  const maxed = prog.level >= MAX_CHARACTER_LEVEL;
  const cost = upgradeCost(prog.level);
  const need = xpToNext(prog.level);
  const nextSpecial = profile.specials.find((s) => s.unlockLevel === prog.level + 1);

  return (
    <div className="screen">
      <PHHeader title={`Upgrade ${profile.name}`} subtitle={`Level ${prog.level}${maxed ? ' (max)' : ` → ${prog.level + 1}`}`} back="character" backItem={profile.id} />
      <section className="card ph-hero">
        <Portrait profile={profile} costume={profile.costumes.find((c) => c.id === prog.costume)} size={110} />
        <div className="ph-hero__body">
          {maxed ? (
            <p className="status status--open">✓ Maximum level reached</p>
          ) : (
            <>
              <p>
                XP: <b>{prog.xp}</b> / {need} {prog.xp >= need ? '✓' : `(${need - prog.xp} to go)`}
              </p>
              <p className="cost">
                Cost: <CoinIcon size={16} /> {cost.coins.toLocaleString()} <StarIcon size={16} /> {cost.stars}
              </p>
              {nextSpecial && (
                <p className="small">
                  Unlocks special: <b>{nextSpecial.name}</b>
                </p>
              )}
            </>
          )}
        </div>
      </section>
      <section className="card">
        <h3 className="card-title">Stats {maxed ? '' : 'now → next level'}</h3>
        <StatBars stats={statsAt(profile, prog.level)} compare={maxed ? undefined : statsAt(profile, prog.level + 1)} />
      </section>
      {!maxed && (
        <button
          className="btn btn--gold btn--wide"
          onClick={() => {
            const r = dispatch({ type: 'upgrade-character', characterId: profile.id });
            if (r.ok) {
              playSfx('win');
              setCelebrate(true);
            } else {
              playSfx('invalid');
              setMsg(r.message);
            }
          }}
        >
          Upgrade to level {prog.level + 1}
        </button>
      )}
      {!maxed && !canUpgrade(prog) && (
        <button className="btn btn--ghost btn--wide" onClick={() => go('training')}>
          Earn XP in Training
        </button>
      )}
      {msg && (
        <Modal onClose={() => setMsg(null)}>
          <h2>Not yet</h2>
          <p className="muted">{msg}</p>
          <button className="btn btn--primary btn--wide" onClick={() => setMsg(null)}>
            OK
          </button>
        </Modal>
      )}
      {celebrate && (
        <Celebration eyebrow="Level up!" title={`${profile.name} · Level ${prog.level}`} art={<Portrait profile={profile} costume={profile.costumes.find((c) => c.id === prog.costume)} size={110} />} onClose={() => setCelebrate(false)}>
          <p className="muted">Stronger stats{profile.specials.some((s) => s.unlockLevel === prog.level) ? ' and a new special ability' : ''}.</p>
        </Celebration>
      )}
    </div>
  );
}

/** 10. Costumes and Customization */
export function CostumesView({ characterId }: { characterId?: string }) {
  const { player, dispatch } = usePlayer();
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const profile = characterId ? getCharacter(characterId) : undefined;
  if (!profile || !player.inventory.owned[profile.id]) {
    return (
      <div className="screen">
        <PHHeader title="Costumes" back="roster" />
        <EmptyRoster />
      </div>
    );
  }
  const prog = characterProgress(player, profile.id);
  const act = (type: 'buy-costume' | 'equip-costume', costumeId: string) => {
    const r = dispatch({ type, characterId: profile.id, costumeId });
    if (r.ok) playSfx(type === 'buy-costume' ? 'coin' : 'click');
    else {
      playSfx('invalid');
      setMsg(r.message);
    }
  };
  const pending = profile.costumes.find((c) => c.id === confirmId);
  const pendingPrice = pending?.unlock.kind === 'coins' ? pending.unlock.coins : 0;
  const short = Math.max(0, pendingPrice - player.coins);

  return (
    <div className="screen">
      <PHHeader title="Costumes" subtitle={profile.name} back="character" backItem={profile.id} />
      <section className="ph-costumes">
        {profile.costumes.map((c) => {
          const owned = prog.costumes.includes(c.id);
          const equipped = prog.costume === c.id;
          const levelLocked = c.unlock.kind === 'character-level' && prog.level < c.unlock.level;
          return (
            <div key={c.id} className={`card ph-costume${equipped ? ' is-equipped' : ''}`}>
              <Portrait profile={profile} costume={c} size={120} />
              <b>{c.name}</b>
              <div className="ph-swatches" aria-hidden="true">
                {Object.values(c.palette).map((col) => (
                  <span key={col} style={{ background: col }} />
                ))}
              </div>
              {equipped ? (
                <span className="status status--open">✓ Equipped</span>
              ) : owned ? (
                <button className="btn btn--primary btn--sm" onClick={() => act('equip-costume', c.id)}>
                  Equip
                </button>
              ) : c.unlock.kind === 'coins' ? (
                <button className="btn btn--gold btn--sm" onClick={() => setConfirmId(c.id)}>
                  Buy <CoinIcon size={14} /> {c.unlock.coins.toLocaleString()}
                </button>
              ) : c.unlock.kind === 'character-level' ? (
                <button className="btn btn--primary btn--sm" disabled={levelLocked} onClick={() => act('buy-costume', c.id)}>
                  {levelLocked ? `Unlocks at level ${c.unlock.level}` : 'Unlock (free)'}
                </button>
              ) : null}
            </div>
          );
        })}
      </section>
      {pending && (
        <Modal onClose={() => setConfirmId(null)}>
          <div className="purchase">
            <p className="eyebrow">Confirm purchase</p>
            <Portrait profile={profile} costume={pending} size={96} />
            <h2>{pending.name}</h2>
            <dl className="purchase__lines">
              <div>
                <dt>Price</dt>
                <dd>
                  <CoinIcon size={16} /> {pendingPrice.toLocaleString()}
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
                <dd>{short ? `${short.toLocaleString()} coins short` : (player.coins - pendingPrice).toLocaleString()}</dd>
              </div>
            </dl>
            <div className="result__actions">
              <button
                className="btn btn--gold btn--wide"
                onClick={() => {
                  setConfirmId(null);
                  act('buy-costume', pending.id);
                }}
              >
                {short ? 'Try to buy' : 'Confirm purchase'}
              </button>
              <button className="btn btn--ghost btn--wide" onClick={() => setConfirmId(null)}>
                Cancel
              </button>
            </div>
          </div>
        </Modal>
      )}
      <p className="muted small">Costumes recolour the 3D placeholder and portrait today; full outfit models arrive with the professional character models.</p>
      {msg && (
        <Modal onClose={() => setMsg(null)}>
          <p>{msg}</p>
          <button className="btn btn--primary btn--wide" onClick={() => setMsg(null)}>
            OK
          </button>
        </Modal>
      )}
    </div>
  );
}
