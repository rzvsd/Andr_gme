# T-66 round 1 critic: the player (age 10 to 16)

Read: `harness/DESIGN-DIRECTION-CHARACTERS.md` v1 (DDC), `harness/design/character-directions.md` (CD, Lantern Folk
and shared rules), `harness/TASKS.md` T-67 to T-69 and T-200 to T-211, and `src/config/progress.js` (stars, road,
ranks, goals, daily) to check the earn pace.

Lens: a kid who plays phone games and loves creature-collection games and collectible cards. The owner asked for
"a lot of characters, interesting and unique" and for cards earned by winning and advancing.

Pace model used below (from `progress.js`): a match is about 2 to 3 minutes; a win gives 3 stars (+1 flawless), a loss
1, a daily goal 2, the Daily Duel 2 (+3 for a win); 3 goals a day; 6 secrets in all (2 per map); bot ranks ROOKIE to
LEGEND (the player starts at ROOKIE, so 5 ranks can be reached). A kid who wins half the time earns about 2 stars a
match plus goals: about 10 stars in 10 minutes, about 45 stars on day 1 (15 matches and 3 goals), about 130 stars by
day 7.

Severity count: 2 blockers, 11 major, 9 minor.

---

## Creatures and the cast

**P-01 (blocker) The cast reads as a lamp shop, not as creatures.**
- Problem: all 8 creatures are household light objects (candle, bulb, lantern, match, jar, paper lamp, crystal, cage).
  Their faces are two dots, a ring or a slot. Only Tuft (moss) is alive. The owner asked for a Pokemon or Digimon feel:
  a kid collects animals and beings, not objects.
- Why it matters: "I want that one" comes from a creature with a body language and a face that reacts. A roster of 30
  lamps will feel like 30 props with a dot face. This is the core of the owner's ask.
- Fix: (a) give every creature one **creature trait** from a shared list, drawn in the same budget: feet type (stubby,
  hopping pads, tiny legs), floating hands (already in CD r5), and a face light that can change shape for 3 states
  (idle dots, squint on a shot, wide on a win). That is 3 face-light shapes, not a drawn mouth, so CD r10 still holds.
  (b) Add 2 living kin to the 7 of DDC 7.3 so about half of the launch 12 are alive: **Glowbug** (light from a body,
  like a firefly or glow worm) and **Spore** (glowing cap fungus). Both are "how the light is made", not elements.
  (c) Target: at launch, 6 of 12 creatures alive (moss, glowbug, spore), 6 objects with creature traits.

**P-02 (blocker) The whole roster is one colour: pale cream.**
- Problem: body hexes in DDC 2 are all near `#efeede` (cream, glass, pale grey). Light hexes are near-white by rule.
  The factory four add pale mint, cream and rose. On the Lantern Book shelf and the hero row, 12 creatures will look
  like one colour in 12 shapes.
- Why it matters: kids pick a favourite by colour first, then shape. Collections that stick give each member a
  colour you can name ("the purple one").
- Fix: give each kin one **own pastel hue** for its glass and light, inside the existing rules (lightness 80 % or more
  for 7 : 1, 40 deg or more from hue 3 and hue 212): Wick amber (hue 40), Filament lemon (55), Moss green (110), Spore
  violet (275), Glowbug lime (80), Paper rose (330, saturation 25 % or less, near the red team hue), Prism cyan (180),
  Oil peach (30, saturation 25 % or less), Strike gold (48). Saturation 35 to 60 % where the hue allows. Check: a
  colour swatch strip of all creatures on the dev page; no two kin closer than 25 deg in hue unless one is at
  saturation 25 % or less.

**P-03 (major) Names are plain words; several are weak or confusing.**
- Problem: Taper (many kids do not know the word), Lug (means a heavy, clumsy person), Coop (a chicken house),
  Facet (a dictionary word with no character), Bulb (shares the start of a famous creature name, Q-1). Crinkle and
  Fizz are good: they sound like a sound and a character.
- Why it matters: names are what kids say out loud and trade with friends. Collection-game names are short,
  chantable and hint at both thing and personality.
