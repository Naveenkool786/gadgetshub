# GadgetsHub

An original electronics-themed casual game: match-3 puzzles, an electronics showroom to renovate, product collection, daily quizzes and missions — plus PlayerHub, a world of original fighters to collect, train and upgrade. Runs in any modern browser on desktop and mobile.

**Status:** Three worlds on one shared level path. Gadgets (32 products, 5 venues) and Transport (37 vehicles, 5 venues) have full collection, inventory and venue construction. **PlayerHub** (opens after level 20) has 8 original characters, a tested fighting engine, playable 3D training, character upgrades, costumes, team building and lobbies for Duel, Team Battle and Championship; full matches with an AI opponent are the next phase. See [docs/PLAYERHUB.md](docs/PLAYERHUB.md).

## Quick start

Requires Node.js 20+.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check + production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | 89 unit tests: match-3, lives, worlds, economy, PlayerHub characters/progression, fighting engine, team battle, render quality (Node test runner, no extra deps) |
| `npm run simulate` | Plays every level 200× with a bot and prints win rate and scores |
| `npm run simulate -- 12 500` | Same for level 12 only, 500 runs |
| `npm run tune` | Finds the move count per level that fits the difficulty curve (~2 min) |
| `npm run lint` | Lint with oxlint |

To test on a phone on the same Wi-Fi: `npm run dev -- --host`, then open the Network URL shown.

### Living scene (Smartphone Gallery)

The Smartphone Gallery comes to life as a flat illustrated room. Tara the shopkeeper and Bolt the robot pet walk over to each task, build it with a sparkle, and you pick one of three designs (change it any time for free: tap the item, or use **Restyle**). Tasks are the venue's own build stages and upgrades, paid with the same stars and coins. Code: `src/living/` (scene data in `scenes.ts`, artwork in `art/`, the scene in `LivingScene.tsx`); design picks are saved per venue and checked like every other transaction.

### Home screen

Home is the Smartphone Gallery itself, full screen, with Tara and Bolt at work. Around the edges: player, lives, stars, coins and settings on top; icon-only buttons for Quiz, Missions, Collection, Worlds, Levels, PlayerHub and Rewards (the name pops up on hover, or press and hold on a phone); the next build task and a big **Play** button. Code: `src/screens/HomeScreen.tsx` and `home.css`.

### Install on your phone (installable web app)

The built game is an installable web app: home-screen icon, full screen, and it plays offline after the first visit.

- **Live link:** https://naveenkool786.github.io/gadgetshub/
- **iPhone (Safari):** open the link → Share → **Add to Home Screen** → Add.
- **Android (Chrome):** open the link → ⋮ menu → **Install app** (or **Add to Home screen**).

Progress is saved on each device separately (the installed app, the browser and `localhost` each keep their own save).

**How it works:** `public/manifest.webmanifest` + icons in `public/icons/`; at build time `vite.config.ts` writes `sw.js` from `src/pwa/sw-source.js` with the list of built files, so they are cached for offline play. Pages load network-first, so a new version arrives the next time the app opens online. `base: './'` lets the same build run at any address.

**Publishing an update:** `npm run build`, then publish the `dist/` folder to the `gh-pages` branch.

## Tech stack

- **Phaser 3** — match-3 board rendering, animation, input
- **Three.js** — PlayerHub 3D arena and training (loaded only when opened)
- **React 19 + TypeScript** — menus, dashboard, HUD, dialogs
- **Vite** — dev server and build
- **Plain CSS** — responsive layout and design tokens
- **LocalStorage** — player progress (key `gadgetshub.player.v1`)

No router, state library or UI kit: the game has a few full-screen views, so a small context-based navigator and plain CSS keep the bundle small.

## Project structure

