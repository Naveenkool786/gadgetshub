import type { CollectibleItem, CollectionCategory, Venue, WorldDefinition } from '../types.ts';

/**
 * Gadgets World — open from the start. All product names are fictional.
 * Item ids from earlier versions are kept unchanged so saves stay valid.
 */

const categories: CollectionCategory[] = [
  {
    id: 'mobile',
    name: 'Mobile',
    icon: 'phone',
    color: '#3b82f6',
    subcategories: [
      { id: 'smartphones', name: 'Smartphones' },
      { id: 'tablets', name: 'Tablets' },
    ],
    completionReward: { coins: 600, stars: 3, badge: 'Mobile Maven', boosters: { shuffle: 1 } },
  },
  {
    id: 'computing',
    name: 'Computing',
    icon: 'laptop',
    color: '#8b5cf6',
    subcategories: [
      { id: 'laptops', name: 'Laptops' },
      { id: 'computers', name: 'Computers' },
    ],
    completionReward: { coins: 700, stars: 3, badge: 'Power User', boosters: { hammer: 1 } },
  },
  {
    id: 'entertainment',
    name: 'Entertainment',
    icon: 'tv',
    color: '#f97316',
    subcategories: [
      { id: 'smart-tvs', name: 'Smart TVs' },
      { id: 'gaming-consoles', name: 'Gaming Consoles' },
      { id: 'cameras', name: 'Cameras' },
    ],
    completionReward: { coins: 800, stars: 4, badge: 'Showtime Star', boosters: { 'extra-moves': 1 } },
  },
  {
    id: 'kitchen',
    name: 'Kitchen',
    icon: 'kitchen',
    color: '#ef4444',
    subcategories: [
      { id: 'mixer-grinders', name: 'Mixer Grinders' },
      { id: 'microwave-ovens', name: 'Microwave Ovens' },
      { id: 'air-fryers', name: 'Air Fryers' },
      { id: 'kitchen-appliances', name: 'Kitchen Appliances' },
    ],
    completionReward: { coins: 700, stars: 3, badge: 'Kitchen Wizard', boosters: { shuffle: 1 } },
  },
  {
    id: 'home-appliances',
    name: 'Home Appliances',
    icon: 'home',
    color: '#06b6d4',
    subcategories: [
      { id: 'washing-machines', name: 'Washing Machines' },
      { id: 'refrigerators', name: 'Refrigerators' },
      { id: 'air-conditioners', name: 'Air Conditioners' },
    ],
    completionReward: { coins: 600, stars: 3, badge: 'Home Hero' },
  },
  {
    id: 'smart-tech',
    name: 'Smart Tech',
    icon: 'chip',
    color: '#10b981',
    subcategories: [{ id: 'smart-home', name: 'Smart Home Devices' }],
    completionReward: { coins: 600, stars: 3, badge: 'Smart Living', boosters: { hammer: 1 } },
  },
  {
    id: 'wearables',
    name: 'Wearables',
    icon: 'watch',
    color: '#22c55e',
    subcategories: [
      { id: 'smartwatches', name: 'Smartwatches' },
      { id: 'headphones', name: 'Headphones' },
    ],
    completionReward: { coins: 600, stars: 3, badge: 'Gear Guru' },
  },
];

const item = (
  id: string,
  name: string,
  categoryId: string,
  subcategoryId: string,
  rarity: CollectibleItem['rarity'],
  unlock: CollectibleItem['unlock'],
  description: string,
  specs?: Record<string, string>,
): CollectibleItem => ({ id, name, categoryId, subcategoryId, rarity, unlock, description, image: `/worlds/gadgets/${id}.png`, specs });

const lvl = (level: number) => ({ kind: 'level', level }) as const;
const buy = (coins: number) => ({ kind: 'coins', coins }) as const;

