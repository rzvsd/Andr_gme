# T-207 round 1, behaviour review (2026-12-19)

Result: **fail**. 0 blockers, 1 major, 5 minors. Behaviour score: **3.5 / 5** (pass is 4.5).
The save and the rules are correct. The game that a player sees in this checkout is not: every chosen hero becomes PUDD.

## What I checked
| Check | Result |
|---|---|
| Full `npm test`, run by me | 23 files, 310 tests pass |
| `npm run build` | not run by me, so as not to write `dist/`; I read `try-1-build.log` (exit 0) |
| Browser at 844x390, port 5189, code as it is in the checkout (`PLAIN=1`), v1 save with Chonk | 0 page errors; the save is right, the picture is wrong (finding 1) |
| Browser with the handoff edits | not run by me; I read `try-1-run-handoff.log` and `sheet-plain-vs-handoff.png` |
| My own probe of `progress.js`, `roster.js` and `itemNames.js` in Node | used in the findings below |
| v1 to v2, old ids written again, versionless save, broken JSON, storage that throws on read and write | no crash, no unlock lost |
| Audits in `harness/research/` | the folder does not exist; I used the flows Home, Locker, match, Daily Duel, Result |

## Findings

### 1. MAJOR: every equipped hero is drawn and named PUDD
- Where: `src/config/progress.js` (`normalizeProgress`, `equip`, `DAILY_HEROES`), seen through `src/scenes/versus/versusHeroLayer.js` (`getHeroDef`) and `src/scenes/LockerScene.js:14`. Renders: `plain-1-home.png`, `plain-2-locker.png`, `plain-3-locker-fizz-on.png`, `plain-5-result.png`. My own run gave the same.
- Wrong: the save now holds `bonkle`, `lug`, `fizz`, `taper`. `getHeroDef` knows only the old ids and falls back to PUDD. So:
  - A player with Chonk or Ninja sees PUDD on Home, in the Locker and on the Result screen. The match builds its fighter with the same function.
  - A tap on NINJA in the Locker saves `fizz`, but the stage still shows PUDD and no tile shows ON. The pick looks broken.
  - PUDD and CHONK, which are free, show NEW, also after a visit. VECTOR shows a lock with no star number.
  - The Star Road says "NEXT: HERO PUDD", and the unlock reveal says "NEW HERO PUDD".
  - The bot of every Daily Duel is PUDD (2026-12-19 to 21 are fizz, lug, taper).
- This worked before the WP. The builder found it and says the edits "must land with this change". They are not in the checkout, and T-208 and T-209 come 4 and 5 waves later.
- Fix: land the edits of `handoff.vite.mjs` in the same commit: the id lookup in `getHeroDef`, the `HEROES` list in `LockerScene.js`, and the two `TowerScene.js` edits. These files are outside the WP's `owns`, so the orchestrator must apply them or widen `owns`. Then run `run.mjs` again without the handoff plugin.

### 2. MINOR: the new bot pick and the `met` list are not connected to the match
- Where: `src/scenes/TowerScene.js:96` and the `recordMatch` call at line 318; `src/hero/roster.js` (`pickBotCreature`).
- Wrong: nothing in `src/` calls `pickBotCreature`, and the scene does not pass `botHero`. After a real match `met` is `[]` (my run and `try-1-run-plain.log`). No later task in `TASKS.md` names this wiring, so it can be lost.
- Fix: the two `TowerScene.js` edits of the handoff, or a line in the task that will do it.

### 3. MINOR: a creature earned by an old save stays NEW after the Locker visit
- Where: `src/config/progress.js` (`isUnlocked` against `unlocked`), `src/scenes/LockerScene.js:55` and `:130`.
- Wrong: `kindled` gives Taper at once to a v1 save with 45 stars, but `hero:taper` enters `unlocked` only after the next match. The Locker copies `unlocked` to `seen`, so Taper is still NEW on the next visit, and the Home dot does not show. The same save shows TOP HAT (22 stars) locked with 45 stars until the next match.
- Fix: run `applyUnlocks` when a v1 save is loaded, or add the kindled ids to `seen` in the Locker (T-209).

### 4. MINOR: the 80 star step promises a hero that cannot appear yet
- Where: `src/config/progress.js` (`ROAD`, `applyUnlocks`), `src/ui/itemNames.js` (`itemName`).
- Wrong: from 65 to 79 stars the road names Dottle as PUDD, also with the handoff edits, because Dottle has no def. At 80 stars the result gives nothing. Before, 80 gave TOP HAT. This lasts until T-210.
- Fix: read hero names from `ROSTER` in `itemName`, and do not release a build before T-210. Or let `roadProgress` skip a hero step that is not `ready`.

### 5. MINOR: a failed backup write is ignored
- Where: `src/config/progress.js`, `saveProgress`.
- Wrong: `save` returns false when storage fails, but the code does not look at it. In my probe the backup write failed, the version 2 save then replaced the version 1 save, and the backup was never tried again. The migration itself loses nothing, so this only removes the safety net.
- Fix: check the return value. If the backup failed, do not replace the version 1 save in that call, so the next save tries again.

### 6. MINOR: unknown hero ids in `heroWins` count for Glint
- Where: `src/hero/roster.js` (`variety`), `src/config/progress.js` (`winsByCreature`).
- Wrong: `heroWins: { junk: 1, foo: 2, bar: 3 }` passes the repair and kindles Glint. Only a damaged or edited save can do this.
- Fix: count only ids that are in `ROSTER`.

## What is good
- The id map is safe to repeat, in `unlocked`, `seen`, `equipped`, `heroWins`, `met` and `glowUps`.
- The backup equals the v1 save byte for byte in the browser, and a later v1 save does not replace it.
- The past daily seeds keep their bot index. A late Daily Duel still does not use the new day's try.
