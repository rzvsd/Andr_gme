# T-408 Weekly event island

## Try 1
harness:verifier · 2026-12-26 11:04 UTC · branch claude/project-thread-4o8trc · HEAD 0fd8423 · changed (staged): docs/{ARCHITECTURE,PRIVACY,STORE}.md harness/TASKS.md harness/design/lobby.md harness/evidence/T-408/ scripts/design-lint.mjs src/config/{eventDuel,marks,playCounts,progress,weeklyEvent}.js src/core/nav.js src/hero/dots/world.js src/main.js src/scenes/{Event,GameOver,Levels,Menu,Tower,Workshop}Scene.js src/ui/{islandWorld,lobbyParts,resultParts,words}.js tests/{duel,frame,levels,marks,nav,weeklyEvent,words}.test.js

Verdict: **fail** (row 5b only; a small fix). A-408 itself holds: one twist, three maps and one colour for everybody in a week, another one on Monday, reachable from Home.

Rows 2 to 6 ran on the frozen copy on port 5174, which has the same `src` and `tests` as the repo (`diff -rq`: no difference). Script: `try-1-event.mjs`; a name in brackets is its case, the log is `try-1-<width>-<case>.log`. Matches are ended with `s.finish`, not played. No page error in any run; no request left localhost.

| Check | Command | Result | Evidence |
|---|---|---|---|
| 1a. The test | `npx vitest run tests/weeklyEvent.test.js` | pass | `try-1-test.log`: "Tests  37 passed (37)" |
| 1b. Full suite | `npx vitest run` | pass | `try-1-full-suite.log`: "Tests  2010 passed (2010)" |
| 2a. The door on Home, 844 and 667 | [door], 0, 1, 2, 3 matches | pass | no door at 0, 1, 2; at 3 EVENT / NEW, its tap opens the island. `try-1-844-door-3.png`. The tab of MAP before that says PLAY 3 MATCHES and its PLAY starts the level: `try-1-844-notopen.png` |
| 2b. Three wins through real Results, a loss between, 844 and 667 | [flow] | pass | duel 1 won, 2 lost: TRY AGAIN / DUEL 2 OF 3 starts duel 2 with a weaker robot; 2 won; 3 won: `palette:neon` once. Duel 3 won again: +25 coins, still one colour. `try-1-844-won3.png`, `try-1-667-won3.png` |
| 2c. The colour can be worn | [flow] | pass | NEON / ON on the hero, `worlds: {"dot":"HAEEQAN5"}` saved. `try-1-667-neon-picked.png` |
| 2d. A shut stop cannot be played | [shut], stops 2 and 3 | pass | `try-1-844-shut.log`: picked 3, PLAY starts duel 1 |
| 3a. Two saves, one day (DOT at level 13, 40 stars; DUSK at level 58, 900 stars) | [same] | pass | Saturday, Sunday 23:58 and Monday 00:01: "same":true for week, twist, colour and maps |
| 3b. The next Monday | [same] | pass | BOMB PARTY, NEON, warehouse tower spire; then FIREFLY NIGHT, MELON, spire warehouse tower |
| 3c. break: midnight on Sunday with Home, the island, a match or a Result open | [midnight] | pass | Home: 1/3 to NEW. Island: the first tap on PLAY shows the new event, the second starts it. Match: duel 3 still gives NEON, then the new week starts at 1. Result: see note 1 |
| 4a. 7 twists, 3 colours, 844 and 667: the words fit | [twists], boxes of all labels on Home, island and Result; pictures looked at | pass | `"bad":[]` on every island and Home. `try-1-844-twist-0..6.png`, `try-1-667-twist-0..6.png` (some taken in the travel or before a picture was made, my machine was busy). The hit "YOU WIN / 3 – 1" at 667 is the Result as it was |
| 4b. The weapon in both hands, nothing else on the map | [twists], rounds 1 and 2, with an own weapon (LASER 3) in the save | pass | popper, firefly, bouncer, twin, lance, quiet, punch: hands and map the same id in all 7. `try-1-844-match-2027-01-25.png`, `try-1-667-match-2027-02-01.png` |
| 5a. Old and broken saves | [saves], no field, version 1, 7 damaged fields | pass | starts at 0, two wins count to 2; wins 1e999 is read as 3 (won) and gives no colour, that week only |
| 5b. break: a save whose week is later than the real one, or no Monday | [ahead], [saves] | fail | expected win 1, 2, 3, colour / saw duel 1 again and again. One duel won with the clock on 2027-02-03, then the clock right (2026-12-26): four won duels, each "EVENT 1/3, +50, NEXT DUEL / DUEL 1 OF 3", saved event still {"week":"2027-02-01","wins":1}. `try-1-844-ahead.log`, `try-1-844-ahead.png`. The same for {"week":"2026-12-23"} and {"week":"2026-99-99"}, the last one for the rest of 2026 |
| 5c. A phone that refuses to save | [refuse] | pass | NOT SAVED ON THIS PHONE, coins stay 200, NEXT DUEL / DUEL 1 OF 3 is the truth; with room again the win counts |
| 5d. break: taps 40, 120, 250, 400 ms apart on the door, on PLAY (three taps) and on NEXT DUEL | [taps] | pass | one match, duel 1, then duel 2, never paused, one payment |
| 6. Words for children, a missed week | read | pass | nothing lost, bought, random or scolded; COINS FOR TRYING after a loss; a colour comes back (BACK IN n WEEKS). See notes 2 and 3 |

