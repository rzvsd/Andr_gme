# T-498: the owner's phone updates itself

How it works and how to install it: `docs/PHONE_UPDATES.md`.

## Try 1

| Check | Result |
|---|---|
| `npm test` | 79 files, 2371 tests pass |
| `:app:testDebugUnitTest` | 9 pass, 8 of them for `WebUpdate` (a package made by `scripts/pack-owner.mjs` opens in Java) |
| `npm run build` | holds no `progress_owner` and none of the owner texts |
| `npm run build:owner-update` | `owner.bin` 14.4 MB, locked |

Android 11 emulator (WebView 83), the real plugin and `updates.js` with a small test page, a test key and a local server:

| Case | Seen |
|---|---|
| Server not reachable from the page | the app's own game runs |
| New version published | fetched while the old one runs, "New version ready" |
| Next start | the new version, with localStorage kept |
| A broken version | opened once, then the one before it is back, and the broken one is not fetched again |
| `restart()` (used after a long absence) | the new version opens in place |
| A version that needs a newer app | not fetched, ABOUT says it needs an install from the PC |

Found on the way: Capacitor's `call.getLong` gives the default for a number that fits an int, so updates were always off. Fixed.

Not checked: a real phone, and the fetch from the public page (it exists only after the merge).
