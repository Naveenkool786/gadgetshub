import { describeGoal, type GoalProgress } from '../game/logic/goals';
import { wrapCount, type LevelConfig } from './levels';

/** Goals at the start of a level (nothing collected yet). */
export function initialGoals(level: LevelConfig): GoalProgress[] {
  return level.goals.map((goal) => {
    const target = goal.kind === 'score' ? goal.target : goal.kind === 'collect' ? goal.count : wrapCount(level);
    return { goal, current: 0, target, done: false };
  });
}

export function goalSummary(level: LevelConfig): string {
  return initialGoals(level)
    .map((g) => describeGoal(g.goal, g.target))
    .join(' · ');
}
