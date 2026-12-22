# English Mystery: game plan and progress

A new mode for GadgetsHub in which a child listens to a customer in English, makes the item they asked for, repairs the shop and solves a gentle mystery.

**Status:** plan written, waiting for Naveen's go-ahead on step 1. No game code has changed yet.

## The idea

Tara's Smartphone Gallery is dusty and closed, and nobody knows why. Customers start coming back, and each one asks for something in spoken English. Every repair uncovers a clue about what happened.

| Part | What the child does | What it builds on |
|---|---|---|
| **Listen** | Hears "A lamp, please." with no picture at first | New |
| **Merge** | Joins two matching items to make the next one, until they have the right item | New small board; same look as today's puzzle tiles |
| **Restore** | Spends earned coins and stars on repairing the gallery | Already in the game: Tara and Bolt build six things |
| **Discover** | Finds one clue after each repair and listens to it | New story on top of those six repairs |

The match-3 levels, collections, Transport World and PlayerHub stay as they are. The new mode is called the **Order Desk** and opens from its own button on the home screen.

## Who it is for

**Assumption, to be confirmed by Naveen:** children of about 6 to 9 who are beginners in English and can use a phone or tablet without help. A younger group would need no written words and shorter orders. An older group could start at chapter 2.

## The mystery: The Light at Midnight

Every night, a light comes on inside the closed gallery. Bolt says he saw nothing, but his memory of the night is missing.

| Repair already in the game | Clue the child finds |
|---|---|
| 1. Clear the space | A small key under the boxes |
| 2. Glass display tables | Tiny wheel marks in the dust, too small to be Bolt's |
| 3. Comparison bar | A torn photo of Bolt with half of another robot |
| 4. Featured product stand | A note: "Look behind the wall." |
| 5. Upgrade: lights | The new lights show the outline of a hidden door |
| 6. Upgrade: makeover | The key opens the door |

**The answer:** behind the door is Pip, Bolt's little sister robot. She was locked in by accident when the shop closed, and she has been switching on the light to ask for help. Pip becomes the child's first pet. There is no crime and nothing frightening.

## How the English grows

The tutorial's chapters go up through 2, 4, 6 and 9 words. This plan reads those numbers as the length of each spoken order.

| Chapter | Example order | New skill |
|---|---|---|
| 1 | "Lamp, please." (2 words) | Names of things |
| 2 | "A red lamp, please." (4) | Colours |
| 3 | "Can I have two lamps, please?" (6) | Numbers and plurals |
| 4 | "I'd like the small lamp next to the phone." (9) | Size and place |

Learning rules:

- The child hears the order first. The picture is a hint, not the starting point.
- Tapping any item says its name, so playing teaches the words.
- A wrong item costs nothing. The first miss repeats the order slowly, the second shows the written words, and the third shows the picture.
- Words that were missed come back in later orders.
- There are no timers, no lives and nothing to buy with real money in this mode.

## Step 1: one customer, ten words

The smallest version worth playing, about three minutes long.

**Ten words:** battery, lamp, robot, bell, radio, headphones, phone, tablet, laptop, key.

**Three merge chains:**

- battery + battery = lamp, lamp + lamp = robot
- bell + bell = radio, radio + radio = headphones
- phone + phone = tablet, tablet + tablet = laptop

**What happens:**

1. The customer, Mrs. Finch, enters the closed gallery and says "Lamp, please."
2. The child taps a parts box to put items on a board 5 squares wide and 4 high, then drags matching items together.
3. The child drags the finished item to Mrs. Finch. She repeats the word as she thanks them: "A lamp! Thank you!"
4. She asks for two more things: a radio, then a laptop.
5. After the third order something shines under the boxes. It is the **key**, the tenth word and the first clue. Bolt says, "Whose key is this?"

**Finished when:**

- The three orders can be completed by touch on a phone and by mouse on a computer.
- A full board never traps the child, because any item can go back into the parts box.
- Any order can be heard again, and the written words appear when the voice is off or unavailable.
- The merge and order rules have automatic tests, and the existing 94 tests still pass.

**Left out on purpose:** coins, saving, more customers, music and 3D. Step 1 does not touch a player's saved game.

## All the steps

One step at a time. Each ends with something Naveen can try before the next one starts.

- [x] **0. Plan:** this file
- [ ] **1a. One art sample:** the lamp and Mrs. Finch, for Naveen to approve the style before anything else is drawn
- [ ] **1b. First playable:** one customer, ten words, the first clue
- [ ] **2. Rewards and saving:** orders pay coins and stars, and progress is remembered
- [ ] **3. The full mystery:** six repairs, six clues, a clue book, and Pip as a pet
- [ ] **4. Chapters 2 to 4:** colours, numbers, places, and missed words coming back
- [ ] **5. Sound:** clear recorded voices, plus quiet music that drops when someone speaks
- [ ] **6. 3D moments:** turn a finished item around in 3D, and see the hidden room in 3D
- [ ] **7. Publish:** update the live game, and a single-file version if Naveen still wants one

## Four ways of looking at it

- **Technical:** the mode is small, loads only when opened, and is separate from the match-3 code, so it cannot break it.
- **People:** a child can start without reading, cannot fail, and can play with a parent listening along.
- **Interest:** every order moves the story, and each repair ends on a question.
- **Educational:** the child has to understand the English to know what to make.

## Art and characters

All characters, items and story are original. Gardenscapes and Garden Getaway are references for how the parts fit together (a place to restore, orders above a merge board, clues shown as photos), not for their art, names or characters. New art follows the flat style Tara and Bolt already have.

## Technical notes

- Register the mode as a module of Gadgets World (`gadgets:orders` in `src/modules/registry.ts`), loaded on demand like PlayerHub.
- Put the code in `src/orders/`: pure rules in `logic/`, words and orders as data, and React screens. Keep the rules free of React and Phaser, like the match-3 engine.
- Draw the board in React and CSS. Phaser is about 330 KB compressed and a 5 × 4 board does not need it.
- Three of the items (phone, laptop, headphones) already exist in `src/game/art/tileArt.ts`.
- Step 1 speaks with the device's built-in voice (`speechSynthesis`), started by a tap. Voices differ between devices, and iPhone behaviour is a known risk to test on a real phone. Step 5 replaces it with recorded files that also work offline.
- The voice needs its own on/off setting, separate from sound effects.
- Step 2 sends rewards through `applyAction()` and moves the save from version 5 to 6, with a migration and tests.
- Repairs 5 and 6 are upgrades that need later match-3 levels. Step 3 must decide whether orders can also open them, so the story does not stall.

## Decisions

| Date | Decision | By |
|---|---|---|
| 2026-12-22 | Bring these ideas into GadgetsHub rather than start a new game | Naveen |
| 2026-12-22 | Age 6 to 9, the story, the ten words and flat art before 3D | Proposed by Claude, not yet confirmed |

## Progress log

- **2026-12-22:** Read the game's code, checked that it builds and its 94 tests pass, studied the 14 reference screenshots, and wrote this plan.
