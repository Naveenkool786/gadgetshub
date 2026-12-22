# GadgetsHub in Unity: English mystery plan and progress

GadgetsHub, rebuilt in Unity for the iPhone. A child listens to a customer in English, makes the gadget they asked for, repairs Tara's showroom and solves a gentle mystery.

**Status:** being started in Unity on Naveen's Mac. The setting is GadgetsHub's own gadget world, not a garden.

## The idea

Tara's Smartphone Gallery is dusty and closed, and nobody knows why. Customers start coming back, and each one asks for something in spoken English. Every repair makes the showroom shine again and uncovers a clue.

| Part | What the child does |
|---|---|
| **Listen** | Hears "A lamp, please." with no picture at first |
| **Merge** | Joins two matching gadgets to make the next one, until they have the right item |
| **Restore** | Spends earned coins and stars on repairs, and picks one of three designs for each |
| **Discover** | Finds one clue after each repair and listens to it |

## The feel

Gardenscapes and Garden Getaway are the reference for feel and polish, not for the setting, art, names or characters.

| From the reference games | In GadgetsHub |
|---|---|
| A rich place fills the whole screen | The showroom fills the screen: warm lamps, glass, glowing gadgets, busy shelves |
| Lifelike, friendly characters talk to you | Tara and Bolt greet the child and help |
| Orders sit above a merge board | A customer's portrait and spoken order sit above a board of gadgets |
| Broken places are restored with a glow | Dusty, broken corners become bright and modern while the child watches |
| Three designs to choose from | The same, as in today's gallery |
| Clues appear as taped photos | A clue book with original pictures and one spoken sentence each |

Left out: timers, limited offers, paid boosters and crowded event buttons, because they distract a child who is listening to English.

## Who it is for

**Assumption, to be confirmed by Naveen:** children of about 6 to 9 who are beginners in English.

## The mystery: The Light at Midnight

Every night, a light comes on inside the closed gallery. Bolt says he saw nothing, but his memory of the night is missing.

| Gallery repair | Clue the child finds |
|---|---|
| 1. Clear the space | A small key under the boxes |
| 2. Glass display tables | Tiny wheel marks in the dust, too small to be Bolt's |
| 3. Comparison bar | A torn photo of Bolt with half of another robot |
| 4. Featured product stand | A note: "Look behind the wall." |
| 5. New lights | The light shows the outline of a hidden door |
| 6. Makeover | The key opens the door |

**The answer:** behind the door is a small workshop, and Pip, Bolt's little sister robot. She was locked in by accident when the shop closed, and she has been switching on the light to ask for help. Pip becomes the child's first pet. There is no crime and nothing frightening.

## How the English grows

| Chapter | Example order | New skill |
|---|---|---|
| 1 | "Lamp, please." (2 words) | Names of things |
| 2 | "A red lamp, please." (4) | Colours |
| 3 | "Can I have two lamps, please?" (6) | Numbers and plurals |
| 4 | "I'd like the small lamp next to the phone." (9) | Size and place |

- The child hears the order first. Tapping any item says its name.
- A wrong item costs nothing. The first miss repeats the order slowly, the second shows the written words, and the third shows the picture with the Hindi word.
- Missed words come back in later orders. There are no timers or lives in the orders.

## English plus Hindi

Naveen chose English plus Hindi. This plan reads that as: children learn English, and Hindi helps when they are stuck. A Hindi button says and shows the word or sentence, and costs nothing. A Hindi speaker should check every line before release.

| English | Hindi | English | Hindi |
|---|---|---|---|
| battery | बैटरी | headphones | हेडफ़ोन |
| lamp | लैंप | phone | फ़ोन |
| robot | रोबोट | tablet | टैबलेट |
| bell | घंटी | laptop | लैपटॉप |
| radio | रेडियो | key | चाबी |

Most of these sound almost the same in both languages, which gives beginners easy early wins.

## Step 1: one customer, ten words

**1a. Empty Unity project** on Naveen's Mac, set up for iPhone.

**1b. The look.** One small showroom scene with Tara, Bolt and the first customer, Mrs. Finch. Nothing else is built until Naveen likes it. The [first drawing](garden-look-1.png) was not liked and showed a garden, so it is not a target.

