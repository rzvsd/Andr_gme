# T-210 round 2: behaviour review

Reviewer: behaviour. Branch claude/festive-wiles-c20464, HEAD c356933 plus the working copy of the T-210 files
(try 2 of the fixer). I did not build this. I changed no project file.

## Result
- pass: yes (0 blockers, 0 majors, 2 minors)
- score: 4.7 / 5

## What I ran
| Check | Result |
|---|---|
| `npx vitest run` (full suite) | 23 files, 654 tests pass |
| `vite build` into a scratch folder (dist/ not touched) | built, exit 0, chunk size warning only |
| Headless Chrome, vite on 127.0.0.1:5187 (the T-210 vite.mjs, no watcher), scripted 60 Hz clock; script and pictures in the scratchpad | see below; server stopped by PID after the run |

No folder `harness/research/` exists in this checkout, so there are no audit actions to replay. I checked the
actions that touch the roster: Locker, Home, match, result, save load, bot pick, cards.

## Runtime (844 x 390, DPR 2)
- Fresh save, Locker: one page holds all 8 (taper, bonkle, lug, fizz, tuft, dottle, poff, glint). Names: TUFT,
  LUMBIT, POFF, GLINT. Tap on Glint and on Lumbit: preview only, the save keeps Bonkle. Kindled: bonkle, lug.
- Earn rules, each kindles exactly its creature: DEPOT egg gives Tuft (a TOWER egg gives none); 79 stars none,
  80 stars Lumbit; 2 daily wins none, 3 give Poff; wins with 2 creatures none, with 3 give Glint.
- Broken saves: bad JSON, `null`, an array, an unknown hero id: all load as a clean save with Bonkle. The only console
  output of the whole run is the expected storage warning for the bad JSON.
- One full match per new creature as the player, bot rank 5 on DEPOT, to the result screen: Tuft (bot Bonkle),
  Lumbit (bot Taper), Poff (bot Glint), Glint (bot Lumbit). Each reaches `game_over` with the right player key; the
  save adds 1 match and 1 win to that creature in `heroWins`. Landing voices heard: the def ids of both fighters.
  The bot pool at rank 5 gives new creatures (Glint, Lumbit seen as bots).
- Home with each new creature equipped, 1,200 ticks drawn in parts: the layer draws it; no errors, no "[HeroLayer]
  render failed".
- Cards data: 8 creature cards, all ready; titles TUFT, LUMBIT, POFF, GLINT; rule lines "FIND A SECRET IN DEPOT",
  "REACH 80 STARS", "WIN 3 DAILY DUELS", "WIN WITH 3 CREATURES".
- Console errors and exceptions over the whole run: none (apart from the expected bad JSON warning).

## Round 1 findings, checked again
| Round 1 | Now |
|---|---|
| minor 1: three land sounds shared | fixed: Tuft `pat`, Lumbit `tick`, Glint `clink`; the audio test now fails if two creatures share a land preset or a land equals a shot |
| minor 2: unearned hero kept from a save (progress.js) | still open, handoff (fixer note 8) |
| minor 3: Glint knockout text in DDC | handoff (fixer note 3) |

## Findings

### minor 1: hit and knockout voices are shared between creatures
- where: `src/hero/lantern/creatures.js:308` (Lumbit) and `:352` (Poff); also `:308` ko `buzz` (Bonkle hit and ko)
  and `:352` ko `hiss` (Taper ko).
- what: Lumbit and Poff both use `squeak` for a hit. A-12 says the creature voice after the shared blow tells who was
  hit. When Lumbit meets Poff (possible from bot rank 2), a hit on either sounds the same. Lumbit's knockout sounds like
  Bonkle's, Poff's like Taper's. The blow still makes every hit clear, and DDC 6.7 lists a small preset set with no
  rule against sharing, so this is a small loss only.
- fix: give Poff its own hit preset (for example a soft "pfft" noise burst) and, if wanted, extend the audioMusic case
  to: no two creatures share a hit preset. Or accept it and write the choice into DDC 6.5.

### minor 2 (pre-existing, handoff): a save can wear a creature it has not earned
- where: `src/config/progress.js:204` (not owned by T-210).
- what: checked again in the browser. A save with `equipped.hero: "glint"` and nothing earned loads with Glint worn
  (`isUnlocked` is false). Only a hand edit or a newer build's save gets there.
- fix (owner of progress.js): keep the hero only when `isUnlocked(state, "hero", hero)` after the state is built, else
  the base hero. Same edit as fixer note 8.

## Not a finding
- The originality countersign boxes in `try-2-originality-critic.md` are for the rubric reviewer. I did not tick them.
- `tick` has the highest sample peak of the voices (0.7 against 0.29 to 0.52), but its loudness (-19.2 dB) is inside
  the 3 dB window of the other voices. It is 25 ms long.
