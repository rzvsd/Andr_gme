# Landing page: design review (2026-12-22)

Reviewed on renders of the built site at 1280x800 and 390x844, final stage. The builder did this review, using
the design-critique and accessibility-review checklists. No screen reader and no real phone was used.

## Design critique
- **Eye goes first to:** the name, then the mint "Play now" button. Correct: one main action, repeated in the bar and at the end.
- **What works:** the page starts dark and ends in lamp light, like a round of the game. The first screen is the game idea itself: shoot, see, get seen.
- **Consistency:** colours, fonts, arches and map colours come from the game.

| Finding | Severity | Result |
|---|---|---|
| "Play now" on an upright phone opens the sideways game as a small strip | Moderate | Line "Turn your phone sideways to play." added for upright phones. Better fix: a turn-your-phone screen in the game itself (not this thread's files) |
| The win pose in the creature windows shows on mouse hover only | Minor | Accepted: decoration; the same poses are in the last section |
| No share picture (og:image) | Minor | Open: needs the public address |

## Accessibility (WCAG 2.1 AA)
| Finding | Criterion | Severity | Result |
|---|---|---|---|
| Keyboard focus could stop under the sticky bar | 2.4.7 | Minor | Fixed: `scroll-padding-top` |
| Real screen reader not tested | 4.1.2 | Unknown | Open |

Passed in `harness/evidence/T-300/check.log`: contrast (lowest 8.8:1), targets of 44 px or more, alt text, the hunt by
keyboard, pause control for the clip, reduced motion, no sideways scroll from 360 to 1920 px.

## `~/.claude/design.md`
| Rule | Result |
|---|---|
| One main action, most visible | Pass |
| Known words, visible labels | Pass |
| Few interactions | Pass: one tap to the game, a second tap to a match |
| Usable without help text | Fails on upright phones only: the "turn your phone" line |
| Nothing needs explaining | Pass; the one-line lead says what the game is |
| No dead ends | Pass: no store badge until the store page exists |
