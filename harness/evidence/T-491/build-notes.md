# T-491 build notes: chapters 3 and 4

Builder's notes (report.md is the verifier's).

## What changed
- Rivals and bosses (src/story/foes.js): Bite (bite1, Gulp's rig) on 21-29, Maw (mawking, trick "swallow") at 30,
  Clunk as an Ember (clunk1) on 31-39, Ruby (ruby, Clunk's rig, trick "stone") at 40. Old links (PILOT_RULES) keep
  the rivals they were sent with (foesOf gets `story`).
- Looks (src/hero/dots/lightsout/): bite1, mawking, clunk1, clunk4, ruby; embers.js holds the stone and cracks of the
  Embers. Meshes baked with `node scripts/bake-dots.mjs <id>`.
- Clunk joins when level 40 is won (hero/roster.js JOINS), forms 1 and 4.
- Tricks (tower/towerWorld.js TRICKS, lamps.js putOut): Maw's mouth is open 2.6 s (shots that hit are eaten, up to 3),
  then he chews 2.2 s (hits count) and spits what he ate back. Ruby in the dark: only every second hit counts (the
  other chips); while a lamp burns (or the lights are on) every hit counts and she is slower; every 5 s she blows all
  lamps out. A POWER and a SNARE always count.
- Story bosses 30 and 40 never wait for upgrades and lose a heart per loss, like 10 and 20 (TOLD_LEVELS).
- Words: clue lines 21-40, memory cards 30 (the Brass Latch, Maw speaks) and 40 (the Ember Heart, Clunk joins), boss
  lines and Glim tips, Glim clues at 30 and 35, film captions (MAW "THAT WASN'T A BITE.", RUBY "IT'S ALIVE.").
- Story page: two chapters a page with tabs 1-2 / 3-4; four heroes in the row.
- Films: endings.py latch (chapter 3) and heart (chapter 4), sound endings-sound.py latch|heart.

## Checks
- Sims (`GAME=lights-out npx vite-node scripts/check-lessons.mjs -- levels 21 39 3`): still 0%, bouncer 4%, child 91%.
  Level 30: still 0/6, bouncer 0/6, child 3/7. Level 40: still 0/6, bouncer 3/6, child 3/6 (Ruby 5 hearts).
- Note: thread "Fix what the kids found" changes the controls, doors, darkness and goal matches (no lights at 60 s):
  run the sims of 21-40 again after both are merged.

## After the merge of PR 38 (kids' test fixes)
- Full suite: 74 files, 2,330 tests pass.
- Levels 21-40, 4 seeds: still 0%, bouncer 5%, child 91%. Level 30, 12 seeds: still 0, bouncer 0, child 7. Level 40,
  12 seeds: still 0, bouncer 5, child 6.
- Film 4: Ruby rebuilt (rough stone, molten round face with a brow). Film 3: Maw moved down, SKIP hid his eyes.
- Story page: the count is shorter and smaller, clear of the page tabs. Clunk's quote fits its bubble.
- Not checked: a real phone, Safari, Firefox, the films' sound by ear.