```
src/
├─ main.tsx, App.tsx       App entry, shell, screen switch
├─ styles/global.css       Design tokens + all component styles
├─ audio/sfx.ts            Synthesized sound effects + mute store
├─ hooks/                  useNow (countdowns), useSound
├─ data/                   Static game data
│  ├─ levels.ts            30 levels: goals, moves, star score, wrap layouts
│  ├─ goalText.ts          Goal descriptions for menus
│  ├─ modules.ts           The 10 game modules + their milestones
│  └─ products.ts          Product schema, 15 categories, starter products
├─ state/                  Player + navigation state
│  ├─ types.ts             PlayerState, rewards
│  ├─ storage.ts           LocalStorage load/save with safe fallbacks
│  ├─ progression.ts       XP, rewards, lives (pure functions)
│  ├─ player.ts, nav.ts    Contexts + hooks (usePlayer, useNav)
│  └─ PlayerContext.tsx, NavContext.tsx   Providers
├─ economy/                Collection, inventory & construction engine (pure, tested)
│  ├─ types.ts             Inventory, owned items, badges, boosters, transactions, venue progress
│  ├─ collection.ts        Item states (locked/ready/for-sale/owned), category & world progress
│  ├─ construction.ts      Venue phases, stages, upgrades, display slots
│  ├─ transactions.ts      applyAction(): the only way to change coins, stars, ownership, rewards, venues, characters
│  ├─ txCore.ts            Shared validation, spending, history, achievement granting
│  └─ achievements.ts      Shared achievement registry (granted once)
├─ playerhub/              PlayerHub world (details: docs/PLAYERHUB.md)
│  ├─ characters/          Character types + roster (6 divisions, 8 styles, 8 characters)
│  ├─ combat/              Fighting engine: state machine, moves, hitboxes, rounds (pure, tested)
│  ├─ team/                Team Battle rules (pure, tested)
│  ├─ render/              Three.js renderer, placeholder fighters, GLB loading, quality/FPS
│  ├─ ui/                  12 PlayerHub screens, training session (lazy chunk)
│  └─ world.ts, economy.ts, progression.ts, achievements.ts, championship.ts, config.ts
├─ modules/registry.ts     World modules (extra screens a world can add), lazy-loaded
├─ worlds/                 Collection worlds (pure data + rules)
│  ├─ types.ts             World, category, item, venue, unlock types
│  ├─ registry.ts          List of worlds + validateWorld()
│  ├─ unlocks.ts           Unlock evaluation and progress (tested)
│  ├─ labels.ts            Rarity and feature display names
│  ├─ gadgets/world.ts     Gadgets World: 7 collections, 32 products, 5 venues
│  └─ transport/world.ts   Transport World: 7 collections, 37 vehicles, 5 venues
├─ components/             TopBar, BottomNav, Icons, Goals, world UI, collection UI (tiles,
│                          purchase dialog, celebrations), display pickers, venue features
├─ screens/                Home, LevelMap, Puzzle, WorldHub, Venue, Collection, Category,
│                          Item, Inventory, Profile, Module (generic world-module host), ComingSoon
└─ game/                   Everything Phaser
   ├─ logic/Board.ts       Pure engine: matches, specials, combos, wraps → Steps
   ├─ logic/LevelSession.ts  Moves, score, goals, Sale Rush bonus
   ├─ logic/goals.ts       Goal types
   ├─ logic/scoring.ts     Star thresholds
   ├─ art/tileArt.ts       Tile / special / wrap artwork (Canvas 2D, no Phaser)
   ├─ textures.ts          Registers the artwork as Phaser textures
   ├─ scenes/Match3Scene.ts  Replays engine steps as animations; input
   ├─ events.ts            Typed event bus Phaser → React
   ├─ config.ts            Phaser game config
   └─ PhaserGame.tsx       React wrapper that mounts/destroys Phaser
tests/
├─ board.test.ts           Engine + session tests
├─ lives.test.ts           Lives and rewards tests
├─ worlds.test.ts          World data validation and unlock rules
├─ economy.test.ts         Ownership, purchases, rewards, construction, saves, migration
├─ playerhub.test.ts       Character registry, ownership, unlocks, progression, costumes, team, v5 saves
├─ combat.test.ts          Fighting engine, state machine, rounds, determinism, team battle rules
├─ render.test.ts          Graphics presets, device detection, FPS monitor
├─ lib/bot.ts              "Casual player" bot used for balancing
├─ simulate.ts             Win-rate report
└─ tune.ts                 Move-count tuner
```

## Key design decisions

