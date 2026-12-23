# Hero mockups

Ten proposals for one new main hero: eight animals and foods, one of a kind (`gum`, a chewing gum with a new shoe
on its head every day) and one that each player builds (`dot`, a tiny planet with a world on its head).
Razvan picks one; the winner is then branched into the game's cast.
Nothing here is part of the game: the game's characters live in `src/hero/`.

| Look at them | Command |
|---|---|
| The page | `node dev/heroes/bake.mjs --out dev/heroes/baked`, then `npm run dev` and open `/dev/heroes/` |
| Check sheets (PNG) | `node dev/heroes/shoot.mjs --out <dir> --views line,acts` or `--hero shark --views turn,big`; the gum also has `shoes`, the planet has `worlds` |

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

Used by the gum only:

| Field | What it says |
|---|---|
| `days` | The names of the shoes, Monday first. The page then changes the shoe by itself and shows a "Next day" button. |
| `only: n` on a part | Parts that take turns in one place. The bones `shoe0` to `shoe6` show one of them; `s.shoe` says which. |
| act `swap` | A new day: the old shoe is pulled off, the next one lands. |
| `hard` | Above this height the mesh rides on the body and hardly squashes. |
| `ownWin` | The hero has its own winning move, without the shared hops. |
| `s.flat` | How flat the body may go (0.55 when nothing is set). |

Used by the planet only:

| Field | What it says |
|---|---|
| `things` | The names of what a player can put on it. Every thing is in the mesh once, at the top; the bones `put0` to `put8` carry each one to its place and size, `sway0` to `sway8` let it wobble. |
| `worlds` | Ready worlds: `who`, `pal` (three colours) and for each thing `null` or `{ size: 1 to 3, n: place on the planet }`. `s.world` says which one a body shows. A world is small data, so it fits in a link. |
| `colours` | The colour sets a player can choose from. |
| `pal: n` on a part, a paint mark or `lidPal` on the eyes | The colour comes from the body at draw time (`s.pal`, three colours here), so it can change without a new mesh. |
| `stand`, `orbit` | Where a thing points at a place (it leans a little towards upright; `level: true` stays level) and where the moon is. The page uses them to find the thing under a finger. |

On the page a finger drags a thing over the planet (`toPlanet` in `page.js` turns the screen point into a place) and a tap makes it one size bigger.

