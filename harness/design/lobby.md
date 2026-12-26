# Lobby, menu structure and motion (T-360)

Owner, 2026-12-23, after playing the four places of T-350: "The direction is good but we need to go even more into
smoothness. Into elegancy. I talk specifically about the menu and what first page shows, how it behaves. Is too
simplistic. Reinforce even more the design priorities of other games." And: "First screen and also the menu
orchestration, the menu hierarchy. Is not so simple as ours."

This brief wins over `DESIGN.md` and `harness/DESIGN-DIRECTION.md` for Home, the menu structure and menu motion. It
replaces these older rules for Home: the 12-column table for every box, "nothing loops on Home", "nothing 2D over the
stage rect", "nothing opens by itself", "nothing on a control lasts over 250 ms", and the Home line of `DESIGN.md`.
What stays: tokens only, the text floor, touch rects 56 or more and 10 apart inside x 48..840 and y 20..384, one mint
primary per screen, PLAY one tap from a cold start, REDUCE FLASHING, nothing shown may be false, no money.

Evidence: four studies, three audits, four proposals and two judges, in `harness/evidence/T-360/study/`.
We take principles from the best mobile games, never a specific game's look.

## 1. Why the old Home failed (audit)
Ten boxes covered 38 % of the screen in a three-row table. PLAY was the fifth largest box. The hero was 8.5 % of the
screen and aimed at panels. The world was wallpaper under a veil. At rest only a blink moved. A door tap was a cut to
black and a 150 ms fade. A press was a 4 % shrink in one frame. The menu was flat: Home and four pages.

## 2. The menu map
```
LOBBY (the roof; Android Back leaves the app)
  PLAY key ........ match, next level                      1 tap
  hero ............ a toy: answers a poke
  name ............ hero page of the hero in use
  TODAY card ...... ROAD, tab TODAY
  bubble (0 or 1) . the one next thing, straight to it
  stars ........... ROAD, tab STAR ROAD      coins ... hero page, UPGRADES      gear ... SETTINGS
  RAIL, four sections:
    MAP ..... tabs ISLANDS (level map) · EVENT (the island of this week) · FREE DUEL (maps, robot ranks, secrets)
  EVENT door ...... the tab EVENT, from the third match on (T-408)
    HEROES .. HALL, then HERO PAGE (tabs UPGRADES · TOYS · COLOURS · DESIGNS; night lights; record line). It takes
              { hero, tab }: a look at a hero there changes nothing; buying, dressing or PLAY puts it in use. A hero with
              every upgrade says so and leads on, for a look, to the next hero that can be upgraded: the hero in use stays
    ROAD .... tabs STAR ROAD (14 gifts on a road, a gift opens a ticket) · TODAY (Daily Duel, three goals)
    BOOK .... tabs HEROES · TROPHIES · RECORDS
MATCH, RESULT (the page of the rewards, section 8), then LOBBY, or MAP after a level
```
Depth: lobby 0, section 1, page 2, then a sheet (a card over the place). Everything of the old Home is within two
taps; PLAY stays one.

Scene names: `menu` (lobby), `levels`, `duel`, `hall`, `workshop` (hero page), `road` (new), `book`, `settings`,
`game_over`, `versus`. Tree in `src/core/nav.js`: `levels`, `duel`, `hall`, `road`, `book`, `settings` have the parent
`menu`; `workshop` has the parent `hall`. BACK and Android Back go one level up this tree and BACK is labelled with
its target ("HOME", "HALL"). Two exceptions keep their caller: the book opened from Result, and Settings.
With a card open in the book BACK says BOOK and closes it; when the book was opened with that card, BACK keeps the name
of the caller and goes straight there.

### The frame, the same on every menu page (band y 20..76), rects in `src/ui/frame.js`
| Part | Rect x,y,w,h | Holds |
|---|---|---|
| Way back | 48,20,112,56 | BACK with its target. On the lobby: the wordmark, 16 px, no control |
| Tabs or title | from x 172, each tab as wide as its word needs, 96 to 120 on average, gap 10, four at most | always 16 px in the display font; the lit tab is the title; a page without tabs shows its title, 24 px. Up to three tabs end before the stars. Four tabs (the hero page only) run to x 682 and the stars leave the bar there; the coins stay |
| Stars | 520,20,164,56 | star and count, beside the coins on every page; on the lobby, while the road runs, at the left with the bar and the next gift in its ring; opens ROAD |
| Coins | 694,20,80,56 | coin and count; opens the hero page on UPGRADES |
| Tool | 784,20,56,56 | the gear on the lobby; HOME at depth 2; else the page's one tool or empty |
The primary key of a page ends at 840,384.

