# Design direction: characters, Lantern Folk (v1, 2026-12-17)

Task T-66, checks A-62 to A-65 (`harness/PRD.md`, Phase C). Build plan: `harness/TASKS.md`, Phases C-1 to C-3.
Inputs: `harness/design/character-directions.md` v2 (shared rules 1 to 20, cited as **CD r1..r20**), the options
page code (`src/hero/options/`), the T-65 reviews and measures (`harness/evidence/T-65/metrics.json`), the research
in `harness/research/` (local only, never committed) and the code as of commit e98d9ae.
Status: v1, written before the critics. The critics run next; their points go in section 12, then v1.1.

Owner picks: Direction 1 **Lantern Folk** (2026-12-16). Same day the owner added: "think something like digimon,
pokemon direction. A lot of characters interesting and unique." So Lantern Folk is the world and the look of a
**large collection of original light creatures**. Taper, Bulb, Lug and Fizz are the four starters.

Words in this doc. A **creature** is one playable Lantern Folk fighter. A **kin** is a family of creatures that make
their light the same way. The **Lantern Book** is the collection screen. To **kindle** a creature is to earn it.
A **glow-up** is a later, brighter look of a creature. These words, and never the banned words of P13, go in code,
UI and docs.

---

## 1. North star and principles

North star: a player (10 to 16, on a phone) meets small creatures that hide their light in a dark tower and flare it
only when they shoot or get hit. Each creature looks, moves and sounds like itself. The player wants to find more of
them, and wants to play the one they like. No creature is stronger than another.

Each principle has its check in brackets. Section 9 turns them into the rubric.

1. **The light is the character.** A creature is dark (not drawn) for the rival until a reveal (shot, hit, flare, lamp,
   lit phase). On a reveal its face light flares first. [Render of a reveal frame: light order of P4 holds.]
2. **Equal in play.** Run speed, jump, gravity, hit box (1.1 x 1.9 u), bullet start, bullet speed, reveal times, shots,
   health and sound loudness are one set of numbers for all creatures. [Unit test: every roster entry gives the
   same physics and reveal numbers; `grep` finds no per-creature physics value.]
3. **The simulation drives the drawing, never the reverse.** Gameplay never reads a rig position. The bullet starts at
   the shared muzzle (x 0.75 u in front, y 1.15 u above the feet). [Unit test: bullet start y = feet + 1.15 for every
   creature, standing, in a jump and on landing.]
4. **Light order on a reveal frame:** hit flash > bullet > face light > body > rim. Face light at least 1.5 x the body
   luminance. [Readout on the dev page and in a match reveal render.]
5. **Readable at 40 px.** Body zone 36 to 44 px tall and 18 to 30 px wide in idle (CD r2). Soft parts (flame, cord,
   sparks, handle) never count for hits and end at most 52 px above the feet. [Dev page readout at 40 px.]
6. **One body class, one signature, one face light, one trailing part per creature** (CD r7 to r10). The signature
   breaks the outline by 8 px or more, at the top or the back. [Dev page readout and renders.]
7. **Silhouettes stay apart across the whole roster.** Black fill at 40 px, fixed idle pose, feet aligned:
   IoU 0.70 or less for any pair of different body classes, 0.80 or less for a pair in the same body class, and a
   same-class pair has its signature on a different side (top vs back) or a signature-only IoU of 0.50 or less.
   One run frame is checked too. [IoU matrix on the dev page for every pair.]
8. **One motion personality per creature** from four (Snap, Drift, Slab, Boing; section 4). Pairs differ by 3 px or
   more in at least two of: run lean, recoil depth, trailing lag, hit lean. [Pose readout per personality.]
9. **Eight moments on every creature:** idle, run, jump, land, shoot, hit, knockout, win. Knockouts are comic and stay on
   the spot (6 px travel at most), the face light blinks once after it settles. [Dev page PLAY ALL, render per moment.]
10. **Phone budget per creature:** 12 draw calls target, 16 at most, 6,000 triangles at most, no `THREE.Light` per
    creature, no allocation per tick, everything disposed on rebuild. [`rig.stats()` readout and a heap check.]
11. **reduceFlashing is honoured.** With the setting on: no flicker, no white flash frames, no shake. A steady tint and a
    still pose carry the same information. [Render with the setting on; unit test on the motion flags.]
12. **Earned, never bought.** Every creature and every card has one fixed, visible way to earn it (Star Road, wins,
    bot rank, Daily Duel, daily goals, a map secret). No random draws, no paid boxes, no purchases, no timer that punishes a missed day. [Unit test on the earn
    table; `grep` finds no random choice in unlock code.]
13. **Original, as a test, and in words.** Each creature passes the originality test (section 6.5): three closest known
    characters and three differences from each. Nothing copies or looks like a Pokemon or Digimon design, name, type
    icon, evolution visual or UI. Banned words in code, UI and docs: evolve, evolution, trainer, Pokedex, digivolve,
    monster, catch, gotta, pocket, and "type" as a creature category. [Copy lint `grep -riE` over `src/` and
    `harness/DESIGN*`; originality table per creature signed by a critic.]
14. **Nothing lost on the switch.** Every old fighter, hat and palette a player won maps to a creature or a cosmetic in
    save version 2. [Unit test: a v1 save with every old unlock loads as v2 with the mapped items.]
15. **Same on 60 Hz and 120 Hz.** The world steps at 60 ticks per second on every phone; the drawing interpolates
    between ticks with alpha. [Headless run at 60 and 120 Hz frame rates gives the same tick states; a 120 Hz render
    moves every frame.]

## 2. Tokens per creature (the four starters)

