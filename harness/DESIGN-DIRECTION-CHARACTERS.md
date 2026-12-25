# Design direction: characters, Lantern Folk (v2, 2026-12-17)

> **2026-12-23:** the cast is the Dot family now (`harness/design/dot-family.md`). The rules here on light, reveals, sound,
> cards and performance still hold. The chapters about the creatures, kins, caps and paints are history.

Task T-66, checks A-62 to A-65 (`harness/PRD.md`, Phase C). Build plan: `harness/TASKS.md`, Phases C-1 to C-3.
Inputs: `harness/design/character-directions.md` v2 (shared rules 1 to 20, cited as **CD r1..r20**), the options
page code (`src/hero/options/`), the T-65 measures (`harness/evidence/T-65/metrics.json`), the research in
`harness/research/` (local only, never committed) and the code at commit 888e5fd.
Status: v2. Three critics (player, design director, platform engineer) wrote 69 points in
`harness/evidence/T-66/round-1-critic-*.md`. Section 12 logs every point. CD rules that v2 changes are logged as
amendments in section 11.

Owner picks: Direction 1 **Lantern Folk** (2026-12-16). The same day the owner added: "think something like digimon,
pokemon direction. A lot of characters interesting and unique" and "collectible cards when winning and advancing and
things". So Lantern Folk is the world and the look of a **large collection of original light creatures with
collectible cards**. Taper, Bonkle (was Bulb), Lug and Fizz are the four starters.

Words. In code and docs: a **creature** is one playable fighter; a **kin** is a family of creatures that make their
light the same way; to **kindle** a creature is to earn it; the **Lantern Book** is the collection screen; a
**glow-up** is a brighter look of a creature; a **card** is the reward a player keeps. On screen (P-21) the words are
simpler: KIN shows as FAMILY, KINDLED as LIT, the earn line starts with LIGHT IT UP:, the gold finish as GOLD.
GLOW and GLOW-UP stay. Banned words are in P13.

---

## 1. North star and principles

North star: a player (10 to 16, on a phone) meets small light creatures that hide their light in a dark tower and
flare it only when they shoot or get hit. Some are living beings that glow, some are lamps that came alive. Each one
looks, moves and sounds like itself and has a colour you can name. The player wants to find more of them and their
cards, and plays the one they like. No creature is stronger than another.

Each principle has its check in brackets. Section 9 turns them into the rubric.

1. **The light is the character.** A creature is not drawn for the rival until a reveal (shot, hit, flare, lamp, lit
   phase). On a reveal its face light flares first. [Match reveal render: light order of P4 holds.]
2. **Equal in play.** Run speed, jump, gravity, hit box (1.1 x 1.9 u), bullet start, bullet speed, reveal times, shots,
   health and sound loudness are one set of numbers. [Unit test over the roster; `grep` finds no per-creature physics
   value.]