### Marks and the one next thing
- `src/config/marks.js`, pure functions of the save. A leaf is an owned hero, toy, colour, design, map or card, or
  the night lights of a hero, whose key is not in `seen` (`hero:`, `thing:`, `palette:`, `design:`, `map:`, `card:`,
  `night:`). An old save lights nothing: a new kind is seeded as seen once per version of the list. The night lights are seen
  at their switch; the tab COLOURS lights only for those of the hero on that page. A parent (tab, rail disc) shows one mint dot while a leaf below shows. A leaf is
  seen when its own tile was on screen for `MOTION.seenMs`; a dot never clears by leaving a page unseen.
- Only new things you own make dots. Things to do never do: they go to the bubble and the TODAY card.
- The daily gift (T-407) comes before every other line of the bubble: DAILY GIFT 3/7, +30 COINS. The tap takes it there: its
  coins fly to their count, the bubble says NEXT GIFT, TOMORROW, then the next thing. Every seventh gift taken is a big one.
  A missed day takes nothing away, and no word speaks of it.
- `src/config/nextThing.js`: `nextThing(progress, today, given)`, first hit: the new hero, then the new gift, that the last
  match gave (`given`) · an older new hero · an older new gift · an upgrade the coins can pay (after every second match; for the hero in use, or for another one when it is full) · a goal one step from done ·
  new card · else the nearest prize, counted in wins: a gift of the road, the next hero or design, the next champion, the
  night lights. There is always one. After every third match it leaves out all that is new, but never what the last match
  gave, so no line stands for days when a child does not follow it; the dots stay. It never says what the TODAY card or PLAY says. It returns what to show and
  where a tap leads (`wayTo` in `gifts.js`, one rule with Result and ROAD): a map to its place on FREE DUEL, chosen; a toy to its
  tile, lit. Result shows the same nearest prize (`nearestPrize`). A gift that is put to use, on Result or on its ticket on ROAD, is
  seen, and is no line on Home any more, not even while its show counts up. What the last match gave is known until the app closes, and is not kept in the save.
- By itself: at launch the brand moment, the arrival, then at most one sheet (a friend's challenge from a link).
  After a match: Result, then on the lobby the reward show, 1.6 s at most. The lobby pays whatever no page has paid yet,
  also after a detour over the book. No other popup.

## 3. What the lobby shows (design px, box 891 x 411)
World edge to edge, no right-half veil. Ledge at y 322 up to x 520; the big light at 392,176, beside the hero.
| Element | Rect or place | Content | Weight |
|---|---|---|---|
| Hero | x 300, feet 322, rig up to 264 (smaller for a tall look, top never above y 24); poke rect 176,64,248,248 | hero in use, empty hands, turned to the player | 5 |
| PLAY | 576,284,264,100 | PLAY 32 px; LEVEL n · UP TO +c | 5 |
| TODAY card | 576,200,264,72, glass | round window with the Daily's map; DAILY DUEL and its twist, WON 3-1, DAILY PLAYED / NEW TOMORROW after a loss, or the lock; three goal lights | 3 |
| Bubble | 452,100,152,60, glass, tail to the hero | picture of the next thing, two short lines | 3 |
| Rail | 48, 96 + 74 n, 64x64, n 0..3 | painted emblem on a glass disc and a 12 px word: MAP, HEROES, ROAD, BOOK; a dot when something new waits | 2 |
| EVENT door | 776,94,64x88, a disc of the rail on the other side, over TODAY | a pink island with a gold cup; EVENT; under it NEW, 1/3 or WON. Not there before three matches; the bubble ends 10 px before it | 3 |
| Name | touch 196,328,208,56, no box | name 24 px; superpower and level 12 px | 2 |
| Stars, coins, gear, wordmark | frame rects | no boxes | 1 to 2 |
About 16 strings, 10 controls and the hero. PLAY is 1.39 times the next box. Boxes cover about 15 %.
Eyes in the dark stand only for heroes not opened yet.

## 4. How it behaves
Every move is a function of time read in `render` (as the kit does today), starts at the first drawn frame of its
scene, and ends at once on any tap; the tap still counts. All times and distances are `MOTION` tokens.

**Cold start, once per app start (about 1 s).** Black; the hero's two eyes open (2D, in its tint) where its face will
be; the wordmark (56 px) rises on the roof front (y 356), gone at 790 ms when the hero name comes in; one blink; lights on (the world fades in, 300 ms); the hero lands when its
rig is built (drop 40 px, the `poke()` squash); the wordmark cross-fades to its 16 px slot; rail discs pop 40 ms
apart; TODAY card and bubble rise; PLAY last, 0.9 to 1 with a small overshoot, then one shine. PLAY's rect takes
taps from the first frame. No sound in the brand moment: audio is locked until the first touch.
**From a match:** today's fade, all parts in place, win hop after a win (the friends on the roofs hop too, one after
another), rewards from 300 ms.
**From a place:** the travel, mirrored; nothing else replays.

