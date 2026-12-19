import type { CollectibleItem, CollectionCategory, Venue, WorldDefinition } from '../types.ts';

/**
 * Transport World — opens after level 10 on the shared level path.
 * Every vehicle name is fictional; no real manufacturers, models or series.
 */

const categories: CollectionCategory[] = [
  {
    id: 'aircraft',
    name: 'Aircraft',
    icon: 'plane',
    color: '#0ea5e9',
    subcategories: [
      { id: 'passenger-airplanes', name: 'Passenger Airplanes' },
      { id: 'private-jets', name: 'Private Jets' },
      { id: 'helicopters', name: 'Helicopters' },
      { id: 'cargo-aircraft', name: 'Cargo Aircraft' },
    ],
    completionReward: { coins: 1500, stars: 8, badge: 'Sky Captain' },
  },
  {
    id: 'railways',
    name: 'Railways',
    icon: 'train',
    color: '#6366f1',
    subcategories: [
      { id: 'local-trains', name: 'Local Trains' },
      { id: 'express-trains', name: 'Express Trains' },
      { id: 'high-speed-trains', name: 'High-Speed Trains' },
      { id: 'bullet-trains', name: 'Bullet Trains' },
      { id: 'luxury-trains', name: 'Luxury Trains' },
      { id: 'metro-trains', name: 'Metro Trains' },
    ],
    completionReward: { coins: 1500, stars: 8, badge: 'Station Master' },
  },
  {
    id: 'road-transport',
    name: 'Road Transport',
    icon: 'bus',
    color: '#f59e0b',
    subcategories: [
      { id: 'city-buses', name: 'City Buses' },
      { id: 'luxury-coaches', name: 'Luxury Coaches' },
      { id: 'school-buses', name: 'School Buses' },
      { id: 'electric-buses', name: 'Electric Buses' },
      { id: 'trucks', name: 'Trucks' },
      { id: 'delivery-vans', name: 'Delivery Vans' },
    ],
    completionReward: { coins: 1200, stars: 6, badge: 'Route Boss' },
  },
  {
    id: 'cars',
    name: 'Cars',
    icon: 'car',
    color: '#ef4444',
    subcategories: [
      { id: 'electric-cars', name: 'Electric Cars' },
      { id: 'family-cars', name: 'Family Cars' },
      { id: 'luxury-cars', name: 'Luxury Cars' },
      { id: 'sports-cars', name: 'Sports Cars' },
      { id: 'supercars', name: 'Supercars' },
      { id: 'suvs', name: 'SUVs' },
    ],
    completionReward: { coins: 1500, stars: 8, badge: 'Car Connoisseur' },
  },
  {
    id: 'motorsport',
    name: 'Motorsport',
    icon: 'flag',
    color: '#a855f7',
    subcategories: [
      { id: 'open-wheel-racers', name: 'Open-Wheel Racers' },
      { id: 'racing-cars', name: 'Racing Cars' },
      { id: 'rally-cars', name: 'Rally Cars' },
      { id: 'go-karts', name: 'Go-Karts' },
    ],
    completionReward: { coins: 2000, stars: 10, badge: 'Pole Position' },
  },
  {
    id: 'two-wheelers',
    name: 'Two-Wheelers',
    icon: 'bike',
    color: '#22c55e',
    subcategories: [
      { id: 'motorcycles', name: 'Motorcycles' },
      { id: 'superbikes', name: 'Superbikes' },
      { id: 'scooters', name: 'Scooters' },
      { id: 'electric-scooters', name: 'Electric Scooters' },
      { id: 'bicycles', name: 'Bicycles' },
      { id: 'electric-bicycles', name: 'Electric Bicycles' },
    ],
    completionReward: { coins: 1200, stars: 6, badge: 'Two-Wheel Legend' },
  },
  {
    id: 'special-vehicles',
    name: 'Special Vehicles',
    icon: 'siren',
    color: '#f43f5e',
    subcategories: [
      { id: 'tractors', name: 'Tractors' },
      { id: 'fire-engines', name: 'Fire Engines' },
      { id: 'ambulances', name: 'Ambulances' },
      { id: 'construction-machinery', name: 'Construction Machinery' },
      { id: 'emergency-vehicles', name: 'Emergency Vehicles' },
    ],
    completionReward: { coins: 1500, stars: 8, badge: 'First Responder' },
  },
];