const items: CollectibleItem[] = [
  // Mobile
  item('volt-phone-s1', 'Volt Phone S1', 'mobile', 'smartphones', 'common', lvl(1), 'A sleek starter smartphone with an all-day battery and a bright 6.4" display.', {
    Display: '6.4" LCD',
    Battery: '5,000 mAh',
    Camera: '50 MP',
    Storage: '128 GB',
  }),
  item('lumio-x5', 'Lumio X5', 'mobile', 'smartphones', 'uncommon', lvl(6), 'A slim phone with a punchy AMOLED screen and super-fast charging.', {
    Display: '6.6" AMOLED',
    Battery: '4,800 mAh',
    Camera: '64 MP',
    Storage: '256 GB',
  }),
  item('pixelo-neo', 'Pixelo Neo', 'mobile', 'smartphones', 'rare', lvl(12), 'A camera-first phone with night mode and a 3× zoom lens.', {
    Display: '6.5" OLED',
    Battery: '4,600 mAh',
    Camera: '108 MP + 3× zoom',
    Storage: '256 GB',
  }),
  item('nimbus-fold', 'Nimbus Fold', 'mobile', 'smartphones', 'epic', buy(2500), 'A foldable phone that opens into a pocket-size tablet.', {
    Display: '7.6" foldable OLED',
    Battery: '4,400 mAh',
    Camera: '50 MP triple',
    Storage: '512 GB',
  }),
  item('slate-tab-10', 'Slate Tab 10', 'mobile', 'tablets', 'common', lvl(4), 'A light 10" tablet for streaming, sketching and video calls.', {
    Display: '10.1" LCD',
    Battery: '7,000 mAh',
    Camera: '8 MP',
    Storage: '64 GB',
  }),
  item('slate-tab-pro', 'Slate Tab Pro 12', 'mobile', 'tablets', 'rare', buy(1200), 'A big-screen tablet with a stylus and keyboard cover for creators.', {
    Display: '12.4" OLED',
    Battery: '10,000 mAh',
    Camera: '13 MP',
    Storage: '256 GB',
  }),
  // Computing
  item('studymate-14', 'StudyMate 14', 'computing', 'laptops', 'common', lvl(2), 'A dependable student laptop with a comfy keyboard and all-day battery.', {
    Display: '14" FHD',
    Processor: '6-core',
    Memory: '8 GB',
    Storage: '512 GB SSD',
  }),
  item('aero-book-13', 'AeroBook 13', 'computing', 'laptops', 'uncommon', lvl(8), 'An ultra-light aluminium laptop that weighs just 1.1 kg.', {
    Display: '13.3" 2.5K',
    Processor: '8-core',
    Memory: '16 GB',
    Storage: '512 GB SSD',
  }),
  item('nova-book-pro', 'NovaBook Pro 14', 'computing', 'laptops', 'epic', buy(2500), 'A featherweight laptop with a stunning display for work and play.', {
    Display: '14" 3K OLED',
    Processor: '12-core',
    Memory: '32 GB',
    Storage: '1 TB SSD',
  }),
  item('towerforge-desktop', 'TowerForge Desktop', 'computing', 'computers', 'uncommon', lvl(10), 'A tower PC with room to upgrade, built for gaming and editing.', {
    Display: 'Monitor not included',
    Processor: '16-core',
    Memory: '32 GB',
    Storage: '2 TB SSD',
  }),
  item('clarity-aio-24', 'Clarity All-in-One 24', 'computing', 'computers', 'rare', { kind: 'stars', stars: 30 }, 'A sleek all-in-one desktop with a 24" screen and built-in speakers.', {
    Display: '24" 4K',
    Processor: '8-core',
    Memory: '16 GB',
    Storage: '1 TB SSD',
  }),
  // Entertainment
  item('vista-led-43', 'Vista LED 43', 'entertainment', 'smart-tvs', 'common', lvl(5), 'A smart TV with all your streaming apps and crisp Full HD picture.', { Screen: '43" LED', Resolution: 'Full HD', Sound: '20 W' }),
  item('vista-oled-65', 'Vista OLED 65', 'entertainment', 'smart-tvs', 'legendary', { kind: 'quiz-streak', days: 7 }, 'Inky blacks, vivid colour and cinema sound in an ultra-thin frame.', {
    Screen: '65" OLED',
    Resolution: '4K HDR',
    Sound: '60 W Atmos-style',
  }),
  item('playforge-pocket', 'PlayForge Pocket', 'entertainment', 'gaming-consoles', 'uncommon', lvl(11), 'A handheld console for gaming on the bus, the sofa or the beach.'),
  item('playforge-one', 'PlayForge One', 'entertainment', 'gaming-consoles', 'epic', { kind: 'stars', stars: 25 }, 'A compact console with lightning-fast loading and a cosy controller.'),
  item('actioncam-go', 'ActionCam Go', 'entertainment', 'cameras', 'uncommon', buy(900), 'A waterproof action camera that clips onto helmets and handlebars.'),
  item('snapzoom-x', 'SnapZoom X', 'entertainment', 'cameras', 'rare', lvl(7), 'Mirrorless camera with a flip screen and a 10× travel zoom.'),
  // Kitchen
  item('masala-pro-750', 'Masala Pro 750', 'kitchen', 'mixer-grinders', 'common', lvl(2), 'Three stainless jars and a 750 W motor for chutneys, batters and spices.'),
  item('quickwave-25', 'QuickWave 25L', 'kitchen', 'microwave-ovens', 'common', lvl(5), 'Grill, reheat and defrost with one-touch Indian and continental menus.'),
  item('crisp-airfryer', 'Crisp 5L Air Fryer', 'kitchen', 'air-fryers', 'rare', lvl(8), 'Golden, crunchy snacks with a fraction of the oil. Eight smart presets.'),
  item('instaboil-kettle', 'InstaBoil Kettle', 'kitchen', 'kitchen-appliances', 'common', lvl(3), 'A 1.5 L electric kettle that boils water for chai in under three minutes.'),
  item('smartchef-induction', 'SmartChef Induction', 'kitchen', 'kitchen-appliances', 'uncommon', buy(700), 'An induction cooktop with touch controls and ten cooking presets.'),
  // Home appliances
  item('aquaspin-8', 'AquaSpin 8kg', 'home-appliances', 'washing-machines', 'common', lvl(6), 'Front-load washer with steam refresh and a quiet inverter motor.'),
  item('frostline-duo', 'FrostLine Duo', 'home-appliances', 'refrigerators', 'rare', lvl(9), 'Double-door fridge with a convertible freezer and frost-free cooling.'),
  item('coolbreeze-15', 'CoolBreeze 1.5T', 'home-appliances', 'air-conditioners', 'rare', { kind: 'stars', stars: 15 }, 'Inverter split AC that cools fast and sips power on hot nights.'),
  // Smart tech
  item('glowbulb-lamp', 'GlowBulb Smart Lamp', 'smart-tech', 'smart-home', 'common', lvl(4), 'A colour-changing lamp you can dim from your phone or by voice.'),
  item('safeview-doorbell', 'SafeView Doorbell', 'smart-tech', 'smart-home', 'uncommon', buy(800), 'A video doorbell that shows who is at the door, day or night.'),
  item('homenest-hub', 'HomeNest Hub', 'smart-tech', 'smart-home', 'epic', { kind: 'collection', categoryId: 'home-appliances' }, 'One hub to run lights, plugs and cameras from your phone or voice.'),
  // Wearables
  item('orbit-band-lite', 'Orbit Band Lite', 'wearables', 'smartwatches', 'uncommon', lvl(13), 'A slim fitness band that counts steps, sleep and water breaks.'),
  item('orbit-watch', 'Orbit Watch', 'wearables', 'smartwatches', 'rare', { kind: 'stars', stars: 10 }, 'Fitness tracking, heart-rate alerts and a week of battery life.'),
  item('pulse-buds', 'Pulse Buds', 'wearables', 'headphones', 'common', lvl(3), 'Wireless earbuds with punchy bass and a pocket-size charging case.'),
  item('hush-pro', 'Hush Pro Headphones', 'wearables', 'headphones', 'rare', buy(1100), 'Over-ear headphones with noise cancelling for flights and focus.'),
];

