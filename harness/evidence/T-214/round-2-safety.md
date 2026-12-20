# T-214 round 2: safety audit (gates.md section 5, first two bullets)

Scope: the WP diff only. That is `src/scenes/GameOverScene.js`, `tests/menuLayout.test.js`
and the new folder `harness/evidence/T-214/` (scripts, logs, notes, 20 PNG pictures).

Result: PASS. No blocking findings.

## 1. Secrets and tokens

- Scanned the diff of both source files for keys, tokens, passwords, bearer strings, URLs and network calls.
  None found.
- The word "secret" appears only as game content (card ids like `secret.tower.mug`, the rule
  "FIND BOTH SECRETS IN TOWER"). "tokens" appears only as the design-token module `theme/tokens.js`.
- The scene diff adds no `console`, `fetch`, `sendBeacon` or `localStorage` call.
  The test stubs `localStorage` and silences `console.warn`. Both are local test doubles.
- Evidence scripts and logs: no key, token, password or env file content.
  The browser scripts use `http://127.0.0.1:5188/` only.

## 2. Personal data

- No Windows user name, no home folder path, no e-mail address and no LAN IP address in any evidence file.
  The only IP address is 127.0.0.1.
- No dev server log is saved in the folder.
- Checked a sample picture (`try-2-browser-891-creature-end.png`): it shows the game canvas only.
  No browser bar, desktop or system text.
- Card text in the pictures ("0 WINS · 20 DEC", creature likes) is game data, not personal data.

## Minor (not blocking)

- Five Vitest logs (`try-1-verify-menuLayout*.log`, `try-1-verify-test*.log`, `try-2-verify-menuLayout.log`,
  `try-2-verify-test.log`) print the repo folder path on the RUN line. The path holds no user name and is
  not a home folder. 69 committed evidence files of earlier WPs already print the same path, so this
  is not new exposure. Fix if wanted: strip the RUN line, or run Vitest with a relative root.
- Not a safety item: the folder holds 20 pictures, above the run cap of about 15. The code or rubric
  review owns that.
