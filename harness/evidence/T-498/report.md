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

## Try 2: the real game

- The real owner's build (14.4 MB) was fetched, unlocked and opened on the emulator. It does not start on that old WebView 83 (BUG-050, older than this task); the app then went back to the version before it, as it should, and took the next newer one.
- In Chromium at 844x390 with a stand-in for the plugin, the real game calls `ready` and `check` with its commit time, and ABOUT shows "Owner's version of ...".
- So not seen in one piece: the real game opening from a download on a current WebView. The first merge after the USB install shows it.

## Try 3: large updates (2026-12-29)

With the films of all chapters the update grew from 14 to 51 MB, and the app held all of it in memory at once. Now each file
travels alone and only changed files are downloaded; a broken download goes on where it stopped. The app needs one install
from the PC for this (`appShell` 2). `WebUpdateTest` 11 pass, `npm test` 2466 pass. Largest file now: the intro film, 6 MB.

Android 11 emulator (heap limit 192 MB), a test page with the real 40 MB of films, a local server:

| Case | Seen |
|---|---|
| A 41 MB update, one film already in the app | 13 of 14 files downloaded, "New version ready", next start shows it |
| A next version with only new code | 2 files downloaded, all 12 films copied on the phone |

## Try 4: safe to merge before the install (2026-12-31)

The owner asked for the merge before the phone could be reached. `appShell` 2 would have stopped the updates of the app that is on
the phone now, so it stays 1: the new updater reads `app/v2/`, and `app/` keeps the old single zip until the phone has the new app.
