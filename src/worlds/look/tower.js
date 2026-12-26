// TOWER: the night shift. A tall office house whose walls are windows: behind them a big city with a fat moon. Every floor
// is a room of its own: lobby, office, kitchen, play room, computers, the boss.

import { darker, dot, fade, lighter, line, oval, poly, puff, rect, shape, vertical, wave } from "../paint.js";
import { decorSpots, paintGround, paintLadders, paintLips } from "./common.js";
import { things } from "./things.js";

const C = { gold: "#ffc85a", steel: "#5d6f9c", dark: "#141a36", paper: "#f4f1e4", leaf: "#4fae7a", wood: "#a9714c" };
// wall (from the top down), stripe, warm: the colour of its lamps
const ROOMS = [
  { wall: ["#c46f5a", "#8f4650"], stripe: "#f0b483", warm: "#ffd08a", fill: lobby },
  { wall: ["#4f7fc4", "#355794"], stripe: "#a9d0ff", warm: "#cfe6ff", fill: office },
  { wall: ["#3f9a8c", "#286a6c"], stripe: "#ffe08a", warm: "#ffe6a8", fill: kitchen },
  { wall: ["#8a5cc0", "#5b3c94"], stripe: "#ffb0e0", warm: "#ffc4ec", fill: playRoom },
  { wall: ["#2f5f86", "#213f66"], stripe: "#6ff0d8", warm: "#9ffff0", fill: computers },
  { wall: ["#a8485a", "#6f2f48"], stripe: "#ffce7a", warm: "#ffdca0", fill: boss },
];
const roomAt = (levelNo) => ROOMS[levelNo % ROOMS.length];
const SLAB = 0.42;
const BAY = 8;

// The bays of a floor: from wall to wall, windows and closed walls by turns. { x0, x1, open, at }
function bays(map, levelNo) {
  const n = Math.round((map.half * 2) / BAY), w = (map.half * 2) / n;
  return Array.from({ length: n }, (_, i) => ({ x0: -map.half + i * w, x1: -map.half + (i + 1) * w, open: (i + levelNo) % 2 === 0, at: i }));
}