Scale: 21 px per unit on the 411 px design frame (891 x 411 box). Hit box 1.1 x 1.9 u = 23 x 40 px. Shared muzzle
x 0.75 u (16 px) in front, y 1.15 u (24 px) above the feet. Face light within 0.15 u of y 1.15.
Measures below are from the options page (`harness/evidence/T-65/metrics.json`), reveal light hemi 1.55 / sun 1.0.
Team colours: P1 `#ff5e57` (hue 3 deg), P2 `#4ea3ff` (hue 212 deg); creature hues stay 40 deg or more away, or have
HSL saturation of 25 % or less.

| | Taper | Bulb | Lug | Fizz |
|---|---|---|---|---|
| Kin | Wick | Filament | Oil | Strike |
| Body class | A tall wedge | B round ball | C wide block | D small body, tall signature |
| Body hex | `#f4f1e2` | `#eef6ee` (glass) | `#dfe6dc` | `#efe2bc` (stick) |
| 2nd hex | holder `#e8d79c` | cap `#e6d9a2` | frame `#f6f1de` | head `#f1e0a2` |
| 3rd hex | wick `#8a8272` | tip `#9a947f`, cord `#ddd3a8` | trim `#b9c7b5`, links `#cfd8cb` | char `#968a7c` |
| Light hex (face) | `#fff2c2`, core `#fffdf2` | `#fff7d6` | `#fff3c8`, inner `#fff9e6` | `#fff8dc`, sparks `#fff1b3` |
| Body contrast on `#05060a`, as lit in a reveal | 9.9 : 1 | 10.2 : 1 | 8.3 : 1 | 7.2 : 1 |
| Face / body luminance | 2.11 | 1.94 | 2.48 | 2.90 |
| Body zone (w x h px) | 20 x 42 | 26 x 39 | 28 x 36 | 18 x 42 |
| Drawn with soft parts (w x h px) | 29 x 51 | 29 x 39 | 30 x 47 | 27 x 48 |
| Width / height ratio | 0.48 | 0.67 | 0.78 | 0.43 |
| Signature | tall pale flame on top | screw cap and coil filament | swinging handle on top | big match head with charred tip |
| Face light | two dots under the flame, y 1.26 u | filament ring, y 1.04 u | tall window slot, y 1.02 u | two sparks, y 1.28 u |
| Trailing part | flame tip chain, 3 beads | cord with plug, 4 beads | handle links and ring, 3 | spark trail, 4 beads |
| Personality | Drift | Boing | Slab | Snap |
| Draw calls (target 12, cap 16) | 9 | 6 | 9 | 9 |
| Triangles (cap 6,000) | 3,084 | 4,224 | 1,864 | 3,544 |
| Highest idle IoU | 0.50 (vs Bulb) | 0.63 (vs Lug) | 0.63 (vs Bulb) | 0.42 (vs Taper) |

Rules on these tokens:
- At most 3 hues per creature, team colour not counted. Light hexes are near-white (lightness 85 % or more).
- **Contrast is measured in the match.** The options page lit the creature with a reveal hemi light. In the match the
  hemi light is 0 in play, so on a reveal the creature's own body materials get an emissive lift (its light "flares
  through the glass"). Body contrast 7 : 1 or more on `#05060a` in a match reveal render. No `THREE.Light` for this.
- Fizz is closest to the limit (7.2). If the match render gives less than 7 : 1, lift the stick to `#f3e8c8` first.
- Bulb vs Lug (0.63) is the closest pair; any change to either reruns the IoU matrix.

## 3. Rig and parts

### 3.1 Rig contract (one for every creature)
A creature is plain data (a creature def, section 6.6) built by one builder into one rig object:

```
rig = {
  root,                      // THREE.Group, feet at the origin, +x forward, mirrored with scale.x = facing
  groups: { [name]: Group }, // body, signature, hands, door, flame ... (from the def)
  chains: [...],             // trailing part: one InstancedMesh per chain (CD r9)
  lights: [...],             // emissive meshes of the face light (per-creature material copies)
  anchors: { cap, weapon },  // cosmetic anchor and weapon anchor (= shared muzzle)
  setTeam(team), setDark(on), setReveal(k 0..1), setTint(id), setCap(id),
  stats(),                   // { calls, tris, zoneW, zoneH }
  dispose(),                 // frees every geometry and material copy it made
}
```

Motion is a separate object: `motion = createMotion(def)`, `motion.step(state, dt)`, `motion.apply(rig, alpha)`.
`state` comes from `rigStateOf(fighter)` (section 8.1). Motion never writes back to the fighter.

### 3.2 What is reused, replaced or moved
| Today | Plan |
|---|---|
| `src/hero/options/buildOptionFighter.js` | Becomes `src/hero/lantern/buildLantern.js`: same merge per group, inverted-hull team rim, chains as one InstancedMesh; adds `anchors`, `setReveal`, `dispose`, `stats` |
| `src/hero/options/directions.js` (Lantern Folk part) | Becomes `src/hero/lantern/creatures.js` (the defs) and `src/hero/lantern/rules.js` (the `RULES` numbers). The other three directions stay on the dev page only |
| `src/hero/options/optionMotion.js` | Becomes `src/hero/lantern/motion.js`. The page's own physics (`PLAY`, its run and jump) is removed: motion reads `rigStateOf()` only |
| `src/hero/options/page.js`, `character-options.html` | Stay as the dev check page. They import the game defs, so the readouts (IoU, contrast, calls) measure the real game data |
| `src/hero/buildCharacter.js`, `aliveLayer.js`, `rigParts.js`, `vectorFighter.js`, `characterDef.js` | Stay until the last WP (T-211). The match keeps a legacy path for them until the menu switches. Then they leave the game build; `hero-lab.html` keeps them as a dev page |
| `src/hero/tells.js`, `sounds.js`, `bible.js`, `gallery.js`, `heroLab.js` | Used only by dev pages today (not by the match). Not touched |
| `src/hero/cosmetics.js` | Hats and palettes become caps and glass tints (section 6.7); ids kept |
| `src/scenes/versus/versusHeroLayer.js` | `getHeroDef()` returns creature defs; rig height per def (1.9 u) in place of `HERO_RIG_HEIGHT_UNITS` 1.5; a dispose path on swap |
| `src/theme/playerRoster.js` | Keys and the bot's random pick come from the creature roster |

