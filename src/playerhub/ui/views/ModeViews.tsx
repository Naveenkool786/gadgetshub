import { lazy, Suspense, useMemo, useState } from 'react';
import { CoinIcon, Icon, StarIcon } from '../../../components/Icon';
import { Modal } from '../../../components/ui';
import { usePlayer } from '../../../state/player';
import { CHARACTERS, getCharacter } from '../../characters/roster';
import { CHAMPIONSHIP, tierStatus } from '../../championship';
import { DEFAULT_CONFIG } from '../../combat/engine';
import { characterProgress, statsAt } from '../../progression';
import { loadQualityPreference, resolveQuality, saveQualityPreference, type QualityPreference } from '../../render/quality';
import { SWITCH_COOLDOWN, TEAM_SIZE, teamAbility, validateTeam } from '../../team/team';
import type { ArenaFighter } from '../Arena3D';
import { usePH } from '../context';
import { CharacterCard, PHHeader, StatBars } from '../parts';
import { Portrait } from '../Portrait';
import { EmptyRoster, LockedBanner } from './shared';
import { useFighter, usePlayerHubOpen } from './hooks';

const Arena3D = lazy(() => import('../Arena3D'));

function NextPhaseNote({ what }: { what: string }) {
  return (
    <p className="ph-note">
      <Icon name="lock" size={14} /> {what} open in the next PlayerHub phase, together with the computer opponent. Everything on this screen is saved and ready for it.
    </p>
  );
}

/** 5. Duel Mode Lobby */
export function DuelLobbyView({ opponentId }: { opponentId?: string }) {
  const { go } = usePH();
  const { player } = usePlayer();
  const { open } = usePlayerHubOpen();
  const { fighter, progress } = useFighter();
  const [oppIndex, setOppIndex] = useState(() => Math.max(0, CHARACTERS.findIndex((c) => c.id === opponentId)));
  const opponent = CHARACTERS[oppIndex] ?? CHARACTERS[0];

  return (
    <div className="screen">
      <PHHeader title="Duel Mode" subtitle="One-on-one · best of three" />
      {!open && <LockedBanner />}
      {!fighter || !progress ? (
        <EmptyRoster />
      ) : (
        <>
          <section className="card ph-versus">
            <div className="ph-versus__side">
              <Portrait profile={fighter} costume={fighter.costumes.find((c) => c.id === progress.costume)} size={120} />
              <b>{fighter.name}</b>
              <small>Lv {progress.level}</small>
              <button className="btn btn--ghost btn--sm" onClick={() => go('select', 'duel')}>
                Change
              </button>
            </div>
            <span className="ph-versus__vs">VS</span>
            <div className="ph-versus__side">
              <Portrait profile={opponent} size={120} />
              <b>{opponent.name}</b>
              <small>Opponent · Lv 1</small>
              <div className="ph-versus__cycle">
                <button className="icon-btn icon-btn--sm" aria-label="Previous opponent" onClick={() => setOppIndex((i) => (i + CHARACTERS.length - 1) % CHARACTERS.length)}>
                  <Icon name="back" size={16} />
                </button>
                <button className="icon-btn icon-btn--sm" aria-label="Next opponent" onClick={() => setOppIndex((i) => (i + 1) % CHARACTERS.length)}>
                  <Icon name="back" size={16} className="chev" />
                </button>
              </div>
            </div>
          </section>

          <section className="card">
            <h3 className="card-title">Matchup</h3>
            <div className="ph-matchup">
              <StatBars stats={statsAt(fighter, progress.level)} />
              <StatBars stats={statsAt(opponent, 1)} />
            </div>
          </section>

          <section className="card">
            <h3 className="card-title">Rules</h3>
            <ul className="ph-rules">
              <li>Best of three rounds · {DEFAULT_CONFIG.roundSeconds}-second round timer</li>
              <li>Punch, kick, block, dodge, combos and specials (same engine as Training)</li>
              <li>KO or most health left at time-out wins the round</li>
              <li>Winning duels will advance the Championship</li>
            </ul>
          </section>

          <div className="result__actions">
            <button className="btn btn--primary btn--wide" onClick={() => go('arena', opponent.id)}>
              <Icon name="sparkle" size={18} /> Preview in the 3D arena
            </button>
            <button className="btn btn--ghost btn--wide" onClick={() => go('training')}>
              Practise in Training
            </button>
            <button className="btn btn--wide" disabled>
              Start duel
            </button>
          </div>
          <NextPhaseNote what="Duels" />
          <p className="muted small">Owned: {player.inventory.owned[opponent.id] ? 'yes' : 'no'} — opponents don't need to be owned.</p>
        </>
      )}
    </div>
  );
}

