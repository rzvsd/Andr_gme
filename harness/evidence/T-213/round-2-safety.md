# T-213 round 2: safety audit

Result: **pass**. No blocking findings.

Rules: gates.md section 5, first two bullets only (secrets and tokens; personal data).
Scope: `src/ui/lanternCard.js` (new), the diff of `tests/menuLayout.test.js`, and the files that were in
`harness/evidence/T-213/` when the audit ran: 17 pictures, plus the logs, notes, reviews and scripts. The files of T-206
were not audited.

## Secrets and tokens: none
- Pattern search for keys, passwords, bearer and private key text, and common token formats: no real hit. The hits are
  the `tokens.js` design file and the "secret" cards of the game.
- Search for strings of 40 or more characters: only font file names in the build logs.
- `browser.mjs` reads one environment variable, the path of Chrome. It prints no environment values.

## Personal data: none that blocks
- Search of the text files for the Windows user name, the git user name, home and temp folder paths, email addresses, the
  computer name, MAC addresses and IP addresses: no hit, except 127.0.0.1 in the two scripts.
- The 17 pictures have no text or EXIF metadata and no data after the end of the image. I looked at all of them, scaled
  down: they show only game cards, with no browser frame or desktop.
- The save data in the test and in `browser.mjs` is made up (fixed counts, the date 2026-12-12).
- No dev server log is in the folder. `vite.mjs` binds to 127.0.0.1. Chrome runs with a new temporary profile.
- The only log call in the new source writes a drawing error to the console. It holds no user data.

## Findings
1. **minor, not blocking.** `try-1-verify-menuLayout.log:2`, `try-1-verify-test.log:6`, `try-2-verify-menuLayout.log:2`,
   `try-2-verify-test.log:6`. The Vitest `RUN` line has the absolute project path on drive D. It is not a home folder path
   and has no user name. Committed files already have the same drive path (65 files at HEAD).
   Fix, optional: replace the path in these four lines with `<repo>`.
