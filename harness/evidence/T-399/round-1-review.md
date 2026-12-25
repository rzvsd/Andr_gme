# T-399 review, round 1 (independent reviewer)

harness:reviewer · 2026-12-25 · branch `join` · HEAD e937223 · scope `git diff 7764a4e..join -- src tests`

## Summary
- Blockers: 3 · Majors: 3 · Minors: 6
- `npx vitest run`: **51 files, 1878 passed, 0 failed** (exit 0).
- `npm run build`: **pass** (exit 0; only the old >500 kB chunk warning).
- Repo rules: no change under `dist/`, `android/`, `project overview/` in `7764a4e..join` or `origin/main_2..join` (`git diff --stat` empty). `dist/` is gitignored.
- A-372 spot rerun, island 5, 30 seeds (`sim/champ.mjs`): with the island's upgrades 19 / 30, without 1 / 30. This matches tuning.md (68 / 100 and 3 / 100).

The ids, the 0- and 1-based island maths, `normalizeProgress` idempotency for a worn champion, and challenge-link
fairness all check out (details below). But wearing a beaten champion, the main feature of the join, freezes the game
on three screens. It also breaks the workshop, and a dress-up of a champion is lost. The tests pass because no test
draws Home, the result screen, the match's POWER button or the workshop's COLOURS tab with a champion worn.

Scratch scripts and logs: `/tmp/t399rev/` (not committed). Browser checks ran on a dev server at 844x390.
Each check also ran with Dot as a control.

## Blockers

### B1. A worn champion freezes Home, so the app freezes on every launch, and freezes the result screen too
- Cause: `getHeroDef` sets `colors.tint: TINTS[member.id]` (src/scenes/versus/versusHeroLayer.js:52). `TINTS` holds only
  the eight family ids (src/theme/tokens.js:46-55), so a champion's tint is `undefined`.
  Home calls `lightPicture(look.tint, …)` (src/scenes/MenuScene.js:450). The result screen calls `drawAura` with
  `softLight(…TINTS[look]…)` (src/scenes/GameOverScene.js:913). Both reach `withAlpha(undefined)`, which returns
  `"undefined"`, and then `addColorStop("undefined")`, which throws.
- `Game.loop` catches the render error and calls `stop()` (src/core/Game.js:546-550, 560-580), so the game freezes.
  Home is the launch scene, so a save with a champion worn freezes at every start.
- Evidence (`/tmp/t399rev/champ-ui.log`, `/tmp/t399rev/sweep.log`):
  `krag menu {"running":false,"errs":["render: SyntaxError: Failed to execute 'addColorStop' on 'CanvasGradient': The value provided ('undefined') could not be parsed as a color. at …menuWorld.js:60 … lightPicture"]}`.
  The control `dot menu {"running":true,"errs":[]}` runs. `gameover-krag {"scene":"game_over","running":false}` shows the same error.
- Fix: in `getHeroDef`, fall back to `championPower(member.id)?.tint` (or a `TINTS` lookup that knows champions), and add a test that draws Home with a champion worn.

### B2. A match played as a champion freezes when POWER is full
- Cause: `drawPowerButton` uses `const tint = TINTS[this.kit.hero]` (src/scenes/TowerScene.js:878), which is `undefined` for `krag`.
  `withAlpha(undefined)` returns `"undefined"`, and `glow.addColorStop` throws.
  `TowerScene.js:825` (the power-name label) has the same lookup.
- Evidence: `match-krag-20s {"scene":"versus","running":false} … "render: SyntaxError: … addColorStop … at TowerScene.drawPowerButton (TowerScene.js:883)"`,
  with power state `{"phase":"play","charge":1,"kitHero":"krag"}`. The Dot control: `{"running":true}` at charge 1.
  The builder's still `match-as-krag-8s` was taken before the charge filled.
