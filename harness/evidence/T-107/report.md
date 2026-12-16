# T-107 Six secrets: report

## Try 1 (builder runs 2026-12-13, checked again 2026-12-16)
Branch claude/project-thread-rmr32w · HEAD f7b484c plus the wave 1 working tree · owned: `src/tower/eggs.js`, `tests/progress.test.js`

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` (progress cases for eggs) | `npx vitest run` (2026-12-16) | pass | 23 files, 193 tests pass |
| `npm run build` | `npm run build` (2026-12-16) | pass | built in 2.74 s, chunk-size warning only |
| Pure trigger functions | `pure.mjs` (imports `src/tower/eggs.js`) | pass | try-1-pure.log: 24/24 (zones mirror-fair, forklift 3 hits, bell 2 rings, cuckoo box, player shots only) |
| A-104 browser: each secret found by a player shot, screenshot of each | builder CDP script, dev server :5181, 844x390, scene update frozen, world stepped at 1/60 s | pass | try-2-eggs.log: 26 checks, failures 0: one `egg` event per match, sound by event name, line "SECRET n/2 · ...", bot bullets find nothing, no fighter hurt, a new match reports again; try-2-*-{before,}.png for all six |

Trigger cases for `tests/towerMaps.test.js` go to T-108 (same as T-106), from the exported pure functions:
`secretZones` mirror pairs, `zoneTouched`, `forkliftHit`, `bellRung`, `chairTarget`, `isPlayerShot`, `secretCount`.

Note: the cuckoo is small at 844x390 (the line and the open door read; the bird itself is a few pixels). Left as is.
