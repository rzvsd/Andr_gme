# T-209 round 1: code

Verdict: **pass**. 0 blockers, 0 majors, 2 minors.

## How it was checked
- Read the full diff of the four owned files, and the code they call: `progress.js`, `roster.js`, `cards.js`,
  `itemNames.js`, `uiKit.js`, `rules.js`, `creatures.js`.
- `npx vitest run`, full suite, once: 586 passed, 23 files. This run includes the T-205 files as they were then.
- A small Node probe of the real `LockerScene`, for the two findings below and for the road steps.
- I did not run the build or a browser. The verifier did both.

## Findings

### 1. Minor: a preview stays after the page turns
- Where: `src/scenes/LockerScene.js`, `turnPage`.
- What: the probe picked the locked `f12` on page 2 and turned to page 3. `preview` was still `f12`, but the page holds
  `f24` to `f29`. The stage shows a creature that no tile marks. It needs 13 or more creatures, so no player sees it now.
- Fix: add `this.preview = null;` in `turnPage`, as in `setTab`, and one line in the paging test.

### 2. Minor: NEW can stay on a creature after a Locker visit
- Where: `src/scenes/LockerScene.js`, `onExit` (`p.seen = [...p.unlocked]`) against `fresh` in `render`.
- What: `isUnlocked` uses `kindled(state)`, but `onExit` marks only `p.unlocked`. With a version 2 save of 45 stars, 1 win
  and an empty `unlocked` list, `seen` was still `[]` after a visit, so Fizz and Taper read NEW again. The next match
  repairs it. The `onExit` line is older than this WP. T-210 makes this state real for players, when it adds a creature
  whose rule is already met.
- Fix: import `kindled` from `roster.js` and write
  `p.seen = [...new Set([...p.unlocked, ...kindled(p).map((id) => itemKey("hero", id))])];`.

## WP rules (swarm.md section 5)

| Rule | Result |
|---|---|
| Owned files only | Yes. The `versusHeroLayer.js` diff is the `palette` helper field, its map and the import it needed. The other changed files belong to T-205 |
| Hot spots | Not touched. `main.js` still calls `new LockerScene()` |
| New parameters have defaults | Yes: `itemsOf(kind, roster)`, `buildLockerLayout(kind, page, items)`, `LockerScene(roster)` |
| Lint | The repo has no lint script. By reading: no unused import in the owned files. `export { ROAD }` is older |
| Tests added | Yes: pages, taps at both sizes, page of the item in use, wins and earn rules, caps and paints, delta E, ring |

## Looked at and fine
- Handoffs: the locked text comes from the `earn` rule, only `ready: true` entries show, no caller reads the removed field.
- `getHeroDef` returns the frozen def of `getCreature`, so a creature keeps one identity and the rig is not built again.
- `PALETTES` takes its body colours from `PAINTS`, the table the rig uses. The swatch and the rig cannot differ.
- Every cap and paint has a road step, so `roadStep(...).stars` has no null case today (probe: empty lists).
- An equipped id that is not in the list gives page 0. The arrows wrap in both directions.

The faint names on locked tiles are in the rubric review (its finding 1). I did not judge contrast and do not count it here.