const PAINT = ['Paint', 'Wheels', 'Decals'];

const v = (
  id: string,
  name: string,
  categoryId: string,
  subcategoryId: string,
  rarity: CollectibleItem['rarity'],
  unlock: CollectibleItem['unlock'],
  description: string,
  customizable: string[] = PAINT,
): CollectibleItem => ({ id, name, categoryId, subcategoryId, rarity, unlock, description, image: `/worlds/transport/${id}.png`, customizable });

const lvl = (level: number) => ({ kind: 'level', level }) as const;

const items: CollectibleItem[] = [
  // Aircraft
  v('aerolux-skyliner', 'Aerolux SkyLiner', 'aircraft', 'passenger-airplanes', 'common', lvl(20), 'A wide-body airliner that carries 300 travellers across oceans in quiet comfort.', ['Livery', 'Cabin lights']),
  v('velora-jet-7', 'Velora Jet 7', 'aircraft', 'private-jets', 'epic', { kind: 'coins', coins: 3000 }, 'A sleek business jet with leather seats, a galley and a range of 11,000 km.', ['Livery', 'Interior']),
  v('hoverline-h4', 'Hoverline H4', 'aircraft', 'helicopters', 'rare', lvl(22), 'A nimble four-seat helicopter used for city tours and rooftop hops.', ['Livery']),
  v('atlas-freightmaster', 'Atlas Freightmaster', 'aircraft', 'cargo-aircraft', 'rare', { kind: 'stars', stars: 45 }, 'A heavy-lift freighter with a nose that swings open for oversized cargo.', ['Livery']),
  // Railways
  v('townlink-commuter', 'Townlink Commuter', 'railways', 'local-trains', 'common', lvl(13), 'The everyday stopping train linking small towns to the city centre.', ['Livery']),
  v('meridian-express', 'Meridian Express', 'railways', 'express-trains', 'rare', lvl(15), 'An overnight express with sleeper berths and a busy pantry car.', ['Livery']),
  v('velocity-300', 'Velocity 300', 'railways', 'high-speed-trains', 'epic', lvl(24), 'A streamlined high-speed train cruising at 300 km/h on dedicated tracks.', ['Livery']),
  v('sunstreak-bullet', 'Sunstreak Bullet', 'railways', 'bullet-trains', 'legendary', { kind: 'stars', stars: 70 }, 'A long-nosed bullet train that glides between cities at 320 km/h.', ['Livery', 'Nose stripe']),
  v('royal-saffron-line', 'Royal Saffron Line', 'railways', 'luxury-trains', 'epic', { kind: 'coins', coins: 2500 }, 'A heritage luxury train with royal suites, a dining car and an observation lounge.', ['Livery', 'Interior']),
  v('cityloop-metro', 'CityLoop Metro', 'railways', 'metro-trains', 'common', lvl(12), 'A driverless metro that arrives every three minutes, day and night.', ['Livery']),
  // Road transport
  v('urbano-city-bus', 'Urbano City Bus', 'road-transport', 'city-buses', 'common', lvl(11), 'A low-floor city bus with wide doors and room for 80 passengers.'),
  v('grand-horizon-coach', 'Grand Horizon Coach', 'road-transport', 'luxury-coaches', 'rare', lvl(14), 'An intercity coach with reclining seats, charging points and a panoramic roof.'),
  v('sunny-school-bus', 'Sunny School Bus', 'road-transport', 'school-buses', 'common', lvl(11), 'A cheerful yellow bus with safety rails, stop arms and seatbelts for every seat.'),
  v('voltroute-ebus', 'VoltRoute E-Bus', 'road-transport', 'electric-buses', 'rare', lvl(17), 'A silent battery bus that charges at the terminal between trips.'),
  v('ironhaul-hauler', 'Ironhaul Hauler', 'road-transport', 'trucks', 'rare', lvl(18), 'A long-haul truck with a sleeper cab and an 18-wheel trailer.'),
  v('parcel-pal-van', 'Parcel Pal Van', 'road-transport', 'delivery-vans', 'common', lvl(12), 'A compact delivery van with shelves for a hundred parcels a day.'),
  // Cars
  v('lumen-ev', 'Lumen EV', 'cars', 'electric-cars', 'common', lvl(16), 'A smart electric hatchback with 450 km of range and fast charging.'),
  v('harmony-family-5', 'Harmony Family 5', 'cars', 'family-cars', 'common', lvl(16), 'A roomy five-seater with a big boot, ready for weekend road trips.'),
  v('regalia-gt-saloon', 'Regalia GT Saloon', 'cars', 'luxury-cars', 'epic', { kind: 'coins', coins: 3500 }, 'A hand-finished luxury saloon with massage seats and a whisper-quiet cabin.'),
  v('strada-veloce', 'Strada Veloce', 'cars', 'sports-cars', 'rare', lvl(19), 'A two-door sports coupe tuned for winding mountain roads.'),
  v('tempesta-x1', 'Tempesta X1', 'cars', 'supercars', 'legendary', { kind: 'weekly-challenge', challengeId: 'transport-week-supercar' }, 'A carbon-fibre supercar with scissor doors and a top speed of 340 km/h.', ['Paint', 'Wheels', 'Decals', 'Spoiler']),
  v('terrafirm-trail', 'Terrafirm Trail', 'cars', 'suvs', 'rare', lvl(17), 'A rugged seven-seat SUV with all-wheel drive for hills and highways.'),
  // Motorsport
  v('apex-ow1', 'Apex OW-1', 'motorsport', 'open-wheel-racers', 'epic', lvl(25), 'A single-seat open-wheel racer built for tight corners and record laps.', ['Paint', 'Decals', 'Helmet']),
  v('circuit-endurance-24', 'Circuit Endurance 24', 'motorsport', 'racing-cars', 'rare', lvl(26), 'A closed-cockpit endurance racer that runs flat-out for 24 hours.', ['Paint', 'Decals']),
  v('gravel-fox-rally', 'Gravel Fox Rally', 'motorsport', 'rally-cars', 'rare', lvl(27), 'A mud-splashed rally car with long-travel suspension and roof lights.', ['Paint', 'Decals']),
  v('pocket-pro-kart', 'Pocket Pro Kart', 'motorsport', 'go-karts', 'common', lvl(25), 'A zippy go-kart where every racing champion starts.', ['Paint', 'Helmet']),
  // Two-wheelers
  v('highway-rider-400', 'Highway Rider 400', 'two-wheelers', 'motorcycles', 'common', lvl(16), 'A comfortable touring motorcycle with a thumping single-cylinder engine.'),
  v('stormline-rr-1000', 'Stormline RR 1000', 'two-wheelers', 'superbikes', 'epic', { kind: 'stars', stars: 60 }, 'A track-bred superbike with winglets, quick-shifter and razor-sharp handling.'),
  v('breeze-125', 'Breeze 125', 'two-wheelers', 'scooters', 'common', lvl(18), 'An easy-going scooter with under-seat storage for the daily commute.'),
  v('spark-escoot', 'Spark E-Scoot', 'two-wheelers', 'electric-scooters', 'common', lvl(19), 'A swappable-battery electric scooter that zips through city traffic.'),
  v('pedalpeak-cycle', 'PedalPeak Cycle', 'two-wheelers', 'bicycles', 'common', lvl(11), 'A light 21-gear bicycle for park rides and hill climbs.'),
  v('glide-ebike', 'Glide E-Bike', 'two-wheelers', 'electric-bicycles', 'rare', { kind: 'quiz-streak', days: 5 }, 'A pedal-assist e-bike that makes long rides feel like a breeze.'),
  // Special vehicles
  v('fieldmaster-75', 'FieldMaster 75', 'special-vehicles', 'tractors', 'common', lvl(14), 'A dependable 75 hp tractor for ploughing, sowing and hauling harvests.'),
  v('blaze-guard', 'Blaze Guard Fire Engine', 'special-vehicles', 'fire-engines', 'rare', lvl(22), 'A fire engine with a 30-metre ladder, water cannon and rescue tools.', ['Livery', 'Light bar']),
  v('lifeline-rapid', 'Lifeline Rapid Ambulance', 'special-vehicles', 'ambulances', 'rare', lvl(23), 'A fully equipped ambulance that turns every minute into a life saved.', ['Livery', 'Light bar']),
  v('groundbreaker-x', 'Groundbreaker Excavator', 'special-vehicles', 'construction-machinery', 'rare', lvl(24), 'A tracked excavator with a giant bucket for digging city foundations.', ['Paint']),
  v('rescue-one', 'Rescue One Response Unit', 'special-vehicles', 'emergency-vehicles', 'epic', { kind: 'collection', categoryId: 'road-transport' }, 'A command vehicle that coordinates rescue teams during emergencies.', ['Livery', 'Light bar']),
];

