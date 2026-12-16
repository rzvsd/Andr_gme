
## Try 1

harness:verifier · 2026-12-13 13:14 · branch claude/project-thread-rmr32w · HEAD f7b484c · changed: src/tower/mapArms.js src/tower/mapThemes.js tests/towerMaps.test.js harness/evidence/T-105/ 

| Check | How run | Result | Evidence |
|---|---|---|---|
| npm test | `npm test` (vitest run) | pass | harness/evidence/T-104/try-1-verify-test.log: "Test Files 23 passed (23), Tests 188 passed (188)", exit 0 |
| npm run build | `npm run build` | pass | harness/evidence/T-104/try-1-verify-build.log: "built in 2.58s", exit 0 (chunk size warning only) |
| A-100 lit screenshot per map at 844x390 side by side | `node harness/evidence/T-104/shots.mjs http://localhost:5181/ harness/evidence/T-104 try-1-verify` (headless Chrome, dpr 1) | pass | try-1-verify-lit-side-by-side.png: TOWER blue office walls, DEPOT olive with containers, SPIRE purple with gears and clock; told apart at a glance; 0 page errors |
| Greyscale lit screenshot per map | same script, CSS grayscale(1) | pass | try-1-verify-{tower,warehouse,spire}-lit-grey.png and -lit-prop-grey.png saved; props and trims read by value |
| Dark screenshot per map (background black) | same script, world.setLit(false) | pass | try-1-verify-{tower,warehouse,spire}-dark.png: background black outside the player glow; only floor edges and ladders outlined |
| Mesh and triangle counts per map within DD 4 budget (static <= 12 meshes / 4500 tris; moving <= 8 / 1500) | `node harness/evidence/T-104/theme-check.mjs` | pass | try-1-verify-theme-check.log: tower static 2 / 1706, moving 5 / 382; warehouse static 2 / 1652, moving 4 / 164; spire static 2 / 1222, moving 6 / 72; "ALL PASS", exit 0. Scene draw calls and triangles in try-1-verify-shots.log |
