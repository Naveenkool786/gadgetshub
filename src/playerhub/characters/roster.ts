/**
 * PlayerHub's initial roster: eight original characters (four male, four
 * female). Names, looks, biographies and abilities are invented for
 * GadgetsHub and do not reference any existing franchise.
 */
import { PLAYERHUB_UNLOCK_LEVEL } from '../config.ts';
import type { AnimationKey, CharacterProfile, Costume, Division, FightingStyle, ModelRef, StatBlock } from './types.ts';

export const DIVISIONS: Division[] = [
  { id: 'martial-arts', name: 'Martial Arts Fighters', description: 'Disciplined masters of traditional fighting arts.', color: '#ef4444', icon: 'fist' },
  { id: 'superheroes', name: 'Superheroes', description: 'Ordinary people who gained extraordinary power.', color: '#f59e0b', icon: 'shield' },
  { id: 'sci-fi', name: 'Sci-Fi Warriors', description: 'Fighters armed with tomorrow’s technology.', color: '#06b6d4', icon: 'chip' },
  { id: 'fantasy', name: 'Fantasy Legends', description: 'Heroes of myth who wield ancient energies.', color: '#a855f7', icon: 'sparkle' },
  { id: 'action-agents', name: 'Action Agents', description: 'Covert operatives trained for any situation.', color: '#64748b', icon: 'target' },
  { id: 'sports', name: 'Sports Champions', description: 'Title-winning athletes of the ring.', color: '#22c55e', icon: 'trophy' },
];

export const FIGHTING_STYLES: FightingStyle[] = [
  { id: 'karate', name: 'Karate', description: 'Linear, decisive strikes with strong stances.', moves: { jab: 'Lead Punch', cross: 'Reverse Punch', kick: 'Front Kick' }, reach: 1 },
  { id: 'kung-fu', name: 'Kung Fu', description: 'Flowing, circular combinations and fast hands.', moves: { jab: 'Palm Strike', cross: 'Tiger Claw', kick: 'Crescent Kick' }, reach: 0.95 },
  { id: 'kickboxing', name: 'Kickboxing', description: 'Punch-kick combinations with long-range power.', moves: { jab: 'Jab', cross: 'Straight Right', kick: 'Roundhouse' }, reach: 1.1 },
  { id: 'boxing', name: 'Boxing', description: 'Elite footwork and devastating hand speed.', moves: { jab: 'Jab', cross: 'Cross', kick: 'Body Hook' }, reach: 0.9 },
  { id: 'super-strength', name: 'Super Strength', description: 'Slow, crushing blows that shake the arena.', moves: { jab: 'Hammer Fist', cross: 'Haymaker', kick: 'Stomp Kick' }, reach: 1 },
  { id: 'energy-manipulation', name: 'Energy Manipulation', description: 'Channels raw energy into blasts and shields.', moves: { jab: 'Spark Palm', cross: 'Ember Push', kick: 'Arc Kick' }, reach: 1.15 },
  { id: 'tech-combat', name: 'Advanced Tech Combat', description: 'Powered gauntlets and smart targeting.', moves: { jab: 'Servo Jab', cross: 'Piston Cross', kick: 'Thruster Kick' }, reach: 1.05 },
  { id: 'defensive-arts', name: 'Martial Arts Defence', description: 'Redirects attacks and counters with precision.', moves: { jab: 'Parry Strike', cross: 'Elbow Counter', kick: 'Sweep' }, reach: 0.95 },
];

const ANIMATIONS: Record<AnimationKey, string> = {
  idle: 'Idle',
  walk: 'Walk',
  run: 'Run',
  punch: 'Punch',
  kick: 'Kick',
  block: 'Block',
  dodge: 'Dodge',
  hit: 'HitReact',
  knockdown: 'Knockdown',
  getUp: 'GetUp',
  special: 'Special',
  victory: 'Victory',
  defeat: 'Defeat',
};

