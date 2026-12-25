# T-399 review, round 2 (independent reviewer)

harness:reviewer · 2026-12-25 · branch `join` · HEAD 2b1f5e5 · scope `git show 2b1f5e5 -- src tests` and `git diff 7764a4e..join -- src tests`

## Summary
- Blockers: 1 · Majors: 1 · Minors: 8 (4 new, 4 carried over from round 1)
- `npx vitest run`: **51 files, 1879 passed, 0 failed** (exit 0).
- `npm run build`: **pass** (exit 0; only the old >500 kB chunk warning).
- Repo rules: no change under `dist/`, `android/`, `project overview/` in the fix commit. Working tree clean after review.
- Scratch scripts, logs and screenshots: `/tmp/t399r2/` (not committed): `rt.log`, `rt2.log`, `sweep.log`, `sim51.jsonl`, `shots/*.png`.
  Browser checks ran on a dev server at 844x390 (sweep at 800x360). Each check also ran with Dot as a control.

## Round-1 findings

| ID | Status | Evidence |
|---|---|---|
| B1 Home / result with a champion worn | **Tint part fixed, B1 still open** (new cause, see N1) | `rt.log`: `home-krag-m4 {"running":true}`; `rt2.log`: result after a loss *with* a card runs. But Home at launch and the result without a card still freeze (N1). |
| B2 POWER full as a champion | Fixed | `rt.log`: `match-krag-full {"phase":"play","charge":1,"kitHero":"krag"}`, running true; `shots/match-krag-full.png` shows the orange LAVA SLAM button. |
| B3 workshop COLOURS / DESIGNS for a champion | Fixed | `ws-krag-palette` and `ws-krag-design` open on `tab:"upgrades"`, running true; controls `back, stars, home, prev, next` (no tab controls); 30 Tab presses, no error; Escape goes to `hall`. `shots/ws-krag-palette.png`: one UPGRADES tab, layout fine. |
| M1 lone champions past island 50 | Fixed | Spot rerun of `sim/champ.mjs`, 10 seeds: island 51 after 14 hearts **9 / 10**, held back 20 hearts 0 / 10; island 101 after 22 hearts **10 / 10**, held back 32 hearts 0 / 10 (`sim51.jsonl`). Matches tuning.md (25 / 30, 30 / 30). |
| M2 gate uses coins in hand | Fixed | Ticket of level 10: coins 0 → `[6] TOWER`, 400 → `[6] TOWER`, 2000 → `[9] extra 3 UPGRADE` (`rt.log`, `shots/levels-pick10-c2000.png`). Odd saves: coins `NaN`, `"abc"`, `null`, `-5`, missing on the raw object → not short, no throw (`link.mjs`). Link flow at runtime: gated match `extra 3, hp [9]` → result link `2.3.10.0s.clunk.31.1011` → friend opens it: `extra 3, hp [9]`; the same link without `s`: `extra 0, hp [6]` (`rt2.log`). |
| M3 champion dress-up | **Partly**: workshop tabs hidden, but a gift's PUT IT ON still dresses the champion and is lost (N2) | `gift.mjs` |

Challenge link format (fresh checks, `link.mjs`): canonical; `0s` and `1s` round-trip; `0S`, `0ss`, `s`, `s0`, `9s`, and `s` on a non-champion level (11) are refused; rules-2 links (`2.2.10.0…`, `2.2.10.0s…`) are refused as before; a rules-3 link without `s` reads as before (`short` absent). `origin/main_2` (what pages deploys) still has `LEVEL_RULES = 2`, so no public rules-3 link exists. GameOverScene writes `short:false` for every other level and the encoder drops it.

Scene sweep with krag worn (`sweep.log`, matches 4): menu, hall, hall krag, workshop, levels, road ×2, book, settings, duel, free versus, level 10, daily: all running, no loop errors. Other `TINTS[...]` lookups that remain (`recordsPage.js:292`, `menuWorld.js:342`, `lanternCard.js:54/173/175/327`) take family ids only.

## Blockers

### N1. A worn champion still freezes Home (also at launch) and the result screen: `nightLights` reads a night-lights card a champion does not have
- Cause: `nightLights` does `const { count, target } = glowUpCard(hero)` for the hero in use (src/config/nextThing.js:146). `glowUpCard("krag")` is `null` (champions have no night lights), so it throws `Cannot destructure property 'count' of 'glowUpCard(...)' as it is null`.
  `nearestPrize` always evaluates it (nextThing.js:153).
  - Home: `nextThing` falls through to `nearestPrize` whenever nothing new, no upgrade and no near goal is offered. This is common: `upgradeReady` is skipped on every even match count (nextThing.js:76), and new items are skipped on every 3rd match (nextThing.js:158). `MenuScene.buildControls` (MenuScene.js:279) runs in `onEnter`, so `switchScene` throws.
  - Result: `nextPrize` (resultParts.js:100) is called in render at GameOverScene.js:600 and :630 whenever the match gave no card and no gift. The loop catches the error and stops.
