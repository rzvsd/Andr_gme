// The workshop (harness/design/hero-hall.md): a warm garage with tools on the wall and a lit turntable for the hero.
// paintWorkshop() is the part that stands still (ScreenBase.beginPlace); drawTurntable() turns with the hero.
// Coordinates are design px. The colours live here: they are paint, no UI part.
import { LIGHTS_OUT } from "../config/edition.js";
import { GRID, withAlpha } from "../theme/tokens.js";

const PAINT = Object.freeze({
  wall: ["#4a2413", "#8a4a22", "#c9742f"], plank: "#3a1a0d", light: "#ffe2a6", floor: ["#6b3a1c", "#2c150b"], tool: "#ffcf8a", dark: "#1e0e08",
  board: "#6e3a1d", steel: ["#f3f6fb", "#a9b4c6", "#5c677b"], yellow: "#ffc62e", ink: "#2a1a10",
  brush: "#2f9bff",
});
export const TABLE = Object.freeze({ x: 186, y: 288, rx: 132, ry: 23 });
const WALL_END = 268;

function gradient(g, stops) {
  stops.forEach((c, i) => g?.addColorStop(i / (stops.length - 1), c));
  return g;
}
const vertical = (ctx, y0, y1, stops) => gradient(ctx.createLinearGradient(0, y0, 0, y1), stops);
const radial = (ctx, x, y, r, stops) => gradient(ctx.createRadialGradient(x, y, 0, x, y, r), stops);

function box(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function oval(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function at(ctx, x, y, turn, paint) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  paint();
  ctx.restore();
}

// The tools on the wall, each drawn round its middle
const TOOLS = {
  wrench(ctx) {
    box(ctx, -5, -22, 10, 46, 5, PAINT.tool);
    for (const [y, k] of [[-28, 1], [28, -1]]) {
      oval(ctx, 0, y, 12, 12, PAINT.tool);
      box(ctx, -4.5, k > 0 ? y - 14 : y + 1, 9, 13, 2, PAINT.board);
    }
  },
  hammer(ctx) {
    box(ctx, -4, -14, 8, 54, 4, "#e08a45");
    box(ctx, -18, -26, 36, 15, 4, PAINT.tool);
  },
  saw(ctx) {
    ctx.beginPath();
    ctx.moveTo(-30, -9);
    ctx.lineTo(24, -3);
    ctx.lineTo(24, 9);
    for (let x = 24; x > -30; x -= 6) {
      ctx.lineTo(x - 3, 13);
      ctx.lineTo(x - 6, 8);
    }
    ctx.closePath();
    ctx.fillStyle = PAINT.tool;
    ctx.fill();
    box(ctx, -44, -11, 20, 22, 7, "#e08a45");
  },
  brush(ctx) {
    box(ctx, -3.5, -8, 7, 44, 3.5, "#e08a45");
    box(ctx, -9, -22, 18, 15, 3, PAINT.tool);
    box(ctx, -8, -34, 16, 14, [7, 7, 0, 0], PAINT.brush);
  },
};

export function paintWorkshop(ctx, v) {
  ctx.fillStyle = vertical(ctx, v.top, WALL_END, PAINT.wall);
  ctx.fillRect(v.left, v.top, v.width, WALL_END - v.top);
  for (let x = Math.floor(v.left / 58) * 58; x < v.right; x += 58) { // planks
    ctx.fillStyle = withAlpha(PAINT.plank, 0.34);
    ctx.fillRect(x, v.top, 2.5, WALL_END - v.top);
    ctx.fillStyle = withAlpha(PAINT.light, 0.06);
    ctx.fillRect(x + 2.5, v.top, 2, WALL_END - v.top);
  }
  // The board with the tools
  box(ctx, 40, 92, 292, 128, 12, PAINT.board);
  ctx.strokeStyle = withAlpha(PAINT.light, 0.3);
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let y = 104; y < 214; y += 14) for (let x = 54; x < 324; x += 14) oval(ctx, x, y, 1.3, 1.3, withAlpha(PAINT.dark, 0.45));
  at(ctx, 72, 154, 0.2, () => TOOLS.wrench(ctx));
  if (!LIGHTS_OUT) at(ctx, 298, 150, -0.12, () => TOOLS.hammer(ctx)); // LIGHTS OUT!: Glim floats there (WorkshopScene)
  at(ctx, 262, 194, -0.08, () => TOOLS.saw(ctx));
  at(ctx, 110, 150, -0.1, () => TOOLS.brush(ctx));
  // The floor: boards that run to the wall
  ctx.fillStyle = vertical(ctx, WALL_END, v.bottom, PAINT.floor);
  ctx.fillRect(v.left, WALL_END, v.width, v.bottom - WALL_END);
  ctx.strokeStyle = withAlpha(PAINT.dark, 0.5);
  ctx.lineWidth = 1.5;
  for (let i = -14; i <= 14; i += 1) {
    ctx.beginPath();
    ctx.moveTo(445 + i * 40, WALL_END);
    ctx.lineTo(445 + i * 40 * 1.9, v.bottom);
    ctx.stroke();
  }
  ctx.fillStyle = withAlpha(PAINT.dark, 0.55);
  ctx.fillRect(v.left, WALL_END - 5, v.width, 6);
  // The light over the turntable. It comes out under the top bar.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(TABLE.x - 34, v.top);
  ctx.lineTo(TABLE.x + 34, v.top);
  ctx.lineTo(TABLE.x + TABLE.rx + 24, TABLE.y + 10);
  ctx.lineTo(TABLE.x - TABLE.rx - 24, TABLE.y + 10);
  ctx.closePath();
  ctx.fillStyle = vertical(ctx, GRID.bandBottom, TABLE.y, [0, 0.46, 0.38, 0.28, 0.19, 0.12].map((a) => withAlpha(PAINT.light, a)));
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = radial(ctx, TABLE.x, 190, 230, [withAlpha(PAINT.light, 0.36), withAlpha(PAINT.light, 0)]);
  ctx.fillRect(v.left, v.top, TABLE.x + 240 - v.left, v.height);
  // The right half is calmer: the cards stand there
  ctx.fillStyle = gradient(ctx.createLinearGradient(318, 0, 440, 0), [withAlpha(PAINT.dark, 0), withAlpha(PAINT.dark, 0.5)]);
  ctx.fillRect(318, v.top, v.right - 318, v.height);
  // Dark under the top bar, so its words read over the lamp too
  const shade = [0.86, 0.8, 0.72, 0.5, 0].map((a) => withAlpha(PAINT.dark, a));
  ctx.fillStyle = vertical(ctx, v.top, GRID.top, shade);
  ctx.fillRect(v.left, v.top, v.width, GRID.top - v.top);
}

