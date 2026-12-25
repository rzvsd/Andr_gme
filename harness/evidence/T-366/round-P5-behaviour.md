# T-366, whole-menu panel, round 5: behaviour review

Result: **pass** (0 blockers, 0 majors, 2 minors). Behaviour score **4.7 of 5** (4.5 needed).

Commit 3004a7f, in the running development build. Touches were real ones of the browser, also with two and three fingers, on a stepped clock (16 to 48 ms a frame).
Matches were started by PLAY and ended through the match's own finish code with a set score. Picture names are relative to the reviewer's folder `play/`.
**What keeps it from 5:** a gift that is put to use on ROAD can still be called new on Home (finding 1), and a toy that one finger moves is lost when another finger changes the hero (finding 2).
Nothing else was found that is false, lost or dead.

## The finding of round 4
| Round 4 | Now | Seen |
|---|---|---|
| 1 Home counts down to a gift that the hero already wears | gone for PUT IT ON and TURN ON on Result; gone for the ticket on ROAD when its page stood for 0.4 s, a rest of it is finding 1 | Save with 2 STARS TO GO, TOY · WINDMILL: won, PUT IT ON, HOME: from the first frame to the end of the show the bubble says NEW CARD, TWO TOWERS. Save with 1 WIN TO GO, NIGHT LIGHTS: won, TURN ON, then HOME, or BACK twice, or HOME and MAP and back: NEW CARD, DOT AT NIGHT, from the first frame. Colour ICE and a duel won: the same. LESS FLASHING: right in the only frame there is (`r2-res10-home.png`, `r2-night2-home.png`) |

## What is new in this round
| Check | Seen |
|---|---|
| LESS FLASHING: Result to Home, map, hero page (PUT IT ON, MAKE A TOY BIGGER), the place of the nearest prize, the book; the book back to Result | Filmed frame by frame, 9 ways: a cross-fade of 150 ms each. The brightness goes from the one page to the other without a dark frame, no step is larger than the first one of the fade (`sheet-home.png`, `sheet-book-back.png`) |
| The same with fast touches: a press on the new page 0 to 200 ms into the fade; the same key tapped 2 and 3 times, 30 to 280 ms apart; Android Back once and twice; Back while the press still waits; the screen turned in the middle; a finger that rests on another key of Result | 124 tries at 844x390 with LESS FLASHING: no press lost, no key ran twice, Back leads one step from where the player is, no copy of the old page stays, the next tap works |
| PLAY, the bubble and the hero of Home, pressed 0 to 250 ms into the way home | 18 of 18 with LESS FLASHING (844x390), 18 of 18 without (800x360) |
| LESS FLASHING switched on and off by touch in SETTINGS (891x411), then a match, Result, map, Home, a rematch, a quit | On: cross-fade between menu pages, a cut from the match to Result, into a rematch and after a quit. Off: black fades around the match as before, circles in the menus |
| The order of the bubble: ten matches, won and lost, that gave a toy, a colour, a map, a hero with a design and a colour, night lights, or only a card, eight of them with an older hero, toy or colour still new; also after a third match and at 800x360 | What the match gave comes first, and the older thing follows when the new one was looked at. A match that gave only a card leaves the older gift there |
| A tap on the bubble | It lands on the thing it names: the tile of the toy, the colour and the design is lit, a map is chosen, the hall opens at the hero, the night lights open COLOURS (`o-colourOverToy-land.png`) |
| The dark ball MORE after the tenth win on level 10 at 29 stars | "+2 MORE" stands for the design and the cards; a tap opens DESIGNS with STRIPES lit; every other place of that Result leads where it says (`mo-844.png`) |
| n LEVELS TO GO: saves with 1, 2, 4, 6, 8, 9, 12, 17, 28, 36, 41, 63, 97 and 104 levels beaten | Bubble, Result and the ticket they lead to say the same number, also from the line on ROAD; other locked tickets count right too (2, 3 and 5 levels on). An open level has no such line and its PLAY starts it |
| PUT IT ON on ROAD on a phone that refuses the save: toy at 844x390, colour with LESS FLASHING at 800x360 | The hero page opens at the tile, says NOT SAVED ON THIS PHONE, and the hero does not wear it. A tap on the tile and a purchase say it again, nothing is paid. When saving works again one tap puts it on and the words are gone, and so does the ticket (`rf-toy-1.png`). PLAY ON IT starts the match on the map all the same |
| A finger that holds or turns the hero while another one opens a tab, buys, puts on, makes bigger, takes off, changes the hero, goes back, home or into a match | 72 tries at two sizes: the other finger's action ran once, one purchase was paid, no finger is left behind, the hero can be turned again |
| A finger that moves a toy while another one does the same things, Android Back, a turn of the screen, a lost finger | The toy is saved where it was moved to, except with the next hero: finding 2 |

