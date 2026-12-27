# T-486..T-488 report: story screens (step 1C of the LIGHTS OUT pilot)

Owner approved the pilot plan 2026-12-27 (Claude Doc JPHK1yh2GksjZtpz7P3DV7) and typed /harness:swarm. Thread C.
Branch `claude/project-thread-ztd9y6`, from `main_2` plus thread B's looks (`claude/project-thread-1p06sq`, merged
read-only so the screens can draw forms 1 and 4). Hooks for the joining step: `../T-488/report.md`.

## What was built
- **T-486 intro**: 12 s, four beats (lighthouse with six family windows and a hairline crack; violet hand, crunch,
  black; Gulp's odd eyes, "GULP!" / "It was already broken!"; the chipped grin draws itself and flies to where SHOOT
  stands). Captions always on. SKIP, Enter, Space, Escape and Android Back skip; it ends by itself at 12 s. REDUCE
  FLASHING: four still cards that cross-fade, no flash, no shake, no flight. One soft white frame at the crunch
  otherwise (max alpha 0.55, under 300 ms, one light change). Replayable: it keeps nothing.
- **T-487 memory cards** at 10 (bite mark in the clock, Gulp joins) and 20 (the lens was already cracked, Nap joins,
  a shadow with two eyes at the edge: first hint of Hush). Card rises and turns, light runs over its picture, the
  hero's line, then the ribbon; CONTINUE (and Back) go on. **Line after each win**: 20 lines, `drawStoryLine()` for
  the result screen.
- **T-488 form screen**: BABY and COSMIC side by side with the real hero rigs; form 4 dark behind a lock with both
  counters until 8 story wins AND a champion; the player chooses, the hero cheers; NOT SAVED when the phone refuses.

## Checks
- `npm test`: 66 files, all pass (30 new in `tests/storyScreens.test.js`). Round 1 review (`../T-488/review.md`): revise; fixed in round 2 (card hero fades by heroFade, REDUCE intro cross-fades over the beat before, the form screen trusts only what it reads back and survives a failing story logic, locked key does not vibrate, hooks 10-13).
- `npm run build`: passes.
- Design lint on the four new screen files: 0 findings.
- Looked at in Chromium at 844x390, 800x360 and 891x411 (pictures in T-486, T-487, T-488).

## 2026-12-27, later: the intro as a film (owner's storyboard, painted look)

The owner found the 12 s drawn intro not good enough, then answered the 3D storyboard with a storyboard of his own
(nine paintings, nine lines) and "+ your ideas". The film is now made from those paintings.

- Film: `src/film/story.js` (ten shots, 47.2 s), `plates.js` (a painting with depth under a moving camera, light
  spots, night, dust), `score.js` (music and sounds), pictures in `src/film/plates/`. Dev page `film-lab.html`
  (not in the build: `npm run build` puts none of the film's pictures in `dist/`).
- Made with: `node scripts/film/intro-record.cjs out.mp4` (1416 pictures, 1688x780, 30 a second),
  `node scripts/film/intro-sound.cjs out.wav`, then ffmpeg (H.264 crf 22, AAC, loudness -16 LUFS): 16.6 MB.
- Checked: 24 stills taken from the finished file, one or more per shot, looked at; every sound's start measured in
  the WAV and compared with its picture (knocks 14.76 / 15.26 / 15.76 s, crack 16.36, bite 20.76, six lights
  22.25 to 24.05, shots 30.50 / 31.36 / 32.20, switch 41.66 and 45.70): all within 0.01 s.
  `npx vitest run`: 2209 passed. `npm run build`: passed.
- Light: never more than three changes of light in a second (duel shots 0.85 s apart, the title catches once).
- Not done: the film is not in the game yet (the `story_intro` scene still shows the 12 s version); no softer
  version for REDUCE FLASHING yet; nobody has listened to the sound (it was balanced by numbers only).
- Known difference: Gulp and Nap are furry in the film, as painted; in the game they are smooth.
