import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { applyAction, recordTransaction, type GameAction } from '../economy/transactions';
import { PlayerContext } from './player';
import { applyLevelResult, consumeLife, refillLives as refill, refundLife } from './progression';
import { clearPlayer, createDefaultPlayer, loadPlayer, savePlayer } from './storage';
import { getWorld } from '../worlds/registry';
import type { WorldId } from '../worlds/types';
import { worldStatus } from '../worlds/unlocks';
import type { LevelResultInput, PlayerState } from './types';

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [player, setPlayer] = useState<PlayerState>(loadPlayer);
  // Mirror of the latest state so actions can compute results synchronously.
  const ref = useRef(player);

  const commit = useCallback((next: PlayerState) => {
    ref.current = next;
    setPlayer(next);
  }, []);

  // Persist every change.
  useEffect(() => savePlayer(player), [player]);

  const startLevel = useCallback(() => {
    const next = consumeLife(ref.current, Date.now());
    if (!next) return false;
    commit(next);
    return true;
  }, [commit]);

  const refundStart = useCallback(() => commit(refundLife(ref.current, Date.now())), [commit]);

  const refillLives = useCallback(() => {
    const now = Date.now();
    const next = refill(ref.current, now);
    if (!next) return false;
    commit(recordTransaction(next, { kind: 'lives-refill', label: 'Refilled lives', coins: next.coins - ref.current.coins, stars: 0 }, now).state);
    return true;
  }, [commit]);

  const dispatch = useCallback(
    (action: GameAction) => {
      const result = applyAction(ref.current, action, Date.now());
      if (result.ok) commit(result.state);
      return result;
    },
    [commit],
  );

  const recordLevelResult = useCallback(
    (r: LevelResultInput) => {
      const now = Date.now();
      const { next, reward } = applyLevelResult(ref.current, r, now);
      const label = r.won ? `Won level ${r.levelId}` : `Played level ${r.levelId}`;
      commit(recordTransaction(next, { kind: 'level-reward', label, coins: reward.coins, stars: reward.stars, ref: `level:${r.levelId}` }, now).state);
      return reward;
    },
    [commit],
  );

  const setName = useCallback(
    (name: string) => {
      const trimmed = name.trim().slice(0, 20);
      if (trimmed) commit({ ...ref.current, name: trimmed });
    },
    [commit],
  );

  const setActiveWorld = useCallback(
    (id: WorldId) => {
      if (worldStatus(getWorld(id), ref.current).state !== 'unlocked') return false;
      const announced = ref.current.worldsAnnounced.includes(id) ? ref.current.worldsAnnounced : [...ref.current.worldsAnnounced, id];
      commit({ ...ref.current, activeWorld: id, worldsAnnounced: announced });
      return true;
    },
    [commit],
  );

  const markWorldAnnounced = useCallback(
    (id: WorldId) => {
      if (!ref.current.worldsAnnounced.includes(id)) commit({ ...ref.current, worldsAnnounced: [...ref.current.worldsAnnounced, id] });
    },
    [commit],
  );

  const resetProgress = useCallback(() => {
    clearPlayer();
    commit(createDefaultPlayer());
  }, [commit]);

  const value = useMemo(
    () => ({ player, startLevel, refundStart, refillLives, recordLevelResult, setName, setActiveWorld, markWorldAnnounced, dispatch, resetProgress }),
    [player, startLevel, refundStart, refillLives, recordLevelResult, setName, setActiveWorld, markWorldAnnounced, dispatch, resetProgress],
  );
  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}
