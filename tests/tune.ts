/**
 * Auto-tuner: for each level, finds the move count where the bot's
 * win rate matches a target difficulty curve, and proposes a star score
 * from the scores of winning runs. Prints suggested [moves, starScore].
 * Run: npm run tune
 */
import { LEVELS, type LevelConfig } from '../src/data/levels.ts';
import { LevelSession } from '../src/game/logic/LevelSession.ts';
import { chooseMove } from './lib/bot.ts';

const RUNS = 200;
const targetWin = (id: number) => 0.93 - ((id - 1) / (LEVELS.length - 1)) * 0.5;

function measure(level: LevelConfig) {
  let wins = 0;
  const winScores: number[] = [];
  for (let i = 0; i < RUNS; i++) {
    const s = new LevelSession(level);
    while (!s.finished) {
      const [a, b] = chooseMove(s);
      s.trySwap(a, b);
    }
    s.playBonus();
    const r = s.result();
    if (r.won) {
      wins++;
      winScores.push(r.score);
    }
  }
  winScores.sort((a, b) => a - b);
  return { rate: wins / RUNS, median: winScores[Math.floor(winScores.length / 2)] ?? 0 };
}

const out: string[] = [];
for (const lv of LEVELS) {
  const target = targetWin(lv.id);
  let lo = 15;
  let hi = 60;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (measure({ ...lv, moves: mid }).rate >= target) hi = mid;
    else lo = mid + 1;
  }
  const m = measure({ ...lv, moves: lo });
  const scoreGoal = lv.goals.find((g) => g.kind === 'score');
  const star = scoreGoal && scoreGoal.kind === 'score' ? scoreGoal.target : Math.round((m.median * 0.75) / 50) * 50;
  out.push(`${lv.id}: moves ${lv.moves} -> ${lo}  win ${(m.rate * 100).toFixed(0)}% (target ${(target * 100).toFixed(0)}%)  starScore -> ${star}`);
  console.log(out[out.length - 1]);
}
