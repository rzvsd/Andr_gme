# T-98 Menu flow

## Try 1 (2026-12-22, builder)
| Check | How run | Result |
|---|---|---|
| All tests | `npx vitest run --shard=i/3` | 821 passed (328 + 157 + 336). After that only words on Result, comments and the lint lists changed; `tests/menuLayout.test.js` run again: 90 passed |
| Build | `npx vite build` to a scratch folder | exit 0 |
| Design lint | `npm run lint:design`, self-test | 0 findings on Home, Settings, Result and the creature screen; 79 self-tests pass |
| Render rig | `scripts/render-screens.mjs` | 27 shots, 238 checks, 0 failed (`render.log`) |
| Real use | `flow.cjs`: touch and keys in a browser, 844x390 | cold start, creature screen, pick, locked preview, caps, book, USE, back routes, LEFT-HANDED, PLAY; no page errors (`flow.log`) |
| Pictures | `before/`, `after/` | looked at, notes in `harness/design/menu-flow-review.md` |
| Phone, Android build | not run | open; CI builds Android on the pull request |
