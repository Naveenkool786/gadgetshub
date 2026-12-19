/** Star rating rules, shared by the game session and the UI. */

/** Star thresholds as multiples of a level's star score. */
export const STAR_THRESHOLDS = [1, 1.35, 1.7] as const;

export function starsFor(score: number, starScore: number): number {
  let stars = 0;
  for (const m of STAR_THRESHOLDS) if (score >= starScore * m) stars++;
  return stars;
}
