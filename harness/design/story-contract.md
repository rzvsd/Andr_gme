# LIGHTS OUT! Story pilot: shared contract (T-480)

Plan (approved by Razvan 2026-12-27): Claude Doc https://claude.ai/artifact/JPHK1yh2GksjZtpz7P3DV7. Codex background:
`docs/lights-out/` (read only, an authoring snapshot; no game code loads it). Base branch `claude/project-thread-cjnfpp`.
The game of before (Classic) keeps its save `progress_v1`, which is only read. Darkness, the 3 s reload and the four match kinds stay.

## Who owns what
| Step | Thread | Owns |
|---|---|---|
| 0, 1A (T-480..T-482) | A | `src/story/`, `tests/storyLogic.test.js`, `harness/PRD.md`, `harness/TASKS.md`, this file |
| 1B (T-483..T-485) | B, branch `claude/project-thread-c2azru` | `src/hero/` (forms in `src/hero/dots/lightsout/`, `src/hero/haunt.js`), `tests/lightsOutHeroes.test.js` |
| 1C (T-486..T-488) | C, branch `claude/project-thread-ztd9y6` | `src/scenes/StoryIntroScene.js`, `StoryCardScene.js`, `FormScene.js`, `src/ui/story*.js`, `src/theme/storyTokens.js`, `story-lab.html`, `src/storyLab.js`, `tests/storyScreens.test.js` |
| 2 (T-489) | A | the only one to touch `src/main.js`, `src/core/nav.js`, menus (Home, hero pages, `GameOverScene.js`), `src/scenes/TowerScene.js`, `src/tower/towerWorld.js`, `scripts/design-lint.mjs` |

B and C finished before this file existed; their branches are merged as they are into the base branch.

## Hero looks (B)
- Look ids: `dot1 dot4 gulp1 gulp4 nap1 nap4`. `getMember(id)` / `getHeroDef(id)` draw them. Not in `ROSTER`.
- `FORMS`, `formLook(hero, form)` ("gulp", 4 -> "gulp4"), `baseOf(look)` ("gulp4" -> "gulp"), `formOf(look)`.
  Powers, tints, upgrades go by `baseOf`.
- Dark sign: `createHaunt()` per rival with `glow(charge)`, `hit()`, `still()`, `clear()`, `step(dt)` -> `{ eyes, grin }`
  or null, passed to `rig.setHaunt(face)`. `createStillWatch()` for the player standing 4 s.

## One ladder, one save (A, `src/story/`, since the second round of T-489)
Story and Classic are one game now (see "Joining, round 2"): levels 1-20 of the ladder tell the story, the ladder goes on
after it. There is no `story_v1` save and no story level type any more.
- `foes.js`: `STORY_LEVELS` 20, `CARD_LEVELS` [10, 20], `foesOf(n, ...)` (the rivals the story sets on a level, by look),
  `foeName(foe)` ("GULP", "COSMIC GULP", "???"). `levelFor(n).foes` holds them; `championsAt(level)` and
  `rivalCreatures(level, hero)` in `config/levels.js` read them. `shadow: true` (the second champion at 20): eyes only.
- `storyRules.js`, pure rules over the progress state (`config/progress.js`), whose field `story` is
  `{ intro, cards: [n], wins: { hero: n }, forms: { hero: 4 } }`: `formOpen`, `formInUse` (4 only while open), `heroForm`
  (the look a match draws), `formState`, `chooseForm`, `formBonus` -> `FORM4_BONUS` `{ hearts: 1, power: 1.2 }` or null,
  `recordStory` (called by `recordMatch`; its answer is `summary.story` `{ card, formOpened }`), `introSeen`.
- Form 4, Cosmic (since T-493, Razvan 2026-12-28 "Build the whole plan"): ready one chapter after the hero joined
  (`cosmicLevel`: Dot and Gulp 20, Nap 30, Bite 40, Clunk 50), then the player opens it on the form screen for Light
  (`cosmicPrice` 300, +60 a chapter; `openCosmic`; kept in `story.cosmic`). Both forms stay selectable. A save from before
  keeps what it had by the old rule (`FORM_WINS` = 8 levels won with the hero and level 10 or later): `cleanStory`.
