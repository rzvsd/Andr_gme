# T-407 Daily gift

## Try 1
harness:verifier · 2026-12-26 08:30 UTC · branch claude/project-thread-4o8trc · HEAD 6ff4539 · changed (staged): harness/TASKS.md harness/design/lobby.md harness/evidence/T-407/ src/config/{dailyGift,progress}.js src/scenes/MenuScene.js src/ui/{lobbyParts,words}.js tests/{dailyGift,home}.test.js tests/helpers/menuScreens.js

Verdict: **fail** (row 2h only; a small fix). A-407 itself holds: one gift for each day of the phone, and a missed day takes nothing away.

Rows 2 and 3 ran on the frozen copy on port 5174, which has the same `src` and `tests` as the repo (`diff -rq`: no difference). Script: `try-1-gift.mjs`; each name in brackets is a `##` part of the log.

| Check | Command | Result | Evidence |
|---|---|---|---|
| 1a. The test | `npx vitest run tests/dailyGift.test.js` | pass | `try-1-test.log`: "Tests  13 passed (13)" |
| 1b. It fails when the rule is broken | `node try-1-mutate.mjs`: 9 mutations on a copy, among them a missed day resets the count, twice a day, the field lost in normalizeProgress | pass | `try-1-mutations.log`: every one exit 1; the copy without a change 13 passed |
| 2a. Waits, one tap, coins once, shown = saved, then the bubble leads on | [one] | pass | `try-1-gift-844.log`: 200 to 240, shown 240, saved 240; NEXT GIFT / TOMORROW, then NEW HERO, its tap opens the heroes; the same after a return and a reload |
| 2b. break: two taps (0 to 1500 ms apart), two fingers, Enter twice | [double, doubleslow, doublegap, twofingers, keys] | pass | 240 every time. See note 1 |
| 2c. break: poke the hero, open MAP, PLAY, reload while the coins fly | [hero, leave, play, reload] | pass | 240 every time. A poke or a reload before the tap has gone through leaves the gift waiting: 200, nothing lost |
| 2d. break: midnight with Home open | [midnight, midnightdue] | pass | taken on the 26th: DAILY GIFT 3/7 stands there by itself after midnight. Taken 9 s after midnight it counts for the 26th, that of the 27th comes within a minute |
| 2e. break: the clock set back a day | [clockback] | pass | one gift for each change of the date, no crash, nothing lost. See note 2 |
| 2f. Old save without the field, version 1 save, 9 damaged fields, a save that cannot be read | [old, v1, damaged] | pass | gift 1/7 and one payment; no page error. See note 3 |
| 2g. A phone that refuses to save | [refuse] | pass | NOT SAVED / ON THIS PHONE, coins stay 200, saved 200; a second tap the same; with room again the tap pays once |
| 2h. break: the same phone on a new day | [refusetoday, refuseday] | fail | expected only the bubble to change / saw the Daily Duel card go from "LIGHTS ON SOON", no goal lit, to "WON 3-1", two goals lit: those of yesterday, while `today` is 2026-12-27. `try-1-844-FAIL-refused-today-before.png`, `-after.png` |
| 2i. REDUCE FLASHING | [calm, calmdouble] | pass | nothing flies, 240 at once |
| 2j. A fresh player | [fresh] | pass | "4 STARS TO GO", no gift. `try-1-844-fresh.png` |
| 2k. Gift due after a win | [won, wontap] | pass | stars 40 to 44 and coins 200 to 380 fly in, the gift waits, then 420. After a first match: 4 stars, 120 coins, then DAILY GIFT 1/7. A tap during that show pays once |
| 3. 844x390 and 667x375 | [one, big, refuse, far], boxes of all labels, stills looked at | pass | `try-1-gift-667.log`: "bad":[] everywhere, up to BIG GIFT 7/7 / +1100 COINS. The one hit at 844 is the coin count above a million, not of this change |
| 4. Words for children | read | pass | DAILY GIFT 2/7, BIG GIFT 7/7, +40 COINS, NEXT GIFT, BIG GIFT, TOMORROW. Nothing lost, bought, random or scolded; the amount shown is the amount paid |
| 5. Full suite, site build | not run again, as asked | unproven here | the word of the builder (1,960 passed). The site build is in /tmp/aud/build.txt: "built in 3.95s". The only suite log I found, /tmp/aud/full.txt of 08:11, says "11 failed, 1949 passed"; that log is older than the last test edits (08:11:59): its 11 were all in tests/home.test.js, which passes now, see `try-1-home-test.log`. Save the log of the later run here |

