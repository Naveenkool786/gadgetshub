# PlayerHub — architecture

PlayerHub is GadgetsHub's third world: original fighters and heroes to collect, train, upgrade and (in later phases) fight with. It lives inside the existing app. It shares the player profile, coins, stars, player level, achievements, collection system and save file, and it runs its own fighting engine next to Phaser, never inside it.

This document records how it is built and why. The README has the short version.

## 1. Where PlayerHub plugs in

```
App shell (React)
├─ Gadgets World ─┐
├─ Transport World ├─ WORLDS registry (src/worlds/registry.ts)
├─ PlayerHub ──────┘   └─ world.modules → "module" route → MODULE_SCREENS (lazy)
│
├─ Shared: PlayerState v5, applyAction(), achievements, unlock rules, LocalStorage
│
├─ Phaser 3 ─── match-3 only (PuzzleScreen chunk)
└─ Three.js ─── PlayerHub 3D only (modelProvider chunk)
```

**PlayerHub is a normal world.** `src/playerhub/world.ts` exports a `WorldDefinition` like Gadgets and Transport. Its categories are the six divisions, its items are the characters, and its venues are the Training Dojo and the Hero Tower. The world switcher, World Hub, Collection tabs, unlock celebration, item screens and save repair all pick it up without code that names PlayerHub.

**Modules: the new, generic extension point.** A world can declare `modules` (screens beyond collecting and building). PlayerHub declares one, `arena`, with six entry points. The shell renders the entries on the World Hub and Home screens and routes `navigate('module', { worldId, moduleId, view, itemId })` to `src/screens/ModuleScreen.tsx`. That screen looks the module up in `src/modules/registry.ts` (`'playerhub:arena' → lazy(() => import('../playerhub/ui/PlayerHubModule'))`). A future world's mini-game would use the same hook; nothing in the shell is PlayerHub-specific.

**Unlock level is configurable.** `PLAYERHUB_UNLOCK_LEVEL` in `src/playerhub/config.ts` (default 20). The world, both venues and the level-based characters derive their requirements from it, and a test builds the world at another level to prove it.

## 2. Folders and files

```
src/playerhub/
├─ config.ts                 Unlock level, max character level, training limits
├─ world.ts                  WorldDefinition: divisions, characters as items, 2 venues, module entries
├─ types.ts                  CharacterProgress, TrainingInput/Summary, PlayerHubState
├─ progression.ts            Character XP curve, upgrade costs, stats per level, training validation → XP
├─ economy.ts                PlayerHub actions for applyAction (training, upgrade, costumes, fighter, team)
├─ achievements.ts           9 PlayerHub achievements (shared achievement system)
├─ championship.ts           5-tier ladder data and tier status
├─ characters/
│  ├─ types.ts               CharacterProfile and everything it contains
│  └─ roster.ts              6 divisions, 8 fighting styles, 8 characters
├─ combat/                   Fighting engine: pure TypeScript, no rendering, no DOM
│  ├─ types.ts               Fighter, Match, inputs, moves, events
│  ├─ stateMachine.ts        12 combat states + allowed transitions
│  ├─ fighterSpec.ts         Character profile + level → fighter numbers and move set
│  ├─ engine.ts              createMatch / stepMatch: movement, hitboxes, block, dodge, combos, specials, KO, rounds
│  └─ dummy.ts               Training dummy behaviours (stand, guard, spar)
├─ team/team.ts              Team Battle rules: validation, team abilities, switching, assists, KO replacement, victory
├─ render/                   Three.js only
│  ├─ quality.ts             Low/medium/high presets, device detection, FPS monitor, saved preference
│  ├─ placeholderFighter.ts  Stand-in 3D fighter built from height, build and costume colours; procedural poses
│  ├─ modelProvider.ts       Loads GLB models (with LOD) when a model is marked ready, else the placeholder
│  └─ ArenaRenderer.ts       Scene, lights, stage, camera; draws a Match each frame
└─ ui/                       React screens (lazy chunk)
   ├─ PlayerHubModule.tsx    View router for the 12 screens
   ├─ context.ts, parts.tsx, Portrait.tsx, playerhub.css
   ├─ Arena3D.tsx            3D preview (lazy; pulls in Three.js)
   ├─ TrainingSession.tsx    Playable training: fixed-step loop, keyboard + touch controls, HUD (lazy)
   └─ views/                 HomeView, RosterViews, ModeViews, ProgressViews, shared, hooks

src/modules/registry.ts      Module screens by world (generic)
src/screens/ModuleScreen.tsx Generic module host
src/economy/txCore.ts        Shared transaction helpers (validate, spend, record, grant achievements)
src/economy/achievements.ts  Shared achievement registry + one-time granting
src/components/AchievementToast.tsx  App-wide "achievement unlocked" notice
tests/playerhub.test.ts, tests/combat.test.ts, tests/render.test.ts
```

