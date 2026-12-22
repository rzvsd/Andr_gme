# Design brief: the menu, from opening the game to playing a creature (2026-12-22)

Owner's words: "work on ... the menu ... Inform yourself about other designs, why they are success, why they are easy
to use, how to best use them, and apply for our game." The owner handed game decisions to Claude (Phase 6), so this brief
was not held for a yes. Every step can be undone.

## Goal
A player who opens the game sees who they are, can change it by picture, and starts a duel in one tap from either place.

## References and what we take
| Reference | Why it works | What we take |
|---|---|---|
| Brawl Stars, critique by a Pratt student (ixd.prattsi.org, 2025-02) | The big Play is clearly the main action. Weak: too many event tiles for a new player | One filled mint button on every screen. No new tile on Home |
| The same critique | A tap on the brawler on the start screen should open its details at once | The creature on Home opens the creature screen; its plate now says so |
| Fighting-game select screens (from search results, page not read) | Every character is on the screen at once and looks different | A picture on every tile, all 8 on one page, dark shapes for the ones not earned |
| Marvel Snap, Apple developer story | Kind words after a loss | Kept: the loss screen still shows the stars earned. No new wording |
| 13 menus browsed for T-58 and T-59 | At most five things on Home; actions grouped bottom right; ON and OFF in words | Kept. PLAY has the same place on Home and on the creature screen |

## What the walk found (844 x 390, before)
| # | Screen | Weak point | Change |
|---|---|---|---|
| 1 | Locker | You choose a creature from a 7 px dot and a word | Picture tiles for creatures, caps (close up) and colours |
| 2 | Locker | DONE and BACK do the same thing; a match is two screens away | PLAY takes the place of DONE; BACK goes Home |
| 3 | Locker, Book | Old look: other margins, other buttons, other background than Home | The shared kit and grid |
| 4 | Locker | The creature jumps to another place and gets a red rim | Same place, size and rim as on Home |
| 5 | Home | With a long name the plate says only BONKLE: nothing tells you it is a button | A second line, "3 / 8 CREATURES", and an arrow |
| 6 | Home | The Daily tile does not say what you get | Tried "+2" and a star, then took it out: Home holds at most 25 texts (principle 8) and this was number 26 |
| 7 | Result | NEW runs into BOT WINS; PLAY IT looks switched off | NEW moves to the free corner; PLAY IT is a normal button |
| 8 | Settings | LEFT-HANDED was hidden until the match could do it. It can now | The row is on |
| 9 | Home | "Locker", "STYLE" and "HEROES" name one thing | CREATURES on Home, on the tab and in the book |

## Creature screen, design px
Band y 20..76: BACK 48, LANTERN BOOK 172..364, tabs 388..840 (3 x 144, gap 10). Stage as Home: x 206, feet 316, rig 180;
name 344, rule 364, count 380. Grid 388..840 x 96..308: 4 x 2 tiles, gap 10. Bottom line y 320..384: GLOW-UP 388..568,
PLAY 592..840 (the columns of Daily and PLAY on Home). With more than 8 items a pager stands left and both get smaller.

## Not in this work
Sound, new creatures, prices or timers, the match HUD, the landing page (its own thread).
