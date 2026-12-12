# T-50 Three maps
- `src/tower/towerMaps.js`: TOWER (6 floors, 80 wide), DEPOT (4 floors, 88 wide, 7 crate stacks), SPIRE (8 floors, 44 wide). Written as left halves and mirrored.
- `tests/towerMaps.test.js`: for each map every floor reaches every floor (ladders, drops, jumps), every object stands on a floor, mirror symmetry, inside walls, no crate on a ladder foot. 15 tests pass.
- `towerWorld.js` takes `options.map`; the HUD mini map reads `world.map`. Screenshot of SPIRE during the T-52 check.
- Result: pass (A-48).