1. **Game rules are separate from rendering.** The engine is plain TypeScript. A move returns a list of *steps* (clear → fall → clear …) and every tile has a stable id; the Phaser scene just replays those steps. The same engine runs the tests, the balancing bot and the game.
2. **React owns the UI, Phaser owns only the board.** The scene reports score/moves/end through a typed `GameBus`; React shows the HUD and result dialog and saves progress. Neither side reaches into the other.
3. **Phaser is lazy-loaded.** The dashboard loads ~76 KB gzipped; the ~320 KB Phaser chunk downloads only when a puzzle starts.
4. **Tile art is generated in code.** Six original gadget tiles (phone, laptop, headphones, watch, TV, camera) are drawn with Canvas 2D at 2× resolution — no image files, no copied assets.
5. **Balanced by simulation.** A "casual player" bot (looks at 4 random moves, picks the one that best serves the goals) plays each level hundreds of times. Move counts are set so its win rate falls smoothly from ~93% (level 1) to ~45% (level 30). Wrap layouts on the very bottom row or corners were dropped because they created long, frustrating endings.
6. **Saves are versioned.** v1 → v2 adds lives; v2 → v3 adds the active world; v3 → v4 adds the inventory and venue construction; v4 → v5 adds characters, achievements and PlayerHub state. Loading also *repairs* damaged saves (negative balances, unknown items, displays of unowned items, impossible venue levels). Corrupt or blocked storage falls back to defaults without crashing.
7. **Lives are spent up front.** A life is used when the level starts and refunded on a win or if you leave before moving — so closing the tab mid-level can't be used to dodge a loss.
8. **Sound has no files.** Effects are synthesized with Web Audio; combo chains climb a pentatonic scale.
9. **Worlds are data, not code.** Screens never mention a specific world; they read `WORLDS` and the unlock functions. Adding a world means adding data, not rebuilding modules.
10. **One door for every economy change.** `applyAction()` validates each action (ownership, price, balance, unlock state, construction phase, slot rules), never mutates its input, checks state invariants afterwards and logs a transaction. Screens only dispatch actions, so a buggy button can't create coins or duplicate items.
11. **Dialogs use a portal.** Cards use `backdrop-filter`, which traps `position: fixed` children; modals render into `<body>` so they always cover the screen.
12. **Worlds can bring their own screens.** A world lists `modules`; the shell shows their entry points and routes to them through one generic `module` screen. PlayerHub uses this — no navigation code names it.
13. **The fighting engine is independent.** Pure TypeScript at a fixed 60 steps per second, deterministic, no Phaser or Three.js imports. Three.js only draws what the engine decides; Phaser still only draws the match-3 board.
14. **3D is lazy.** The home screen does not load PlayerHub or Three.js. The PlayerHub chunk loads when you open it; Three.js only when the arena or training opens; the GLB loader only when a real model exists.

## Worlds

GadgetsHub has three worlds on **one shared level path**: winning puzzle levels unlocks items and places in all of them.

| World | Opens | Collections | Places to build |
|---|---|---|---|
| Gadgets World | Start | Mobile, Computing, Entertainment, Kitchen, Home Appliances, Smart Tech, Wearables (32 products) | Smartphone Gallery (start), Computer Centre (L3), Home Appliance Store (L5), Entertainment Centre (L7), Smart Technology Centre (L9) |
| Transport World | After level 10 | Aircraft, Railways, Road Transport, Cars, Motorsport, Two-Wheelers, Special Vehicles (37 vehicles) | Bus Terminal (L10), Railway Station (L13), Vehicle Showroom (L16), Airport (L20), Racing Circuit (L25) |
| PlayerHub | After level 20 (configurable: `PLAYERHUB_UNLOCK_LEVEL`) | 6 divisions: Martial Arts Fighters, Superheroes, Sci-Fi Warriors, Fantasy Legends, Action Agents, Sports Champions (8 characters) | Training Dojo (L20), Hero Tower (L24) |

All product, vehicle and character names are fictional, and category names are generic (e.g. "Open-Wheel Racers"). PlayerHub characters are original designs; no franchise characters, names, costumes or logos are used.

**Unlock rules** (`src/worlds/unlocks.ts`): complete a level, earn N level stars, buy with coins, own a whole other collection, reach a player level, own a whole collection in another world, earn an achievement, Daily Quiz streak, weekly-challenge prize, special mission or special event. The last four show as "coming soon" until those modules exist.

## PlayerHub

