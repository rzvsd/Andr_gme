# First kids test fixes (2026-12-28)
What the kids found (Razvan, thread "Fix what the kids found") and what changed, on branch claude/project-thread-kk3qq7.

| Found | Cause | Fix |
|---|---|---|
| Same rival as in the mirror on levels 1-9 | story/foes.js put Gulp on levels 1-9 | Razvan's card choice "A stranger in the dark": black shape with eyes and smile, even in the light and replays; name ??? on the pill, tips and preview; level 10 is Dark Gulp |
| Jumping by pushing up, doors by accident | towerWorld upTap: any up tap jumped; toys door opened on one up tap | For a person (input.upClimbs) up never jumps; a door wants up held 0.25 s standing, released after it |
| Map 2 (level 2, SPOOKY MANOR) too many doors | rooms shape: two of three walls shut per storey, 19 rooms, 48 doors, 36 sideways | one shut wall per storey, doors only up/down, no "surprise" extras: 7 rooms, 16 doors |
| All the lights came on while standing still | LIGHTS_ON_AFTER 60 s; on a star hunt the clock is hidden, so no warning | goal matches stay dark (they end by stars/light/knockouts); duels keep the visible 60 s clock |
| Gulp wins if nobody finds him | level 2 is a STAR HUNT: the rival won by catching 3 stars | expected rule; now a line "??? GOT A STAR! GET THE NEXT ONE" each time |
| Even more dark | NIGHT_DIM 0.14 | 0.08 |

Checks: npm test 2318 passed; npm run build ok; check-worlds 1000 good; check-lessons levels 1-10 (child 97%, still 0%) and 61-70 (child 87%, still 0%) in sim-*.txt. Pictures: before-after.jpg (top left old manor, top right new manor, bottom left darker, bottom right the stranger).