**At rest.** The hero breathes, blinks and glances; the world keeps its specks, eyes, fan or clock. An idle director
gives one 2D actor a turn at a time (PLAY shine, hero looks at the bubble or at PLAY, bubble breath); a touch pauses
it; after 60 s without a touch only breath, blink and the world go on. Never two loops at once.

**Touch.** Down: 70 ms ramp to height 0.95 and width 1.02, with the veil; the action still waits 90 ms. The main key of every page
(`ui/mainKey.js`): its face sinks into its base instead, 4 px on PLAY and in proportion on a smaller key. Release: 260 ms, one overshoot to about 1.02, no ringing; a new press
starts from the value shown. Locked: the shake, the lock sound, no action. The ticket of a locked level has no locked key: it
says how many levels are still to go to win its gift or its champion, the same number as the bubble and Result; a level with
neither says BEAT LEVEL n. Its PLAY starts the next match.
A refused save is never shown as done: the page reads the save back, shows what the phone keeps, and says NOT SAVED. Hero poke: `poke()`, the hero's voice,
its eyes on the finger; three pokes in 2 s play a quirk. It never navigates.

**Change (round 2).** Up to 6 stars fly from the hero to the star count, 60 ms apart; the count rises and bumps on
each landing; the bar fills; a reached gift pulses its ring; coins count up with one bump; goal lights draw in. 1.6 s
in all. A new dot pops once and then stands still. After a level the way back leads over the map (Result,
MAP), so the show plays there, on the counts of the bar, and Home does not replay it.

## 5. Travel: no black between menu places
`Game.travel(name, payload, { kind, origin })`. The old frame is copied (2D canvas, and the hero canvas in the same
task as its render), the scene switches, the new scene draws live underneath from its first frame, and the copy lies
over it. Nothing live is ever drawn through a scale. Input belongs to the new scene from the switch; a fast BACK
starts the next travel from the picture on screen. Kids tap twice and three times. Only the first tap is meant for the
control: until 350 ms went by without one, a touch within one touch size (56) of it and on the area of that control (8 px
larger on every side) presses nothing. It may still begin a swipe. The time counts from when the finger came down. This holds for a control that opens a place, opens or closes a card or a dialog, buys an upgrade, or leaves a match. It never holds
on BACK, in a match, or after a key and Android Back. One press at a time: a touch on a control that another finger holds, or
whose action still waits, presses nothing; BACK always answers. One share sheet at a time.
| Kind | When | What the player sees | ms |
|---|---|---|---|
| open | lobby to a section; any control that opens a page | the new place shows through a circle growing from the touched control; its heroes show only inside the circle | 300, outQuad: it moves from the first frame |
| close | BACK to the parent | the place closes into the control it came from; that control pops; the lobby hero lands when the circle has passed | 250 |
| slide | between tabs of one section | the old page moves 24 px and fades, the new one stands | 220 |
| carry | lobby or hall to the hero page and back | as open and close, and the hero keeps its rig (one shared slot, never destroyed): it never leaves the screen | 300, back 250 |
| iris | PLAY into a match | the key sinks, a dark circle closes on the hero, which stays lit (on the map, where the hero is small, on the key); then the match's own fade | 240 |
| fade | match, Result, anything else | today's 150 ms fade from black | 150 |
REDUCE FLASHING: every kind becomes a 150 ms cross-fade from the copy; no circle, no hop. Another island on the map too, and
the way from Result to a menu page and back. Between a match and Result, and into a rematch, it is a cut.
A hero's own cheer (the hop after an upgrade or a win) stays: it is no flash and no change of the page.

