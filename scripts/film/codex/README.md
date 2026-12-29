# The films at the end of the chapters

Chapters 1 to 9 are painted by codex (branch `codex_videos`, commit c433b37), checked twice against the story plan and the game's own
heroes, and edited by us in place, on codex's own pictures. The two endings (chapter 10 and the true ending) are ours: the same painted
heroes and places, the same camera, words and sound, put together from codex's films and the hero sheets in `docs/lights-out/art/`.

| Film | Edit | Why |
|---|---|---|
| 1, 6, 7, 8, 9 | Dot is the blue planet with green land; codex's leaf stays | codex painted a green ball, the game has a planet |
| 1 | the lamp room is dark | the lamp still burned during the blackout |
| 2 | Nap: "This dream comes from inside the lighthouse!" | the old line did not say where the dream leads |
| 3 | the small tags 01, 02, 03 are off the lock | they stood beside the scratches, not on them |
| 4 | Glim's reflection is golden and friendly, the cracks are embers; Ruby: "The same beat! Where do you come from, Glim?" | Glim is never blue before level 59; the old line was a riddle |
| 6 | Mochi's cap is red; two new lines (Dot, Mochi) | as in the game; the old lines repeated the talk after level 59 |
| 7 | King Eclipse burns like an eclipse; the painting shows the six families, with Zip and Ray; the black paint is there from the first picture; Hush under the paint is the dark one | he looked like Gulp; two Sprouts, no Bolts, no Royals |
| 8 | the six relics in place of six gems; the lighthouse is dark, with one blue light; "That key opens the lighthouse. Don't use it." | the relics are things we won; the lamp is out until level 100 |
| 10, 11 | new | codex did not make them |

Left as codex painted them: chapter 5, Boo (lilac) and Maw (blue). 

Hush is the game's dark Hush in every film (Razvan's choice, 2026-12-29): night blue, two wisps, a blue smile, a gold spark in the chest.
`hushd.py` paints him from the form in `src/hero/dots/lightsout/hush1.js`, `lens.py` puts him in the magnifying glass of chapter 7 where codex
had a blue star. The dark shape at the end of chapter 9 is Glim.

`run.sh` makes everything again and says what it needs. `python3 f10.py look 0,3 60,115` and `python3 f11.py look 5:60 7:120,150` write
single pictures of the endings to `z1.png`. `BLUE=0 python3 build.py 1` keeps codex's green Dot. `fr/`: codex's pictures that the
heroes and places are cut from.
