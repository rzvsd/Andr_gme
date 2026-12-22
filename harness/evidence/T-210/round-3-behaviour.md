# T-210 round 3: behaviour review

Reviewer: behaviour. Branch claude/festive-wiles-c20464, HEAD c356933 plus the working copy of the T-210 files
(try 3 of the fixer). I did not build this. I changed no project file. Scripts and pictures are in the scratchpad.

## Result
- pass: yes (0 blockers, 0 majors, 3 minors)
- score: 4.7 / 5

## What I ran
| Check | Result |
|---|---|
| `npx vitest run` (full suite) | 23 files, 669 tests pass |
| `vite build` into a scratch folder (dist/ not touched) | built, exit 0, chunk size warning only |
| Headless Chrome, own vite config on 127.0.0.1 (a free port, not 5187, so no clash with other reviewers), no watcher, scripted 60 Hz clock | see below; server stopped at the end, port free |

No folder `harness/research/` exists in this checkout, so there are no audit actions to replay. I checked the
actions that touch the roster: Locker, Home, match, result, save load, bot pick, earn rules, cards.

## Runtime (844 x 390, DPR 2)
- Roster: 8 rows, all `ready`. Names TAPER, BONKLE, LUG, FIZZ, TUFT, LUMBIT, POFF, GLINT. Every creature has a
  shot, hit, land and ko voice, and every preset name is in `SFX` (no missing sound).
- Earn rules, through a real save and `loadProgress`: an egg of TOWER gives none, `depot.chicken` gives Tuft; 79 stars
  no Lumbit, 80 stars Lumbit; 2 daily wins none, 3 give Poff; wins with 2 creatures none, with 3 give Glint (also when
  the 3 are new creatures). Each kindles only its own creature (79 and 80 stars also give Taper, by its 40 star rule).
- `recordMatch` with a win for each new creature: `heroWins` gets 1 for each. No errors.
- Broken saves: bad JSON, `null`, an array, an unknown hero id: each loads as a clean save with Bonkle. The only
  console output of the whole run is the expected storage warning for the bad JSON.
- Locker, fresh save: tap on Glint, Lumbit, Tuft, Poff gives a preview only; the save keeps Bonkle. With all four
  earned, a tap equips each one and the save follows. The hero page holds all 8 on one page, nothing over DONE.
- Bot pick, 400 draws at rank 5: every creature but the player's own (Tuft 66, Lumbit 64, Poff 56, Glint 53 among
  them). Rank 0: starters only.
- One full match per new creature as the player, bot rank 5, to the result screen: Tuft (bot Lug), Lumbit (bot Taper),
  Poff (bot Glint), Glint (bot Lug). Each reaches `game_over`; the world draws the right player def; the save adds 1
  match. Voices heard on the player's hit and knockout: Tuft `squelch` and `rustle`, Lumbit `squeak` and `buzz`, Poff
  `pfft` and `hiss`, Glint `ring`. Bot landing voices match the bot (Lug `thud`, Taper `tap`, Glint `clink`).
- Home with each new creature worn, 20 drawn seconds each: stays on the menu, no errors.
- Console errors and exceptions over the whole run: none (apart from the expected bad JSON warning).

## Round 2 findings, checked again
| Round 2 | Now |
|---|---|
| minor 1: hit voices shared (Lumbit and Poff `squeak`) | fixed: Poff hit is `pfft`; heard in the match; the audio test fails if two creatures share a hit |
| minor 1, second part: knockout voices shared | still open, deferred by the fixer with a reason (minor 1 below) |
| minor 2: unearned hero kept from a save (progress.js) | still open, handoff (minor 3 below) |

## Findings

### minor 1: two knockout voices are shared
- where: `src/hero/lantern/creatures.js` sounds of `dottle` (ko `buzz`) and `poff` (ko `hiss`).
- what: Lumbit's knockout is Bonkle's hit and knockout voice; Poff's knockout is Taper's. The shared `kill` blow plays
  first and the round ends, so who fell is still clear in play. The fixer deferred it and asks for a line in DDC 6.5.
- fix: accept it and write the choice in DDC 6.5 (docs handoff 1 of try-3-fixer-notes.md), or give both their own ko
  preset later.

### minor 2: a landing voice equals another creature's hit voice
- where: `src/hero/lantern/creatures.js`, Poff `land: "squelch"` and Tuft `hit: "squelch"`.
- what: in a Tuft and Poff match, each Poff landing plays the same voice as a hit on Tuft, only without the blow
  before it. The blow keeps a real hit clear, so this is small. (Bonkle land `bong` = Lug hit is older, from T-206.)
  The audio tests check land against shot and hit against hit, not land against hit.
- fix: give Poff a landing of its own (for example a softer, shorter squelch preset), and extend the audioMusic case
  "a landing never sounds like a shot" to "never like a shot or a hit".

### minor 3 (pre-existing, handoff): a save can wear a creature it has not earned
- where: `src/config/progress.js:204` (not owned by T-210).
- what: checked again in the browser: a save with `equipped.hero: "glint"` and nothing earned loads with Glint worn
  (`isUnlocked` is false). Only a hand edit or a newer build's save gets there.
- fix (owner of progress.js): after the state is built, keep the hero only when `isUnlocked(state, "hero", hero)`,
  else the base hero. Same edit as fixer note 8 of try 2.

## Not a T-210 finding
- My first match script asked for map "depot"; the map id is `warehouse` (name DEPOT), so the match fell back to
  TOWER. That is my input, not a defect. Tuft's rule reads the egg prefix `depot.`, which `EGG_PREFIX` gives the
  `warehouse` map, so Tuft can be earned in play.
- The result screen showed "REMATCH VS ROOKIE" after a match that the payload forced to rank 5. The save's rank was 0,
  so the label is right for the next match. GameOverScene.js is T-214's file in this wave.