Collect original fighters, train them against a dummy to earn **character XP** (separate from your player level), upgrade them to level 10 with coins and stars, unlock costumes, choose your fighter and build a 3-fighter team.

**Training** is playable now: keyboard on desktop (← → / A D move, Shift run, J punch, K kick, L block, Space dodge, U/I specials) or on-screen buttons on phones and tablets. Three dummy modes: Stand still, Guard up, Light sparring. Sessions of 10 seconds or more earn up to 150 XP.

**Shared with the rest of the game:** coins, stars, achievements (9 new ones, with an app-wide notice), the collection screens, transaction history and save file.

**Next phase:** AI opponent and full Duel / Team Battle / Championship matches on the existing engine. Their lobbies work today; the start buttons stay disabled until the matches exist.

Architecture, the character registry, duel and team designs and performance notes: [docs/PLAYERHUB.md](docs/PLAYERHUB.md).

**Still data-only, for later milestones:** venue experiences (e.g. air-traffic puzzle, pit-stop challenge), vehicle customization parts, quiz topics per world, weekly collection-challenge templates.

## Collection, inventory & economy

**Item states:** Locked (requirement shown with progress) → **Ready to collect** (earned; tap to collect) or **For sale** (coin price) → **Owned** → optionally **On display** in its venue. Rarities: Common, Uncommon, Rare, Epic, Legendary.

**Screens:** Collection (per world, with "Collect N new items" and reward claims) → Category (filter by type and by Owned/Available/Locked) → Item details (specs, how to get it, status, venue, display status, Collect/Buy/Display/Remove). Inventory shows coins, stars, lives, per-world progress, boosters, badges and the transaction history (last 100).

**Purchases:** confirm dialog with price, balance and balance after; clear "N more coins needed" message; nothing changes on failure. No real money, ads or payment processing anywhere.

**Collection rewards:** owning every item in a category lets you claim its coins, stars, badge (and sometimes boosters) — once. A completion animation plays.

**Prices** were rebalanced to match earnings (~100–250 coins per win): Uncommon 700–900, Rare 1,100–1,200, Epic 2,500–3,500.

**Boosters** (Hammer, Shuffle, +5 Moves) are earned from some collection rewards and stored; using them in puzzles is a later milestone.

## Venue construction

Each venue: **Locked** → **Ready to build** → **Under construction** (each stage paid with stars + coins, instantly, with an animation) → **Completed** (level 1) → **Upgrade available** (levels 2–3, need a later level completed). Upgrades add display spots.

**Built venues offer:**

| Feature | Venues |
|---|---|
| Display areas (put owned items on show; one spot per item) | All |
| Departure / flight information board (built from your vehicles) | Bus Terminal, Railway Station, Airport |
| Product comparison (side-by-side specs) | Smartphone Gallery, Computer Centre |
| Featured showcase (daily featured item, displayed + rarest first) | Most venues |
| Practice leaderboard (sample rivals; your lap from your fastest racer) | Racing Circuit |
| Collection progress panel | Bus Terminal, Vehicle Showroom, Computer Centre, Home Appliance Store, Entertainment & Smart Tech Centres |

### Adding a new world

1. Create `src/worlds/<id>/world.ts` exporting a `WorldDefinition` (copy `transport/world.ts` as a template).
2. Add the id to `WorldId` in `src/worlds/types.ts`.
3. Add it to `WORLDS` in `src/worlds/registry.ts`.
4. Run `npm test`. `validateWorld` checks for unknown categories, empty subcategories, duplicate ids, impossible unlock levels and categories with no venue.

The switcher, World Hub, Venue screens, unlock celebration and save data pick it up automatically. Any new icons go in `src/components/Icon.tsx`.

## Gameplay rules

**Moves.** Swipe a gadget onto a neighbour, or tap two neighbours. Only swaps that make a line of 3+ are accepted — except power-ups (below).

**Power-ups**

| Make it by | Power-up | Effect |
|---|---|---|
| 4 in a row | Line Blaster (arrows) | Clears its whole row (horizontal) or column (vertical) |
| L or T shape | Bomb (dashed ring) | Clears the 3×3 area around it |
| 5 in a row | Power Core (colour disc) | Swap with any gadget to clear every gadget of that colour |

