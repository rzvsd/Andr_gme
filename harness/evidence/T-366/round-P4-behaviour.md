# T-366, whole-menu panel, round 4: behaviour review

Result: **pass** (0 blockers, 0 majors, 1 minor). Behaviour score **4.8 of 5** (4.5 needed).

Commit 1149146, in the running development build. Touches were real ones of the browser, also with two and three fingers, on a stepped clock (16 to 48 ms a frame).
Matches were started by PLAY and ended through the match's own finish code with a set score. Picture names are relative to the reviewer's folder `play/`.
**What keeps it from 5:** for about a second after a gift was put to use, Home still counts down to that gift (finding 1). Nothing else was found that is false, lost or dead.

## The findings of round 3
| Round 3 | Now | Seen |
|---|---|---|
| 1 Two fingers buy two steps | gone | POWER: 13 patterns of two fingers (second one 0 to 95 ms after the first) and 10 of one finger (2 to 4 taps, 60 to 330 ms apart) took 60 coins each time, one step. SOUND, MUSIC, VIBRATION, LEFT-HANDED: 36 of 36 patterns turned the switch once. + of a toy: 5 of 5 made it one size bigger |
| 2 A double tap on SHARE says NOT SENT | gone | See SHARE and CHALLENGE below |
| 3 TODAY stays on yesterday | gone | Played Daily, not played, a ticket open and a finger down over midnight: the new Daily and goals stand there within a minute, a ticket stays open until it is closed, a held tab still works, and PLAY DAILY starts the new one, which counts (`mi-1.png`) |

## What was checked
| Check | Seen |
|---|---|
| SHARE on Result and on TODAY, CHALLENGE on Result, tapped twice (70, 160, 400, 900 ms apart) | Sheet stays open: one call, no word. Closed by the player: one call, no word, and the next tap opens it again. Fails: NOT SENT, gone after 2.6 s. Never answers: one call, no false word; the key does nothing more on that page, and works again on the next page and after a change of tab. A sheet that is still open when the page is left: the refusal says nothing. Clipboard: COPIED |
| One press at a time: each control of 13 pages and tabs (two stops, cards, pods or levels each), one tap after a swipe, after a finger whose lift was lost in a travel, after three fingers; on 6 pages also after a finger that was cancelled, after a turn of the screen in the middle of a press, and beside a thumb that rests on the glass | About 700 tries. Every control ran its action once, none was dead, none answered twice |
| The same after a dialog of SETTINGS (opened and closed with one and with two fingers), a card, a ticket; and a tap 60 to 300 ms into 8 travels | All 40 taps in a travel counted on the new page. A finger that holds PLAY, HEROES, TODAY or the settings while another one travels presses nothing when it lifts, and the next tap works |
| BACK with two fingers | One step back, from the hero page, a card and the map |
| Hammering | MUSIC and the arrows of the hero page, 6 taps 130 ms apart: 6 answers |
| Night lights: the tenth win on a level, 3-1 and 3-0, with LESS FLASHING, in the Daily | NEW LOOK, NIGHT LIGHTS, TURN ON in the large place. TURN ON switches them on, opens COLOURS with the switch ON, no dot is left; Back leads to the hall and Home, the hero wears them everywhere (`li-plain.png`, `li-plain-on.png`, `la-daily.png`) |
| With other gifts | With a new toy they have the large place; with a new hero, a design and cards they have the first small place. Every place leads where it says (`la-gifts.png`, `li-hero.png`) |
| TURN ON twice (40 to 600 ms), with two fingers, before it is lit | On once and never off again; no colour changes under the second tap; before it is lit nothing happens |
| The dots | HEROES, the glass of the hero, COLOURS and the switch. The hall, UPGRADES and TOYS keep them; they go when the switch stood on the screen (`li-dot-hall.png`, `li-dot-col.png`) |
| The bubble, also after a third match, and with another hero in use | It leads to the switch on the page of the right hero; the hero in use stays (`li-bubble.png`, `li-ot-home.png`) |
| A phone that refuses to save | From the match on: no false gift, 1 WIN TO GO stays. From the result on: the first TURN ON says NOT SAVED ON THIS PHONE, the second opens the page, the switch there says it too; when saving works again it goes on (`li-ref2.png`) |
| An old save with ten wins of two heroes | No night lights are announced |
| Ticket of a locked level, with a hero, with two gifts, without one | PLAY starts what its line says: LEVEL 5 from the tickets 6, 8 and 10; after REPLAY TUTORIAL it says THE TUTORIAL AGAIN and starts it; after that match it says LEVEL 6. The ticket of the open level starts that level (`tk-6.png`, `tk-10.png`, `tk-tut8.png`) |
| The ways to it: bubble, Result after a loss, the line on STAR ROAD, also with LESS FLASHING | Each opens the right ticket; BACK and Android Back lead home; PLAY tapped twice starts one match. The hall has no way to a ticket: it shows BEAT LEVEL 10 with a bar, and its PLAY starts LEVEL 9 AS DOT, as it says |
| All ways between the places, 50 at 844x390 and 50 at 800x360, each with Android Back after it | 100 of 100: Back leads to the place that BACK names |
| Travels filmed: open, close, carry, slide, iris, and nine from and to the result | No cut, no black between menu places; black only on the way into a match and from and to the result, as the brief says; the hero stays on the screen in a carry. 270 to 370 ms each (`t-menu.png`, `t-res.png`) |
| Three random walks: 844x390, 800x360 with a champion's save, 891x411 with LESS FLASHING | 293 steps: about a quarter fast taps, then double taps, two and three fingers, turns, Android Back, matches ended and quit. Counts equal the save, nothing lost, no page error |

## Findings
1. **minor. Home counts down to a gift that the hero already wears.**
   Where: `src/scenes/MenuScene.js:168` (`planRewards`): during the show of the stars the bubble says the line of the save before the match, also when its gift was put to use on the way.
   What: after PUT IT ON on Result and then HOME, the bubble says 2 STARS TO GO, then 1 STAR TO GO, TOY · WINDMILL, while the windmill stands on the hero: 1.1 s. After TURN ON it
   says 1 WIN TO GO, NIGHT LIGHTS for 1.4 s while the hero shines. Then it is right. New with TURN ON for the lights, older for toys.
   See it: 28 stars, a free duel won, PUT IT ON, the house at the top right (`bub-toy.png`); or nine wins with DOT, a level won, TURN ON, Back, Back (`li-plain-home.png`).
   Fix: when the thing that the old line names is the player's and in `seen` by now, the show starts with the new line (`this.thing`). The stars and coins fly as they do.

## Not verified
The owner's phone, a real graphics card, frame times, sound by ear, vibration, the share sheet of a real phone (T-367): stand-ins were used for the sheets.
Not measured again, because their code did not change since round 3 or was sampled only: the friend's link, the 123 states one by one, the first start, three old saves with all settings,
the loss of the 3D picture. Test suite and build were not run here: the code part of the panel does that.
