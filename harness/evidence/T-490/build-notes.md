# T-490 build notes: the game follows the ten-chapter story (chapters 1 and 2, the ladder)

Builder's notes, not a verifier's report. Branch `claude/project-thread-h2zcdh` (from `main_2` with PR 36). Not merged:
Razvan plays the private page first (https://claude.ai/artifact/4UHgj5sSjqUQ1okGouiWCN, sources in `page/`). Plan: the
story plan's "Aligning the game", Now, steps 1-12 (Claude Doc https://claude.ai/artifact/PaTjVK5nAwyyBzDicAguwH).

## Built
- Ten chapters of ten levels on 1-100, each on its world's map (`CHAPTER_MAPS`, chapter 8 a tour that starts on SUNKEN
  SHIP), one boss per chapter (no pairs before 111). After 100 the ladder is as before.
- Old challenge links: the levels they were made on stay readable (`PILOT_RULES`, `READ_RULES` in
  `src/config/levels.js`); a link carries its rules, so an old level 20 or 25 opens as it was.
- Dark Gulp (level 10): a black copy of Gulp with a blue grin; does what the player did half a second ago (jump, shot,
  step as in a mirror; `TRICKS.echo` in `src/tower/towerWorld.js`).
- Boo (level 20) and his copy: the copy has eyes and no smile, never shoots, goes in a flash or a hit and comes back
  beside Boo 6 s later; when Boo falls the round is won. Boo has two more hearts for it.
- Each boss says one line in the first round's intro; Glim's tip says how to beat its trick.
- Glim: Home (sleeps after a minute), the map, the Result, the match tips, clues at levels 5, 10, 15, 20.
- Hall by family (six rows), old champions with their story roles; STORY page by chapter with a Memory Album of glass
  shards; form meanings on the form screen.
- A 6 s film at the end of chapters 1 and 2, before the memory card and from the album (`StoryEndFilmScene`,
  `scripts/film/blender/endings.py`, sound `scripts/film/endings-sound.py`, files `public/film/chapter-1.mp4`, `-2.mp4`).
  Chapter 1: Gulp over a puddle of black glass, his reflection grins, he does not. Chapter 2: a dark bubble with a round
  window drifts out of Boo's broken jar, two small eyes open: "IS IT MORNING YET?" (drawn by the game).
- CAKE TOWN (chapter 3): levels 21 and 23 are a light race and a star hunt in the story (`STORY_MAP_GOALS`): standing and
  hopping won their duels whatever the hearts.

## Checks run
- Lazy play (`scripts/check-lessons.mjs`): levels 21-100 after the reorder pass; level 10: still 0/6, bouncer 2/6,
  child 6/6; level 20: still 1/6, bouncer 2/6, child 6/6 (a hero with nothing upgraded: child 3/6); levels 21-30: still
  and bouncer 0/3 everywhere, child 2/3 to 3/3.
- Private page: every jump-in button opened its scene with no error (Chromium, 844x390).
- Render times on 4 cores (for the next films): 1280x592, 8 samples, about 5-6 s a picture for the furry Gulp film, so
  a 6 s film is about 15 minutes. Two renders at once are much slower than one after the other.

## Not done
- Real phone, Safari, Firefox; the films' sound heard by a person.
- World looks after a boss (TOWER clock lit, ICE PEAK feathers drifting up on map and Home), the Voids and Dreamers
  secrets, the seventh "?" pod, Boo as a friend in the champions wing.
- Levels 1-20 and 101-110 were not simulated again apart from 10 and 20.
