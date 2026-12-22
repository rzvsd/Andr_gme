# T-202 round 3: safety audit (gates.md section 5, first two bullets)

harness:safety · 2026-12-19 · branch claude/festive-wiles-c20464 · HEAD a66a783 (uncommitted WP diff)

Result: **fail**. 1 blocker, 2 minors. All three are the findings of round 2, still open. The code and the tests are clean.
The blocker needs no code change: delete one log file.

## Scope
- `src/hero/lantern/motion.js`, `src/hero/lantern/rigState.js` (new), the diff of `tests/versusHeroLayer.test.js`.
- Every file in `harness/evidence/T-202/`, the new round 3 and try 3 files included.
- Other changed files belong to T-69, T-207 or the orchestrator. I did not audit them.

## Findings

### 1. Blocker: the dev server log shows the owner's network addresses (round 2, finding 1, not fixed)
- Where: `harness/evidence/T-202/vite.log:6` to `:9`.
- What: 4 "Network" lines: three private addresses and one in the [REDACTED]/10 range (VPN tools use it).
  Values: [REDACTED].
- Can it reach the public repo? Yes, with a forced add. `.gitignore` line 19 hides it from a plain `git add`; from this
  folder only `report.md` would go in. But the evidence logs and images of T-67 and T-68 are tracked in spite of that rule, and
  three T-67 vite logs with the same kind of lines are on the remote branch. `steps/swarm.md` section 5 also says
  that the folder is committed. The repo is public.
- Risk: low. Nobody can reach these addresses from the internet. The rule is still "nothing private in a public repo".
- Fix: delete `vite.log`, or replace the 4 addresses with `[REDACTED]`. No check uses this file. The code fixer did
  not touch it in round 3, so the orchestrator can do it.

### 2. Minor: a home folder path with the owner's user name (round 2, finding 2, not fixed)
- Where: `harness/evidence/T-202/shot.sh:3`, the `--user-data-dir` value. Value: [REDACTED].
- What: not a blocker, because the name is already public in `project overview/developer_run.md`.
- Fix: use a variable, for example `"$TEMP/chrome-t202"`.

### 3. Minor, before this WP: the same kind of addresses are already public
- Where: `harness/evidence/T-67/try-2-verifier-vite.log`, `try-3-verifier-vite.log`, `try-5-verifier-vite.log` and
  `harness/evidence/T-11/report.md`.
- Fix: the orchestrator redacts them in a new commit. The old commits keep them. Only the owner can decide on a history
  rewrite.

## Bullet 1: secrets and tokens
Pass. `gitleaks` on a copy of the two source files, the whole test file and the evidence folder: no leaks found. My own
scan for key, token, password, private key, JWT and known provider key shapes found only words in the round 2 audit.

## Bullet 2: personal data
- Code and tests: pass. I read both source files in full and scanned the tests. No names, paths, addresses, storage, network or log calls.
- Logs, scripts and notes: findings 1 and 2 only. The new try 3 and round 3 files have no hits.
- Images: 24 png files. I looked at all of them, 22 only as small copies on one sheet. They show only game creatures
  and pose labels. None has text, EXIF or time data, or bytes after the end.

## To close
Delete or redact `vite.log`, then scan the folder again for addresses. No new code round is needed for this audit.
