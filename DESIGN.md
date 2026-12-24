# Design — Bullet Dodge Arena

Game-specific rules. They add to `~/.claude/design.md` and win where they are more specific.
Full visual spec: `docs/GAME_DESIGN.md` §4. Settings and the kit parts: `harness/DESIGN-DIRECTION.md`
(it wins over this file for Settings). Home, the menu structure and menu motion: `harness/design/lobby.md`
(it wins over both; owner 2026-12-23).

## Platform
- Landscape only, phone first. Design for a short screen (about 390 px tall).
- Touch is the main input. Keyboard is for desktop testing only.
- Controls: movement joystick on the left, jump and shoot on the right (`docs/GAME_DESIGN.md` §3.1).

## Look: direction A "Blackout Arena" (owner approved 2026-10-31)
Reference mockups: `harness/evidence/T-13/mockups/a-*.jpg`. Rationale and research: `docs/VISUAL_DIRECTION.md`.
- Tokens: `src/theme/tokens.js` is the only source of colours, fonts, type sizes, spacing, hit sizes
  and motion. No hex colours, rgba strings or font strings in scenes or UI. Fonts are bundled
  (`src/theme/fonts.js`): Chakra Petch for display and big numbers, Inter for everything else.
- Type: four sizes, `TYPE.d1 32 / d2 24 / t1 16 / t2 12` (d0 56 only for the result title). Caps
  labels get `trackingPx()`.
- Text floor: menu screens (Home, Settings, Result, dialogs) draw text with the kit's `kitLabel()`, which
  renders each token at its own value in real px at 800x360, 844x390 and 891x411 (`fontPx()`). So no menu
  text is under 12 real px (`TYPE.floorReal`). Match code keeps `font()` and its 11 px floor (`TYPE.min`).
- Layout: design in the 891x411 box and scale with `designBoxTransform()`; hit rects use the same
  transform as drawing. Check 891x411, 844x390 and 800x360 (the smallest supported viewport).
  Home and Settings sit on a 12-column grid from x 48 to 840 (`colX(n)`, `span(k)` in `tokens.js`).
- Touch, the 48/56/10 rule (Home and Settings): every touch rect is at least 56x56 (`HIT.touch`), touch rects
  are at least 10 apart (`HIT.touchGap`), and every touch rect lies at x 48 or more from the box edge
  (inside `GRID.left`..`GRID.right`). `SPACE.noTapX` 40 stays the hard floor. The hero screen and the Star
  Book bar follow it too. Match, Pause and Result keep the old rule: 48 px targets with 8 px gaps. One primary button per screen (accent, glow).
- The menu is a place, not a black page (owner, 2026-12-22: "too simple, too plain"). Behind every menu screen stands
  the painted night world of the map in use (`src/ui/menuWorld.js`): moonlit city, depot with a turning fan, clock
  tower with the real time. Panels and buttons over it are dark glass (`COLORS.glass`). The world stands still with
  REDUCE FLASHING. Brief: `harness/design/menu-world.md`.
- Colour roles: arena black (match), structure grey for outlines (match only; the menu screens carry
  none), one mint accent for the primary action and selection, P1 red always left, P2 blue always right
  (match and Result only), white for impacts. Only bullets, hits and the primary button reach full
  saturation.
- Motion: every tappable shows its press for at least 90 ms before the action fires; on menu screens the press is
  a squash with a small overshoot on release (`harness/design/lobby.md` 4). Between menu places there is no black:
  the tapped thing opens into its place and BACK closes it again (`Game.travel`, lobby.md 5). Into and out of a
  match a scene change is a cut plus one 150 ms fade-in from black; the fighter canvas fades in with it.
  In the match, fighter reveals flicker 300 ms. Durations come from `MOTION`, curves from `EASE`. Match
  timers run from dt; menu animations (Home, Settings, Result) from `performance.now()` in `render`.
  REDUCE FLASHING (Settings) turns the fade from black into a cut around a match, and every travel between menu places, Result
  included, into a 150 ms cross-fade (lobby.md 5). It turns off movement
  and scale on the menu screens. Fades of information stay on Home and in dialogs; after a match, the Home
  road and the Result rows, gift and card show the new value at once. The match reads it too (DDC 4.4).
- Theme: the Dot family, eight things from the sky (owner pick 2026-12-22, in place of the Lantern Folk): Dot the
  planet, Clunk the meteor, Zip the comet, Hoop the ringed planet, Nova the star, Nap the moon, Ray the sun, Gulp the
  black hole. Brief: `harness/design/dot-family.md`. The rules on light, reveals and sound of
  `harness/DESIGN-DIRECTION-CHARACTERS.md` (DDC) still hold; its chapters about the creatures do not. Hero data in
  `src/hero/dots/family/`; hero tints (`TINTS`), card colours (`CARD_COLORS`) and team colours (`TEAM_COLORS`) in
  `src/theme/tokens.js`; toys, colours and designs of a world in `src/hero/dots/world.js` and `things.js`.
