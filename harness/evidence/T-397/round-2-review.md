# T-397 round 2 review: fix commit ad0b381

Reviewer: independent (did not build). Branch claude/project-thread-7pcl8r.

## Results
- `npx vitest run`: 47 files, **1840 passed**, 0 failed.
- `npm run build`: passes (only the old >500 kB chunk warning).
- `node scripts/bake-dots.mjs krag`: krag.small / krag.big rewritten, `git status` clean afterwards: byte for byte identical.

## Round-1 items
- **Major 1: fixed.** champions.js:38-55 deals one slot per champion (`slotOf` = i + floor(i/2) for the plan's counts, a
  running sum for any other count function). Islands: 1 KRAG, 2 BOLT+ECLIPSE, 3 CRATER, 4 FROST+VIPER, 5 MAW, 6 ZORG+MEGA KRAG ...
  The test (champions.test.js:27-30) checks islands 0..999 against the island before by look; a one-per-island ladder is
  tested (`one`, line 47). roster.js:57 and so HallScene read `openLevelOf(id)` (cached only for the default `countOf`,
  champions.js:59-67); championHall tests match (ISLAND 3/5/6, 7 / 60).
- **Major 2: fixed.** bake-dots.mjs:8,12 adds `CHAMPION_LOOKS`; reproduction verified above.
- **Minor 5: fixed, family unchanged.** powerMoves.js:201 caps at `starsMax` (count of star props, line 402). Family nova
  steps max 8 = starProps(8), so no change for family heroes.

## New findings
Blocker: none. Major: none.
Minor:
1. powerMoves.js:202 still spreads the angle by `m.value`, not by the capped count: with value > props (e.g. bolt 15, 10 props)
   the stars cover only part of the circle (10 of 15 slots, 240 degrees). Divide by the capped length.
2. champions.js:3-5 header and the test name champions.test.js:35 still say "champion i % 8 ... every eight islands";
   tiers now step every 16/3 islands. Stale text.
3. Contract change for T-399: the ladder must call `championsOf(island, n, ladderCountFn)` and `championOf(island, countFn)`
   (a function, not a number). Passing only `n` places the island by the default `countOf`; passing a number to
   `championOf` throws. No src caller today; flag for the join.

Verdict: the three fixes are correct; three minors, none blocking.
