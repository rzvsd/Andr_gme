# T-209 round 2, safety audit

Result: pass. 0 blocking findings, 1 minor.

Scope: gates.md section 5, first two bullets only (secrets and tokens; personal data), on the T-209 diff:
`LockerScene.js`, `cosmetics.js`, `versusHeroLayer.js`, `tests/menuLayout.test.js`, the two orchestrator edits
(`itemNames.js`, one comment in `progress.js`), and the files that were in `harness/evidence/T-209/` before this one.
The T-205 files are not in scope. Files that git ignores were checked as if they will be public.

## Checks
| Check | Result |
|---|---|
| `gitleaks dir --redact` on the evidence folder, the saved diff and the 6 code files | no leaks found, 8 of 8 runs |
| Search for key, token, password, secret, bearer and authorization patterns | no real hit; only design tokens (`tokens.js`, "token compliance") and the earn kind `secret` |
| Strings of 40 characters or more | the ones looked at are file names of the build and of the evidence |
| Windows user name, home folder path, email address | none |
| IP addresses | only 127.0.0.1 in the check scripts and `vite.mjs` |
| Dev server log | none in the folder |
| Pictures (84 PNG files, 62 different) | all 62 seen on contact sheets at small size: game canvas only, no desktop, browser frame or real name; no metadata chunks |
| Test data | made-up saves and creature ids; no real person or account |
| New code lines | no network call and no log line; the test uses a stub for `localStorage` |

## Findings
1. **minor, not blocking**, `try-1-verify-menuLayout.log:3`, `try-1-verify-test.log:7`, `try-2-verify-menuLayout.log:2`,
   `try-2-verify-test.log:2`. The Vitest header prints the local checkout path (drive and project folder). It has no user
   name and is not in the home folder. Older committed evidence has the same path.
   Optional fix: cut the path from the `RUN` line.