- Fix: a **name test** in DDC 6.8, scored by a critic: 2 syllables or less; says out loud in one breath; hints the
  light AND a personality; not a plain dictionary noun unless it is also a sound (Fizz, Crinkle, Bonk). Examples to
  test (check each against the name check first): Taper -> Wickett, Bulb -> Bonkle or Glimbo, Lug -> Clank, Coop ->
  Rattle, Facet -> Glint, Tuft -> Mossy stays near Tuft (Tuft is fine). Change Bulb now and close Q-1: one less risk.

**P-04 (major) Four motion personalities for 30 creatures means 7 or 8 creatures move the same.**
- Problem: DDC 4.1 has Snap, Drift, Slab, Boing. At 12 creatures, 3 share each feel; at 30, 7 or 8.
- Why it matters: in the menu and the book, the idle and the win are where personality shows. Same motion on many
  creatures makes them feel like reskins.
- Fix: keep the 4 match personalities (they are tested and fair). Add one **idle quirk** per creature, menu and book
  only, one joke of 1.5 s or less every 6 to 10 s (Taper's flame sneezes, Bulb taps its own glass, Lug yawns its door
  open). Add the quirk id to the template (DDC 6.6). Budget: no new draw calls, motion layer only.

**P-05 (major) Knockouts repeat: most creatures tip on their side.**
- Problem: Taper lies on its side, Bulb lies on its side, Lug tips on its back, Facet tips over, Coop rolls on its side,
  Tuft's jar tips. Six of eight knockouts are "falls over".
- Why it matters: the knockout is the moment a kid sees most often from the rival. A funny and varied knockout is
  what kids copy and show friends.
- Fix: a **joke list** in motion.js with at most 2 creatures per joke shape: falls over, spins and sits dizzy, folds
  up flat, puffs out and sulks, hides inside itself (Lug shuts its door from inside), pops like a cork (Fizz), melts a
  little (Tuft moss droops over the jar). Rule in DDC 6.6: a new creature's knockout and win must differ in shape from
  every other creature of its kin and of its body class.

**P-06 (major) The creatures have no story a kid can read.**
- Problem: a creature has a name, a kin and one 12-word card line. There is no "who is this", no likes, no habit.
- Why it matters: kids attach to characters through tiny facts. A one-line bio per creature is cheap and gives every
  card something new to read.
