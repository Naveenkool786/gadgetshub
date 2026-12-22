# English Mystery: game plan and progress

A new mode for GadgetsHub in which a child listens to a visitor in English, makes the item they asked for, repairs a garden and solves a gentle mystery.

**Status:** plan written, waiting for Naveen's go-ahead on step 1. No game code has changed yet.

## The idea

Behind Tara's Smartphone Gallery there is an old garden, overgrown and locked for years. Visitors start coming to the gate, and each one asks for something in spoken English. Every repair brings part of the garden back and uncovers a clue about what happened there.

| Part | What the child does | What it builds on |
|---|---|---|
| **Listen** | Hears "A flower, please." with no picture at first | New |
| **Merge** | Joins two matching items to make the next one, until they have the right item | New small board |
| **Restore** | Spends earned coins and stars on repairing the garden, and picks one of three designs for each part | The game's existing build-and-choose system, with a new garden scene |
| **Discover** | Finds one clue after each repair and listens to it | New story |

The match-3 levels, gallery, collections, Transport World and PlayerHub stay as they are. The garden opens from its own button on the home screen.

## The feel

Naveen wants it to feel like Gardenscapes and Garden Getaway. What that means here:

| From the reference games | In this game |
|---|---|
| A lush garden fills the whole screen | The garden is the main place, seen from above at an angle, full of plants, water and warm light |
| Friendly characters talk to you | Tara and Bolt greet the child in the garden, with speech the child can hear |
| Orders sit above a merge board | A visitor's portrait and spoken order sit above the board |
| Broken places are restored with a glow | Each repair changes from overgrown to beautiful while the child watches |
| Three designs to choose from | The same, using the system the gallery already has |
| Clues appear as taped photos | A clue book with original pictures and one spoken sentence each |
| Rounded, shiny, 3D-looking art | A richer style than today's flat gallery, settled by one sample first |

Left out: timers, limited offers, paid boosters and crowded event buttons, because they distract a child who is listening to English.

## Who it is for

**Assumption, to be confirmed by Naveen:** children of about 6 to 9 who are beginners in English and can use a phone or tablet without help. A younger group would need no written words and shorter orders. An older group could start at chapter 2.

## The mystery: The Light at Midnight

Every night, a light comes on inside the locked garden. Bolt says he saw nothing, but his memory of the night is missing.

| Garden repair | Clue the child finds |
|---|---|
| 1. Clear the gate | A small key under the leaves |
| 2. Flower beds | Tiny wheel marks in the soil, too small to be Bolt's |
| 3. Fountain | A torn photo of Bolt with half of another robot |
| 4. Bridge | A note: "Look behind the tree." |
| 5. Garden lamps | The new light shows the outline of a hidden door |
| 6. Greenhouse | The key opens the door |

**The answer:** behind the door is Pip, Bolt's little sister robot. She was locked in by accident when the garden closed, and she has been switching on the light to ask for help. Pip becomes the child's first pet. There is no crime and nothing frightening.

## How the English grows

The tutorial's chapters go up through 2, 4, 6 and 9 words. This plan reads those numbers as the length of each spoken order.

| Chapter | Example order | New skill |
|---|---|---|
| 1 | "Flower, please." (2 words) | Names of things |
| 2 | "A red lamp, please." (4) | Colours |
| 3 | "Can I have two lamps, please?" (6) | Numbers and plurals |
| 4 | "I'd like the small lamp next to the tree." (9) | Size and place |

Learning rules:

- The child hears the order first. The picture is a hint, not the starting point.
- Tapping any item says its name, so playing teaches the words.
- A wrong item costs nothing. The first miss repeats the order slowly, the second shows the written words, and the third shows the picture with the Hindi word.
- Words that were missed come back in later orders.
- There are no timers, no lives and nothing to buy with real money in this mode.

## English plus Hindi

Children learn English, and Hindi helps them when they are stuck. Orders are always spoken in English first, so the child still has to listen.

