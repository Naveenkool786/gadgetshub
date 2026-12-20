import { ACHIEVEMENTS } from '../economy/achievements.ts';
import { emptyInventory, type Inventory, type VenueProgress } from '../economy/types.ts';
import { getCharacter } from '../playerhub/characters/roster.ts';
import { MAX_CHARACTER_LEVEL } from '../playerhub/config.ts';
import { defaultProgress } from '../playerhub/progression.ts';
import { defaultPlayerHubState, type CharacterProgress, type PlayerHubState } from '../playerhub/types.ts';
import { DEFAULT_WORLD, findItem, getWorld, isWorldId } from '../worlds/registry.ts';
import { MAX_LIVES } from './progression.ts';
import type { PlayerState } from './types.ts';
import { getLivingScene, sanitizeDesigns } from '../living/scenes.ts';

/** Key kept from v1 so existing saves migrate instead of being lost. */
export const STORAGE_KEY = 'gadgetshub.player.v1';
export const SAVE_VERSION = 5;

/** Starting profile with sample values so the dashboard is lively on first launch. */
export function createDefaultPlayer(now = Date.now()): PlayerState {
  return {
    version: 5,
    name: 'Gadget Fan',
    coins: 500,
    stars: 2,
    xp: 0,
    unlockedLevel: 1,
    levelStars: {},
    bestScores: {},
    stats: { gamesPlayed: 0, gamesWon: 0, tilesCleared: 0, bestCombo: 0, specialsMade: 0 },
    lives: MAX_LIVES,
    livesUpdatedAt: now,
    activeWorld: DEFAULT_WORLD,
    worldsAnnounced: [DEFAULT_WORLD],
    inventory: emptyInventory(),
    venues: {},
    characters: {},
    achievements: {},
    playerhub: defaultPlayerHubState(),
    createdAt: new Date(now).toISOString(),
  };
}

const nonNegInt = (n: unknown, fallback: number) => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : fallback);

/** Keep only inventory entries that still make sense (known items, sane numbers). */
function sanitizeInventory(raw: Partial<Inventory> | undefined): Inventory {
  const inv = emptyInventory();
  if (!raw || typeof raw !== 'object') return inv;
  for (const [id, rec] of Object.entries(raw.owned ?? {})) {
    const found = findItem(id);
    if (found && rec && typeof rec === 'object') inv.owned[id] = { worldId: found.world.id, acquiredAt: nonNegInt(rec.acquiredAt, 0), method: rec.method ?? 'earned' };
  }
  inv.claimedCollections = [...new Set((raw.claimedCollections ?? []).filter((k) => typeof k === 'string'))];
  inv.badges = Array.isArray(raw.badges) ? raw.badges.filter((b) => b && typeof b.id === 'string') : [];
  for (const b of Object.keys(inv.boosters) as (keyof Inventory['boosters'])[]) inv.boosters[b] = nonNegInt(raw.boosters?.[b], 0);
  inv.transactions = Array.isArray(raw.transactions) ? raw.transactions.slice(0, 100) : [];
  inv.nextTxId = nonNegInt(raw.nextTxId, inv.transactions.length + 1) || 1;
  return inv;
}

/** Drop venues that no longer exist and displays of items that are not owned. */
function sanitizeVenues(raw: Record<string, VenueProgress> | undefined, inv: Inventory): Record<string, VenueProgress> {
  const out: Record<string, VenueProgress> = {};
  if (!raw || typeof raw !== 'object') return out;
  const seen = new Set<string>();
  for (const [key, vp] of Object.entries(raw)) {
    const [worldId, venueId] = key.split(':');
    const venue = isWorldId(worldId) ? getWorld(worldId).venues.find((v) => v.id === venueId) : undefined;
    if (!venue || !vp) continue;
    const stagesDone = Math.min(nonNegInt(vp.stagesDone, 0), venue.buildStages.length);
    const level = stagesDone < venue.buildStages.length ? 0 : Math.min(Math.max(1, nonNegInt(vp.level, 1)), venue.upgrades.length + 1);
    const slots = level > 0 ? venue.displaySlots[level - 1] : 0;
    const displays: (string | null)[] = [];
    for (let i = 0; i < slots; i++) {
      const id = Array.isArray(vp.displays) ? vp.displays[i] : null;
      const ok = typeof id === 'string' && inv.owned[id] && !seen.has(id) && venue.categoryIds.includes(findItem(id)?.item.categoryId ?? '');
      if (ok) seen.add(id);
      displays.push(ok ? id : null);
    }
    const designs = sanitizeDesigns(getLivingScene(worldId, venueId), { stagesDone, level, displays }, vp.designs);
    out[key] = designs ? { stagesDone, level, displays, designs } : { stagesDone, level, displays };
  }
  return out;
}

