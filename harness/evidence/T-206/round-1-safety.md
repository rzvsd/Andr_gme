# T-206 round 1, safety audit

Result: **pass**. 0 blockers, 0 majors, 1 minor.

Scope: `gates.md` section 5, the first two bullets only (secrets and tokens; personal data). Checked: the diff of the
files T-206 owns against 0a73488, the new files `voices.js` and `lanternOption.js`, and every file that was in this
folder before this one. The files of T-213 were not checked.

## Secrets and tokens: none
- Searched for common key formats, key and password words, and long random strings. All hits are harmless: design
  tokens, the map secrets of the game, test names, and the hashed names of font files in the build logs.
- The scripts read one environment variable, `CHROME` (the path of the browser). They do not print it.
- The scripts connect only to 127.0.0.1. The game code in the diff adds no network call and no new log line.

## Personal data: none that blocks
- No Windows user name, home folder path, computer name, email address, phone number or device address.
- The only IP address is 127.0.0.1. There is no dev server log.
- The temp folder path in `try-1-verify-build.log` is redacted.
- 12 pictures. None has a text or EXIF block, or data after the end. I looked at 6: they show only the game and the dev
  page. The other 6 are the same moment sheets in other settings, made by the same script. I did not open those.

## Findings
1. **minor** `try-1-verify-test.log:1` and `:4`
   - What: line 1 has the local time zone of the computer. Line 4 has the local project path on drive D. The path has no
     user name and is not a home folder. Committed logs, for example `harness/evidence/T-200/try-1-verify-test.log`,
     already show a path of this kind. So it does not block.
   - Fix: before the commit, cut the time zone from line 1 and change the path in line 4 to `[REDACTED]`.
