/**
 * Shared achievement registry. Worlds contribute their own lists; the
 * transaction layer calls grantAchievements() after every successful change,
 * so achievements (and their rewards) are granted exactly once.
 */
import { PLAYERHUB_ACHIEVEMENTS } from '../playerhub/achievements.ts';
import type { PlayerState } from '../state/types.ts';
import { registerAchievementNames } from '../worlds/unlocks.ts';
import type { AchievementDef } from './achievementTypes.ts';
import { MAX_TRANSACTIONS, type Transaction } from './types.ts';

export const ACHIEVEMENTS: AchievementDef[] = [...PLAYERHUB_ACHIEVEMENTS];

registerAchievementNames(ACHIEVEMENTS);

export function getAchievement(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((a) => a.id === id);
}

/** Grant every achievement whose rule now holds and that is not yet earned. */
export function grantAchievements(state: PlayerState, now: number): { state: PlayerState; granted: AchievementDef[] } {
  let s = state;
  const granted: AchievementDef[] = [];
  // Loop: one achievement's reward could satisfy another rule.
  for (let pass = 0; pass < 5; pass++) {
    const fresh = ACHIEVEMENTS.filter((a) => !s.achievements[a.id] && a.check(s));
    if (!fresh.length) break;
    for (const a of fresh) {
      const tx: Transaction = { id: s.inventory.nextTxId, at: now, kind: 'achievement', label: `Achievement: ${a.name}`, coins: a.reward.coins, stars: a.reward.stars, ref: a.id };
      s = {
        ...s,
        coins: s.coins + a.reward.coins,
        stars: s.stars + a.reward.stars,
        achievements: { ...s.achievements, [a.id]: { earnedAt: now } },
        inventory: {
          ...s.inventory,
          badges: [...s.inventory.badges, { id: `achievement:${a.id}`, name: a.name, worldId: a.worldId, kind: 'achievement', earnedAt: now }],
          transactions: [tx, ...s.inventory.transactions].slice(0, MAX_TRANSACTIONS),
          nextTxId: s.inventory.nextTxId + 1,
        },
      };
      granted.push(a);
    }
  }
  return { state: s, granted };
}