## The whole menu again
| Check | Seen |
|---|---|
| Five random walks: 844x390 twice, 800x360 twice (one from an empty phone), 891x411; three of them with LESS FLASHING | 729 steps: a quarter fast taps, then double taps, two and three fingers, turns, Android Back, matches ended and quit. Counts equal the save, nothing lost, no finger left behind, no page error |
| All ways between the places, 50 at 844x390 with LESS FLASHING, each with Android Back after it | 50 of 50: Back leads to the place that BACK names |
| A finger that drags the road, a shelf or the islands while another one taps a tab, BACK, PLAY, a gift, a card, a level | 24 of 24: the tap counts once, the drag ends with its finger |
| A Daily lost, a match quit (Back pauses, a second Back resumes, the quit counts no match), PLAY and NEXT LEVEL tapped twice, a level lost and tried again | One match each, the right level, the right words, with and without LESS FLASHING |
| A friend's challenge from the link that CHALLENGE really made: LATER, Back, won, lost | YOU BEAT IT and SEND IT BACK, NOT BEATEN YET and TRY AGAIN; the sheet comes once |

## Findings
1. **minor. A gift that was put to use on ROAD is still called new on Home.**
   Where: `src/scenes/RoadScene.js:391` and `:395` (`follow`): the gift is used, but not noted as seen. Result does both for the same gift and the same words (`src/scenes/GameOverScene.js:376`).
   What: PLAY ON IT on the ticket of DEPOT starts a match on DEPOT. After it Home stands in DEPOT and the bubble says NEW DUEL MAP, DEPOT, with a dot on MAP, until FREE DUEL was opened (`mg-road.png`).
   After PLAY ON IT on Result it does not. The same for PUT IT ON when the hero page is left before it stood for 0.4 s: NEW TOY, WINDMILL, while the hero wears it. When Home has not paid the match yet
   (Result, a card, the stars, ROAD) it even counts 2 STARS TO GO, 1 STAR TO GO first, the finding of round 4.
   See it: 13 stars, level 2 won, MAP, the stars at the top, DEPOT, PLAY ON IT, end that match, Home.
   Fix: in both lines `seeLeaves(useGift(...), [itemKey(kind, id)])`, as Result does.
2. **minor. A toy that one finger moves is lost when another finger changes the hero.**
   Where: `src/scenes/WorkshopScene.js:266` (`show`): it takes the save of the next hero while `drag` still holds the toy. `changeTab` (line 308) and the way out let go of it first.
   What: the moved toy is back at its old place on the first hero, and if the next hero has the same toy, that one now follows the finger and is saved at its new place.
   See it: DOT and the next hero both with a tree, TOYS, move the tree with one finger and hold it, tap the arrow with another, move on, let go. It needs two fingers. Not new in this round.
   Fix: `this.dropDrag()` as the first line of `show` (and of `lookAt`): the toy is saved where it was moved to, on its own hero.

## Not verified
The owner's phone, a real graphics card, frame times, sound by ear, vibration, the share sheet of a real phone (T-367): a stand-in was used for the sheet.
Not measured again, because their code did not change since round 4 or was sampled only: midnight, double taps on SHARE, upgrades with two fingers, the states one by one, the first start with its brand moment,
old saves, the loss of the 3D picture. Test suite and build were not run here: the code part of the panel does that.
