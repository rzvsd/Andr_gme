# T-69 round 3: safety audit (gates.md section 5, first two bullets)

harness:safety · 2026-12-19 · branch claude/festive-wiles-c20464 · HEAD a66a783 (uncommitted WP diff)

Result: **fail**. 1 blocker, 2 minors. The code, the tests and the bug list are clean. The blocker is two log files.

## Scope
- The diff of `src/tower/fighterView.js`, `src/tower/towerWorld.js`, `tests/towerMaps.test.js`, `project overview/BUGS.md`.
- The files in `harness/evidence/T-69/`: all md, log and mjs files by pattern scan, all 76 png files by byte scan.
- Other changed files belong to T-202, T-207 or the orchestrator. I did not audit them.

## Why evidence files count
- The GitHub repo is public (`gh repo view`).
- `.gitignore` line 19 skips every file here except `report.md`, so a plain `git add` does not take the logs.
- But commit 4c68d55 has 38 logs of T-67 and 11 logs of T-68, and the T-67 logs are on the remote branch. So I expect
  the same for T-69. The round 2 code review closed the user name finding because of `.gitignore`. That is not safe.

## Findings

### 1. Blocker: two dev server logs show the owner's network addresses
- Where: `harness/evidence/T-69/try-1-verify-server.log:5` to `:8`, `harness/evidence/T-69/try-1-verify-server2.log:5` to `:8`.
- What: Vite printed 4 "Network" lines in each file: three private network addresses of the owner's PC and one in the
  [REDACTED]/10 range, which VPN tools such as Tailscale use. Values: [REDACTED].
- Risk: low. The addresses are not reachable from the internet. But they show the owner's home network, and the rule is
  "nothing private in a public repo".
- Fix: replace the 4 addresses in each file with `[REDACTED]`, as `try-2-verify-server.log` and
  `try-3-verify-server.log` already do. Or delete both files: no md file in this folder names them.

### 2. Minor: a home folder path with the owner's user name
- Where: `harness/evidence/T-69/try-0-baseline.log:163`.
- What: the path has the Windows user name ([REDACTED]). Not a blocker: the name is already public in
  `project overview/developer_run.md`. The verifier asked for this fix in Try 2 and Try 3 of `report.md`.
- Fix: replace the user name with `[REDACTED]`.

### 3. Minor, before this WP: the same kind of addresses are already public
- Where: `harness/evidence/T-67/try-2-verifier-vite.log`, `try-3-verifier-vite.log`, `try-5-verifier-vite.log`.
- Fix: the orchestrator redacts them in a new commit. The old commit still has them. Only the owner can decide on a
  history rewrite. (Also finding 3 of `harness/evidence/T-202/round-2-safety.md`.)

## Bullet 1: secrets and tokens
Pass. I scanned for key, secret, token, password, bearer, private key blocks, keystore, JWT, and AWS, GitHub, Slack,
Google and `sk-` key shapes, and looked at long strings. The hits are design tokens (`tokens.js`), the game's "map
secrets" tests and font file names in build logs.

## Bullet 2: personal data
- Code, tests and `BUGS.md`: pass. The added lines have no names, addresses, home paths, storage, network or log calls.
- Scripts: pass. `shots.mjs` and `try-1-hero-shots.mjs` use localhost, the standard Chrome path and a fresh temporary
  Chrome profile, so no browser data of the owner can show.
- Images: pass. I looked at 3 (two sheets and one full frame): only the game. All 76 files have only image data chunks:
  no text, EXIF or time data, and nothing after the end.
- Other logs and notes: pass, except findings 1 and 2. The other paths are project paths on drive D with no user name.
