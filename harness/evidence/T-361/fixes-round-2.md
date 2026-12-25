# T-361: what changed after round 2

| Finding | Change | Test |
|---|---|---|
| 1, meant taps dropped | the guard is set only by the tap whose action runs (`Game.tapNow`), and drops only inside the area of that control. A key and Android Back set none | `gameCore`: "taps that come in twos and threes"; filmed: HOME then the MAP disc after 400 ms, MAP, Back, MAP |
| 2, three taps, and QUIT TO MENU | each dropped touch starts the 350 ms again; the way out of a match is guarded | the same; filmed: name x3 and x4 stay on DOT, QUIT x2 stays on Home (it started a match before) |
| 3, cards on the same page | `ScreenBase.guardTap` when a tap opens or closes a dialog or a card of the book | `kitTouch`, `starBook`: "asks for the guard"; filmed: gift, card, ABOUT, RESET PROGRESS x2 stay open |
| 4, stops in a sail | hit where they are drawn; a finger that is down holds the stop it met | `levels`: "a stop of an island that still sails where it is drawn" |
| 5, long numbers | the flames stand under the number; a long word in a button loses its letter spacing; the stars keep 12 px from the coins | `frame`: "keeps the stars clear of the coins"; state `levels/thousand` |
| 6, Enter on LOCKED | presses the key, so it shakes and sounds | `levels`: "shakes the LOCKED key for Enter too" |
| 7, missing tests | written; the limit of one second is gone with finding 1 | `gameCore`: "never drops one on BACK, one in a match", "holds the whole copy" (tab and calm tab); `levels`: the length of the line |
