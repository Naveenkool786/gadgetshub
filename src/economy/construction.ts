/**
 * Construction engine: where each venue is in its life cycle
 * Locked → Available → Under construction → Completed ⇄ Upgrade available.
 */
import type { PlayerState } from '../state/types.ts';
import type { BuildStage, Venue, VenueUpgrade, WorldDefinition } from '../worlds/types.ts';
import { isLevelCompleted, venueStatus, type UnlockStatus } from '../worlds/unlocks.ts';
import { progressView } from './collection.ts';
import type { VenueProgress } from './types.ts';

export type ConstructionPhase = 'locked' | 'available' | 'building' | 'completed' | 'upgrade-available';

export const PHASE_LABEL: Record<ConstructionPhase, string> = {
  locked: 'Locked',
  available: 'Ready to build',
  building: 'Under construction',
  completed: 'Completed',
  'upgrade-available': 'Upgrade available',
};

export interface VenueView {
  world: WorldDefinition;
  venue: Venue;
  phase: ConstructionPhase;
  unlock: UnlockStatus;
  progress: VenueProgress;
  stagesTotal: number;
  /** Next stage to pay for, while building. */
  nextStage?: BuildStage;
  /** Next upgrade (shown whether or not its level requirement is met). */
  nextUpgrade?: VenueUpgrade;
  upgradeLevelMet: boolean;
  maxLevel: number;
  /** Display slots at the current level (0 until built). */
  slots: number;
}

export const venueKey = (worldId: string, venueId: string) => `${worldId}:${venueId}`;

export function venueProgress(p: PlayerState, worldId: string, venueId: string): VenueProgress {
  return p.venues[venueKey(worldId, venueId)] ?? { stagesDone: 0, level: 0, displays: [] };
}

export function venueView(world: WorldDefinition, venue: Venue, p: PlayerState): VenueView {
  const progress = venueProgress(p, world.id, venue.id);
  const unlock = venueStatus(world, venue, progressView(p));
  const stagesTotal = venue.buildStages.length;
  const maxLevel = venue.upgrades.length + 1;
  const nextUpgrade = progress.level >= 1 ? venue.upgrades[progress.level - 1] : undefined;
  const upgradeLevelMet = !!nextUpgrade && isLevelCompleted(p, nextUpgrade.requiresLevel);

  let phase: ConstructionPhase;
  if (unlock.state !== 'unlocked') phase = 'locked';
  else if (progress.level === 0 && progress.stagesDone === 0) phase = 'available';
  else if (progress.level === 0) phase = 'building';
  else if (nextUpgrade && upgradeLevelMet) phase = 'upgrade-available';
  else phase = 'completed';

  return {
    world,
    venue,
    phase,
    unlock,
    progress,
    stagesTotal,
    nextStage: progress.level === 0 ? venue.buildStages[progress.stagesDone] : undefined,
    nextUpgrade,
    upgradeLevelMet,
    maxLevel,
    slots: progress.level > 0 ? venue.displaySlots[progress.level - 1] : 0,
  };
}

export function isBuilt(view: VenueView): boolean {
  return view.progress.level >= 1;
}
