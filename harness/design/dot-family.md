# Design brief: the Dot family (Blind Duel)

Owner, 2026-12-22, after ten mockups: "Ok love it. Dot it is. Now for the rest of characters = DOT family. How many? Also
as users progress they can give new weapons. Best weapons. New enhancements. New design somehow. You are free to make it
production ready." Task T-340. It replaces the Lantern Folk (owner: "nothing is understandable from their design").

## The family: eight, all from the same sky
One idea names all of them: things that fell out of the sky. Each one is known by its outline alone.

| Hero | Is | Known by | Earned |
|---|---|---|---|
| Dot | a small planet | a house and a tree on its head | from the start |
| Clunk | a meteor | a square, heavy, cross rock | from the start |
| Zip | a comet | a loose icy tail | the first win |
| Hoop | a ringed planet | the ring that swings | 40 stars |
| Nap | the moon | a crescent with a nightcap | a secret of DEPOT |
| Nova | a star | five points, no arms apart from them | 80 stars |
| Ray | the sun | spikes and sunglasses | wins with three heroes |
| Gulp | a black hole | two rings round a dark ball, sharp teeth | three Daily Duels won |

Why eight: the game, the locker grid and the save had eight places, so nobody loses a hero. Old saves change one for one
(`src/hero/roster.js`), and old challenge links open with the matching hero.

## What a player builds (the "come back" part)
| Part | What | How it opens |
|---|---|---|
| Toys | nine: tree, house, mushroom, moon, beacon, windmill, rocket, volcano, UFO. Put anywhere on the top half, each once | three from the start, the others on the Star Road, where the caps were |
| Growing | each toy has three sizes. A world has a number of growth steps to spend | two from the start, one more for each champion (level 10, 20, 30 ...) and each bot rank |
| Colours | the hero's own and six planets | Star Road, where the paints were |
| Designs | the hero's own and six patterns | champions 1, 2, 3, 5, 7 and 10 |
| Night lights | windows and lamps shine in the dark | ten wins with that hero |

Every hero has its own world. Nothing is ever lost, sold or timed. Looks never touch the hit box, the speed or a shot.
The world on a robot's head tells its strength: a rookie has one tree, a champion a full world and the design it gives away.

## Weapons
Which weapon comes at which level is the level ladder (`level-ladder.md`). Here: one toy-like model for each of the twelve
weapons, the same in the hand, on the floor and in the colour of its shots.

## How it is made
- Shapes are signed distance fields (`dots/sdf.js`, one file per hero in `dots/family/`), baked to meshes at build time by
  `scripts/bake-dots.mjs` into `dots/bake/` in two sizes: big for the menus, small for the match.
- One shader per hero paints ground, face, design and lamps (`dots/paint.js`). The face is painted, so it costs no geometry.
- The squash, the springs and the walk are bones in the shader (`dots/motion.js`).
- The match keeps its rules: a hero in the dark is a hidden hero, the team rim stays red and blue.
- Shaders are built beside the game loop, one hero after the other from the menu on. Until then the hero is not drawn.

## Changed on the way
| Before | Now | Why |
|---|---|---|
| A card shelf per living or found "kin" | ROCKY and SHINY, four each | eight heroes need two shelves, not nine kinds |
| LANTERN BOOK, CREATURES, CAPS, GLOW-UP | STAR BOOK, HEROES, TOYS, NIGHT LIGHTS | the words say what it is |
| Win dance 2.3 s | 1.6 s | the next round cut it off |
