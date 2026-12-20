# T-205 round 1: safety audit

Verdict: pass. No blocking finding, 1 minor.

Scope: gates.md section 5, the first two bullets only (secrets and tokens; personal data). The other bullets were not
checked. The auditor changed no project file.

## What was checked

The diff of the five owned files was read in full. All evidence files of T-205 were scanned, also the ones that Git ignores,
because the evidence of earlier WPs was added with force.

| Check | Result |
|---|---|
| Secrets and tokens in the diff and in all text files (keys, passwords, known token shapes, long random strings) | none. The matches are font file hashes, module names and ordinary words |
| User name, email, home folder, host name, network hardware address | none |
| IP addresses | only the loopback address 127.0.0.1. The dev server config binds to it |
| Dev server logs | none saved |
| New logging or storage of user data in the game code | none. The new recorded value is a shot counter |
| Test data | made up numbers and the creature names of the game |
| Screenshots (11 PNG) | all looked at: game screen only, no desktop, browser frame or account. No text or metadata chunks |
| Browser scripts | a new temporary Chrome profile per run, so no real browser data is read |

Limit: this is a pattern scan and a read by eye. No dedicated secret scanner was run.

## Findings

### 1. Minor: two logs hold the full folder path of the checkout
- Where: `try-1-checks.log` lines 28, 34, 35, 37; `try-1-verify-times.log` lines 16, 21, 22, 23.
- What: stack traces show the drive, the project folder and the worktree name. There is no user name and no home folder, so
  this is not personal data and does not block. Logs of earlier WPs in the repo have the same kind of path.
- Fix: before the files are added to Git, replace the path up to the worktree name with `<repo>`, as the other lines of these
  logs already do.