// ---------- furniture: (g, x, y, d). It stands on y. ----------
function plant(g, x, y, s = 1) {
  poly(g, [[x - 0.34 * s, y + 0.6 * s], [x + 0.34 * s, y + 0.6 * s], [x + 0.25 * s, y], [x - 0.25 * s, y]], "#e8a25c");
  rect(g, x - 0.38 * s, x + 0.38 * s, y + 0.52 * s, y + 0.68 * s, "#ffc07a", 0.04);
  for (const [a, l] of [[-1.0, 1.1], [-0.55, 1.5], [-0.1, 1.75], [0.35, 1.6], [0.8, 1.25]]) {
    const tx = x + Math.sin(a) * l * s, ty = y + (0.6 + Math.cos(a) * l) * s, nx = Math.cos(a) * 0.22 * s, ny = -Math.sin(a) * 0.22 * s;
    shape(g, [[x, y + 0.6 * s], [(x + tx) / 2 + nx, (y + 0.6 * s + ty) / 2 + ny], [tx, ty], [(x + tx) / 2 - nx, (y + 0.6 * s + ty) / 2 - ny]], a < 0 ? "#3f9468" : "#62c78c");
  }
}
function screen(g, x, y, w, h, color, kind = 0) {
  rect(g, x - w / 2 - 0.08, x + w / 2 + 0.08, y - 0.08, y + h + 0.08, "#1b2142", 0.08);
  rect(g, x - w / 2, x + w / 2, y, y + h, color, 0.04);
  const ink = fade("#ffffff", 0.75);
  if (kind === 0) line(g, [[x - w * 0.36, y + h * 0.3], [x - w * 0.12, y + h * 0.6], [x + w * 0.1, y + h * 0.42], [x + w * 0.36, y + h * 0.76]], 0.06, ink);
  else if (kind === 1) for (let i = 0; i < 3; i += 1) rect(g, x - w * 0.36, x - w * 0.36 + w * [0.6, 0.4, 0.7][i], y + h * (0.2 + i * 0.25), y + h * (0.2 + i * 0.25) + 0.06, ink);
  else for (let i = 0; i < 4; i += 1) rect(g, x - w * 0.36 + i * w * 0.2, x - w * 0.26 + i * w * 0.2, y + h * 0.18, y + h * (0.35 + [0.1, 0.35, 0.22, 0.48][i]), ink);
}
function desk(g, x, y, d, color = C.wood) {
  rect(g, x - 1.15, x + 1.15, y + 0.72, y + 0.88, color, 0.05);
  line(g, [[x - 1.1, y + 0.87], [x + 1.1, y + 0.87]], 0.04, lighter(color, 0.5));
  for (const s of [-1, 1]) rect(g, x + s * 0.95 - 0.07, x + s * 0.95 + 0.07, y, y + 0.72, darker(color, 0.3));
  rect(g, x + 0.45, x + 1.02, y + 0.2, y + 0.72, darker(color, 0.15), 0.04);
  rect(g, x - 0.33, x - 0.21, y + 0.86, y + 1.05, "#1b2142");
  screen(g, x - 0.27, y + 1.08, 0.86, 0.56, d.pick(["#57d0ff", "#ffb86a", "#8ff0a8"]), d.int(0, 2));
}
function chair(g, x, y, s, color = "#e2584e") {
  rect(g, x - 0.34, x + 0.34, y + 0.46, y + 0.6, color, 0.06);
  rect(g, x + s * 0.3 - 0.07, x + s * 0.3 + 0.07, y + 0.5, y + 1.24, color, 0.06);
  line(g, [[x, y + 0.46], [x, y + 0.14]], 0.09, "#2a3050");
  line(g, [[x - 0.3, y + 0.08], [x, y + 0.16], [x + 0.3, y + 0.08]], 0.09, "#2a3050");
}
function shelf(g, x, y, d, w = 2.3, h = 2.7) {
  rect(g, x - w / 2, x + w / 2, y, y + h, "#6a4038", 0.06);
  for (let r = 0; r < 3; r += 1) {
    const y0 = y + 0.14 + r * ((h - 0.2) / 3);
    rect(g, x - w / 2 + 0.1, x + w / 2 - 0.1, y0, y0 + 0.72, "#33202c");
    for (let q = x - w / 2 + 0.14; q < x + w / 2 - 0.25;) {
      const b = 0.12 + d.next() * 0.13;
      if (d.chance(0.85)) rect(g, q, q + b, y0, y0 + 0.36 + d.next() * 0.28, d.pick(["#f0705e", "#ffc85a", "#5ac0b8", "#7f8ff0", "#f4f1e4"]), 0.02);
      q += b + 0.03;
    }
  }
}
function lift(g, x, y, no) {
  rect(g, x - 1.5, x + 1.5, y, y + 3.35, "#262e58", 0.1);
  for (const s of [-1, 1]) {
    rect(g, x + (s < 0 ? -1.28 : 0.03), x + (s < 0 ? -0.03 : 1.28), y, y + 2.75, vertical(g, y, y + 2.75, ["#dfe6f7", "#9fb0d6", "#7688b8"]));
    line(g, [[x + s * 0.4, y + 0.3], [x + s * 0.9, y + 2.4]], 0.1, fade("#ffffff", 0.4));
  }
  line(g, [[x, y], [x, y + 2.75]], 0.05, C.dark);
  rect(g, x - 0.55, x + 0.55, y + 2.86, y + 3.28, "#10142c", 0.06);
  numeral(g, no, x, y + 3.07, 0.28, C.gold);
}
// A number of seven bars.
const BARS = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
function numeral(g, n, x, y, h, color) {
  const w = h * 0.52, at = { a: [[-w, h], [w, h]], b: [[w, h], [w, 0]], c: [[w, 0], [w, -h]], d: [[-w, -h], [w, -h]], e: [[-w, 0], [-w, -h]], f: [[-w, h], [-w, 0]], g: [[-w, 0], [w, 0]] };
  [...String(n)].forEach((ch, i, all) => {
    const dx = x + (i - (all.length - 1) / 2) * h * 1.6;
    for (const b of BARS[ch]) line(g, at[b].map(([px, py]) => [dx + px * 0.9, y + py * 0.55]), h * 0.24, color);
  });
}
function poster(g, x, y, d) {
  const hue = d.pick(["#ff7a5c", "#ffc85a", "#5ac0b8", "#b07af0"]);
  rect(g, x - 0.7, x + 0.7, y, y + 1.7, C.paper, 0.04);
  rect(g, x - 0.6, x + 0.6, y + 0.35, y + 1.6, hue);
  const kind = d.int(0, 2);
  if (kind === 0) { // a rocket
    shape(g, [[x, y + 1.5], [x + 0.2, y + 1.1], [x + 0.17, y + 0.65], [x - 0.17, y + 0.65], [x - 0.2, y + 1.1]], C.paper);
    dot(g, x, y + 1.08, 0.09, darker(hue, 0.4));
    poly(g, [[x - 0.12, y + 0.64], [x + 0.12, y + 0.64], [x, y + 0.42]], "#ffe27a");
  } else if (kind === 1) { // a mountain and a sun
    dot(g, x + 0.24, y + 1.28, 0.17, C.paper);
    poly(g, [[x - 0.6, y + 0.35], [x - 0.12, y + 1.2], [x + 0.36, y + 0.35]], darker(hue, 0.35));
    poly(g, [[x, y + 0.35], [x + 0.32, y + 0.88], [x + 0.6, y + 0.35]], darker(hue, 0.5));
  } else { // a planet with a ring
    dot(g, x, y + 0.98, 0.32, C.paper);
    g.strokeStyle = darker(hue, 0.4);
    g.lineWidth = 0.07;
    g.beginPath();
    g.ellipse(x, y + 0.98, 0.54, 0.14, 0.35, 0, 7);
    g.stroke();
  }
  rect(g, x - 0.35, x + 0.35, y + 0.15, y + 0.22, fade("#141a36", 0.6));
}