- Fix: a **Book page** per creature with 3 short lines (8 words or less each), written to an original pattern, not a
  copy of any known entry style: "LIKES: ...", "HIDES FROM: ...", "HABIT: ..." (Lug: "LIKES: rainy nights", "HIDES
  FROM: wind", "HABIT: rattles when nervous"). Add `bio: [3 lines]` to the template. Show it on the card's back.

**P-07 (minor) Scary or unsafe notes for age 10+.**
- Problem: nothing is scary in the dark, good. Two small notes: Fizz "strikes itself on the floor" makes playing with
  matches look cool, and Fizz's head "goes to a grey puff" could read as a burnt head.
- Why it matters: parents of 10 year olds notice fire play. PEGI 7 is safe, but store reviews are not.
- Fix: keep Fizz, but its win becomes a spark "high five" between its two floating hands (no striking on a surface);
  its knockout puff is a pale smoke ring that floats up, and the head stays round and gold-grey, never black.

**P-08 (minor) The kin need a mark, but not an element icon.**
- Problem: kin "shows as a word and a glass tint, never as an element icon or badge" (DDC 7.3). With pale tints
  (P-02), the word is the only sign.
- Why it matters: kids sort and talk about groups ("I have all the Wick ones"). A mark helps sorting.
- Fix: one **shelf sign** per kin in the Lantern Book only: the kin's light source drawn as a small line picture on
  the shelf edge (a wick, a coil, a drop of oil, a spark, a sprig, a fold, a cut gem). Never on a card corner, never
  in the match, never in a circle badge. This avoids the type-icon look.

## Earn pace

**P-09 (major) The earn pace has a dead zone from day 2 to day 4.**
- Problem (pace model above): first 10 minutes: Bulb and Lug are free, the first win card, the beanie at 4 stars,
  mint at 9. Good. Day 1: Fizz (22 stars), maybe 2 rank cards. Then Taper needs 65 stars (day 2 or 3), Crinkle needs
  3 Daily Duel wins (day 3 at the earliest, day 5 to 6 at a 50 % win rate), Coop needs 10 wins with Lug (Lug is the only
  Oil creature, so day 2 to 3 if the kid plays only Lug), Tuft and Facet need secrets that the kid may never find.
  Road steps between 22 and 65 are a hat, a palette, a map: caps are 6 px on a lantern, so they feel like nothing.
- Why it matters: day 2 to 4 is where phone games lose most players. A kid needs a new thing every session.
- Fix: a **pace target** in DDC 7.5 with a unit test on the earn table: at least 1 new card in each of the first 5
  sessions of 10 minutes; a new creature at 10 minutes (one non-free starter earned by 1 win, for example Fizz at
  "first win"), at day 1, day 2, day 3, day 5 and day 7. Move Taper to 40 stars. Replace 2 hat steps of the road with
  creatures for the launch 12 (for example at 52 and 96 stars).

**P-10 (major) Secrets as the only way to Tuft and Facet: many kids will never get them.**
- Problem: Tuft needs one DEPOT secret; Facet needs 4 of the 6 secrets. Secrets have no hint in the game today.
- Why it matters: an unlit creature with a rule the kid cannot act on ("FIND A DEPOT SECRET") feels like a locked door
  with no key. Kids give up or look it up.
- Fix: (a) a secret creature always has a **hint ladder** on its unlit card: after 5 matches on that map, show a
  first hint line ("SOMETHING IN DEPOT LIKES BEING SHOT TWICE"); after 15, a second, clearer one. (b) Facet: 3 secrets,
  not 4. (c) At most 2 of the launch 12 creatures behind secrets.

**P-11 (major) "10 wins with an Oil creature" locks a kid onto one creature.**
- Problem: Coop needs 10 wins with Lug, since Lug is the only Oil creature. A kid who loves Bulb must stop playing it.
- Why it matters: forcing a pick the kid does not like feels like a chore, and it breaks "play the one you like".
- Fix: kin rules count **rounds won**, not match wins, and the target is 15 rounds (about 5 to 8 matches). Or the rule
  is "win with 3 different creatures" (rewards trying creatures, not grinding one). Never ask for wins with a kin that
  has only one owned creature.

**P-12 (minor) After the launch 12 there is a long empty tail.**
- Problem: a kid who plays daily finishes the 12 creatures in about 2 weeks. Then only moment cards remain (100 wins,
  30 dailies), with new creatures only by updates.
- Why it matters: a collection with no next goal stops being sticky.
- Fix: per-creature **mastery** (see P-14) gives 12 x 3 = 36 more card steps that need no new art. Glow-ups (P-13)
  add 12 more looks.

## Glow-up and cards

**P-13 (major) The glow-up is the strongest hook, and it is pushed out of Phase C.**
- Problem: DDC 7.9 plans the glow-up for Phase C-4, after 25 match wins with one creature. 25 wins is about 50
  matches with one creature (a week or more).
- Why it matters: "it changes into a cooler version" is the moment kids remember most in creature games. Without it,
  playing a favourite has no payoff.
- Fix: build one glow-up per starter in Phase C (one WP after T-206). First glow-up at **10 match wins** with that
  creature, a second glow-up look later (Phase C-4) at 40. Keep the rules (equal in play, IoU 0.90 or more, no white
  silhouette morph). Make the change visible at 40 px: a new light colour and one extra light detail (for example
  Taper's flame becomes a twin flame).

**P-14 (major) Card finish punishes the favourite creature.**
- Problem: finish shows how hard the rule is. So Bulb and Lug (free) get Plain creature cards forever, and Taper
  (65 stars) might be Gilt. A kid's favourite can have the "worst" card.
- Why it matters: kids read finish as "better". Showing the free starter as worse makes them like it less.
- Fix: every creature card starts Plain. Its finish rises with **wins with that creature**: Gilt at 10, Glow at 50.
  This is the same rule for all, earned, never random, and it replaces duplicates as the reason to keep playing one
  creature. Moment, daily and secret cards keep the finish-by-difficulty rule.

**P-15 (major) Road cards repeat creature cards.**
- Problem: DDC 7.8 has a creature card earned by the creature's rule, and a road card "for a Star Road step that gives
  a creature". Fizz at 22 stars gives two cards for one event.
- Why it matters: two reveals for one thing feel padded, and a kid will ask "why do I have Fizz twice?". The doc says
  duplicates do not exist.
- Fix: road cards only for road steps that give a map or a cap or tint group (for example "BEANIE" and "MINT" as one
  "FIRST STEPS" card). A road step that gives a creature gives only the creature card.

**P-16 (major) Two tabs show the same creatures twice.**
- Problem: the CREATURES tab shows each creature; the CARDS tab shows each creature card. A creature card "is" the
  creature.
- Why it matters: kids expect one place per creature. Two places split the "I have it" feeling and confuse.
- Fix: the creature card **is** the shelf entry. CREATURES tab: one card per creature on kin shelves (tap: turn, see
  bio, play the pose, equip). CARDS tab is renamed MOMENTS and holds moment, road, daily and secret cards.

**P-17 (major) The card reveal is too short for a new creature.**
- Problem: every card gets the same 1.2 s reveal on the Result screen, then "+2 MORE" as text.
- Why it matters: a new creature is the biggest moment in the game. 1.2 s and a text line for the rest wastes it.
  Moment cards can be quick; a new creature cannot.
- Fix: two reveal sizes. Moment cards: 1.2 s, as now. **Creature cards: 2.5 s or less**: the card glows, turns, the
  creature steps out of the card onto the Result stage and plays its win joke, then two buttons: PLAY NOW (equip and
  rematch) and BOOK. Tap still skips to the end state at any time. Show every new card in a row of small faces under
  the reveal, not as "+2 MORE" text. reduceFlashing rules stay.

**P-18 (major) No completion counter and no "next up" hint.**
- Problem: DDC 7.6 bans numbers in front of names (good, avoids the numbered-list look), but there is no total and no
  progress on unlit cards. The Result screen does not say what is close.
- Why it matters: "3 more for the full shelf" and "7 of 10" are what make kids play one more match.
- Fix: (a) per shelf, a light count: "WICK 2 / 3" and on the book title "LANTERN BOOK 9 / 34". (b) On every unlit card
  with a counted rule, a bar and count ("6 / 10 ROUNDS"). (c) On the Result screen, one line for the closest unearned
  card ("2 MORE WINS: COOP"). (d) A **full shelf** gives a shelf card (Glow finish). All pure data, no new art.

**P-19 (minor) The kid never meets creatures they do not own.**
- Problem: T-204 says `pickRandomPlayerCharacterKey` picks from the kindled roster. If the bot also only uses owned or
  starter creatures, the kid never sees what is out there.
- Why it matters: seeing a rival creature you do not have is the strongest "I want that one" moment.
- Fix: the bot picks from the **whole roster** (by bot rank: rank 1 to 2 starters, rank 3 and up any creature). The
  match intro shows "VS FACET". After a match against an unowned creature, its unlit card in the book says "MET" and
  shows its colour (not its full lit look).

**P-20 (minor) Card frame and words that sit close to known card games.**
- Problem: a 5 : 7 tall rounded card is the exact shape of the big trading card games. "Gilt" and "Glow" finish tiers
  next to a shimmer are close to holo tiers. The banned list (DDC 7.8) is good; the shape is the last link.
- Why it matters: originality (DDC P13) and how parents and stores see it.
- Fix: use a lantern-window shape: ratio 3 : 4 with an arched top (like a lantern door). It still fits the 48 px grid
  and makes the card ours at a glance.

**P-21 (minor) Words a 10 year old will not know.**
- Problem: kin, kindle, gilt, taper are rare words, more so for kids who are not native English speakers.
- Why it matters: a word the kid cannot read is a rule the kid cannot follow.
- Fix: keep the words in code and docs. In the UI: KIN -> FAMILY, KINDLED -> LIT, "KINDLE BY" -> "LIGHT IT UP:",
  GILT -> GOLD, GLOW stays, GLOW-UP stays. Add these to the copy lint as UI strings.

**P-22 (minor) Daily Duel still names the old fighters.**
- Problem: `src/config/progress.js:64` has `DAILY_HEROES = ["pudd", "chonk", "ninja", "vector"]` for the daily bot.
  The save migration (DDC 8.4) maps player fields only. After T-211 the old rigs leave the build.
- Why it matters: the daily rival would be an old fighter or break. The Daily Duel is also where kids meet rivals
  (P-19).
- Fix: T-204 maps `DAILY_HEROES` to creature ids (and later the whole launch roster); a unit test checks that every
  daily bot id is in `ROSTER`. Note: changing the list changes every past daily's seed result, so the list only grows
  at the end.
