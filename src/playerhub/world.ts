/**
 * PlayerHub registered as a regular world: divisions are collections,
 * characters are collectible items, and the fighting modes plug in through
 * a world module. Nothing in the app shell is PlayerHub-specific.
 */
import { TOTAL_LEVELS } from '../data/levels.ts';
import type { CollectibleItem, CollectionCategory, Venue, WorldDefinition } from '../worlds/types.ts';
import { createRoster, DIVISIONS, FIGHTING_STYLES } from './characters/roster.ts';
import type { CharacterProfile } from './characters/types.ts';
import { PLAYERHUB_UNLOCK_LEVEL } from './config.ts';

const DIVISION_REWARDS: Record<string, CollectionCategory['completionReward']> = {
  'martial-arts': { coins: 800, stars: 4, badge: 'Dojo Master' },
  superheroes: { coins: 600, stars: 3, badge: 'Guardian' },
  'sci-fi': { coins: 600, stars: 3, badge: 'Future Proof' },
  fantasy: { coins: 600, stars: 3, badge: 'Living Legend' },
  'action-agents': { coins: 600, stars: 3, badge: 'Top Agent' },
  sports: { coins: 800, stars: 4, badge: 'Champion of Champions' },
};

/** A character as a collectible item (one source of truth: the roster). */
export function characterToItem(c: CharacterProfile): CollectibleItem {
  const style = FIGHTING_STYLES.find((s) => s.id === c.style)!;
  return {
    id: c.id,
    name: c.name,
    categoryId: c.division,
    subcategoryId: c.style,
    description: `“${c.alias}”. ${c.bio}`,
    rarity: c.rarity,
    image: `/playerhub/portraits/${c.id}.png`,
    unlock: c.unlock,
    customizable: c.costumes.map((k) => k.name),
    specs: {
      Style: style.name,
      Height: `${c.appearance.heightCm} cm`,
      Health: String(c.baseStats.health),
      Strength: String(c.baseStats.strength),
      Speed: String(c.baseStats.speed),
      Defence: String(c.baseStats.defence),
      Energy: String(c.baseStats.energy),
    },
  };
}

export function createPlayerHubWorld(unlockLevel = PLAYERHUB_UNLOCK_LEVEL): WorldDefinition {
  const roster = createRoster(unlockLevel);
  const lvl = (n: number) => ({ kind: 'level', level: Math.min(TOTAL_LEVELS, n) }) as const;

  // Each division lists only the fighting styles its characters use.
  const categories: CollectionCategory[] = DIVISIONS.map((d) => ({
    id: d.id,
    name: d.name,
    icon: d.icon,
    color: d.color,
    subcategories: FIGHTING_STYLES.filter((s) => roster.some((c) => c.division === d.id && c.style === s.id)).map((s) => ({ id: s.id, name: s.name })),
    completionReward: DIVISION_REWARDS[d.id],
  }));

  const venues: Venue[] = [
    {
      id: 'training-dojo',
      name: 'Training Dojo',
      description: 'Mats, bags and sparring rings where martial artists, athletes and agents sharpen their skills.',
      icon: 'fist',
      categoryIds: ['martial-arts', 'sports', 'action-agents'],
      unlock: lvl(unlockLevel),
      buildStages: [
        { name: 'Sparring mats', stars: 2, coins: 300 },
        { name: 'Heavy-bag wall', stars: 2, coins: 350 },
        { name: 'Boxing ring', stars: 3, coins: 450 },
        { name: 'Hall of champions', stars: 3, coins: 500 },
      ],
      upgrades: [
        { name: 'Pro equipment', stars: 3, coins: 700, requiresLevel: Math.min(TOTAL_LEVELS, unlockLevel + 3) },
        { name: 'Arena lighting', stars: 4, coins: 1000, requiresLevel: Math.min(TOTAL_LEVELS, unlockLevel + 7) },
      ],
      displaySlots: [2, 3, 5],
      features: [{ kind: 'showcase' }, { kind: 'progress' }],
      experiences: ['Sparring tournaments', 'Combo trials'],
    },
    {
      id: 'hero-tower',
      name: 'Hero Tower',
      description: 'A skyline headquarters for superheroes, sci-fi warriors and legends of myth.',
      icon: 'shield',
      categoryIds: ['superheroes', 'sci-fi', 'fantasy'],
      unlock: lvl(unlockLevel + 4),
      buildStages: [
        { name: 'Foundations', stars: 3, coins: 400 },
        { name: 'Tech lab', stars: 3, coins: 450 },
        { name: 'Arcane library', stars: 3, coins: 500 },
        { name: 'Rooftop beacon', stars: 4, coins: 600 },
      ],
      upgrades: [
        { name: 'Holo-briefing room', stars: 4, coins: 900, requiresLevel: Math.min(TOTAL_LEVELS, unlockLevel + 7) },
        { name: 'Skyline hangar', stars: 5, coins: 1200, requiresLevel: TOTAL_LEVELS },
      ],
      displaySlots: [2, 3, 4],
      features: [{ kind: 'showcase' }, { kind: 'progress' }],
      experiences: ['Team missions', 'Villain raids'],
    },
  ];

  return {
    id: 'playerhub',
    name: 'PlayerHub',
    shortName: 'PlayerHub',
    tagline: 'Fighters & heroes',
    description: 'Collect original fighters and heroes, train them, upgrade them and get ready for duels, team battles and the Championship.',
    icon: 'fist',
    theme: { from: '#dc2626', to: '#7c3aed', accent: '#facc15' },
    unlock: lvl(unlockLevel),
    quizLabel: 'Fight quiz',
    categories,
    items: roster.map(characterToItem),
    venues,
    quizTopics: [
      { id: 'fight-science', name: 'Sports & fight science', categoryIds: ['sports', 'martial-arts'] },
      { id: 'hero-lore', name: 'Heroes & legends', categoryIds: ['superheroes', 'fantasy', 'sci-fi'] },
    ],
    weeklyChallenges: [
      { id: 'playerhub-week-training', title: 'Training Week', description: 'Win 8 puzzle levels to fund your fighters.', goal: { kind: 'win-levels', count: 8 }, reward: { coins: 500, stars: 3 } },
      { id: 'playerhub-week-stars', title: 'Star Power', description: 'Earn 12 level stars.', goal: { kind: 'earn-stars', count: 12 }, reward: { coins: 500, stars: 2 } },
    ],
    modules: [
      {
        id: 'arena',
        title: 'PlayerHub Arena',
        description: 'Train fighters, plan duels and team battles, and follow the Championship.',
        icon: 'fist',
        itemView: 'character',
        entries: [
          { view: 'home', title: 'PlayerHub Home', description: 'Your fighters, modes and achievements.', icon: 'home' },
          { view: 'roster', title: 'Character Collection', description: 'All fighters and how to unlock them.', icon: 'users' },
          { view: 'training', title: 'Training', description: 'Practise moves and earn character XP.', icon: 'fist' },
          { view: 'duel', title: 'Duel Mode', description: 'One-on-one fights, best of three.', icon: 'target' },
          { view: 'team', title: 'Team Battle', description: 'Three fighters, one active, two in reserve.', icon: 'shield' },
          { view: 'championship', title: 'Championship', description: 'Climb five tiers to become champion.', icon: 'trophy' },
        ],
      },
    ],
  };
}

export const playerHubWorld = createPlayerHubWorld();