3. **The simulation drives the drawing, never the reverse.** Gameplay never reads a rig position. Every bullet starts
   at the shared muzzle (x 0.75 u in front, y 1.15 u above the feet). [Seeded headless world test, including the start
   point that `ARMS.plumb.fire` receives and the bot's column check.]
4. **Light order on a reveal frame:** hit flash > bullet > face light > body > rim. Face light 1.5 x the body or more.
   [Measured by the method of 2.2.]
5. **Readable at 40 px.** Body zone 36 to 44 px tall and 18 to 30 px wide in idle (CD r2). Parts with role `soft` end
   50 px above the feet or lower, and each is 6 px wide or less at 40 px or has opacity 0.6 or less. [Dev page readout.]
6. **One body class, one signature, one face light, one trailing part, one creature trait per creature.** The
   signature breaks the outline by 8 px or more, at the top or the back. [Readout on parts by role.]
7. **Silhouettes stay apart across the whole roster** (2.3). [IoU matrix of every pair on the dev page; roster test on
   the uniqueness key.]
8. **One motion personality per creature** from four (Snap, Drift, Slab, Boing; 4.1), plus one idle quirk of its own
   for the menu and the book. Pairs of personalities differ by 3 px or more in two of: run lean, recoil depth,
   trailing lag, hit lean. [Pose readout.]
9. **Eight moments on every creature:** idle, run, jump, land, shoot, hit, knockout, win. Knockouts are comic, stay on
   the spot (6 px travel or less), and the face blinks once after the creature settles. At most 2 creatures share a
   knockout shape and at most 2 share a win shape (4.2). [PLAY ALL renders; joke table test.]
10. **Phone budget:** per creature 12 draw calls target, 16 at most, 6,000 triangles at most; no `THREE.Light` per
    creature, also in the menu; rig and motion allocate nothing per tick; a rig frees only what it owns. One live rig
    at most in the Lantern Book. [`rig.stats()`, light count log, dispose listener test, `renderer.info` after 20 swaps.]
11. **No harmful flashing.** Any light that changes by more than 50 % of its range changes 3 times per second or less,
    with any setting. With reduceFlashing on: no white frame, no flicker, the shot flare ramps over 6 ticks (4.4).
    [Unit test on the motion flicker terms; renders with the setting on.]
12. **Earned, never bought.** Every creature and every card has one known rule, shown before it is earned: road, first
    win, rounds, variety, daily, rank, goals or secret (7.5). No random draws, no packs, no purchases, no trading, no
    limited time, no streak that a missed day breaks. [Unit test on the earn tables; `grep` finds no random call in
    unlock code.]
13. **Original, as a test and in words.** Each creature passes the originality test (6.6) and the name test (6.9).
    Nothing copies or looks like a Pokemon or Digimon design, name, type icon, evolution visual or collection UI, or a
    trading card game layout. Banned words in code, UI and docs: evolve, evolution, trainer, Pokedex, digivolve,
    monster, catch, gotta, pocket, deck, booster, pack, and "type" as a creature category. [Copy lint over `src/`
    and UI strings; a critic signs each originality table.]
14. **Nothing lost on the switch.** Every old fighter, hat and palette a player won maps to a creature or a cosmetic.
    The id map runs on every load and is a no-op on new ids; the old save is backed up once. [Unit test with v1, v2 and
    a v2 save that an old build wrote into again.]
15. **Same on 60 Hz and 120 Hz.** The world steps at 60 ticks per second. Fighters, bullets, lights, the camera and the
    HUD marks draw between ticks with alpha. Menu motion steps on its own fixed 60 Hz clock. [Frame log at a 120 Hz
    schedule; tap-between-frames latch test.]

## 2. Tokens

### 2.1 The four starters
Scale: 21 px per unit on the 411 px design frame (891 x 411 box). Hit box 1.1 x 1.9 u = 23 x 40 px. Shared muzzle
x 0.75 u (16 px), y 1.15 u (24 px). Face light within 0.15 u of y 1.15. The measured rows below come from the options
page (its own reveal light); T-68 measures them again with the method of 2.2 and replaces them.

| | Taper | Bonkle | Lug | Fizz |
|---|---|---|---|---|
| Kin | Wick | Filament | Oil | Strike |
| Body class | A tall wedge | B round ball | C wide block | D small body, tall signature |
| Signature (side) | tall flame (top) | screw cap and coil (top) | swinging handle (top) | big match head (top) |
| Creature trait | stubby holder feet, floating hands | hopping pads, floating hands | short block legs, floating hands | tiny legs, floating hands |
| Body (shell) hex (A-11) | `#f4f1e2` | `#eff7dc` glass | `#dee9fb` | `#f4e7cc` stick |
| 2nd and 3rd hex | holder `#e8d79c`, wick `#8a8272` | cap `#e6d9a2`, tip `#9a947f` | frame `#f6f1de`, trim `#c9d3e6` | head `#f1e0a4`, char `#968a7c` |
| Kin tint (glass, trail, shelf) | `#ffc078` | `#ffe98a` | `#f2c2b4` | `#f4f4f4` |
| Face light core | `#fffdf2`, 2 marks | `#fff7d6` ring, 1 mark | `#fff9e6` slot, 1 mark | `#fff8dc`, 2 marks |
| Face mark size at 40 px (each, together) | 3 x 3 px, 9 x 4 px | 8 x 8 px ring | 5 x 10 px | 3 x 3 px, 10 x 4 px |
| Body contrast on `#05060a` (T-206) | 9.4 : 1 | 9.7 : 1 | 8.8 : 1 | 8.8 : 1 |
| Face / body (T-206) | 2.29 | 2.22 | 2.48 | 2.48 |
| Body zone w x h | 20 x 42 | 26 x 39 | 28 x 36 | 18 x 42 |
| Drawn height with soft parts | 50 (flame tip cut by 1 px from 51) | 39 | 47 | 48 |
| Width / height | 0.48 | 0.67 | 0.78 | 0.43 |
| Trailing part | flame tip, 3 beads | cord with plug, 4 | handle links and ring, 3 | spark trail, 4 |
| Personality | Drift | Boing | Slab | Snap |
| Draw calls / triangles | 9 / 3,084 | 6 / 4,224 | 9 / 1,864 | 9 / 3,544 |
| Highest idle IoU | 0.50 (Bonkle) | 0.63 (Lug) | 0.63 (Bonkle) | 0.42 (Taper) |

Colour rules (replace the HSL hue rule of v1, which tested nothing on pale colours; D-06):
- Identity comes from silhouette, signature, face light shape and the kin tint. Body (shell) colours stay pale.
- A creature has at most one colour of chroma over 15 (CIELAB) besides its kin tint (the rule in `lanternOption.js`). It sits on the glass, the trailing
  beads and one body accent part. The face light core stays near-white (relative luminance 0.85 or more), so the
  light order holds.
- Kin tints: CIEDE2000 delta E 12 or more between any two kins, 20 or more from the accent `#5ef0b8`, P1 `#ff5e57`
  and P2 `#4ea3ff`; contrast 7 : 1 or more on `#05060a`. Table 7.3 lists the measured values. A unit test over the
  `KIN` tokens in `src/theme/tokens.js` checks all of them.
- Paints (the old palettes, 6.8): delta E 6 or more between paints, 20 or more from the accent and both team colours.

### 2.2 How light, contrast and size are measured (one method, in `src/hero/lantern/rules.js`)
- Render the creature at 4 x match size, match lights (hemi 0, sun 0, no point light near), on the frame 2 ticks after
  the shot tick (`setReveal(1)`, with the body emissive lift of 4.3).
- L(face) = median relative luminance of the pixels of parts with role `face`; L(body) = the same for role `body`.
- Contrast = (L(body) + 0.05) / (L(`#05060a`) + 0.05). Face ratio = L(face) / L(body).
- Body zone, drawn height and holes use the black-fill mask of the roles named in each rule, in idle, feet at the
  bottom edge, 40 px tall hit box.
- If Fizz falls under 7 : 1, its stick goes to `#f3e8c8` first.

### 2.3 Silhouette rule for a roster of 30 or more (amends CD r7)
- Every part has a role: `body`, `signature`, `face`, `soft`, `trailing`.
- Pairs of different body classes: IoU 0.70 or less, and when IoU is over 0.60 the width-to-height ratios differ by
  10 % or more.
- Pairs in the same class: IoU 0.75 or less, and signature-only IoU (black fill of `signature` parts, feet aligned)
  0.50 or less, or the centres of the signature bounding boxes differ by 6 px or more in x or y.
- Uniqueness key: no two creatures share (body class, signature side, personality). 6 x 2 x 4 = 48 keys.
- 6 creatures per class at most. A seventh needs a new class written into this doc.
- Measured in idle and on the run frame at stride phase 0.25.

## 3. Rig and parts

### 3.1 Rig contract (one for every creature)
```
rig = {
  root,                      // THREE.Group, feet at the origin, +x forward, mirrored with scale.x = facing
  groups: { [name]: Group }, // body, signature, hands, door, flame ... (from the def)
  chains: [...],             // trailing part: one InstancedMesh per chain (CD r9)
  lights: [...],             // face light meshes
  anchors: { cap, weapon },  // cosmetic anchor; weapon anchor = shared muzzle
  setTeam(team), setDark(on), setReveal(k 0..1), setPaint(id), setCap(id), setGlowUp(on), setRimPx(px, unitPx),
  stats(),                   // { calls, tris, zoneW, zoneH }
  dispose(),                 // frees only what this rig owns
}
```
Resource rules (E-04, E-05):
- Geometry is cached per creature def and refcounted. A rig never disposes cached geometry; the cache frees it when the
  count reaches 0.
- Materials are always per rig: body, face, hull per team. A reveal or a hit flash on one Bonkle never lights another
  Bonkle (mirror matches exist: the Daily Duel bot can pick the player's creature).
- Module-wide resources (gradient texture, bead and ring geometry) carry `userData.shared = true`. `world.dispose()`
  and `HeroLayer` skip them.
- The rim width is set by each renderer right before each `render()` (`setRimPx`), from its own px per unit. No
  global uniform decides it (E-06).

Motion is a separate object: `motion = createMotion(def)`, `motion.step(state, dt)`, `motion.apply(rig, alpha)`.
`state` comes from `rigStateOf(f, out)` (8.1). Motion never writes back to the fighter.

### 3.2 What is reused, replaced or moved
| Today | Plan |
|---|---|
| fighter code inside `src/tower/towerWorld.js` (build, drive, visibility, dispose) | moved with no change of behaviour to `src/tower/fighterView.js` (T-67); later WPs edit that file |
| `src/hero/options/buildOptionFighter.js` | becomes `src/hero/lantern/buildLantern.js` with roles, the geometry cache, per-rig materials, `setRimPx`, `dispose`, `stats` |
| `src/hero/options/directions.js` (Lantern Folk part) | becomes `src/hero/lantern/creatures.js` (defs) and `src/hero/lantern/rules.js` (numbers and the measure method). The other three directions stay on the dev page |
| `src/hero/options/optionMotion.js` | becomes `src/hero/lantern/motion.js`, without the page physics (`PLAY`) |
| `src/hero/options/page.js`, `character-options.html` | stay as the dev check page; they import the game defs and motion |
| `src/hero/buildCharacter.js`, `aliveLayer.js`, `rigParts.js`, `vectorFighter.js`, `characterDef.js` | stay for the legacy path until T-216, then leave the game build; `hero-lab.html` keeps them |
| `src/hero/tells.js`, `sounds.js`, `bible.js`, `gallery.js`, `heroLab.js` | dev pages only; not touched |
| `src/hero/cosmetics.js` | hats become caps, palettes become paints (6.8); ids kept |
| `src/scenes/versus/versusHeroLayer.js` | creature defs, rig height per def, fixed lights per preset, dispose on swap, fixed-step motion, `snapshot()` |
| `src/theme/playerRoster.js` | keys from the roster; the bot picks from the whole roster by rank |

## 4. Motion system

### 4.1 Personalities (only the visual layer differs)
A tick is 1/60 s. Values from CD section 2 and `PERSONALITIES` in `optionMotion.js`.

| | Snap | Drift | Slab | Boing |
|---|---|---|---|---|
| Idea | stops like a switch | seems to hang in the air | stubborn, lands like a sack | rubber, rings |
| Run lean | 12 deg | 6 deg + 2 px float bob | 0 deg | 8 deg + 6 % step bob |
| Shot recoil (scale, ticks) | 0.88, 3 | 0.92, 4, slides back 3 px | 0.97, 4, 7-puff dust | 0.85 for 3, then 1.08 for 4 |
| Trailing part (k, c) | 160, 16: tip 3 px behind | 26, 3.2: tip 10 px behind | 90, 14, gravity 7: hangs | 55, 2.4: whips past and back |
| Hit lean | 20 deg, back in 8 ticks | 30 deg, back in 16 | 8 deg, back in 10 | 25 deg, wobbles twice, 16 |
| Jump stretch | 1.10 | 1.20, holds 1.12 at apex | 1.04 | 1.20 |
| Landing squash | 0.90 | 0.92 | 0.78, holds 2 ticks | 0.80, 1.12, 0.95 |
| Squash spring k / c | 400 / 28 | 120 / 11 | 260 / 29 | 220 / 9 |
| Breathing (menu only) | 1 % at 1.1 Hz | 2 % at 0.6 Hz | 2.5 % at 0.5 Hz | 1.5 % at 0.9 Hz |
| Landing dust (loud landings only) | 3 puffs sideways | 2 wisps up | 7 puffs in a ring | 4 puffs that pop |

Limits (CD r3): run and idle lean 12 deg or less; hit lean 35 deg or less for 16 ticks or less; squash and stretch 0.75
to 1.25, back inside 0.9 to 1.1 in 12 ticks; every pose inside the hit box plus 4 px.

### 4.2 The eight moments, face states and quirks
| Moment | Trigger (`ev` bit or state) | Shared rule |
|---|---|---|
| idle | on ground, abs(vx) under 0.2 | match: 1 px bob at most; menu and book: breathing and the idle quirk |
| run | on ground, abs(vx) 0.2 or more | feet or step bob, no slide (stride 0.24 u per radian) |
| jump | bit 4 | stretch in tick 1 |
| land | bit 8 (loud) or landing state | squash scales with landing speed; dust only when loud (over 7 u/s) |
| shoot | bit 1 | recoil, face flare (4.3), hands drawn at the muzzle in the shot tick |
| hit | bit 2 | lean away; body white 2 ticks (tint with reduceFlashing) |
| knockout | bit 16 | on the spot, 6 px or less, face blinks once after settling |
| win | `world.setWinner(team)` (bit 32) | in the match 1.6 s or less, played during the loser's knockout time; the full win (2.4 s or less) plays on the Result screen in the hero layer (E-11) |

Face states (P-01): the face light has 3 shapes, made from the same marks: idle, squint (the marks narrow to 50 %
height for 8 ticks on a shot) and wide (marks 130 % on a win). No mouth, no teeth (CD r10).

Idle quirk (P-04): one joke per creature, menu and book only, 1.5 s or less, every 6 to 10 s (seeded). No new draw
call.

Knockout and win shapes (P-05): at most 2 creatures per shape. Shapes: falls over, spins and sits dizzy, folds flat,
puffs out and sulks, hides inside itself, pops, droops, curls into a ball. A new creature's knockout and win differ in
shape from every creature of its kin and of its body class. `motion.js` keeps the table; a test counts the shapes.

### 4.3 Reveal and light timing
- Shot: the face light goes to 1.7 x in the shot tick (reduceFlashing: a ramp over 6 ticks to 1.3 x), holds while
  `reveal > 0` (base gun 0.3 s, other weapons by `revealMs`), and fades in 6 ticks. Hit: the same for 0.5 s.
- Body emissive lift: on a reveal the creature's own body materials glow (its light "shines through the glass"). It
  follows the face curve at a lower level, so the light order holds. No light object is added.
- The muzzle and hit flashes use the fixed pool (`src/tower/lightPool.js`, 4 lights). The one `selfLight` stays.
- Own creature: always drawn, lit by `selfLight`, face light at 0.6 x in the dark.

### 4.4 Flashing and reduceFlashing (`getSettings().reduceFlashing`, already passed into the match)
| Effect | Setting off | Setting on |
|---|---|---|
| Any light change over 50 % of its range | 3 per second or less | none faster than 0.8 Hz |
| Shot flare | 1.7 x in one tick | ramp over 6 ticks to 1.3 x (E-21) |
| Hit flash | body white 2 ticks | body tint 30 % for 8 ticks |
| Taper flame, Fizz sparks | flicker at 2 Hz or less | steady; emissive 0.6 to 1.0 at 0.8 Hz |
| Bonkle disco win | 2 Hz for 1.6 s | emissive 0.6 to 1.0 at 0.8 Hz |
| Knockout blink | one blink | one dim and back over 0.4 s |
| Card GLOW finish (opened card only) | period 3 s or longer, alpha change 0.15 or less | still gradient |
| Result card light-up | 300 ms light-up | 400 ms fade, no white frame |
| Shake | none in Phase C | none |

### 4.5 60 Hz and 120 Hz
- The world steps at 60 ticks per second (`FIXED_UPS`, `src/core/Game.js`). Rig springs and chains step on the tick.
- `TowerScene.render(ctx)` ignores alpha today, so the owner's 120 Hz phone shows each tick twice. T-205 keeps `prev`
  and `cur` for fighters, bullets, pool lights that follow meshes, `selfLight` and the camera, and writes every drawn
  position in `render(alpha)`. `toScreen()` (HUD ripples, mini map) uses the drawn camera. The replay interpolates
  between recorded frames (E-09).
- Presses are latched (5); the latch clears in `resetInput` and on every phase change (E-23).
- `HeroLayer` steps lantern motion with its own fixed 60 Hz accumulator, not with wall-clock frame time.

## 5. Movement feel numbers (A-64)

Equal for every creature. Owner of the numbers and the physics: a new pure module `src/tower/movement.js` (constants,
`stepMove(f, input, surfaces, dt)`, buffers). `towerWorld.js` calls it. Source: `harness/research/movement-feel.md`
part 3.1.

| Number | Today (`towerWorld.js:26`) | Phase C | Test (pure `stepMove` against `towerMaps.js` surfaces) |
|---|---|---|---|
| Run speed / quiet walk | 7 / 2.6 u/s | keep | none |
| Ground acceleration | 45 u/s² (9.3 ticks) | 70 u/s² (6 ticks) | full speed at tick 6 |
| Ground deceleration, no input | 45 u/s² | 90 u/s² | slide 0.27 u ± 0.03 |
| Turn (input against velocity) | 45 u/s² (19 ticks) | 110 u/s² | full left to full right in 8 ticks or less |
| Air acceleration | 45 u/s² | keep | same arc as today |
| Jump velocity / rising gravity | 12.5 u/s / 30 u/s² | keep (apex 2.6 u, clears the 2-crate stack) | apex 2.55 to 2.65 u |
| Falling gravity | 30 u/s² | 42 u/s² | flat-floor air time 46 ticks ± 1 |
| Max fall speed | none | 22 u/s | `vy` never below -22 |
| Edge help (`towerWorld.js:140-141`) | 0.3 u | 0.35 u | see the gap rule below |
| Coyote time | none | 5 ticks | jump 4 ticks after the edge: jumps; 6 ticks: no |
| Jump buffer | none | 6 ticks | press 5 ticks before landing: jumps on the landing tick |
| Shoot buffer | none | 6 ticks | press 3 ticks before cool-down end: shot leaves at cool-down end |
| Press latch | state polled per tick | pointer down sets a flag, the next tick reads and clears it | down and up between two ticks, at 60 and 120 Hz schedules: one jump |
| Landing lag | 0 | keep | none |
| Variable jump height | none | none in Phase C (D-09) | none |

Gap rule (E-08): the set of same-level gaps that a run jump crosses today is the same set with the new numbers. The test
derives the reach from the `movement.js` constants (no hard-coded `JUMP_GAP = 5.5`). The 6 u gaps (tower y 13.5 and
22.5, warehouse y 13.5, spire y 27) stay crossable: air run 5.37 u + 2 x 0.35 u edge help = 6.07 u. The 8, 10 and
16 u holes stay drop-only, as today. The bot jumps on its last tick on the floor (`x1 + 0.35` minus one tick of run), not at `x1 - 0.2`.
Bot check: 5 matches per map in the browser behind a dev query, seeded, no stall over 10 s, log in the WP evidence.
Ladder speeds, hit stop, shake and knock-back do not change in Phase C (D-10).

## 6. Per-creature plan

### 6.1 Taper (Wick kin, A tall wedge, Drift)
- Look: a thin pale taper in a ring holder with a finger ring. A tall flame on top leans back on the run. No wax drip,
  no face on the wax, no eyes in the flame. Kin tint amber `#ffc078` on the flame glass and trail.
- Sounds (colour only, same loudness): shot a breathy puff; hit a flame gutter; land a soft tap; knockout a tiny hiss.
- Tell in the dark: ember-dot footstep marks (same area ± 10 %, life and alpha as every creature).
- Knockout (falls over): the flame shrinks to an ember, the taper lies down in its holder, the ember blinks once, one
  smoke wisp. Win (stretches): the flame stretches tall and does one slow curl.
- Idle quirk: the flame sneezes (a quick dip and puff).
- Bio: LIKES: still air. HIDES FROM: open windows. HABIT: leans away from every draft.
- Cap anchor (-0.22, 1.62) u, tilt 20 deg.

### 6.2 Bonkle (Filament kin, B round ball, Boing; was Bulb, renamed per P-03 and Q-1)
- Look: a round glass ball, a screw cap on top, a coil filament inside that glows as a ring. A short cord with a plug.
  Kin tint lemon `#ffe98a` on the glass.
- Sounds: shot a glassy tink; hit a mains buzz; land a hollow bong; knockout a buzz that falls in pitch.
- Tell: small glass-ring footstep marks.
- Knockout (spins and sits dizzy): spins on its base like a top, sits, the buzz dims, one last flicker. Win (light
  show): flickers on and off at 2 Hz for 1.6 s.
- Idle quirk: taps its own glass with a floating hand.
- Bio: LIKES: thunderstorms. HIDES FROM: dusters. HABIT: hums when it thinks.
- Cap anchor (-0.42, 1.22) u, tilt 25 deg.

### 6.3 Lug (Oil kin, C wide block, Slab)
- Look: an iron lantern, a pale door frame, a tall window slot that is the face, a swinging handle on top. Kin tint
  peach `#f2c2b4` on the window glass.
- Sounds: shot an iron clank; hit a low hollow donk; land a thud; knockout a door creak.
- Tell: small square soot prints.
- Knockout (hides inside itself): drops flat, shuts its door from inside, the window light blinks once. Win (thud):
  sets itself down with a thud, the window glows once.
- Idle quirk: yawns its door open and shut.
- Bio: LIKES: rainy nights. HIDES FROM: wind. HABIT: rattles when nervous.
- Cap anchor (-0.4, 1.45) u, tilt 15 deg.

### 6.4 Fizz (Strike kin, D small body with a tall signature, Snap)
- Look: a thin match stick with a big pale-gold head and a charred tip. Two sparks are the face. Kin tint white
  `#f4f4f4` on the spark trail.
- Sounds: shot a quick scratch; hit a fizz; land a click; knockout a small puff.
- Tell: short spark-tick marks.
- Knockout (puffs out and sulks): a pale smoke ring floats up, the head stays round and gold-grey (never black), it
  sits and sulks. Win (high five): a spark high five between its two floating hands. No striking on a surface (P-07).
- Idle quirk: bounces on its tiny legs, two quick hops.
- Bio: LIKES: birthday cakes. HIDES FROM: puddles. HABIT: never sits still.
- Collar anchor at the head joint, back side, (-0.12, 0.98) u. Never on the head.

### 6.5 The four factory creatures (T-210; data drafts, the WP finalises them through the template)
| Creature | Kin | Class (side) | Signature | Face light | Trailing part | Pers. | Trait | Win / knockout shape |
|---|---|---|---|---|---|---|---|---|
| Tuft | Moss | E top-heavy (top) | a moss crown that spills over its jar rim | three glow dots in the moss | a moss strand | Drift | hopping pads | crown puffs up (stretches) / moss droops over the jar (droops) |
| Lumbit (id `dottle`) | Glowbug | D small body (back) | a glowing tail tip curled over its back like a hook | two round dots | the glow segments of its tail | Boing | six tiny legs | wiggle dance (light show) / curls into a ball (curls) |
| Poff | Spore | B round ball (back) | a cluster of spore sacs on its back | two soft dots | a drift of 4 spore beads | Snap | stubby feet | puffs a ring of spores (pops) / goes flat like a deflated ball (folds flat) |
| Glint | Prism | A tall wedge (back) | a tall crystal shard on its back | a thin bright line inside the crystal | a chain of small cut beads | Slab | short block legs | casts a colour fan on the floor, no flash (thud) / the shard pops off, turns behind the block and sticks in the floor (pops) |

Uniqueness keys of the 8: Taper A/top/Drift, Bonkle B/top/Boing, Lug C/top/Slab, Fizz D/top/Snap, Tuft E/top/Drift,
Lumbit D/back/Boing, Poff B/back/Snap, Glint A/back/Slab. All different.
Living creatures (P-01): Tuft, Lumbit, Poff (3 of 8). Launch 12 target: 6 of 12 living.
Originality guard for the living kin: Lumbit is a glow worm (a long soft larva), never a winged beetle standing on two
legs; Poff is a puffball blob, never a capped mushroom with eyes or a spotted cap.

As built in T-210 (2026-12-21), sounds as shot / hit / land / knockout: Taper puff / gutter / tap / hiss; Bonkle tink /
buzz / bong / buzz; Lug clank / donk / thud / creak; Fizz scratch / fizz / click / puff; Tuft rustle / squelch / pat / rustle;
Lumbit chirp / squeak / tick / wilt; Poff pop / pfft / bloop / wheeze; Glint chime / ring / clink / ring. Every shot and every hit
is unique. Fizz's knockout puff is Taper's shot sound; the shared kill blow plays first, so this is accepted. Tuft colours: moss
`#d8ebd5`, deep `#d0ddc5`, top lumps in the tint. Lumbit's tail beads are tint, not lit.

### 6.6 Originality test
Three closest known characters and three differences from each (shape, colour, face). [U] = not verified.

| Creature | Closest known | Differences |
|---|---|---|
| Taper | Litwick (Pokemon) | thin taper in a ring holder, not a stubby wax body; warm flame, not violet; two dots below the flame, no eye on the wax, no drip |
| | Candlemon (Digimon) | no arms or face on the wax; no eyes in the flame; ring holder and finger ring |
| | Lumiere (Disney) | one taper, not three arms; no human face or body; holder on the floor |
| Bonkle | Lanturn (Pokemon) | the bulb is the whole body, not a lure on a fish; lemon glass, not blue; ring face, no eyes or mouth |
| | Luxo Jr. (Pixar) | no lamp arm or shade; round glass body; hopping pads |
| | Rotom (Pokemon) | no electric spirit shape or orange body; a solid glass bulb with a screw cap; no eyes |
| Lug | Lampent (Pokemon) | pale iron block, not a black round lantern; window slot face; no arms, no violet flame |
| | Pumpkaboo (Pokemon) | no pumpkin, no cut face; metal frame and door; handle on top |
| | Chochin-obake (folklore) | iron, not paper; no single eye, no tongue, no torn mouth |
| Fizz | Match (Battle for Dream Island) [U] | 3D stick with a big round head; floating hands; spark face, no drawn eyes |
| | Calcifer (Ghibli) | a match, not a flame body; gold head, charred tip; no mouth |
| | matchbox mascots (generic) | no printed logo face; class D proportions; spark trail |
| Tuft | Morelull (Pokemon) | a wide glass jar with a lid ring, not a mushroom stalk; lumpy moss that spills over the back of the rim, no smooth cap; three dots in the moss, no eyes |
| | Bulbasaur (Pokemon) | no plant on an animal back; a jar body; no four legs |
| | Totoro soot sprites (Ghibli) | pale jar and green moss, not black fuzz; glow dots, no eyes with pupils |
| Lumbit | Volbeat and Illumise (Pokemon) | a soft larva with six tiny legs, no wings, does not stand on two legs; lime glow on the tail tip |
| | Caterpie (Pokemon) | no antenna or eye spots; pale body with glow segments; tail curls over the back |
| | Wormmon (Digimon) | no big eyes, no mouth; glow segments; hooked tail light |
| Poff | Foongus (Pokemon) | no cap, no ball pattern; a smooth blob with spore sacs on its back; violet glow |
| | Jigglypuff (Pokemon) | no ears, no tuft, no eyes; violet spore sacs; puff ring on a win |
| | Shroomish (Pokemon) | not pink, no arms, no eyes or mouth; spore sacs on its back |
| Glint | Carbink (Pokemon) | tall wedge with one shard on its back, not a rock with gems; light line face |
| | Diancie (Pokemon) | no crown or body form; a crystal block; no eyes |
| | crystal golems (generic) | small and short-legged, no arms; one cut-bead chain; light line face |

### 6.7 Creature template (one creature in one WP)
Copy into `src/hero/lantern/creatures.js` and `src/hero/roster.js`, fill, run the checks. Start from the class base:
class A copy Taper, B Bonkle, C Lug, D Fizz, E Tuft, F (no creature yet; the first one also writes the class base).

```
// types: str = string, num = number, v3 = [x, y, z] in units, feet at the origin, +x forward
{
  id: str,            // lower case, unique; passes the name test (6.9)
  name: str,          // 3 to 8 letters
  kin: "wick" | "filament" | "oil" | "strike" | "moss" | "glowbug" | "spore" | "paper" | "prism",
  bodyClass: "A" | "B" | "C" | "D" | "E" | "F",
  signatureSide: "top" | "back",
  pers: "snap" | "drift" | "slab" | "boing",
  trait: "stubby" | "pads" | "blockLegs" | "tinyLegs" | "sixLegs",   // feet kind; floating hands always
  colors: { body: hex, [key]: hex, light: hex, lightCore: hex },     // one key may be "tint" = the kin tint
  groups: { [name]: { pivot?: v3, parent?: str, role?: role, sway?: num, transparent?: num } },
  parts: [{ id: str, g?: str, role: "body" | "signature" | "face" | "soft" | "trailing",
            prim: "sphere" | "capsule" | "box" | "rbox" | "cyl" | "cone" | "torus" | "shape",
            d: num[], p: v3, r?: v3, sc?: v3, c: colorKey }],
  chains: [{ group: str, strands: [{ at: v3, offs: v3[] }], r: num[], c: colorKey, grav?: num, light?: bool }], // 3 to 5 beads
  feet: { r?: num, box?: v3, sep: num, c: colorKey },
  face: v3,                       // face light centre, y within 0.15 of 1.15
  faceStates: { squint: num, wide: num },   // mark height factors, default 0.5 and 1.3
  anchors: { cap: [x, y, tiltDeg] },
  win: jokeId, ko: jokeId, quirk: quirkId,  // ids in motion.js; shapes per 4.2
  sounds: { shot: preset, hit: preset, land: preset, ko: preset },
  tellMark: "ember" | "ring" | "soot" | "spark" | "dot" | "leaf" | "drop",
  bio: [str, str, str],           // "LIKES: ...", "HIDES FROM: ...", "HABIT: ...", 8 words or less each
  earn: { kind: "free" | "road" | "firstWin" | "rounds" | "variety" | "daily" | "rank" | "secret", value, hint?: [str, str] },
  glowUp: { tint: hex, extra: partId[] },   // 7.9
  originality: [[known, diff, diff, diff], [...], [...]],
}
```
Sound presets (synth, one loudness): `puff`, `tink`, `clank`, `scratch`, `rustle`, `chirp`, `pop`, `chime`, `gutter`,
`buzz`, `bong`, `fizz`, `hiss`, `creak`, `squeak`, `ring`, `thud`, `click`, `tap`, `squelch`, `pat`, `tick`, `clink`,
`pfft`, `bloop`, `donk`, `wilt`, `wheeze`. Tell marks: `ember`, `ring`, `soot`, `spark`, `leaf`, `dot`, `drop`, `gem`.
Part options: `flat` and `cs` (one colour per cut face, needs `flat`), `feet.legs`, chain `shape: "cut"`. A new preset is added in `src/audio/synthAudio.js` in the
same WP with the same peak gain.

Worked example (Bonkle, short form; the full parts list is the `bonkle` def in `src/hero/lantern/creatures.js`):
```
{ id: "bonkle", name: "Bonkle", kin: "filament", bodyClass: "B", signatureSide: "top", pers: "boing", trait: "pads",
  colors: { body: "#eff7dc", cap: "#e6d9a2", tip: "#9a947f", cord: "#ddd3a8", tint: "#ffe98a", light: "#fff7d6", lightCore: "#fffdf2" },
  parts: [ { id: "glass", role: "body", prim: "sphere", d: [0.6], p: [0, 0.76, 0], c: "body" },
           { id: "cap", role: "signature", prim: "cyl", d: [0.25, 0.25, 0.3, 18], p: [0, 1.63, 0], c: "cap" },
           { id: "ring", role: "face", prim: "torus", d: [0.19, 0.05, 8, 26], p: [0.04, 1.04, 0.55], c: "lightCore" }, ... ],
  chains: [ { group: "body", strands: [{ at: [-0.12, 1.8, 0], offs: [[-0.1, 0.02, 0], ...] }], r: [0.035, 0.035, 0.035, 0.08], c: "cord", grav: 4 } ],
  face: [0.04, 1.04, 0.57], anchors: { cap: [-0.42, 1.22, 25] },
  win: "lightShow", ko: "dizzySpin", quirk: "tapGlass",
  sounds: { shot: "tink", hit: "buzz", land: "bong", ko: "buzz" }, tellMark: "ring",
  bio: ["LIKES: thunderstorms", "HIDES FROM: dusters", "HABIT: hums when it thinks"],
  earn: { kind: "free" }, glowUp: { tint: "#fff6c0", extra: ["filament2"] }, originality: [ ... ] }
```
Done when: `npm test` passes (the roster test checks fields, enums, the uniqueness key, budgets, the earn rule, the
joke shape counts, banned words and the name list); the dev page shows no red readout (2.1 rows, 2.3 matrix against
every creature); renders of the eight moments at 40 px and large, dark and lit, with and without reduceFlashing, are in
the WP's evidence folder; a critic signs the originality table and the name test.

### 6.8 Cosmetic slot: caps and paints
- Caps: one small cap on the cap anchor, 0.3 u (6 px) or less at match size, never over the signature or the face.
  Old hats keep their ids (beanie, headband, tophat, fez, bucket, none).
- Paints: the old palettes recolour the body (shell) parts only, never the kin tint or the face. Ids kept, hexes
  measured (delta E 6 or more between paints, 20 or more from accent and team colours):
  default `#f4f1e2`, mint `#e2efe4`, lavender `#ddd2f5`, lemon `#f3ecb8`, coral (peach) `#f6d0b8`, sky (pale steel)
  `#d2e4ec`, bone (cool white) `#e6e6e6`. The Locker selection ring keeps 3 : 1 contrast against every paint.

### 6.9 Name test
A name: 2 syllables or less; said in one breath; hints the light and a personality; not a plain dictionary noun unless
it is also a sound (Fizz, Bonkle, Poff). It is not, and does not contain as its main part, the name of a Pokemon,
Digimon or famous mascot (the WP lists the three closest names it checked). Taper and Lug keep their names (owner pick
of 2026-12-16; D-19). Rejected on the check so far: Wickett (an Ewok), Clank (a robot of a known game), Glimbo (close to
Glimmet).

## 7. Cast, roster, collection and cards

### 7.1 Size and order
- Phase C builds 8: the 4 starters, then the factory four (Tuft, Lumbit, Poff, Glint).
- Launch target 12 (D-03): 4 more template WPs after T-216, with 3 living creatures (one more Moss, Glowbug and Spore)
  and Crinkle (Paper, class B, signature at the back: a folded paper fin). Rattle (Oil, class F, a wire cage) goes to the
  first update.
- Growth: 30 or more by updates, 1 to 3 per update, each through the template.

### 7.2 Body classes (6)
A tall wedge, B round ball, C wide block, D small body with a tall signature, and for later creatures:
- **E top-heavy:** the light part is wider than the base. Body zone width at the widest part, 22 to 30 px.
- **F hollow frame:** an open frame. Measured on `body` parts only: one enclosed hole of 4 x 6 px or more, bars 2 px
  wide or more at 40 px. No other class has an enclosed hole of 12 px² or more in its body mask (D-03).

### 7.3 Kin (families of light, named by how the light is made, never by an element)
Measured with CIEDE2000 (script in `harness/evidence/T-66/`, the test goes in `tests/tokens.test.js`). Minimum between
kins 12.3. Contrast on `#05060a` 10.7 : 1 or more.

| Kin (on screen: FAMILY) | How the light is made | Tint | dE accent / P1 / P2 | Shelf sign (book only) | Creatures |
|---|---|---|---|---|---|
| Wick | a flame on a wick | `#ffc078` amber | 41 / 31 / 49 | a wick | Taper |
| Filament | a glowing wire in glass | `#ffe98a` lemon | 29 / 47 / 62 | a coil | Bonkle |
| Oil | an oil lamp in a frame | `#f2c2b4` peach | 43 / 23 / 38 | a drop | Lug, Rattle (update) |
| Strike | a struck spark | `#f4f4f4` white | 26 / 37 / 32 | a spark | Fizz |
| Moss | glow moss | `#d2d9a6` sage | 20 / 46 / 50 | a sprig | Tuft |
| Glowbug | a body that glows | `#c6f25c` lime | 22 / 65 / 66 | a dot trail | Lumbit |
| Spore | glowing spores | `#c9b0ff` violet | 43 / 37 / 24 | three dots | Poff |
| Paper | light in folded paper | `#ffbfe6` rose | 49 / 29 / 37 | a fold | Crinkle (launch) |
| Prism | light split by crystal | `#bfe8ff` ice | 29 / 50 / 21 | a cut gem | Glint |

A kin has no effect in play and no matchup table. It shows as a word, the creature's own tint and the shelf sign on
the book shelf edge. Never on a card corner, never in the match, never in a circle badge (P-08, D-13).

### 7.4 Pace target (P-09)
Pace model (`progress.js`): about 10 stars in 10 minutes, about 45 stars on day 1, about 130 by day 7; a session is
10 minutes. Targets, checked by a unit test that runs the earn tables against this model:
- at least 1 new card in each of the first 5 sessions;
- a new creature at 10 minutes, on day 1, day 2, day 3, day 5 and day 7.

### 7.5 Kindling (how each creature is earned; earning its creature card is the same event)
| Kind | Rule | Phase C creature |
|---|---|---|
| free | owned from the start | Bonkle, Lug |
| firstWin | the first match win | Fizz (10 minutes) |
| road | a Star Road step | Taper at 40 stars (day 1), Lumbit at 80 stars (day 3) |
| variety | win a match with N different creatures | Glint: 3 creatures (day 2) |
| daily | N Daily Duel wins, any days, no streak | Poff: 3 wins (day 5) |
| secret | find a named map secret; a hint ladder shows a first hint after 5 matches on that map, a clearer one after 15 | Tuft: one DEPOT secret (day 7) |
| rounds | N rounds won with creatures of a kin, only when the player owns 2 or more of that kin | none yet (P-11) |
| rank | reach a bot rank | none yet |
Rules: one way per creature; at most 2 of the launch 12 behind secrets; never a rule that needs a kin with one owned
creature. Road: the hero steps become 40 Taper and 80 Lumbit; the old 22 and 65 slots give a cap and a paint moved from
later steps; owned items stay owned. One pure function `kindled(state)` in `src/hero/roster.js` decides it; the
creature card reads it (E-16).

### 7.6 Meeting creatures you do not own (P-19)
The bot picks from the whole roster: ranks 1 and 2 use the starters, rank 3 and up any creature. The match intro shows
"VS POFF". After a match against an unowned creature, its unlit card says MET and shows its tint. `DAILY_HEROES`
(`progress.js:64`) maps 1 to 1 (same index, so past daily seeds keep their result) and only grows at the end (P-22).

### 7.7 Lantern cards (owner 2026-12-16)
Card kinds:
| Kind | Cards | Rule (finish) |
|---|---|---|
| Creature | one per creature; it is the creature's entry in the book | its kindling rule. Finish rises with wins with that creature: PLAIN, GOLD at 10 wins (the glow-up unlocks too), GLOW at 50 |
| Moment | first win (PLAIN), first flawless win (PLAIN), 10 / 50 / 100 wins (GOLD, GOLD, GLOW), bot rank 2 to 6 (rank 4+ GOLD, rank 6 GLOW), each glow-up (GOLD), each full kin shelf (GLOW) | the moment |
| Road | road steps that give a map or a cosmetic group, e.g. FIRST STEPS (beanie and mint), DEPOT, SPIRE (PLAIN) | the road step; a road step that gives a creature gives only the creature card (P-15) |
| Daily | 1, 7, 30 Daily Duels played (PLAIN, GOLD, GLOW); 10 and 50 daily goals done (PLAIN, GOLD) | counted from v2 |
| Secret | one per map secret (PLAIN); all secrets of a map (GOLD) | finding it |
Rules:
- One known rule per card, shown on its unlit card. Earned once; no duplicates. No packs, no draws, nothing sold, no
  trading (the game has no accounts or chat), no limited time.
- **Shape (D-12, P-20):** a lantern window, ratio 3 : 4, an arched top (a half circle of the card width), a flat base.
  The art fills the arch; the name sits on the base plate under the glass. A test checks the ratio in `lanternCard.js`.
- **Frame (D-13):** one frame colour for every card: pale brass `#d8c9a3` at 2 px. Dark neutral glass behind the
  creature. The creature carries its own tint. Kin shows only as a word on the base plate.
- **Finish (D-14, P-14):** in the grid PLAIN = the frame; GOLD = a still 2 px edge `#e8cf7a` (chroma 45); GLOW =
  the GOLD edge plus, only on the opened card, a slow light along the edge (period 3 s or longer, alpha change 0.15 or
  less; still with reduceFlashing). Nothing animates in the grid. Finish never means power.
- **Banned on cards:** energy or element icons, cost circles, attack or HP numbers, stat boxes, level stars, rarity
  symbols, set numbers like "001/150", a holo rainbow, the 5 : 7 trading card shape, any known card game layout.
- **Front:** the creature in its win pose (a cached still), name in `TYPE.t2` caps with `trackingPx()`, FAMILY word. No
  text line on the front (DESIGN.md bans taglines).
- **Detail (tap, the card turns in 300 ms):** the bio (3 lines), wins with it, the date earned in words ("12 DEC"),
  its win pose playing live at large size. This is the one place for bio text (a logged DESIGN.md exception, D-20).
- **Non-creature card art (D-19):** the player's equipped creature in its win pose, one prop mesh from the map or the
  moment (a crate, the bell, a lamp, a trophy cup of light), and the card title in caps. The card table lists the prop.
- **Unlit cards:** the frame with dark glass, the creature's unlit shape (light shut, 2 px rim in the line tone), the
  rule on one line ("LIGHT IT UP: WIN 3 DAILY DUELS"), a bar and a count for counted rules ("6 / 10"), MET when met, the
  hint lines for secrets. No question marks, no black-fill quiz picture.
- **Save:** `cards`, `cardDates`, `heroWins`, `dailyPlays`, `dailyWins`, `bestRank`, `flawless`, `goalsDone` (T-207).
  Back-fill of a v1 save (T-212) only from what v1 keeps: `wins`, `stars` and road steps, `eggs`, ranks up to the
  current `botRank`. Daily, flawless and goal cards count from v2 (E-15). The test lists exactly which cards a full
  v1 save gets.
- **Budget (E-03):** stills come from `heroLayer.snapshot(def, pose, w, h)`, rendered in the existing hero layer context
  and returned as an `ImageBitmap` at 1 x device px. Cache only the visible page, LRU of 24, `bitmap.close()` on evict,
  total 24 MB or less.

### 7.8 Result-screen card moment (`src/scenes/GameOverScene.js`, D-18, P-17)
- Moment card, 1,000 ms: slide in 250, light up 300, turn 300, settle 150, ease out.
- New creature card, 2,000 ms: the same 1,000 ms, then the creature steps out of the card onto the Result stage (500)
  and starts its win (500, then it idles). A secondary outline button PLAY IT equips it for the rematch.
- REMATCH stays the one primary and the brightest thing: the card's peak luminance stays under the REMATCH glow. A tap on
  REMATCH always starts the rematch at once; a tap on the card skips to the end state.
- The card sits under the stat tiles (or in the loser half), never over REMATCH. Other new cards show as a row of small
  card faces under the reveal (48 x 48 px targets); a tap opens the book. The present unlock reveal
  (`GameOverScene.js:164`) is reused, not doubled. One line names the closest unearned card ("2 MORE WINS: GLINT").
- reduceFlashing: no flicker, no light-up flash, a 400 ms fade.

### 7.9 Glow-up (inside Phase C, T-211; owner call via coordinator)
After 10 match wins with one creature (the same moment its card turns GOLD), the player may switch it to its glow-up
look in the Locker: the `glowUp.tint` on the face and glass and one extra light detail (Taper a twin flame, Bonkle a
second filament ring, Lug a lit door frame, Fizz a third spark). Same class, same hit box, silhouette IoU 0.90 or more
with the base, equal in play. The switch plays a 0.6 s "trim the wick" moment: no white flash, no white silhouette
morph, no transformation sequence. A second glow-up at 40 wins is Phase C-4 (later).

### 7.10 Lantern Book (`src/scenes/LanternBookScene.js`, T-215)
Layout at 891 x 411 (the same proportions at 844 x 390):
- Top bar 48 px: BACK (secondary) left, title "LANTERN BOOK 9 / 34" centre, tabs CREATURES and MOMENTS right. The book
  has no primary control (a logged DESIGN.md exception, D-20).
- CREATURES: one shelf per kin, in the order of 7.3, scrolling up and down. A shelf row: 120 px label column ("WICK
  2 / 3" and the shelf sign), then cards of 88 x 117 px with 12 px gaps, scrolling sideways with a snap per card.
- MOMENTS: moment, road, daily and secret cards in shelves by kind, same sizes.
- Tap a card: the detail card opens centred, 300 px tall or more; USE equips a lit creature.
- Text 11 px or more. Tap targets 48 x 48 px, 8 px gaps (A-13).
- Budget: cached stills only; one live rig at most (the opened card). Readout: draw calls are one rig plus one quad per
  visible card.
- Opens from the Locker (a button next to the hero row) and from the card faces on the Result screen.

## 8. Integration

### 8.1 Match
1. **`fighterView.js` first (T-67, E-07, E-20).** Fighter build, drive, visibility, replay apply and
   dispose move out of `towerWorld.js` into `src/tower/fighterView.js` with no change of behaviour. `createTowerWorld`
   gets `options.makeRenderer` (a stub renderer for tests) and `options.random` (the seeded `seededRandom` of
   `progress.js:84`; the bot uses it in place of `Math.random`). Later WPs edit `fighterView.js` and `movement.js`;
   `towerWorld.js` changes only by one-line calls. Every WP that touches `towerWorld.js` first merges `main_2` and lists
   the changed line ranges in its evidence.
2. **Shared muzzle (T-69).** `MUZZLE = { x: 0.75, y: 1.15 }`. `fire()` uses it for the bullet, the flash and the
   `ARMS[...].fire` start; the bot's PLUMB column check (`towerWorld.js:431`) uses it. Old heroes keep drawing their
   hand where it was: the gap is accepted and logged in `project overview/BUGS.md` until T-216.
3. **`rigStateOf(f, out)`** writes into a reused object: `{ x, y, vx, vy, onGround, climbing, facing, ko, locker,
   reveal, team, ev }`.
4. **`ev` rule (E-10):** `f.ev` is cleared at the top of `step()` and set by any code during the step (shot 1, hit 2,
   jump 4, loud land 8, knockout 16, win 32, respawn 64). `motion.step` and `recorder.push` run at the end of `step()`.
   Respawn sets 64 and the next step uses it. The scene calls `world.setWinner(team)` for a win.
5. **Replay (E-12, E-13):** the recorder becomes a preallocated ring buffer (one `Float32Array` row per fighter per tick,
   `ev` included). In the replay, motion steps once per recorded frame with the recorded `dt`; `apply(rig, alpha)` uses
   the position between two frames. Motion resets at `startReplay`. Legacy rows keep `tilt` until T-216.
6. **Lights:** the pool and `selfLight` only. `world.dispose()` skips shared resources and calls `rig.dispose()`.
7. **Legacy path:** until T-208 switches the menu, `def.rig === "lantern"` picks the lantern rig. T-216 removes the
   old path.
8. **Alpha:** 4.5.
9. **Known match allocations** (recorder arrays today, bot input objects, a new mesh per bullet) are logged in
   `project overview/BUGS.md` by T-69; C9 covers rig and motion only (E-13).

### 8.2 Menu hero layer (`src/scenes/versus/versusHeroLayer.js`, `src/ui/uiKit.js`)
- `getHeroDef(id)` returns creature defs. Rig height from the def (1.9 u).
- Lights (E-01): one fixed light set per layer preset, made once; the count never changes. The per-actor rim
  `PointLight` and `SpotLight` (`versusHeroLayer.js:164-165`) are not made for lantern rigs (the hull is the rim).
- Dispose on every swap; motion on a fixed 60 Hz clock; `setRimPx` before each render.
- `snapshot(def, pose, w, h)` (7.7 budget).

### 8.3 Locker (`src/scenes/LockerScene.js`)
- Hero tab from `ROSTER`, paged (4 columns x 3 rows per page today; paging arrows are 48 px targets), wins per creature,
  the glow-up switch (T-211), the Lantern Book button (T-215).
- Hats tab becomes CAPS, colours tab stays COLOURS (paints). Same ids.

### 8.4 Save version 2 (`src/config/progress.js`, shared file, small edit; E-14)
- The same storage key `progress_v1`. Before the first v2 write the old raw save is copied once to
  `progress_v1_backup`.
- The id map runs on **every** load and is idempotent (old id in, new id out; new ids pass unchanged), so a save that an
  older build wrote into again is cleaned on the next load.

| Old | New |
|---|---|
| hero `pudd` | `bonkle` |
| hero `chonk` | `lug` |
| hero `ninja` | `fizz` |
| hero `vector` | `taper` |
| hero `original` | `bonkle` |
| `unlocked` "hero:..." , `equipped.hero`, `seen` | mapped by the same table |
| `FREE.hero`, `ROAD` hero steps, `DAILY_HEROES` | changed in the same WP (7.5, 7.6) |
| `selected_character`, `selected_character_p2` (`playerRoster.js`) | mapped by the same table |
| hats, palettes | same ids (caps, paints) |
| new fields | `heroWins`, `cards`, `cardDates`, `dailyPlays`, `dailyWins`, `bestRank`, `flawless`, `goalsDone`, `glowUps`, `met`, `newCards`, `mapMatches` |

## 9. Review rubric

Score 0 to 3 per item. Pass: no 0, every starred item at 3, average 2.3 or more. Each finding: file:line, the render
judged, severity.

| # | Item | A 3 looks like | How to check |
|---|---|---|---|
| C1 ★ | Equal in play | one physics and reveal set; bullet start feet + 1.15 and x ± 0.75 in every state, PLUMB and bot column included | seeded world tests |
| C2 ★ | Size and zone | body zone 36 to 44 x 18 to 30 px; soft parts 50 px or lower, 6 px wide or opacity 0.6; pose inside hit box + 4 px | dev page readout |
| C3 ★ | Silhouettes | 2.3 for every pair, idle and run phase 0.25; uniqueness key; 6 per class at most | IoU matrix + roster test |
| C4 | Light and contrast | 2.2 method: body 7 : 1 or more, face 1.5 x body or more | readout in a match reveal setup |
| C5 | Team read | rim 2 px or more at match size after a Locker visit; trailing band P1 solid, P2 two segments; 19 of 20 right in greyscale | renders |
| C6 | Colour identity | kin tints by 2.1 and 7.3, measured; paints by 6.8 | `tests/tokens.test.js` |
| C7 | Motion personality | 4.1 numbers; pairs differ by 3 px in two measures | pose readout |
| C8 | Moments, faces, quirks | eight moments; knockout 6 px or less; 3 face states; quirk 1.5 s or less; at most 2 per joke shape | renders + joke table test |
| C9 ★ | Flashing | 3 changes per second or less always; reduceFlashing rows of 4.4 | unit test + renders |
| C10 ★ | Budget | 16 calls or less, 6,000 triangles or less; no per-creature light in match or menu; rig and motion allocate nothing per tick; dispose listeners fire for owned resources only; `renderer.info.memory` back to baseline after 20 swaps; menu programs count unchanged after a match | tests + browser logs |
| C11 | 60 / 120 Hz | latch test at both schedules; frame log at 120 Hz: camera, bullet and fighter move every frame | tests + log |
| C12 | Movement feel | every row of 5 in tolerance; same crossable gap set; bot no stall over 10 s | `tests/towerMaps.test.js` + bot log |
| C13 ★ | Originality and words | tables signed; name test; no banned word; no known creature, type icon, evolution visual, collection UI or card layout | critic + copy lint |
| C14 ★ | Earned, never bought | one known rule per creature and card; pace test of 7.4; no random, no sale, no trade, no duplicates | unit tests + `grep` |
| C15 | Save | idempotent map, backup written once, v1, v2 and re-dirtied saves load clean; back-fill list exact | `tests/progress.test.js` |
| C16 | Locker and book | 48 px targets, 8 px gaps; paging with 30 fake entries; book layout of 7.10; one live rig | layout tests + screenshots 891x411 and 844x390 |
| C17 | Cards | 3 : 4 arch shape, one frame colour, finishes of 7.7, nothing animated in the grid, cache 24 MB or less | renders + test + memory log |
| C18 | Result moment | timelines of 7.8; REMATCH tap always works; no overlap | frame log + screenshots |
| C19 | Alive at the quality bar | the owner picks the creature over Pudd or calls it even in 3 of 4 side-by-side pairs | pair renders, owner verdict |
| C20 | Phone | two creatures in a match at 55 fps or more on the owner's phone | phone run (A-65) |

## 10. Open questions (also in `harness/PRD.md`; we proceed with the default)
- Q-1 closed: Bulb is renamed Bonkle (P-03, coordinator call 2026-12-17).
- Q-2: the faster fall (42 down, 30 up) changes the jump players know. Default: adopt; the owner judges it on the phone
  in T-216 and can return to 30.
- Q-3: old hats become small caps on a side anchor (ids kept). Default: yes.
- Q-4: Taper and Lug keep the names the owner saw, though the player critic finds them weak. Default: keep.

## 11. Decisions log
| Id | Topic | Decision | Source |
|---|---|---|---|
| D-01 | Direction | Lantern Folk | owner 2026-12-16 |
| D-02 | Roster shape | a large collection of original light creatures, living beings and lamps; 4 starters | owner 2026-12-16 |
| D-03 | Launch size | 12 (6 living), 30 or more by updates; Phase C builds 8 | planner, P-01 |
| D-04 | Earning | kinds of 7.5, one per creature; pace target 7.4; never random, never sold, no limited time | owner rules, P-09..P-11 |
| D-05 | Glow-up | inside Phase C at 10 wins, cosmetic only; second at 40 in Phase C-4 | coordinator call on P-13 |
| D-06 | Words | creature, kin, kindle, Lantern Book, glow-up in code; FAMILY, LIT, LIGHT IT UP, GOLD on screen; banned list P13 | P-21, coordinator |
| D-07 | Body classes | 6; 6 creatures per class at most | D-01, D-03 |
| D-08 | Kin | 9 kins named by how light is made (2 living ones added), each with a measured tint | P-01, P-02, D-04 |
| D-09 | Variable jump height | not in Phase C | planner |
| D-10 | Hit stop, shake, knock-back, ladders | unchanged in Phase C | planner |
| D-11 | Muzzle | x 0.75, y 1.15 (CD r4) | CD r4 |
| D-12 | Old fighters | mapped by save v2, idempotent, with backup; leave the build in T-216 | E-14 |
| D-13 | Tests | no new test files: extend `tests/towerMaps.test.js`, `tests/versusHeroLayer.test.js`, `tests/progress.test.js`, `tests/playerRoster.test.js`, `tests/menuLayout.test.js`, `tests/audioMusic.test.js`, `tests/tokens.test.js`. Since T-360 `tests/menuLayout.test.js` is split, one test file per screen: `harness/design/lobby.md` 9 | owner rule |
| D-14 | Contrast | method 2.2, match lights, body emissive lift | D-09, E-13 of CD |
| D-15 | Unfound items | unlit lanterns and unlit cards with the rule, not black-fill quiz pictures | P13 |
| D-16 | Cards | kinds of 7.7; creature card = creature entry and unlock; finish by rule or by wins with the creature | owner, P-14..P-16 |
| D-17 | Card and book stills | `heroLayer.snapshot()`, `ImageBitmap`, LRU 24, 24 MB cap; one live rig | E-02, E-03, coordinator |
| D-18 | Card shape | 3 : 4 lantern window with an arched top; one brass frame for all | D-12, D-13, P-20, coordinator |
| D-19 | Names | Bulb becomes Bonkle; Taper and Lug kept; name test for new creatures | P-03, coordinator |
| D-20 | DESIGN.md exceptions | bio lines only on the card detail side; the Lantern Book has no primary control | D-15, D-16 |
| D-21 | Win in the match | 1.6 s or less during the knockout; full win on the Result screen | E-11 |
| D-22 | Menu lights | fixed per layer preset, never per actor | E-01, coordinator |
| D-23 | First match WP | move fighter code to `fighterView.js` with no change of behaviour; renderer factory and seeded random options | E-07, E-20, coordinator |
| A-1 | CD r2 amended | soft parts end 50 px above the feet or lower, measured on `soft` parts | D-07 |
| A-2 | CD r7 amended | silhouette rule 2.3 for a roster over 4 | D-01, D-02 |
| A-3 | CD r10 amended | a face light is 1 to 3 marks, each 3 px or more, together 4 x 4 px or more; 3 face states | D-08, P-01 |
| A-4 | CD r12 amended | colour rules of 2.1 (chroma and delta E) replace the HSL hue band | D-04..D-06 |
| A-5 | Chroma rule after T-68 (2026-12-17) | the 2.1 limit "one colour over chroma 15" counts body and signature colours only; holders, caps, cords and light cores may go to chroma 32; T-206 re-checks every starter with this rule | T-68 handoff: the doc's own hexes broke the old rule on all four starters |
| A-6 | Taper's signature after T-68 (2026-12-17) | Taper's flame is its signature for the silhouette rule (2.3) and keeps role `soft` for hits and zone limits; the signature mask may include `soft` parts that are marked `sigSoft` | T-68 handoff: with role `soft` only, Taper had no signature at 40 px |
| A-7 | Motion numbers after T-202 (2026-12-19) | Lug rocks 3 degrees each way on a run; Taper's jump stretch is drawn at 1.135, not 1.20 (hit box limit); Drift slides 4.5 px; with reduceFlashing a second hit inside 75 ticks shows no tint, and one base shot keeps the light up for 81 ticks, because the 0.8 Hz limit of 4.4 wins over the 6 tick fade of 4.3 | T-202 round 4 |
| A-8 | `hitDir` joins the `rigStateOf` contract (8.1) | the fighter carries `hitDir` (-1 or 1) from the shot side in `hit(g, dir)`; the replay records it with `ev` | T-202 handoff to T-203 and T-204 |
| A-9 | Bot jump point (2026-12-19) | the last tick on the floor, not `x1 - 0.05`: from there the bot falls at every 6 u gap (0 of 20), from the new point it crosses 20 of 20 | T-200, probe logs |
| A-10 | Family and glow-up cards (2026-12-19) | a full family card exists only for a family of 2 or more creatures that are all ready; a glow-up card is earned at 10 wins with that creature | T-212 |
| A-11 | Starter colours (2026-12-20) | the bodies of Bonkle, Lug and Fizz changed so that each is delta E 6 or more from every paint; the table in 2.1 has the new values. Bonkle's face is the ring only | T-206 |
| A-12 | Hit and knockout sounds (2026-12-20) | the shared hit and knockout blows stay, with the voice of the creature right after them (0.08 s and 0.30 s), so a hit is always clear | T-206 |
| A-13 | Lumbit (2026-12-21) | the creature with id `dottle` shows the name Lumbit, because Dottle is one letter from Dottler (a known bug creature). The id stays, so saves do not change | T-210 |
| A-14 | Book layout (2026-12-22) | section 7.10 changes: CREATURES puts two kins a row; each half has the 120 px label column and a 268 px view; the gap between halves is 24 px or more; the LANTERN BOOK button sits next to BACK in the Locker | T-216 |
| A-15 | Creature screen (2026-12-22) | section 8.3 changes: 4 x 2 picture tiles a page (one still per tile, one new still a frame), PLAY in place of DONE, the glow-up switch beside PLAY; layout in `harness/design/menu-flow.md`. The book opens under the kit bar: shelves start at y 88 | T-98 |

## 12. Critique log (round 1, 69 points)
| Id | Point (short) | Verdict | How |
|---|---|---|---|
| P-01 | Cast reads as a lamp shop, not creatures | Adopted | Creature traits, 3 face states, Glowbug and Spore kins; 3 of 8 and 6 of 12 living (6.5, 7.1) |
| P-02 | Roster is all pale cream | Adopted | Measured kin tints (2.1, 7.3); body stays pale, tint carries identity |
| P-03 | Weak names | Partly | Bulb renamed Bonkle; name test 6.9 for new creatures; Taper and Lug kept (Q-4); Wickett and Clank fail the name check |
| P-04 | 4 personalities for 30 creatures | Adopted | Idle quirk per creature (4.2), template field |
| P-05 | Knockouts repeat | Adopted | Shape list, 2 per shape, kin and class rule (4.2); starters changed |
| P-06 | No story | Adopted | Bio of 3 lines on the card detail side (6.1..6.4, 7.7) |
| P-07 | Fizz plays with fire | Adopted | High-five win, smoke ring knockout, head never black (6.4) |
| P-08 | Kin needs a mark | Adopted | Shelf sign in the book only (7.3) |
| P-09 | Dead zone day 2 to 4 | Adopted | Pace target with a unit test (7.4); new ladder (7.5) |
| P-10 | Secrets with no hint | Adopted | Hint ladder at 5 and 15 matches; 2 secret creatures at most; Facet (now Glint) moved off secrets |
| P-11 | Kin wins lock a kid to one creature | Adopted | `rounds` only with 2 owned of a kin; `variety` rule (7.5) |
| P-12 | Empty tail after 12 | Partly | Creature card finish by wins (GOLD 10, GLOW 50) and glow-ups; no separate mastery card set |
| P-13 | Glow-up pushed out | Adopted | Inside Phase C at 10 wins (7.9, T-211) |
| P-14 | Finish punishes the favourite | Adopted | Creature card finish rises with wins with it (7.7) |
| P-15 | Road cards repeat creature cards | Adopted | Road cards only for maps and cosmetic groups |
| P-16 | Two tabs show creatures twice | Adopted | Creature card is the shelf entry; tabs CREATURES and MOMENTS |
| P-17 | Reveal too short for a creature | Partly | Creature card 2,000 ms with step-out and PLAY IT; REMATCH stays primary and always works (7.8) |
| P-18 | No counter, no next-up | Adopted | Shelf and book counts, bars, Result next-up line, full shelf card |
| P-19 | Never meet unowned creatures | Adopted | Bot picks from the roster by rank; MET state (7.6) |
| P-20 | 5 : 7 card shape | Adopted | 3 : 4 arched lantern window (7.7) |
| P-21 | Hard words | Adopted | FAMILY, LIT, LIGHT IT UP, GOLD on screen; copy lint |
| P-22 | Daily names old fighters | Adopted | `DAILY_HEROES` mapped 1 to 1, append only (7.6) |
| D-01 | Same-class rule does not scale | Adopted | Roles, signature-only IoU, 6 px centre rule, key, 6 per class (2.3) |
| D-02 | 0.80 and ratio rule contradict CD r7 | Adopted | 0.75 in class, ratio rule across classes over IoU 0.60; amendment A-2 |
| D-03 | Class F hole rule false | Adopted | Holes on `body` parts, 2 px bars, test (7.2) |
| D-04 | Kin colours not distinct | Adopted | Tints with dE 12.3 or more, 20 from accent and teams, test over `KIN` |
| D-05 | Palettes break and hit the accent | Adopted | Paints with listed hexes, coral to peach, sky to pale steel; ring contrast (6.8) |
| D-06 | Hue undefined for pale colours | Adopted | Chroma and dE rules; identity statement (2.1); amendment A-4 |
| D-07 | Soft part limit contradicts CD r2 | Adopted | 50 px and 6 px or opacity 0.6; Taper flame cut 1 px; amendment A-1 |
| D-08 | One face shape vs two dots | Adopted | 1 to 3 marks rule, sizes in 2.1; amendment A-3 |
| D-09 | No measure method | Partly | Method 2.2 in `rules.js`; the re-measure is a T-68 check, not done in the doc |
| D-10 | Template not precise | Adopted | Typed schema, roles, enums, key, class bases, sound presets, worked example (6.7) |
| D-11 | Crinkle shares Bulb's side | Adopted | Crinkle moves to launch WPs with a back fin; factory four checked by key |
| D-12 | 5 : 7 card ratio | Adopted | 3 : 4 arch, ratio test |
| D-13 | Kin-coloured frames | Adopted | One brass frame, neutral glass, kin as a word |
| D-14 | Finish ladder with foil | Partly | Grid shows only still edges; GLOW light only on the opened card with limits; three names kept because the creature finish tracks wins (P-14) |
| D-15 | Fun line is a tagline | Adopted | No line on the front; bio on the detail side as a logged exception (D-20) |
| D-16 | No layout spec | Adopted | Book and card sizes, scroll axes, controls (7.10) |
| D-17 | Live rigs on shelves | Adopted | Cached stills, one live rig, readout |
| D-18 | Result moment vs REMATCH | Adopted | Timelines, REMATCH tap rule, position (7.8) |
| D-19 | Non-creature card art undefined | Adopted | One template: win pose, one prop, title |
| D-20 | Flicker capped only with the setting | Adopted | 3 per second always, rates per joke (P11, 4.4) |
| D-21 | Vague words | Adopted | Numbers or named renders (run phase 0.25, emissive 0.6 to 1.0, C19 owner verdict 3 of 4) |
| D-22 | Housekeeping | Adopted | Sections renumbered, rubric sorted, enum aligned, DESIGN.md in T-216 owns, evidence folders fixed |
| E-01 | Menu adds lights per actor | Adopted | Fixed lights per preset; no per-actor lights for lantern rigs (8.2); check in T-208 |
| E-02 | Book draws 30 live rigs | Adopted | Stills, one live rig, draw-call readout (7.10) |
| E-03 | Card snapshot has no owner, too much memory | Adopted | `heroLayer.snapshot()` in T-208, 1 x px, LRU 24, 24 MB cap |
| E-04 | world.dispose frees shared materials | Adopted | `userData.shared`, skip rule, programs check (3.1) |
| E-05 | Shared geometry vs per-rig reveal | Adopted | Refcounted geometry cache, materials per rig, mirror test |
| E-06 | Global rim width uniform | Adopted | `setRimPx` before each render |
| E-07 | Headless checks cannot run | Adopted | `stepMove` pure tests; `makeRenderer` and `random` options in T-67; bot run in the browser |
| E-08 | Map check undefined; 6 u gaps | Adopted | Same crossable set rule, edge help 0.35, bot jumps at the edge (5) |
| E-09 | Alpha work underestimated | Adopted | Every write listed (4.5), T-205 check with camera, bullet, fighter |
| E-10 | ev bits unowned | Adopted | Clear at top of step, push at end, `setWinner` (8.1) |
| E-11 | No time slot for the win | Adopted | 1.6 s in the match, full win on Result (D-21) |
| E-12 | Replay steps motion with slowed dt | Adopted | One motion step per recorded frame, alpha between frames |
| E-13 | Match allocates already | Adopted | `rigStateOf(f, out)`, ring buffer recorder, C10 scoped, BUGS.md entry |
| E-14 | Migrate once is unsafe | Adopted | Idempotent map on every load, backup key (8.4) |
| E-15 | Back-fill needs missing history | Adopted | Back-fill only from kept fields; new counters from v2; exact list in the test |
| E-16 | Earn ways without code before the factory | Adopted | `kindled(state)` in T-207; T-210 test per new rule |
| E-17 | WPs need files they do not own | Adopted | `AudioManager.js`, `TowerScene.js`, `versusHeroLayer.js`, legacy files added to owns; waves checked |
| E-18 | Evidence paths, 48 vs 40 px | Adopted | Each WP its own folder; A-63 uses 40 px |
| E-19 | T-201, T-205, T-69 too big | Adopted | Split into T-67/T-69, T-200/T-201, T-203/T-204/T-205, T-208/T-209 |
| E-20 | towerWorld.js shared for weeks | Adopted | `fighterView.js` move first; merge `main_2` before each towerWorld WP |
| E-21 | reduceFlashing misses the shot flare | Adopted | Ramp over 6 ticks to 1.3 x (4.3, 4.4) |
| E-22 | Locker grid holds 12 | Adopted | Paging and a 30-entry layout test (8.3) |
| E-23 | 60/120 Hz test trivial; menu on frame time | Adopted | Tap-between-frames latch test, latch cleared on phase change, menu fixed 60 Hz |
| E-24 | Dispose and heap checks not measurable | Adopted | Dispose listeners in tests; `renderer.info.memory` in the browser |
| E-25 | Muzzle test trivial; old heroes look wrong | Adopted | Test the PLUMB start and bot `colDx` through the seeded world; gap logged in BUGS.md |

Totals: 64 adopted, 5 partly, 0 rejected.
