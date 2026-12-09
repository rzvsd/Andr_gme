# T-52 Reveal replay
- `src/tower/towerReplay.js` records the last 4 s (fighters and shots); `towerWorld.startReplay/replayStep/endReplay` plays it with the lights on at 0.7 speed, trimming the 1.1 s the fighter lies still, and frames both fighters when they fit, else the scorer.
- `TowerScene`: phase `replay` after each knockout; SKIP button (76x40, padded to 48) ends it.
- Unit test of the recorder in `tests/towerMaps.test.js`. Screenshots: `harness/evidence/T-53/3-replay.png` (844x390), `docs/store/3-replay.jpg` (1920x1080): both fighters visible with the lights on.
- Result: pass (A-50).
