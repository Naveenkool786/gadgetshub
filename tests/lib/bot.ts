/**
 * "Casual player" bot for balancing: looks at a few random valid moves and
 * picks the one that best serves the level goals. SKILL = moves considered.
 */
import type { Cell } from '../../src/game/logic/Board.ts';
import type { LevelSession } from '../../src/game/logic/LevelSession.ts';

export const SKILL = 4;

export function chooseMove(s: LevelSession): [Cell, Cell] {
  const moves = s.board.allPossibleMoves();
  let best = moves[0];
  let bestValue = -Infinity;
  const collectTypes = new Set(s.level.goals.flatMap((g) => (g.kind === 'collect' ? [g.tileType] : [])));
  const wantsWrap = s.level.goals.some((g) => g.kind === 'wrap');
  for (let i = 0; i < Math.min(SKILL, moves.length); i++) {
    const mv = moves[Math.floor(Math.random() * moves.length)];
    const steps = s.board.clone().playSwap(mv[0], mv[1]) ?? [];
    let value = 0;
    for (const st of steps) {
      if (st.kind !== 'clear') continue;
      value += st.points / 10;
      if (wantsWrap) value += st.wrapsHit.length * 12;
      for (const p of st.cleared) if (collectTypes.has(p.tile.type)) value += 4;
    }
    if (value > bestValue) {
      bestValue = value;
      best = mv;
    }
  }
  return best;
}