Cause of 2h: `openGift()` in `src/scenes/MenuScene.js` sets `this.progress = loadProgress()` before it asks `progressSaved()`. On a phone that refuses, the storage still holds yesterday, and the day that `openDay()` opened in memory is gone. A gift is due just when the day is new, so such a phone meets this at the first tap of each day after a played day. Fix: read the progress only after the save is known to be good. A test: refuse before Home opens, on the day after a Daily that was won.

Notes (not in the verdict)
1. A second tap 160 ms or later after the first opens another screen (here the heroes), while the bubble still says NEXT GIFT / TOMORROW. The coins are right, but a child who taps twice misses the show. `openGift` could leave the bubble without a tap until it has turned. One gap (300 ms) stayed on Home.
2. Clock 26, 25, 26, 25, 26 gives five gifts, so three on "the 26th". The file says that a day is the day of the phone; it hurts nobody and no one is locked out. The owner may accept it.
3. A damaged count of 1e999 shows "DAILY GIFT NaN/7" once; the tap pays 40 and the save is whole again.

## Try 2
harness:verifier · 2026-12-26 09:40 UTC · branch claude/project-thread-4o8trc · HEAD 6ff4539 · changed (staged): harness/TASKS.md harness/design/lobby.md harness/evidence/T-407/ src/config/{dailyGift,progress}.js src/scenes/MenuScene.js src/ui/{lobbyParts,words}.js tests/{dailyGift,home}.test.js tests/helpers/menuScreens.js

Verdict: **pass**. The fault of try 1 (row 2h) and the two small faults of the wide review are gone, and the gift itself works as before.

Rows 2 to 6 ran at 844x390 on the frozen copy on port 5174; its `src` and `tests` are those of the repo (`diff -rq`: no difference). Script: `try-2-gift.mjs`; each name in brackets is a `##` part of a log. No page error in any run.

| Check | Command | Result | Evidence |
|---|---|---|---|
| 1. The tests | `npx vitest run tests/dailyGift.test.js tests/home.test.js` | pass | `try-2-test.log`: "Tests  96 passed (96)" |
| 2. (row 2h again) A phone that refuses to save, on a new day | [r2_refused], Home entered on the 27th, and Home open over midnight | pass | `try-2-r2_refused.log`, `-b.log`: DAILY GIFT 3/7 to NOT SAVED / ON THIS PHONE; day, goals (none done), Daily (not played) and 200 coins the same after both taps; with room again the tap pays 40. `try-2-844-refused-home-before.png`, `-after.png`: the TODAY card stays "LIGHTS ON SOON". See note 1 |
| 3a. A double tap takes one gift and stays on Home | [r3_double], 9 gaps, measured 123 to 800 ms | pass | `try-2-r3_double,r3_tomorrow.log`: MenuScene and 240 every time |
| 3b. One tap on TOMORROW ends the show; the next tap leads on | [r3_tomorrow] | pass | same log: MenuScene, NEW HERO, 240; the next tap opens HallScene (the heroes). `try-2-844-tomorrow.png` |
| 4. The gift tapped 230 to 1513 ms after a won match led Home | [r4_cheer], 7 moments and once without a tap | pass | `try-2-r4_cheer-b.log`: the win pose ends by itself 1591 to 1854 ms after arriving, without a tap at 1596 ms; at 4 s and at the end the hero stands at rest in all. 380 to 420 coins, once. `try-2-844-cheer-null-end.png`, `try-2-844-cheer-600-end.png`: the same pose |
| 5. One gift from start to end; same day, next day, a week later | [r5_life] | pass | `try-2-r5_life,r6_break.log`: 200 to 240 (saved = shown), NEXT GIFT / TOMORROW, then NEW HERO, its tap opens the heroes; same day after a reload no gift; 27th gift 3/7, 280; 3 January gift 4/7, 320 |
| 6a. break: 12 taps in a row on the bubble | [r6_break] | pass | same log: MenuScene, 240 |
| 6b. break: the gift taken in a second window, then tapped in the first | [r6_break] | pass | same log: not paid twice (saved 240). See note 2 |
| 7. Full suite, site build | not run again, as asked | read only | `try-2-suite.log`: "Tests  1967 passed (1967)"; the site build is the word of the builder |

Notes (not in the verdict)
1. "rest same: false" in the logs of row 2 is the script, not the game: the lobby at rest draws other places ahead, which fills the log of words it reads. The saved state in the scene was the same each time, and so are the stills.
2. In 6b the first window keeps "DAILY GIFT 2/7" and 200, and a tap there does nothing until Home is opened again. Only a browser with two windows can meet this, not the Android app.
3. Notes 2 and 3 of try 1 (the clock set back and forth, a damaged count) were not looked at again.
