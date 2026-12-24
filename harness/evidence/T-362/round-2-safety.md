# T-362, round 2, safety audit

Result: **pass** (0 blocking findings, 1 minor).

## Scope
The change of this package only, against the first two points of the safety audit: secrets and tokens; personal data.
- Code: the lines added since 0de693e in `src/scenes/RoadScene.js`, `src/ui/roadWorld.js`, `src/main.js`,
  `src/theme/tokens.js` and `tests/road.test.js`, with the fixes of round 1 that are not committed yet.
  `src/ui/menuWorld.js` and `src/ui/lobbyParts.js` (T-365) were in the same scan.
  `dev/screens.html` and the place cache did not change in this range; the lines of ROAD in the former were looked at.
- Evidence: all text files and logs of `harness/evidence/T-362/`, its 51 pictures, and the 23 committed `road-*.jpg`
  in `harness/evidence/T-360/`.
- The added lines of the harness files (PRD, TASKS, PROGRESS).

## Secrets and tokens: none
- Search for keys, passwords, tokens, private keys and signing files, and for long random strings. The only hits are
  the word "secrets" in a test name (the secrets of a map), names of font files in the build log and a path of a module.
- No env file, keystore or signing file is in the change.

## Personal data: none
- No name, mail address, phone number, network address or path of the computer in the added code or in the logs. The
  two paths named by the code review of round 2 are cut now (`[path]`).
- The saves in the tests and on the development page are made up.
- All 74 pictures were looked at in contact sheets: only the game is on them. They hold no metadata, no path and no name.
- The page writes nothing to the console and calls no network itself. SHARE runs only on a tap; its text holds the
  number of the Daily, the score, the map, the rounds and the link of the game, and nothing about the player.

## Findings (minor, not blocking)
1. **The report names the work branch, and the name of the branch carries a tool name.**
   Where: `harness/evidence/T-362/report.md:2` and `:27`. This is the one text file here that git does not ignore, so it
   will be public. It is no secret and no personal data, but it breaks the rule for evidence files. Nine committed
   reports of older tasks have the same.
   Fix: write "work branch" in both lines before the commit.