- Evidence:
  - `node /tmp/t399r2/nt.mjs`: krag with matches 6 or 12 → `THROWS`. Dot with the same save → `road:thing:moon`.
  - `rt.log`: `launch-krag-m12 {"scene":"menu","running":false,"hero":"krag"} errors: ["TypeError: Cannot destructure property 'count' of 'glowUpCard(...)' as it is null."]`. `shots/launch-krag-m12.png` is a black screen. This is the app's start with that save.
  - `rt2.log`: `result 2nd loss krag {"running":false} {"card":false,"gift":false,"errs":["render: TypeError: Cannot destructure property 'count' … at nightLights … at nearestPrize … at nextPrize (resultParts.js:100)"]}`. Control `result 2nd loss dot {"running":true}`. `shots/result2-krag.png` is frozen half drawn.
  - The builder's still `worn-krag-result.png` was a first loss, which gives a card, so it never reached `nextPrize`. `worn-krag-home.png` used matches 4.
- Fix: in `nightLights`, `const card = glowUpCard(hero); if (!card) return null;`. Add a test that runs `nextThing` / `nearestPrize` for a worn champion at matches 6, and draws the result without a card.

## Majors

### N2. PUT IT ON for a toy, colour or design gift does nothing while a champion is worn, and leads to a page without the gift
- Cause: `useGift` dresses `progress.equipped.hero` (src/config/gifts.js:32-34). For krag that writes `worlds.krag`, and `worldsOf` drops it on the next load (src/config/progress.js:212-216; round-1 M3). `wayTo` then opens `workshop {tab:"palette", item}` (gifts.js:42), which for a champion is now forced to UPGRADES (WorkshopScene.js:331), so `pointAt(item)` is skipped (WorkshopScene.js:168).
  The callers are the result screen (GameOverScene.js:377, `pressPrize`) and the road (RoadScene.js:392). `giftKey` still says `PUT IT ON` (resultParts.js:93).
- Evidence (`node /tmp/t399r2/gift.mjs`): `krag … gift mint useGift colour mint after save+load default`, against the control `dot … after save+load mint`.
- Fix: when the worn hero is a champion, put the gift on the first family hero (or the last family hero worn) and open that hero's workshop page, or show `SEE IT` instead of `PUT IT ON` with no `useGift`. Add a test for each.

## Minors
New:
- n3. Walking the workshop from Dot on COLOURS past a champion leaves the family heroes after it on UPGRADES. `setTab` stores the forced `"upgrades"` (WorkshopScene.js:331), and `store` re-applies `this.tab` (WorkshopScene.js:286).
  Evidence (`rt.log`): `walk next clunk:palette … nap:palette krag:upgrades dot:upgrades clunk:upgrades …`. Fix: keep the asked tab in its own field (`this.askedTab`), and use the forced tab only while a champion is shown.
- n4. The coins-in-hand gate also holds back replays of champions already beaten. `championShort` does not look at `nextLevel(p)` (src/config/championGate.js:64-65), so a player holding 540+ coins who replays level 10 meets 9 hearts and sees `UPGRADE`.
  Fix: gate only `n >= nextLevel(p)` (as `levelEase` only eases the next level).
- n5. A loss to the champion pays `lossCoins` (20 on island 1 against a need of 540), so a player just under the need can cross it by losing, and the champion gains 3 hearts for the next try.
  The ticket says UPGRADE, so spending fixes it, but the jump is not told. Fix: use the coins held when the island's level 9 was first won, or count only coins from levels 1-9. At least add a line about it to tuning.md.
- n6. Stale comment at src/config/championGate.js:16: "3 more of 14 on island 51 still let 10 in 30 win". `runs/round1-fix-summary.txt` shows that 14 → 10 / 30 is island 25, and island 51 had 14 hearts *with* upgrades (18 held back: 1 / 30).
  Fix: "3 more on island 25 (14 hearts) still let 10 in 30 win".

Carried from round 1, unchanged:
- m1. A crafted far level still runs `modelKit` for every island below it: `championHearts` calls `modelSteps` (levels.js:98). (m2 is gone with `spentOn`.)
- m3. The match intro still says `UPGRADE` (levels.js:210), now also for a friend on a link with `s`, who cannot act on it.
- m4. The workshop UPGRADES tab draws no power show behind a champion: `powerShow(ctx, hero, …)` (WorkshopScene.js:573) misses `SHOWS[krag]` (powerShow.js:168).
- m5. Confirmed at runtime: the hall without a payload, with krag worn, opens the HEROES wing on `zip` (`rt.log`: `hall-krag … "hero":"zip"`, `{"wing":"heroes"}`).

## Checked and fine
- `heroTint` covers family ids, champion ids and tier ids (`frost-2`). Every former `TINTS[hero]` in the match, result and hero layer now goes through it. The POWER label and button draw at charge 1.
- No caller of `gatedChampion` still passes a steps object: TowerScene, levels.js, sim/champ.mjs and sim/scan.mjs all pass a boolean.
- `short` flows from `TowerScene.level.extra` → result payload `level.short` → `outgoingChallenge` → `encodeChallenge`, and back from `decodeChallenge` → `TowerScene` → `gatedChampion`, as one match (runtime, above).
- The one-tab workshop frame: UPGRADES is lit, there are no tab controls, the stars stay, and the coins pill is not a control (it is the shown page). Android back (Escape) goes to the hall. Keyboard focus cycles without error.
