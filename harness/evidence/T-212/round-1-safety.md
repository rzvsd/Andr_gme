# T-212 round 1, safety audit

Result: pass. 0 blocking findings, 1 minor.

Scope: gates.md section 5, first two bullets only (secrets and tokens; personal data), on the T-212 diff:
`src/hero/lantern/cards.js`, `src/config/progress.js`, `tests/progress.test.js` and the 15 files in
`harness/evidence/T-212/` that existed before this file. The T-200 files and `harness/PROGRESS.md` are not in scope.

## Checks
| Check | Result |
|---|---|
| `gitleaks dir --redact` on the 3 code files and the evidence folder | no leaks found, 4 of 4 runs |
| Search for key, token, password, bearer and keystore patterns | no real hit; only the file name `tokens.test.js`. "Secret" in this diff is a map secret of the game |
| Strings of 32 characters or more | only build file names, paths and one digit string at `tests/progress.test.js:472` (expected Daily Duel picks, in the file before T-212) |
| Windows user name, home folder path, email address | none |
| IP address, localhost, device or network name | none |
| Screenshots and dev server logs | none in the folder |
| Test data | made-up saves with stars, wins and card ids; no real person or account |
| Player data in the save | new fields are card ids, counts per map and day keys; the two source files add no log line and no network call |

## Findings
1. **minor, not blocking**, `harness/evidence/T-212/try-1-verify-progress-test.log:2` and `try-1-verify-test.log:6`.
   The Vitest header prints the local checkout path (drive and project folder). It has no user name and is not in the
   home folder, and older committed evidence has the same path. Optional fix: cut the path from the `RUN` line.