## 4. Motion system

### 4.1 Personalities (only the visual layer differs)
Numbers from CD section 2 and `PERSONALITIES` in `optionMotion.js`; these are the game values. A tick is 1/60 s.

| | Snap | Drift | Slab | Boing |
|---|---|---|---|---|
| Idea | stops like a switch | seems to hang in the air | stubborn, lands like a sack | rubber, rings |
| Run lean | 12 deg | 6 deg + 2 px float bob | 0 deg | 8 deg + 6 % step bob |
| Shot recoil (scale, ticks) | 0.88, 3 | 0.92, 4, slides back 3 px | 0.97, 4, 7-puff dust | 0.85 for 3, then 1.08 for 4 |
| Trailing part (spring k, damping) | 160, 16: tip 3 px behind | 26, 3.2: tip 10 px behind | 90, 14, gravity 7: hangs | 55, 2.4: whips past and back |
| Hit lean | 20 deg, back in 8 ticks | 30 deg, back in 16 | 8 deg, back in 10 | 25 deg, wobbles twice, 16 |
| Jump stretch | 1.10 | 1.20, holds 1.12 at apex | 1.04 | 1.20 |
| Landing squash | 0.90 | 0.92 | 0.78, holds 2 ticks | 0.80, 1.12, 0.95 |
| Squash spring k / c | 400 / 28 | 120 / 11 | 260 / 29 | 220 / 9 |
| Breathing (menu only) | 1 % at 1.1 Hz | 2 % at 0.6 Hz | 2.5 % at 0.5 Hz | 1.5 % at 0.9 Hz |
| Landing dust (loud landings only) | 3 sharp puffs sideways | 2 thin wisps up | 7 puffs in a ring | 4 puffs that pop |

Limits for every personality (CD r3): run and idle lean 12 deg at most; hit lean 35 deg at most for 16 ticks or less;
squash and stretch 0.75 to 1.25, back inside 0.9 to 1.1 in 12 ticks; the drawn body stays inside the hit box plus
4 px in every pose.

### 4.2 The eight moments
| Moment | Trigger (from `rigStateOf`) | Shared rule | Per creature |
|---|---|---|---|
| idle | on ground, abs(vx) below 0.2 | breathing only on the menu stage; in the match a 1 px bob at most | signature sway |
| run | on ground, abs(vx) 0.2 or more | feet or step bob, never a slide (foot travel matches speed, stride 0.24 u per radian) | lean, bob |
| jump | `jump` event bit | stretch in tick 1 | stretch value |
| land | `land` event bit | squash scales with landing speed; dust only if loud (speed over 7 u/s) | squash, dust |
| shoot | `shot` event bit | recoil, face flare, pellet from the shared muzzle; the hands are drawn at the muzzle in the shot tick | recoil |
| hit | `hit` event bit | lean away and a white body flash for 2 ticks (tint with reduceFlashing) | hit lean |
| knockout | `ko` bit, `ko > 0` | on the spot, 6 px at most, on the floor, face blinks once after it settles | joke (section 6) |
| win | `win` bit (round or match won) | short, one joke, readable at 40 px, 2.4 s at most | joke (section 6) |

### 4.3 Reveal and light timing
- Shot: the face light goes to 1.7 x in the shot tick, holds while `reveal > 0` (base gun 0.3 s, other weapons by
  `revealMs`), then fades to the hidden state in 6 ticks. Hit: same, 0.5 s.
- The body emissive lift (section 2) follows the same curve, so body and face always keep the light order.
- The muzzle flash uses the fixed light pool (`src/tower/lightPool.js`, 4 lights, `PRIORITY.flash`). A creature
  never claims a light for its face.
- Own creature: always drawn, lit by the one existing `selfLight`, face light at 0.6 x in the dark.

### 4.4 reduceFlashing (`getSettings().reduceFlashing`, already passed into the match)
| Effect | Off | On |
|---|---|---|
| Hit flash | body white 2 ticks | body tint 30 % for 8 ticks, no white frame |
| Face flicker (Taper flame, Fizz sparks, Bulb disco win, Bulb buzz knockout) | flicker | steady glow, slow pulse of 0.4 amplitude at 0.8 Hz at most |
| Knockout blink | one blink | one slow dim and back (0.4 s) |
| Win jokes with a flash (Fizz strike) | white burst | warm tint, no white frame |
| Shake | none in Phase C | none |

### 4.5 60 Hz and 120 Hz
- The world steps at a fixed 60 ticks per second (`FIXED_UPS` in `src/config/constants.js`, loop in `src/core/Game.js`).
  Visual springs and chains step on the tick too, so their peaks are the same on every phone.
- Today `TowerScene.render(ctx)` ignores the alpha that `Game.js` passes, so the owner's 120 Hz phone shows each tick
  twice (judder when the camera scrolls). Fix: `render(ctx, alpha)` passes alpha to `world.render(alpha)`; fighters,
  bullets and the camera draw at `prev + (cur - prev) x alpha`; rig poses draw from the last two motion states.
- Presses are latched (section 5), so a tap in a frame with no tick is never lost.

## 5. Movement feel numbers (A-64)