- **Hindi help button:** a tap says the word or sentence in Hindi and shows it in Hindi script. Using it costs nothing.
- **Story and instructions:** spoken in English, with the Hindi one tap away, so a beginner can still follow the mystery.
- **Menus and parents' page:** can be switched between English and Hindi.
- **Later languages:** all words live in one data file, so another help language can be added without changing the game.

| English | Hindi | English | Hindi |
|---|---|---|---|
| seed | बीज | robot | रोबोट |
| flower | फूल | cup | कप |
| tree | पेड़ | bucket | बाल्टी |
| battery | बैटरी | fountain | फव्वारा |
| lamp | लैंप | key | चाबी |

Battery, lamp, robot and cup sound almost the same in both languages, which gives beginners some easy early wins. A Hindi speaker should check every line before release.

## Step 1: one visitor, ten words

Step 1 has two parts, and the picture comes first.

### 1a. One picture of the garden

A single still picture of the garden gate with Tara, Bolt and the first visitor, Mrs. Finch, plus one merge item (the flower). It exists only to agree the look. Nothing else is drawn until Naveen likes it.

### 1b. The first playable order

The smallest version worth playing, about three minutes long.

**Ten words:** seed, flower, tree, battery, lamp, robot, cup, bucket, fountain, key.

**Three merge chains:**

- seed + seed = flower, flower + flower = tree
- battery + battery = lamp, lamp + lamp = robot
- cup + cup = bucket, bucket + bucket = fountain

**What happens:**

1. Mrs. Finch comes to the garden gate and says "Flower, please."
2. The child taps a garden box to put items on a board 5 squares wide and 4 high, then drags matching items together.
3. The child drags the finished item to Mrs. Finch. She repeats the word as she thanks them: "A flower! Thank you!"
4. She asks for two more things: a lamp, then a fountain.
5. After the third order something shines under the leaves. It is the **key**, the tenth word and the first clue. Bolt says, "Whose key is this?"

**Finished when:**

- The three orders can be completed by touch on an iPhone.
- A full board never traps the child, because any item can go back into the garden box.
- Any order can be heard again, and the written words appear when the voice is off or unavailable.
- The merge and order rules have automatic tests, and the existing 94 tests still pass.

**Left out on purpose:** coins, saving, more visitors, music and moving 3D. Step 1 does not touch a player's saved game.

## App Store only

The game is being made for the iPhone App Store. There is no separate web version to make first, and nothing is built twice.

- **One game, one codebase.** The existing GadgetsHub code is packaged as an iPhone app with Capacitor, which was already on the README roadmap. Rebuilding in Unity or Swift would mean making the current game again.
- **iPhone from the first playable step.** Step 1b is designed for and tried on an iPhone, held sideways like today's home screen. A computer browser is only a workbench for development.
- **No more web releases** are planned. The existing web link is left alone unless Naveen wants it taken down.

**Apple rules that shape the design** ([App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/), read 2026-12-22):

| Rule | What we do |
|---|---|
| 4.2: an app must be more than a repackaged website | Ship the whole game inside the app, working offline, with iPhone touches such as vibration and proper full screen |
| 1.3: Kids Category apps keep outside links and purchases behind a parental gate | Have no links or purchases in the children's part |
| 1.3 and 5.1.4: apps for children should not include third-party analytics or ads | Use neither |
| 1.3: once in the Kids Category, updates must keep following its rules | Decide on the category before the first submission, not by accident |

PlayerHub's fighting could affect the age rating and whether the Kids Category suits the app. That needs a decision before submission, not now.

