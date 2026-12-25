# T-366, what the review of PR 16 found

The automatic reviewer on GitHub read commit e487030 and left one finding. It was right.

| Finding | Fix |
|---|---|
| A score made with an upgraded hero (six hearts, more speed, a stronger power) goes out as a challenge, and the friend has to beat it without upgrades | The link ends with the upgrade steps of that match (`.2013`: power, charge, hearts, speed) and the friend's hero gets the same ones for it. No digits: no upgrades. The Daily stays without upgrades. The sheet says which of the two it is |

Not done: hiding CHALLENGE after a match with upgrades. The first upgrade costs 60 coins, so almost nobody could send a level any more.

Links from before are read as before: a fresh reviewer compared the old and the new reader on 150,000 made-up links (same result each time)
and passed the change with 5 minors:

| Minor | What became of it |
|---|---|
| A comment in `RoadScene.js` named the wrong function | Corrected |
| `docs/PRIVACY.md` said "only the duel" and had an old date | Corrected |
| TRY AGAIN, PLAY on the sheet and the challenge of a level had no test for the upgrades | A case each; each fails when its line is broken on purpose |
| The check for digits had no test of its own | A case; it fails without the check |
| The public page of today does not read a link with upgrades (it opens Home) | No code fault: the page and the links that need it go out together with the merge |

The corrections of these minors (tests, one comment, the privacy text) were checked by the builder alone.

Seen in the real game at 844x390 (`challenge-upgrades.jpg`): a link with upgrades gives the friend six hearts and a faster power (top), one
without them five (bottom); a link with impossible steps opens plain Home.

Checks: 1791 of 1791 tests, build passes, design lint 0 findings. Four test files (three of them changed for the minors) ran again after them; the other
39 had passed just before, and nothing they read was changed but one comment.
