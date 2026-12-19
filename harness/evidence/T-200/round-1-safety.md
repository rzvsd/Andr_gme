# T-200 round 1, safety audit

Result: pass. 0 blocking findings, 1 minor.

Scope: gates.md section 5, the first two bullets only (secrets and tokens; personal data). Files: the diff of
`src/tower/towerWorld.js` and `tests/towerMaps.test.js`, the new `src/tower/movement.js`, and every file in
`harness/evidence/T-200/` at 23:34. Files written later are not covered. Files of T-212 and the orchestrator are not in scope.

| Check | How | Result |
|---|---|---|
| Secrets, scanner | `gitleaks dir` on copies of the files | no leaks found |
| Secrets, patterns | grep for key prefixes, private key blocks, password, token, keystore | only test names ("tokens.test.js", "map secrets") |
| Long strings | grep for 40 or more key-like characters | only font file names and one file path |
| User name, home folder, computer name | grep in text files; user name and home folder also in the image bytes | none |
| Email addresses | grep | none |
| IP addresses | grep | only 127.0.0.1, in `bot-matches.mjs` |
| Screenshots | the 3 `bot-matches-*.png` viewed; the 3 `try-1-verify-*.png` have the same SHA-256 | game screen only |
| Image metadata | list of PNG chunks | no text or EXIF chunk, no data after the end |
| Fixtures | read | map places, seeds and bot results only |
| Dev server log | list of files | none saved |

`bot-matches.mjs` starts Chrome with a new temporary profile, so no data of the user's own browser is in the pictures.

## Findings
1. **minor, optional**: `try-1-checks.log:3`, `try-1-verify-test.log:6`, `try-1-verify-towerMaps-test.log:2`. The Vitest
   header prints the project folder with its drive letter. It holds no user name and is not a home folder, and 47 committed files
   already have such a path. No fix is needed for the push. To remove it, replace the path with `<repo>`.

The other bullets of section 5 were not checked here. They belong to the audit before the phase PR.
