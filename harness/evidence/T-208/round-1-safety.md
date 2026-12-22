# T-208 round 1, safety audit

Result: pass. 0 blocking findings, 1 minor.

Scope: gates.md section 5, first two bullets only (secrets and tokens; personal data), on the T-208 diff:
`versusHeroLayer.js`, `buildLantern.js`, `uiKit.js`, `itemNames.js`, `tests/versusHeroLayer.test.js`, and the files that
were in `harness/evidence/T-208/` before this one. The T-204 files are not in scope.
`.gitignore` covers all of this folder except `report.md`, but older tasks have their logs and pictures in git. So every
file here was checked as if it will be public.

## Checks
| Check | Result |
|---|---|
| `gitleaks dir --redact` on the evidence folder, the saved diff and the 5 code files | no leaks found, 7 of 7 runs |
| Search for key, token, password, secret, bearer and authorization patterns | no real hit; only design tokens (`tokens.js`, "token compliance") |
| Strings of 32 characters or more | only file paths, test names and file names of the build |
| Windows user name, home folder path, email address | none |
| IP addresses | only 127.0.0.1 in the check scripts and `vite.mjs` |
| Dev server log | none in the folder |
| Pictures (41 PNG files) | seen on one contact sheet at small size: game canvas only, no desktop, browser frame or real name; no metadata chunks |
| Test data | made-up saves and creature ids; no real person or account |
| New code lines | no network call and no log line; `uiKit.js` reads only the local `reduceFlashing` setting |

## Findings
1. **minor, not blocking**, `try-1-verify-test.log:6`. The Vitest header prints the local checkout path (drive and project
   folder). It has no user name and is not in the home folder. Older committed evidence has the same path.
   Optional fix: cut the path from the `RUN` line.
