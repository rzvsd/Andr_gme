# LIGHTS OUT! Story pilot: shared contract (T-480)

Plan (approved by Razvan 2026-12-27): Claude Doc https://claude.ai/artifact/JPHK1yh2GksjZtpz7P3DV7. Codex background:
`docs/lights-out/` (read only, an authoring snapshot; no game code loads it). Base branch `claude/project-thread-cjnfpp`.
Classic (today's game) and its save `progress_v1` stay as they are. Darkness, the 3 s reload and the four match kinds stay.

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

## Story logic (A, `src/story/index.js`)
Save `story_v1` (own key): `{ version, introSeen, won: [n], losses: { n: count }, cards: [n], team: [hero], hero, heroes: { id: { wins, form } } }`.
- `loadStory()`, `saveStory(s)` (returns the normalized state), `storySaved()`, `emptyStory()`, `normalizeStory(raw)`.
- `storyLevel(n, ease)` -> `{ n, level (Classic level n, eased), map, goal, champion, foes: [{ look, shadow? }], joins, card }`.
  Level n of the story is Classic level n (same map, goal, rivals' power and hearts). `foes[i]` dresses rival i.
  `shadow: true` (the second champion at 20): the match keeps it in the dark, eyes only.
- `storyLevelFor(s, n)` (eased by the story's own losses), `nextStoryLevel(s)`, `storyOpen(s, n)`, `storyDone(s)`.
- `recordStoryMatch(s, n, { won, hero })` -> `{ state, first, joined, card, formOpened }`. `hero` is a base id.
  First win of 10: Gulp joins, card 10. First win of 20: Nap joins, card 20. A card shows until `cardSeen(s, n)`.
- `introSeen(s)`, `pickHero(s, hero)`.
- Form 4 rule: `FORM_WINS` = 8 story wins with the hero AND any story champion beaten (10 or 20). `formOpen`,
  `formInUse` (4 only while open), `heroLook(s, hero)` (the look the match draws), `formState(s, hero)` (what
  `FormScene` `setFormSource().read` returns), `chooseForm(s, hero, form)`, `formBonus(s, hero)` -> `FORM4_BONUS`
  `{ hearts: 1, power: 1.2 }` or null.
- All rules are pure (state in, new state out); only `loadStory`/`saveStory` touch storage.

## Screens (C) as the joiner uses them
Scenes `story_intro` `{ next }`, `story_card` `{ level, next }`, `story_form` `{ hero, back, play }`;
`setFormSource({ read, choose })`; `afterWinLine(n)`, `memoryCard(n)`, `drawStoryLine(...)`. Details:
`harness/evidence/T-488/report.md`. The intro is being lengthened by C (Razvan, 2026-12-27): it stays one scene, easy to swap.

## Defaults taken (Razvan can overrule)
- "A beaten champion" for form 4 = any story champion level won on this phone (not per hero), so Gulp can open form 4 by replays.
- Levels 6, 13 and 17 have two robots (Classic): all wear the level's look (Gulp f1 or Nap f1).
- The shadow at 20 is the second of Classic's two champions, wearing Nap f1 and always in haunt mode.

## Joining (T-489), as built
Branch `claude/project-thread-cjnfpp`. B (`c2azru` up to 9529bfb) and C (`ztd9y6` 5ebe68a) merged as they are.

## What is wired
- Story logic (`src/story/`) -> match: `versus { story: n }` plays Classic level n with the story's rivals (`foes` looks),
  the story hero in its form (`heroLook`), form 4's bonus (+1 heart, power x1.2), and writes only `story_v1`.
- Eyes and grin (B): `options.haunt` in `towerWorld.js`: glow before a shot, the grin of the robot that hit, the eyes
  after 4 s standing still; rivals in haunt mode never show the dim "eyes when near" body; the shadow of level 20 shows
  eyes only; cleared each round and in replays. The score pill names the rival (GULP, NAP).
- Screens (C): `story_intro` (one scene, swap it for the new trailer), `story_card`, `story_form` with
  `setFormSource(storyFormSource)`. New: `StoryScene` (`story`, the 20 levels, team, FORMS, PLAY) and
  `StoryResultScene` (`story_result`: the line after a win, the card on the first win of 10 and 20, FORMS when form 4 opens).
- Story edition (Razvan 2026-12-27: only the new heroes, the old game to the archive): `src/config/edition.js`
  `storyOnly` true in the app, false under vitest (Classic's tests keep running). Home: PLAY (intro first time, then the
  next story level), MAP -> story page, HEROES and the name -> forms, Settings. REPLAY TUTORIAL plays the intro;
  RESET PROGRESS starts the story over (Classic's save untouched).

## Hidden in the story edition (code and saves kept, `storyOnly = false` brings all back)
Classic level ladder and island map, old heroes' hall and workshop (upgrades for coins), old champions, stars and coins
in the top bar, Star Road and TODAY card, daily gift and bubble, Daily Duel, weekly event, Lantern Book, free duel,
challenge links (a link is read and dropped), Classic Result screen, the Story door (PLAY is the story now).

## Checks
- `npm test`: 69 files, 2237 tests pass (new: `tests/storyLogic.test.js` 16, `tests/storyEdition.test.js` 7).
- `npm run build`: passes. `node scripts/design-lint.mjs`: 0 findings (story scenes added to its list).
- Browser 844x390 (SwiftShader): `run/1-home.jpg`, `2-story.jpg`, `3-intro.jpg`, `4-match.jpg`, `5-result.jpg`,
  `haunt-still-*.jpg` (the still moment fires; the rival was off camera). No page errors.

## Open (for step 3, the verifier)
- Frame-by-frame look at the three moments with the rival on screen; the shadow at 20; level 6 ROBOT RUSH looks.
- A whole run 1 -> 20 by hand or sim; whether 10 and 20 can be won without Classic's upgrades (story uses the hero's
  Classic upgrades if the phone has any, else none).
- Tips and eggs found in a story match still go to Classic's save (harmless); play counts send the level number as before.
