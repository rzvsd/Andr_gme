## Try 1

harness:verifier · 2026-12-19 18:38 · branch claude/festive-wiles-c20464 · HEAD a66a783 · changed: harness/PROGRESS.md, "project overview/BUGS.md", src/config/progress.js, src/theme/playerRoster.js, src/tower/fighterView.js, src/tower/towerWorld.js, tests/playerRoster.test.js, tests/progress.test.js, tests/towerMaps.test.js, tests/versusHeroLayer.test.js, harness/evidence/T-69/, src/hero/lantern/motion.js, src/hero/lantern/rigState.js, src/hero/roster.js

The T-207 files are `src/hero/roster.js`, `src/theme/playerRoster.js`, `src/config/progress.js`, `tests/progress.test.js` and `tests/playerRoster.test.js`. The other changed files belong to other WPs or the orchestrator.
"Probe" is `node try-1-verifier-probe.mjs`: it compares the v1 code of HEAD with the new code on one mock storage.

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` | `npm test` | pass | `try-1-verifier-test.log`: `23 passed (23)`, `310 passed (310)`, exit 0 |
| v1 to v2 | owned tests + probe, 121 saves made by the v1 code | pass | `try-1-verifier-own-tests.log`: `58 passed (58)`; `try-1-verifier-probe.log`: `121 v1 saves lose nothing` |
| A v2 save with old ids written in again loads clean | owned tests + probe | pass | `try-1-verifier-probe.log`: `re-dirtied save is clean`, `migration is idempotent` |
| The backup is written once | owned tests + probe | pass | `try-1-verifier-probe.log`: `backup written once, first, byte for byte` |
| Garbage falls back | owned tests + probe | pass | `try-1-verifier-probe.log`: `garbage never throws threw 0` |
| Every roster entry has one earn rule | owned tests + probe | pass | `try-1-verifier-probe.log`: `8 entries, one earn rule each` |
| `DAILY_HEROES` ids are all in `ROSTER` | owned tests + probe | pass | `try-1-verifier-probe.log`: `DAILY_HEROES in ROSTER bonkle lug fizz taper` |
| Past daily seeds keep their bot index | owned tests + probe, 400 days from 2026-12-01 | pass | `try-1-verifier-probe.log`: `daily duel same for 400 days differences 0` |
| Pace test of DDC 7.4 for the 8 creatures | owned tests | pass | `try-1-verifier-own-tests.log`: `gives a new creature at 10 minutes and on day 1, 2, 3, 5 and 7` (a scripted week; the card half of 7.4 is in T-212) |
| `npm run build` | `npm run build` | pass | `try-1-verifier-build.log`: `built in 3.23s`, exit 0 |

Seen outside this check (files that T-207 does not own):
- In the working tree `getHeroDef` (`src/scenes/versus/versusHeroLayer.js:25`) returns `pudd` for `bonkle`, `lug`, `fizz` and `taper`. Until that file knows the new ids, the game draws every fighter as Pudd. Evidence: last info line of `try-1-verifier-probe.log`.
- `src/scenes/TowerScene.js:96` does not call `pickBotCreature`, and no scene passes `botHero` to `recordMatch`. So the bot pick by rank and the `met` list do not work in the game yet. Only their pure functions are tested.
- I did not run the browser. The check does not ask for it.


## Try 2

harness:verifier · 2026-12-19 19:08 · branch claude/festive-wiles-c20464 · HEAD a66a783 · changed: harness/PROGRESS.md, "project overview/BUGS.md", src/config/progress.js, src/theme/playerRoster.js, src/tower/fighterView.js, src/tower/towerWorld.js, tests/playerRoster.test.js, tests/progress.test.js, tests/towerMaps.test.js, tests/versusHeroLayer.test.js, harness/evidence/T-202/, harness/evidence/T-207/, harness/evidence/T-69/, src/hero/lantern/motion.js, src/hero/lantern/rigState.js, src/hero/roster.js

The T-207 files are the same five as in try 1. "Probe" is `node try-1-verifier-probe.mjs <HEAD copy> <worktree>`, run again on the present code.

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` | `npm test` | pass | `try-2-verifier-test.log`: `23 passed (23)`, `328 passed (328)`, exit 0 |
| v1 to v2 | owned tests + probe, 121 saves made by the v1 code | pass | `try-2-verifier-own-tests.log`: `60 passed (60)`; `try-2-verifier-probe.log`: `121 v1 saves lose nothing lost 0` |
| A v2 save with old ids written in again loads clean | owned tests + probe | pass | `try-2-verifier-probe.log`: `re-dirtied save is clean`, `migration is idempotent` |
| The backup is written once | owned tests + probe | pass | `try-2-verifier-probe.log`: `backup written once, first, byte for byte` |
| Garbage falls back | owned tests + probe (13 junk values in each field, 5 broken raw saves) | pass, with the limit below | `try-2-verifier-probe.log`: `garbage never throws threw 0` |
| Every roster entry has one earn rule | owned tests + probe | pass | `try-2-verifier-probe.log`: `8 entries, one earn rule each` |
| `DAILY_HEROES` ids are all in `ROSTER` | owned tests + probe | pass | `try-2-verifier-probe.log`: `DAILY_HEROES in ROSTER bonkle lug fizz taper` |
| Past daily seeds keep their bot index | owned test (40 days) + probe (400 days against the v1 code) | pass | `try-2-verifier-probe.log`: `daily duel same for 400 days differences 0` |
| Pace test of DDC 7.4 for the 8 creatures | owned test | pass | `try-2-verifier-own-tests.log`: `gives a new creature at 10 minutes and on day 1, 2, 3, 5 and 7` |
| `npm run build` | `npm run build` | pass | `try-2-verifier-build.log`: `built in 4.97s`, exit 0 |

