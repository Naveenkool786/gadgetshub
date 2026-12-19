import type { Rarity, VenueFeature } from './types.ts';

export const RARITY_LABEL: Record<Rarity, string> = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' };

export const FEATURE_NAME: Record<VenueFeature['kind'], string> = {
  'info-board': 'Information board',
  compare: 'Product comparison',
  showcase: 'Featured showcase',
  leaderboard: 'Practice leaderboard',
  progress: 'Collection progress',
};
