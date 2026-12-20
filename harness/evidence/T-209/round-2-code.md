# T-209 round 2: code

Verdict: **pass**. 0 blockers, 0 majors, 1 minor.

## How it was checked
- Read the full diff of the four owned files, of `src/ui/itemNames.js` and of the comment in `src/config/progress.js`, and
  the code they call: `progress.js`, `roster.js`, `cards.js`, `uiKit.js`, `rules.js`, `tokens.js`.
- `npx vitest run`, full suite, once: 589 passed, 23 files. It includes the T-205 files as they were then.
- 8 mutations of the owned source, in memory only (no project file changed), each with `tests/menuLayout.test.js`.
- A small Node probe of `cosmetics.js`, `progress.js` and `getHeroDef`.
- I did not run the build or a browser. The verifier did both (`report.md`, try 2).

## Round 1 findings

| Round 1 finding | State now |
|---|---|
| A preview stays after the page turns | Fixed in `turnPage`. The test fails when the line is taken out |
| NEW stays after a Locker visit | Fixed in `onExit`. It adds only creatures that are open and can be drawn, so Tuft, Dottle, Poff and Glint are not marked early. The test fails with the old line |
| Faint name on a locked tile (rubric) | Fixed with `COLORS.muted`. The test fails with `COLORS.dim` |
| Uneven lock line (rubric) | Fixed in `lockLine`. The maths is right: the group is centred, the space after the last letter is taken off, and the font equals the one `label` sets. Finding 1 |

## Findings

### 1. Minor: no test holds the even lock line
- Where: `src/scenes/LockerScene.js`, `lockLine`; `tests/menuLayout.test.js`.
- What: the other three fixes of round 1 have a test. This one was measured only by the browser script of the verifier, so
  a later edit (T-211 changes this scene) can move the parts without a red test.
- Fix: optional. Let the fake context of `openLocker` record x of `fillText`, and check that the text of a locked cap
  starts 16 px after the left edge of the group and that the group is centred on the tile.

## Mutations

| Change | Tests that fail |
|---|---|
| none | 0 of 19 |
| `turnPage` keeps the preview | 1 |
| `onExit` saves only `p.unlocked` | 1 |
| locked name in `COLORS.dim` | 1 |
| creatures without a def are listed | 1 |
| pages do not wrap | 2 |
| no dark gap in the ring | 1 |
| old mint hex | 2 |
| a tab always opens on page 1 | 1 |

## WP rules (swarm.md section 5)

| Rule | Result |
|---|---|
| Owned files only | Yes. `itemNames.js` and the comment in `progress.js` are edits of the orchestrator. The tower files and `TowerScene.js` belong to T-205 |
| Hot spots | Not touched. `main.js` still calls `new LockerScene()` |
| New parameters have defaults | Yes: `itemsOf`, `buildLockerLayout`, `LockerScene`, `lockLine` |
| Lint | The repo has no lint script. By reading: no unused import and no raw colour in the scene |
| Tests added | Yes, in the owned test file, all fast |
| Private data in the evidence | A search for the user name, home paths and 192.168 addresses in this folder finds nothing |

## Looked at and fine
- The `palette` helper field is gone from `getHeroDef`. The files that still read `def.palette` (`tells.js`, `bible.js`,
  `cosmetics.js`) serve the old fighters of the hero lab.
- Every cap and every paint has a road step, so `roadStep(...).stars` has no null case.
- An old hero id and its new id give the same frozen def object.
- An equipped id that is not in the list opens page 1. `KIND_NAMES.hat` changes the text only, not the saved key.
