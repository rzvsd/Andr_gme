# T-399 review, round 3 (independent reviewer)

harness:reviewer · 2026-12-25 · branch `join` · HEAD e069592 · scope `git show e069592 -- src tests` and `git diff 7764a4e..join -- src tests`

## Summary
- Blockers: 0 · Majors: 0 · Minors: 7 (3 new, 4 carried over)
- `npx vitest run`: **51 files, 1881 passed, 0 failed** (exit 0).
- `npm run build`: **pass** (exit 0; only the old >500 kB chunk warning).
- Working tree clean after review; no change under `dist/` (ignored), `android/`, `project overview/`.
- Scratch scripts, logs and 48 screenshots: `/tmp/t399r3/` (not committed): `sweep.log`, `result.log`, `fixes.log`, `match.log`,
  `hall.log`, `gift2.log`, `nt.log`, `testgap.log`, `shots/*.png`. Viewport 844x390.
- Dev server: port 5173 was already held by a vite started at 11:05:08 that this review did not start (left alone).
  This review ran its own `npx vite --port 5174 --strictPort` on the same checkout and stopped it at the end.

## Round-2 findings

| ID | Status | Evidence |
|---|---|---|
| N1 Home at launch / Result froze with a champion worn | **Fixed** | `sweep.log`: app start (reload) with each of the 8 champions worn, matches 6 and 12, krag also 0/4/18/30: all `scene menu, running true, render ok, errs []`. `shots/launch-krag-m12.png` shows Home with KRAG and the TOY · MOON bubble. Result with no card and no gift (2nd loss, free duel and level 61): `running true, render ok` (`result.log`, `shots/result-level61-loss-2nd.png` shows NEXT GIFT). `nt.log`: `nextThing`/`nearestPrize`/`nextPrize` for 8 champions x matches 0-39 x levels 60/80/120 x coins 0/300/99999: `ok 2880 bad 0`. |
| N2 PUT IT ON with a champion worn | **Fixed** | Real result key (`gift2.log`): level 50 win, krag worn, gift `thing:mill`, key `PUT IT ON` → workshop `hero dot, tab thing, pointed mill`; save: `equipped.hero dot`, Dot's world has `mill`, `upgrades.krag` kept. In-page `useGift` + save/load (`fixes.log`): krag and zorg with `palette:mint`, `design:2`, `thing:rocket` → Dot wears it after load, workshop opens on Dot with the item pointed; Dot control identical. |
| n3 workshop tab across a champion | **Fixed** | `fixes.log` walk next from Dot/COLOURS: `... gulp:palette krag:upgrades ... zorg:upgrades dot:palette clunk:palette ...`; walk prev the same. |
| n4 beaten champions gated | **Fixed** | `fixes.log`: levels 60 replay n10/n20 with 99999 coins → `short false, extra 0`; levels 9 n10 → `short true, extra 3`; levels 19 n20 → `extra 2`; levels 9 coins 0 → `extra 0`. |
| m5 hall opens on a worn champion | **Fixed** | `fixes.log`: krag worn, no payload → `wing champions, chosen 0`; zorg → `chosen 7`; `{tab:"heroes"}` → heroes wing; Dot → heroes. |
| n6 stale comment | Fixed | championGate.js:16 now names island 25. |
| n5, m1, m3, m4 | Open (carried, below) | not touched by e069592. |

## Hunt: a worn champion against every screen

