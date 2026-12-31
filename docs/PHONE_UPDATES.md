# The owner's phone updates itself

Razvan, 2026-12-29: the server should update the app on the phone by itself, as it will for players.

## What happens
1. Something is merged into `main_2`. GitHub (`.github/workflows/pages.yml`) tests it, publishes the public game, and builds
   the owner's version (`npm run build:owner-update`).
2. That version goes to `https://rzvsd.github.io/Andr_gme/app/v2/`: `owner.json` (which version), `owner.bin` (the
   list of files) and `files/` (the game), all but the first locked. The page is public, the game in it is not: only the owner's phone has the key that opens it.
3. The phone looks for it when the game opens and when it comes back to the screen (at most every 10 minutes), fetches it
   quietly, and shows it at the next start. Never in the middle of a match. Saves stay. It downloads only the files that changed,
   one at a time, and goes on after a broken download: new films cost their own size, not the whole game.
4. Settings, ABOUT says which version runs. "New version ready" means: close the game and open it again.

A version that does not start is dropped at the next opening, and the one before it comes back. Without internet the game
plays as before.

The first app that updated itself (installed 29 Dec 2026, 11:15) reads `app/` instead, the whole game as one locked zip. Both are
published until the owner's phone has the newer app; then the zip part of `scripts/pack-owner.mjs` can go.

## When a cable is still needed
Only the web part travels: the game, its pictures, sound and films. A change of the app around it (icon, name, a new
Capacitor plugin, Java) needs an install from the PC. When the game **needs** such a change, raise `appShell` in
`package.json`; phones with the older app then say so in ABOUT and keep their version. `tests/phoneUpdates.test.js` fails when the plugins or
Java files change, as a reminder.

## The key
- `android/owner-update.pub.pem` locks. It is in the repository and is no secret.
- `android/owner-update.properties` opens. It is only in `D:\Blind Duel\android` on the owner's PC, git-ignored. Never commit,
  print or share it. An install made without this file has automatic updates off, so a build in another folder needs a copy.
- Lost or leaked: make a new pair, commit the new public file, install once by USB.
- Only the debug build reads the key. A release build for the store has updates off.

## Install (once, and for a new `appShell`)
`npm run build:owner && npx cap sync android && cd android && ./gradlew assembleDebug`, then `adb install -r`. The build needs
git, because the version is the time of its commit.

## Players
They get updates from Google Play, which installs them by itself. That needs the owner's developer account and signing
(`docs/STORE.md`); then a workflow can send each release there. The Android code here stays off for them.

Code: `scripts/pack-owner.mjs`, `src/platform/updates.js`, `android/app/src/main/java/com/andr/gme/WebUpdate.java` and `UpdatesPlugin.java`.