function lobby(g, x, y, d, i) {
  if (i % 3 === 0) { // the desk of the porter
    rect(g, x - 1.9, x + 1.9, y, y + 1.15, vertical(g, y, y + 1.15, ["#e59a5e", "#a85f48"]), 0.12);
    rect(g, x - 2.05, x + 2.05, y + 1.05, y + 1.25, "#ffd9a0", 0.06);
    dot(g, x, y + 0.62, 0.34, C.gold);
    shape(g, [[x, y + 0.84], [x + 0.2, y + 0.5], [x - 0.2, y + 0.5]], "#b0553f");
    rect(g, x + 1.1, x + 1.5, y + 1.25, y + 1.36, C.gold, 0.04); // the bell
    dot(g, x + 1.3, y + 1.4, 0.13, C.gold);
    plant(g, x - 2.9, y, 1.1);
  } else if (i % 3 === 1) { // a sofa
    rect(g, x - 1.7, x + 1.7, y + 0.15, y + 0.75, "#3f9a8c", 0.16);
    rect(g, x - 1.5, x + 1.5, y + 0.6, y + 1.4, "#55b8a5", 0.2);
    for (const s of [-1, 1]) rect(g, x + s * 1.62 - 0.22, x + s * 1.62 + 0.22, y + 0.12, y + 1.0, "#378a7e", 0.16);
    rect(g, x - 0.95, x - 0.35, y + 0.72, y + 1.25, C.gold, 0.12);
    poster(g, x, y + 1.8, d);
  } else {
    lift(g, x, y, 1);
    plant(g, x - 2.5, y, 1.15);
    plant(g, x + 2.5, y, 0.95);
  }
}
function office(g, x, y, d, i, no) {
  if (i % 4 === 3) return lift(g, x, y, no);
  desk(g, x - 1.7, y, d);
  chair(g, x - 0.1, y, 1, "#ffb24a");
  if (i % 2) {
    desk(g, x + 1.9, y, d);
    for (let k = 0; k < 9; k += 1) rect(g, x - 1.9 + (k % 5) * 0.62, x - 1.55 + (k % 5) * 0.62, y + 2.2 + Math.floor(k / 5) * 0.5, y + 2.55 + Math.floor(k / 5) * 0.5, d.pick(["#ffe27a", "#ff9ab0", "#a8f0c0"]));
  } else {
    shelf(g, x + 2, y, d, 1.9, 2.3);
    plant(g, x + 2, y + 2.3, 0.5);
  }
  return undefined;
}
function kitchen(g, x, y, d, i, no) {
  if (i % 4 === 2) return lift(g, x, y, no);
  rect(g, x - 2.9, x + 1.2, y, y + 0.95, "#f4e6c8", 0.05); // the cupboards
  rect(g, x - 3, x + 1.3, y + 0.93, y + 1.08, "#c98a5a", 0.03);
  for (let k = 0; k < 4; k += 1) { rect(g, x - 2.8 + k, x - 1.9 + k, y + 0.1, y + 0.85, "#fff6e0", 0.05); dot(g, x - 2 + k, y + 0.62, 0.05, C.wood); }
  rect(g, x - 2.6, x - 1.8, y + 1.08, y + 1.75, "#e2584e", 0.08); // the coffee machine
  rect(g, x - 2.45, x - 1.95, y + 1.12, y + 1.4, "#3a1c24", 0.03);
  for (let k = 0; k < 3; k += 1) rect(g, x - 1.3 + k * 0.45, x - 1.02 + k * 0.45, y + 1.08, y + 1.32, ["#5ac0f0", "#ffc85a", "#ff8ab0"][k], 0.05);
  rect(g, x + 1.7, x + 3.0, y, y + 2.5, "#dff0f4", 0.14); // the fridge
  line(g, [[x + 1.75, y + 1.5], [x + 2.95, y + 1.5]], 0.06, "#8fb4c4");
  rect(g, x + 1.85, x + 1.95, y + 1.65, y + 2.1, "#8fb4c4", 0.03);
  rect(g, x + 1.85, x + 1.95, y + 0.9, y + 1.35, "#8fb4c4", 0.03);
  for (const [a, b, c] of [[2.4, 1.9, "#ff8a5c"], [2.65, 2.15, "#8ff0a8"], [2.5, 1.1, "#ffe27a"]]) dot(g, x + a, y + b, 0.09, c);
  for (let k = 0; k < 3; k += 1) { // pans on hooks
    line(g, [[x - 2.4 + k * 1.1, y + 3.0], [x - 2.4 + k * 1.1, y + 2.65]], 0.05, "#d9e6e8");
    dot(g, x - 2.4 + k * 1.1, y + 2.42, 0.27, ["#e08a4a", "#c9d4dc", "#e08a4a"][k]);
  }
  line(g, [[x - 2.9, y + 3.02], [x + 0.6, y + 3.02]], 0.07, "#d9e6e8");
  return undefined;
}
function playRoom(g, x, y, d, i, no) {
  if (i % 4 === 1) return lift(g, x, y, no);
  if (i % 2 === 0) { // a game machine, a bean bag
    const hue = d.pick(["#ff5f8a", "#ffb24a", "#4fc8e0"]);
    poly(g, [[x - 2.6, y], [x - 1.2, y], [x - 1.2, y + 1.15], [x - 1.42, y + 1.35], [x - 1.42, y + 2.5], [x - 2.6, y + 2.75]], hue);
    screen(g, x - 2.0, y + 1.5, 0.86, 0.7, "#1f2a6a", 2);
    rect(g, x - 2.5, x - 1.15, y + 1.12, y + 1.26, darker(hue, 0.35), 0.04);
    for (const k of [0, 0.25, 0.5]) dot(g, x - 1.9 + k, y + 1.3, 0.07, "#ffe27a");
    shape(g, [[x + 0.4, y + 1.1], [x + 1.3, y + 0.8], [x + 1.5, y + 0.02], [x - 0.6, y + 0.02], [x - 0.45, y + 0.7]], "#4fc8b0");
    shape(g, [[x + 0.4, y + 1.0], [x + 0.95, y + 0.75], [x + 0.6, y + 0.5], [x + 0.05, y + 0.65]], "#7fe6d0");
    for (const [r, c] of [[0.62, "#f4f1e4"], [0.47, "#e2584e"], [0.3, "#f4f1e4"], [0.13, "#e2584e"]]) dot(g, x + 2.4, y + 2.3, r, c); // darts
  } else { // the ping pong table
    rect(g, x - 1.9, x + 1.9, y + 0.86, y + 1.02, "#3f7fe0", 0.04);
    line(g, [[x - 1.9, y + 1.02], [x + 1.9, y + 1.02]], 0.05, C.paper);
    for (const s of [-1, 1]) line(g, [[x + s * 1.5, y + 0.86], [x + s * 1.7, y]], 0.12, "#2a3050");
    rect(g, x - 0.04, x + 0.04, y + 1.0, y + 1.4, C.paper);
    dot(g, x + 0.8, y + 1.5, 0.1, "#ffb24a");
    poster(g, x - 1.2, y + 1.9, d);
    poster(g, x + 1.2, y + 1.9, d);
  }
  return undefined;
}
function computers(g, x, y, d, i, no) {
  if (i % 4 === 0) return lift(g, x, y, no);
  for (let k = 0; k < 4; k += 1) {
    const q = x - 2.7 + k * 1.45;
    if (k === 2 && i % 2) { screen(g, q + 0.6, y + 1.3, 2.1, 1.35, "#133a5a", d.int(0, 2)); rect(g, q - 0.4, q + 1.6, y, y + 0.95, "#3a4f80", 0.08); k += 1; continue; }
    rect(g, q - 0.6, q + 0.6, y, y + 3.0, "#1d2b52", 0.08);
    for (let r = 0; r < 6; r += 1) rect(g, q - 0.48, q + 0.48, y + 0.18 + r * 0.46, y + 0.5 + r * 0.46, "#2f4478", 0.03);
  }
  return undefined;
}
function boss(g, x, y, d, i) {
  if (i % 2) {
    shelf(g, x - 1.6, y, d, 2.4, 3);
    frame(g, x + 1.7, y + 1.7);
    rect(g, x + 0.9, x + 2.5, y, y + 0.8, C.wood, 0.06);
    dot(g, x + 1.35, y + 1.12, 0.3, "#4f9ae0"); // a globe
    oval(g, x + 1.28, y + 1.2, 0.14, 0.1, "#62c78c");
    line(g, [[x + 1.35, y + 0.8], [x + 1.35, y + 0.86]], 0.2, C.gold);
  } else { // a telescope at the big window, a carpet of plants
    line(g, [[x, y + 1.3], [x - 0.6, y]], 0.09, "#6a4038");
    line(g, [[x, y + 1.3], [x + 0.6, y]], 0.09, "#6a4038");
    line(g, [[x - 0.7, y + 1.05], [x + 0.75, y + 1.75]], 0.28, C.gold);
    line(g, [[x + 0.55, y + 1.65], [x + 1.0, y + 1.87]], 0.4, "#ffe2a0");
    plant(g, x - 2.3, y, 1.25);
    plant(g, x + 2.4, y, 1.05);
  }
}
function frame(g, x, y) {
  rect(g, x - 0.85, x + 0.85, y - 0.1, y + 1.4, C.gold, 0.08);
  rect(g, x - 0.7, x + 0.7, y + 0.05, y + 1.25, "#3f6fa8");
  poly(g, [[x - 0.7, y + 0.05], [x - 0.1, y + 0.85], [x + 0.4, y + 0.3], [x + 0.7, y + 0.6], [x + 0.7, y + 0.05]], "#4fae7a");
  dot(g, x + 0.35, y + 0.95, 0.13, "#ffe27a");
}

