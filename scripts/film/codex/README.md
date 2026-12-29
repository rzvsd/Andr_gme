# The films at the end of chapters 1 to 9

Painted by codex (branch `codex_videos`, commit c433b37), checked against the story plan and edited by us.
Chapters 1, 2, 5 and 9 are codex's files as they came. The edits, each made in place on codex's own pictures:

| Film | Edit | Why |
|---|---|---|
| 3 | the small tags 01, 02, 03 are off the lock | they stood beside the scratches, not on them |
| 4 | Glim's reflection is golden and friendly, the cracks are embers | Glim is never blue before level 59 |
| 6 | two new lines (Dot, Mochi) | the old ones repeated the talk after level 59 |
| 7 | the black paint is on the painting from the first picture | it appeared from nowhere in the second |
| 8 | the six relics in place of six gems; the lighthouse is dark, with one blue light | the relics are things we won; the lamp is out until level 100 |

To run: codex's files as /tmp/c3.mp4, c4, c6, c7, c8, Montserrat as /tmp/w/mont.ttf, the scripts in /tmp/w, then
`python3 e36.py`, `e4.py`, `e7.py`, `e8.py` (opencv, numpy, pillow), and `ffmpeg -crf 23` on the result.
