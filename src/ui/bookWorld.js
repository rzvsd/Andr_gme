// The room of the Star Book: a bookcase in the evening light of the Star Road. paintBook() is the wall that stands still
// (ScreenBase.beginPlace); shelfBay() is one shelf, the wall over its board and the board, painted once per screen size and
// drawn where the page scrolls it to. Coordinates are design px; the paint is BOOK_LOOK.
import { BOOK_LOOK, GRID } from "../theme/tokens.js";
import { sprite, vertical } from "./sprites.js";
import { star } from "./uiKit.js";

const CROWN = 7; // the board under the top bar
const DROP = 26; // how far the shade of a board falls

function radial(c, x, y, r, colors) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  colors.forEach((color, i) => g?.addColorStop(i / (colors.length - 1), color));
  return g;
}

// The shade of a board on the wall under it.
function shade(c, x, y, width) {
  c.fillStyle = vertical(c, y, y + DROP, BOOK_LOOK.shade);
  c.fillRect(x, y, width, DROP);
}
// A board from the side: light on its edge, darker to its foot.
function board(c, x, y, width, height) {
  c.fillStyle = vertical(c, y, y + height, BOOK_LOOK.board);
  c.fillRect(x, y, width, height);
  c.fillStyle = vertical(c, y, y + height, BOOK_LOOK.boardTurn);
  c.fillRect(x, y, width, height);
  c.fillStyle = BOOK_LOOK.boardEdge;
  c.fillRect(x, y, width, 1.6);
}

export function paintBook(c, v) {
  c.fillStyle = vertical(c, v.top, v.bottom, BOOK_LOOK.wall);
  c.fillRect(v.left, v.top, v.width, v.height);
  c.fillStyle = radial(c, v.left + v.width / 2, v.bottom * 0.62, v.width * 0.5, BOOK_LOOK.light);
  c.fillRect(v.left, v.top, v.width, v.height);
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 40; i += 1) star(c, v.left + next() * v.width, GRID.bandBottom + 14 + next() * (v.bottom - GRID.bandBottom), 1.6 + next() * 3.4, BOOK_LOOK.paper[Math.floor(next() * BOOK_LOOK.paper.length)]); // the paper of the wall
  c.fillStyle = vertical(c, v.top, GRID.bandBottom, BOOK_LOOK.bar); // quiet behind the bar
  c.fillRect(v.left, v.top, v.width, GRID.bandBottom - v.top);
}

// The board under the bar: the shelves scroll away behind it.
export function crown(cache, px, width) {
  return sprite(cache, `crown:${width}`, px, width, CROWN + DROP, 0, (c) => {
    shade(c, 0, CROWN, width);
    board(c, 0, 0, width, CROWN);
  });
}

// One shelf: height is from the top of its cards to the top of the next ones, foot the y its cards stand on.
export function shelfBay(cache, px, width, height, foot) {
  return sprite(cache, `bay:${width}x${height}`, px, width, height, 0, (c) => {
    c.fillStyle = radial(c, width / 2, foot * 0.55, width * 0.55, BOOK_LOOK.shelfLight);
    c.fillRect(0, 0, width, foot);
    c.fillStyle = vertical(c, foot - 40, foot, BOOK_LOOK.corner); // the corner of wall and board
    c.fillRect(0, foot - 40, width, 40);
    shade(c, 0, 0, width); // of the board over it
    board(c, 0, foot, width, height - foot);
  });
}
