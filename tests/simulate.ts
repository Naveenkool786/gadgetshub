/**
 * Balancing helper: plays every level many times with a bot that picks a
 * "casual player" bot (tests/lib/bot.ts), and prints its win rate and scores. Humans (who spot
 * specials and combos) do better than this bot, so targets are set for a
 * bot win rate of roughly 85% early → 35% late.
 * Run: npm run simulate            (all levels, 200 runs each)
 *      npm run simulate -- 12 500  (level 12, 500 runs)
 */
import { LEVELS } from '../src/data/levels.ts';
import { LevelSession } from '../src/game/logic/LevelSession.ts';
import { chooseMove } from './lib/bot.ts';

function play(levelIndex: number) {
  const s = new LevelSession(LEVELS[levelIndex]);
  while (!s.finished) {
    const [a, b] = chooseMove(s);
    s.trySwap(a, b);
  }
  s.playBonus();
  return s.result();
}

const [onlyLevel, runsArg] = process.argv.slice(2).map(Number);
const runs = runsArg || 200;
const ids = onlyLevel ? [onlyLevel] : LEVELS.map((l) => l.id);

console.log('lvl  goals                         moves  win%   avg-score  avg-stars(wins)');
for (const id of ids) {
  const lv = LEVELS[id - 1];
  let wins = 0;
  let scoreSum = 0;
  let starSum = 0;
  for (let i = 0; i < runs; i++) {
    const r = play(id - 1);
    if (r.won) {
      wins++;
      starSum += r.rating;
    }
    scoreSum += r.score;
  }
  const goals = lv.goals.map((g) => (g.kind === 'score' ? `score ${g.target}` : g.kind === 'collect' ? `collect ${g.tileType}x${g.count}` : `wrap(${lv.wraps})`)).join(', ');
  console.log(
    `${String(id).padStart(3)}  ${goals.padEnd(30)} ${String(lv.moves).padStart(5)}  ${((wins / runs) * 100).toFixed(0).padStart(4)}%  ${(scoreSum / runs).toFixed(0).padStart(9)}  ${(wins ? starSum / wins : 0).toFixed(2)}`,
  );
}
