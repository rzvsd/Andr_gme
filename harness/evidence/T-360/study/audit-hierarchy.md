## The map today
No back stack: BACK and the Back key always go Home; only the Star Book returns to its caller. d = taps.

```
HOME  (Back key: leaves the app)
├ PLAY → match {level: next}                               d1
├ DAILY tile → match {daily}; once played: dialog [SHARE, CLOSE]
├ FREE DUEL tile → DUEL page            (only path)        d1
│   3 maps (locked = shake, dead end) · PLAY → match {map, botRank}
├ HERO HALL door, or hero plate {hero} → HALL              d1
│   8 pods (tap = use) · PLAY → match · UPGRADE → WORKSHOP {tab}
│   └ STAR BOOK pill → BOOK {back: hall}  (only menu path) d2
│       card → large → turn · USE
├ WORKSHOP door → WORKSHOP, always on UPGRADES             d1
│   4 tabs · ‹ › next hero · HEROES → HALL · PLAY → match
│   locked item: preview and rule (dead end) · NIGHT LIGHTS on 2 tabs only
├ LEVEL MAP door → LEVELS at the next level                d1
│   PLAY → match {level} · later levels: look only
├ TODAY tile → dialog, 3 text lines     (dead end)
├ SETTINGS pill → SETTINGS              (only path)        d1
│   5 switches · REPLAY TUTORIAL → match · RESET, PRIVACY, ABOUT dialogs
├ not tappable: Star Road, coins, DAY n
└ link only: FRIEND'S CHALLENGE dialog [LATER = gone, PLAY]
MATCH   pause: QUIT → Home · end → RESULT
RESULT  REMATCH | NEXT LEVEL | TRY AGAIN | SHARE · CHALLENGE A FRIEND (only here)
        MENU → Home; after a level MAP → LEVELS · new cards → BOOK {card, back: result}
        Back key → Home
```

## What stays the same, what differs
Same: band y 20–76, BACK top left on six pages, title at x 184, PLAY bottom right on five screens.

Differs without reason:
- Right end of the band: coins + SETTINGS (Home), coins + STAR BOOK (Hall), four tabs and no title (Workshop), coins or TO LEVEL n (Levels), two tabs (Book), nothing (Duel, Settings).
- Coins: Home, Hall, sometimes Levels; Workshop only on UPGRADES, at the bottom. Stars: Home and Result, else only in a locked item's preview.
- PLAY: Home starts the next level; Hall and Workshop start what was played last (`playMode`), so after a free duel "PLAY AS DOT" is a free duel (HallScene.js:154, levels.js:196).
- Result: main key in the middle, MENU in the PLAY corner; after a level the button says MAP, the Back key goes Home.
- Goals and Daily result are dialogs; the free duel is a page.

## How "new" is announced
Two marks: a NEW or READY tag on a Home door (MenuScene.js:210-217) and NEW on a pod or tile. `seen` holds item keys: leaving the Hall marks all heroes, leaving the Workshop everything else (WorkshopScene.js:130).
- Hero: Result card → door NEW → Hall opens at that pod. Complete.
- Toy, colour, design: door NEW → Workshop opens on UPGRADES, tabs carry no mark, and leaving clears marks never looked at.
- READY counts only the hero in use; the Hall shows nothing.
- New map: Result says "PLAY IT IN FREE DUEL"; tile and Duel page have no mark.
- New cards: Result only (`newCards` is emptied there); no door to the book on Home, no mark in it.
- Never marked: Level Map door, night lights opening, "TOYS CAN GROW", new Daily, new goals, rank change.

## What the save and the rules know
| Fact | Code | Shown today | Could feed |
|---|---|---|---|
| wins, matches, streaks, 3–0 wins, days played (400 dates) | progress.js:130-137,151 | "DAY n"; best streak only when the road is done | profile |
| wins per hero; card gold at 10, glow at 50 | progress.js:148, cards.js:9-10 | one Workshop line, card back | hero page |
| robot rank now and best; 6 ranks | progress.js:29,134,150 | "VS HUNTER" | mode select |
| whole Star Road, 14 gifts | progress.js:43-58 | next gift only | gift road |
| coin lines of a match | progress.js:439-449 | never; Result shows the sum | result, news |
| goals with counts; tomorrow's known | progress.js:61-70,116 | text dialog | quests |
| nearest unearned card | GameOverScene.js:136 | Result only | quests, news |
| Daily rival and rank; tomorrow's Daily | progress.js:103-113 | map and twist | mode select, news |
| 6 map secrets with hints; rivals met | progress.js:145,149,158 | Book only | collection |
| flames per level; rivals weaken per loss | progress.js:161-162, levels.js:42-45 | per stop; never told | levels, profile |
| next hero's level (3, 6, 10, 15, 20, 30) | hero/dots/family/*.js | Hall, map bubble | news |
| a hero's world as a short code | hero/dots/world.js:65 | nowhere | share a hero |

## Sections the game could truthfully have
- **PLAY**: Levels, Daily Duel, Free Duel (rank ladder, secrets per map), Friend Challenge. New: the page, a send entry outside Result.
- **HEROES**: Hall → hero page (power, upgrades, wins, card finish, night lights) → world tabs. New: the hero page, parent-child BACK.
- **QUESTS**: three goals with bars, the Daily, nearest cards. New: the page, a mark for a finished goal.
- **STAR ROAD**: 14 gifts on a road. New: the page; a "collect" tap needs new save state.
- **COLLECTION**: Star Book, secrets, rivals met. New: a door on Home, a seen list for cards.
- **PROFILE**: stats, calendar, ranks, flames. New: the page.
- **NEWS line** on Home: next gift, next hero, tomorrow's Daily, nearest card.

## Technical facts
- Nine scenes (main.js:60-68). `switchScene(name, payload)` is synchronous: onExit, onEnter, 150 ms fade from black (Game.js:83-128, 304-330). The old scene is never drawn again: travel needs two live scenes or a snapshot.
- Payloads: hall {hero}, workshop {tab}, levels {level}, book {card, back}, versus {level} | {daily} | {challenge} | {map, botRank}.
- back.js:12-26 is hardcoded: match pauses, Home minimises, book returns, all else → Home. `onBack()` exists on Home, Settings, Result only. Sub-pages need a stack.
- Each scene builds `this.controls` and paints its own band (`BACK_RECT`, `backButton`, `iconPill`, `chip`). A shared bar or rail: one ScreenBase method that adds to `controls` (hit list, focus order) and paints before `endBox`.
- `enterBase` clears the cache (place pictures repaint on entry); `exitBase` calls `heroLayer.clear()` (heroes pop in late).