- `config/formSource.js` is the plug of the form screen; `config/introGate.js` leads the first way into level 1 over the intro.

## Screens (C) as the joiner uses them
Scenes `story_intro` `{ next }`, `story_card` `{ level, next }`, `story_form` `{ hero, back, play }`;
`setFormSource({ read, choose })`; `afterWinLine(n)`, `memoryCard(n)`, `drawStoryLine(...)`. Details:
`harness/evidence/T-488/report.md`. The intro is C's film of 47 s (`ui/storyFilm.js`, `public/film/lights-out-intro.mp4`, joined
from 17cd4e8): a new player's first PLAY and WATCH INTRO in the book open it; the drawn 12 s intro stands in where no film plays.

## Defaults taken (Razvan can overrule)
- Levels 6, 13 and 17 have two robots (Classic): all wear the level's look (Gulp f1 or Nap f1).
- The shadow at 20 is the second of Classic's two champions, wearing Nap f1 and always in haunt mode.

## Joining (T-489), round 1 (970e1d6)
Branch `claude/project-thread-cjnfpp`; B (`c2azru` up to 9529bfb) and C (`ztd9y6` 5ebe68a) merged as they are. The story was
a mode of its own with the old game hidden. Still true of it: the eyes and grin (`options.haunt` in `towerWorld.js`: glow
before a shot, the grin of the rival that hit, the eyes after 4 s standing still, cleared each round and in replays) and the
scenes `story_intro` (now with the film), `story_card`, `story_form`.

## Joining, round 2: everything visible, tied to the story (Razvan, 2026-12-27 18:34 UTC)
Razvan: all that was hidden must be "vizibile dar integrate pe noul plan"; the old heroes and champions "vizibili, încuiați,
vin mai târziu" (card, 18:37 UTC), and come back later one by one with a creepy smile, weapons, traits and a story of their own
(later work). The rest of the table is how the thread read it.

| Part | How it stands now |
|---|---|
| Ladder and island map | Levels 1-20 are the story (Gulp 1-9, cosmic Gulp 10, Nap 11-19, cosmic Nap and the shadow 20). From 21 on the ladder goes on without end: rivals from the three, champions cosmic Gulp and cosmic Nap in turn |
| Heroes | Dot from the start, Gulp with level 10, Nap with level 20 (`hero/roster.js` JOINS). HEROES shows Clunk, Zip, Hoop, Nova and Ray as dark shapes, LATER; so do all eight champions in CHAMPIONS. None is played, met or dealt anywhere |
| Forms | FORMS beside UPGRADE in HEROES; a form that opens is a gift of the result (SEE IT) |
| Coins, stars, upgrades, weapons, toys, colours, designs, night lights, medals, records | As before, for the three |
| Star Road, daily gift, Daily Duel, weekly event, free duel | As before; rivals are only the three |
| Book | First page STORY: 20 clues, two memory cards to open again, WATCH INTRO, the three heroes, PLAY. Then HEROES, TROPHIES, RECORDS |
| Result | The clue of a won level under YOU WIN; the first win of 10 and 20 shows its memory card first |
| Challenge links | Carry the three heroes (`LINK_RULES` 8). A link of the game before opens Home with THIS LINK IS TOO OLD and PLAY |
| Words | ROBOT reads RIVAL (`config/rivalWord.js`), GULP SCORES, tips name the hero; rank pictures are dark faces, not robot heads. Home says LIGHTS OUT!; the store name, ABOUT and shared texts stay Blind Duel |
| Save | `progress_lights_out`, made once from `progress_v1` (`carryOver`): stars, coins, gifts, maps, records, settings and the looks of the three heroes stay; every upgrade and weapon level starts anew and all coins spent on them come back; the ladder starts at level 1. `progress_v1` is only read, also by START OVER |

`src/config/edition.js` `LIGHTS_OUT` is the one switch: true in the app, false under vitest, where it is the game of before with
its own cast and save. `GAME=lights-out npm test` runs the Classic tests on the new game; what fails there names the old cast.

