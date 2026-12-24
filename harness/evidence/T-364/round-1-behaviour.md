# T-364, round 1, behaviour review

Result: **fail** (0 blockers, 4 majors, 6 minors). Behaviour score **4.1 of 5**.

RECORDS is right and good looking, and the dots do what the brief says. What holds the score down is the way the book
moves and one BACK that does not go where it says.

## What was checked
The running game at 844x390 (stills also at 800x360 and 891x411), with touches and keys, on commit 84fffeb. Saves: new,
middle, rich, a version 1 save, an early version 2 save, an empty one, one with wrong types, a broken one, a very large
one. Two matches were started with PLAY on FREE DUEL and ended by setting the score. The tests of the task
(`records`, `starBook`, `starCard`, `settings`, `duel`, `nav`): 178 of 178 pass. No page error in any run.

| Point | Seen |
|---|---|
| A-362, RECORDS equals the save | Holds for every one of these saves and after a match. Wins, matches, streak, 3-0 wins, flames, Daily wins, goals, secrets, wins per hero, days, the 28 lamps and the ranks were compared with the save. An old save says "* COUNTED SINCE WIN 15", which is true for it. Nothing shows undefined or NaN |
| Robot ranks on FREE DUEL | The same rank now and best as in the save; the match and the Result name the same rank |
| A-363, dots | Holds. With a stepped clock: MOMENTS left after about 330 ms, nothing saved; left standing, saved at 416 ms (first frame past 400). A new card far to the right keeps its dot and the dot over the arrow until it is swiped in. A new map: the same |
| A-361, the bar | HOME, HALL and RESULT are named and reached, also after changing tabs. Stars and coins stand still. Fails with an open card (finding 1) |
| Cards | Open, turn, USE, a tap beside it, BACK, Escape. Out and back with the finger opens nothing. Two tabs tapped in a row end on the last |
| Settings | SOUND EFFECTS, MUSIC, REDUCE FLASHING and LEFT-HANDED change the game at once and stay after a reload; left-handed controls seen in a match. REPLAY TUTORIAL, PRIVACY, ABOUT, KEEP PROGRESS and RESET work; RESET keeps the settings and is off on a new game |
| REDUCE FLASHING | Pages change with a short cross-fade, no circle; a card opens at once; RECORDS stands at once; at rest nothing moves on RECORDS, Settings and FREE DUEL |
| FREE DUEL | Locked map: no change. New map: dot, pick, PLAY starts on it |
| Refused saves | Result and REPLAY TUTORIAL say so. FREE DUEL does not (finding 2), the switches of Settings do not (finding 8) |

Not verified: vibration (it only runs on a phone), how sound and music sound (only their switches were read), the feel on
the owner's phone. Frame times were not judged.

## Findings
### Major
1. **With a card open, BACK says RESULT, HALL or HOME and leads to the shelves of the book.**
   Where: `src/scenes/LanternBookScene.js:196` (`setOpened`) and `:226` (`goBack`); the word comes from `src/ui/frame.js`.
   What: A-361 says BACK names its target. The word stays bright beside the open card, but the tap only closes the card. After
   a match it is worst: a tap on the new card opens the book with the card, "RESULT" leads to a page the player never opened,
   and a second tap on "RESULT" is needed.
   See it: win a match, tap the big card, tap RESULT.
   Fix: while a card is open show BOOK as the word of BACK. When the book was opened with a card (`payload.card`), let
   BACK go straight to the place it names.
2. **With a refused save FREE DUEL says SPIRE and starts the match on TOWER.**
   Where: `src/scenes/DuelScene.js:85` (`pickMap`) and `:91` (`play`).
   What: the picture gets its mint frame and the key says "SPIRE · FIRST TO 3" from a state that was not stored; `play` then
   reads the stored save, which still has TOWER. Nothing says NOT SAVED. The hall had the same fault and is fixed there.
   The book has a small form of it: after a refused USE it shows a lit ON (with NOT SAVED over it), and the match is played
   with the old hero (`LanternBookScene.js:266`).
   See it: let `localStorage.setItem` throw, tap SPIRE on a save that has it, tap PLAY.
   Fix: after `saveProgress` read the save again. When the map is not the picked one, keep the stored map lit and say NOT SAVED
   ON THIS PHONE in the panel. In the book keep USE in place of ON.
