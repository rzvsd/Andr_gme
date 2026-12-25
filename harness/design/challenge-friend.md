# Design brief: challenge a friend (Blind Duel)

Owner, 2026-12-22, after the answer on what brings players back: "Ok start implementing that" (the "challenge a
friend" idea). Task T-310. Lane: ship.

## What it is
A player sends a link. The friend opens it, plays the same duel (map, bot creature, bot rank, Daily twist) and tries
to beat the score. Not live play: the two players never play at the same time.

## Decisions (Claude, 2026-12-22)
| Question | Decision | Why |
|---|---|---|
| Server | **None.** The link holds the whole challenge after `#c=` | Keeps "no data leaves the phone unless you tap Share" (docs/PRIVACY.md). The part after `#` is never sent to a web server |
| What the link holds | `1.<map>.<bot creature>.<rank 0-5>.<twist or x>.<score>.<rounds>`, e.g. `1.spire.fizz.3.flares.31.1011` | Readable, short, no name. Version 1 first, so a later format can live beside it |
| The hero | The friend plays their own hero. When the hero that made the score had upgrades, the link ends with their steps, one digit each (power, charge, hearts, speed: `.2013`), and the friend's hero has the same ones in this match. No digits: no upgrades | The same conditions for both, and a player with upgrades can still send every match (2026-12-25, found in the review of PR 16) |
| Beating it | By margin: your (you minus bot) above theirs beats it, equal matches it | Works for a lost result too ("score 2 or win") |
| Where to send | Result: **CHALLENGE** beside HOME (top left when a new creature card takes that place). Daily SHARE adds the link under the card | One tap, right when the result is fresh |
| Where it opens | Home shows **A FRIEND'S CHALLENGE** card once (PLAY, LATER) | The link is an explicit action, so this is the one card that opens by itself |
| After a challenge | Result: **TRY AGAIN** (same challenge), verdict and their score in the head, CHALLENGE sends yours back | The back-and-forth is the loop |
| Rank and tutorial | A challenge never moves the bot rank and is never the tutorial; a brand-new friend still sees the control hints | Same rule as the Daily |
| Validation | A link that is not a whole first-to-3 result opens nothing | Links are typed and changed by people |

## Needs before friends can use it
- **A public web address.** `CHALLENGE_PAGE` in `src/config/challenge.js` is empty. On the web the page's own address
  is used; in the Android app there is no link to send until it is set, so CHALLENGE is hidden there and SHARE has no link.
- **Opening links in the app** (later): Android App Links need an intent filter and `/.well-known/assetlinks.json` on
  that address. Until then a link opens the browser game.