const venues: Venue[] = [
  {
    id: 'bus-terminal',
    name: 'Bus Terminal',
    description: 'The first stop in Transport World: bays for city buses, coaches and delivery fleets.',
    icon: 'bus',
    categoryIds: ['road-transport'],
    unlock: lvl(10),
    buildStages: [{ name: 'Clear the lot', stars: 2, coins: 150 }, { name: 'Passenger shelters', stars: 2, coins: 200 }, { name: 'Ticket counter', stars: 2, coins: 250 }, { name: 'Charging bays for e-buses', stars: 2, coins: 300 }, { name: 'Departure display board', stars: 3, coins: 350 }],
    upgrades: [
      { name: 'Expanded bays', stars: 3, coins: 600, requiresLevel: 13 },
      { name: 'Landmark makeover', stars: 4, coins: 1000, requiresLevel: 18 },
    ],
    displaySlots: [3, 5, 7],
    features: [{ kind: 'info-board', title: 'Departures', mode: 'departures' }, { kind: 'progress' }],
    experiences: ['Plan a bus route', 'Rush-hour dispatch challenge'],
  },
  {
    id: 'railway-station',
    name: 'Railway Station',
    description: 'Platforms, a grand concourse and a heritage shed for luxury trains.',
    icon: 'train',
    categoryIds: ['railways'],
    unlock: lvl(13),
    buildStages: [{ name: 'Platform 1', stars: 2, coins: 200 }, { name: 'Ticket hall', stars: 2, coins: 250 }, { name: 'Metro interchange', stars: 2, coins: 300 }, { name: 'High-speed platform', stars: 3, coins: 350 }, { name: 'Heritage luxury lounge', stars: 3, coins: 400 }],
    upgrades: [
      { name: 'Expanded bays', stars: 3, coins: 600, requiresLevel: 16 },
      { name: 'Landmark makeover', stars: 4, coins: 1000, requiresLevel: 21 },
    ],
    displaySlots: [3, 5, 6],
    features: [{ kind: 'info-board', title: 'Train departures', mode: 'departures' }, { kind: 'showcase' }],
    experiences: ['Signal the departures', 'Station announcer mini-game'],
  },
  {
    id: 'vehicle-showroom',
    name: 'Vehicle Showroom',
    description: 'A glass-walled showroom for cars and bikes, with a bay for special vehicles.',
    icon: 'car',
    categoryIds: ['cars', 'two-wheelers', 'special-vehicles'],
    unlock: lvl(16),
    buildStages: [{ name: 'Showroom floor', stars: 2, coins: 250 }, { name: 'Turntable stage', stars: 2, coins: 300 }, { name: 'Two-wheeler gallery', stars: 3, coins: 350 }, { name: 'Emergency & heavy bay', stars: 3, coins: 400 }, { name: 'Customization studio', stars: 3, coins: 450 }],
    upgrades: [
      { name: 'Expanded bays', stars: 3, coins: 600, requiresLevel: 19 },
      { name: 'Landmark makeover', stars: 4, coins: 1000, requiresLevel: 24 },
    ],
    displaySlots: [5, 8, 10],
    features: [{ kind: 'showcase' }, { kind: 'progress' }],
    experiences: ['360° vehicle viewer', 'Paint & decal studio', 'Test-drive mini-game'],
  },
  {
    id: 'airport',
    name: 'Airport',
    description: 'Runways, a terminal and hangars for airliners, jets, helicopters and freighters.',
    icon: 'plane',
    categoryIds: ['aircraft'],
    unlock: lvl(20),
    buildStages: [{ name: 'Runway', stars: 2, coins: 300 }, { name: 'Control tower', stars: 2, coins: 300 }, { name: 'Passenger terminal', stars: 3, coins: 400 }, { name: 'Private jet lounge', stars: 3, coins: 400 }, { name: 'Cargo hangar', stars: 3, coins: 450 }, { name: 'Helipad', stars: 3, coins: 500 }],
    upgrades: [
      { name: 'Expanded bays', stars: 3, coins: 600, requiresLevel: 23 },
      { name: 'Landmark makeover', stars: 4, coins: 1000, requiresLevel: 28 },
    ],
    displaySlots: [2, 3, 4],
    features: [{ kind: 'info-board', title: 'Flight board', mode: 'flights' }, { kind: 'showcase' }],
    experiences: ['Air-traffic control puzzle', 'Pack the cargo hold'],
  },
  {
    id: 'racing-circuit',
    name: 'Racing Circuit',
    description: 'A full race track with pit lane, grandstands and a karting loop.',
    icon: 'flag',
    categoryIds: ['motorsport'],
    unlock: lvl(25),
    buildStages: [{ name: 'Karting loop', stars: 3, coins: 400 }, { name: 'Main straight', stars: 3, coins: 450 }, { name: 'Pit lane', stars: 3, coins: 500 }, { name: 'Grandstands', stars: 3, coins: 550 }, { name: 'Night-race lighting', stars: 4, coins: 600 }],
    upgrades: [
      { name: 'Expanded bays', stars: 3, coins: 600, requiresLevel: 27 },
      { name: 'Landmark makeover', stars: 4, coins: 1000, requiresLevel: 30 },
    ],
    displaySlots: [2, 3, 4],
    features: [{ kind: 'leaderboard', title: 'Practice leaderboard' }, { kind: 'showcase' }],
    experiences: ['Time-trial lap', 'Pit-stop speed challenge'],
  },
];