3. **The book has no soft scrolling: a flick stops dead, and a shelf even moves back.**
   Where: `src/scenes/LanternBookScene.js:300` (`handlePointerUp`) and `:295`.
   What: the same flick of 120 px in 80 ms was sent to three places. ROAD had moved 105 px at release and ran on to 420.
   The MOMENTS page stopped at 120 in the frame of the release, with a row cut by the bar. The shelf went to 120 and then
   back to 100. Both ends are hard stops. The owner asked for smooth, soft movement, and the page beside it has it.
   See it: MOMENTS, flick up, then flick a shelf; then the same on ROAD.
   Fix: use the speed of the finger as `RoadScene.handlePointerUp` does. For a shelf add the run-on before rounding to a card,
   and never round against the direction of the flick. For the page glide on. At the ends use the soft pull of the road.
4. **The arrows of the shelves look like keys and do nothing.**
   Where: `src/scenes/LanternBookScene.js:473` (only drawn; no control in `layout`).
   What: a tap on the arrow gives no movement and no sound. On the hero page and on the map the same arrow is a key. In
   the book the mint dot stands right over it, so it calls for a tap, and it is the only sign that a shelf goes on: at
   rest exactly seven whole cards show. That it is major and not minor is a judgement: swiping does work.
   See it: a save with a new NAP AT NIGHT card, book, tap the arrow under the dot.
   Fix: a tap in the strip of the arrow moves the shelf by a page (up to six cards) with the `click` sound. The arrow stands
   outside x 48..840, so handle it in `handlePointerUp` as ROAD does for a stop at the edge, or move the shelf in a little.

### Minor
5. **A new card on a shelf below the screen has nothing that points to it.**
   Where: `src/scenes/LanternBookScene.js:474` (only left and right are looked at).
   What: after finding NIGHT MUG the tab MOMENTS has its dot, but the page opens at the top, SECRETS is the fourth shelf and is
   not on the screen. The player sees a dot on the tab and nothing new on the page.
   Fix: the same dot at the lower (or upper) edge while a new card lies on a shelf that way, or open the tab at that shelf.
6. **USE in the book is not carried back to the hall.**
   Where: `src/scenes/HallScene.js:207` (the `back` payload holds the hero that stood in front).
   What: hall with DOT in front, book, HOOP, USE, BACK twice: DOT stands in front with PLAY AS DOT; HOOP has only the thin ring.
   Fix: after a stored USE put the new hero into `payload.back` when the caller is the hall.
7. **RING WORLD runs into the gold frame of its card.**
   Where: `src/ui/lanternCard.js:261` (the kind is the only line that is not fitted to `inner`).
   What: from 10 wins with HOOP on, the first and last letters lie on the inner gold line, at all three sizes.
   Fix: fit that line to `inner` with less letter spacing, or wrap it.
8. **A switch in Settings that was not stored says nothing.**
   Where: `src/config/settings.js:111` drops the answer of `save`; `src/scenes/SettingsScene.js:135` (`flip`).
   What: with refused saves SOUND EFFECTS goes OFF and works, but nothing is stored, so it is ON again at the next start.
   REPLAY TUTORIAL on the same page does say NOT SAVED.
   Fix: return the answer from `saveSettings` and show the same words once under the title.
9. **START OVER? does not name the levels and the coins.**
   Where: `src/scenes/SettingsScene.js:46`.
   What: "You lose 253 stars, 23 unlocks and 42 days." The same tap also took 37 levels and 955 coins. It cannot be undone, so
   the text should name what matters most.
   Fix: "You lose 37 levels, 253 stars, 955 coins and all you unlocked."
10. **NOT SAVED ON THIS PHONE in the book is written over the words of the cards behind it.**
    Where: `src/scenes/LanternBookScene.js:398`.
    What: NOVA AT and RAY AT of the dimmed shelf show through the line.
    Fix: the same dark ground under the line as under USE.

## Look, page by page
- **RECORDS**: the best page of the task. The cup leads, colour means won, dark means waiting. A new player sees
  "THE CUP WAITS" and not an empty page. Nothing is cut or overlaps at the three sizes with likely numbers.
- **HEROES and MOMENTS**: clear and rich; the flight of the card and its turn are elegant. The movement of the shelves is not
  on that level yet (findings 3 and 4).
- **FREE DUEL**: three large pictures, one line of robots, one key. A kid understands it.
- **Settings**: plain but clear. Nothing cut.