// The turntable: a steel disc with a warning edge; its marks go round with the hero.
export function drawTurntable(ctx, turn, tint) {
  const { x, y, rx, ry } = TABLE;
  oval(ctx, x, y + 22, rx + 14, ry + 6, withAlpha(PAINT.dark, 0.5));
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI);
  ctx.lineTo(x - rx, y + 14);
  ctx.ellipse(x, y + 14, rx, ry, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fillStyle = PAINT.ink;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = PAINT.yellow;
  const n = 26;
  for (let i = 0; i < n; i += 1) { // the stripes on the edge
    const a = (i / n) * Math.PI * 2 - turn;
    const b = a + Math.PI / n;
    if (Math.sin(a) < -0.05 && Math.sin(b) < -0.05) continue;
    const [x0, x1] = [x + Math.cos(a) * rx, x + Math.cos(b) * rx];
    const [y0, y1] = [y + Math.sin(a) * ry, y + Math.sin(b) * ry];
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x1 - 7, y1 + 15);
    ctx.lineTo(x0 - 7, y0 + 15);
    ctx.fill();
  }
  ctx.restore();
  oval(ctx, x, y, rx, ry, vertical(ctx, y - ry, y + ry, [PAINT.steel[2], PAINT.steel[1], PAINT.steel[0]]));
  oval(ctx, x, y, rx * 0.84, ry * 0.84, vertical(ctx, y - ry, y + ry, [PAINT.steel[1], PAINT.steel[0]]));
  for (let i = 0; i < 12; i += 1) {
    const a = (i * Math.PI) / 6 - turn;
    oval(ctx, x + Math.cos(a) * rx * 0.92, y + Math.sin(a) * ry * 0.92, 3.2, 1.5, i ? withAlpha(PAINT.ink, 0.6) : tint);
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = radial(ctx, 0, 0, rx * 0.8, [withAlpha(PAINT.ink, 0.5), withAlpha(PAINT.ink, 0)]); // the shadow of the hero
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}
