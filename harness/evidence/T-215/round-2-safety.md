# T-215 round 2: safety audit (gates.md section 5, first two bullets)

Scope: the WP diff only. Files: `src/scenes/LanternBookScene.js` (new), `src/scenes/LockerScene.js`,
`src/main.js`, `tests/menuLayout.test.js`, and `harness/evidence/T-215/` (16 pictures, 13 logs, 2 scripts, 7 notes).

Result: PASS. No blocking findings.

## 1. Secrets and tokens

- Scanned the code diff and the new scene for keys, tokens, passwords, bearer headers, private key blocks,
  cloud key prefixes, keystore and signing words. No hit. The only "token" and "secret" words are design tokens
  (`theme/tokens.js`) and the "secret" card kind (game content).
- No network calls (`fetch`, XHR, beacon) in the new code. Storage use is only the `localStorage` stub in the tests.
- Evidence scripts: `browser.mjs` uses `http://127.0.0.1:5187/`; `vite.mjs` binds 127.0.0.1 and puts its cache
  under the OS temp folder through `tmpdir()` at run time. No path or credential is written in the file.
- Logs: no secret in any of them.

## 2. Personal data

- Code: no names, emails, IP addresses or user paths. The only URL is an old comment in `main.js`
  (`http://localhost:5173/?fps=1`), not from this WP.
- Pictures: 16 PNG files, only game renders (Locker, Lantern Book). No text chunks or other metadata in the files.
  One checked by eye (`try-1-browser-891-locker.png`): game UI only.
- Notes and reviews: no Windows user name, home folder, temp folder or IP address. The reviewers name only
  "the scratchpad" and "port 5187", not a path.

## Findings

### Minor 1: absolute checkout path in the vitest logs

- where: `try-1-verify-book-cases.log`, `try-1-verify-fullsuite.log`, `try-1-verify-menuLayout.log`,
  `try-2-verify-book-cases.log`, `try-2-verify-fullsuite.log`, `try-2-verify-menuLayout.log`, line 2
  (the vitest RUN banner).
- what: the banner holds the absolute path of the worktree on a data drive. It has no user name and no home or
  temp folder, so it is not personal data. But the run rule says no absolute paths in saved logs.
  Earlier committed evidence (for example T-200, T-201, T-202) has the same banner, so this is not new.
- fix: replace the path on line 2 with `<repo>` before the commit (for example
  `sed -i 's#[A-Za-z]:/[^ ]*festive-wiles-c20464#<repo>#'` on the six files), or save vitest output with
  `--reporter=dot` or without the banner next time.
