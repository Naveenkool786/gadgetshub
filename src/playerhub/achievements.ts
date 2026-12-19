/**
 * PlayerHub achievements. Each rule is a pure check on the player state;
 * economy/achievements.ts grants them (once) after every transaction.
 */
import type { AchievementDef } from '../economy/achievementTypes.ts';
import { CHARACTERS } from './characters/roster.ts';

const ownedCount = (s: Parameters<AchievementDef['check']>[0]) => CHARACTERS.filter((c) => s.inventory.owned[c.id]).length;

export const PLAYERHUB_ACHIEVEMENTS: AchievementDef[] = [
  { id: 'ph-first-fighter', name: 'First Fighter', description: 'Add your first character to PlayerHub.', worldId: 'playerhub', reward: { coins: 200, stars: 0 }, check: (s) => ownedCount(s) >= 1 },
  { id: 'ph-roster-4', name: 'Growing Roster', description: 'Own four characters.', worldId: 'playerhub', reward: { coins: 400, stars: 2 }, check: (s) => ownedCount(s) >= 4 },
  { id: 'ph-full-roster', name: 'Full Roster', description: 'Own every PlayerHub character.', worldId: 'playerhub', reward: { coins: 1000, stars: 5 }, check: (s) => ownedCount(s) === CHARACTERS.length },
  {
    id: 'ph-first-training',
    name: 'First Sweat',
    description: 'Finish a training session of 10 seconds or more.',
    worldId: 'playerhub',
    reward: { coins: 100, stars: 0 },
    check: (s) => Object.values(s.characters).some((c) => c.trainingSessions >= 1),
  },
  {
    id: 'ph-training-graduate',
    name: 'Training Graduate',
    description: 'Finish three training sessions with one character.',
    worldId: 'playerhub',
    reward: { coins: 300, stars: 1 },
    check: (s) => Object.values(s.characters).some((c) => c.trainingSessions >= 3),
  },
  {
    id: 'ph-combo-10',
    name: 'Ten-Hit Wonder',
    description: 'Land a 10-hit combo in training.',
    worldId: 'playerhub',
    reward: { coins: 300, stars: 1 },
    check: (s) => Object.values(s.characters).some((c) => c.bestCombo >= 10),
  },
  {
    id: 'ph-level-5',
    name: 'Rising Star',
    description: 'Upgrade any character to level 5.',
    worldId: 'playerhub',
    reward: { coins: 500, stars: 2 },
    check: (s) => Object.values(s.characters).some((c) => c.level >= 5),
  },
  {
    id: 'ph-champion-bronze',
    name: 'Bronze Contender',
    description: 'Clear the first Championship tier.',
    worldId: 'playerhub',
    reward: { coins: 500, stars: 2 },
    check: (s) => s.playerhub.championshipTier >= 1,
  },
  {
    id: 'ph-champion',
    name: 'Grand Champion',
    description: 'Clear every Championship tier.',
    worldId: 'playerhub',
    reward: { coins: 3000, stars: 10 },
    check: (s) => s.playerhub.championshipTier >= 5,
  },
];