**Scrolling** (STAR ROAD, the shelves of the book; `src/ui/softScroll.js`): the page follows the finger, gives way softly
past its ends, runs on with the speed of the finger and slows down. A shelf rests on a whole card and never turns back
against the finger. A touch stops it and taps nothing. With REDUCE FLASHING it rests at once.
Place pictures live in a module cache keyed by screen size and are painted ahead while the lobby idles, so a place's
first frame is cheap.

## 6. Tokens (in `src/theme/tokens.js`; the old names keep their values, the match reads them)
`MOTION`: tapInMs 70, tapScale 0.95, tapWide 1.02, tapOutMs 260, keySinkPx 4, travelMs 300, travelBackMs 250,
slideMs 220, slidePx 24, hopPx 14, irisMs 240, heroInMs 140, sheetInMs 220, sheetOutMs 120,
staggerMs 40, popMs 220, dropMs 240, dropPx 40, brandMs 1000, lightsMs 300, flyMs 480, flyGapMs 60, bumpMs 180,
bumpScale 1.18, showMs 1600, shineEveryMs 6500, glowTurnMs 4000, idleTurnMs 4000, idleQuietMs 60000, seenMs 400.
`EASE`: outQuint, inCubic, decel = bezier(0.05, 0.7, 0.1, 1), accel = bezier(0.3, 0, 0.8, 0.15),
back(c)(t) = 1 + (c + 1)(t - 1)^3 + c(t - 1)^2, settle = back(1.70158) (10 % past, for arrivals),
spring = back(4.3) (a press at 0.95 peaks near 1.02 and rests at 1).
`src/ui/motion.js` (pure, tested): `tween`, `bezier`, `stagger`, `arc`, `Timeline` (named cues, `snap()`), `Flights`.

## 7. Sound and vibration (all voices exist in `synthAudio.js`)
Picture, sound and vibration start in the same frame. Sound on release, as today; vibration on press.
- Rail, card, bubble, name: `pod_open`. BACK, HOME, a sheet closing: `back`. PLAY: `confirm`. Tab, chip: `click`.
  Locked: `pod_locked`. Poke: the hero's own voice.
- Vibration: medium on PLAY; light on a locked tap; the win pattern on a gift or a new hero. No vibration on small
  presses until the phone proves it is crisp.

## 8. New pages (true data only)
- ROAD (`RoadScene`): a place of its own (the road of stars in the evening sky, swipe along it). STAR ROAD: the 14
  gifts of `ROAD` as stops, a small still of the hero at the star count; a gift opens a ticket (picture, name,
  "AT 30" or "YOURS"; WEAR IT dresses the hero in use, TRY IT ON only shows it, a map says PLAY HERE). The end of the
  road leads to the next gift of the levels; a hero stands there in its own colours. The line of the page says NEXT ON THE
  ROAD, NEXT FROM THE LEVELS or THE ROAD IS DONE: NEXT GIFT is the word of the nearest one, on Result and in the bubble. TODAY: the Daily Duel (map, twist,
  rival, its two rules ONE TRY A DAY and UPGRADES ARE OFF, PLAY DAILY with the stars and coins of a win, coins alone when
  the road is done; or the result, NEW TOMORROW, and two keys: SHARE first after a win, PLAY · LEVEL n first after a loss)
  and the three goals with bars, what one gives, or how many are done so far when the road is done. It looks at the date once a
  minute.
