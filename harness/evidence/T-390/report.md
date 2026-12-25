# T-390 Champions stream (B) — report

## Try 1 (2026-12-25)
Branch `claude/project-thread-7pcl8r` from 0410391. Owner kept all eight mockups (A-390).

Built
- T-391 eight champion looks in the game's own renderer (`src/hero/dots/champions/`), eye glow (`body.js`).
- T-392 order: every island brings new champions (1 Krag, 2 Bolt + Eclipse, 3 Sir Crater, 4 Frostbite + Viper, 5 Maw, 6 Zorg + Mega Krag ...), `src/hero/champions.js` (`championOf`, `championsOf`, `CHAMPION_IDS`, `openLevelOf`, `beatenChampions`). `getMember("krag-2")` draws a tier look.
- T-393 tiers MEGA, ULTRA, HYPER, TITAN with new colours (`champions/tiers.js`); stills `harness/evidence/T-391/tier2.jpg`, `tier3.jpg` (local).
- T-394 powers (`src/hero/championPowers.js`, `CHAMPION_MOVES` and `moveOf` in `src/tower/powerMoves.js`): each built on a family move, bigger.
- T-395 entrance: `view.entrance()`, `view.entering` (`fighterView.js`, `motion.js` act `entrance`, 1.5 s: drop, slam, roar). Stills `harness/evidence/T-395/*.png` (local).
- T-396 hall: HEROES / CHAMPIONS tabs; locked champions as silhouettes with BEAT ISLAND n; beaten ones lit with their power. `roster.js` `CHAMPION_ROSTER`, `ownedChampions`.
- T-397 review: round 1 two majors (same champion on two islands in a row; meshes not in the bake script), fixed in ad0b381; round 2 no blockers or majors; its three minors fixed.

Checks: `npx vitest run` 47 files, 1840 tests pass; `npm run build` passes. Reviews: `harness/evidence/T-397/round-1-review.md`, `round-2-review.md`.

Not yet (join task T-399, handoffs in TASKS): champions as the robots of champion levels and their entrance in `TowerScene.js`; `progress.js` keeps and equips champion ids; `powers.js` `kitOf`/`gainText` fall back to `CHAMPION_POWERS`; Workshop upgrades for champions; champion names in `itemNames.js`. Until then a beaten champion shows BEATEN / READY SOON in the hall. Child panel and the entrance film in a real match wait for that wiring (A-391).

Deferred minors: tier looks keep tier-1 eye and mouth colours (baked in the shared shader); the champions wing pictures are not warmed ahead; tapping coins on a champion opens the worn hero's Workshop; champion powers use their base move's sound.
