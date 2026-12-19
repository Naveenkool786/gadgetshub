/** Level goal definitions. Pure data, shared by engine, UI and level files. */

export type Goal =
  | { kind: 'score'; target: number }
  | { kind: 'collect'; tileType: number; count: number }
  | { kind: 'wrap' };

export interface GoalProgress {
  goal: Goal;
  current: number;
  target: number;
  done: boolean;
}

/** Display names for tile types 0–5 (match the tile artwork order). */
export const TILE_NAMES = ['Phones', 'Laptops', 'Headphones', 'Watches', 'TVs', 'Cameras'] as const;

export function describeGoal(goal: Goal, wrapTotal = 0): string {
  switch (goal.kind) {
    case 'score':
      return `Score ${goal.target.toLocaleString()}`;
    case 'collect':
      return `Collect ${goal.count} ${TILE_NAMES[goal.tileType]}`;
    case 'wrap':
      return `Unwrap ${wrapTotal} bubble wrap`;
  }
}
