# T-365, round 3, safety audit

Result: **pass** (0 blocking findings, 1 minor).

## Scope
The change of this package only, against the first two points of the safety audit: secrets and tokens; personal data.
- Code: all lines added since 0de693e in the eight files the task owns (`src/scenes/MenuScene.js`,
  `src/scenes/LevelsScene.js`, `src/ui/lobbyParts.js`, `src/ui/menuWorld.js`, `src/theme/tokens.js`,
  `tests/home.test.js`, `tests/levels.test.js`, `tests/tokens.test.js`), with the fixes that are not committed yet.
- Harness files: the lines changed in PRD, TASKS and the brief that are not committed yet.
- Evidence: the 29 text files and logs of `harness/evidence/T-365/` that were there before this one, its 33 pictures,
  and the 7 `rewards-*.jpg` in `harness/evidence/T-360/`.

## Secrets and tokens: none
- Search for keys, passwords, tokens, private keys and signing files, and for long random strings. The only hits are
  design tokens, "the secrets of each map" in a test name, names of font files in the build logs and a folder name.
- No env file, keystore or signing file is in the change.

## Personal data: none
- No name, mail address, phone number, network address or path of the computer in the added code, the reports or the
  logs. The project path reads "[project]" in the logs. The one web address is the public help page the build tool prints.
- The saves in the tests and in the films are made up (stars, coins, goals, wins).
- All 40 pictures were looked at in contact sheets, the friend's challenge closer: only the game is on them. They hold
  no metadata and no bytes after the end of the picture.
- The added code writes nothing to the console and calls no network. The save from before a match is kept in memory only.

## Findings (minor, not blocking)
1. **The report names the work branch, and the name of the branch carries a tool name.**
   Where: `harness/evidence/T-365/report.md:2`, `:25` and `:51`. The report is not ignored by git, so it will be
   public. It is no secret and no personal data, but it breaks the rule for evidence files.
   Fix: write "work branch" in the three lines before the commit.
