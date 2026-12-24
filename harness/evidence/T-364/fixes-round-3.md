# T-364, fixes after round 3

| Finding | Fix | Proof |
|---|---|---|
| 1 major: RESET lay over RESET PROGRESS | The dialog stands at y 76..340; RESET is at y 244..308, 20 px over the button at y 328..384 | `settings.test.js` asks for a gap over 16 px. Real touches at 844x390: two taps at three points of the button, 200 and 450 ms apart, each leave the dialog open and the save whole |
| 2 the guard went by the time a tap is read | It goes by `event.timeStamp`; a stamp of 0 or from the future counts for nothing | `gameCore.test.js` "goes by the time a finger came down" |
| 3 a swipe soon after a close was dropped | The second tap of a double tap now reaches the scene with `pointer.echo`: it may drag, and presses nothing | `starBook`, `levels` and `road` tests; real touches: close a card, swipe 150 ms later: the page scrolls 206 px |
| 4 two fingers | `ScreenBase.fingerDown / fingerMoves / fingerUp`: every finger on the page is known, the first that moves 8 px gets it. One place for the book, the road, the hall and the map | tests in all four files; real touches on the map and in the hall |
| 5 area of the guard | 8 design px larger on every side (the gap between controls is 10) | `gameCore.test.js` |
| 6 the ring of the keyboard was cut at the left | The clip of the shelves is 4 px wider there | picture |
| 7 two rules without a test | The resting thumb in the hall; in the book no other finger taps once one drags | `hall.test.js`, `starBook.test.js` |

Checks: 43 files, 1465 tests pass; build passes; `lint:design` 0 findings.
