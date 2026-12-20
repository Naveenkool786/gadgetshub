/**
 * Living scenes: an illustrated room for a venue where a shopkeeper and a robot
 * pet walk over and build each construction stage and upgrade, and the player
 * picks one of three designs for it (free to change later).
 *
 * Pure data (no React, no drawing) so saves and transactions can validate
 * design choices. The artwork lives in src/living/art/.
 */
import type { VenueProgress } from '../economy/types.ts';

/** Which venue task reveals this spot. */
export type SpotTask = { kind: 'stage'; index: number } | { kind: 'upgrade'; index: number };

export interface SpotDesign {
  id: string;
  name: string;
}

export interface SceneSpot {
  id: string;
  task: SpotTask;
  /** Where the shopkeeper stands to build it (scene units, 1000 × 600). */
  at: { x: number; y: number };
  /** Three designs to pick from; one entry means there is no choice. */
  designs: SpotDesign[];
  /** What the shopkeeper says while building it. */
  line: string;
}

export interface LivingSceneDef {
  worldId: string;
  venueId: string;
  shopkeeper: { name: string; home: { x: number; y: number } };
  pet: { name: string };
  /** Greeting the first time, before anything is built. */
  welcome: string;
  /** Greeting once work has started. */
  welcomeBack: string;
  /** Said once everything available is built. */
  allDone: string;
  spots: SceneSpot[];
}

export const SCENE_W = 1000;
export const SCENE_H = 600;

const smartphoneGallery: LivingSceneDef = {
  worldId: 'gadgets',
  venueId: 'smartphone-gallery',
  shopkeeper: { name: 'Tara', home: { x: 520, y: 505 } },
  pet: { name: 'Bolt' },
  welcome: "Welcome to the Smartphone Gallery! It's a bit of a mess. Let's make it shine.",
  welcomeBack: 'Welcome back! Tap anything we built to change its style.',
  allDone: 'Our gallery looks amazing! More upgrades open as you win more levels.',
  spots: [
    {
      id: 'clear',
      task: { kind: 'stage', index: 0 },
      at: { x: 470, y: 500 },
      designs: [{ id: 'clean', name: 'Clean' }],
      line: 'Out with the old boxes. Bolt, grab the broom!',
    },
    {
      id: 'tables',
      task: { kind: 'stage', index: 1 },
      at: { x: 330, y: 515 },
      designs: [
        { id: 'oak', name: 'Classic Oak' },
        { id: 'studio', name: 'Studio White' },
        { id: 'neon', name: 'Neon Edge' },
      ],
      line: 'Glass tables, so every phone gets the spotlight.',
    },
    {
      id: 'compare',
      task: { kind: 'stage', index: 2 },
      at: { x: 760, y: 500 },
      designs: [
        { id: 'walnut', name: 'Walnut Counter' },
        { id: 'mint', name: 'Mint Kiosk' },
        { id: 'chrome', name: 'Chrome Bar' },
      ],
      line: 'A comparison bar, to try phones side by side.',
    },
    {
      id: 'feature',
      task: { kind: 'stage', index: 3 },
      at: { x: 150, y: 520 },
      designs: [
        { id: 'pedestal', name: 'Spotlight Pedestal' },
        { id: 'ring', name: 'Floating Ring' },
        { id: 'crystal', name: 'Crystal Tower' },
      ],
      line: 'The star of the show goes right by the door!',
    },
    {
      id: 'lights',
      task: { kind: 'upgrade', index: 0 },
      at: { x: 520, y: 495 },
      designs: [
        { id: 'spots', name: 'Warm Spotlights' },
        { id: 'strips', name: 'LED Strips' },
        { id: 'pendants', name: 'Pendant Lamps' },
      ],
      line: 'Brighter displays. Phones love good lighting.',
    },
    {
      id: 'makeover',
      task: { kind: 'upgrade', index: 1 },
      at: { x: 560, y: 505 },
      designs: [
        { id: 'ocean', name: 'Ocean Blue' },
        { id: 'coral', name: 'Sunset Coral' },
        { id: 'midnight', name: 'Midnight Tech' },
      ],
      line: 'A flagship makeover: new walls, new floor, new sign!',
    },
  ],
};

export const LIVING_SCENES: LivingSceneDef[] = [smartphoneGallery];

export function getLivingScene(worldId: string, venueId: string): LivingSceneDef | undefined {
  return LIVING_SCENES.find((s) => s.worldId === worldId && s.venueId === venueId);
}

/** Has the venue task behind this spot been paid for? */
export function isSpotBuilt(spot: SceneSpot, progress: Pick<VenueProgress, 'stagesDone' | 'level'>): boolean {
  return spot.task.kind === 'stage' ? progress.stagesDone > spot.task.index : progress.level >= spot.task.index + 2;
}

/** Chosen design index for a spot (0 = first design, the default). */
export function chosenDesign(spot: SceneSpot, progress: Pick<VenueProgress, 'designs'>): number {
  const d = progress.designs?.[spot.id];
  return typeof d === 'number' && Number.isInteger(d) && d >= 0 && d < spot.designs.length ? d : 0;
}

/** Keep only design choices for known, built spots with valid indexes. */
export function sanitizeDesigns(scene: LivingSceneDef | undefined, progress: VenueProgress, raw: unknown): Record<string, number> | undefined {
  if (!scene || !raw || typeof raw !== 'object') return undefined;
  const out: Record<string, number> = {};
  for (const spot of scene.spots) {
    const v = (raw as Record<string, unknown>)[spot.id];
    if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < spot.designs.length && isSpotBuilt(spot, progress)) out[spot.id] = v;
  }
  return Object.keys(out).length ? out : undefined;
}
