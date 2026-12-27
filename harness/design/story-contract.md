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
- Form 4: `FORM_WINS` = 8 levels won with the hero AND a beaten champion (level 10 or later, by any hero).
- `config/formSource.js` is the plug of the form screen; `config/introGate.js` leads the first way into level 1 over the intro.

## Screens (C) as the joiner uses them
Scenes `story_intro` `{ next }`, `story_card` `{ level, next }`, `story_form` `{ hero, back, play }`;
`setFormSource({ read, choose })`; `afterWinLine(n)`, `memoryCard(n)`, `drawStoryLine(...)`. Details:
`harness/evidence/T-488/report.md`. The intro is being lengthened by C (Razvan, 2026-12-27): it stays one scene, easy to swap.

## Defaults taken (Razvan can overrule)
- "A beaten champion" for form 4 = any champion level won on this phone (not per hero), so Gulp can open form 4 by replays.
- Levels 6, 13 and 17 have two robots (Classic): all wear the level's look (Gulp f1 or Nap f1).
- The shadow at 20 is the second of Classic's two champions, wearing Nap f1 and always in haunt mode.

## Joining (T-489), round 1 (970e1d6)
Branch `claude/project-thread-cjnfpp`; B (`c2azru` up to 9529bfb) and C (`ztd9y6` 5ebe68a) merged as they are. The story was
a mode of its own with the old game hidden. Still true of it: the eyes and grin (`options.haunt` in `towerWorld.js`: glow
before a shot, the grin of the rival that hit, the eyes after 4 s standing still, cleared each round and in replays) and the
scenes `story_intro` (one scene, swap it for the new trailer), `story_card`, `story_form`.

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
| Words | ROBOT reads RIVAL (`config/rivalWord.js`); rank pictures are dark faces, not robot heads |
| Save | `progress_lights_out`, made once from `progress_v1` (`carryOver`): stars, coins, gifts, maps, records, settings and the three heroes' upgrades stay, coins spent on the other heroes come back, the ladder starts at level 1. `progress_v1` is only read, also by START OVER |

`src/config/edition.js` `LIGHTS_OUT` is the one switch: true in the app, false under vitest, where it is the game of before with
its own cast and save. `GAME=lights-out npm test` runs the Classic tests on the new game; what fails there names the old cast.

## Checks of round 2 (builder)
- `npm test` (the game of before), `npm run build`, `node scripts/design-lint.mjs` (0 findings) pass.
- `tests/storyLogic.test.js` (levels, cast, wins, forms, save, intro gate, links) and `tests/storyEdition.test.js` (Home, hall,
  STORY, result, the menu tree) run on the new game.
- `npx vite-node scripts/check-lessons.mjs -- levels 1 20` on the new game: standing still wins 0%, bouncing 7% on levels 1-10
  and 23% on 11-20, a moving automatic child wins 97% and 88%; levels 10 and 20 can be won (3 of 3, 2 of 3).
- 844x390 in Chromium, no page errors: every page of the menu as a new player, at level 8 and at level 24; matches 8, 10, 20,
  21, 23, 24, 30; results, both memory cards, the event, an old save, a new link and an old one.

## Open (for the verifier)
- A whole run 1 to 20 by hand; the three dark moments with the rival on screen; a real phone.
- The new intro of thread C.
