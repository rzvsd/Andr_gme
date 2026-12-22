# T-202 round 2: safety audit (gates.md section 5, first two bullets)

harness:safety · 2026-12-19 · branch claude/festive-wiles-c20464 · HEAD a66a783 (uncommitted WP diff)

Result: **fail**. 1 blocker, 2 minors. The code and the tests are clean. The blocker is one log file.

## Scope
- `src/hero/lantern/motion.js`, `src/hero/lantern/rigState.js` (new), the diff of `tests/versusHeroLayer.test.js`.
- Every file in `harness/evidence/T-202/`.
- Other changed files belong to T-69, T-207 or the orchestrator. I did not audit them.

## Why evidence files count
- The GitHub repo is public (`gh repo view`).
- `steps/swarm.md` section 5 says the evidence folder is committed, with `[REDACTED]` for personal data.
- `.gitignore` skips most evidence files, so a plain `git add` takes only `report.md` from this folder. But commit
  4c68d55 has the logs and images of T-67 and T-68, and it is on the remote branch. So I expect the same for T-202.

## Findings

### 1. Blocker: the dev server log shows the owner's network addresses
- Where: `harness/evidence/T-202/vite.log:6` to `:9`.
- What: Vite printed 4 "Network" lines. They give three private network addresses of the owner's PC and one in the
  [REDACTED]/10 range, which VPN tools such as Tailscale use. Values: [REDACTED].
- Risk: low. These addresses are not reachable from the internet. But they show the owner's home network, and the
  rule is "nothing private in a public repo".
- Fix: delete `vite.log` (no other T-202 file uses it), or replace the 4 addresses with `[REDACTED]`.

### 2. Minor: a home folder path with the owner's user name
- Where: `harness/evidence/T-202/shot.sh:3`, the `--user-data-dir` value.
- What: the path has the Windows user name ([REDACTED]). Not a blocker: the name is already public in
  `project overview/developer_run.md`.
- Fix: use a variable, for example `"$TEMP/chrome-t202"`.

### 3. Minor, before this WP: the same kind of addresses are already public
- Where: `harness/evidence/T-67/try-2-verifier-vite.log`, `try-3-verifier-vite.log`, `try-5-verifier-vite.log` and
  `harness/evidence/T-11/report.md`.
- What: they are tracked. The T-67 logs are on the remote branch.
- Fix: the orchestrator redacts them in a new commit. The old commits still have them. Only the owner can decide on a
  history rewrite.

## Bullet 1: secrets and tokens
Pass. I scanned for key, secret, token, password, bearer, private key blocks, keystore, JWT, and AWS, GitHub, Slack,
Google and `sk-` key shapes, and looked at long strings (first 60 hits). All hits are design tokens, file names, font file
hashes in build logs or comment lines. `motion.js` and `rigState.js`, read in full, have no env access.

## Bullet 2: personal data
- Code and tests: pass. No names, paths, addresses, storage, network or log calls.
- Logs, scripts and notes: findings 1 and 2. The other paths are project paths on drive D with no user name.
- Images: 16 png files. I looked at 8; they show only game creatures. All 16 have only image data chunks: no text, EXIF
  or time data, and nothing after the end.

## Note for the orchestrator
A quick scan found the same kind of hits in `harness/evidence/T-69/` (`try-1-verify-server.log`,
`try-1-verify-server2.log`, `try-0-baseline.log`). They belong to the T-69 audit.
