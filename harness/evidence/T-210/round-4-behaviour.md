# T-210 round 4: behaviour review

Reviewer: behaviour. Branch claude/festive-wiles-c20464, HEAD c356933 plus the working copy of the T-210 files
(try 4 of the fixer). I did not build this. I changed no project file. My scripts are in the scratchpad. I saved no
picture, because no picture proves a finding.

## Result
- pass: yes (0 blockers, 0 majors, 4 minors)
- score: 4.7 / 5

## What I ran
| Check | Result |
|---|---|
| `npx vitest run` (full suite) | 23 files, 685 tests pass, exit 0 |
| `npx vitest run` on the 3 owned test files, verbose | 121 tests pass; one case over 1 s (minor 1) |
| `node harness/evidence/T-210/check.mjs` | 0 failed: 8 keys, 8 tell marks, 8 shot voices, a sound for every preset |
| Headless Chrome, own vite config on 127.0.0.1 (port 5197, not 5187 or 5188), no watcher, scripted 60 Hz clock | see below; server and Chrome stopped by the script |
| Privacy scan of this folder (user name, home and temp paths, local IPs) | no hit in any log, script or picture name; the only text hits are review files that name the words of a scan |

No folder `harness/research/` exists in this checkout, so there are no audit actions to replay. Try 4 changed only
sound names, four presets, one lump colour and tests. I checked the paths those touch: the match voices through the
real `AudioManager`, and the earn, Locker and save paths through the suite.

## Runtime: real match voices (844 x 390)
I wrapped `game.audioManager.play` to log each creature voice and whether it played (`play` returns false and stays
silent when a preset is missing or throws). Bot rank 5, map tower, the player stands still.

| Player, bot | Voices heard (count) | Failed plays |
|---|---|---|
| Lug, Poff | Poff shot `pop` 8, Poff land `bloop` 86, Lug hit `donk` 6, Lug ko `creak` 3; reached the result screen, the save counts 1 match | none |
| Poff, Lug | Lug shot `clank` 3, Lug land `thud` 97, Poff hit `pfft` 2, Poff ko `wheeze` 1 | none |
| Lumbit, Tuft | Tuft land `pat` 101, Tuft shot `rustle` 6, Lumbit hit `squeak` 4, Lumbit ko `wilt` 2 | none |

All four new presets of try 4 (`bloop`, `donk`, `wilt`, `wheeze`) play in a real match. Console errors and
exceptions over the run: none. Two matches did not end inside my 300 s cap; the bot was still winning rounds, so that
is the cap of my script, not a stall (round 3 ran each new creature to the result screen).

## Round 3 findings, checked again
| Round 3 | Now |
|---|---|
| minor 1: two knockout voices shared (Lumbit `buzz`, Poff `hiss`) | fixed: `wilt` and `wheeze`, heard in the match; the audio test fails if two creatures share a knockout |
| minor 2: Poff landing equals Tuft hit (`squelch`) | fixed: Poff land `bloop`; the landing case now also fails on any creature's hit |
| minor 3: a save can wear a creature it has not earned (progress.js) | still open, handoff (minor 4 below) |

## Findings

### minor 1: a CREATURES loop case is over the 1 s budget
- where: `tests/versusHeroLayer.test.js:1505`, "plays the idle quirk in the menu only: 1.5 s or less, every 6 to 10 s,
  the same for a seed".
- what: the case loops over all 8 creatures (3 runs of 40 s each). Alone it takes 1.18 s; in the full suite 2.4 s.
  The fixer split two loops into `it.each` in try 4, but not this one. "never flashes a light more than 3 times in a
  second" (2.5 s in the full suite) is the same shape, if it lives in an owned file.
- fix: make it `it.each(CREATURES)("plays the idle quirk of $id in the menu only ...", (def) => { ... })`, as done for
  the two cases in try 4.

### minor 2: Fizz's knockout is Taper's shot voice (pre-existing)
- where: `src/hero/lantern/creatures.js:207`, Fizz `ko: "puff"`; Taper `shot: "puff"` (line 73). Same at HEAD (T-206).
- what: in a Taper and Fizz match, Fizz's knockout voice is the sound of a Taper shot. The kill blow plays first and
  the round ends, so it is clear in play. The new audio cases check land against shot and hit, and ko against ko, but
  not ko against another creature's shot.
- fix: give Fizz a knockout preset of its own (or reuse one no creature shoots with), and extend the audio case
  "no two creatures share a knockout sound" to "and no knockout is another creature's shot".

### minor 3: evidence pictures over the budget (22 PNG files, budget about 15)
- where: `harness/evidence/T-210/*.png`. Try 4 added `try-4-verify-dev-page.png` and
  `try-4-verify-moments-large-lit.png`. `dev-page.png` and `try-1-verify-dev-page.png` are the same size and so are
  `moments-large-lit.png` and `try-1-verify-moments-large-lit.png` (second copies).
- fix: before the commit, drop the superseded verify pictures of tries 1 to 3 and the second copies, as in
  try-4-fixer-notes.md handoff 4. Deleting files is the orchestrator's step in this run.

### minor 4 (pre-existing, handoff): a save can wear a creature it has not earned
- where: `src/config/progress.js:204` (not owned by T-210).
- what: `equipped.hero` is kept when the id is in `ROSTER`, earned or not. Only a hand edit or a newer build's save
  gets there.
- fix (owner of progress.js): keep the hero only when `isUnlocked(state, "hero", hero)`, else the base hero.
  Same edit as try-2-fixer-notes.md item 8.

## Score
4.7 of 5: no regression found; every new voice plays in a real match; failure paths (missing preset, bad save,
unknown fighter id) behave as in round 3. Points off for one slow test case and one shared voice that predates T-210.