/** Standard upgrade track for gadget venues. */
const gadgetUpgrades = (base: number): Venue['upgrades'] => [
  { name: 'Brighter displays', stars: 2, coins: 400, requiresLevel: base + 3 },
  { name: 'Flagship makeover', stars: 3, coins: 800, requiresLevel: base + 8 },
];

const venues: Venue[] = [
  {
    id: 'smartphone-gallery',
    name: 'Smartphone Gallery',
    description: 'A sleek gallery for phones and tablets, with a comparison bar and a featured-product stand.',
    icon: 'phone',
    categoryIds: ['mobile'],
    unlock: lvl(0),
    buildStages: [
      { name: 'Clear the space', stars: 1, coins: 0 },
      { name: 'Glass display tables', stars: 1, coins: 100 },
      { name: 'Comparison bar', stars: 1, coins: 150 },
      { name: 'Featured product stand', stars: 1, coins: 200 },
    ],
    upgrades: gadgetUpgrades(1),
    displaySlots: [3, 4, 6],
    features: [{ kind: 'showcase' }, { kind: 'compare', subcategoryIds: ['smartphones', 'tablets'] }],
    experiences: ['Camera challenge'],
  },
  {
    id: 'computer-centre',
    name: 'Computer Centre',
    description: 'Laptops and desktops on test benches, ready to compare side by side.',
    icon: 'laptop',
    categoryIds: ['computing'],
    unlock: lvl(3),
    buildStages: [
      { name: 'Wiring and lighting', stars: 1, coins: 100 },
      { name: 'Test benches', stars: 1, coins: 150 },
      { name: 'Desktop wall', stars: 1, coins: 200 },
      { name: 'Help desk', stars: 1, coins: 250 },
    ],
    upgrades: gadgetUpgrades(3),
    displaySlots: [3, 4, 5],
    features: [{ kind: 'compare', subcategoryIds: ['laptops', 'computers'] }, { kind: 'progress' }],
    experiences: ['Build-a-PC puzzle'],
  },
  {
    id: 'home-appliance-store',
    name: 'Home Appliance Store',
    description: 'Washing machines, refrigerators, ACs and a demo kitchen for every appliance.',
    icon: 'home',
    categoryIds: ['home-appliances', 'kitchen'],
    unlock: lvl(5),
    buildStages: [
      { name: 'Loading bay', stars: 1, coins: 150 },
      { name: 'Laundry corner', stars: 1, coins: 200 },
      { name: 'Cooling aisle', stars: 1, coins: 250 },
      { name: 'Demo kitchen', stars: 2, coins: 300 },
    ],
    upgrades: gadgetUpgrades(5),
    displaySlots: [4, 6, 8],
    features: [{ kind: 'progress' }, { kind: 'showcase' }],
    experiences: ['Cooking demo mini-game'],
  },
  {
    id: 'entertainment-centre',
    name: 'Entertainment Centre',
    description: 'A cosy lounge with giant screens, a gaming zone and a camera corner.',
    icon: 'tv',
    categoryIds: ['entertainment'],
    unlock: lvl(7),
    buildStages: [
      { name: 'Lounge seating', stars: 1, coins: 150 },
      { name: 'TV wall', stars: 1, coins: 250 },
      { name: 'Gaming zone', stars: 2, coins: 300 },
      { name: 'Camera corner', stars: 1, coins: 300 },
    ],
    upgrades: gadgetUpgrades(7),
    displaySlots: [3, 5, 6],
    features: [{ kind: 'showcase' }, { kind: 'progress' }],
    experiences: ['Movie-night quiz'],
  },
  {
    id: 'smart-tech-centre',
    name: 'Smart Technology Centre',
    description: 'A connected-home demo flat plus a wearables bar for watches and headphones.',
    icon: 'chip',
    categoryIds: ['smart-tech', 'wearables'],
    unlock: lvl(9),
    buildStages: [
      { name: 'Demo flat shell', stars: 1, coins: 200 },
      { name: 'Smart lighting', stars: 2, coins: 250 },
      { name: 'Wearables bar', stars: 2, coins: 300 },
      { name: 'Voice-control stage', stars: 2, coins: 350 },
    ],
    upgrades: gadgetUpgrades(9),
    displaySlots: [3, 5, 7],
    features: [{ kind: 'showcase' }, { kind: 'progress' }],
    experiences: ['Smart-home automation puzzle'],
  },
];