/**
 * Load the saved player. Older versions are migrated; unknown or corrupt
 * saves fall back to defaults, and missing fields are filled in.
 *
 * v1 → v2: adds lives (full) and the specialsMade stat.
 * v2 → v3: adds activeWorld and worldsAnnounced (multi-world support).
 * v3 → v4: adds inventory (owned items, badges, boosters, history) and venue construction.
 * v4 → v5: adds PlayerHub: per-character progress, shared achievements, PlayerHub choices.
 */
export function migratePlayer(parsed: unknown, now = Date.now()): PlayerState {
  const fallback = createDefaultPlayer(now);
  if (!parsed || typeof parsed !== 'object') return fallback;
  const p = parsed as Partial<Omit<PlayerState, 'version'>> & { version?: number };
  if (typeof p.version !== 'number' || p.version < 1 || p.version > SAVE_VERSION) return fallback;
  const inventory = sanitizeInventory(p.inventory);
  return {
    ...fallback,
    ...p,
    version: 5,
    coins: nonNegInt(p.coins, fallback.coins),
    stars: nonNegInt(p.stars, fallback.stars),
    stats: { ...fallback.stats, ...p.stats },
    levelStars: p.levelStars ?? {},
    bestScores: p.bestScores ?? {},
    lives: typeof p.lives === 'number' ? Math.min(MAX_LIVES, nonNegInt(p.lives, MAX_LIVES)) : MAX_LIVES,
    livesUpdatedAt: typeof p.livesUpdatedAt === 'number' ? p.livesUpdatedAt : now,
    activeWorld: isWorldId(p.activeWorld) ? p.activeWorld : DEFAULT_WORLD,
    worldsAnnounced: Array.isArray(p.worldsAnnounced) ? p.worldsAnnounced.filter(isWorldId) : [DEFAULT_WORLD],
    inventory,
    venues: sanitizeVenues(p.venues, inventory),
    characters: sanitizeCharacters(p.characters, inventory),
    achievements: sanitizeAchievements(p.achievements),
    playerhub: sanitizePlayerHub(p.playerhub, inventory),
  };
}

/** Keep progress only for known, owned characters, with valid levels and costumes. */
function sanitizeCharacters(raw: Record<string, CharacterProgress> | undefined, inv: Inventory): Record<string, CharacterProgress> {
  const out: Record<string, CharacterProgress> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [id, c] of Object.entries(raw)) {
    const profile = getCharacter(id);
    if (!profile || !inv.owned[id] || !c || typeof c !== 'object') continue;
    const base = defaultProgress(profile);
    const valid = new Set(profile.costumes.map((k) => k.id));
    const costumes = [...new Set([base.costume, ...(Array.isArray(c.costumes) ? c.costumes : []).filter((k) => valid.has(k))])];
    out[id] = {
      level: Math.min(MAX_CHARACTER_LEVEL, Math.max(1, nonNegInt(c.level, 1))),
      xp: nonNegInt(c.xp, 0),
      costume: costumes.includes(c.costume) ? c.costume : base.costume,
      costumes,
      trainingSessions: nonNegInt(c.trainingSessions, 0),
      bestCombo: nonNegInt(c.bestCombo, 0),
    };
  }
  return out;
}

function sanitizeAchievements(raw: Record<string, { earnedAt: number }> | undefined): Record<string, { earnedAt: number }> {
  const out: Record<string, { earnedAt: number }> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const a of ACHIEVEMENTS) if (raw[a.id]) out[a.id] = { earnedAt: nonNegInt(raw[a.id].earnedAt, 0) };
  return out;
}

function sanitizePlayerHub(raw: Partial<PlayerHubState> | undefined, inv: Inventory): PlayerHubState {
  const d = defaultPlayerHubState();
  if (!raw || typeof raw !== 'object') return d;
  const team = Array.isArray(raw.team) ? [...new Set(raw.team.filter((id) => typeof id === 'string' && inv.owned[id] && getCharacter(id)))].slice(0, 3) : [];
  return {
    selectedFighter: typeof raw.selectedFighter === 'string' && inv.owned[raw.selectedFighter] && getCharacter(raw.selectedFighter) ? raw.selectedFighter : null,
    team: team.length === 3 ? team : [],
    lastTraining: raw.lastTraining && typeof raw.lastTraining === 'object' && getCharacter(raw.lastTraining.characterId) ? raw.lastTraining : null,
    championshipTier: Math.min(5, nonNegInt(raw.championshipTier, 0)),
  };
}

export function loadPlayer(): PlayerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultPlayer();
    return migratePlayer(JSON.parse(raw));
  } catch {
    return createDefaultPlayer();
  }
}

export function savePlayer(p: PlayerState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Storage full or blocked (private mode): the game keeps running in memory.
  }
}

export function clearPlayer(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