Limit of the garbage check: junk inside `goals` (`ids`, `counts`, `done`) or `daily.rounds` is not repaired. `recordMatch` or `shareText` then throws, for example `state.goals.ids is not iterable`. The code of HEAD throws in the same 5 cases, so T-207 did not cause it. Evidence: `try-2-verifier-nested.log`.

Seen outside this check (files that T-207 does not own), still open from round 1:
- `getHeroDef` (`src/scenes/versus/versusHeroLayer.js`) still returns `pudd` for `bonkle`, `lug`, `fizz` and `taper` (last info line of `try-2-verifier-probe.log`). So the game draws every fighter as Pudd until the handoff edits land. `project overview/BUGS.md` has no entry for it.
- Nothing in `src/` calls `pickBotCreature`, and `src/scenes/TowerScene.js` does not use it at line 96. The bot pick by rank is tested only as a pure function.
- I did not run the browser. The check does not ask for it.


## Try 3

harness:verifier · 2026-12-19 20:01 · branch claude/festive-wiles-c20464 · HEAD a66a783 · changed: harness/PROGRESS.md, "project overview/BUGS.md", src/config/progress.js, src/theme/playerRoster.js, src/tower/fighterView.js, src/tower/towerWorld.js, tests/playerRoster.test.js, tests/progress.test.js, tests/towerMaps.test.js, tests/versusHeroLayer.test.js, harness/evidence/T-202/, harness/evidence/T-207/, harness/evidence/T-69/, src/hero/lantern/motion.js, src/hero/lantern/rigState.js, src/hero/roster.js

