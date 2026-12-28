# The intro film: how it is made

"The smile in the glass" (story and rules: `harness/design/lights-out-film.md`). One continuous camera move, 65.6
seconds, 24 pictures a second. Nothing here is in the game build; the game only gets the finished video
(`public/film/lights-out-intro.mp4`, played by `src/ui/storyFilm.js`).

| Part | Where |
|---|---|
| Who does what, when; the camera's way | `blender/story.py` (worlds, the dark, the shard, that night), `blender/film.py` (the lamp room) |
| Gulp, fur, faces, the finished look of a picture | `blender/kit.py` |
| The other five heroes, the shard, the shots | `blender/heroes.py` |
| Lamp room; tower, island, worlds, beam | `blender/room.py`; `blender/world.py` |
| Captions, CRUNCH, the cracked screen, the title | `src/film/smile.js` |
| Music and sounds | `src/film/score.js` |

All of them use the same clock: seconds of the film. `T` in `src/film/smile.js` names the moments; the numbers in
`story.py` and `film.py` must agree with it (`tests/introFilmClock.test.js` checks that).

## Steps
1. Blender as a Python module (Python 3.13, no window needed): `python3.13 -m venv v && v/bin/pip install bpy pillow`.
2. The pictures: `v/bin/python scripts/film/blender/make.py out 1280 592 8 0 58.75 24`
   (folder, width, height, samples, from second, to second, pictures a second). It leaves out pictures that are
   already there: to redo a moment, delete its pictures and run it again. The whole film takes about 3 to 4 hours on 4
   cores. Two runs side by side are a little faster, but only over different seconds: both would write the same files.
   A rough one, `640 296 6`, takes about 45 minutes. All pictures on one sheet:
   `v/bin/python scripts/film/blender/sheet.py out 6 24 sheet.jpg`.
3. Words, title, cracked screen, video, with the dev server running: `node scripts/film/intro-record.cjs out film.mp4`.
4. Sound: `node scripts/film/intro-sound.cjs film.wav`.
5. Into the game: `sh scripts/film/intro-game.sh film.mp4 film.wav`. When the timing changed: `FILM.stills` in
   `src/theme/storyTokens.js` (the calm version).