- Fix: use `tintOf` from src/tower/powerMoves.js:333 (export it), or `TINTS[id] ?? championPower(id)?.tint`, in both places.

### B3. The workshop's COLOURS and DESIGNS tabs freeze for a champion
- Cause: `drawGlowSwitch` calls `this.countOf(glowUpCard(this.hero))` (src/scenes/WorkshopScene.js:875). `glowUpCard("krag")` is `null`,
  so `cardProgress(null)` throws `Cannot read properties of null (reading 'target')` (src/hero/lantern/cards.js:127).
  The join made champions reachable here (`get open` now adds `ownedChampions`, WorkshopScene.js:241-243).
- Evidence (`/tmp/t399rev/ui3.log`): `workshop-krag-palette {"running":false,"errs":["render: TypeError: Cannot read properties of null (reading 'target') at cardProgress … at WorkshopScene.drawGlowSwitch"]}`.
  `workshop-krag-design` fails the same way. `workshop-krag-upgrades` and `workshop-krag-thing` run, and so does the control `workshop-dot-palette`.
- Fix: draw no NIGHT LIGHTS switch, and add no `glow` control, when `glowUpCard(hero)` is null (or hide the dress tabs for champions, see M3).

## Majors

### M1. From about island 51, one champion cannot be beaten even with the island's upgrades
- Cause: `championHearts` gives one champion `hp + floor(island / 5)` (src/config/levels.js:98). That bonus grows in a straight
  line, while the model player's hearts grow much more slowly (heart price 800·s): island 51 has 19 champion hearts against 9 for the player, island 101 has 33 against 13, island 201 has 60 against 20
  (`/tmp/t399rev/hearts.mjs`). Two-champion islands do not have this term (island 50: 6 + 6).
- Evidence: model player "after", Dot (`/tmp/t399rev/far.jsonl`, `far2.jsonl`):

  | island | wins |
  |---|---|
  | 31 | 29 / 30 |
  | 41 | 27 / 30 |
  | 45 | 10 / 20 |
  | 49 | 13 / 20 |
  | **51** | **0 / 30** |
  | 53 | 1 / 20 |
  | 55 | 1 / 20 |
  | 101 | 0 / 30 |
  | 201 | 0 / 30 |

  tuning.md tested one-champion islands only up to 25. A-372 checks islands 1, 2, 5, 10 and 50; 50 is a two-champion island.
- Fix: cap or slow the single-champion bonus (for example `min(3, floor(island / 5))`, or a bonus taken from the model kit), and add one-champion islands 51 and 101 to the ladder sims.

### M2. The gate adds up every coin the hero has ever had spent on it, so a second hero or a beaten champion stays gated for good
- `championNeed(island)` = the model's spend on arrival + half of the island's spend (src/config/championGate.js:73-76).
  That covers all earlier islands, not "half of what the island's coins buy" as the join claims.
  `gatedChampion` compares it with the coins spent on the **hero in use** only (championGate.js:80-87, levels.js:231).
- Measured against every coin the model player has earned up to that point (`/tmp/t399rev/need.mjs`):

  | island | gate need ÷ coins earned |
  |---|---|
  | 1 | 0.43 |
  | 2 | 0.70 |
  | 5 | 0.86 |
  | 10 | 0.91 |
  | 20 | 0.96 |
  | 50 | 0.98 |

  A player who splits coins across two heroes, or who switches to a newly beaten champion, meets every later champion with the
  extra hearts, unless they grind. A-372 shows that gated champions are won 0 to 3 times in 100. This works against the feature the join adds.
- Fix: count only the island's own coins (coins spent since the island began, on any hero), or measure against the hero's kit with a margin of one island. Add a test for a two-hero save.

### M3. A champion's dress-up is lost on the next load, though the workshop offers TOYS, COLOURS and DESIGNS for it
- Cause: `worldsOf` keeps only `ROSTER` ids (src/config/progress.js:212-216). `dressWorld(p, "krag", …)` writes `worlds.krag`,
  and `normalizeProgress` drops it. `WorkshopScene.store` saves and then reloads at once (WorkshopScene.js:279-283), so the change undoes itself.