const slabs = {
  straight: true, base: ["#54639a", "#46548a", "#3a4678", "#2c3560"], light: "#a9c0f5", shade: "#0c1026", grain: 0.35, edge: 0.4, edgeAlpha: 0.3,
  details(g, o) {
    for (const f of o.map.floors) for (let x = Math.ceil(f.x0 / 2) * 2; x < f.x1; x += 2) line(g, [[x, f.y - SLAB], [x, f.y - 0.14]], 0.04, fade("#0c1026", 0.45));
    for (let y = -1.2; y > o.bottom; y -= 0.8) for (let x = o.left + (Math.round(y * 5) % 2) * 0.8; x < o.right; x += 1.7) rect(g, x + 0.04, x + 1.62, y, y + 0.72, fade("#0c1026", 0.18), 0.06);
  },
};
// The floors as pieces of ground, and what is outside of the house. Only for the picture.
const pieces = (map) => [
  ...map.floors.filter((f) => f.level > 0).map((f) => ({ x0: f.x0, x1: f.x1, y0: f.y - SLAB, y1: f.y })),
  { x0: -map.half, x1: map.half, y0: -6, y1: 0 }, { x0: -map.half, x1: map.half, y0: map.top, y1: map.top + 6 },
  { x0: -map.half - 9, x1: -map.half, y0: -6, y1: map.top + 6 }, { x0: map.half, x1: map.half + 9, y0: -6, y1: map.top + 6 },
];