Cause of 5b: `recordEvent()` in `src/config/weeklyEvent.js` writes only when `!(state.event.week > played.week)`. A later week in the save blocks every write until that week comes. The child sees YOU WIN and never gets past duel 1; the colour cannot be won, and each win pays the coins of a first win again. A child meets it who moved the clock ahead (common, to get gifts or lives in other games) or whose phone started with a wrong date; also for some hours after a flight west on a Monday. Fix: do not trust a week in the save that is later than the week of today (`recordMatch` has `key`), for example `if (!(state.event.week > played.week && state.event.week <= weekKey(key)))`, or drop the guard. And let `cleanEvent` take only a real Monday (`weekKey(week) === week`; mind that `weekKey("2026-99-99")` does not say so by itself). A test: a save with a later week, three wins, the colour.

Notes (not in the verdict)
1. A Result that stays open over midnight on Sunday keeps TRY AGAIN / DUEL 2 OF 3; the tap starts duel 1 of the new event. Nothing is lost, only the word is old. `eventNow` is read once in `onEnter`.
2. Before the event opens the ticket says PLAY 3 MATCHES also after two played ones. What is left (PLAY 1 MATCH) would be clearer for a child.
3. SPY WEEK / QUIET, LAMPS GO OUT is the one line a child of 8 may not get; the weapon is called WHISPER in the match.
4. Not run: midnight, same, saves, ahead, refuse, taps at 667x375 (no layout in them that the other cases do not show); a match played to its end by hand.

## Try 2
harness:verifier · 2026-12-26 11:13 UTC · branch claude/project-thread-4o8trc · HEAD 0fd8423 · changed (staged): the files of try 1, `src` and `tests` the same as the frozen copy on port 5174 (`diff -rq`: no difference)

Verdict: **pass**. The failure of try 1 (5b) is gone, and nothing else in Result broke.

Script: `try-2-event.mjs`; a name in brackets is its case, the log is `try-2-<width>-<case>.log`. Matches are ended with `s.finish`, not played. No page error; no request left localhost. The rows that passed in try 1 were not run again.

| Check | How run | Result | Evidence |
|---|---|---|---|
| The test | `npx vitest run tests/weeklyEvent.test.js` | pass | `try-2-test.log`: "Tests  40 passed (40)" |
| Full suite | `npx vitest run` | pass | `try-2-full-suite.log`: "Tests  2013 passed (2013)" |
| 1. A save with a later week or no Monday | [ahead] 2027-02-01, 2026-12-28, 2026-12-23, 2026-99-99; [oddsaves] 9999-99-99, 0000-00-00 (first win only) | pass | duels 1, 2, 3, 3; coins +50, +50, +50, then +25; `palette:neon` once. The last line of [ahead] is my time limit of 170 s, its rest ran as [clock] |
| 1. The clock really stood ahead, then right | [clock] 2027-02-03, then 2026-12-26 | pass | wins 1, 2, 3 of week 2026-12-21, NEON, the fourth win +25. `try-2-844-ahead-won3.png` |
| 2. TRY AGAIN after a lost replay | [replay], 844 and 667 | pass | 2 of 3 won, duel 1 lost twice: TRY AGAIN / DUEL 1 OF 3 starts duel 1. Replay won: NEXT DUEL / DUEL 3 OF 3 starts 3. Duel 3 lost: TRY AGAIN / DUEL 3 OF 3 starts 3. `try-2-667-replay-lost.png` |
| 2. PLAY AS ZIP | [playas] | pass | event won: level 13 as ZIP; duel 1 won: duel 2; duel 2 lost: duel 2. `try-2-844-playas-2true.png` |
| 3. Days on COLOURS | [colours], 844 and 667 | pass | Saturday: melon 2 days, silver 9. Sunday: COMES TOMORROW, 8. Monday 28 December: silver 7, neon 14, melon WIN THE EVENT 0/3. Monday 4 January: neon 7, melon 14. Labels fit. `try-2-667-colour-2026-12-26-itemsilver.png` |
| 4. A Result open over midnight | [midnight] | pass | duel 2 lost or duel 1 won on Sunday, the key on Monday: the event page with FIREFLY NIGHT, PLAY starts its duel 1. Duel 3 won: PLAY / LEVEL 13. `try-2-844-midnight-event.png` |
| 5. The countdown | [shut], 844 and 667 | pass | 0, 1, 2 played: PLAY 3 MORE MATCHES, PLAY 2 MORE MATCHES, PLAY 1 MORE MATCH; two real matches later it is open. Fits: `try-2-667-shut-1.png` |
| 6. SPY WEEK | [spy], 844 and 667 | pass | NO NOISE, NO LAMPS inside the ticket: `try-2-667-spy-island.png` |
| break: Result of the other matches | [others] level 13 and a replay of level 5, daily, free duel, friend's challenge, won and lost (free duel: won only) | pass | keys as named: next level or the same level; daily SHARE or PLAY / LEVEL 13; REMATCH; challenge SEND IT BACK, and TRY AGAIN with the same challenge. `"bad"` empty everywhere |

Notes (not in the verdict)
1. When all three duels are won, a lost replay shows PLAY / LEVEL 13, not TRY AGAIN (`try-2-667-replay-lost-allwon.png`). Label and match agree; to try that duel again the child goes over EVENT.
2. The save holds one week. Who wins this week, moves the clock ahead, plays one event duel there and moves it back starts at 0 of 3 again: +50 for each duel and +190 for the third-win reward once more (`try-2-clock-back-and-forth.log`). It takes two moves of the clock each time, and the daily gift can be had the same way. A real calendar never does it.
3. A duel that began on Sunday and is lost after midnight says TRY AGAIN / DUEL 1 OF 3 and starts duel 1 of the new event at once, without its island first.
4. `YOU WIN / 3 – 1` still touches at 667, as in try 1.
5. Only at 844x390: [ahead], [oddsaves], [clock], [playas], [midnight], [others]. The SPY WEEK line was judged on the ticket; `try-2-*-spy-match.png` was taken before the match showed a picture.
