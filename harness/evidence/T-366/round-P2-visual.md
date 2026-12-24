# T-366, whole-menu panel, round 2: visual review

Result: **fail** (0 blockers, 2 majors, 8 minors). Rubric average **2.5** (2.3 needed), but two starred rows are under 3 (contrast, sizes).

Judged at commit `6f2b810`. All 114 states of `dev/screens.html` at 844x390, 87 at 800x360, 16 at 891x411, four more Result
pages made with `recordMatch` (the levels that open HOOP, NOVA, RAY and GULP have no state in the list), and films on a stepped
clock in steps of 16 to 50 ms. Picture names are relative to the reviewer's folder `look/`.

## Verdict in words
The set is now one family, also at 25 % (`m/set.jpg`, `m/set25.jpg`). Result and the book, the two weak pages of round 1, have caught up:
Result has one clear order (who won, what you got, the gift, the key) and no empty panel in any of its 19 states, and the book is a
lit case in the colours of the heroes, also on a new save. The gift that falls, squashes, shakes and pops is the best motion of the
menu. What still fails is small in area and quick to fix: the name of a new superpower is the hardest word of the menu to read, and
the tabs of the book change their type on the smallest screen, which is finding 5 of round 1 on another page.

## The findings of round 1
| Round 1 | Now | How it was seen |
|---|---|---|
| 1 Result is empty and plain | gone | `m/res1.jpg`, `m/res2.jpg`, `m/newhero.jpg`; the window of a new hero is never black (`m/hero0.png`, `m/hero1.png`) |
| 2 Title cut at 800x360 | gone | YOU WIN, ROBOT WINS and ROBOTS WIN end inside their column at three sizes (`m/b800b.jpg`, `m/c891.jpg`) |
| 3 Three weak words | gone at all three places | TODAY, names of locked heroes, BEAT LEVEL n FIRST: every word at 4.5 or more, worst tenth of its pixels. New weak words elsewhere: findings 1 and 3 |
| 4 Card words under 12 px | gone | smallest word 12.0 real px on all 217 pages, cards 12.3 |
| 5 Tabs in another type at 800x360 | gone on ROAD, **new on BOOK** | finding 2 |
| 6 Two makes of the main key | gone | one key on every page, same corner, gloss and foot in proportion (`m/set.jpg`) |
| 7 Five mint buttons | gone | prices are a mint line on dark, PLAY is the one filled key (`a844/workshop-upgrades.png`) |
| 8 NOW and BEST over the edge | gone | about 8 px inside the panel at 800x360 (`b800/duel-rich.png`) |
| 9 New hero lies on the panel | gone | 14 px or more of air with all six heroes that open (`m/newhero.jpg`, `m/b800b.jpg`) |
| 10 Black stand-ins | gone | shapes in the tint of the hero (`m/hallshelf.png`, `m/slide.png`) |
| 11 Lobby without its hero, LESS FLASHING | gone | hero there from the first frame of Home (`m/rhome.png`) |
| 12 Book nearly black on a new save | gone | `m/book1.jpg` |

## What else was checked
| What | Seen | Pictures |
|---|---|---|
| Contrast of every word over the real pixels, 221 pages | findings 1 and 3, else 4.5 or more | `con844.txt` |
| Touch rects, all pages | none under 56 in the menu, none closer than 8; one edge, finding 9 | - |
| Tickets of levels: one and two gifts, flames, two robots, longest names | nothing cut; the fullest one (LEVEL 30, locked) is tight but clean | `m/tickets.png`, `b800/levels-locked.png` |
| Bubble, eight kinds | same build, picture and two lines, no word over an edge | `m/bubbles.png` |
| TODAY, five states | each state reads at once; finding 6 | `m/today.jpg` |
| Gift, 32 ms steps | falls long, lands wide, two shakes, ducks, pops; words follow; no jump | `m/gift.png` |
| First 800 ms of Result | title, lights, panel, rows, count, one after another | `m/enter.png` |
| PLAY under a finger, 16 ms steps | face sinks 4 px in about 64 ms, base stands still | `m/keydown.png` |
| Pod that wakes, tab slide, shelf, open and close | soft and even; a shelf let go between two cards slows down onto a whole card | `m/pod.png`, `m/slide.png`, `m/shelf3.png`, `m/open.png`, `m/close.png` |
| LESS FLASHING on Result | all there at once, one 150 ms fade, no fall and no hop of the gift; finding 10 | `m/rwin.png`, `m/rhero.png` |
| Keyboard focus, nine pages | the ring is visible on each | `m/focus.jpg` |
| `npm run lint:design` | 0 findings in 17 files | - |

