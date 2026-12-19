import Phaser from 'phaser';
import type { LevelConfig } from '../data/levels';
import { BOARD_PAD, CELL, Match3Scene } from './scenes/Match3Scene';

/** Phaser config for one match-3 board. The canvas scales to fit its container. */
export function createMatch3Config(parent: HTMLElement, level: LevelConfig): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: level.cols * CELL + BOARD_PAD * 2,
    height: level.rows * CELL + BOARD_PAD * 2,
    transparent: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: { antialias: true },
    input: { activePointers: 1 },
    banner: false,
    scene: [],
  };
}

export { Match3Scene };