/** 6. Team Battle Lobby */
export function TeamLobbyView() {
  const { player, dispatch } = usePlayer();
  const { open, world } = usePlayerHubOpen();
  const owned = world.items.filter((i) => player.inventory.owned[i.id]).map((i) => getCharacter(i.id)!);
  const [team, setTeam] = useState<string[]>(player.playerhub.team);
  const [msg, setMsg] = useState<string | null>(null);
  const errors = validateTeam(team, player.inventory.owned);
  const ability = team.length === TEAM_SIZE ? teamAbility(team) : null;
  const saved = team.length === player.playerhub.team.length && team.every((id, i) => player.playerhub.team[i] === id);

  const toggle = (id: string) => setTeam((t) => (t.includes(id) ? t.filter((x) => x !== id) : t.length < TEAM_SIZE ? [...t, id] : t));
  const makeActive = (i: number) => setTeam((t) => [t[i], ...t.filter((_, j) => j !== i)]);

  return (
    <div className="screen">
      <PHHeader title="Team Battle" subtitle="Three fighters: one active, two in reserve" />
      {!open && <LockedBanner />}
      <section className="ph-team-slots">
        {Array.from({ length: TEAM_SIZE }, (_, i) => {
          const c = team[i] ? getCharacter(team[i]) : undefined;
          return (
            <div key={i} className={`card ph-slot${c ? ' is-filled' : ''}`}>
              <span className="eyebrow">{i === 0 ? 'Active' : `Reserve ${i}`}</span>
              {c ? (
                <>
                  <Portrait profile={c} costume={c.costumes.find((k) => k.id === characterProgress(player, c.id).costume)} size={84} />
                  <b>{c.name}</b>
                  <div className="ph-slot__actions">
                    {i > 0 && (
                      <button className="btn btn--ghost btn--sm" onClick={() => makeActive(i)}>
                        Make active
                      </button>
                    )}
                    <button className="btn btn--ghost btn--sm" onClick={() => toggle(c.id)}>
                      Remove
                    </button>
                  </div>
                </>
              ) : (
                <p className="muted small">Pick a fighter below</p>
              )}
            </div>
          );
        })}
      </section>

      <section className="card">
        <h3 className="card-title">Team ability</h3>
        {ability ? (
          <p>
            <b>{ability.name}</b> — {ability.description}
          </p>
        ) : (
          <p className="muted">Choose {TEAM_SIZE} fighters to see your team ability.</p>
        )}
        <ul className="ph-rules">
          <li>Switch fighters at any time (cooldown {SWITCH_COOLDOWN / 60} s); reserves slowly recover health</li>
          <li>A knocked-out fighter is replaced automatically by the next one standing</li>
          <li>The team meter fills as you take damage and powers an assist attack</li>
          <li>Knock out the whole enemy team, or have more total health left at time-out</li>
        </ul>
      </section>

      {owned.length < TEAM_SIZE ? (
        <section className="card">
          <p>
            You own {owned.length} of the {TEAM_SIZE} fighters a team needs.
          </p>
        </section>
      ) : (
        <section className="ph-grid">
          {owned.map((c) => (
            <CharacterCard key={c.id} profile={c} level={characterProgress(player, c.id).level} selected={team.includes(c.id)} onClick={() => toggle(c.id)} />
          ))}
        </section>
      )}

      <div className="result__actions">
        <button
          className="btn btn--primary btn--wide"
          disabled={errors.length > 0 || saved}
          onClick={() => {
            const r = dispatch({ type: 'save-team', members: team });
            if (!r.ok) setMsg(r.message);
          }}
        >
          {saved && team.length === TEAM_SIZE ? '✓ Team saved' : 'Save team'}
        </button>
        <button className="btn btn--wide" disabled>
          Start team battle
        </button>
      </div>
      <NextPhaseNote what="Team battles" />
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

/** 7. Fighting Arena (3D preview) */
export function ArenaView({ opponentId }: { opponentId?: string }) {
  const { player } = usePlayer();
  const { fighter, costume } = useFighter();
  const [pref, setPref] = useState<QualityPreference>(loadQualityPreference);
  const [stats, setStats] = useState<{ fps: number; quality: string } | null>(null);
  const opponent = getCharacter(opponentId ?? '') ?? CHARACTERS.find((c) => c.id !== fighter?.id) ?? CHARACTERS[1];
  const left = fighter ?? CHARACTERS[0];
  const leftCostume = costume ?? left.costumes[0];
  const fighters = useMemo<[ArenaFighter, ArenaFighter]>(() => [{ profile: left, costume: leftCostume }, { profile: opponent, costume: opponent.costumes[0] }], [left, leftCostume, opponent]);
  const quality = resolveQuality(pref);

  return (
    <div className="screen">
      <PHHeader title="Fighting Arena" subtitle={`${left.name} vs ${opponent.name}`} back="duel" backItem={opponent.id} />
      <div className="arena-frame">
        <Suspense fallback={<div className="arena-canvas arena-loading">Loading 3D arena…</div>}>
          <Arena3D fighters={fighters} quality={quality} onStats={(s) => setStats((old) => (old && old.fps === s.fps && old.quality === s.quality ? old : s))} />
        </Suspense>
        <span className="arena-badge">3D preview · placeholder models</span>
      </div>
      <section className="card ph-quality">
        <span>Graphics</span>
        <div className="chip-grid">
          {(['auto', 'low', 'medium', 'high'] as QualityPreference[]).map((q) => (
            <button
              key={q}
              className={`chip chip--filter${pref === q ? ' is-on' : ''}`}
              aria-pressed={pref === q}
              onClick={() => {
                setPref(q);
                saveQualityPreference(q);
              }}
            >
              {q}
            </button>
          ))}
        </div>
        <span className="muted small">{stats ? `${stats.fps} fps · ${stats.quality}` : '…'}</span>
      </section>
      <p className="muted small">
        Fighters are simple stand-ins built from each character's height, build and costume colours until professional animated 3D models arrive. Quality drops automatically if the frame rate falls. {player.playerhub.selectedFighter ? '' : 'Tip: choose your fighter to see them here.'}
      </p>
    </div>
  );
}

/** 11. Championship */
export function ChampionshipView() {
  const { player } = usePlayer();
  const { open } = usePlayerHubOpen();
  const { fighter, progress } = useFighter();
  return (
    <div className="screen">
      <PHHeader title="Championship" subtitle={`${player.playerhub.championshipTier} of ${CHAMPIONSHIP.length} tiers cleared`} />
      {!open && <LockedBanner />}
      <ol className="ph-ladder">
        {CHAMPIONSHIP.map((t, i) => {
          const status = tierStatus(player, i);
          const levelOk = !!progress && progress.level >= t.minFighterLevel;
          return (
            <li key={t.id} className={`card ph-tier is-${status}`}>
              <div className="ph-tier__head">
                <span className="ph-tier__num">{i + 1}</span>
                <div>
                  <b>{t.name}</b>
                  <small>
                    {t.opponents.length} duels · fighter level {t.minFighterLevel}+
                  </small>
                </div>
                <span className="ph-tier__reward">
                  <CoinIcon size={14} /> {t.reward.coins.toLocaleString()} <StarIcon size={14} /> {t.reward.stars}
                </span>
              </div>
              <div className="ph-tier__opps">
                {t.opponents.map((id, k) => (
                  <Portrait key={`${id}-${k}`} profile={getCharacter(id)!} size={44} />
                ))}
              </div>
              <p className="small muted">
                {status === 'cleared'
                  ? '✓ Cleared'
                  : status === 'next'
                    ? fighter
                      ? levelOk
                        ? `${fighter.name} meets the level requirement.`
                        : `${fighter.name} needs level ${t.minFighterLevel} (now ${progress?.level}). Train and upgrade first.`
                      : 'Choose a fighter first.'
                    : `Clear tier ${i} first.`}
              </p>
            </li>
          );
        })}
      </ol>
      <NextPhaseNote what="Championship matches" />
    </div>
  );
}
