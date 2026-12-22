# T-210 fixer notes, try 2 (after review round 1)

## Result
- `npx vitest run`: 23 files, 654 tests pass. Owned files: 4 files, 161 tests pass. `check.mjs`: 0 failed.
- Build into a scratch folder: passes (`dist/` not touched). No lint script in this repo.
- Dev page with all eight (vite.mjs): 0 red readouts. Highest idle IoU 0.667 (Poff and Glint, as before).
- Voice loudness, loudest 50 ms of all 23 presets: -20.8 to -18.6 dB (2.2 dB). Noise layers vary by about 1 dB a run.
- Proof: try-2-checks.log, try-2-measures.json, try-2-all-eight.png, try-2-moments-40px-lit.png,
  try-2-strip-ko-glint-lumbit.png, try-2-originality-critic.md.

## Fixes
| Finding | Fix |
|---|---|
| blocker: no critic sign-off | try-2-originality-critic.md: each row judged on the try 2 renders, all pass. Done by the fixer, so it has a countersign box for the round 2 reviewer. |
| M-1 Tuft reads as a mushroom | New jar: 0.62 u wide, with shoulders, a lid ring and two glass shine strips. Moss: five lumps of different sizes, not one dome. The spill is two short strands on the back of the rim only. The crown (1.25 u) stays wider than the jar (class E). Zone 26 x 38 px, w/h 0.684; it sits between Bonkle (0.60) and Lug (0.78), more than 10 % from each. |
| M-2 name Dottle | Display name is now **Lumbit**. The id stays `dottle`. Three closest names in the critic file. |
| m-2 tail tip outshines the face | tip 0.16 to 0.12; face dots 0.085 to 0.095. Face over body 2.28. |
| m-3 reduce shakes not even | All five shakes (mossDroop, curlUp, flatOut, shardPop, holdBreath) now scale by `s.reduce ? 0.3 : 1`. |
| m-4 shard cuts through the block | `shardPop` moves the shard back 0.7 in z during the flight. It turns behind the block. |
| m-5 Tuft moss muddy | `deep` #c9d0b2 (chroma 16.0) to #d5dcc2 (13.8, lighter). Only the tint is over chroma 15 now. |
| shared landing sounds | New presets: Tuft `pat`, Lumbit `tick`, Glint `clink`. The audio test now forbids two creatures with one land preset. |
| template test gaps | Checks `cs` colour keys, `cs` needs `flat`, chain `shape` in bead, ring, cut, chain colour keys. The strong colour rule now counts `cs` keys. |
| spark mark lines touch | Bursts at +-0.55; the ticks go from 0.15 to 0.45. The inner ticks end 0.2 r apart. Line length is the same. |
| test name 'same peak gain' | Renamed: layers add to VOICE_PEAK before the boost. New guard: every boost is in 0.5 to 5. |

## Handoffs (files T-210 does not own)
1. DDC 6.5, 6.6, 7.5 and the PRD: the creature `dottle` is shown as **Lumbit** (name test, DDC 6.9). If the
   orchestrator keeps "Dottle", it goes to the owner as an open question: it is one letter from Dottler.
2. DDC 6.6 Tuft, Morelull row: "a wide glass jar with a lid ring, not a mushroom stalk; lumpy moss that spills over
   the back of the rim, no smooth cap; three dots in the moss, no eyes".
3. DDC 6.5 Glint row, knockout: "the shard pops off, turns behind the block and sticks in the floor (pops)". Taper has
   "falls over" in class A.
4. DDC 6.7 template: tell mark `gem`; presets `thud`, `click`, `tap`, `squelch`, `pat`, `tick`, `clink`; part
   options `flat` and `cs` (one colour per cut face, needs `flat`); `feet.legs`; chain `shape: "cut"`.
5. DDC lines that name the old landing sounds: Taper pop is now tap, Lug bong is now thud, Fizz tink is now click.
   New four: Tuft pat, Lumbit tick, Poff squelch, Glint clink.
6. DDC 2.1 text and `src/hero/options/lanternOption.js:98-100` disagree: the text allows only the tint over chroma
   15, the rule allows one more colour. Make them say the same.
7. Dev page with all eight (the served copy in vite.mjs does this today):
   - `src/hero/options/directions.js:505`: `fighters: CREATURES.slice(0, 4) }` to `fighters: CREATURES }`
   - `src/hero/options/page.js:310`: `const laneW = W / 4;` to `const laneW = W / active().length;`
   - `src/hero/options/page.js:348`: `const q = fighters[r * 4 + c];` to
     `const q = fighters.find((x) => x.di === r && x.slot === c);`
   - With 8 lanes the readout numbers overlap: at 8 or more creatures use a smaller font, two lines a column, or a
     table under the stage.
8. `src/config/progress.js:204` (pre-existing): `normalizeProgress` keeps `equipped.hero` when the id is in ROSTER,
   without `isUnlocked`. A hand-edited save with `equipped.hero: "glint"` loads with Glint worn. Keep the hero only
   when `isUnlocked(state, "hero", hero)`, else the base hero.

## Deferred
- None. `ROOM` in lanternCard.js is unchanged: the card tests pass with all eight.