The T-207 files are the same five as in try 1. "Probe" is `node try-1-verifier-probe.mjs <HEAD copy> <worktree>`, run again on the present code.

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` | `npm test` | pass | `try-3-verifier-test.log`: `23 passed (23)`, `363 passed (363)`, exit 0 |
| v1 to v2 | owned tests + probe, 121 saves made by the v1 code | pass | `try-3-verifier-own-tests.log`: `62 passed (62)`; `try-3-verifier-probe.log`: `121 v1 saves lose nothing lost 0` |
| A v2 save with old ids written in again loads clean | owned tests + probe | pass | `try-3-verifier-probe.log`: `re-dirtied save is clean`, `migration is idempotent` |
| The backup is written once | owned tests (a failed backup write too) + probe | pass | `try-3-verifier-probe.log`: `backup written once, first, byte for byte` |
| Garbage falls back | owned tests + probe (13 junk values in each field, 5 broken raw saves) | pass, with the limit below | `try-3-verifier-probe.log`: `garbage never throws threw 0` |
| Every roster entry has one earn rule | owned tests + probe | pass | `try-3-verifier-probe.log`: `8 entries, one earn rule each` |
| `DAILY_HEROES` ids are all in `ROSTER` | owned tests + probe | pass | `try-3-verifier-probe.log`: `DAILY_HEROES in ROSTER bonkle lug fizz taper` |
| Past daily seeds keep their bot index | owned test (40 days) + probe (400 days against the v1 code) | pass | `try-3-verifier-probe.log`: `daily duel same for 400 days differences 0` |
| Pace test of DDC 7.4 for the 8 creatures | owned test | pass | `try-3-verifier-own-tests.log`: `gives a new creature at 10 minutes and on day 1, 2, 3, 5 and 7` (the card half of 7.4 is in T-212) |
| `npm run build` | `npm run build` | pass | `try-3-verifier-build.log`: `built in 4.37s`, exit 0 |

Limit of the garbage check, same as in try 2: junk inside `goals` (`ids`, `counts`, `done`) or `daily.rounds` is not repaired, and `recordMatch` or `shareText` then throws. The code of HEAD throws in the same 5 cases. Evidence: `try-3-verifier-nested.log`.

Seen outside this check (files that T-207 does not own), still open from rounds 1 and 2:
- `getHeroDef` (`src/scenes/versus/versusHeroLayer.js:25`) still returns `pudd` for `bonkle`, `lug`, `fizz` and `taper` (info line of `try-3-verifier-probe.log`). At this state the game draws every fighter as Pudd. This is the open major of the round 2 reviews.
- Nothing in `src/` calls `pickBotCreature`. `src/scenes/TowerScene.js:96` still uses the old random pick.
- I did not run the browser. The check does not ask for it.


## Try 4

harness:verifier · 2026-12-19 21:18 · branch claude/festive-wiles-c20464 · HEAD a66a783 · changed: harness/PROGRESS.md, "project overview/BUGS.md", src/config/progress.js, src/theme/playerRoster.js, src/tower/fighterView.js, src/tower/towerWorld.js, tests/playerRoster.test.js, tests/progress.test.js, tests/towerMaps.test.js, tests/versusHeroLayer.test.js, harness/evidence/T-202/, harness/evidence/T-207/, harness/evidence/T-69/, src/hero/lantern/motion.js, src/hero/lantern/rigState.js, src/hero/roster.js

The T-207 files are the same five as in try 1. "Probe" is `node try-1-verifier-probe.mjs <HEAD copy> <worktree>`, run again on the present code.

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` | `npm test` | pass | `try-4-verifier-test.log`: `23 passed (23)`, `365 passed (365)`, exit 0 |
| v1 to v2 | owned tests + probe, 121 saves made by the v1 code | pass | `try-4-verifier-own-tests.log`: `62 passed (62)`; `try-4-verifier-probe.log`: `121 v1 saves lose nothing lost 0` |
| A v2 save with old ids written in again loads clean | owned tests + probe | pass | `try-4-verifier-probe.log`: `re-dirtied save is clean`, `migration is idempotent` |
| The backup is written once | owned tests + probe | pass | `try-4-verifier-probe.log`: `backup written once, first, byte for byte` |
| Garbage falls back | owned tests + probe (13 junk values in each field, 5 broken raw saves) | pass, with the limit below | `try-4-verifier-probe.log`: `garbage never throws threw 0` |
| Every roster entry has one earn rule | owned tests + probe | pass | `try-4-verifier-probe.log`: `8 entries, one earn rule each` |
| `DAILY_HEROES` ids are all in `ROSTER` | owned tests + probe | pass | `try-4-verifier-probe.log`: `DAILY_HEROES in ROSTER bonkle lug fizz taper` |
| Past daily seeds keep their bot index | owned test (40 days) + probe (400 days against the v1 code) | pass | `try-4-verifier-probe.log`: `daily duel same for 400 days differences 0` |
| Pace test of DDC 7.4 for the 8 creatures | owned test | pass | `try-4-verifier-own-tests.log`: `gives a new creature at 10 minutes and on day 1, 2, 3, 5 and 7` (a scripted week; the card half of 7.4 is in T-212) |
| `npm run build` | `npm run build` | pass | `try-4-verifier-build.log`: `built in 5.69s`, exit 0 |

Limit of the garbage check, same as in tries 2 and 3: junk inside `goals` (`ids`, `counts`, `done`) or `daily.rounds` is not repaired, and `recordMatch` or `shareText` then throws. The code of HEAD throws in the same 5 cases. Evidence: `try-4-verifier-nested.log`.

