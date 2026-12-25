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

Blind Duel is a one-on-one shootout in the dark. You can't see your rival, only the clues it leaves:
ripples from its footsteps, the thud of a landing, the flash of a shot. Every shot you fire gives you away too.
Listen, sneak, hide in a locker, then strike.

• Quick duels: first to 3 knockouts, about two minutes a match.
• Meet Dot, a small planet, and its family: a meteor, a comet, a ringed planet, a star, a moon, a sun and a black hole. None is stronger than another.
• Build a world on your hero: houses, trees, rockets, a volcano. Move them, make them grow, and your rival sees them.
• Levels that never end: new maps, new weapons, stronger rivals, two rivals at once.
• Watch the replay: after every knockout the lights come on and you see what really happened.
• Three maps with their own surprise: open the sprinklers in Tower, set off the fireworks in Depot, ring the bell in Spire.
• Pick up a weapon: a flare that lights the room, a quiet shot, a snare and more.
• The Daily Duel: one new challenge every day, the same for every player.
• Win stars and earn heroes, toys, colours, maps and cards by playing. Losing earns stars too.
• The rival gets better as you win, from Rookie to Legend.
• No ads. No purchases. No account. Works offline.

You play against the computer.

## Graphics (all in `docs/store/`, pictures made 2026-12-23 from the current game; **the video is older and still shows the old heroes: do not upload it, record a new one first**)
| Play Console field | File | Size | Alt text |
|---|---|---|---|
| App icon | `icon-512.png` | 512x512 PNG | Dot, a small planet with a house and a tree on its head, in front of a big orange moon |
| Feature graphic | `feature-1024x500.png` | 1024x500 PNG, no transparency | Blind Duel: Dot, a small planet with a house on its head, faces Clunk, a green meteor, at night |
| Phone screenshot 1 | `1-every-shot.jpg` | 1920x1080 | Dot jumps over Zip, a comet, in the dark tower |
| Phone screenshot 2 | `2-pick-your-hero.jpg` | 1920x1080 | The hero screen with all eight heroes |
| Phone screenshot 3 | `3-build-a-world.jpg` | 1920x1080 | Dot with a house, a tree, a rocket and a windmill, and the toys to choose from |
| Phone screenshot 4 | `4-fireworks.jpg` | 1920x1080 | Fireworks light the warehouse and show Clunk and Gulp |
| Phone screenshot 5 | `5-replay.jpg` | 1920x1080 | The replay with the lights on shows Dot and Zip |
| Phone screenshot 6 | `6-endless-levels.jpg` | 1920x1080 | The road of levels, with level 33 open |
| Phone screenshot 7 | `7-stars-and-cards.jpg` | 1920x1080 | The win screen with Dot and a new gold card |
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
- Play counts: today they stay on the phone, so the answers above are true. **When the count server goes on (T-401)**, change
  in the same release: `COUNT_SERVER` in `src/config/playCounts.js`, `docs/PRIVACY.md` and these answers
  (`tests/privacyText.test.js` fails until they agree):
  - Data safety: collected, **App activity > App interactions**; not shared; encrypted in transit; optional (the player can
    turn it off in Settings > PRIVACY); purpose Analytics. No other data type.
  - Text for the policy: "To learn which levels are too hard, the game sends us one line for each match: the level (or
    `duel`, `daily`, `friend`), the result (win, loss or quit), the seconds played, the hero, the game version, and app or
    web. It holds no name, no account, no device number and no date, so we cannot tell who played. As with any internet
    request, our server sees the internet address (IP) while the line arrives; we do not store it. Settings > PRIVACY has
    a switch that turns the counts off." The parts that say nothing is collected or leaves the phone go.
- Target audience: the owner wants players of **8 to 12** (2026-12-26); the older advice here was 13 and over. Ticking an
  age group under 13 in Play Console puts the app under the
  [Families policy](https://support.google.com/googleplay/android-developer/answer/9893335) with its extra review. It asks to
  disclose data collected from children and forbids device and advertising ids; the game has no ids, ads or chat. The owner
  ticks the age groups; the game itself needs no change either way.
- Privacy policy URL: required. Paste https://rzvsd.github.io/Andr_gme/privacy/ (made from `docs/PRIVACY.md`).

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