## 3. Technology decisions

| Need | Choice | Why |
|---|---|---|
| 3D rendering | **Three.js 0.187** (added) | Mature WebGL renderer with a built-in GLTF loader, skinned animation, LOD and KTX2/Draco/Meshopt support. No peer dependencies, works with the existing Vite + TypeScript set-up. |
| React bindings | **None** (no react-three-fiber) | One renderer class (`ArenaRenderer`) driven by a small React wrapper is enough; avoids another dependency and keeps the engine → renderer boundary explicit. |
| Physics | **Rapier deferred** | A fighting game needs deterministic, frame-exact hitboxes, not rigid-body physics. The engine uses its own 1D lane + hitbox maths. Rapier (≈15 MB package) becomes useful for ragdolls, thrown objects or 3D arenas; the engine is written so a physics step can be added inside `stepMatch` later. |
| Models | **GLB / glTF 2.0** | The standard for web 3D: one file per model with skeleton, animations and textures. Each character has `model.high` and `model.low` paths ready (`/playerhub/models/<id>/<id>_high.glb`). |
| Build | **Existing Vite** | No second app. PlayerHub UI and Three.js are separate lazy chunks. |
| Phaser | **Unchanged** | Still only renders the match-3 board. The fighting engine does not import Phaser or Three.js. |

Dependencies were checked before install: `three` 0.187.0 and `@types/three` 0.187.0 have no peer dependencies; `npm ls` confirms phaser 3.90.0, react 19 and three coexist.

## 4. Character registry

`CharacterProfile` (`src/playerhub/characters/types.ts`) holds:

| Field | Content |
|---|---|
| `id`, `name`, `alias` | Stable id, original name, ring/hero name |
| `gender` | `male`, `female` or `non-binary` presentation |
| `division`, `style` | One of 6 divisions; one of 8 fighting styles (each style defines its move names and reach) |
| `origin`, `bio` | Original home town and biography |
| `appearance` | Height (cm), build, skin, hair, body proportions (shoulders, limbs, head) |
| `baseStats`, `growth` | Health, strength, speed, defence, energy at level 1 and per level |
| `specials` | Two special abilities: kind (strike, projectile, counter, buff), energy cost, power, reach, knockdown, unlock level |
| `rarity` | Common → Legendary (shared rarity scale) |
| `unlock` | Any shared unlock condition (see §6) |
| `costumes` | Three each: classic (default), alternate (character level 3), premium (coins) |
| `model` | `status: 'placeholder' | 'ready'`, high/low GLB paths, scale, clip name per animation key |

Character **level** and **XP** are progress, not profile data: they live in `PlayerState.characters[id]` (`level`, `xp`, `costume`, `costumes`, `trainingSessions`, `bestCombo`).

**Divisions:** Martial Arts Fighters, Superheroes, Sci-Fi Warriors, Fantasy Legends, Action Agents, Sports Champions.

**Animation keys** (13): idle, walk, run, jab, cross, kick, block, dodge, hit, knockdown, getup, special, victory/defeat. A ready GLB maps its own clip names to these keys; the renderer plays them through an `AnimationMixer`. Placeholders pose procedurally.

### Adding a character

1. Add a profile to `createRoster()` in `roster.ts` (original name, design and moves only).
2. Run `npm test`. The roster tests check every field, stat ranges, costume and special rules, style coverage, and that world validation still passes.
3. When a real model exists, put the GLB files at the paths in `model` and set `status: 'ready'`.

## 5. The eight characters

All names, biographies, costumes and move names are original. No franchise characters, names, costumes, logos or signature designs are used.

