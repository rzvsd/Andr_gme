# T-201 round 1: safety audit

Result: pass. 0 blocking findings.

Scope: the diff of `src/scenes/TowerScene.js`, `src/tower/movement.js` and `tests/towerMaps.test.js`, plus the files in
`harness/evidence/T-201/` at the time of the audit. Only the first two bullets of `gates.md` section 5.

| Bullet | Check | Result |
|---|---|---|
| Secrets and tokens | Read the whole diff. Pattern scan of the diff and all text evidence for keys, tokens, passwords, private key blocks and long random strings. | None. The hits are test names ("tokens.test.js", "map secrets") and build asset names. |
| Personal data: code and tests | Read the diff. Scan for names, mail addresses, home paths and network addresses. | None. The change adds no log line, no network call and no new stored data. |
| Personal data: text evidence | Same scan on every `.log`, `.md`, `.mjs` and `.py` file. | None. The only network address is loopback (127.0.0.1) in `browser.mjs`. No dev server log is saved. |
| Personal data: pictures | Looked at all 6 PNG files and listed their data chunks. | Only the game screen. No text or EXIF metadata. |

## Notes, not findings
- Four test logs show the project folder on the D: drive. It is not a home folder and has no user name. Logs of earlier
  tasks in the repo show the same path.
- `browser.mjs` starts Chrome with a new empty profile in the temp folder, so no real browser profile is in the pictures.
- `.gitignore` ignores the evidence files except `report.md`. I checked the ignored files too, because the orchestrator
  can add them by force, as for T-200.
