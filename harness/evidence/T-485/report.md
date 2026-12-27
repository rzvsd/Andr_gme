# T-483..T-485: LIGHTS OUT heroes and the eyes in the dark (thread B)

## Try 1

Branch `claude/project-thread-c2azru`, from the mockup branch `claude/project-thread-1p06sq`. Only `src/hero/` and
`tests/lightsOutHeroes.test.js` changed. The match is not wired yet: see `hooks.md` for the joining step (T-489).

### What is built
- **T-483 forms ready to play:** Dot, Gulp, Nap in form 1 and form 4 (`src/hero/dots/lightsout/`), with `FORMS`,
  `formLook`, `baseOf`, `formOf`. Same rig, hit box, speed and jump as the base hero; baked meshes (re-baked, unchanged);
  voice, tell mark and tint (`heroTint` goes by the base hero). Not in `ROSTER`: Classic stays as it is.
- **T-484 the eyes and grin in the dark:** `rig.setHaunt({ eyes, grin })` (`buildDot.js`, `paint.js`): body, outline,
  weapon and things are not drawn (discarded), only the eyes (their lids open with `eyes`), the grin (opens from its middle
  with `grin`) and the hero's lights. `src/hero/haunt.js`: the three moments (before a shot, after a hit, standing still
  for 4 s) and a still watch, pure and tested. A stronger moment is never cut short by a weaker one.
- **T-485 a sign per hero:** Gulp: big eye, squint and the huge chipped grin (cream). Nap: half-shut sleepy eyes in moon
  blue, a slow crooked smile. Dot: round eyes and a few lit windows (form 4: the lighthouse and houses of its village).

### Checks
- `npm test`: 66 files, 2179 tests pass (34 new in `tests/lightsOutHeroes.test.js`).
- `npm run build`: passes.
- Seen in a browser (SwiftShader WebGL, 844x390 landscape and a big lab view):
  - `../T-484/forms1-lit.jpg` the forms lit; `forms1-dark-eyes-grin.jpg`, `forms4-dark-eyes-grin.jpg` the same in the dark.
  - `../T-484/moment1-before-shot.jpg` eyes open, then the grin; `moment2-standing-still.jpg` the blink;
    `moment3-after-hit.jpg` only the grin. Match size meshes.
  - `match-gulp1-gears-dark.jpg`, `match-gulp4-lava-dark.jpg` (and `match-nap1-gears-dark.jpg` if present): a real match,
    the rival forced into its haunt by the page (`matchshot.mjs`), on dark maps. No body or outline shows.
- Lab: `npm run dev`, open `/harness/evidence/T-484/lab.html?ids=gulp1,nap1,dot1&eyes=1&grin=1` (or call
  `__moment("glow" | "hit" | "still")` and `__tick()`).

### Open
- Wiring into the match and the Story mode: the joiner (T-489), per `hooks.md`.
- Not on a real phone yet. `discard` in the shader costs a little only while a rival haunts.
- Nap's sign is quiet at match size on purpose (the sleeping witness); the verifier (step 3) judges it frame by frame.