## Majors
1. **The name of a new superpower is nearly unreadable on its card.** `src/scenes/GameOverScene.js:723-749` (`drawPower`).
   NEW POWER (12 px) and the name of the power (24 px) are light grey on the full bright colour of the hero. Measured on the real pixels, for
   NEW POWER / for the name: NOVA **2.0 / 1.7**, ZIP **2.6 / 2.2**, RAY **2.8 / 2.3**, HOOP 3.5 / 2.9, NAP 3.6 / 2.9; only GULP passes. Needed: 4.5 and 3.
   So five of the six heroes a player can win fail, on the page of the largest reward, and it is weaker than anything round 1 found (3.0 to 4.4).
   The words also stay so for as long as the page is open.
   See: result `hero` and `three`; a win of level 15 with NOVA. Pictures `hero844/hero-15.png`, `a844/result-hero.png`, `m/newhero.jpg`.
   Fix: put both words on a dark tag, as the counts on the cards of the book have it, or draw them in the dark ink of the main key on ZIP, NOVA, RAY,
   HOOP and NAP (4.9 : 1 or more on their colours) and light on GULP. Add a test of the ratio over `POD_COLORS`, so a new hero cannot fail again.

2. **On BOOK the tabs have another type than on every other page, at 800x360.** `src/ui/topBar.js:83-85`, `src/ui/frame.js:20-31`, `src/core/nav.js:57`.
   This is finding 5 of round 1, moved from ROAD to BOOK: MOMENTS became TROPHIES, which measures 104.1 where 102 fit (a tab of 106 minus 4). So all
   three tabs fall to 12 px Inter, while MAP, ROAD and the hero page keep 16 px Chakra Petch, and HOME and the counts beside them too
   (`m/tabs800.png`, `b800/book-heroes.png`). It misses by 2 design px. The frame is "the same on every menu page" (`lobby.md` 2).
   Fix: when a word is too wide, first drop the letter spacing at 16 px, then lower the size in steps of 1 px, and never change the font. Or give the
   three tabs widths by their words (HEROES needs 83, it has 106). Add a test: at 800x360 every tab of every section has the size and font of the bar.

## Minors
3. **Counts on the lower shelf of the book are a little weak.** `src/scenes/LanternBookScene.js:625-626`: the counts of SHINY and ROAD, 12 px, 4.0 to 4.2, because the
   back wall gets lighter towards the bottom (`a844/book-heroes.png`). On RECORDS the zeros under the heroes: 3.7 to 4.4 (`m/book1.jpg`).
   Fix: `COLORS.text` for the counts, or the wall one step darker behind the signs.
4. **The new hero jumps once when it comes alive.** `GameOverScene.js:705-719`. Between 1792 and 1808 ms the still in its win pose (112 px high, eyes shut) becomes the
   live hero in its resting pose (140 px high, 99 to 131 px wide, eyes open), and the word NEW is gone in the same frame (`m/jump.png`, `m/stepout.png`).
   After that the shrink into the sign and the pop on the stage are soft. Fix: start the live hero at the size of the still and in the win pose
   (`win: true`), or cross-fade over 80 ms; fade NEW out with `m.step`.
5. **The next hero is black on two pages and in full colour on the others.** `src/ui/resultParts.js:91`, `src/scenes/RoadScene.js:699` (`unlit`). NOVA as the next gift is a
   black star on ROAD and on Result (`a844/road-doneHero.png`, `a844/result-roadDone.png`); the ticket, the island, the bubble and the hall show such a hero in colour
   (`m/tickets.png`, `m/bubbles.png`), and the book in its tint. A black shape in the ring is also a weaker wish than NOVA itself.
   Fix: the coloured picture, as `nextThing.js` says it ("a thing that is still ahead shows as it will look").
