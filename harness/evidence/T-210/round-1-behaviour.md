# T-210 round 1: behaviour review

Reviewer: behaviour. Branch claude/festive-wiles-c20464, HEAD c356933 plus the working copy of the T-210 files.
I did not build this. I changed no project file.

## Result
- pass: yes (0 blockers, 0 majors, 3 minors)
- score: 4.7 / 5

## What I ran
| Check | Result |
|---|---|
| `npx vitest run` (full suite) | 23 files, 651 tests pass |
| `vite build` into a scratch folder (dist/ not touched) | built, exit 0, chunk size warning only |
| Data probe (a temporary vitest file, deleted after the run) | see "Data paths" |
| Headless Chrome on 127.0.0.1:5187 with a scripted 60 Hz clock (script and pictures in the scratchpad, not here) | 0 console errors over all steps |

No folder `harness/research/` exists in this checkout, so there are no audit actions to replay. I checked the
actions that touch the roster instead: Locker, Home, match, result, save load, bot pick, cards.

## Data paths (probe)
- Fresh save: kindled = bonkle, lug. Equip Glint on a fresh save: refused, Bonkle stays.
- Each new rule kindles exactly its creature: depot egg gives Tuft (and its card at once, in `newCards`); 3 daily
  wins give Poff; wins with 3 creatures give Glint; 80 stars give Dottle.
- Load failure paths: `null`, a string, a number, an array: all give a clean fresh state, no throw.
- Version 1 save with 100 stars and a DEPOT egg: Taper, Fizz, Tuft, Dottle unlocked, their cards given, not as new.
- Version 2 save that passed 80 stars before this build: Dottle is wearable at once (`isUnlocked` follows
  `kindled`); the next match result lists it as unlocked and gives its card. Nothing lost.
- Bot pick: ranks 0 and 1 give only starters; ranks 2 to 5 give all 8; never the player's own creature (800 picks
  per rank).
- Road at 70 stars: next step is Dottle at 80 (it was hidden while Dottle had no def).
- Cards: 8 creature cards, all ready, each with its rule line ("FIND A SECRET IN DEPOT", "REACH 80 STARS",
  "WIN 3 DAILY DUELS", "WIN WITH 3 CREATURES"). No shelf card: every kin has one creature, so no one-creature family card.
- Every creature resolves shot, hit, land and knockout to an existing `voice_` preset (20 presets). Every tell mark,
  win, knockout and quirk name resolves. `getHeroDef` gives each new id, a look id ("dottle~tophat~coral") and an
  unknown id (Bonkle).

## Runtime (headless Chrome, 844 x 390)
- Locker, fresh save: one page holds all 8. Tap on Glint: preview only, equipped stays Bonkle.
- Locker, all 8 earned: picking Tuft, Dottle, Poff, Glint each equips it, the hero layer draws it, the save keeps it.
- Home with Glint equipped: the layer draws Glint.
- One match per new creature as the player (WAREHOUSE, bot rank 3): reaches play, 900 ticks, player def is the
  equipped creature; bots seen: Lug, Fizz, Tuft.
- Result screen, win with Poff and loss with Dottle: one actor, the right creature, knockout pose drawn.
- A full real match, Glint against a rank 5 bot on TOWER: ends on the result screen after 243 s of game time; the
  save counts the match.
- Console errors and warnings over the whole run: none.

## Findings

### minor 1: three landing sounds are shared by two creatures each
- where: `src/hero/lantern/creatures.js` (tuft `sounds.land` "tap", dottle "click", glint "thud"; the same as Taper,
  Fizz and Lug after this WP).
- what: in a dark match the landing sound is a tell. When Glint meets Lug, Tuft meets Taper, or Dottle meets Fizz,
  both land with the same sound, so the ear cannot tell which one landed. The shots are all different (tested), so
  this is a small loss only. DDC 6.1 to 6.4 name the starter sounds; it has no rule for the new four.
- fix: give the three new creatures their own land presets (for example a soft moss "pat" for Tuft, a lighter
  "tick" for Dottle, a glassy "clink" for Glint), or accept it and write the choice into DDC 6.5. If changed, extend
  the audioMusic case: no two creatures share a land preset.

### minor 2 (pre-existing, handoff): a save can wear a creature it has not earned
- where: `src/config/progress.js:204` (not owned by T-210).
- what: `normalizeProgress` keeps `equipped.hero` when the id is in ROSTER; it does not check `isUnlocked`. A hand
  edited save or a save from a newer build with `equipped.hero: "glint"` loads with Glint worn on a fresh save. Before
  T-210 the same save drew Bonkle (Glint had no def); now Glint is drawn and its wins count. Only reachable by editing
  storage.
- fix (for the owner of progress.js): keep the hero only when `isUnlocked(state, "hero", hero)` after the state is
  built, else the base hero.

### minor 3 (handoff, text only): Glint knockout differs from DDC 6.5
- where: DDC 6.5 table, Glint row; `src/hero/lantern/motion.js` `shardPop`.
- what: DDC says "tips over (falls over)". The build pops the shard off instead (shape "pops"), because class A Taper
  already owns "falls over" and `jokeShapeProblems` forbids it. The behaviour is right; the doc is stale.
- fix: the doc owner changes the Glint knockout cell to "the shard pops off and sticks in the floor; the line blinks
  (pops)". The builder notes already list this.

## Note on my own run
The data probe was one temporary test file in the repo root (`.t210b1-probe.test.js`). It lived for about one second and
I deleted it at once. The other WP's test run could only have seen it in that second.
