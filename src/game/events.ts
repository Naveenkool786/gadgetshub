/**
 * Typed event bus between the Phaser scene and React. Phaser never imports
 * React and React never reaches into scene internals; both sides only see
 * these events.
 */
import type { SessionResult, SessionSnapshot } from './logic/LevelSession';

export type BoardState = SessionSnapshot;
export type GameOver = SessionResult;

export interface GameEvents {
  /** Score, moves and goal progress — emitted as each step finishes animating. */
  state: BoardState;
  /** Short celebratory banner text (e.g. "Sale Rush!"). */
  banner: string;
  end: GameOver;
}

type Handler<T> = (payload: T) => void;

export class GameBus {
  private handlers: { [K in keyof GameEvents]?: Handler<GameEvents[K]>[] } = {};

  on<K extends keyof GameEvents>(event: K, fn: Handler<GameEvents[K]>): () => void {
    const list = (this.handlers[event] ??= []) as Handler<GameEvents[K]>[];
    list.push(fn);
    return () => {
      const i = list.indexOf(fn);
      if (i >= 0) list.splice(i, 1);
    };
  }

  emit<K extends keyof GameEvents>(event: K, payload: GameEvents[K]): void {
    for (const fn of this.handlers[event] ?? []) (fn as Handler<GameEvents[K]>)(payload);
  }

  clear(): void {
    this.handlers = {};
  }
}
