# Google Play launch kit: Blind Duel

Status 2026-12-09: the game is feature complete for version 1.0.0 (Phase 7 in `harness/PRD.md`).
What is left needs a person: build and sign on the owner's PC, the Play Console account, and a 10-minute phone test.

## App facts
| Field | Value |
|---|---|
| App name | Blind Duel |
| Package | `com.andr.gme` (permanent once published; change it in `capacitor.config.json` and `android/app/build.gradle` **before** the first upload if you want e.g. `com.blindduel.game`) |
| Version | versionName 1.0.0, versionCode 1 (raise versionCode by 1 for every upload) |
| Target API | 36 (Google Play requirement since 2026-08-31), min API 23 |
| Orientation | landscape |
| Category | Game › Action |
| Price | Free. No ads, no in-app purchases |
| Internet | not used |

## Store text
**Short description (80 max):**
Duel in the dark. Read the ripples, hide in lockers, land the shot first.

**Full description:**
The lights go out. Your rival is somewhere in the tower.

BLIND DUEL is a one-on-one shootout in the dark. You can't see the other fighter, only the clues they leave:
footstep ripples, a landing thud, the flash of a shot. Every shot you fire gives you away too. Sneak, listen,
hide in a locker, grab a FLARE to light the room, then strike.

• Quick duels: first to 3 knockouts, about two minutes a match.
• A rival that grows with you: the bot climbs from ROOKIE to LEGEND as you win.
• Watch the replay: after every knockout the lights come on and you see what really happened.
• The Daily Duel: one new challenge every day, the same for every player. One try counts. Share your result card.
• Three daily goals for bonus stars.
• The Star Road: every match earns stars, win or lose. Unlock heroes, maps, hats and colours.
• Three maps: TOWER, DEPOT and SPIRE.
• Five weapons: BLASTER, BOOMER, WHISPER, FLARE and SNARE.
• No ads. No purchases. No account. Works offline.

## Graphics
- Icon 512x512: export from `android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png` source art (upscale or redraw at 512).
- Feature graphic 1024x500: still needed (a person or a design task).
- Phone screenshots (16:9, 1920x1080): `docs/store/` — Home, match in the dark, replay, result with unlock, Locker.

## Content rating and policy answers (Play Console)
- Violence: cartoon fighters with blasters, no blood, no death shown (a fighter falls over and stands up next round).
  Expected rating: PEGI 7 / ESRB Everyone 10+ (the questionnaire decides).
- Data safety: **No data collected, no data shared.** No encryption question applies (nothing is sent).
- Permissions: `VIBRATE` (merged from `@capacitor/haptics`, for the vibration setting). It reads and sends nothing, so Data safety stays "no data collected".
- Ads: **No.**
- Target audience: recommended **13 and over** for the first release. The game is safe for younger players (no data,
  no ads, no chat), but choosing under-13 puts the app in the Families programme with its extra review.
  That is the owner's choice; nothing in the code has to change either way.
- Privacy policy URL: required. Publish `docs/PRIVACY.md` as a page (GitHub Pages or any site) and paste the link.

## Build and sign (owner PC)
```bash
npm ci
npm run build
npx cap sync android
cd android
./gradlew bundleRelease     # signed when android/keystore.properties exists, see docs/RELEASE.md
```
Upload `android/app/build/outputs/bundle/release/app-release.aab` to an internal test track first.
Use Play App Signing (Play keeps the app key; you keep the upload key from `docs/RELEASE.md`).

## Before you press Publish
1. Play 10 minutes on the phone: every control, a full Daily Duel, the share sheet, the Locker. (T-43)
2. New personal developer accounts must run a closed test with at least 12 testers for 14 days before production.
3. Fill the store listing, content rating, data safety, target audience and the privacy URL.
