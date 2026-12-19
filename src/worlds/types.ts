/**
 * Data model shared by every collection world (Gadgets, Transport, …).
 *
 * A world is pure data: adding one means adding a folder under src/worlds/
 * and registering it in registry.ts. Screens, unlock rules and tests read
 * worlds only through these types, so nothing else needs rebuilding.
 */
import type { IconName } from '../components/Icon';

export type WorldId = 'gadgets' | 'transport' | 'playerhub';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export const RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

/** How an item, venue or world becomes available. */
export type UnlockCondition =
  /** Complete a level on the shared level path. */
  | { kind: 'level'; level: number }
  /** Total level stars earned across the map. */
  | { kind: 'stars'; stars: number }
  /** Buy with coins (purchasing arrives with the Collection milestone). */
  | { kind: 'coins'; coins: number }
  /** Daily Quiz streak of N days (Daily Quiz milestone). */
  | { kind: 'quiz-streak'; days: number }
  /** Prize of a weekly collection challenge (Weekly Challenge milestone). */
  | { kind: 'weekly-challenge'; challengeId: string }
  /** Own every other item of a category in the same world. */
  | { kind: 'collection'; categoryId: string }
  /** Reward of a special mission (Missions milestone). */
  | { kind: 'mission'; missionId: string }
  /** Shared player level (from XP), not a puzzle level. */
  | { kind: 'player-level'; level: number }
  /** Own every item of a collection in any world (cross-world requirement). */
  | { kind: 'world-collection'; worldId: WorldId; categoryId: string }
  /** Earn a shared achievement (training, championship, …). */
  | { kind: 'achievement'; achievementId: string }
  /** Limited-time special event (Events milestone). */
  | { kind: 'event'; eventId: string };

export type BoosterId = 'hammer' | 'shuffle' | 'extra-moves';

export interface Subcategory {
  id: string;
  name: string;
}

export interface CollectionCategory {
  id: string;
  name: string;
  icon: IconName;
  color: string;
  subcategories: Subcategory[];
  /** Paid out once when every item in the category is collected. */
  completionReward: { coins: number; stars: number; badge: string; boosters?: Partial<Record<BoosterId, number>> };
}

export interface CollectibleItem {
  id: string;
  name: string;
  categoryId: string;
  subcategoryId: string;
  description: string;
  rarity: Rarity;
  /** Artwork path under /public; generated badge art is shown until it exists. */
  image: string;
  unlock: UnlockCondition;
  /** Parts the player can restyle once owned (display & customization milestone). */
  customizable?: string[];
  /** Key specs shown in item details and comparisons. */
  specs?: Record<string, string>;
}

export interface BuildStage {
  name: string;
  stars: number;
  coins: number;
}

export interface VenueUpgrade {
  name: string;
  stars: number;
  coins: number;
  /** Requires this level completed on the level path. */
  requiresLevel: number;
}

/** Interactive panels a completed venue offers (besides display areas). */
export type VenueFeature =
  | { kind: 'info-board'; title: string; mode: 'departures' | 'flights' }
  | { kind: 'compare'; subcategoryIds: string[] }
  | { kind: 'showcase' }
  | { kind: 'leaderboard'; title: string }
  | { kind: 'progress' };

/** A place in the world the player builds up: showroom, airport, station … */
export interface Venue {
  id: string;
  name: string;
  description: string;
  icon: IconName;
  /** Categories whose items are displayed here. */
  categoryIds: string[];
  unlock: UnlockCondition;
  /** Construction stages, in build order; each is paid with stars and coins. */
  buildStages: BuildStage[];
  /** Upgrades after construction (venue levels 2, 3 …). */
  upgrades: VenueUpgrade[];
  /** Display slots per venue level: index 0 = level 1 (just built). */
  displaySlots: number[];
  features: VenueFeature[];
  /** Interactive experiences planned for later milestones (shown as "coming later"). */
  experiences: string[];
}

export interface QuizTopic {
  id: string;
  name: string;
  categoryIds: string[];
}

export interface WeeklyChallengeTemplate {
  id: string;
  title: string;
  description: string;
  goal: { kind: 'collect-from-category'; categoryId: string; count: number } | { kind: 'win-levels'; count: number } | { kind: 'earn-stars'; count: number };
  reward: { coins: number; stars: number; itemId?: string };
}

export interface WorldTheme {
  /** Gradient used for the hero card and world accents. */
  from: string;
  to: string;
  accent: string;
}

/**
 * An extra game mode a world plugs in (beyond collections and venues), e.g.
 * PlayerHub's fighting module. The UI looks up `id` in src/modules/registry.ts
 * and lazy-loads it, so worlds never need special-case navigation.
 */
export interface WorldModuleRef {
  id: string;
  title: string;
  description: string;
  icon: IconName;
  /** Shortcuts shown on the World Hub; `view` is passed to the module. */
  entries: { view: string; title: string; description: string; icon: IconName }[];
  /** If set, item details link to this module view for the item. */
  itemView?: string;
}

export interface WorldDefinition {
  id: WorldId;
  name: string;
  /** Compact name for tabs on small screens. */
  shortName: string;
  tagline: string;
  description: string;
  icon: IconName;
  theme: WorldTheme;
  unlock: UnlockCondition;
  /** Label used on the shared Daily Quiz card while this world is active. */
  quizLabel: string;
  categories: CollectionCategory[];
  items: CollectibleItem[];
  venues: Venue[];
  quizTopics: QuizTopic[];
  weeklyChallenges: WeeklyChallengeTemplate[];
  /** Optional extra modes (see WorldModuleRef). */
  modules?: WorldModuleRef[];
}
