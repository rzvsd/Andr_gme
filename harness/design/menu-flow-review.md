# Design review: the menu flow (2026-12-22)

Reviewed on pictures at 844x390, 891x411 and 800x360 and in a real browser by touch and by key. One reviewer: the
builder. No player has tried it yet.

## Usability and hierarchy
| Point | Result |
|---|---|
| One main action | Pass. One filled mint button on Home, creature screen and Result; PLAY has the same column on the first two |
| Steps to change creature and play | 3 taps: creature, tile, PLAY. Before: 4 (DONE, then PLAY on Home) |
| Recognise, not read | Pass. 8 creatures as pictures on one page; locked ones are dark shapes with a count |
| Same place, same thing | Pass. BACK, title and the creature do not move between screens |

## Found and fixed in the review
- Red rims on every tile looked like a selection: now white.
- Caps were too small to see (0.3 units): the CAPS tab shows a close look at the cap.
- OWN COLOUR ran over its tile at 800x360: now OWN.
- The next-card line on Result ran under the card at 800x360: the rule now stands alone when it is too long.
- LIGHT IT UP and UNLOCKS AT said the same: the creature screen now says only the rule ("REACH 40 STARS") and the count.
- USE in the book let the shelves show through: it has a solid back now.
- "+2" on the Daily tile made 26 texts on Home (limit 25): taken out.

## Accessibility
| Check | Result |
|---|---|
| Touch | 56 px or more with 10 px gaps on Home, Settings, creature screen; layout tests |
| Text | 12 real px or more on the kit screens; the render rig checks Home and Settings |
| Contrast | `muted` on `bg` is 6.9 : 1, `accentInk` on `accent` 13.4 : 1 (calculated, sRGB) |
| Not by colour alone | Selected = border and ON; locked = lock and count; new = the word NEW |
| Keyboard | Tab, arrows, Enter and Escape work on Home, Settings, creature screen and Result. The Lantern Book has only Escape |
| Left hand | LEFT-HANDED swaps the stick and the buttons in the match (seen in the browser) |
| Screen reader | Not supported: the game is one canvas |

## Open
- Frame rate and the camera cut-out on a real phone. Headless on this PC, software drawing: 48 fps on the creature screen
  while its 8 pictures are made, worst frame 83 ms. That says little about the phone.
- Star prices, sound and the match itself were not part of this work.
