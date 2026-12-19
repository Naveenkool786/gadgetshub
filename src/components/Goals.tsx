import { initialGoals } from '../data/goalText';
import type { LevelConfig } from '../data/levels';
import { tileIconUrl, wrapIconUrl } from '../game/art/tileArt';
import { describeGoal, type Goal, type GoalProgress } from '../game/logic/goals';
import { StarIcon } from './Icon';

export function GoalIcon({ goal, size = 40 }: { goal: Goal; size?: number }) {
  if (goal.kind === 'score') return <StarIcon size={size * 0.9} />;
  const src = goal.kind === 'collect' ? tileIconUrl(goal.tileType) : wrapIconUrl();
  return <img src={src} width={size} height={size} alt="" draggable={false} />;
}

/** HUD variant: icon with remaining count, ticks when done. */
export function GoalTracker({ goals }: { goals: GoalProgress[] }) {
  return (
    <ul className="goal-tracker" aria-label="Level goals">
      {goals.map((g, i) => {
        const left = Math.max(0, g.target - g.current);
        return (
          <li key={i} className={`goal-chip${g.done ? ' is-done' : ''}`} title={describeGoal(g.goal, g.target)}>
            <GoalIcon goal={g.goal} size={34} />
            <span className="goal-chip__count">{g.done ? '✓' : g.goal.kind === 'score' ? left.toLocaleString() : left}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Pre-level variant: icon plus a sentence. */
export function GoalBriefing({ level }: { level: LevelConfig }) {
  return (
    <ul className="goal-briefing">
      {initialGoals(level).map((g, i) => (
        <li key={i}>
          <GoalIcon goal={g.goal} size={48} />
          <span>{describeGoal(g.goal, g.target)}</span>
        </li>
      ))}
    </ul>
  );
}