- RESULT (`GameOverScene`, `ui/resultParts.js`): who won, the lights of the rounds, YOU GOT (stars and coins on rows of
  their own), and the gift: it comes wrapped, lands on its pad and pops open by itself; a tap ends the show. The other
  gifts and new cards stand under the hero and open their page. A new hero comes alive in its card as its picture stood,
  jumps out and lands beside the hero in use; the sign and the name of its power stay in the card. Without a gift: the
  nearest prize, by the rule of the bubble, in its ring and how far it is. The night lights are a gift like the others, in the large place right after a new hero, with the key TURN
  ON. BIGGER TOY is a key to the toys; with
  five rows the words YOU GOT give them their place. PLAY HERE under a new map starts a free duel on it. The main key works
  from the first frame after the input guard: REMATCH, NEXT LEVEL, TRY AGAIN, after a Daily SHARE (won) or PLAY (lost).
  After a friend's challenge the answer has a line of its own, YOU BEAT IT or NOT BEATEN YET, and the main key is
  CHALLENGE · SEND IT BACK or TRY AGAIN. After a lost match the hero shows no joy of its own.
  The two small keys share one size of words and divide their room by them.
- BOOK: a lit bookcase, six cards of 104 px on a shelf, the name only. A card that names heroes draws one of them. A card not won yet is a shape in the colour of its
  hero with its count on a tag; every word is 12 real px or more. The sign of a shelf counts the heroes as the hall does,
  and a moon counts the same heroes at night. A picture that is not ready yet is the shape of its hero in its own tint;
  black means "not yours".
- RECORDS (book tab, round 2): matches, wins, best streak, 3-0 wins, days played and the last 28 days, Daily wins,
  goals done, robot rank now and best, wins per hero, flames, secrets found.
- MAP tabs (round 2): ISLANDS and FREE DUEL share one band; a ticket with gifts says UP TO over its coins; the free duel page
  shows the six robot ranks (now, best; a tap says how to meet one) and the secrets found per map.
- EVENT (T-408, `config/weeklyEvent.js`): PARTY ISLE, an island of its own look (orange, crystals, balloons) with three
  stops on the way to the castle. Every Monday a new event, the same for everybody: one weapon in every hand (the ticket
  says it in two or three words), three duels on the three handmade maps against three heroes. Three wins give a hero
  colour nothing else gives, coins to who has it. The robot is as strong as on the island the player is on, and weaker
  after each loss. The days left stand under the name; nothing is lost by missing a week, and each colour comes back
  after three weeks (COLOURS says in how many days). The Result leads to the next duel or tries the same one again, its small key back to the island.
  A shut stop can be looked at; PLAY then starts the open one. Before three matches the page says PLAY 3 MORE MATCHES and its
  PLAY goes on with the levels.

## 9. Work packages
Round 1 (foundation, to the phone):
1. motion-touch: tokens, `ui/motion.js`, the kit press, sound family, vibration.
2. logic: `core/nav.js`, `config/marks.js`, `config/nextThing.js`, `ui/frame.js`, seen migration.
3. travel: `Game.travel`, the copy, hero canvas handling, place cache, nav in `back.js`, `go()` in the kit, every
   menu scene's switch goes through it; the cause of the hall's frame spikes.
4. lobby: the new Home with its arrival, rest and touch; `menuWorld` without the veil.
5. road: `RoadScene` with both tabs, `frame()` in the kit.
Round 2: the frame on every page, MAP tabs, RECORDS, marks cleared per tile, rewards that fly, carry polish.
Round 3: an independent review by film and by code, a phone run (20 journeys, worst 55 frames a second or more).

Tests are one file per screen (`tests/home.test.js`, `hall`, `workshop`, `levels`, `result`, `starCard`, `starBook`,
shared helpers in `tests/helpers/menuScreens.js`); the old rule to extend one `menuLayout.test.js` is gone.

Checks for every package: `npm test`, `npm run build`, `npm run lint:design`, films of the real game at 844x390 (and
stills at 800x360 and 891x411 for layout), a calm film that shows a cut or a 150 ms fade.

## 10. Left out on purpose
A rail on inner pages (each place would lose a strip), swipes between sections, hiding sections from beginners,
"collect" taps on gifts and a send-a-challenge page (both need new save state), live blur, parallax world layers, a
pulsing PLAY, count badges, launch popups, streak or timer pressure, anything with money, accounts or a server.