Seen outside this check (files that T-207 does not own), still open from rounds 1 to 3:
- `getHeroDef` (`src/scenes/versus/versusHeroLayer.js`) still returns `pudd` for `bonkle`, `lug`, `fizz` and `taper` (info line of `try-4-verifier-probe.log`). `src/scenes/` and `src/ui/` have no changes against HEAD, so the game still draws those fighters as Pudd. `project overview/BUGS.md` has no entry for it.
- No scene calls `pickBotCreature`. `src/scenes/TowerScene.js:96` still uses the old random pick for a normal match, and no scene passes `botHero` to `recordMatch`.
- I did not run the browser. The check does not ask for it.


## Try 5

harness:verifier · 2026-12-19 21:32 · branch claude/festive-wiles-c20464 · HEAD a66a783 · changed: harness/PROGRESS.md, "project overview/BUGS.md", src/config/progress.js, src/theme/playerRoster.js, src/tower/fighterView.js, src/tower/towerWorld.js, tests/playerRoster.test.js, tests/progress.test.js, tests/towerMaps.test.js, tests/versusHeroLayer.test.js, harness/evidence/T-202/, harness/evidence/T-207/, harness/evidence/T-69/, src/hero/lantern/motion.js, src/hero/lantern/rigState.js, src/hero/roster.js

The T-207 files are the same five as in try 1. `src/config/progress.js` and `tests/progress.test.js` were saved again at 21:25, after try 4. "Probe" is `node try-1-verifier-probe.mjs <HEAD copy> <worktree>`, run again on the present code.

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` | `npm test` | pass | `try-5-verifier-test.log`: `23 passed (23)`, `377 passed (377)`, exit 0 |
| v1 to v2 | owned tests + probe, 121 saves made by the v1 code | pass | `try-5-verifier-own-tests.log`: `63 passed (63)`; `try-5-verifier-probe.log`: `121 v1 saves lose nothing lost 0` |
| A v2 save with old ids written in again loads clean | owned tests + probe | pass | `try-5-verifier-probe.log`: `re-dirtied save is clean`, `migration is idempotent` |
| The backup is written once | owned tests (a failed backup write too) + probe | pass | `try-5-verifier-probe.log`: `backup written once, first, byte for byte` |
| Garbage falls back | owned tests + probe (13 junk values in each field, 5 broken raw saves) | pass, with the limit below | `try-5-verifier-probe.log`: `garbage never throws threw 0` |
| Every roster entry has one earn rule | owned tests + probe | pass | `try-5-verifier-probe.log`: `8 entries, one earn rule each` |
| `DAILY_HEROES` ids are all in `ROSTER` | owned tests + probe | pass | `try-5-verifier-probe.log`: `DAILY_HEROES in ROSTER bonkle lug fizz taper` |
| Past daily seeds keep their bot index | owned test (40 days) + probe (400 days against the v1 code) | pass | `try-5-verifier-probe.log`: `daily duel same for 400 days differences 0` |
| Pace test of DDC 7.4 for the 8 creatures | owned test | pass | `try-5-verifier-own-tests.log`: `gives a new creature at 10 minutes and on day 1, 2, 3, 5 and 7` (a scripted week; the card half of 7.4 is in T-212) |
| `npm run build` | `npm run build` | pass | `try-5-verifier-build.log`: `built in 4.66s`, exit 0 |

Limit of the garbage check, same as in tries 2 to 4: junk inside `goals` (`ids`, `counts`, `done`) or `daily.rounds` is not repaired, and `recordMatch` or `shareText` then throws. The code of HEAD throws in the same 5 cases. Evidence: `try-5-verifier-nested.log`.

Seen outside this check (files that T-207 does not own), still open from rounds 1 to 4:
- `getHeroDef` (`src/scenes/versus/versusHeroLayer.js`) still returns `pudd` for `bonkle`, `lug`, `fizz` and `taper` (info line of `try-5-verifier-probe.log`). `src/scenes/` and `src/ui/` have no changes against HEAD. `project overview/BUGS.md` has no entry for it.
- No scene calls `pickBotCreature`, and no scene passes `botHero` to `recordMatch`. `src/scenes/TowerScene.js:96` still uses the old random pick for a normal match.
- I did not run the browser. The check does not ask for it.
