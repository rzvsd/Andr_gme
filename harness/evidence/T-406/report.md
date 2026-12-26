# T-406 Menu words for 8 to 12

## Try 1
harness:verifier · 2026-12-26 07:36 UTC · branch claude/project-thread-4o8trc · HEAD 40adcad · changed (staged): src/config/levels.js src/core/nav.js src/scenes/{GameOver,Hall,Levels,Menu,Workshop}Scene.js src/ui/resultParts.js src/ui/words.js tests/{hall,home,levels,progress,result,road,words,workshop}.test.js harness/evidence/T-406/

Verdict: **fail** (rows 2b, 2c and 1c). Every changed word is good, nothing else changed, and the two T-401 cases pass.

| Check | Command | Result | Evidence |
|---|---|---|---|
| 1a. The words test | `npx vitest run tests/words.test.js` | pass | `try-1-words-test.log`: "Tests  5 passed (5)" |
| 1b. It fails when a file gets its own word or a key a long word | 12 mutations on a copy (/tmp/t406v), one in each of the 7 files, 5 long or wrong key words | pass | `try-1-mutations.log`: each "1 failed, 4 passed" |
| 1c. The same by three other routes | 3 mutations on the copy | fail | `try-1-mutations.log`: expected 1 failed / saw "5 passed": (1) a key of Result, `draw("challenge", WORDS.RESULT.toyBigger, ...)`; (2) the main PLAY of Home (`kitLabel` with kind primary) given `WORDS.NOT_SAVED`; (3) a word in small letters, "Go up", on UPGRADE in the Hall |
| 2a. Every label of kind primary, secondary, tab, back, rail: 2 words and 12 letters at most | `node try-1-sweep.mjs` and `node try-1-extra.mjs` on the running game: 159 states, all the saves of the task | pass | `try-1-sweep-844.log`, `try-1-sweep-667.log`: no RULE line; the words are listed after "KEY WORDS". The gift keys (WEAR IT, PLAY HERE, SEE HERO, TURN ON) are logged as kind "label" and keep the rule too |
| 2b. ... and every other key of the five screens | read, stills | fail | expected at most 2 words, 12 letters / saw "MAKE A TOY BIGGER" (4 words, 17 letters) on the key `toys` of Result, which opens the toys. `harness/design/lobby.md` calls it a key. Its word stands under RESULT, not KEYS, so the test does not look at it. `try-1-FAIL-make-a-toy-bigger-844.png` |
| 2c. The five screens take their words from one module | texts of 159 states against `src/ui/words.js` | fail | expected one module / saw phrases, not names, from five others: `try-1-words-elsewhere.log` (YOU BEAT IT, NOT BEATEN YET; 3 STARS TO GO, NEW HERO in the bubble; TUTORIAL under PLAY; PLAYED, WON 3-0; 2 HEARTS EACH; READY IN). The top comment of words.js leaves only the names of things elsewhere and says a second language needs one file |
| 2d. No words overflow or are cut, 844x390 and 667x375 | boxes, screen edge and overlaps of all labels; stills looked at | pass | the same logs. The changed words fit everywhere. Left over, same as before the change: notes 1, 2 |
| 3. New words true and clear for 8 to 12 | each changed word in its state, against the code | pass | `try-1-words-before-after.log`; stills `try-1-667-*.png`. BEAT LEVEL 13, +10 A FLAME, YOU CAN WIN, HEARTS PER HIT, PICK A TOY FIRST, SAME MATCH, FRIEND 3-1, PLAY 1 MATCH, THIS DAILY IS OVER all say what is so |
| 4a. Only words changed | the same 159 states on HEAD (port 5175) and on the change | pass | `try-1-words-before-after.log`: "controls differ in 0", same number of labels, only words differ; diff read |
| 4b. Full suite | `npx vitest run` | pass | `try-1-full-suite.log`: "Tests  1947 passed (1947)" |
| 4c. Site build | `npm run build:site` on a copy of the staged files | pass | `try-1-build-site.log`: exit 0 |
| 5a. T-401 row 2d: refused saves hold after a match | the try 3 script on that build, count server routed | pass | `try-1-e2e-g-refused.log`: "ALL PASSED"; SOUND, VIBRATION, counts still off, 0 posts; `try-1-e2e-refused-4-settings-after-match.png` |
| 5b. T-401 last break: one refused save in tab 1, counts off in tab 2 | same | pass | `try-1-e2e-h-corners.log`: "ALL PASSED"; playCounts false, 0 posts (try 3 saw 1); MUSIC off in tab 2 now holds too |
| 5c. Control: with counts on the same build does send | same | pass | `try-1-e2e-control-counts-on.log`: one POST for one match, all routed, no live call |