/** Placeholder until professional GLB models are delivered (see docs/PLAYERHUB.md). */
const model = (id: string): ModelRef => ({
  status: 'placeholder',
  high: `/playerhub/models/${id}/${id}_high.glb`,
  low: `/playerhub/models/${id}/${id}_low.glb`,
  scale: 1,
  animations: ANIMATIONS,
});

const costumes = (id: string, base: Costume['palette'], alt: Costume['palette'], premium: Costume['palette'], names: [string, string, string], price: number): Costume[] => [
  { id: `${id}-classic`, name: names[0], palette: base, unlock: { kind: 'default' } },
  { id: `${id}-alt`, name: names[1], palette: alt, unlock: { kind: 'character-level', level: 3 } },
  { id: `${id}-premium`, name: names[2], palette: premium, unlock: { kind: 'coins', coins: price } },
];

const growth = (g: Partial<StatBlock>): StatBlock => ({ health: 25, strength: 2, speed: 2, defence: 2, energy: 2, ...g });

/** Build the roster; unlocks are relative to when PlayerHub opens. */
export function createRoster(unlockLevel = PLAYERHUB_UNLOCK_LEVEL): CharacterProfile[] {
  return [
    {
      id: 'daichi-morimura',
      name: 'Daichi Morimura',
      alias: 'Still Water',
      gender: 'male',
      division: 'martial-arts',
      style: 'karate',
      origin: 'Kaminori Harbour',
      bio: 'A harbour-town karate teacher who fights the way the tide moves: calm until the moment it isn’t. Daichi enters tournaments to fund the free dojo he runs for local kids.',
      appearance: { heightCm: 178, build: 'athletic', skin: '#e8b98f', hair: { style: 'short', color: '#1f1b18' }, proportions: { shoulders: 1.02, limbs: 1, head: 1 } },
      baseStats: { health: 1000, strength: 70, speed: 72, defence: 68, energy: 60 },
      growth: growth({ strength: 3, defence: 3 }),
      specials: [
        { id: 'breaking-point', name: 'Breaking Point', description: 'A focused reverse punch that drives through any guard.', kind: 'strike', energyCost: 40, power: 140, reach: 1.2, knockdown: true, unlockLevel: 1 },
        { id: 'calm-counter', name: 'Calm Counter', description: 'Absorbs an attack and answers with a lightning strike.', kind: 'counter', energyCost: 35, power: 110, reach: 1.1, knockdown: false, unlockLevel: 5 },
      ],
      rarity: 'common',
      unlock: { kind: 'level', level: unlockLevel },
      costumes: costumes('daichi-morimura', { primary: '#f8fafc', secondary: '#1e293b', accent: '#dc2626' }, { primary: '#1e3a8a', secondary: '#f8fafc', accent: '#facc15' }, { primary: '#111827', secondary: '#b91c1c', accent: '#fbbf24' }, ['Dojo Gi', 'Harbour Blue', 'Midnight Ember'], 800),
      model: model('daichi-morimura'),
    },
    {
      id: 'lan-qiuyue',
      name: 'Lan Qiuyue',
      alias: 'Autumn Crane',
      gender: 'female',
      division: 'martial-arts',
      style: 'kung-fu',
      origin: 'Willowstep Village',
      bio: 'Raised among the terraced tea fields of Willowstep, Lan blends crane-style footwork with dizzying hand combinations. She fights to prove that tradition can still win the modern ring.',
      appearance: { heightCm: 166, build: 'lean', skin: '#f1c9a5', hair: { style: 'bun', color: '#14110f' }, proportions: { shoulders: 0.94, limbs: 1.04, head: 1 } },
      baseStats: { health: 940, strength: 62, speed: 84, defence: 60, energy: 70 },
      growth: growth({ speed: 3, energy: 3, health: 22 }),
      specials: [
        { id: 'hundred-petals', name: 'Hundred Petals', description: 'A blur of palm strikes that ends in a spinning blow.', kind: 'strike', energyCost: 40, power: 120, reach: 1.1, knockdown: false, unlockLevel: 1 },
        { id: 'crane-ascent', name: 'Crane Ascent', description: 'A rising kick that launches opponents off their feet.', kind: 'strike', energyCost: 45, power: 135, reach: 1.2, knockdown: true, unlockLevel: 5 },
      ],
      rarity: 'common',
      unlock: { kind: 'level', level: unlockLevel },
      costumes: costumes('lan-qiuyue', { primary: '#b91c1c', secondary: '#fbbf24', accent: '#14532d' }, { primary: '#0f766e', secondary: '#f8fafc', accent: '#f59e0b' }, { primary: '#581c87', secondary: '#fde68a', accent: '#f472b6' }, ['Crimson Silk', 'Teal Terrace', 'Violet Lantern'], 800),
      model: model('lan-qiuyue'),
    },
    {
      id: 'tobi-okafor',
      name: 'Tobi Okafor',
      alias: 'The Metronome',
      gender: 'male',
      division: 'sports',
      style: 'boxing',
      origin: 'Port Halden',
      bio: 'A two-time regional boxing champion famous for punching in perfect rhythm. Tobi studies every opponent like sheet music, then plays them off the stage.',
      appearance: { heightCm: 185, build: 'muscular', skin: '#6b4226', hair: { style: 'buzz', color: '#0f0d0c' }, proportions: { shoulders: 1.1, limbs: 1.02, head: 0.98 } },
      baseStats: { health: 1050, strength: 80, speed: 70, defence: 62, energy: 50 },
      growth: growth({ strength: 3, health: 28 }),
      specials: [
        { id: 'metronome-rush', name: 'Metronome Rush', description: 'Four perfectly timed hooks that leave no gap to escape.', kind: 'strike', energyCost: 40, power: 130, reach: 1, knockdown: false, unlockLevel: 1 },
        { id: 'ring-ender', name: 'Ring Ender', description: 'A rising uppercut that ends rounds.', kind: 'strike', energyCost: 50, power: 160, reach: 0.9, knockdown: true, unlockLevel: 5 },
      ],
      rarity: 'uncommon',
      unlock: { kind: 'level', level: Math.min(30, unlockLevel + 2) },
      costumes: costumes('tobi-okafor', { primary: '#facc15', secondary: '#111827', accent: '#dc2626' }, { primary: '#f8fafc', secondary: '#1d4ed8', accent: '#facc15' }, { primary: '#7c2d12', secondary: '#fbbf24', accent: '#f8fafc' }, ['Title Fight Gold', 'Training Camp', 'Hall of Fame'], 1000),
      model: model('tobi-okafor'),
    },
    {
      id: 'ines-delacroix',
      name: 'Inès Delacroix',
      alias: 'Riptide',
      gender: 'female',
      division: 'sports',
      style: 'kickboxing',
      origin: 'Belmare Coast',
      bio: 'A former competitive swimmer turned kickboxing champion. Inès overwhelms opponents with long kicks that arrive like breaking waves.',
      appearance: { heightCm: 174, build: 'athletic', skin: '#d9a77c', hair: { style: 'ponytail', color: '#4a2c1a' }, proportions: { shoulders: 0.98, limbs: 1.08, head: 1 } },
      baseStats: { health: 960, strength: 72, speed: 78, defence: 58, energy: 62 },
      growth: growth({ speed: 3, strength: 3 }),
      specials: [
        { id: 'riptide-roundhouse', name: 'Riptide Roundhouse', description: 'A spinning roundhouse that sweeps opponents off their feet.', kind: 'strike', energyCost: 45, power: 140, reach: 1.4, knockdown: true, unlockLevel: 1 },
        { id: 'undertow', name: 'Undertow', description: 'A low sweep followed by a crushing axe kick.', kind: 'strike', energyCost: 40, power: 125, reach: 1.3, knockdown: true, unlockLevel: 5 },
      ],
      rarity: 'uncommon',
      unlock: { kind: 'coins', coins: 2000 },
      costumes: costumes('ines-delacroix', { primary: '#0ea5e9', secondary: '#f8fafc', accent: '#f97316' }, { primary: '#111827', secondary: '#22d3ee', accent: '#f8fafc' }, { primary: '#be123c', secondary: '#fde68a', accent: '#0f172a' }, ['Surf Line', 'Night Swim', 'Coral Crown'], 900),
      model: model('ines-delacroix'),
    },
    {
      id: 'asha-verma',
      name: 'Asha Verma',
      alias: 'Kestrel',
      gender: 'female',
      division: 'action-agents',
      style: 'defensive-arts',
      origin: 'Sundar Heights',
      bio: 'A field agent whose specialty is ending fights without starting them. Kestrel reads intent from the smallest movement and turns every attack against its owner.',
      appearance: { heightCm: 168, build: 'athletic', skin: '#b07850', hair: { style: 'braids', color: '#1a1412' }, proportions: { shoulders: 0.96, limbs: 1.02, head: 1 } },
      baseStats: { health: 980, strength: 58, speed: 74, defence: 86, energy: 66 },
      growth: growth({ defence: 3, speed: 3 }),
      specials: [
        { id: 'lattice-guard', name: 'Lattice Guard', description: 'Parries the next attack and strikes back instantly.', kind: 'counter', energyCost: 30, power: 100, reach: 1.1, knockdown: false, unlockLevel: 1 },
        { id: 'silent-takedown', name: 'Silent Takedown', description: 'A joint lock that brings any opponent to the floor.', kind: 'strike', energyCost: 45, power: 120, reach: 0.9, knockdown: true, unlockLevel: 5 },
      ],
      rarity: 'rare',
      unlock: { kind: 'achievement', achievementId: 'ph-training-graduate' },
      costumes: costumes('asha-verma', { primary: '#1f2937', secondary: '#64748b', accent: '#22c55e' }, { primary: '#f8fafc', secondary: '#334155', accent: '#0ea5e9' }, { primary: '#14532d', secondary: '#1f2937', accent: '#facc15' }, ['Field Ops', 'Arctic Detail', 'Jungle Recon'], 1000),
      model: model('asha-verma'),
    },
    {
      id: 'bram-halvorsen',
      name: 'Bram Halvorsen',
      alias: 'Groundswell',
      gender: 'male',
      division: 'superheroes',
      style: 'super-strength',
      origin: 'Fjellvik Quarry',
      bio: 'A quarry worker who survived a rockslide and walked out stronger than the mountain. Groundswell protects his town with gentle words and very heavy fists.',
      appearance: { heightCm: 198, build: 'powerhouse', skin: '#f0c7a8', hair: { style: 'curls', color: '#a16207' }, proportions: { shoulders: 1.22, limbs: 1.05, head: 0.96 } },
      baseStats: { health: 1200, strength: 95, speed: 50, defence: 80, energy: 60 },
      growth: growth({ strength: 2, defence: 3, health: 35, speed: 1 }),
      specials: [
        { id: 'tectonic-slam', name: 'Tectonic Slam', description: 'Smashes the ground, sending a shockwave through the arena.', kind: 'strike', energyCost: 50, power: 170, reach: 1.6, knockdown: true, unlockLevel: 1 },
        { id: 'unbreakable', name: 'Unbreakable', description: 'Hardens his body, shrugging off hits for a few seconds.', kind: 'buff', energyCost: 40, power: 0, reach: 0, knockdown: false, unlockLevel: 5 },
      ],
      rarity: 'epic',
      unlock: { kind: 'player-level', level: 12 },
      costumes: costumes('bram-halvorsen', { primary: '#78350f', secondary: '#f59e0b', accent: '#e5e7eb' }, { primary: '#1e3a8a', secondary: '#94a3b8', accent: '#fbbf24' }, { primary: '#0f172a', secondary: '#4ade80', accent: '#f8fafc' }, ['Quarry Guardian', 'Steel Ridge', 'Northern Lights'], 1200),
      model: model('bram-halvorsen'),
    },
    {
      id: 'elowen-marsh',
      name: 'Elowen Marsh',
      alias: 'The Ember Warden',
      gender: 'female',
      division: 'fantasy',
      style: 'energy-manipulation',
      origin: 'Ember Vale',
      bio: 'Last keeper of the lanterns of Ember Vale, Elowen can gather light into her hands and throw it like fire. She left the valley to find who extinguished its lanterns.',
      appearance: { heightCm: 171, build: 'lean', skin: '#f3d3bd', hair: { style: 'long', color: '#c2410c' }, proportions: { shoulders: 0.92, limbs: 1.06, head: 1.02 } },
      baseStats: { health: 900, strength: 60, speed: 66, defence: 58, energy: 95 },
      growth: growth({ energy: 1, strength: 3, health: 22 }),
      specials: [
        { id: 'emberwave', name: 'Emberwave', description: 'Hurls a wave of lantern-fire across the arena.', kind: 'projectile', energyCost: 35, power: 120, reach: 5, knockdown: false, unlockLevel: 1 },
        { id: 'aurora-ward', name: 'Aurora Ward', description: 'A shimmering shield that softens every hit.', kind: 'buff', energyCost: 40, power: 0, reach: 0, knockdown: false, unlockLevel: 5 },
      ],
      rarity: 'epic',
      unlock: { kind: 'world-collection', worldId: 'gadgets', categoryId: 'smart-tech' },
      costumes: costumes('elowen-marsh', { primary: '#7c2d12', secondary: '#f59e0b', accent: '#fde68a' }, { primary: '#312e81', secondary: '#a78bfa', accent: '#e0e7ff' }, { primary: '#064e3b', secondary: '#34d399', accent: '#fef3c7' }, ['Lantern Keeper', 'Starfall', 'Verdant Flame'], 1200),
      model: model('elowen-marsh'),
    },
    {
      id: 'idris-kalu',
      name: 'Idris Kalu',
      alias: 'Vector-9',
      gender: 'male',
      division: 'sci-fi',
      style: 'tech-combat',
      origin: 'Orbital Station Meridian',
      bio: 'An engineer from an orbital research station who built his own powered gauntlets. Vector-9 calculates every exchange before it happens.',
      appearance: { heightCm: 183, build: 'athletic', skin: '#7a4a2c', hair: { style: 'mohawk', color: '#0f172a' }, proportions: { shoulders: 1.04, limbs: 1, head: 1 } },
      baseStats: { health: 1020, strength: 78, speed: 72, defence: 74, energy: 82 },
      growth: growth({ strength: 3, energy: 3 }),
      specials: [
        { id: 'pulse-lance', name: 'Pulse Lance', description: 'Fires a focused energy lance from both gauntlets.', kind: 'projectile', energyCost: 40, power: 130, reach: 4, knockdown: false, unlockLevel: 1 },
        { id: 'gravity-snare', name: 'Gravity Snare', description: 'Pins an opponent to the floor with a gravity field.', kind: 'strike', energyCost: 50, power: 140, reach: 1.5, knockdown: true, unlockLevel: 5 },
      ],
      rarity: 'legendary',
      unlock: { kind: 'event', eventId: 'launch-tournament' },
      costumes: costumes('idris-kalu', { primary: '#0f172a', secondary: '#06b6d4', accent: '#f8fafc' }, { primary: '#f8fafc', secondary: '#f97316', accent: '#0f172a' }, { primary: '#4c1d95', secondary: '#22d3ee', accent: '#fde047' }, ['Station Issue', 'Solar Flare', 'Deep Space'], 1500),
      model: model('idris-kalu'),
    },
  ];
}

export const CHARACTERS: CharacterProfile[] = createRoster();

export function getCharacter(id: string): CharacterProfile | undefined {
  return CHARACTERS.find((c) => c.id === id);
}

export function getDivision(id: string): Division | undefined {
  return DIVISIONS.find((d) => d.id === id);
}

export function getStyle(id: string): FightingStyle | undefined {
  return FIGHTING_STYLES.find((s) => s.id === id);
}