export const tower = {
  night: { sky: [0.8, 0.8, 0.92], far: [0.66, 0.64, 0.8], mid: [0.52, 0.5, 0.66], back: [0.22, 0.23, 0.34], play: [0.25, 0.26, 0.37], things: [0.25, 0.26, 0.36] },
  day: { back: [0.7, 0.7, 0.76] },
  air: { count: 26, hue: [1, 0.93, 0.78], size: 0.08, drift: [0.06, 0.05], sway: 0.6, opacity: 0.4, twinkle: 0.9 },
  pulse: (t, calm) => 0.92 + (calm ? 0.02 : 0.05) * Math.sin(t * 2.1),

  sky(g, o) {
    const { d } = o;
    g.fillStyle = vertical(g, o.bottom, o.top, ["#0f1445", "#23307e", "#4a50b4", "#9a6cc4", "#f09a9a"]);
    g.fillRect(o.left, o.bottom, o.w, o.h);
    for (let i = 0; i < 190; i += 1) dot(g, o.left + d.next() * o.w, o.bottom + o.h * (0.35 + d.next() * 0.65), 0.025 + d.next() ** 4 * 0.1, fade("#ffffff", 0.4 + d.next() * 0.6));
    const x = o.left + o.w * 0.6, y = o.bottom + o.h * 0.66;
    puff(g, x, y, 12, "#ffe6b8", 0.5);
    dot(g, x, y, 3.6, "#fff3cf");
    for (const [a, b, r] of [[-1.2, 0.9, 0.8], [1.1, 1.4, 0.5], [0.6, -1.1, 0.9], [-1.6, -1.2, 0.5]]) dot(g, x + a, y + b, r, fade("#efcf96", 0.65));
  },
  far(g, o) {
    const { d } = o;
    // Far houses, one flat colour, small lights.
    for (let x = o.left; x < o.right;) {
      const w = 1.6 + d.next() * 2.4, h = o.h * (0.24 + d.next() ** 2 * 0.42);
      const y1 = o.bottom + h;
      rect(g, x, x + w, o.bottom, y1, vertical(g, o.bottom, y1, ["#4a4a9c", "#7a5cae"]));
      if (d.chance(0.3)) poly(g, [[x + w * 0.2, y1], [x + w / 2, y1 + 1.3], [x + w * 0.8, y1]], "#4a4a9c");
      if (d.chance(0.25)) line(g, [[x + w / 2, y1], [x + w / 2, y1 + 2]], 0.08, "#4a4a9c");
      for (let yy = o.bottom + 0.4; yy < y1 - 0.5; yy += 0.62) for (let xx = x + 0.25; xx < x + w - 0.3; xx += 0.42) if (d.chance(0.4)) rect(g, xx, xx + 0.2, yy, yy + 0.28, d.chance(0.7) ? "#ffd98a" : "#ffb0a0");
      x += w + d.next() * 0.5;
    }
  },
  mid(g, o) {
    const { d } = o;
    const w = wave(3);
    for (let x = o.left; x < o.right;) {
      const width = 3.4 + d.next() * 3.4, h = o.h * (0.2 + d.next() * 0.34) + w(x * 0.2), y1 = o.bottom + h;
      const hue = d.pick(["#262a66", "#2f2a6a", "#1f3068"]);
      rect(g, x, x + width, o.bottom, y1, hue);
      rect(g, x - 0.12, x + width + 0.12, y1 - 0.3, y1, lighter(hue, 0.15));
      for (let yy = o.bottom + 0.5; yy < y1 - 0.9; yy += 0.95) for (let xx = x + 0.4; xx < x + width - 0.5; xx += 0.72) {
        const on = d.chance(0.36);
        rect(g, xx, xx + 0.42, yy, yy + 0.52, on ? d.pick(["#ffd27a", "#ffe6a8", "#8fe0ff"]) : darker(hue, 0.25));
      }
      const top = d.int(0, 3);
      if (top === 0) { rect(g, x + width * 0.3, x + width * 0.62, y1, y1 + 1.2, "#3a2f55", 0.1); poly(g, [[x + width * 0.26, y1 + 1.2], [x + width * 0.46, y1 + 1.9], [x + width * 0.66, y1 + 1.2]], "#4a3a6a"); } // a water tank
      if (top === 1) { line(g, [[x + width / 2, y1], [x + width / 2, y1 + 2.6]], 0.1, hue); dot(g, x + width / 2, y1 + 2.6, 0.16, "#ff5e57"); }
      x += width + 0.3 + d.next() * 1.4;
    }
  },

  back(g, o) {
    const { map, d } = o;
    const gap = map.floorGap;
    for (let no = 0; no < map.levels; no += 1) {
      const R = roomAt(no), y = no * gap, y1 = y + gap;
      for (const b of bays(map, no)) {
        const wall = vertical(g, y, y1, R.wall);
        const mid = (b.x0 + b.x1) / 2;
        if (!b.open) {
          rect(g, b.x0 - 0.02, b.x1 + 0.02, y, y1, wall);
          rect(g, b.x0, b.x1, y, y + 0.95, fade("#10142c", 0.22)); // the lower wall
          line(g, [[b.x0, y + 0.95], [b.x1, y + 0.95]], 0.09, fade(R.stripe, 0.7));
          for (let x = b.x0 + 0.5; x < b.x1; x += 0.75) line(g, [[x, y + 1.05], [x, y1]], 0.05, fade("#ffffff", 0.05));
          R.fill(g, mid, y, d, b.at, no + 1);
          continue;
        }
        // Windows: the wall around two tall panes; the city shows through.
        rect(g, b.x0 - 0.02, b.x1 + 0.02, y, y + 0.75, wall);
        rect(g, b.x0 - 0.02, b.x1 + 0.02, y1 - 0.85, y1, wall);
        for (const [x0, x1] of [[b.x0 - 0.02, b.x0 + 0.5], [mid - 0.25, mid + 0.25], [b.x1 - 0.5, b.x1 + 0.02]]) rect(g, x0, x1, y, y1, wall);
        for (const [x0, x1] of [[b.x0 + 0.5, mid - 0.25], [mid + 0.25, b.x1 - 0.5]]) {
          const [y0, yt] = [y + 0.75, y1 - 0.85];
          poly(g, [[x0 + 0.5, yt], [x0 + 1.2, yt], [x0 + 0.4, y0], [x0, y0], [x0, y0 + 0.8]], fade("#ffffff", 0.1)); // the glass
          poly(g, [[x0 + 1.5, yt], [x0 + 1.75, yt], [x0 + 0.95, y0], [x0 + 0.7, y0]], fade("#ffffff", 0.08));
          g.strokeStyle = lighter(R.wall[1], 0.35);
          g.lineWidth = 0.13;
          g.strokeRect(x0, y0, x1 - x0, yt - y0);
          line(g, [[(x0 + x1) / 2, y0], [(x0 + x1) / 2, yt]], 0.09, lighter(R.wall[1], 0.25));
          rect(g, x0 - 0.14, x1 + 0.14, y0 - 0.2, y0, lighter(R.wall[0], 0.3), 0.04);
        }
        if (d.chance(0.55)) plant(g, mid + (d.chance(0.5) ? -1.7 : 1.7), y, 0.8 + d.next() * 0.3);
      }
      rect(g, -map.half, map.half, y1 - 0.75, y1 - 0.42, fade("#10142c", 0.35)); // shade under the next floor
    }
    // What the secrets of this map stand on, and the pipe of its rain (mapEvents.js).
    if (!map.made) for (const s of [-1, 1]) desk(g, s * 24.5, 5 * gap, d);
    const pipeY = 3 * gap - 0.6;
    line(g, [[-map.half + 4, pipeY], [map.half - 4, pipeY]], 0.24, "#c9573f");
    line(g, [[-map.half + 4, pipeY + 0.06], [map.half - 4, pipeY + 0.06]], 0.07, "#ff9a7a");
    for (let x = -map.half + 6; x <= map.half - 6; x += 3.5) { rect(g, x - 0.16, x + 0.16, pipeY - 0.3, pipeY - 0.1, "#ffd27a", 0.04); }
    line(g, [[0, pipeY], [0, 2 * gap + 1.4]], 0.24, "#c9573f");
  },

  play(g, o) {
    const { map } = o;
    for (const { x, y } of decorSpots(o, { every: 15, room: 1 })) { // a paper bin here and there
      poly(g, [[x - 0.3, y + 0.62], [x + 0.3, y + 0.62], [x + 0.22, y], [x - 0.22, y]], "#6f86c4");
      dot(g, x - 0.08, y + 0.66, 0.13, C.paper);
      dot(g, x + 0.12, y + 0.64, 0.1, "#ffe6b0");
    }
    paintGround(g, { ...o, map: { ...map, solids: pieces(map) } }, slabs);
    paintLadders(g, o, { rail: "#ffb24a", rung: "#ffe0a0" });
    // A stripe in the colour of the room under the lip.
    for (const f of map.floors) line(g, [[f.x0 + 0.1, f.y - 0.24], [f.x1 - 0.1, f.y - 0.24]], 0.09, fade(roomAt(f.level).stripe, 0.8));
    paintLips(g, o, { color: "#eaf1ff" });
  },

  glow(g, o) {
    const { map, d } = o;
    for (let no = 0; no < map.levels; no += 1) {
      const R = roomAt(no), y = no * map.floorGap;
      for (const b of bays(map, no)) {
        if (b.open) continue;
        const x = (b.x0 + b.x1) / 2;
        puff(g, x, y + 2.2, 3.4, R.warm, 0.13, 0.75);
        if (no % ROOMS.length === 4 && b.at % 4) for (let k = 0; k < 22; k += 1) { // small lights of the machines
          const q = x - 3.1 + d.int(0, 3) * 1.45 + d.int(0, 5) * 0.15, r = y + 0.34 + d.int(0, 5) * 0.46;
          rect(g, q, q + 0.09, r, r + 0.09, d.pick(["#6ff0d8", "#ffcf5a", "#ff6f8a"]));
        }
      }
    }
  },

  movers({ map, d }) {
    // A blimp over the city.
    return [{ thing: "blimp", x: d.next() * 20 - 10, y: map.top * 0.55, z: -24, follow: 0.8, drift: [0.5, 0], bob: 0.4, pace: 0.4, kind: "far", night: [0.75, 0.72, 0.85] }];
  },

  things: {
    ...things({ wood: "#c98a56", frame: "#33406e", metal: "#ffb24a", blocks: ["#f0705e", "#5ac0b8", "#ffc85a"] }),
    blimp: {
      size: [7, 3],
      draw(g) {
        oval(g, 0, 1.7, 3.1, 1.15, vertical(g, 0.5, 2.9, ["#ffb0a0", "#f0705e", "#a83f55"]));
        for (const y of [-0.45, 0.05, 0.55]) line(g, [[-2.7, 1.7 + y * 1.1], [2.7, 1.7 + y * 1.1]], 0.05, fade("#ffffff", 0.25));
        poly(g, [[-2.5, 1.9], [-3.4, 2.7], [-3.3, 1.8], [-3.4, 0.8], [-2.5, 1.5]], "#ffc85a");
        rect(g, -0.7, 0.8, 0.25, 0.68, "#ffc85a", 0.14);
        for (const x of [-0.4, 0, 0.4]) rect(g, x - 0.12, x + 0.14, 0.38, 0.56, "#fff6d0", 0.04);
        shape(g, [[0, 2.25], [0.24, 1.55], [-0.24, 1.55]], "#fff3cf");
      },
    },
    // A tall locker with one door open.
    hide: {
      size: [2.2, 2.8],
      draw(g) {
        rect(g, -0.85, 0.85, 0.06, 2.6, "#5a78c4", 0.08);
        rect(g, -0.7, 0.7, 0.16, 2.48, "#141a36", 0.05);
        line(g, [[-0.6, 2.1], [0.6, 2.1]], 0.06, C.steel);
        rect(g, -0.38, -0.1, 1.45, 2.06, "#ffb24a", 0.06); // a coat
        poly(g, [[-0.85, 2.6], [-1.08, 2.72], [-1.08, -0.02], [-0.85, 0.1]], "#8fa8ea");
        poly(g, [[0.12, 2.52], [0.85, 2.52], [0.85, 0.12], [0.12, 0.12]], "#7f9ae0");
        for (const y of [1.9, 2.05, 2.2]) line(g, [[0.28, y], [0.7, y]], 0.05, "#33406e");
        dot(g, 0.24, 1.25, 0.06, "#ffe27a");
        line(g, [[-0.85, 2.6], [0.85, 2.6]], 0.08, "#c4d4ff");
      },
    },
    // A parcel.
    crate: {
      size: [1.4, 1.25],
      draw(g) {
        rect(g, -0.56, 0.56, 0, 1.1, vertical(g, 0, 1.1, ["#e8b07a", "#b87a4c"]), 0.05);
        rect(g, -0.13, 0.13, 0, 1.1, "#ffd9a0");
        line(g, [[-0.54, 1.08], [0.54, 1.08]], 0.06, "#ffe6c0");
        rect(g, 0.2, 0.48, 0.14, 0.42, "#fff6e0", 0.02);
        for (const x of [-0.42, -0.28]) line(g, [[x, 0.2], [x, 0.44]], 0.04, "#8a5538");
      },
    },
  },
};