**1c. The first playable order,** about three minutes long:

- battery + battery = lamp, lamp + lamp = robot
- bell + bell = radio, radio + radio = headphones
- phone + phone = tablet, tablet + tablet = laptop

1. Mrs. Finch enters the closed gallery and says "Lamp, please."
2. The child taps a parts box to put items on a board 5 squares wide and 4 high, then drags matching items together.
3. The child drags the finished item to Mrs. Finch. She repeats the word: "A lamp! Thank you!"
4. She asks for a radio, then a laptop.
5. Something shines under the boxes. It is the **key**, the tenth word and the first clue. Bolt says, "Whose key is this?"

It is finished when the three orders work by touch, a full board never traps the child (any item can go back into the parts box), any order can be heard again, and the merge and order rules have automatic tests. Coins, saving, more customers and music come later.

## All the steps

One step at a time. Each ends with something Naveen can try.

- [x] **0. Plan:** this file
- [ ] **1a. Empty Unity project**
- [ ] **1b. The look:** one showroom scene for Naveen to approve
- [ ] **1c. First playable:** one customer, ten words, the first clue
- [ ] **2. Rewards and saving:** orders pay coins and stars, and progress is remembered
- [ ] **3. The full mystery:** six repairs with three designs each, six clues, a clue book, and Pip as a pet
- [ ] **4. Chapters 2 to 4:** colours, numbers, places, and missed words coming back
- [ ] **5. Sound:** better recorded voices, plus quiet music that drops when someone speaks
- [ ] **6. The rest of GadgetsHub:** match-3 levels, other showrooms, collections, Transport World and PlayerHub, one at a time and only the parts Naveen still wants
- [ ] **7. App Store:** TestFlight, store page, age rating, privacy answers and submission

## App Store only

No web version comes first. Today's web code is the reference for characters, items, levels, prices and rules, but cannot be reused directly.

From Apple's [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/), read 2026-12-22:

- Kids Category apps keep outside links and purchases behind a parental gate, so the children's part has none.
- Apps for children should not include third-party analytics or ads, so this uses neither.
- Once in the Kids Category, updates must keep following its rules, so choose the category before the first submission. PlayerHub's fighting may affect this and the age rating.

Xcode 26 or later is needed to put the game on an iPhone ([Unity requirements](https://docs.unity.com/en-us/engine/6000.7/manual/get-started/install-and-upgrade/getting-started-installing-unity/system-requirements)). A paid Apple Developer membership is needed for TestFlight and the App Store.

## Technical notes

- Unity 6.7 LTS, Universal Render Pipeline, 3D, with a fixed camera held sideways.
- Keep merge and order rules in plain C#, separate from scenes, so they can be tested without running the game.
- Keep words, orders and story lines as data, with English and Hindi tables.
- Hindi letters join and change shape. Check early that Unity shows words such as घंटी and हेडफ़ोन correctly with the chosen font.
- Use recorded voice files from step 1c, so they work offline and sound the same on every phone. Voices need their own on/off setting.
- This repository is public, so bought assets must not be committed to it.

## Decisions

| Date | Decision | By |
|---|---|---|
| 2026-12-22 | Build it step by step, not all at once | Naveen |
| 2026-12-22 | It should feel like Gardenscapes and Garden Getaway | Naveen |
| 2026-12-22 | App Store only, no web version first | Naveen |
| 2026-12-22 | English plus Hindi | Naveen |
| 2026-12-22 | Rebuild in Unity, and work on the look directly there | Naveen |
| 2026-12-22 | The game is GadgetsHub, not a garden | Naveen |
| 2026-12-22 | Age 6 to 9, the story, the ten words, and Hindi as the help language | Proposed by Claude, not yet confirmed |

## Progress log

- **2026-12-22:** Read the web game's code (it builds and its 94 tests pass), studied the 14 reference screenshots, and wrote this plan.
- **2026-12-22:** Made one garden drawing. Naveen did not like it.
- **2026-12-22:** Moved the setting from a garden back to GadgetsHub's own showroom, after Naveen's correction.