All rows `running true, render ok`, no `game:error`, no page errors, `upgrades.krag` and `levels` unchanged unless the match changed them.
- Scenes (`sweep.log`, krag and zorg worn): menu; hall none / heroes / champions / medals / `{hero:dot}` / `{hero:zorg}`; workshop none / palette / design / thing / upgrades / palette+item; levels; road; book; duel; settings; versus level 61, level 60, level 10, free, daily.
- Match (`match.log`, krag L61, krag L60, zorg daily, maw free, eclipse L20): intro, pause (overlay drawn), pause sfx toggles, resume, Escape x2, POWER charge 1, knockout replay and the next round, 12 s of bot play (natural knockouts and replays), QUIT from pause → menu.
- Result (`result.log`, krag worn, real `TowerScene.finish`): free duel win / loss / 2nd loss; level 61 first win / loss / 2nd loss; champion level 20 win / loss; champion level 60 win; daily win / loss; challenge link `2.3.10.0s…` win / loss; first-ever win. Then each key on each (73 presses: rematch, play, as, menu, prize, slot:0-2, toys): all land running.
- Hall (`hall.log`): use each of the 8 champions in turn, medals and heroes wings with zorg worn, PLAY → versus. Workshop: 5 buys for krag, reload → `krag {power 2, charge 1, hearts 1, speed 1}`, coins 4480 kept.
- Grep of family-only lookups: `TINTS[` (recordsPage.js:292, menuWorld.js:342, lanternCard.js:54/173/175/327), `POD_COLORS[` (GameOverScene.js:799 `guest`, LevelsScene.js:436 `kind === "hero"`) take card creatures, family heroes or `heroOrder()` only; `glowUpCard` callers (nextThing.js:146 now guarded, WorkshopScene.js:581/881 behind `peek` / the palette tab a champion never gets, `glowUpOpen` null-safe); `worldOf`/`dressWorld` with a champion id return the first world and never save it except via WorkshopScene's cosmetic tabs (hidden) and useGift (now Dot). `SHOWS[` returns early (m4). No champion reaches a throwing lookup.

## Blockers
None.

## Majors
None.

## Minors
New:
- r1. Links to a cosmetic workshop tab land on the champion's UPGRADES tab, where the thing is not shown: Result's MAKE A TOY BIGGER key (`GameOverScene.js:304`, `{ tab: "thing" }`) and a design or colour gift in a slot (`openGift` → `wayTo`, `src/config/gifts.js:45`).
  Evidence `result.log`: `press champ20-win/slot:1 … workshop {"hero":"krag","tab":"upgrades","pointed":null}`, `press duel-win/toys … krag upgrades`; `shots/gift-result-krag.png` shows the key.
  Fix: in `WorkshopScene.onEnter` (WorkshopScene.js:152-155) open on `"dot"` when the worn hero is a champion and the payload asks for palette / design / thing or an item.
- r2. The picture of a colour or design gift is drawn on the champion in use: `lookWith` (`src/scenes/versus/versusHeroLayer.js:31-35`) builds `krag~AF`, so the level-70 ticket shows a cropped KRAG for GIVES A DESIGN CHECKS, while the gift goes on Dot.
  Evidence `shots/ticket70-krag.png` against `shots/ticket70-dot.png`. Fix: in `lookWith` use `championEntry(hero) ? "dot" : hero`, the rule of `useGift`.
- r3. The N2 test does not test what it says: `tests/joinedChampion.test.js:65-68` uses `sunset`, which that save has not unlocked, so `dressWorld` refuses and Dot keeps `colour default`; the test passes on `equipped.hero` alone (`testgap.log`: `unlocked sunset false hero dot dot colour default`). It also shows that a refused gift still swaps the champion for Dot (no real flow hands an unearned gift, so low impact).
  Fix: put `palette:sunset` in `unlocked` and assert `worldOf(p, "dot").colour === "sunset"`; in `useGift` equip Dot only when `dressWorld` changed the save. No tests cover n3 or m5 either.

Carried from round 2, unchanged:
- n5. A loss to the champion pays `lossCoins`, which can carry a player over the coins need (championGate.js:64-67). tuning.md has no line about it. Fix: count coins only from levels 1-9 of the island, or add the line.
- m1. A crafted far level still runs `modelKit` for every island below it (`levels.js:98` via `modelSteps`).
- m3. The match intro / ticket says `UPGRADE` (`levels.js:210`), also to a friend on a link with `s`.
- m4. Workshop UPGRADES draws no power show behind a champion: `powerShow` returns at `powerShow.js:168` for `SHOWS[krag]` (WorkshopScene.js:573).