Equal for every creature. Owner of the numbers and the physics: a new pure module `src/tower/movement.js`
(constants and `stepMove(f, input, map, dt)`); `towerWorld.js` calls it. Source: `harness/research/movement-feel.md`
part 3.1 (Celeste and others next to this game's values).

| Number | Today (`towerWorld.js:26`) | Phase C | Test |
|---|---|---|---|
| Run speed | 7 u/s | 7 u/s (keep) | none |
| Quiet walk | 2.6 u/s | 2.6 u/s (keep) | none |
| Ground acceleration | 45 u/s² (9.3 ticks to full) | 70 u/s² (6 ticks) | `vx` per tick from a stand: full at tick 6 |
| Ground deceleration, no input | 45 u/s² (slide 0.54 u) | 90 u/s² (slide 0.27 u) | release at full run: slide 0.27 u ± 0.03 |
| Turn (input against velocity) | 45 u/s² (19 ticks) | 110 u/s² (8 ticks) | full left to full right in 8 ticks or less |
| Air acceleration | 45 u/s² | 45 u/s² (keep) | jump and reverse: same arc as today |
| Jump velocity | 12.5 u/s | 12.5 u/s (keep; apex 2.6 u clears the 2-crate stack) | apex 2.55 to 2.65 u |
| Gravity, rising | 30 u/s² | 30 u/s² (keep) | none |
| Gravity, falling | 30 u/s² | 42 u/s² | air time of a full jump on flat floor: 46 ticks ± 1 |
| Max fall speed | none | 22 u/s | drop from the top floor: `vy` never below -22 |
| Coyote time | none (0.3 u edge help) | 5 ticks, edge help kept | jump 4 ticks after leaving an edge: jumps; 6 ticks: no |
| Jump buffer | none | 6 ticks | press 5 ticks before landing: jumps on the landing tick |
| Shoot buffer | none | 6 ticks | second press 3 ticks before the cool-down ends: the shot leaves at cool-down end |
| Press latch | state polled per tick | pointer down sets a flag; the next tick reads and clears it | down and up in one frame: one jump |
| Landing lag | 0 | 0 (keep) | none |
| Variable jump height | none | none in Phase C (D-09) | none |

Map check (must hold): every hole in every map can still be crossed in both directions at run speed with the new fall
gravity, and the bot never stalls over 10 s in a 5-match headless run per map. Ladder speeds, hit stop, shake and
knock-back do not change in Phase C (D-10).

## 6. Per-creature plan

### 6.1 Taper (Wick kin, tall wedge, Drift, the odd pick)
- Look: a thin pale taper in a ring holder with a finger ring on the side. A tall pale flame on top leans back on the
  run. No wax drip, no face on the wax, no eyes in the flame.
- Motion: Drift. The flame chain lags 10 px at full run. Floats 2 px at the jump apex.
- Sounds (colour only, same loudness): shot a soft breathy puff; hit a flame gutter; land a soft tap; knockout a
  tiny hiss.
- Tell in the dark: its footstep marks are small ember dots. Same area (±10 %), life and alpha as every creature's marks.
- Knockout: the flame shrinks to a tiny ember, the taper lies on its side in the holder, the ember blinks once, one
  smoke wisp. Win: the flame stretches tall and does one slow curl.
- Cosmetic anchors: cap on the taper side at (-0.22, 1.62) u, tilt 20 deg, 0.3 u at most; tint on light and lightCore.

### 6.2 Bulb (Filament kin, round ball, Boing)
- Look: a round glass ball, a screw cap on top, a coil filament inside that glows as a ring. A short cord with a plug.
- Motion: Boing. Rings after a landing (0.80, 1.12, 0.95). The cord whips past and back.
- Sounds: shot a glassy tink; hit a mains buzz; land a hollow bonk; knockout a buzz that falls in pitch.
- Tell in the dark: footstep marks are small glass rings.
- Knockout: buzzes, goes dim, lies on its side, one last tiny flicker (a slow dim with reduceFlashing). Win: flickers
  on and off like a disco ball for 1.6 s (a slow pulse with reduceFlashing).
- Cosmetic anchors: cap on the glass shoulder at (-0.42, 1.22) u, tilt 25 deg; tint on the filament.

### 6.3 Lug (Oil kin, wide block, Slab, the cool pick)
- Look: an iron lantern, a pale door frame, a tall window slot that is the face, a swinging handle on top.
- Motion: Slab. Upright on the run, lands like a sack (0.78, holds 2 ticks), 7-puff dust on a shot.
- Sounds: shot an iron clank; hit a low bong; land a thud; knockout a door creak.
- Tell in the dark: footstep marks are small square soot prints.
- Knockout: tips onto its back, the door swings open, the light blinks once. Win: sets itself down with a thud, the
  window glows once.
- Cosmetic anchors: cap on the roof left eave at (-0.4, 1.45) u, tilt 15 deg; tint on the window light.

### 6.4 Fizz (Strike kin, small body with a tall signature, Snap)
- Look: a thin match stick with a big pale-gold head and a charred tip. Two sparks are the face.
- Motion: Snap. Stops like a switch. The spark trail stays 3 px behind.
- Sounds: shot a quick scratch; hit a fizz; land a click; knockout a small puff.
- Tell in the dark: footstep marks are short spark ticks.
- Knockout: the head goes to a grey puff, it lies flat and pats the puff out with a floating hand. Win: strikes itself on
  the floor, one big spark (a warm tint with reduceFlashing).
- Cosmetic anchors: collar at the head joint, back side, (-0.12, 0.98) u; tint on the sparks. Never on the head.

### 6.5 Originality test (starters)
Three closest known characters, three differences from each (shape, colour, face). [U] = not verified.

| Creature | Closest known | Differences |
|---|---|---|
| Taper | Litwick (Pokemon, candle) | thin taper in a ring holder, not a stubby wax body; warm pale flame, not violet; two dots below the flame, no eye on the wax and no drip |
| | Candlemon (Digimon, candle) | no arms or face on the wax; the flame has no eyes; ring holder and finger ring |
| | Lumiere (Disney, candelabra) | one taper, not three arms; no human face or body; holder on the floor, not a stand |
| Bulb | Lanturn (Pokemon, light lures) | the bulb is the whole body, not a lure on a fish; pale glass, not blue; filament ring face, no eyes or mouth |
| | Luxo Jr. (Pixar, desk lamp) | no lamp arm or shade; round glass body; hops on two small feet |
| | Bulbasaur (name only) | the name is the plain English word; no plant, no four legs, no green; no shared shape |
| Lug | Lampent (Pokemon, lantern) | pale iron block, not a black round lantern; window slot face, no eyes; no arms, no violet flame |
| | Pumpkaboo (Pokemon, pumpkin lantern) | no pumpkin, no cut face; metal frame and door; handle on top |
| | Chochin-obake (folklore, paper lantern) | iron, not paper; no single eye, no tongue, no torn mouth |
| Fizz | Match (Battle for Dream Island) [U] | 3D stick with a big round head; no limbs on the stick, floating hands; spark face, no drawn eyes |
| | Calcifer (Ghibli, fire spirit) | a match, not a flame body; pale gold head, charred tip; no mouth |
| | Matchbox mascots (generic) | no printed logo face; small body with a tall head (class D); spark trail |

### 6.6 Creature template (one creature in one WP)
A later agent copies this block into `src/hero/lantern/creatures.js` (data) and the roster (`src/hero/roster.js`),
fills it and runs the checks. Only shared parts are allowed: body class x signature x face light x trailing part x
personality x palette, from the primitives of `buildLantern.js` (sphere, capsule, box, rbox, cyl, cone, torus, shape).

```
{
  id: "",            // lower case, unique, a plain word; passes the name check (6.8)
  name: "",          // 3 to 8 letters, shown upper case in the UI
  kin: "",           // wick | filament | oil | strike | moss | paper | prism
  bodyClass: "",     // A tall wedge | B round ball | C wide block | D small body tall signature | E top-heavy | F hollow frame
  pers: "",          // snap | drift | slab | boing
  signature: "",     // one part, top or back, breaks the outline by 8 px or more
  faceLight: "",     // one emissive shape, 4 px or more in its smaller size, y within 0.15 u of 1.15
  trailing: "",      // one bead chain, 3 to 5 beads
  colors: {},        // at most 3 hues + light keys (near-white); hue rule of section 2
  groups: {}, parts: [], chains: [], feet: {}, face: [x, y, z],
  anchors: { cap: [x, y, tiltDeg], tint: ["light keys"] },
  win: "", ko: "",   // joke ids in motion.js (a new joke is added there in the same WP)
  sounds: { shot: "", hit: "", land: "", ko: "" }, // synth presets, same loudness
  tellMark: "",      // footstep mark shape: same area, life and alpha as the others
  earn: { kind: "free" | "road" | "wins" | "daily" | "secret", value },
  originality: [["closest 1", "diff", "diff", "diff"], ["closest 2", ...], ["closest 3", ...]],
}
```

Done when: `npm test` passes (the roster test checks every entry: fields present, budgets, earn rule, banned words);
the dev page shows the new creature with no red readout (zone, contrast, face ratio, calls, triangles, IoU against
every other creature by P7); renders at 40 px and large, dark and lit, of all eight moments are saved in the WP's
evidence folder; a critic signs the originality table.

### 6.7 Cosmetic slot: caps and glass tints
- One slot per creature: a small cap on its cap anchor and a glass tint on its light keys. Caps are 0.3 u (6 px) or
  less at match size, never cover the signature or the face light, and are earned, never sold.
- Old Locker items keep their ids: hats (beanie, headband, tophat, fez, bucket, none) become small caps of the same
  name; palettes (mint, coral, sky, lemon, lavender, bone) become glass tints. A tint has lightness 88 % or more; a
  tint whose hue is within 40 deg of a team hue has saturation 25 % or less.

### 6.8 Name check
A creature name is a plain word or a new word. It is not, and does not contain as its main part, the name of a known
creature from Pokemon or Digimon or of a famous mascot. The WP writes the three closest known names in the originality
table. `Bulb` is a plain word that is also the first part of a known name: kept by default (Q-1).

## 7. Cast and roster

### 7.1 Size
- Phase C build: the 4 starters in the match, the Locker and the menu (T-67 to T-205), then 4 more through the creature
  factory (T-206): 8 creatures.
- Then the cards (T-208 to T-210) and the integration and phone run (T-211).
- Launch target: 12 creatures (default, D-03). Creatures 9 to 12 are one template WP each, after T-211.
- Growth: 30 or more through updates, 1 to 3 creatures per update, each through the template.

### 7.2 Body classes (decision, 6 classes)
The four starter classes stay. Two more classes make room for the larger roster:
- **E top-heavy:** the light part is wider than the base (a crown on a narrow stem). Body zone width is measured at the
  widest part, 22 to 30 px.
- **F hollow frame:** an open frame with a gap the light shows through (a cage). The black-fill silhouette has a hole of
  at least 4 x 6 px, which no other class has.
Each class holds several creatures; P7 keeps same-class creatures apart by signature side.

### 7.3 Kin (families of light, named by how the light is made, never by an element)
| Kin | How the light is made | Glass and light colours | Starter or first creature |
|---|---|---|---|
| Wick | a flame on a wick | warm white | Taper |
| Filament | a glowing wire in glass | pale gold | Bulb |
| Oil | an oil lamp in a frame | soft amber white | Lug, Coop (T-206) |
| Strike | a struck spark | gold white | Fizz |
| Moss | glow moss in a jar | pale mint | Tuft (T-206) |
| Paper | a light in folded paper | cream, pale rose | Crinkle (T-206) |
| Prism | light split by crystal | cool white with a thin colour fan | Facet (T-206) |

A kin has no effect in play and no matchup table. It shows as a word and a glass tint, never as an element icon or
badge.

### 7.4 The four factory creatures (T-206; data drafts, the WP finalises them through the template)
| Creature | Kin | Body class | Signature | Face light | Trailing part | Personality | Win / knockout |
|---|---|---|---|---|---|---|---|
| Tuft | Moss | E top-heavy | a moss crown that spills over the jar rim | three small glow dots in the moss | a moss strand | Drift | the crown puffs up and settles / the jar tips, the moss dims, one dot blinks |
| Crinkle | Paper | B round ball | folded paper ribs and a top hook | a soft round glow through the paper; no eye, no mouth | a paper tassel | Snap | folds flat and pops open / folds down slowly, the tassel drops |
| Facet | Prism | A tall wedge | a tall crystal shard on the back | a thin bright line inside the crystal | a chain of small cut beads | Slab | casts a small colour fan on the floor (no flash) / tips over, the line goes out and blinks |
| Coop | Oil | F hollow frame | a wire cage with a top ring | a small flame seen through the bars | the top ring on a short chain | Boing | the flame bounces inside the cage / the cage rolls on its side, the flame blinks |

### 7.5 Kindling (how creatures are earned)
| Way | Rule | Example |
|---|---|---|
| free | owned from the start | Bulb, Lug |
| road | a Star Road step (`ROAD` in `src/config/progress.js`) | Fizz at 22 stars, Taper at 65 |
| wins | N match wins with any creature of a named kin | Coop: 10 wins with an Oil creature |
| daily | N Daily Duel wins, on any days (no streak) | Crinkle: 3 Daily Duel wins |
| secret | find a named map secret (the `eggs` list) | Tuft: one DEPOT secret; Facet: 4 secrets on any map |

Rules: one way per creature, shown in the Lantern Book; never random; never sold; no limited-time creature; a missed
day costs nothing. The values are defaults; a WP can change the values, not the kinds of way. Kindling a creature is
the same event as earning its creature card (7.8).

### 7.6 Lantern Book (collection screen, T-207)
- Opens from the Locker (a button next to the hero row) and from a new card on the Result screen. Two tabs:
  CREATURES (shelves, one per kin, in the order of 7.3) and CARDS (7.8, grouped by card kind).
- A kindled creature shows lit, in idle, with its name, its kin and the wins with it.
- A creature not yet kindled shows as an **unlit lantern**: its real shape with the light shut (dark glass and a
  2 px rim in the line tone of `src/theme/tokens.js`) and its earn rule in one line ("WIN 3 DAILY DUELS"). No black-fill
  guessing picture on a bright burst, no question marks, no numbers in front of names, no quiz.
- Tap targets 48 x 48 px with 8 px gaps (A-13); one primary control; no overlap at 891x411 and 844x390.

### 7.8 Lantern cards (owner 2026-12-16: "collectible cards when winning and advancing and things")
Cards are the reward a player sees and keeps. They live in the Lantern Book.

Card kinds:
| Kind | One per | Earned by (default rule) | Unlocks |
|---|---|---|---|
| Creature card | creature | the creature's kindling rule (7.5) | **the creature itself**: earning its card adds it to the roster |
| Moment card | moment | first win; first flawless win; 10, 50, 100 wins; each bot rank reached (6); each glow-up (Phase C-4) | nothing in play; a cap or a tint where the data names one |
| Road card | Star Road step that gives a creature or a map | the road step | what the step gives today |
| Daily card | Daily Duel and goals | 1, 7, 30 Daily Duels played (any days); 10 and 50 daily goals done | nothing in play |
| Secret card | map secret | finding that secret (the `eggs` list) | nothing in play |

Rules:
- Every card has one known rule, shown on its unlit card before it is earned. No random packs, no draws, nothing
  sold, no trading (the game has no accounts or chat), no limited-time card, no streak that a missed day breaks.
- A card is earned once. Duplicates do not exist.
- **Finish shows how hard the rule is, never power.** Three finishes: Plain (rules any player meets in a week),
  Gilt (a thin pale-gold edge; 10 or more wins of one kind, rank 3 or more, 7 dailies), Glow (a slow shimmer on the
  frame edge only; 50 or more wins, rank 6, 30 dailies, all secrets of a map). With reduceFlashing the Glow shimmer is a
  still gradient. The finish is set by the rule table, and a unit test checks it.
- **Frame is our own.** A tall rounded card (ratio 5 : 7) drawn as a lantern window: a dark glass panel in a thin frame
  in the kin's glass colour, the creature's light shining from inside. Banned on cards: energy or element icons, cost
  circles, attack or HP numbers, stat boxes, level stars, rarity symbols in a corner, set numbers like "001/150", a
  holo rainbow over the whole face, any layout of a known trading card game.
- Front: the creature in its lit pose (a still render of the win pose frame), its name, its kin as a word and a glass
  tint, one fun line (12 words at most, original). Moment, daily and secret cards show the scene of the moment with
  the player's equipped creature.
- Detail (tap to turn the card, 300 ms): wins with the creature, the date earned (day and month as words, never an ISO
  date), its win pose playing at large size.
- Unearned cards show as **unlit cards**: the frame with dark glass, the creature's unlit shape (D-15) and the rule in
  one line. No question marks, no black-fill quiz picture.
- **Result screen moment** (`src/scenes/GameOverScene.js`, shared file, small edit): a new card slides in face down,
  its light comes on and it turns, in 1.2 s at most; a tap skips to the end state; one card at a time, then "+2 MORE"
  as text that opens the Lantern Book. The present unlock reveal (`GameOverScene.js:164`) is reused, not doubled.
  With reduceFlashing: no white frame, the light fades up over 0.4 s.
- Save: `cards: [ids]` and `cardDates: { id: dayKey }` in save v2 (fields and guards in T-204). T-208 back-fills a v1
  save: it gets every card its history already meets (wins, rank, road steps, secrets, dailies), so an old player opens the book with cards in it.
- Budget: a card render is a cached canvas image made once per card (offscreen, at 2 x the shown size), never a live
  WebGL scene in the book grid. Only the opened card plays its pose live.

### 7.9 Glow-up (later phase, D-05, not in the first build WPs)
After 25 match wins with one creature, the player may switch it to its glow-up look: a second glass tint, one extra
light detail and a third win joke. Same body class, same hit box, silhouette within IoU 0.90 of the base, equal in
play. The switch plays a 0.6 s "trim the wick" moment with no white flash and no morph of a white silhouette.
Planned as Phase C-4 after the cutover.

## 8. Integration

### 8.1 Match (`src/tower/towerWorld.js`, `src/scenes/TowerScene.js`; shared files, small edits)
1. **Shared muzzle (first WP, T-67).** `MUZZLE = { x: 0.75, y: 1.15 }` in `towerWorld.js`. `fire()` uses
   `f.x + f.facing * MUZZLE.x, f.y + MUZZLE.y` for the bullet, the flash and the map weapon `fire` hook. Today the start
   is the animated front hand (`aliveLayer.muzzleWorld`, called at `towerWorld.js:305`), so a hero's arm decides where
   its bullet starts. The bot's PLUMB column check (`towerWorld.js:431`) uses the same constant.
2. **`rigStateOf(f)`**: a pure snapshot per tick: `{ x, y, vx, vy, onGround, climbing, facing, ko, locker, reveal,
   team, ev }`. `ev` is a bit set: 1 shot, 2 hit, 4 jump, 8 loud land, 16 knockout, 32 win, 64 respawn.
3. **Drive:** `motion.step(rigStateOf(f), dt)` each tick; `motion.apply(rig, alpha)` each frame. Knockout, win and
   respawn are events, not rig rotations in the world (today `towerWorld.js:520` tips the root).
4. **Replay:** each recorded fighter row gets `ev` (one small integer, `towerReplay.js`). The replay plays the moments
   from the bits, so a shot in the replay shows the recoil and the face flare.
5. **Lights:** the muzzle flash and the hit flash stay in the fixed pool. No `THREE.Light` per creature. The one
   `selfLight` stays.
6. **Legacy path:** until T-205 switches the menu, the world builds an old def with the old rig and a creature def with
   the lantern rig (switch on `def.rig === "lantern"`). T-211 removes the old path.
7. **Alpha:** `TowerScene.render(ctx, alpha)` passes alpha to `world.render(alpha)` (section 4.5).

### 8.2 Menu hero layer (`src/scenes/versus/versusHeroLayer.js`, `src/ui/uiKit.js`)
`getHeroDef(id)` returns creature defs (old ids pass the save migration first). The rig height comes from the def
(1.9 u), so `unitPx` is right for both rig heights. On a creature or cosmetic change the old rig is disposed. The menu
stage keeps its studio light (lit stage) and the 1 % to 2.5 % breathing.

### 8.3 Locker (`src/scenes/LockerScene.js`)
The hero tab lists the roster from `src/hero/roster.js` (not the fixed `HEROES` list at `LockerScene.js:14`). The hats
tab becomes CAPS, the colours tab becomes TINTS, same ids. Each creature shows its wins. The Lantern Book opens from here.

### 8.4 Save version 2 (`src/config/progress.js`, shared file, small edit)
`version: 2`. `normalizeProgress` migrates a v1 save once:

| v1 | v2 | Why |
|---|---|---|
| hero `pudd` (free) | `bulb` (free) | round and rubbery: the closest body and feel |
| hero `chonk` (free) | `lug` (free) | wide and heavy |
| hero `ninja` (road 22) | `fizz` (road 22) | small and quick |
| hero `vector` (road 65) | `taper` (road 65) | tall and slim |
| hero `original` (old sprite hero, not in the Locker) | `bulb` | default |
| `unlocked: "hero:ninja"` and the rest | `"hero:fizz"` and the rest, by the same table | nothing won is lost |
| `equipped.hero` | mapped by the same table | |
| hats, palettes | same ids (caps, tints) | |
| new field `heroWins: { [id]: n }` | starts at 0, counts from v2 | wins per creature for the Locker, kindling and glow-up |
| new fields `cards: [ids]`, `cardDates: { id: dayKey }`, `dailyWins: n` | empty in T-204; T-208 adds every card the v1 history already meets | the book opens with cards in it (7.8) |
| `seen` | mapped ids | the Locker "new" marks stay right |

`selected_character` and `selected_character_p2` in local storage (`src/theme/playerRoster.js`) map by the same table.
A v2 save is never migrated again.

## 9. Review rubric

Score 0 to 3 per item (harness gates rubric). Pass: no 0, every starred item at 3, average 2.3 or more. Each finding
has file:line, the render it was judged on and a severity (blocker, major, minor).

| # | Item | A 3 looks like | How to check |
|---|---|---|---|
| C1 ★ | Equal in play | one physics and reveal set; bullet start feet + 1.15 and x ± 0.75 for every creature in every state | unit tests (T-67, T-69, roster test) |
| C2 ★ | Size and zone | body zone 36 to 44 x 18 to 30 px; drawn height 52 px or less; every pose inside the hit box + 4 px | dev page readout at 40 px |
| C3 ★ | Silhouettes | IoU 0.70 or less across classes, 0.80 or less in a class with the signature side rule; idle and one run frame | dev page IoU matrix, every pair |
| C4 | Light order and contrast | body 7 : 1 or more in a match reveal render; face 1.5 x body or more | match reveal render + readout |
| C5 | Team read | rim 2 px or more and the trailing band (P1 solid, P2 two segments); 19 of 20 right in greyscale | greyscale render set of 20 |
| C6 | Motion personality | the numbers of 4.1; pairs differ by 3 px in two measures | pose readout per personality |
| C7 | Eight moments | all eight play; knockout travel 6 px or less, face blinks once; win 2.4 s or less | PLAY ALL renders at 40 px and large |
| C8 ★ | reduceFlashing | no white frame, no flicker, same information | renders with the setting on, frame diff |
| C9 ★ | Budget | 16 calls or less (target 12), 6,000 triangles or less, no per-creature light, no allocation per tick, dispose frees all | `rig.stats()`, light count log, heap after 20 rebuilds within 5 % |
| C10 | 60 / 120 Hz | same tick states; the drawing moves every 120 Hz frame | headless run log, interpolation unit test |
| C11 | Movement feel | every row of section 5 within its tolerance; holes crossable; bot no stall over 10 s | unit tests + headless bot log |
| C12 ★ | Originality | originality table filled and signed; no banned word; no look of a known creature, type icon, evolution visual or collection UI | critic review + copy lint |
| C13 ★ | Earned, never bought | one earn way per creature; no random unlock; nothing sold; no limited time | roster unit test + `grep` |
| C14 | Save migration | a v1 save with every old unlock loads as v2 with mapped items; a v2 save loads unchanged | `tests/progress.test.js` |
| C15 | Locker and Lantern Book | 48 px targets, 8 px gaps, one primary, unlit lanterns for unfound, no overlap at 891x411 and 844x390 | layout tests + screenshots |
| C18 ★ | Cards | one known rule per card shown before earning; finish set only by the rule table; no random, no sale, no trade, no duplicates; own frame with none of the banned card parts (7.8) | card unit tests + card renders + critic |
| C19 | Card moment | Result-screen reveal 1.2 s or less, tap skips, no white frame with reduceFlashing, no layout overlap at 891x411 and 844x390 | frame timing log + screenshots |
| C16 | Alive at the quality bar | side by side with Pudd in `hero-lab.html`, each creature is at least as alive (critic or owner verdict) | PNG and video pairs |
| C17 | Phone | two creatures in a match at 55 fps or more on the owner's phone | phone run (A-65) |

## 10. Open questions (also in `harness/PRD.md`, Open questions; we proceed with the default)
- Q-1: `Bulb` is a plain word but also the first part of a famous creature name. Default: keep `Bulb` (no shared
  shape, colour or face; section 6.5). The owner can ask for a new name.
- Q-2: the faster fall (42 u/s² down, 30 up) changes the jump players know. Default: adopt it; the owner judges it on
  the phone in T-211 and can return to 30.
- Q-3: old hats on the lantern bodies become small caps on a side anchor (ids kept). Default: yes. The other choice
  is to retire hats and keep tints only.

## 11. Decisions log
| Id | Topic | Decision | Source |
|---|---|---|---|
| D-01 | Direction | Lantern Folk | owner 2026-12-16 |
| D-02 | Roster shape | a large collection of original light creatures; Taper, Bulb, Lug, Fizz are the starters | owner 2026-12-16 ("digimon, pokemon direction, a lot of characters") |
| D-03 | Launch size | 12 creatures, growing to 30 or more by updates; Phase C builds 8 | planner default |
| D-04 | Earning | free, road, wins, daily, secret; one way each; never random, never sold, no limited time | Phase 6 and 7 rules; owner "avoid what is related to legal" |
| D-05 | Glow-up | cosmetic only, equal in play, after 25 wins, later Phase C-4 | planner default |
| D-06 | Words | creature, kin, Lantern Book, kindle, glow-up; banned list in P13 | planner default |
| D-07 | Body classes | 6 (A to D now; E top-heavy and F hollow frame for later creatures) | planner default |
| D-08 | Kin | 7 kin named by how the light is made; no element icons, no matchups | planner default |
| D-09 | Variable jump height | not in Phase C (touch taps would give short hops that miss the 2-crate stack; bot paths assume one jump) | planner default |
| D-10 | Hit stop, shake, knock-back, ladder speeds | unchanged in Phase C (not in A-64; they change the duel, not the cast) | planner default |
| D-11 | Muzzle | x 0.75 u, y 1.15 u (CD r4); the research proposed y 1.0, the direction doc wins because the face lights sit at 1.0 to 1.3 | CD r4 |
| D-12 | Old fighters | mapped by save v2 (8.4); they leave the game build in T-211; `hero-lab.html` stays as a dev page | CD section 5 |
| D-13 | Tests | no new test files: extend `tests/versusHeroLayer.test.js`, `tests/towerMaps.test.js`, `tests/progress.test.js`, `tests/playerRoster.test.js`, `tests/menuLayout.test.js`, `tests/audioMusic.test.js` | global rule; same as the maps swarm |
| D-14 | Contrast | measured in a match reveal; body emissive lift on a reveal, no lights | E-13 of the CD critique |
| D-15 | Unfound creatures | shown as unlit lanterns, not black-fill guessing pictures | originality (P13) |
| D-16 | Cards | creature, moment, road, daily and secret cards; a creature card unlocks its creature; finish (Plain, Gilt, Glow) shows only how hard the rule is; no packs, no sale, no trade | owner 2026-12-16 ("collectible cards when winning and advancing") |
| D-17 | Card renders | cached canvas images, one live pose only for the opened card | phone budget (P10) |

## 12. Critique log (critics run next)
| Id | Point (short) | Verdict | How |
|---|---|---|---|
