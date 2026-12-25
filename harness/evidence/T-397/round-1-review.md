# T-397 round 1 review: stream B (champions)

Reviewer: independent (did not build). Diff: `git diff 0410391..HEAD -- src tests` on `claude/project-thread-7pcl8r` (HEAD a610326).

## Results
- `npx vitest run`: 47 files, **1840 tests passed**, 0 failed (21.8 s).
- `npm run build`: **passes** (3.3 s). Only the old >500 kB chunk warning (index 1,370 kB / 424 kB gzip).
- Runtime (Playwright, swiftshader, 844x390, dev server): hall champions wing with a save of 25 won levels shows
  KRAG / BOLT / ECLIPSE lit (3 / 8), the other five as dark silhouettes with ISLAND n; "BEATEN / READY SOON" beside a
  beaten champion; heroes wing unchanged; `equipped.hero` stays `dot`; no page errors or console errors. Lab page
  (harness/evidence/T-391/lab) renders. Screenshots: `hall-champ-*.png`, `hall-heroes.png`, `lab.png` in this folder.
- Mesh sizes: every champion .bin is under the Uint16 limit (largest crater.big 13,153 verts; family dot.big 5,216).
  Positions fit the Int16/8000 packing (max |coord| about 2.1).

## Blockers
None. I found no path on main_2 today where a player reaches a champion id in code that throws:
- `normalizeProgress` (progress.js:234) resets a worn champion to dot; `isUnlocked` (progress.js:350) refuses it, so
  `equip` refuses it, so WorkshopScene / kitOf (`POWERS[hero]`, powers.js:71) never see one.
- Challenge links: `heroIn` (challenge.js:48) only takes ROSTER ids.
- TowerScene:70 only swaps ROSTER ids. `getMember` returning a champion for "krag" changes nothing for unknown ids:
  `lookOfId` returns null for non-champions, so `getHeroDef` still falls back to Dot.

## Major
1. **Champions repeat on back-to-back islands** — src/hero/champions.js:31-46 (`entry(i, i)` + `entry(i + 1, i)`).
   Island 2 is BOLT + ECLIPSE, island 3 is ECLIPSE again; 4 CRATER + FROSTBITE, 5 FROSTBITE; 6 VIPER + MAW, 7 MAW;
   8 ZORG + MEGA KRAG, 9 MEGA KRAG. So islands 3, 5, 7, 9 have a champion the player beat on the island before:
   no new boss, and nothing unlocks at levels 30, 50, 70 (`openLevelOf`: krag 10, bolt/eclipse 20, crater/frost 40,
   viper/maw 60, zorg 80). That goes against "the tenth is a champion ... once beaten joins" and "adversari should always
   be something that look stronger". Suggest a running index over all champion slots (slot k = sum of counts before
   the island), or the second of a pair taken from further ahead. The test "two different ones where there are two"
   (tests/champions.test.js:16) misses this; add "no champion of island i is the same (id and tier) as one of island i-1".
2. **Baked champion meshes have no reproducible source** — scripts/bake-dots.mjs:7,11 bakes only `FAMILY`, things,
   arms. The 16 `src/hero/dots/baked/{krag..zorg}.*.bin` (2.6 MB) cannot be regenerated, and any edit to a champion
   def silently drifts from its mesh. Listed as a T-399 handoff, so not a blocker, but it must land before anyone
   touches the looks. (It also adds 2.6 MB to the Android assets.)

## Minor
3. **Per-frame allocation in the hall** — HallScene.js:186 `isOpen` → roster.js:69 `ownedChampions` →
   champions.js:57 `beatenChampions` → `openLevelOf` (16 islands × `championsOf` → new frozen objects) for each of 8 ids.
   `isOpen` runs per pod, in `drawCount`, in the strip, every frame: a few thousand small objects a frame on the
   champions wing. Cache `openLevelOf` per id (it is pure for the default count) or the owned set per `progress`.
4. **Coins on a beaten champion open the worn hero's Workshop** — HallScene.js:262-265 + `goOn` (212): `use()` refuses
   the champion silently, then the lead runs, so the page goes to Dot's upgrades while a champion stands in front.
   Hide or retarget the coins lead while `!this.canWear`.
5. **Fixed prop counts cap power values** — powerMoves.js:322 `bolt` has `starProps(10)`; nova 8. If stream C makes the
   power track endless and the value passes 10 (T-399 kitOf fallback), `m.prop("star10")` is undefined and
   `prop.put` throws in the match. Clamp the star count to the props in `nova.start` or size the props from the max.
6. **Tier looks keep tier-1 shader colours** — tiers.js:38 swaps only `pal`; eye whites, pupils, mouth insides and
   `color:` parts (e.g. eclipse eyes #ff4a1f, bolt brows) are baked into the shader text, and buildDot.js:57 caches the
   shader by `def.id`, so a tier could not change them anyway. MEGA ECLIPSE (cyan) keeps orange eyes. Intended
   ("shares the shader") but worth a look in the tier stills.
7. **Champion stills not warmed** — HallScene.js:112 `registerWarm` warms only `heroOrder()`. The first visit to the
   champions wing pays the first draw of up to 8 new rigs/stills (the spike T-360 removed for heroes).
8. **The hall lost its title** — the "HERO HALL" title is replaced by HEROES / CHAMPIONS tabs (tests/hall.test.js was
   changed to match). Fine by DESIGN.md's tab bar, but it is a visible change to a PR 16 menu; mention to the owner.
9. **Merge risk with stream C** — PRD A-382 puts medals "shown in the hall"; this stream rewrote much of HallScene.js.
   Flag for T-399 so C does not edit the same file in parallel.
10. Per-frame array allocation in `pose()` of eclipse.js:27-28 (two arrays) and viper.js:31; family heroes already do
    the same, so not a regression, just not better.

## Checked, fine
- MOVES refactor (`k` per move, `lasts`): every family move got a `k` with the old constants; values identical
  (ray `0.42 * 1`, nova size 0.42, etc.); `left` uses `move.lasts` = old `["dot","ray","gulp"]`. `power_${move.base ??
  kit.hero}` keeps family sound names. Family power tests pass.
- Eye glow (body.js:20): `glow: e.glow ?? 0` matches the old shader default (`p.glow ?? 0`), so family eyes unchanged.
- Entrance (motion.js): only under `act === "entrance"`, reachable only via `enter()`; `startReplay` clears
  `enterNext`; family motion unchanged (test "does not change any other act or any family hero").
- Dust "slam" kind is additive; `clear()` uses the current `life`.
- Contract: `championOf(island)` → `{ id, name, tier, look, island }` (superset of `{ id, name, tier }`);
  `CHAMPION_IDS` exported; `CHAMPION_POWERS` entries have `name`, `line`, `gain { label, unit, steps }` like POWERS,
  plus `move`, `tint`. `championsOf(island, count)` takes the ladder's count.
- Voices: every champion `sounds` preset exists in synthAudio VOICES; tell marks exist.
- Kid-safety: angry brows, glowing eyes, spikes, no blood or gore; bios are playful ("WEAK SPOT: being tickled").
  The ember vault is dark red but not scary at a glance.
- Tests: champion power tests run the real tower world (reach, freeze radius, shots stopped/eaten), entrance tests
  step the real motion, hall tests open the real scene. Good quality, apart from the gap in Major 1.