| Character | Presents | Division | Style | Build | HP/Str/Spd/Def/Eng | Specials | Rarity | How to get |
|---|---|---|---|---|---|---|---|---|
| Daichi Morimura “Still Water” | Male | Martial Arts Fighters | Karate | 178 cm, athletic | 1000/70/72/68/60 | Breaking Point, Calm Counter | Common | Open PlayerHub (level 20) |
| Lan Qiuyue “Autumn Crane” | Female | Martial Arts Fighters | Kung Fu | 166 cm, lean | 940/62/84/60/70 | Hundred Petals, Crane Ascent | Common | Open PlayerHub (level 20) |
| Tobi Okafor “The Metronome” | Male | Sports Champions | Boxing | 185 cm, muscular | 1050/80/70/62/50 | Metronome Rush, Ring Ender | Uncommon | Complete level 22 |
| Inès Delacroix “Riptide” | Female | Sports Champions | Kickboxing | 174 cm, athletic | 960/72/78/58/62 | Riptide Roundhouse, Undertow | Uncommon | Buy for 2,000 coins |
| Asha Verma “Kestrel” | Female | Action Agents | Martial Arts Defence | 168 cm, athletic | 980/58/74/86/66 | Lattice Guard, Silent Takedown | Rare | Earn “Training Graduate” |
| Bram Halvorsen “Groundswell” | Male | Superheroes | Super Strength | 198 cm, powerhouse | 1200/95/50/80/60 | Tectonic Slam, Unbreakable | Epic | Reach player level 12 |
| Elowen Marsh “The Ember Warden” | Female | Fantasy Legends | Energy Manipulation | 171 cm, lean | 900/60/66/58/95 | Emberwave, Aurora Ward | Epic | Own the whole Smart Tech collection (Gadgets World) |
| Idris Kalu “Vector-9” | Male | Sci-Fi Warriors | Advanced Tech Combat | 183 cm, athletic | 1020/78/72/74/82 | Pulse Lance, Gravity Snare | Legendary | Launch Tournament event (coming soon) |

The second special of each character unlocks at character level 5.

## 6. Shared economy integration

- **One wallet.** Coins and stars are the same numbers the puzzles, collections and venues use. PlayerHub has no currency of its own.
- **One door.** Every PlayerHub change goes through `applyAction()` (`record-training`, `upgrade-character`, `buy-costume`, `equip-costume`, `select-fighter`, `save-team`, plus the existing `collect-item` / `buy-item` for characters). Each action is validated, never mutates its input, is checked by `validateState()` afterwards, and is logged in the transaction history.
- **Guards.** No negative balances (spend checks both coins and stars first); no duplicate ownership (characters are collection items); no buying locked, unknown or already-owned costumes; no upgrade without enough character XP; no level above 10; team must be 3 distinct owned fighters; selected fighter must be owned.
- **Character XP is separate from player XP.** Training adds XP to `characters[id].xp` only. Player level still comes from puzzles. A test checks player XP is unchanged after training.
- **Training XP is validated, not trusted.** `evaluateTraining()` rejects impossible reports (more hits than time allows, combo larger than hits, negative or fractional numbers, sessions over 10 minutes) and caps XP at 150 per session; sessions under 10 seconds give no XP.
- **Upgrade costs:** level n → n+1 needs `100 + 60·(n−1)` character XP, `150·n` coins and `⌈n/3⌉` stars.
- **Achievements are shared.** `src/economy/achievements.ts` is a registry any world can add to. `finish()` grants each achievement at most once, adds its coins/stars, a badge and a history entry. PlayerHub adds 9 (First Fighter, Growing Roster, Full Roster, First Sweat, Training Graduate, Ten-Hit Wonder, Rising Star, Bronze Contender, Grand Champion). An app-wide toast announces each one.
- **New unlock conditions**, available to every world: `player-level`, `world-collection` (own every item of a category in another world), `achievement`, `event` (shows “coming soon” until events exist).
- **Saves:** version 5 adds `characters`, `achievements` and `playerhub` (selected fighter, team, last training, championship tier). Older saves migrate automatically; loading repairs bad data (unknown characters, levels out of range, unowned costumes or team members).
- **No real money**, ads or payment processing anywhere.

## 7. Duel Mode architecture

**Engine** (`combat/engine.ts`): deterministic fixed step at 60 frames per second. `createMatch(p1, p2, config)` → `stepMatch(match, input1, input2)` → events. The same inputs always give the same match (tested).

- **Space:** fighters move on a 1D lane inside an arena of ±5 m, always facing each other; bodies cannot overlap or leave the arena.
- **Moves:** jab, cross, kick (chainable into combos inside a 45-frame window), two specials. Each move has startup, active and recovery frames, reach, damage, energy cost and knockdown flag.
- **Hit detection:** during active frames, the attacker's reach is tested against the defender's body half-width. One hit per move.
- **Defence:** block (holds, chips 15% damage, builds energy), dodge (20 frames, invulnerable frames 2–14, 40-frame cooldown).
- **Damage:** attacker power × defender toughness × combo scaling (each extra hit in a combo −10%, minimum 35%).
- **Knockdown → getting up**, energy gain from landing and taking hits, buffs from buff-type specials.
- **Rounds:** 60-second timer, best of three, KO or more health when time runs out, draws give both a round, then victory/defeat.

**Combat state machine** (`combat/stateMachine.ts`): Idle, Walking, Running, Attacking, Blocking, Dodging, Hit reaction, Knockdown, Getting up, Special attack, Victory, Defeat — with an explicit transition table. Victory and Defeat are terminal. The engine counts illegal transitions; the determinism test asserts zero across a full match.

