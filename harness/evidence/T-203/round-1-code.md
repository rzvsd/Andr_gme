# T-203 round 1: code review

Verdict: **pass**. 0 blockers, 0 majors, 4 minors.

## What was checked
- The full diff of the 4 source and test files, read against DDC 3.1, 4.1 to 4.4 and 8.1, the three handoffs and swarm rules section 5.
- Own run of `npx vitest run`: 23 files, 533 pass. Own production build into a temp folder: pass. The `?fighters=` query is not in the built files.
- Own Node script on `createFighterView` for the four creatures: every toon material gets the light limit, nothing stays in the scene after `dispose`, and a view step takes 0.03 to 0.21 ms on this computer. The phone run is T-216.
- The three.js program cache key (`WebGLPrograms.js`), because the WP patches a shader.

## Findings
1. **minor.** `src/tower/fighterView.js:39`. `limitLight` gives every material the fixed program key `lanternToonMatch`. The dust material has no paint patch, the rig toons have one, so two different shaders share one key.
   Today only other flags keep them apart (the feet have vertex colours, the chains have instance colours). My script shows the same key on the dust, the feet and the chain. A later toon mesh with the same flags as the dust would get the wrong program, with no error in the tests.
   Fix: keep the old key inside the new one. Before the change: `const key = material.customProgramCacheKey();`. Then `material.customProgramCacheKey = () => key + "|match";`. Read `key` before `onBeforeCompile` is replaced.
2. **minor.** `src/tower/fighterView.js:28-41`, `tests/towerMaps.test.js`. No test covers the light limit. It is a text replace of one line of the three.js toon shader. If that line changes, the replace does nothing, with no error, and the pale bodies burn white again. The stub renderer never compiles a shader, and `mutations.log` has no mutation of this function.
   Fix: add one case that calls `material.onBeforeCompile` of a rig toon with a copy of `THREE.ShaderLib.toon` and expects the new fragment shader to hold `bodyCap`. It needs no WebGL.
3. **minor, HANDOFF to T-204.** `src/tower/towerWorld.js` (`replayStep`, `applyFrame`) and `src/tower/fighterView.js` (`applyReplayRow`). The replay passes the slowed `dt` (0.7 of a tick), but it moves one recorded frame per call. So the lantern motion runs at 0.7 of its speed for each recorded frame, and the knockout joke gets less far than in the match. The old view has the same timing. DDC 8.1 item 5 gives this to T-204.
   Fix in T-204: in `applyFrame`, pass the recorded `frame.dt` to `applyReplayRow`.
   T-204 does not own `towerWorld.js`, so its `owns` line needs that file (small edit).
4. **minor.** `tests/towerMaps.test.js:1672`. The win case stubs `window` and `localStorage` and puts them back on its last line. If an expect fails first, the stubs stay for the cases after it and hide the real cause.
   Fix: add `afterEach(() => vi.unstubAllGlobals());` to the describe, as line 1351 does, and remove the last line.

## Checked, no finding
- `ev` is cleared at the top of `step`. Shot, hit, knockout, jump and land are set in the same tick, before `endStep`. Respawn and win wait in `evNext`, and `respawn` overwrites a win that waits.
- `hitDir` is set in `hit`. A trap gives 0, and the motion has a fallback for it.
- Jump on the landing tick: jump bit only, the landing sound stays.
- The view never writes to the fighter. Old and lantern gameplay states are equal on 3 maps.
- Dispose order is right: the held model, the dust and the rig go first, then the scene pass skips shared resources.
- New parameters have defaults (`options = {}`, `reduceFlashing = false`). The old view keeps its code and gets two empty calls.
- New payload fields (`voice`) and the new `land` event break no listener.
- Only owned files changed. Line ranges are listed in the builder notes. This repo has no linter; `git diff --check` finds no whitespace error.
- `reduceFlashing` never reaches the match, because `src/config/settings.js` drops it. This is true, older than this WP, and already finding 6 of `round-1-rubric.md`.
