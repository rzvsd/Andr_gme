# Design brief: the come-back loop (Blind Duel)

Lane: ship. Owner command 2026-12-09 (`/harness:design`): "proceed to develop and prepare the game end 2 end,
ready to be used ... make a deep research what makes users come back ... u decide if user vs user, user vs pc,
multiple maps, what wins bring, when to play what ... make it directly ready for launching".
The owner delegated the decisions ("u decide"), so this brief records them and the build starts at once.
First draft for review: https://claude.ai/artifact/Q9oDLcNpkFPL52qgT3REt2 (same four hooks).

## Research (2026-12-09)
| Source | Finding | Taken |
|---|---|---|
| GameAnalytics / Segwise 2025-26 benchmarks | Puzzle D1 32%, D7 12%, D30 5%; hyper-casual D30 1.4%. 60% quit when difficulty climbs too fast. Playable tutorials lift D1 by up to 50%. Offline play helps. | Learn-by-playing first match, adaptive bot, offline only |
| 7-layer retention model (dev.to, 2026) | Core loop 0-5 min, return loop 24 h (daily missions), weekly ladder, identity at 30 days (avatars, badges). Avoid punitive daily rewards and grindy passes. | Daily goals, bot ranks, Locker |
| Candy Crush (UX analyses) | Starts in seconds; early quick wins; a map that shows the next step; lives pace sessions. | Quick start and a visible road. Not lives: young players, no waiting |
| Subway Surfers (Game World Observer) | Missions of three tasks raise a multiplier; a daily challenge of about 5 min; items earned by collecting, not bought. | 3 daily goals, Daily Duel, earned unlocks |
| Brawl Stars (Naavik, PocketGamer.biz) | 2-3 min matches; every match moves the Trophy Road; unlocks along it. | Star Road; first to 3 |
| Mahjong daily apps | One puzzle of the day, a calendar of days played, calm, no penalty for missed days. | Daily Duel, days played that never resets |
| Wordle | Same puzzle for everyone, one try, spoiler-free share grid. | Share card |
| Google Play policy 2026 | New apps and updates must target API 36 since 2026-08-31. Families policy applies if kids are a target audience. | targetSdk 36; no ads, no data |

## Decisions (Claude, 2026-12-09)
| Question | Decision | Why |
|---|---|---|
| User vs user or vs PC | **Vs PC (bot) for launch**, offline. Online duels come later (Phase 4 plan) | Instant match, no server, no chat or moderation for kids; the adaptive bot keeps matches close |
| Match length | **First to 3** knockouts (was 5) | 2-3 min sessions like Brawl Stars; "one more" is cheap |
| Maps | **3 maps**: Tower (6 floors), Warehouse (low and wide, many crates), Spire (tall and narrow). Tower free, the other two unlock on the road | New places keep the dark fresh; unlocks give the road meaning |
| What wins bring | **Stars**: win 3, loss 1, a 3-0 win +1. Stars fill the **Star Road** (unlocks: heroes, maps, hats, colours). A win also moves the **bot rank** up (Rookie, Scout, Hunter, Stalker, Shadow, Legend); two losses in a row move it down | Every match counts, win or lose; matches stay close |
| When to play what | **Quick Duel**: any time, as often as you like. **Daily Duel**: once a day, the same map, bot and twist for everyone, one counted try, a share card. **3 daily goals**: small tasks for bonus stars | Habit without pressure, like a puzzle of the day |
| What never happens | No lives, no energy, no timers to wait for, no streak that resets, no ads, no purchases, no accounts, no data leaves the phone unless the player taps Share | Young players; store rules stay simple |
| Learning | The first match is the tutorial: Rookie bot, control hints in round 1 only | Playable onboarding lifts D1 |
| Why I lost | After each knockout the last seconds replay with the lights on (skip button) | Learning the dark is the skill; the replay is the "aha" |

## Structure and states
- **Home** (menu): left your fighter under a spotlight (tap: Locker). Centre: PLAY (primary, shows bot rank and map),
  DAILY DUEL (secondary, shows done or not today). Right: Star Road bar to the next unlock, today's 3 goals.
  Top: sound, days played. Map chips under PLAY (locked ones show the star count).
- **Locker**: heroes, hats, colours; locked items show stars needed. BACK.
- **Match**: as built, plus replay after each knockout, first to 3, daily twist banner in round 1.
- **Result**: WIN or LOSE, score, stars earned, road bar fill, unlock reveal, bot rank change, REMATCH (primary), MENU;
  Daily: SHARE.
- States: first launch (all empty, PLAY starts the tutorial match), Daily done (shows result, SHARE again), all unlocked.

## Build
Android phone first, landscape 844x390 and 891x411, plain JS, Canvas 2D for UI, Three.js for the world.
Saves in local storage. Share uses `@capacitor/share` on Android and the Web Share API or clipboard on the web.
