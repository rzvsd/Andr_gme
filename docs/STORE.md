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
A shootout in the dark. Every shot lights the room and gives you away.

**Full description (4000 max):**
The lights go out. Your rival is somewhere in the building.

Blind Duel is a one-on-one shootout in the dark. You can't see the other creature, only the clues it leaves:
ripples from its footsteps, the thud of a landing, the flash of a shot. Every shot you fire gives you away too.
Listen, sneak, hide in a locker, then strike.

• Quick duels: first to 3 knockouts, about two minutes a match.
• Meet the Lantern Folk: eight small creatures that make their own light. None is stronger than another.
• Watch the replay: after every knockout the lights come on and you see what really happened.
• Three maps with their own surprise: open the sprinklers in Tower, set off the fireworks in Depot, ring the bell in Spire.
• Pick up a weapon: a flare that lights the room, a quiet shot, a snare and more.
• The Daily Duel: one new challenge every day, the same for every player.
• Win stars and earn cards, maps, caps and colours by playing. Losing earns stars too.
• The rival gets better as you win, from Rookie to Legend.
• No ads. No purchases. No account. Works offline.

You play against the computer.

## Graphics (all in `docs/store/`, made 2026-12-22 from the current game)
| Play Console field | File | Size | Alt text |
|---|---|---|---|
| App icon | `icon-512.png` | 512x512 PNG | Bonkle, a light bulb creature, in front of a big orange moon |
| Feature graphic | `feature-1024x500.png` | 1024x500 PNG, no transparency | Blind Duel: a light bulb creature and a candle creature face each other at night |
| Phone screenshot 1 | `1-every-shot.jpg` | 1920x1080 | Two creatures in a dark tower, lit by the flash of a shot |
| Phone screenshot 2 | `2-pick-your-creature.jpg` | 1920x1080 | The creature screen with all eight Lantern Folk |
| Phone screenshot 3 | `3-flare.jpg` | 1920x1080 | A flare lights the clock tower and the player scores |
| Phone screenshot 4 | `4-fireworks.jpg` | 1920x1080 | Fireworks light the warehouse as the player scores |
| Phone screenshot 5 | `5-replay.jpg` | 1920x1080 | The replay with the lights on shows both creatures |
| Phone screenshot 6 | `6-three-maps.jpg` | 1920x1080 | The home screen with the three maps |
| Phone screenshot 7 | `7-stars-and-cards.jpg` | 1920x1080 | The win screen with a new gold card |
| Preview video | `promo.mp4` | 1920x1080, 26 s, game sound | - |

- The video goes on YouTube first (public or unlisted, ads off, no age limit). Then paste the YouTube link in Play Console.
- The pictures and the video are real frames of the game. The matches are staged: start places and rival health were set by a script.
- The save in the menu pictures is an example save with everything unlocked.
- The app icon (`android/app/src/main/res/mipmap-*`) shows the same picture as the store icon.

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
