# T-367 The menu on the owner's phone

## Try 1 (2026-12-25): pass

Build: `main_2` at 7537ddc (merge of PR 16), a debug build made on the owner's PC and installed over the old app (`adb install -r`). Nothing
was uninstalled or cleared. The run was made by a session on that PC; this page is its report, shortened. The raw frame times stayed there.

- **Save:** stars, coins, wins, heroes, toys and cards are the same before and after the install. Looking at pages clears NEW marks, so the
  save was written back after the measuring; it then matched byte for byte.
- **Screen:** 120 Hz. Real taps, a recorder of the page's own frame clock. It does not see frames that Android itself drops.
- **Start:** first frame of the app after 0.37 s, first picture of the page after about 0.9 s in all.
- **Look:** Home, map, free duel, hall, hero page, star road, today, book and settings: nothing cut off, no overlap, nothing under the camera
  hole or in the round corners. No crash, no error in the log.

| # | Journey | Visit | Frames a second | Longest frame (ms) | Over 50 ms |
|---|---|---|---|---|---|
| 1 | MAP | first | 120 | 8.5 | 0 |
| 2 | HEROES (hall) | first | 120 | 16.6 | 0 |
| 3 | ROAD | first | 119 | 41.6 | 0 |
| 4 | BOOK | first | 120 | 8.5 | 0 |
| 5 | SETTINGS | first | 120 | 8.5 | 0 |
| 6 | MAP, both tabs | repeat | 120 | 8.5 | 0 |
| 7 | HEROES, 3 heroes | repeat | 120 | 8.5 | 0 |
| 8 | Hero page, 4 tabs | second | 120 | 16.7 | 0 |
| 9 | ROAD, swipe, both tabs | repeat | 120 | 8.5 | 0 |
| 10 | BOOK, 3 tabs | repeat | 120 | 16.7 | 0 |
| 11 | SETTINGS | repeat | 120 | 8.5 | 0 |
| 12 | MAP, tabs | repeat | 120 | 8.5 | 0 |
| 13 | HEROES, 3 heroes | repeat | 120 | 8.5 | 0 |
| 14 | Hero page, tabs | repeat | 120 | 8.5 | 0 |
| 15 | ROAD, swipe, tabs | repeat | 120 | 8.5 | 0 |
| 16 | BOOK, tabs | repeat | 120 | 16.6 | 0 |
| 17 | SETTINGS | repeat | 120 | 16.6 | 0 |
| 18 | MAP, tabs | repeat | 120 | 8.5 | 0 |
| 19 | Hero page, tabs | repeat | 120 | 16.7 | 0 |
| 20 | ROAD, swipe, tabs | repeat | 119 to 120 | 8.5 | 0 |

Result: pass (A-366: 55 or more in 20 journeys; A-360: no frame over 50 ms on a repeat visit).

Not measured: the first visit of the hero page (it was opened before the recorder ran), the way from a match to Result and Home, a match
itself, sound and vibration, a phone with a slower screen or chip.