- Evidence (`/tmp/t399rev/dress.mjs`): `after dress worlds.krag BA` / `after normalize worlds.krag undefined colour now default`.
  The control `dot … BAEEQAN5` is kept.
- Fix: let `worldsOf` accept `CHAMPION_ROSTER` ids too (and check that champion rigs draw toys), or hide the dress tabs for champions.

## Minors
- m1. A crafted link to level 999990 runs `modelKit` for 99,999 islands: 473 ms cold and 27 MB of heap that stays (`/tmp/t399rev/heap.mjs`).
  Nothing in normal play gets near this, because `LevelsScene` stops at next + AHEAD. Fix: cap the model island where the steps reach `STEPS_LIMIT` (about 10k), or keep only the last kit.
- m2. `spentOn` steps through each step: 4.8 ms for 9999 steps on each track, and `championNeed` calls it 3 times. It is called only on level pick and match setup,
  never per frame (callers: LevelsScene.js:153, TowerScene.js:119). Fix: a closed form for the straight-line prices.
- m3. The intro's second line says `UPGRADE` inside the match (`levelSetup`, levels.js:208-209; seen in `lvl10-gated-1000.png`).
  A friend on a challenge link sees it too and cannot act on it. Fix: say it on the ticket only, and keep the map name in the match.
- m4. `powerShow` has no show for a champion (src/ui/powerShow.js:168), so the workshop's UPGRADES tab draws nothing behind a champion. Fix: fall back to `SHOWS[championPower(id)?.move]`.
- m5. With a champion worn, the hall opened without a payload shows the HEROES wing (a new hero, or Dot), not the worn champion (HallScene.js:166-172).
  Fix: open the champions' wing when `equipped.hero` is a champion.
- m6. `worldsOf` builds a world for a worn champion from an old hat or palette, and drops it on the next pass. That breaks idempotency, but only for impossible legacy saves. M3's fix covers it.

## Checked and fine (evidence)
- Tiered ids: `ownedChampions` and `beatenChampions` return base ids only. `isUnlocked(p,"hero","krag-2")` is false,
  `equip` refuses it, and `normalizeProgress({equipped:{hero:"krag-2"}})` gives `dot`.
  `powerOf("krag-2")` gives LAVA SLAM, and `powerGlyph` and `moveOf` split on "-". Bolt's count is capped at 9, under its 10 star props.
- `normalizeProgress` is idempotent for a save with krag worn and krag upgrades (`idempotent true`). An unowned worn champion
  falls back to `dot`. `stepsOf(p, def.id)` equals `stepsOf(p, "krag")`, so the match kit and the gate read the same steps.
- Island maths: `championGate` uses `round(n/10)` (1-based) and `levels.js` uses `chapter + 1`, so they agree. `islandCoins(k)` takes a
  0-based k, and `modelKit` passes k from 0. The ladder's `championCount` equals stream B's `countOf`, so `championsOf` without
  a count function deals the same champions.
- Challenge links: the sender's gate uses `stepsOf(p, equipped.hero)`, which is the `this.upgrades` the link carries, together with `level.ease`. The friend gets
  `gatedChampion(easedLevel(n, ease), link upgrades ?? NO_STEPS)`, the same match. LEVEL_RULES 3 has never been public
  (pages deploys `main_2`, which has rules 2).
- Entrance: levels 10 and 20 move from intro to play (`phase:"play"` at 8-9 s). The intro names "BOLT + ECLIPSE · 2 CHAMPIONS · 3 + 3 HEARTS",
  and it fits at 844x390. A score pill with more than 10 hit points draws one bar. The MEDALS tab draws the shelf and the count `1 / 12`.
- No scene calls `levelForPlayer` per frame.