export const transportWorld: WorldDefinition = {
  id: 'transport',
  name: 'Transport World',
  shortName: 'Transport',
  tagline: 'Planes, trains & more',
  description: 'Collect aircraft, trains, cars and bikes, and build an airport, station, bus terminal, showroom and race circuit.',
  icon: 'plane',
  theme: { from: '#0ea5e9', to: '#14b8a6', accent: '#facc15' },
  unlock: lvl(10),
  quizLabel: 'Transport quiz',
  categories,
  items,
  venues,
  quizTopics: [
    { id: 'how-planes-fly', name: 'How planes fly', categoryIds: ['aircraft'] },
    { id: 'rail-world', name: 'Trains & railways', categoryIds: ['railways'] },
    { id: 'road-rules', name: 'On the road', categoryIds: ['road-transport', 'cars', 'two-wheelers'] },
    { id: 'race-day', name: 'Race day', categoryIds: ['motorsport'] },
    { id: 'helpers', name: 'Vehicles that help', categoryIds: ['special-vehicles'] },
  ],
  weeklyChallenges: [
    {
      id: 'transport-week-supercar',
      title: 'Supercar Week',
      description: 'Win 12 levels this week to earn the Tempesta X1.',
      goal: { kind: 'win-levels', count: 12 },
      reward: { coins: 600, stars: 3, itemId: 'tempesta-x1' },
    },
    { id: 'transport-week-rail', title: 'Rail Week', description: 'Collect 3 trains.', goal: { kind: 'collect-from-category', categoryId: 'railways', count: 3 }, reward: { coins: 500, stars: 2 } },
    { id: 'transport-week-stars', title: 'Star Driver', description: 'Earn 15 level stars.', goal: { kind: 'earn-stars', count: 15 }, reward: { coins: 500, stars: 3 } },
  ],
};
