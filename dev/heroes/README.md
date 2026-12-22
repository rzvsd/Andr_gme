# Hero mockups

Eight proposals for one new main hero. Razvan picks one; the winner is then branched into the game's cast.
Nothing here is part of the game: the game's characters live in `src/hero/`.

| Look at them | Command |
|---|---|
| The page | `node dev/heroes/bake.mjs --out dev/heroes/baked`, then `npm run dev` and open `/dev/heroes/` |
| Check sheets (PNG) | `node dev/heroes/shoot.mjs --out <dir> --views line,acts` or `--hero shark --views turn,big` |

`baked/` holds the finished meshes. It is made by `bake.mjs` and is not in git.

## A hero is one file in `chars/`

Units: feet on y = 0, about 1.9 tall, looks along +z. x < 0 is the side that holds the blaster.

| Field | What it says |
|---|---|
| `parts` | Solid shapes from `sdf.js`, each with a colour and, if it moves alone, a `bone`. `color2` + `fade` blend from low to high. |
| `bones` | `pivot` and `tip`. `limb: true` follows the pose; without it the bone is a soft spring (`k`, `c`, `loose`, `sway`). |
| `paint` | Marks painted on parts: `oval`, `line` or `glsl`. Mirrored left and right unless `mirror: false`; on the front only unless `front: false`. |
| `eyes`, `mouth` | The face. `lids` + `slant` give the temper, `odd` makes the eyes unequal, `rest` keeps the mouth open. |
| `feel` | How soft and heavy the body is. Lower `k` and `c` wobble more. |
| `gait` | `walk`, `hop` or `float`. |
| `hand` | Where the shared toy blaster sits. |
| `pose` | Optional moves of its own, for example the ghost that melts when it is knocked out. |

The moves (jump, shoot, hit, out, win, poke) are shared and live in `rig.js`.
