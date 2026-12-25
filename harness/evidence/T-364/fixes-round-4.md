# T-364, the six minor findings of round 4 (it passed, 4.7)

| Finding | Fix | Proof |
|---|---|---|
| 1 two fingers that swipe together | A finger that moves 8 px beside the one that drags is out: `ScreenBase.fingerMoves`, one place for all four pages | `levels.test.js` (either finger lifts first), `starBook.test.js` (it sets off no arrow) |
| 2 STAR ROAD walks behind a ticket | No finger is followed while a dialog is open | `road.test.js` |
| 3 the next upgrade cuts the twirl | The next cheer waits until the hero stands (0.55 s at most) | `versusHeroLayer.test.js`: one new cheer, from the ground |
| 4 no test for the echo | An echo on a control and on a dialog button presses nothing | `kitTouch.test.js` |
| 5 two documents | `lobby.md` 5, `ARCHITECTURE.md` (`pointer.echo`); the rate of a stretch stands once (`TALL_RATE`), the 8 px of a swipe too (`DRAG_PX`) | |
| 6 TO LEVEL goes away under the finger | Its action asks for the guard | |

Left: the cap of NAP reaches y 40 for about 0.07 s in a cheer, over the foot of one letter of HALL.
Checks: 43 files, 1470 tests pass; build passes; `lint:design` 0 findings.
