import type { IconName } from '../components/Icon';

export type ScreenId =
  | 'home'
  | 'map'
  | 'puzzle'
  | 'world'
  | 'venue'
  | 'collection'
  | 'category'
  | 'item'
  | 'inventory'
  | 'module'
  | 'quiz'
  | 'missions'
  | 'weekly'
  | 'rewards'
  | 'profile';

export interface ModuleInfo {
  id: ScreenId;
  title: string;
  tagline: string;
  icon: IconName;
  gradient: [string, string];
  /** Milestone in which the module becomes fully playable (1 = available now). */
  milestone: number;
  planned: string[];
}

export const MODULES: ModuleInfo[] = [
  {
    id: 'map',
    title: 'Level Map',
    tagline: 'Pick a puzzle level',
    icon: 'map',
    gradient: ['#6366f1', '#8b5cf6'],
    milestone: 1,
    planned: [],
  },
  {
    id: 'collection',
    title: 'Collection',
    tagline: 'Gadgets & vehicles',
    icon: 'grid',
    gradient: ['#06b6d4', '#3b82f6'],
    milestone: 1,
    planned: [],
  },
  {
    id: 'quiz',
    title: 'Daily Quiz',
    tagline: 'Test your tech IQ',
    icon: 'quiz',
    gradient: ['#22c55e', '#14b8a6'],
    milestone: 4,
    planned: ['Five questions a day, themed by the world you are in', 'Streak bonuses for daily play', 'Coin rewards for correct answers'],
  },
  {
    id: 'missions',
    title: 'Daily Missions',
    tagline: 'Quick daily goals',
    icon: 'target',
    gradient: ['#eab308', '#f97316'],
    milestone: 4,
    planned: ['Three fresh missions every day', 'Progress tracked from puzzle play', 'Claim coin and star rewards'],
  },
  {
    id: 'weekly',
    title: 'Weekly Challenge',
    tagline: 'Bigger goals, bigger prizes',
    icon: 'trophy',
    gradient: ['#a855f7', '#ec4899'],
    milestone: 5,
    planned: ['A themed collection challenge each week', 'Tiered reward track', 'Exclusive prizes like the Tempesta X1 supercar'],
  },
  {
    id: 'rewards',
    title: 'Rewards',
    tagline: 'Coins, chests & bonuses',
    icon: 'gift',
    gradient: ['#f59e0b', '#eab308'],
    milestone: 5,
    planned: ['Daily login reward', 'Reward chests from level stars', 'Coin history'],
  },
  {
    id: 'profile',
    title: 'Profile',
    tagline: 'Stats & achievements',
    icon: 'user',
    gradient: ['#64748b', '#334155'],
    milestone: 1,
    planned: [],
  },
];

export function moduleById(id: ScreenId): ModuleInfo | undefined {
  return MODULES.find((m) => m.id === id);
}
