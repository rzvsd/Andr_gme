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

## 2026-12-27, evening: a seventh light in the film, and the film in the intro slot

Owner, 2026-12-27 21:28 (to the coordinator's question whether to add a seventh light to the film): "yes, you decide where".

**The film (second cut, 47.2 s)**
- A small cold blue light above the lighthouse, in the empty place of the ring of worlds (`SEVENTH` in
  `src/film/story.js`): faint in the first picture, still on when the six go dark. No caption, no sound. It has the
  colour of the smile under the title and it breathes.
- Found while checking it: by night the pale ice world still looked lit after it had gone out. A world that is out is
  now dimmed as well.
- Recorded again (1416 pictures; the blackout a second time after the ice fix, 108 pictures, set in by picture number).
  24 stills of the result looked at.

**In the game** (`story_intro`, same name and same payload as before: nothing changes for the joining step)
- `public/film/lights-out-intro.mp4`: 1280x592, H.264 High with AAC, 3,311,864 bytes (dist was 9.4 MB, is 13 MB).
  Made with `scripts/film/intro-game.sh`. To put another cut in: replace this file; only when the timing changed,
  also `FILM.stills` in `src/theme/storyTokens.js`.
- `src/ui/storyFilm.js` plays it into the game's canvas; `StoryIntroScene` draws SKIP over it. It starts with the
  first frame of the scene and ends the scene at its end. Every visit opens it anew, so it can be seen again.
- Sound: where a browser starts a film by itself only without sound, it starts so and TAP FOR SOUND shows; the first
  touch or key turns the sound on. It follows the game's sound and music switches and volumes. The game's own music
  is stopped while the film plays (`game.musicManager.stop()`); the next place starts it again.
- The app in the background: the film waits, sound and all.
- REDUCE FLASHING: the film shows as 16 of its own pictures, each held and faded into the next over 0.7 s, never
  less than 1.5 s apart; what lies between them (the flash of the crack, the bite, the shots, the shake) is never
  drawn. The sound plays on. Brightest still: the lamp before the bite (19 % of the picture near white, no white frame).
- The film cannot play (no H.264, the file missing or broken), or shows no picture within 5 s: the drawn 12 s intro
  plays instead, from its start, as before. A film that breaks or stands still for 6 s after it began ends the intro.

**Checks**
- `npx vitest run`: 68 files, 2233 tests pass (24 new in `tests/storyFilm.test.js`; two of them were broken on purpose
  once, to see them fail: the calm version drawing the running film, and the watchdog taken out).
- `npm run build`: passes; `dist/film/lights-out-intro.mp4` is in it.
- Design lint on the story screen files and `storyFilm.js`: 0 findings.
- Chromium at 844x390 on `story-lab.html?scene=intro`, no console errors in any run:
  the whole film with sound to its end, then the next place by itself (47.2 s); the usual browser rule: starts without
  sound, TAP FOR SOUND, one touch and the sound is on; page to the background: paused, back: plays on; SKIP: the next
  place at once; opened again: plays from its start; reduced motion: stills, two pictures 0.9 s apart are the same
  file, and during the crack and the bite a calm still shows; file refused: the drawn intro at once; file that never
  comes: black with SKIP, the drawn intro after 5 s.
- A production build with a relative base, served from a sub-folder (as the web page's /play/ is): the film is found
  and plays.
- Not checked: a real phone (the Android WebView), Safari, Firefox. Nobody has listened to the sound.

**For the joining step**: `src/main.js` needs nothing new. On this branch the scene is not registered in the game yet
(that is the joining step's), so `npm run build` here ships the film file but not the scene.

## 2026-12-28: the film is "The smile in the glass"

The painted 47-second film is replaced by a new one: 65.6 s, one camera move without a cut, characters that act. Story
and rules: `harness/design/lights-out-film.md`; what a fresh judge said and what was fixed: `lights-out-film-review.md`
beside it; how it is made: `scripts/film/blender/README.md`. The owner saw the rough whole film and said "Amazing merge
and install" (00:34 local), then changed Gulp's line to "I only wanted to help." (01:15 local).

**In the game**: `public/film/lights-out-intro.mp4` (1280x592, 24 pictures a second, 6.1 MB), `FILM.stills` for its
timing, and Gulp's line in the drawn stand-in intro (`src/ui/storyWords.js`). Nothing else.

**Checks**
- All 1410 pictures of the final recording, compared one with the next: none missing, no cut; large changes of light only
  where the lamp dies (30.7 s) and where the two shots meet (46.7 s).
- `npx vitest run`: 71 files, 2291 of 2292 pass. The one that failed, in `tests/storyEdition.test.js`, has nothing to do
  with the film: it depends on the goals of the day, so it passed on 27 and 29 December and failed on 26, 28 and 30 December and on
  1 and 2 January. It now runs on one fixed day; it passes on six of the days tried.
- New `tests/introFilmClock.test.js`: pictures, words and sound share one clock; at most three changes of light a second;
  every caption stays long enough to read.
- `npm run build` passes. The built game in Chromium at 844x390, a new player, no console errors: PLAY starts the film, it
  runs to its end and level 1 starts by itself; SKIP goes to level 1 at once; REDUCE FLASHING shows still pictures; with
  the film file refused the drawn intro plays, with the new line.
- Loudness -16.3 LUFS. The sound is checked by numbers only; the owner's ears decide. Not checked: a real phone, Safari, Firefox.