**What Naveen will need:** a Mac with Xcode, and a paid Apple Developer Program membership before testing through TestFlight or submitting. [Capacitor 9](https://capacitorjs.com/docs/getting-started/environment-setup) asks for Xcode 27 or later. The app can only be built on a Mac, so that part runs on Naveen's MacBook.

## All the steps

One step at a time. Each ends with something Naveen can try before the next one starts.

- [x] **0. Plan:** this file
- [ ] **1a. One picture:** the garden gate, Mrs. Finch and a flower, for Naveen to approve the look
- [ ] **1b. First playable:** one visitor, ten words, the first clue, running as an app on Naveen's iPhone
- [ ] **2. Rewards and saving:** orders pay coins and stars, and progress is remembered
- [ ] **3. The full mystery:** the garden scene with six repairs and three designs each, six clues, a clue book, and Pip as a pet
- [ ] **4. Chapters 2 to 4:** colours, numbers, places, and missed words coming back
- [ ] **5. Sound:** clear recorded voices, plus quiet music that drops when someone speaks
- [ ] **6. 3D moments:** turn a finished item around in 3D, and see the hidden greenhouse in 3D
- [ ] **7. App Store:** TestFlight with a few families, then the store page, age rating, privacy answers and submission

## Four ways of looking at it

- **Technical:** the mode is small, loads only when opened, and is separate from the match-3 code, so it cannot break it.
- **People:** a child can start without reading, cannot fail, and can play with a parent listening along.
- **Interest:** every order moves the story, and each repair ends on a question.
- **Educational:** the child has to understand the English to know what to make.

## Art and characters

All characters, items and story are original. Gardenscapes and Garden Getaway are references for how the parts fit together (a place to restore, orders above a merge board, clues shown as photos), not for their art, names or characters. Tara and Bolt stay recognisable, but are redrawn in the richer garden style once the sample is approved.

## Technical notes

- Register the mode as a module of Gadgets World (`gadgets:garden` in `src/modules/registry.ts`), loaded on demand like PlayerHub.
- Put the code in `src/garden/`: pure rules in `logic/`, words and orders as data, and React screens. Keep the rules free of React and Phaser, like the match-3 engine.
- Draw the board in React and CSS. Phaser is about 330 KB compressed and a 5 × 4 board does not need it.
- The richer art probably needs image files; today's art is drawn in code. Keep them small, because the installed game stores everything for offline play.
- Step 1 speaks with the device's built-in voice (`speechSynthesis`), started by a tap. Voices differ between devices, and so it must be tested inside the iPhone app early. If it is unreliable there, use the iPhone's own speech through a Capacitor plugin. Step 5 replaces it with recorded files that also work offline.
- Today's game font has no Hindi letters. Add an open-licence font that has them, stored inside the app.
- Hindi needs its own voice. Check on a real iPhone that the built-in Hindi voice is present and clear.
- The voice needs its own on/off setting, separate from sound effects.
- Step 2 sends rewards through `applyAction()` and moves the save from version 5 to 6, with a migration and tests.
- Add the garden in step 3 as a new venue and living scene (`src/living/scenes.ts`). That system already handles repairs, three designs each, and characters walking to the job. Clues are new.

## Decisions

| Date | Decision | By |
|---|---|---|
| 2026-12-22 | Bring these ideas into GadgetsHub rather than start a new game | Naveen |
| 2026-12-22 | Build it step by step, not all at once | Naveen |
| 2026-12-22 | It should feel like Gardenscapes and Garden Getaway | Naveen |
| 2026-12-22 | App Store only, no web version first | Naveen |
| 2026-12-22 | English plus Hindi | Naveen |
| 2026-12-22 | English is what children learn; Hindi is the help language | Claude's reading, not yet confirmed |
| 2026-12-22 | Package the existing code as an iPhone app instead of rebuilding it | Proposed by Claude, not yet confirmed |
| 2026-12-22 | Age 6 to 9, a garden behind the gallery, the story and the ten words | Proposed by Claude, not yet confirmed |

## Progress log

- **2026-12-22:** Read the game's code, checked that it builds and its 94 tests pass, studied the 14 reference screenshots, and wrote this plan. Reworked it the same day around a garden, after Naveen described the feel.
- **2026-12-22:** Changed the plan to App Store only and checked Apple's current rules for children's apps.
- **2026-12-22:** Added Hindi as the help language.
