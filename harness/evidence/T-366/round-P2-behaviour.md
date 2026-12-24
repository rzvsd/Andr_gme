# T-366, whole-menu panel, round 2: behaviour review

Result: **pass** (0 blockers, 0 majors, 4 minors). Behaviour score **4.6 of 5** (4.5 needed).

Commit 6f2b810, in the running development build, real touches and keys, a stepped clock (frames of 16 ms; 48 ms in long waits).
Matches ended through the match's own finish code with a set score. Picture names are relative to the reviewer's folder `play/`.
**What keeps it from 5:** finding 1 is a lost tap on the key a child wants most after a new hero. It breaks the letter of `lobby.md` 4 ("the tap
still counts"). I call it minor because it is half a second, once per new hero, nothing is lost and the next tap works. It should be fixed before the phone run.

## The findings of round 1
| Round 1 | Now | Seen |
|---|---|---|
| 1 major, PLAY starts two different matches | gone | After a won free duel the hall and the hero page say LEVEL 5 · AS ZIP and start level 5; the save goes back to levels (`f1-hall.png`, `f1-page.png`) |
| 2 major, the menu keeps the music of the Result | gone | The menu music plays on MAP, free duel, hall, hero page, road, book and settings straight after a Result |
| 3 REPLAY TUTORIAL and QUIT | gone on Home, hall, hero page, road, free duel (`f3-*.png`) | One page was missed: finding 2 |
| 4 PLAY AS ZIP leaves NEW HERO | gone | The bubble goes on to NEW CARD ZIP (`f4-*.png`) |
| 5 midnight on Home | gone | The card shows the new Daily within a minute (`f5-midnight.png`) |
| 6 stars not paid after a detour | gone | Result, book, stars, BACK: Home counts 27 to 31 stars and 240 to 300 coins, the next match starts from there |
| 7 heroes on black after MAP and a fast PLAY | gone | PLAY 150, 240 and 320 ms after MAP: nothing outside the circle (last row of `travel-iris.jpg`) |

## What was checked
| Check | Seen |
|---|---|
| Result page, 21 kinds: level won, lost, champion, old level won and lost, new hero, hero with toy, many gifts (+2 MORE), free duel won with a map, a toy, a colour, lost, Daily won, lost, with a gift, after midnight, two robots won and lost, challenge, tutorial again, end of the road | Stars and coins of the rows add up to the save each time. Every key, gift, slot and card leads where it says; BACK of the book says RESULT and comes back to the finished page. PUT IT ON dresses the hero in the save |
| Taps in the show | An empty tap shows the end at once. The main key counts from the end of the 0.8 s guard. A gift opens only after the show; a double tap opens one thing once. PLAY AS: finding 1 |
| Keys, Android Back, rotation, a minute away, 3D lost and given back in the show | Enter is the main key, Escape and Back go Home, both wait out the guard. The page ends right each time |
| LESS FLASHING | No show, one 150 ms fade, all keys work at once |
| A phone that refuses to save, 4 kinds of result | NOT SAVED ON THIS PHONE, no false gift, the keys go on, Home shows the old numbers |
| New player, matches 1 to 13; rich save, 6 matches | Result, map, Home, bubble, dots, TODAY and road agree with each other and with the save after every match. Every bubble leads to what it says and its dot goes |
| 6 random walks, 380 steps, a third fast taps, matches ended or quit in between: empty, middle, rich and three more saves at 800x360, 844x390, 891x411, one with LESS FLASHING | BACK always came to the place it named; counts equal the save; no page error |
| Book | Drag and flick rest on a whole card, arrows, two fingers (the first one wins), a resting thumb, card opens, turns, closes once, USE changes the hero, trophies scroll |
| Free duel, hall, hero page | Each robot answers truly; a locked map is not chosen; six fast taps on pods, swipes, a locked hero. The last upgrade (11/11) says the hero is full and leads to the next hero; the hall then says DRESS UP. Double tap on an upgrade: finding 4 |

## Travel (A-360)
Filmed frame by frame: 53 travels between places at 844x390 (7 of them PLAY), 10 from and to the Result, 11 with LESS FLASHING at 800x360, 9 runs of fast taps
in the middle of the travel before. No black between menu places, no cut, no jump at the end, the hero never leaves the screen in a carry, PLAY closes on the hero
(on the map on the key). Black stands only on the way into and out of a match and the Result, as the brief says. BACK always named its target.
Strips: `travel-open.jpg`, `travel-close.jpg`, `travel-slide.jpg`, `travel-carry.jpg`, `travel-iris.jpg`, `travel-fade.jpg`, `travel-less-flashing.jpg`,
`travel-fast-taps.jpg`.

## Findings
1. **minor. PLAY AS ZIP is lit for half a second in which a tap on it does nothing.**
   Where: `src/scenes/GameOverScene.js:261` with `:256` and `:241`.
   What: the key works "from the moment the hero stands there" (2.3 s), but the press itself ends the show and sets `skippedAt`, and that switches the key off for
   0.3 s while the finger is on it. The key turns grey, no match starts, the hero is not changed. `lobby.md` 4: a tap ends the move and still counts.
   See it: win level 3, tap PLAY AS ZIP between 2.3 and 2.8 s after the page came. Six of six taps in that window were lost; at 2.86 s it works
   (`as-1-before.png`, `as-2-down.png`, `as-3-after.png`).
   Fix: when the press lands on a key that is on, end the show without setting `skippedAt`. Keep the guard for all other taps. Add a test for a tap at 2.5 s.
2. **minor. After REPLAY TUTORIAL the Result of a lost Daily says PLAY, LEVEL 5 and starts the tutorial.**
   Where: `src/scenes/GameOverScene.js:760`. It is the page that was missed in the fix of round 1, finding 3.
   See it: SETTINGS, REPLAY TUTORIAL, quit the match, play the Daily and lose, PLAY (`td-1.png`, `td-2.png`, `td-3.png`).
   Fix: ask `playsLevel` (`src/config/levels.js:195`) and say THE TUTORIAL AGAIN, as `playLine` in `src/scenes/HallScene.js:52` does.
3. **minor. PLAY ON IT does two things.**
   Where: `src/scenes/RoadScene.js:87` and `src/ui/resultParts.js:72` and `:75`.
   What: on the ticket of a map on STAR ROAD it starts the match at once (`rm-1.png`). On the Result (second line IN FREE DUEL) it only opens the free duel page,
   and PLAY has to be pressed again (`r-duelWonMap-prize.png`).
   Fix: the same action on both pages, or SEE THE MAP on the Result.
4. **minor. A double tap on an upgrade buys two steps.**
   Where: `src/scenes/WorkshopScene.js:324` (`pick`) and `:275` (`buy`).
   What: with 300 coins, two taps 60, 120 or 250 ms apart take 60 and 140 coins; 100 are left and there is no way back. `lobby.md` 5 says that kids tap twice and three
   times; its list of guarded controls leaves this one out, so it is no breach.
   Fix: after a step is bought, the same card takes no tap for the 350 ms of the guard.

Idea, not counted: the bubble NEW TOY opens the right tab but does not point at the toy, as the Result and the road do (`src/config/nextThing.js:55`, add the item to the payload).

## Not verified
The owner's phone, a real graphics card, frame times, sound by ear, vibration (T-367). A device without WebGL still stops at PLAY: known as BUG-048, older than this
work, not counted. Test suite and build: the code part of the panel.