## In the dark (after the first check of the verifier)
- A rival's body shows only in a light: a lit place, a shot's flash, a flare, a hit, a knockout, or close to the player as
  before. In the dark three moments draw its face alone, larger (`HAUNT.size`, Nap `haunt.size`): eyes and grin for as long as it
  aims, the grin after it hit the player (once the flash is gone), two eyes when the player stands still.
- While the face shows there is no health bar, dust, charge light or "!". Sounds and their ripples stay.
- The shadow of level 20 is a black shape with eyes wherever light falls on it, in the match, the knockout and the replay.
- Dot, Gulp and Nap have the same hearts (`tierHearts` 0); form 4 gives one more.
- Champions of levels 1-20 never wait for upgrades (`championShort`), and a loss takes one of their hearts (`easedLevel`).
- Levels 19 and 20 are softer on the first try (`STORY_SOFT`): a heart less, at 20 the shadow's, and a little less power at 19.
- After a lost level the key beside TRY AGAIN is UPGRADE when the coins can pay a step (`upgradeAfterLoss`), else CHALLENGE.
- LIGHT RACE: after 60 s of a round the light moves no more, and a robot that goes round in one corner while the light or the star
  is elsewhere takes another way (both editions). Before, a few rounds in a hundred had no end.

## Checks of round 2 (builder)
- `npm test` (the game of before), `npm run build`, `node scripts/design-lint.mjs` (0 findings) pass.
- `tests/storyLogic.test.js` (levels, cast, wins, forms, save, intro gate, links) and `tests/storyEdition.test.js` (Home, hall,
  STORY, result, the menu tree) run on the new game.
- `npx vite-node scripts/check-lessons.mjs -- levels 1 20` on the new game: standing still wins 0%, bouncing 7% on levels 1-10
  and 23% on 11-20, a moving automatic child wins 97% and 88%; levels 10 and 20 can be won (3 of 3, 2 of 3).
- With nothing ever upgraded (`... levels 1 20 3 gulp bare`): standing still Gulp wins 0 of 60 matches and Nap 1 of 66 on 1-20.
  A moving child wins level 10 6 of 6; level 19 on the first try 8 of 18 (Dot), 5 of 9 (Gulp), 7 of 18 (Nap), and 8 of 9 after a
  loss; level 20 5 of 12 (Dot), 3 of 6 (Gulp and Nap), and 6 of 6 after a loss.
- A hero dressed by the player in both forms (found by the review of PR 35: the result after level 10 stopped): `tests/storyEdition.test.js`,
  and the result of level 10 in Chromium. The film goes on after 7.5 s in the background with no frame drawn there.
- LIGHT RACE and STAR HUNT: 216 matches on levels 2-56 found one round without an end (level 26), fixed after it; then none in 168
  matches on levels 4, 26, 28 and 34.
- Matches 1, 10, 12, 15, 20 counted tick by tick in Chromium: no body drawn in the dark during a moment.
- 844x390 in Chromium, no page errors: every page of the menu as a new player, at level 8 and at level 24; matches 8, 10, 20,
  21, 23, 24, 30; results, both memory cards, the event, an old save, a new link and an old one.
- The film from Home as a new player: PLAY (touch), all 47 s with sound, then level 1 by itself with the music of the match;
  SKIP; the second PLAY goes straight to the match; WATCH INTRO and Back; reduced motion (stills); the file refused (drawn intro).

## Open (for the verifier)
- A whole run 1 to 20 by hand; a real phone.
- Nobody has listened to the film's sound; the film on Android's WebView, Safari and Firefox.

## Team, Light and relics (T-493)

- A hero of the team is never the enemy, anywhere: `src/story/team.js` `facing()` puts a dark copy ("DARK NAP") in its place.
  Only the picture and the words change, never the strength or a link.
- Coins are called Light in this game (`src/config/moneyWord.js` MONEY); the save key stays `coins`, with the same numbers.
- Relics (`src/story/relics.js`, `src/tower/relicPowers.js`): a boss gives one, slots at 20, 40 and 60, chosen in the Workshop.
  Built: Dream Jar 20, Brass Latch 30, Ember Heart 40. All three help only a player who moves. To add one: `built: true`,
  its power in relicPowers.js, its letter for links, a glyph and words.