**Combos** (swap two power-ups): Line + Line = cross blast · Bomb + Line = 3 rows + 3 columns · Bomb + Bomb = 5×5 · Power Core + Line/Bomb = every gadget of that colour becomes that power-up and fires · Power Core + Power Core = whole board.

**Goals.** Each level has 1–3 goals: *Score* a target, *Collect* gadgets of a type, or *Unwrap* bubble wrap (a layer is removed whenever the gadget on that cell is cleared; taped cells have 2 layers). The level ends as soon as all goals are met; leftover moves fire a **Sale Rush** — each becomes a Line Blaster for bonus points.

**Scoring.** 10 per gadget; +20/+40/+60 for creating a Line Blaster/Bomb/Power Core; +25 per power-up fired; cascades multiply (×2, ×3…). Stars at 100% / 135% / 170% of the level's star score; a win is always at least 1 star.

**Rewards.** Win: 40 + 5×level + 10×stars coins, +1 star, next level unlocked, life refunded. Loss: 5 coins. XP = score ÷ 10.

**Lives.** 5 max. One is spent when a level starts, refunded on a win or if you leave before your first move. One life regenerates every 30 minutes; refill all for 300 coins.

**Sound.** Toggle in the top bar or Profile; the setting is saved.

## Testing

- `npm test` — 89 tests. PlayerHub suites cover the character registry, world registration and configurable unlock level, every unlock condition, ownership through shared transactions, achievements granted once, training XP kept separate from player XP, training validation, upgrades, costumes, fighter/team selection, v4 → v5 migration and repair; the combat suite covers the state machine, movement, hit range, block, dodge, combos and scaling, specials, knockdown, round timer, best of three, draws, determinism, every character's fighter build, dummy behaviour and Team Battle rules. Economy suite covers: ownership, purchases, insufficient coins, duplicate prevention, collection completion, single reward claims, venue unlocking, construction, upgrades, display rules, save & reload, migration (v1/v2/v3 → v4 and damaged saves), cross-world handling, and a 3,000-action fuzz test that never produces a negative balance. Earlier suites: world data validation, world/venue/item unlock rules, plus matching incl. L/T shapes, each power-up and combo, bubble wrap, tile-id integrity over 60 moves, shuffle, session goals and Sale Rush, lives regeneration/refund/refill, rewards, level data sanity.
- In dev mode the scene exposes `window.__match3` (`findMove`, `smartMove`, `busy`) so browser automation can play real levels via pointer input. It is stripped from production builds.

## Known limitations

- Item and venue art is generated badge art (category icon on a rarity-coloured tile) until final illustrations exist.
- Quiz-streak, weekly-challenge and mission unlocks show "coming soon" (Vista OLED 65, Glide E-Bike, Tempesta X1).
- Boosters are stored but not yet usable in puzzles; vehicle customization is listed but not interactive.
- The Racing Circuit leaderboard uses fixed sample rivals; the information boards generate a timetable from your vehicles (no live data).
- Saves live in this browser's LocalStorage only (no cloud sync).
- PlayerHub: placeholder 3D fighters and stylised portraits until professional models exist; no AI opponent yet, so Duel, Team Battle and Championship matches aren't playable; Idris Kalu waits for a future event.

## Roadmap

| Milestone | Scope |
|---|---|
| 1 ✅ | Foundation, dashboard, navigation, level map, playable match-3, local save |
| 2 ✅ | Power-ups and combos, level goals (score/collect/bubble wrap), lives, sound, 30 tuned levels |
| 2.5 ✅ | Worlds foundation: Gadgets + Transport World data, unlock rules, world switcher, World Hub, Venue screens |
| 3 ✅ | Collection & inventory for both worlds, purchases, collection rewards, venue construction & upgrades, display areas, venue interactions |
| 4 | Daily Quiz (tech + transport topics), Daily Missions, boosters usable in puzzles |
| 5 | Weekly collection challenges, Rewards (daily login, chests), Achievements, transport missions & venue experiences |
| 6 | PWA / mobile packaging (Capacitor), polish, performance |
| PH-1 ✅ | PlayerHub architecture: world, 8 characters, shared economy, fighting engine, team rules, 3D renderer, 12 screens, playable training |
| PH-2 | AI opponent, playable Duel Mode, Battle Results for duels |
| PH-3 | Team Battle matches, Championship ladder, first professional character models |