- Every fighter is a hero rig (`src/hero/dots/buildDot.js`). On the 2D screens it draws
  on the `#hero-canvas` overlay; in the match it draws in the world's own WebGL canvas. Anything
  that must sit above a fighter (HUD, dialogs) is drawn on the 2D canvas, so keep fighters out of
  the HUD band.
- The light is the character: a hero shows for the rival only in a reveal (shot, hit, flare,
  lamp, lit phase), and its face light flares first (DDC P1, P4).
- Looks never change play: toys, colours, designs and the night lights are the look only. The world
  on a bot's head tells its strength. What differs in play is the superpower of a hero and its upgrades
  (`src/config/powers.js`), and both are named on screen. Shots, reload and hits to go down are the same for all.
- The arena is dark. Each map's colours come from `src/tower/mapThemes.js`; theme meshes are black
  in the dark. Nothing is drawn that the rules say is hidden.
- Platform edges must stay visible on a phone at full brightness and in a dim room; test both.
- A revealed fighter must be readable in one frame: P1 and P2 differ by team rim (2 px or more at
  match size), trailing band (P1 solid, P2 two segments) and bullet colour (DDC C5).
- No harmful flashing: 3 light changes a second at most; with reduceFlashing on, no white frame and
  no flicker (DDC P11, 4.4).
- Words on screen follow DDC P13: FAMILY, LIT, GLOW-UP; never a banned word.
- To fade a menu fighter in or out, set the scene's `heroFade` (canvas opacity). Never ramp the rig
  `dim` for a fade: a dim ramp leaves the rig black.
- Bullets and tracers must read against black. Keep the glow; never draw a bullet in a dark colour.
- HUD panels never dim and never overlap the bridges.

## Screens
- One main action per screen: Home → PLAY, Result → REMATCH (NEXT LEVEL, TRY AGAIN, SHARE or PLAY), Pause → RESUME.
  That button is the biggest and brightest thing on the screen.
- No help text, control hints, taglines or meta text on any screen. If a screen needs them, fix the
  layout.
- Every place has its own light, colours and way to move, so no two feel like one menu: Home is the roof at night, the
  hero hall is dark steel with lit glass pods (swipe along the pods), the workshop is a warm garage with a turntable
  (tabs), the level map is islands in the sea in daylight (swipe between islands). Brief: `harness/design/hero-hall.md`.
- Home is the lobby (`harness/design/lobby.md`): the hero big on its roof, a rail of four sections (MAP, HEROES, ROAD,
  BOOK), the TODAY card, one bubble for the one next thing, and PLAY as the biggest thing. One tap from cold start to
  the next level. Every menu page has the same frame: BACK named after where it goes, tabs or title, stars, coins, one
  tool. Settings: one page, every option one tap, applied and saved at once, no Save button.
- Hero hall: every hero and its superpower can be seen from the start; a locked one stays a picture behind closed glass
  and says which level opens it. A power that is shown is real in the match.
- Workshop: a picture on every tile. A locked item shows dark with its count; a tap shows it on the turntable with its
  rule. An upgrade says what the next step gives and its price; coins come from play and are never sold.
- Level map: the hero stands on the next level; a beaten level is gold with its flames; the ticket on the right shows
  the map, the rivals and what the level gives.
- Match: HUD is two pills under 8 percent of the height at the top corners; mute button bottom right.
  Reveals carry a team rim light and a floor spill; kills get a freeze frame with the bullet path.
- Result: the title in the winner's team colour, your fighter lit on a win and dimmed on a loss, the
  panel YOU GOT, the gift that opens (or the next one and how far it is), REMATCH primary (after the Daily Duel SHARE when
  it was won, PLAY when it was lost; after a friend's challenge CHALLENGE when it is beaten, TRY AGAIN when not). After a copy, COPIED shows in place of
  SHARE; there is no toast.
- Words: the cast are HEROES everywhere (`HallScene`, `WorkshopScene`), with TOYS, COLOURS and DESIGNS;
  the card book is the STAR BOOK, a hero's extra look is NIGHT LIGHTS;
  LOCKER is only the map object.
- Back: Android back and desktop Escape always do something: a dialog closes with its safe answer,
  a page goes one level up the menu tree (`src/core/nav.js`: the hero page to the hall, every section and Result Home), the match pauses, Home goes to the background. Result first waits
  out its 0.8 s input guard (`RESULT_INPUT_GUARD_SECONDS`), so a held key from the match does not skip it.
- Every shown button works. No dead buttons (regression: BUG-023).
- Every HUD label shows its value (regression: BUG-026).

## Check before you call UI work done
1. Run the game in a landscape viewport.
2. Compare with `project overview/game pictures/expectation.png`.
3. `npm run lint:design` (no raw colour, size, weight, radius, duration or font string in the Home,
   Settings and Result scenes) and, for Home and Settings, the render rig (`scripts/render-screens.mjs`).
4. Go through each rule above and in `~/.claude/design.md`. Say which rule fails, if any.
