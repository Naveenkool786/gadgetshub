import { useCallback, useEffect, useRef, useState } from 'react';
import { playSfx } from '../audio/sfx';
import { GoalBriefing, GoalTracker } from '../components/Goals';
import { initialGoals } from '../data/goalText';
import { CoinIcon, HeartIcon, Icon, StarIcon } from '../components/Icon';
import { Modal, ProgressBar, StarRating } from '../components/ui';
import { getLevel, TOTAL_LEVELS } from '../data/levels';
import type { BoardState, GameOver } from '../game/events';
import { PhaserGame } from '../game/PhaserGame';
import { STAR_THRESHOLDS } from '../game/logic/scoring';
import { formatCountdown, useNow } from '../hooks/useNow';
import { useNav } from '../state/nav';
import { usePlayer } from '../state/player';
import { LIFE_REFILL_COST, livesNow, MAX_LIVES } from '../state/progression';
import type { LevelReward } from '../state/types';

interface Result {
  game: GameOver;
  reward: LevelReward;
}

type Phase = 'intro' | 'playing' | 'result';

/**
 * One level: pre-level briefing (spends a life) → board → result dialog.
 * A life is refunded on a win, or if the player leaves before moving.
 */
export function PuzzleScreen({ levelId }: { levelId: number }) {
  const { player, startLevel, refundStart, refillLives, recordLevelResult } = usePlayer();
  const { navigate } = useNav();
  const now = useNow();
  const level = getLevel(levelId);
  const locked = level.id > player.unlockedLevel;

  const [phase, setPhase] = useState<Phase>('intro');
  const [attempt, setAttempt] = useState(0);
  const [hud, setHud] = useState<BoardState>(() => ({ score: 0, movesLeft: level.moves, goals: initialGoals(level), chain: 1 }));
  const [result, setResult] = useState<Result | null>(null);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const recorded = useRef(false);

  useEffect(() => {
    if (locked) navigate('map');
  }, [locked, navigate]);

  const lives = livesNow(player, now);
  const movesMade = level.moves - hud.movesLeft;

  const play = () => {
    if (!startLevel()) return;
    playSfx('click');
    recorded.current = false;
    setResult(null);
    setHud({ score: 0, movesLeft: level.moves, goals: initialGoals(level), chain: 1 });
    setAttempt((a) => a + 1);
    setPhase('playing');
  };

  const leave = () => {
    if (phase === 'playing' && movesMade > 0) {
      setConfirmQuit(true);
      return;
    }
    if (phase === 'playing') refundStart();
    navigate('map');
  };

  const handleEnd = useCallback(
    (game: GameOver) => {
      if (recorded.current) return;
      recorded.current = true;
      const reward = recordLevelResult({ levelId: level.id, ...game });
      // Pause so the last animation is visible before the dialog.
      window.setTimeout(() => {
        setResult({ game, reward });
        setPhase('result');
      }, 600);
    },
    [level.id, recordLevelResult],
  );

  if (locked) return null;

  const maxBar = level.starScore * STAR_THRESHOLDS[2];
  const liveStars = STAR_THRESHOLDS.filter((m) => hud.score >= level.starScore * m).length;
  const hasNext = level.id < TOTAL_LEVELS;

  return (
    <div className="screen puzzle">
      <div className="puzzle__hud card">
        <button className="icon-btn" onClick={leave} aria-label="Leave level">
          <Icon name="back" />
        </button>
        <div className={`hud-block hud-moves${phase === 'playing' && hud.movesLeft <= 3 ? ' is-low' : ''}`}>
          <span className="hud-label">Moves</span>
          <span className="hud-value">{hud.movesLeft}</span>
        </div>
        <GoalTracker goals={hud.goals} />
      </div>

      <div className="puzzle__score card">
        <span className="hud-label">Lv {level.id}</span>
        <span className="hud-value hud-value--sm">{hud.score.toLocaleString()}</span>
        <div className="score-track">
          <ProgressBar value={hud.score} max={maxBar} label="Score progress" />
          {STAR_THRESHOLDS.map((m) => (
            <span key={m} className="score-track__mark" style={{ left: `${(m / STAR_THRESHOLDS[2]) * 100}%` }} />
          ))}
        </div>
        <StarRating value={liveStars} size={18} />
      </div>

      <div className="puzzle__board">
        {phase === 'intro' ? <div className="board-placeholder" /> : <PhaserGame key={`${level.id}-${attempt}`} level={level} onState={setHud} onEnd={handleEnd} />}
      </div>

      <p className="puzzle__help">Swipe or tap two neighbouring gadgets. Match 4+ or an L-shape to build power-ups!</p>

      {phase === 'intro' && (
        <Modal>
          <div className="intro">
            <p className="eyebrow">Level {level.id}</p>
            <h2>Your goals</h2>
            <GoalBriefing level={level} />
            <p className="intro__moves">
              in <b>{level.moves}</b> moves
            </p>
            {lives.lives > 0 ? (
              <button className="btn btn--primary btn--wide" onClick={play}>
                Play
                <span className="btn__cost">
                  <HeartIcon size={18} /> −1
                </span>
              </button>
            ) : (
              <div className="intro__nolives">
                <p>
                  <HeartIcon filled={false} /> Out of lives. Next life in <b>{formatCountdown(lives.nextInMs ?? 0)}</b>
                </p>
                <button className="btn btn--primary btn--wide" disabled={player.coins < LIFE_REFILL_COST} onClick={() => refillLives() && playSfx('coin')}>
                  Refill {MAX_LIVES} lives
                  <span className="btn__cost">
                    <CoinIcon size={18} /> {LIFE_REFILL_COST}
                  </span>
                </button>
                {player.coins < LIFE_REFILL_COST && <p className="muted">Not enough coins.</p>}
              </div>
            )}
            <button className="btn btn--ghost btn--wide" onClick={() => navigate('map')}>
              Level map
            </button>
          </div>
        </Modal>
      )}

      {confirmQuit && (
        <Modal onClose={() => setConfirmQuit(false)}>
          <h2>Leave this level?</h2>
          <p className="muted">You've already made a move, so the life for this attempt will be lost.</p>
          <div className="result__actions">
            <button className="btn btn--danger btn--wide" onClick={() => navigate('map')}>
              Leave level
            </button>
            <button className="btn btn--ghost btn--wide" onClick={() => setConfirmQuit(false)}>
              Keep playing
            </button>
          </div>
        </Modal>
      )}

      {phase === 'result' && result && (
        <Modal>
          <div className={`result ${result.game.won ? 'is-win' : 'is-loss'}`}>
            <h2>{result.game.won ? 'Level Complete!' : 'Out of Moves'}</h2>
            <StarRating value={result.game.rating} size={44} />
            <p className="result__score">{result.game.score.toLocaleString()} pts</p>
            {result.reward.newBest && <p className="result__badge">New best score!</p>}
            <ul className="result__rewards">
              <li>
                <CoinIcon /> +{result.reward.coins}
              </li>
              {result.reward.stars > 0 && (
                <li>
                  <StarIcon /> +{result.reward.stars}
                </li>
              )}
              <li>
                <Icon name="bolt" size={20} /> +{result.reward.xp} XP
              </li>
            </ul>
            {result.reward.leveledUp && <p className="result__badge">Player level up!</p>}
            {!result.game.won && (
              <>
                <GoalTracker goals={hud.goals} />
                <p className="result__hint">So close! Build Line Blasters and Bombs to clear goals faster.</p>
              </>
            )}
            <div className="result__actions">
              {result.game.won && hasNext && (
                <button className="btn btn--primary btn--wide" onClick={() => navigate('puzzle', { levelId: level.id + 1 })}>
                  Next level
                </button>
              )}
              <button className={`btn btn--wide ${result.game.won ? 'btn--ghost' : 'btn--primary'}`} onClick={() => setPhase('intro')}>
                <Icon name="refresh" size={18} /> Try again
              </button>
              <button className="btn btn--ghost btn--wide" onClick={() => navigate('map')}>
                Level map
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
