# T-202 round 4: safety audit (gates.md section 5, first two bullets)

harness:safety · 2026-12-19 · branch claude/festive-wiles-c20464 · HEAD 15d79e6 (uncommitted WP diff)

Result: **pass**. 0 blockers, 2 minors. The blocker of rounds 2 and 3 is fixed.

## Scope
- `src/hero/lantern/motion.js`, `src/hero/lantern/rigState.js` (new), the diff of `tests/versusHeroLayer.test.js`.
- Every file in `harness/evidence/T-202/`, the ones that `.gitignore` hides included.
- Other changed files belong to T-69, T-207 or the orchestrator. I did not audit them.

## Earlier findings

| # | Finding | Now |
|---|---|---|
| 1 | Blocker: network addresses in `vite.log` | Fixed. I read the whole file: all 4 "Network" lines say `[REDACTED]` |
| 2 | Minor: user name in a path in `shot.sh` | Open. Finding 1 |
| 3 | Minor: the same kind of addresses in T-67 and T-11 | Fixed in the current files (commit 15d79e6). The old commits keep them. Finding 2 |

## Findings

### 1. Minor: a home folder path with the owner's user name
- Where: `harness/evidence/T-202/shot.sh:3`, the `--user-data-dir` value. Value: [REDACTED].
- Not a blocker: the same name is already public in `project overview/developer_run.md`. A plain `git add` skips this file.
- Fix: use a variable, for example `"$TEMP/chrome-t202"`.

### 2. Minor, before this WP: the git history still has the old addresses
- Where: commits before 15d79e6, files in `harness/evidence/T-67/` and `harness/evidence/T-11/report.md`.
  The remote branch has at least a66a783, so the T-67 values are public.
- Risk: low. Nobody can reach private addresses from the internet.
- Fix: none in this WP. Only the owner can decide on a history rewrite.

## Bullet 1: secrets and tokens
Pass. `gitleaks` on a copy of the two source files, the whole test file and the evidence folder: no leaks found. My own
scan for key, token, password, private key, JWT and known provider key shapes found only design tokens and review text.
The long strings are font file names in build logs, project paths and option names.

## Bullet 2: personal data
- Code: pass. I read both source files. They have no names, paths, addresses, storage, network or log calls.
- Tests: pass. I scanned the 850 added lines and did not read them all. No hits.
- Logs, scripts and notes: finding 1 only. I removed the colour codes before the address scan, so they cannot hide one.
- Images: 37 png files. All have image data only: no text, EXIF or time data, and nothing after the end. I looked at the
  13 new ones of round 4, as small copies on one sheet. They show only game creatures and pose labels. Round 3 looked at the
  other 24.
