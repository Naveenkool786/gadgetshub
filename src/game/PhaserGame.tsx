import Phaser from 'phaser';
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { LevelConfig } from '../data/levels';
import { createMatch3Config, Match3Scene } from './config';
import type { BoardState, GameOver } from './events';
import { GameBus } from './events';

interface Props {
  level: LevelConfig;
  onState: (s: BoardState) => void;
  onEnd: (r: GameOver) => void;
}

/**
 * React ↔ Phaser bridge. Creates one Phaser.Game per mount and destroys it
 * on unmount (also handles React StrictMode's double mount). Remount with a
 * new `key` to restart a level.
 */
export function PhaserGame({ level, onState, onEnd }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  // Keep latest callbacks without recreating the game on every render.
  const onStateRef = useRef(onState);
  const onEndRef = useRef(onEnd);
  useLayoutEffect(() => {
    onStateRef.current = onState;
    onEndRef.current = onEnd;
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const bus = new GameBus();
    bus.on('state', (s) => onStateRef.current(s));
    bus.on('end', (r) => onEndRef.current(r));

    const game = new Phaser.Game(createMatch3Config(host, level));
    game.scene.add('Match3', Match3Scene, true, { level, bus });

    return () => {
      bus.clear();
      game.destroy(true);
    };
  }, [level]);

  return <div ref={hostRef} className="phaser-host" />;
}