6. **On a SPIRE day the hands of the clock stick out of the head of the rival on TODAY.** `src/ui/roadWorld.js:485` (`dailyWindow`) and its picture. The hero covers the middle of the clock,
   the marks lie outside the window, so two dark bars seem to go through HOOP (`m/hands.png`). Fix: the picture of the window without hands, or its clock
   moved up and left until its middle can be seen.
7. **The shallow water of two islands is cut by a straight line.** `src/ui/islandWorld.js:8` (`ISLAND.x` 16). SNOW ISLE and the candy island reach further left than their picture: a
   vertical edge 65 px long at the left (`m/snow-edge.png`). The other three are round. Fix: `ISLAND.x` 4 and 12 px more width.
8. **On BOOK the stars read as the count of RECORDS.** `src/ui/topBar.js:52-61`. While the road runs, the star stands 17 px behind the word RECORDS, as near as one tab to the next,
   and 155 px before the coins: "RECORDS ★ 27" (`a844/book-heroes.png`). With the road done it moves to the coins and all is well.
   Fix: only Home and STAR ROAD need the free place; on the other pages always use the right position.
9. **Small edges in the book.** `LanternBookScene.js:29-32`, `:636`, `:648-656`. (a) A shelf that moves cuts its cards with a straight line in the middle of the case (`m/hallshelf.png`): add
   side boards or a 16 px fade. (b) The sixth card and its touch rect end at 849; the edge of all other pages is 840. (c) The arrow "more below" stands on the
   shelf board with its tip (`m/detail1.png`): 6 px up. (d) Two-line names AT NIGHT stand 2 px under their count tag: tag 3 px up.
10. **With LESS FLASHING the new hero comes out of black.** `GameOverScene.js:716`, `:719` (`dim: this.fade`). For about 100 ms ZIP is a dark figure beside a bright DOT
   (`m/rhero.png`, 48 ms). `DESIGN.md`: never ramp `dim` for a fade, it leaves the rig black. Fix: `dim: 1` and full size from the first frame, as on Home.

Idea, not counted: about 6 s after a lost match the hero hops and laughs (`m/loss.png`, 6000 to 6500 ms), a quirk of its rest. A shrug or a look at the key would fit better.

## Rubric
Same rows as round 1.
| Row | Score | Why |
|---|---|---|
| T1 ★ tokens | 3 | lint 0 |
| T2 type | 2 | 12 px floor holds on every page; finding 2 |
| T3 colour | 2 | one mint key per page now; light words on bright paint, finding 1 |
| T4 layout, rhythm | 2 | Result and the ticket have even gaps; findings 8, 9 |
| V1 coherence | 2 | one family, no page falls behind; findings 2, 5 |
| V2 one set of parts | 3 | one key, one glass, one ball for a gift, one tag for a count |
| V3 density | 3 | no empty panel, no dark page, fullest Result (`result-goals`) still reads |
| M1 motion is there | 3 | films |
| M2 motion quality | 2 | finding 4, else soft at 16 ms steps |
| M3 ★ reduced motion | 3 | no fall, no flight, no hop of a part; finding 10 is colour only |
| A1 ★ touch | 3 | measured |
| A2 ★ contrast | **1** | findings 1, 3 |
| A3 ★ keyboard and focus | 3 | `m/focus.jpg` |
| A4 ★ three sizes, longest numbers | **2** | finding 2; nothing is cut or too small any more |
| C1 words | 3 | short, true, one meaning on every page seen |

Sum 37 of 15 rows: 2.5. In round 1: 33, 2.2.

## The two weakest pages
1. **Result with a new hero.** The rest of it is strong; the card needs its two words readable (finding 1) and one smooth frame (finding 4).
2. **BOOK at 800x360.** Finding 2 first, then 8 and 9.

## Not verified
Colours and brightness on a real screen, how long the tinted stand-ins last on a phone, and smoothness: this machine has no graphics card.
`npm test` and `npm run build` were not run here: the brief of this panel asks for the tests named in a task only.
