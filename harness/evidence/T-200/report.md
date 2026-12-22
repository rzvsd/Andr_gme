## Try 1
harness:verifier · 2026-12-19 23:29 · branch claude/festive-wiles-c20464 · HEAD 98d7eff · changed: harness/PROGRESS.md, src/config/progress.js, src/tower/towerWorld.js, tests/progress.test.js, tests/towerMaps.test.js, harness/evidence/T-212/, src/hero/lantern/cards.js, src/tower/movement.js

Files of the parallel WP T-212 and the orchestrator are in the same checkout: `src/config/progress.js`, `tests/progress.test.js`, `src/hero/lantern/cards.js`, `harness/PROGRESS.md`.

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` | `npm test` (full suite) | pass | `try-1-verify-test.log`: `Test Files 23 passed (23)`, `Tests 494 passed (494)`, exit 0 |
| One pure case per DDC 5 row within its tolerance | `npx vitest run tests/towerMaps.test.js`, plus an own probe on `stepMove` | pass | `try-1-verify-towerMaps-test.log`: `Tests 194 passed (194)`. `try-1-verify-probe.log`: full speed tick 6, slide 0.2750, turn 8 ticks, apex 2.6042, air 47 ticks, lowest vy -22, coyote tick 4 yes / 6 no, edge help 0.34 yes / 0.36 no |
| Crossable gap set per map is the same as today; reach derived from the constants, no hard-coded `JUMP_GAP` | tests, `grep JUMP_GAP src tests` (no hit), own probe of the old physics against the new | pass | `try-1-verify-probe.log`: `tower same set: true`, `warehouse same set: true`, `spire same set: true` |
| Browser, seeded dev query: 5 bot matches per map, no stall over 10 s, log in evidence | `bot-matches.mjs` on vite port 5187, seeds 1 to 5, headless Chrome | pass | `try-1-verify-bot-matches.log`: `matches 15, finished 15, longest still 9.9 s, longest pace 10.1 s, stalls over 10 s: 0, page errors: 0`; `try-1-verify-bot-matches-*.png` |
| `npm run build` | `npm run build` | pass | `try-1-verify-build.log`: `built in 4.01s`, exit 0 |

Notes for the reviewer:
- The bot does not jump at `x1 - 0.05`, as the deliverable and DDC 5 say. It jumps at about `x1 + 0.23`. The probe agrees with the builder: from `x1 - 0.05` a run jump crosses 0 of 40 starts on every 6 u gap; from the built point 40 of 40. The DDC text needs a correction.
- The script counts a stay as a stall only when the bot hit nobody in it. In the required 15 matches no stay is over 10 s even without that exception (longest 9.9 s).
- The margin is thin and seeds 1 to 5 never use bot rank 0. Extra run, seeds 100 to 104 (`try-1-verify-bot-matches-extra.log`): two stays over 10 s, both with 2 hits on the player: warehouse seed 103 rank 1, 10.9 s; spire seed 102 rank 0, 13.8 s.
- The builder's 60 match log has four stays over 10 s, all rank 0; one of them (warehouse seed 12, 11.8 s) has no hit.
- The query `?map=&seed=` is read by the check script, not by the game.
- The jump buffer, shoot buffer and press latch rows of DDC 5 belong to T-201 and were not checked.