export const gadgetsWorld: WorldDefinition = {
  id: 'gadgets',
  name: 'Gadgets World',
  shortName: 'Gadgets',
  tagline: 'Electronics showroom',
  description: 'Collect smartphones, appliances and gadgets, and build five dazzling electronics stores.',
  icon: 'chip',
  theme: { from: '#8b5cf6', to: '#3b82f6', accent: '#facc15' },
  unlock: { kind: 'level', level: 0 },
  quizLabel: 'Tech quiz',
  categories,
  items,
  venues,
  quizTopics: [
    { id: 'gadget-basics', name: 'Gadget basics', categoryIds: ['mobile', 'computing', 'wearables'] },
    { id: 'home-tech', name: 'Home & kitchen tech', categoryIds: ['kitchen', 'home-appliances', 'smart-tech'] },
    { id: 'screens-sound', name: 'Screens & sound', categoryIds: ['entertainment', 'wearables'] },
  ],
  weeklyChallenges: [
    { id: 'gadget-week-kitchen', title: 'Kitchen Week', description: 'Collect 3 kitchen gadgets.', goal: { kind: 'collect-from-category', categoryId: 'kitchen', count: 3 }, reward: { coins: 400, stars: 2 } },
    { id: 'gadget-week-wins', title: 'Winning Streak', description: 'Win 10 puzzle levels.', goal: { kind: 'win-levels', count: 10 }, reward: { coins: 500, stars: 3 } },
  ],
};