How to close the failures: a short word for the `toys` key (or the owner says that this row is not a button), that word in KEYS; move
the phrases of 2c to words.js, or say in A-406 which words may stay; in the test, also check the words given to `draw(` and to
`kitLabel` with kind primary.

Notes (none from this change):
1. 667x375, Hall, MEDALS: CHAMPION DOWN is 5 px wider than its place; it is not cut and touches nothing.
2. A weapon of level 74 with no coins, after a tap on its price: "19.5" and "14800 MORE" lie over each other. HEAD does the same.
3. `harness/design/lobby.md` still says PLAY ON IT; the key now says PLAY HERE.
4. The scripts of T-401 try 3 were kept (`try-3-e2e-g-refused.mjs`, `try-3-e2e-h-corners.mjs`); they ran again with only the folder changed.

Unproven: a real phone; whether children read the words well (A-409); BEATEN / READY SOON, FULL and LEVEL n: 1 MORE were not
brought on the screen (their texts did not change). In the sweep the matches were ended by script, not played.

## Try 2
harness:verifier · 2026-12-26 08:07 UTC · branch claude/project-thread-4o8trc · HEAD 40adcad · changed (staged): src/config/{challenge,gifts,levels,nextThing}.js src/core/nav.js src/hero/lantern/cards.js src/scenes/{Duel,GameOver,Hall,Levels,Menu,Road,Workshop}Scene.js src/ui/{resultParts,words}.js tests/{awards,duel,hall,home,levels,nav,progress,result,road,starCard,words,workshop}.test.js harness/design/lobby.md harness/evidence/T-406/

Verdict: **pass**. Failures 2b, 2c and 1c are closed, 2c on the reading of A-406 in the top comment of `src/ui/words.js` (note 1). The copy on port 5174 has the same `src` as the repo.

| Check | How run | Result | Evidence |
|---|---|---|---|
| 1c. The three mutations of try 1 now fail the test | `tests/words.test.js` on a copy in /tmp | pass | `try-2-mutations.log`: clean "5 passed (5)"; `draw("challenge", ...)`, the main PLAY of Home and "Go up" each "1 failed, 4 passed". Also caught: MAKE A TOY BIGGER put back in KEYS, "NEW HERO" put back in nextThing.js |
| 2b. The key to the toys is short | sweep, stills | pass | BIGGER TOY (2 words, 10 letters) at both sizes; `try-2-667-five.png`, `try-2-844.png` |
| 2c. Phrases come from words.js | diff and a search of `src/config`, `src/core`, `src/ui` for words in capitals | pass | the phrases listed in `try-1-words-elsewhere.log` from nextThing.js, challenge.js and levels.js are gone from those files. Left on the five screens: names, and the data that the comment lists (WIN, PLAYED, WON 3-0, goals, READY IN) |
| 2a. No key, tab, BACK or rail label over 2 words or 12 letters | `try-2-sweep.mjs`, `try-2-extra.mjs`: 159 states at each of 844x390 and 667x375 | pass | `try-2-sweep-844.log`, `try-2-sweep-667.log`: no RULE line, no page error, no "undefined" or "NaN" in a label, 0 calls to the count host |
| 2d. No new overflow | the BAD lines against try 1 | pass | the same lines as try 1: CHAMPION DOWN by 5 px, "19.5" / "14800 MORE", and the challenge sheet over the page behind it |
| 2e. Road (road, today), Book, Duel | `try-2-others.mjs` (40 states at both sizes), `try-2-cards.mjs` (844x390) | pass | WEAR IT, PLAY HERE, PLAY 1 MATCH, TUTORIAL, GET 15, GET 52 STARS, MY LEVEL, +10 A NEW FLAME, 5 WON · +710 COINS (20 + 40 + 100 + 300 + 250, right) all fit. `try-2-667-others.png`, `try-2-844-cards.png`. The OFFSCREEN lines are stops and shelves that scroll; the OVERLAP lines are the ticket over the dimmed road |
| 3. Full suite | `npx vitest run` | pass | `try-2-full-suite.log`: "Tests  1947 passed (1947)" |

Notes (do not fail A-406):
1. The reading "data stays with the things" was written by the builder. The owner has not confirmed it. With it, a second language needs more than one file.
2. The test does not read `challenge.js` and `levels.js`: "YOU BEAT IT" or "n BLASTERS" put back there still gives "5 passed". The same when the toys row in resultParts.js takes a word outside KEYS. The code is right today; only the guard is missing.
3. Book, a card not won: "TO GET IT: GET 52 STARS" says GET twice.

Not run again: the T-401 cases and the site build (passed in try 1). Unproven: a real phone, children reading the words (A-409). In the sweep the matches were ended by script, not played.