**Built so far:** engine, state machine, Duel lobby (fighter vs opponent, stats compare, rules), the 3D arena preview of the match-up, and Training, which runs the real engine against a dummy. **Not built yet:** the AI opponent and full duel matches. The “Start duel” button is disabled with a note — there is no pretend match.

## 8. Team Battle architecture

`team/team.ts`, pure and tested:

- **Team:** 3 distinct owned fighters; slot 1 starts as the active fighter, 2 reserves.
- **Health:** each fighter keeps their own; reserves recover 4 HP per second.
- **Switching:** any time, 2-second cooldown (`SWITCH_COOLDOWN = 120` frames); a knocked-out active fighter is replaced automatically by the next fighter still standing.
- **Team meter:** fills from damage dealt and taken (max 100); spending it calls an assist from a reserve.
- **Team abilities** from the line-up's divisions: Division Unity (all three share a division, +10% damage), Hero Alliance (a superhero with a sci-fi or fantasy fighter, meter fills 25% faster), Fight Camp (martial arts with sports, +8% defence), Versatility (three different divisions, +15% energy gain), Teamwork (otherwise, +5% energy gain).
- **Victory:** a team loses when all three are knocked out; on time-out the higher total health ratio wins.

**Screen flow:** Team Battle lobby (pick 3, reorder, see team ability, save) → *(next phase)* Fighting Arena in team mode → Battle Results. The lobby saves a real team through `save-team`; “Start team battle” is disabled until the match screen exists.

## 9. The 12 screens

| # | Screen | State |
|---|---|---|
| 1 | PlayerHub Home | Working: your fighter, progress, achievements, modes |
| 2 | Character Collection | Working: all 8 by division, collect / buy / locked with requirement |
| 3 | Character Details | Working: profile, stats, specials, collect/buy, select, train, upgrade, costumes |
| 4 | Character Selection | Working: pick your fighter (saved) |
| 5 | Duel Mode Lobby | Working lobby; match start disabled (next phase) |
| 6 | Team Battle Lobby | Working: build and save a team; battle start disabled (next phase) |
| 7 | Fighting Arena | 3D preview of the match-up with graphics settings |
| 8 | Character Training | **Playable**: real engine, keyboard + touch, 3 dummy modes, XP |
| 9 | Character Upgrade | Working: stats before/after, cost, level up |
| 10 | Costumes and Customization | Working: unlock, buy (with confirmation), equip |
| 11 | Championship | Ladder of 5 tiers with opponents and rewards; matches arrive with Duel Mode |
| 12 | Battle Results | Working for training sessions: XP, stats, new achievements, upgrade shortcut |

## 10. Performance

- **Nothing 3D loads at start-up.** Measured on the production build: the home screen loads one JS file; opening PlayerHub loads the PlayerHub chunk (14 KB gzip); Three.js (149 KB gzip) loads only when the arena or a training session opens. The GLTF loader (13.5 KB gzip) loads only when a model marked `ready` is requested. No GLB is requested while models are placeholders.
- **Models on demand.** `modelProvider` loads one character's model when it is shown, caches it, and clones it per fighter (`SkeletonUtils`).
- **LOD.** Low quality uses `_low.glb`, medium/high use `_high.glb`.
- **Quality presets** (`render/quality.ts`): pixel-ratio cap, antialiasing, shadows and shadow-map size, placeholder detail. Starting quality comes from the device (pointer type, screen width, memory, CPU cores); the player can force low/medium/high (saved).
- **Frame-rate monitor.** `FpsMonitor` averages frame times over 60-frame windows; after three slow windows in a row (< 40 fps) the renderer drops one quality step automatically. The HUD shows fps and the current preset.
- **Fixed-step simulation.** The engine runs at 60 steps per second however fast the screen draws; React HUD updates are throttled to 10 per second.
- **Clean-up.** Renderers dispose their geometries, materials and WebGL renderer, and stop observing resizes, when screens close.
- **Planned with real models:** KTX2 (Basis) textures, Draco or Meshopt mesh compression, animation clips trimmed per character, one shared animation set per skeleton.

## 11. Known limitations

- Fighters are placeholder 3D figures and stylised SVG portraits; no professional models or animation clips yet.
- No AI opponent: Duel, Team Battle and Championship matches are not playable yet (lobbies and data are).
- The Training dummy has simple scripted behaviour.
- Idris Kalu needs the Launch Tournament event, which does not exist yet.
- The arena is a single stage; no sound effects specific to fights yet.
- Saves are local to the browser.
