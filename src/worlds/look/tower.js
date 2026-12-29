// TOWER: the night shift. A tall office house whose walls are windows: behind them a big city with a fat moon. Every floor
// is a room of its own: lobby, office, kitchen, play room, computers, the boss. Each has its own windows, three or four
// kinds of furniture and one big thing to know it by: a fish tank, a rocket, an oven, a slide, a robot's face, a vault.

import { darker, dot, fade, lighter, line, oval, poly, puff, rect, round, shape, vertical, wave } from "../paint.js";
import { decorSpots, paintGround, paintLadders, paintLips } from "./common.js";
import { things } from "./things.js";

const C = { gold: "#ffc85a", steel: "#5d6f9c", dark: "#141a36", paper: "#f4f1e4", leaf: "#4fae7a", wood: "#a9714c" };
// wall (from the top down), stripe, warm: the colour of its lamps, panes: its windows, big: what it is known by,
// fill: its furniture, one kind for each closed wall by turns
const ROOMS = [
  { wall: ["#c46f5a", "#8f4650"], stripe: "#f0b483", warm: "#ffd08a", panes: arches, big: fishTank, fill: [porter, sofa, shopfront] },
  { wall: ["#4f7fc4", "#355794"], stripe: "#a9d0ff", warm: "#cfe6ff", panes: wide, big: rocket, fill: [desks, planning, printer] },
  { wall: ["#3f9a8c", "#286a6c"], stripe: "#ffe08a", warm: "#ffe6a8", panes: curtains, big: oven, fill: [kitchenette, table, drinks] },
  { wall: ["#8a5cc0", "#5b3c94"], stripe: "#ffb0e0", warm: "#ffc4ec", panes: portholes, big: slide, fill: [arcade, pingPong, tent] },
  { wall: ["#2f5f86", "#213f66"], stripe: "#6ff0d8", warm: "#9ffff0", panes: slits, big: robotFace, fill: [racks, workbench, racks, control] },
  { wall: ["#a8485a", "#6f2f48"], stripe: "#ffce7a", warm: "#ffdca0", panes: tall, big: vault, fill: [books, telescope, trophies] },
];
const roomAt = (levelNo) => ROOMS[Math.floor(levelNo + 0.01) % ROOMS.length]; // the floors of a made map stand between the storeys too
const BIG_LIGHT = ["#5fd0ff", "#cfe6ff", "#ff9a4a", "#ffd86a", "#6ff0d8", "#ffd86a"]; // what the big things shine like
const SLAB = 0.42;
const BAY = 8;

// The bays of a floor from wall to wall: windows and closed walls by turns. The lift goes up at the same place on every
// floor. { x0, x1, kind: "panes" | "lift" | "big" | "fill", nth: which of the furniture }
function bays(map, no) {
  const n = Math.round((map.half * 2) / BAY), w = (map.half * 2) / n;
  const lift = Math.floor(n * 0.3);
  let big = (no * 5 + 1) % n;
  while (Math.abs(big - lift) < 2) big = (big + 1) % n;
  let nth = no;
  return Array.from({ length: n }, (_, i) => {
    const kind = i === lift ? "lift" : i === big ? "big" : (i + no) % 2 === 0 ? "panes" : "fill";
    return { x0: -map.half + i * w, x1: -map.half + (i + 1) * w, kind, nth: kind === "fill" ? (nth += 1) : 0 };
  });
}

// ---------- windows: holes in a wall that is painted, with the city behind. (g, x: the middle, y, y1, R) ----------
function hole(g, R, draw, bars = []) {
  const path = new Path2D();
  draw(path);
  g.save();
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = "#000000";
  g.fill(path);
  g.restore();
  g.save();
  g.clip(path);
  for (const b of bars) line(g, b, 0.09, lighter(R.wall[1], 0.3));
  g.restore();
  g.strokeStyle = lighter(R.wall[1], 0.4);
  g.lineWidth = 0.15;
  g.stroke(path);
}
const shine = (g, x, y0, y1) => { for (const [a, w] of [[0, 0.6], [0.9, 0.2]]) poly(g, [[x + a + 0.8, y1], [x + a + 0.8 + w, y1], [x + a + w, y0], [x + a, y0]], fade("#ffffff", 0.1)); };
const sill = (g, R, x0, x1, y) => rect(g, x0 - 0.16, x1 + 0.16, y - 0.2, y, lighter(R.wall[0], 0.3), 0.04);
function arches(g, x, y, y1, R) {
  for (const s of [-1, 0, 1]) {
    const c = x + s * 2.4, [y0, top] = [y + 0.7, y1 - 0.72];
    hole(g, R, (p) => p.roundRect(c - 0.95, y0, 1.9, top - y0, [0, 0, 0.95, 0.95]), [[[c, y0], [c, top]], [[c - 1, top - 0.95], [c + 1, top - 0.95]]]);
    sill(g, R, c - 0.95, c + 0.95, y0);
  }
}
function wide(g, x, y, y1, R, d) {
  const [y0, top] = [y + 0.95, y1 - 0.75];
  hole(g, R, (p) => p.rect(x - 3.4, y0, 6.8, top - y0), [[[x - 1.15, y0], [x - 1.15, top]], [[x + 1.15, y0], [x + 1.15, top]]]);
  const down = 0.5 + d.next() * 1.1; // the blinds
  for (let q = top - 0.08; q > top - down; q -= 0.2) rect(g, x - 3.3, x - 1.24, q - 0.1, q, "#dfe8ff", 0.02);
  shine(g, x + 0.2, y0, top);
  sill(g, R, x - 3.4, x + 3.4, y0);
}
function curtains(g, x, y, y1, R) {
  for (const s of [-1, 1]) {
    const c = x + s * 1.9, [y0, top] = [y + 1.05, y1 - 0.95];
    hole(g, R, (p) => p.rect(c - 1.15, y0, 2.3, top - y0), [[[c, y0], [c, top]], [[c - 1.2, (y0 + top) / 2], [c + 1.2, (y0 + top) / 2]]]);
    for (let i = 0; i < 8; i += 1) { // a striped cloth
      const q = c - 1.36 + i * 0.34;
      rect(g, q, q + 0.34, top - 0.32, top + 0.2, i % 2 ? "#fff4e0" : "#f0705e");
      dot(g, q + 0.17, top - 0.32, 0.17, i % 2 ? "#fff4e0" : "#f0705e");
    }
    sill(g, R, c - 1.15, c + 1.15, y0);
    if (s > 0) for (const k of [-0.6, 0, 0.6]) { rect(g, c + k - 0.17, c + k + 0.17, y0, y0 + 0.26, "#e8a25c", 0.03); dot(g, c + k, y0 + 0.42, 0.22, "#62c78c"); } // herbs
  }
}
function portholes(g, x, y, y1, R) {
  for (const [s, r] of [[-2.1, 1.12], [0.45, 1.35], [2.75, 0.85]]) {
    const c = x + s, m = (y + y1) / 2 - 0.05;
    hole(g, R, (p) => p.arc(c, m, r, 0, 7), [[[c - r, m], [c + r, m]], [[c, m - r], [c, m + r]]]);
    g.strokeStyle = R.stripe;
    g.lineWidth = 0.1;
    g.beginPath();
    g.arc(c, m, r + 0.16, 0, 7);
    g.stroke();
  }
}
function slits(g, x, y, y1, R) {
  for (const s of [-2.7, -1.35, 0, 1.35, 2.7]) hole(g, R, (p) => p.roundRect(x + s - 0.42, y + 0.55, 0.84, y1 - y - 1.35, 0.42));
  line(g, [[x - 3.5, y + 0.3], [x + 3.5, y + 0.3]], 0.1, fade(R.stripe, 0.8));
}
function tall(g, x, y, y1, R) { // glass from the floor up, with heavy curtains
  const [y0, top] = [y + 0.08, y1 - 0.62];
  hole(g, R, (p) => p.rect(x - 3.2, y0, 6.4, top - y0), [-1.6, 0, 1.6].map((s) => [[x + s, y0], [x + s, top]]));
  shine(g, x - 1.2, y0, top);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i += 1) shape(g, [[x + s * (3.35 - i * 0.28), top + 0.1], [x + s * (3.1 - i * 0.3), top + 0.1], [x + s * (3.2 - i * 0.12), y + 1.5], [x + s * (3.4 - i * 0.1), y], [x + s * (3.6 - i * 0.1), y], [x + s * (3.5 - i * 0.12), y + 1.5]], i % 2 ? "#c9574a" : "#a83f48");
  line(g, [[x - 3.7, top + 0.12], [x + 3.7, top + 0.12]], 0.14, C.gold);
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

// ---------- the big things: 8 wide, a floor high. (g, x: the middle, y, d, y1) ----------
function fishTank(g, x, y, d, y1) {
  rect(g, x - 3.3, x + 3.3, y, y + 0.72, "#6a3a3c", 0.08);
  line(g, [[x - 3.2, y + 0.7], [x + 3.2, y + 0.7]], 0.08, C.gold);
  const [y0, top] = [y + 0.74, y1 - 0.8];
  rect(g, x - 3.2, x + 3.2, y0, top, vertical(g, y0, top, ["#8ff0ff", "#38b4e0", "#1f6fc0"]), 0.12);
  g.save();
  g.beginPath();
  g.rect(x - 3.1, y0, 6.2, top - y0);
  g.clip();
  shape(g, [[x - 3.4, y0 - 0.2], [x - 2.4, y0 + 0.42], [x - 0.8, y0 + 0.2], [x + 0.9, y0 + 0.45], [x + 3.4, y0 + 0.2], [x + 3.4, y0 - 0.3]], "#ffe0a0");
  for (const [q, h, c] of [[-2.6, 1.5, "#4fc88a"], [-2.2, 1.0, "#7fe0a0"], [2.5, 1.7, "#4fc88a"], [2.05, 1.1, "#ff8ab0"], [0.2, 0.7, "#ff8ab0"]]) shape(g, [[x + q - 0.12, y0 + 0.1], [x + q - 0.3, y0 + h * 0.5], [x + q + 0.05, y0 + h], [x + q + 0.2, y0 + h * 0.5], [x + q + 0.12, y0 + 0.1]], c);
  for (const [q, h, r, c] of [[-1.3, 1.35, 0.42, "#ff8a3c"], [0.7, 1.55, 0.3, "#ffe04a"], [1.5, 0.95, 0.36, "#ff5f8a"], [-0.2, 0.85, 0.22, "#ffffff"]]) {
    const s = q > 0 ? -1 : 1;
    poly(g, [[x + q - s * r * 0.8, y0 + h], [x + q - s * r * 1.9, y0 + h + r * 0.7], [x + q - s * r * 1.9, y0 + h - r * 0.7]], darker(c, 0.15));
    oval(g, x + q, y0 + h, r * 1.2, r * 0.8, c);
    line(g, [[x + q, y0 + h - r * 0.7], [x + q, y0 + h + r * 0.7]], r * 0.25, fade("#ffffff", 0.7));
    dot(g, x + q + s * r * 0.65, y0 + h + r * 0.15, r * 0.24, "#ffffff");
    dot(g, x + q + s * r * 0.72, y0 + h + r * 0.15, r * 0.13, "#141a36");
  }
  for (let i = 0; i < 12; i += 1) dot(g, x - 0.7 + (d.next() - 0.5) * 0.5, y0 + 0.4 + d.next() * 2, 0.04 + d.next() * 0.06, fade("#ffffff", 0.6));
  shine(g, x - 2.8, y0, top);
  g.restore();
  g.strokeStyle = C.gold;
  g.lineWidth = 0.16;
  g.strokeRect(x - 3.2, y0, 6.4, top - y0);
}
function rocket(g, x, y, d, y1) {
  for (const s of [-1, 1]) { // the tower around it
    line(g, [[x + s * 1.9, y], [x + s * 1.9, y1 - 0.8]], 0.14, "#ffb24a");
    line(g, [[x + s * 1.35, y], [x + s * 1.35, y1 - 0.8]], 0.1, "#d9883a");
    for (let q = y + 0.2; q < y1 - 1.1; q += 0.55) line(g, [[x + s * 1.35, q], [x + s * 1.9, q + 0.55]], 0.08, "#ffb24a");
  }
  const h = y1 - y - 0.85;
  for (const s of [-1, 1]) shape(g, [[x + s * 0.5, y + 1.25], [x + s * 1.2, y + 0.6], [x + s * 1.2, y + 0.08], [x + s * 0.5, y + 0.45]], "#e2584e");
  shape(g, [[x, y + h], [x + 0.62, y + h * 0.7], [x + 0.72, y + 1.1], [x + 0.52, y + 0.35], [x - 0.52, y + 0.35], [x - 0.72, y + 1.1], [x - 0.62, y + h * 0.7]], "#f4f1e4");
  shape(g, [[x, y + h], [x + 0.52, y + h * 0.77], [x, y + h * 0.72], [x - 0.52, y + h * 0.77]], "#e2584e");
  dot(g, x, y + h * 0.56, 0.36, "#33508c");
  dot(g, x, y + h * 0.56, 0.26, "#8fe0ff");
  rect(g, x - 0.62, x + 0.62, y + 0.72, y + 0.9, "#ffc85a");
  rect(g, x - 0.36, x + 0.36, y + 0.12, y + 0.36, "#2a3050", 0.05);
  desk(g, x - 3.0, y, d);
  rect(g, x + 2.35, x + 3.6, y + 1.5, y + 2.6, "#1b2142", 0.06); // the countdown
  numeral(g, 3, x + 2.98, y + 2.05, 0.38, "#ff8a6a");
}
function oven(g, x, y, d, y1) {
  g.beginPath();
  g.moveTo(x - 2.4, y);
  g.lineTo(x - 2.4, y + 1.3);
  g.bezierCurveTo(x - 2.3, y1 - 0.4, x + 2.3, y1 - 0.4, x + 2.4, y + 1.3);
  g.lineTo(x + 2.4, y);
  g.closePath();
  g.fillStyle = vertical(g, y, y1, ["#ffb08a", "#e0805c", "#a84f48"]);
  g.fill();
  for (let r = 0; r < 6; r += 1) for (let k = -4; k <= 4; k += 1) { // bricks
    const q = x + (k + (r % 2) * 0.5) * 0.62, t = y + 0.12 + r * 0.42;
    if (Math.abs(q - x) < 2.1 - Math.max(0, r - 3) * 0.55) line(g, [[q - 0.22, t], [q + 0.2, t]], 0.05, fade("#7a3038", 0.45));
  }
  g.beginPath();
  g.roundRect(x - 1.25, y + 0.7, 2.5, 1.35, [0, 0, 1.2, 1.2]);
  g.fillStyle = "#3a1420";
  g.fill();
  for (const [q, h, w, c] of [[-0.5, 0.75, 0.42, "#ff6a2a"], [0.45, 0.85, 0.42, "#ff6a2a"], [0, 1.02, 0.5, "#ff8a3c"], [0, 0.62, 0.34, "#ffe27a"]]) shape(g, [[x + q, y + 0.74 + h], [x + q + w, y + 0.95], [x + q, y + 0.7], [x + q - w, y + 0.95]], c);
  rect(g, x - 1.7, x + 1.7, y + 0.5, y + 0.72, "#fff0d8", 0.05);
  for (const [q, h] of [[-3.15, 1.7], [3.15, 1.4]]) { // pizzas on the wall shelf
    rect(g, x + q - 0.75, x + q + 0.75, y + h - 0.12, y + h, C.wood, 0.03);
    dot(g, x + q, y + h + 0.6, 0.6, "#e8a24c");
    dot(g, x + q, y + h + 0.6, 0.49, "#ffd86a");
    for (let i = 0; i < 6; i += 1) dot(g, x + q + Math.cos(i * 1.05) * 0.29, y + h + 0.6 + Math.sin(i * 1.05) * 0.29, 0.095, "#e2404e");
  }
}
function slide(g, x, y, d, y1) {
  line(g, [[x - 2.7, y1], [x - 2.6, y + 2.7], [x - 1.5, y + 1.75], [x - 0.2, y + 1.5], [x + 0.6, y + 0.85]], 1.05, "#d98a1f");
  line(g, [[x - 2.7, y1], [x - 2.6, y + 2.75], [x - 1.5, y + 1.82], [x - 0.2, y + 1.57], [x + 0.6, y + 0.92]], 0.86, "#ffc83c");
  line(g, [[x - 2.82, y1], [x - 2.72, y + 2.95], [x - 1.5, y + 2.02], [x - 0.3, y + 1.76]], 0.16, "#fff0a8");
  for (const [q, h] of [[-2.65, 3.3], [-1.9, 2.1], [-0.85, 1.68]]) line(g, [[x + q - 0.3, y + h - 0.3], [x + q + 0.25, y + h + 0.32]], 0.08, "#d98a1f");
  rect(g, x - 0.2, x + 3.5, y, y + 0.8, "#4f8af0", 0.1); // the pool of balls
  for (let i = 0; i < 30; i += 1) dot(g, x + 0.05 + (i % 15) * 0.24, y + 0.76 + Math.floor(i / 15) * 0.18 + d.next() * 0.1, 0.17, d.pick(["#ff6f8a", "#ffe04a", "#6fe0a0", "#ffffff", "#ff9a4a"]));
  rect(g, x - 0.2, x + 3.5, y, y + 0.66, "#4f8af0", 0.1);
  for (const q of [0.5, 1.65, 2.8]) shape(g, [[x + q, y + 0.56], [x + q + 0.16, y + 0.33], [x + q, y + 0.1], [x + q - 0.16, y + 0.33]], "#bfe0ff");
  rect(g, x + 1.5, x + 2.9, y + 2.0, y + 3.0, "#ffffff", 0.05); // the hoop
  rect(g, x + 1.95, x + 2.45, y + 2.15, y + 2.6, "#ff6f5a", 0.02);
  line(g, [[x + 1.85, y + 2.05], [x + 2.55, y + 2.05]], 0.1, "#ff6f5a");
  for (const q of [1.92, 2.2, 2.48]) line(g, [[x + q, y + 2.02], [x + 2.2 + (q - 2.2) * 0.5, y + 1.55]], 0.04, "#ffffff");
}
function robotFace(g, x, y, d, y1) {
  const [y0, top] = [y + 0.75, y1 - 0.75], m = (y0 + top) / 2;
  rect(g, x - 3.4, x + 3.4, y0 - 0.12, top + 0.12, "#101a36", 0.2);
  rect(g, x - 3.25, x + 3.25, y0, top, vertical(g, y0, top, ["#1f6f8a", "#134a6e"]), 0.12);
  for (let q = y0 + 0.16; q < top; q += 0.2) line(g, [[x - 3.2, q], [x + 3.2, q]], 0.03, fade("#000000", 0.18));
  for (const s of [-1, 1]) {
    rect(g, x + s * 1.35 - 0.48, x + s * 1.35 + 0.48, m - 0.15, m + 0.85, "#8ffff0", 0.3);
    rect(g, x + s * 1.35 - 0.2, x + s * 1.35 + 0.2, m + 0.05, m + 0.5, "#134a6e", 0.12);
    dot(g, x + s * 1.35 + 0.14, m + 0.56, 0.12, "#ffffff");
    oval(g, x + s * 2.3, m - 0.4, 0.34, 0.2, fade("#ff8ab0", 0.8));
  }
  line(g, [[x - 0.7, m - 0.45], [x - 0.35, m - 0.72], [x, m - 0.8], [x + 0.35, m - 0.72], [x + 0.7, m - 0.45]], 0.16, "#8ffff0");
  for (let i = 0; i < 9; i += 1) rect(g, x - 3 + i * 0.68, x - 2.55 + i * 0.68, y + 0.14, y + 0.48, d.pick(["#ff6f8a", "#ffcf5a", "#6ff0d8", "#8fb0ff"]), 0.05);
}
function vault(g, x, y, d, y1) {
  const m = y + 1.62, r = Math.min(1.6, (y1 - y) / 2 - 0.35);
  rect(g, x - 2.3, x + 2.3, y, y1 - 0.62, "#5a6590", 0.1);
  for (const [a, b] of [[-2.1, 0.2], [2.1, 0.2], [-2.1, 3], [2.1, 3]]) dot(g, x + a, y + b, 0.09, "#c4d0f0");
  dot(g, x, m, r, "#39426c");
  dot(g, x, m, r - 0.14, round(g, x - 0.5, m + 0.6, 0.1, r * 1.8, ["#eef2ff", "#a9b6dc", "#6f7cae"]));
  dot(g, x, m, r * 0.62, "#8a97c4");
  for (let i = 0; i < 12; i += 1) dot(g, x + Math.cos(i * 0.524) * r * 0.76, m + Math.sin(i * 0.524) * r * 0.76, 0.08, "#4f5a88");
  for (let i = 0; i < 5; i += 1) { const a = i * 1.257 + 0.3; line(g, [[x, m], [x + Math.cos(a) * r * 0.55, m + Math.sin(a) * r * 0.55]], 0.14, C.gold); dot(g, x + Math.cos(a) * r * 0.55, m + Math.sin(a) * r * 0.55, 0.13, "#ffe2a0"); }
  dot(g, x, m, 0.24, C.gold);
  for (const [c, n] of [[-3.05, 5], [3.0, 6]]) for (let k = 0; k < n; k += 1) for (let i = 0; i < n - k; i += 1) { // gold bars and coins
    const q = x + c + (i - (n - k - 1) / 2) * 0.27, h = y + 0.1 + k * 0.17;
    oval(g, q, h, 0.17, 0.1, "#d98a1f");
    oval(g, q, h + 0.04, 0.17, 0.1, "#ffd84a");
  }
}

// ---------- what stands before the closed walls. (g, x: the middle, y, d) ----------
function porter(g, x, y) {
  rect(g, x - 1.9, x + 1.9, y, y + 1.15, vertical(g, y, y + 1.15, ["#e59a5e", "#a85f48"]), 0.12);
  rect(g, x - 2.05, x + 2.05, y + 1.05, y + 1.25, "#ffd9a0", 0.06);
  dot(g, x, y + 0.62, 0.34, C.gold);
  shape(g, [[x, y + 0.84], [x + 0.2, y + 0.5], [x - 0.2, y + 0.5]], "#b0553f");
  rect(g, x + 1.1, x + 1.5, y + 1.25, y + 1.36, C.gold, 0.04); // the bell
  dot(g, x + 1.3, y + 1.4, 0.13, C.gold);
  plant(g, x - 2.9, y, 1.1);
  for (let i = 0; i < 3; i += 1) { // clocks of three towns
    const q = x - 0.9 + i * 0.95;
    dot(g, q, y + 2.55, 0.36, C.paper);
    line(g, [[q, y + 2.55], [q + [0.18, -0.1, 0][i], y + 2.55 + [0.1, 0.18, 0.24][i]]], 0.05, C.dark);
    line(g, [[q, y + 2.55], [q + [0, 0.14, -0.15][i], y + 2.55 - [0.15, 0.05, 0.02][i]]], 0.05, "#e2584e");
  }
}
function sofa(g, x, y, d) {
  rect(g, x - 1.7, x + 1.7, y + 0.15, y + 0.75, "#3f9a8c", 0.16);
  rect(g, x - 1.5, x + 1.5, y + 0.6, y + 1.4, "#55b8a5", 0.2);
  for (const s of [-1, 1]) rect(g, x + s * 1.62 - 0.22, x + s * 1.62 + 0.22, y + 0.12, y + 1.0, "#378a7e", 0.16);
  rect(g, x - 0.95, x - 0.35, y + 0.72, y + 1.25, C.gold, 0.12);
  poster(g, x, y + 1.8, d);
  line(g, [[x + 2.6, y], [x + 2.6, y + 1.9]], 0.08, "#6a4038"); // a standing lamp
  poly(g, [[x + 2.15, y + 1.8], [x + 3.05, y + 1.8], [x + 2.85, y + 2.45], [x + 2.35, y + 2.45]], "#ffe2a0");
}
function shopfront(g, x, y, d) { // a stand with sweets and papers
  rect(g, x - 2.2, x + 2.2, y, y + 1.0, "#5ac0b8", 0.08);
  for (let i = 0; i < 9; i += 1) { rect(g, x - 2.4 + i * 0.534, x - 1.866 + i * 0.534, y + 2.35, y + 2.85, i % 2 ? "#fff4e0" : "#e2584e"); dot(g, x - 2.133 + i * 0.534, y + 2.35, 0.267, i % 2 ? "#fff4e0" : "#e2584e"); }
  for (const s of [-1, 1]) line(g, [[x + s * 2.05, y + 1], [x + s * 2.05, y + 2.4]], 0.1, C.paper);
  for (let i = 0; i < 6; i += 1) { rect(g, x - 1.75 + i * 0.6, x - 1.32 + i * 0.6, y + 1.0, y + 1.5, fade("#ffffff", 0.75), 0.08); for (let k = 0; k < 5; k += 1) dot(g, x - 1.62 + i * 0.6 + d.next() * 0.2, y + 1.1 + d.next() * 0.25, 0.08, d.pick(["#ff6fa3", "#ffe04a", "#6fe0a0", "#8fb8ff"])); }
  plant(g, x + 3, y, 0.95);
}
function desks(g, x, y, d) {
  desk(g, x - 1.8, y, d);
  chair(g, x - 0.2, y, 1, "#ffb24a");
  shelf(g, x + 2, y, d, 1.9, 2.3);
  plant(g, x + 2, y + 2.3, 0.5);
}
function planning(g, x, y, d) { // a board full of notes
  rect(g, x - 2.2, x + 2.2, y + 1.35, y + 3.05, C.paper, 0.05);
  for (let k = 0; k < 14; k += 1) rect(g, x - 2 + (k % 7) * 0.58, x - 1.6 + (k % 7) * 0.58, y + 1.6 + Math.floor(k / 7) * 0.72 + d.next() * 0.1, y + 2.0 + Math.floor(k / 7) * 0.72, d.pick(["#ffd23c", "#ff8aa8", "#7fe0a8", "#7fc0ff"]));
  line(g, [[x - 1.7, y + 2.2], [x - 0.6, y + 2.45], [x + 0.5, y + 2.15], [x + 1.6, y + 2.5]], 0.05, "#e2584e");
  chair(g, x - 1.5, y, -1, "#62c78c");
  chair(g, x + 1.5, y, 1, "#e2584e");
  rect(g, x - 0.75, x + 0.75, y + 0.72, y + 0.86, C.wood, 0.04);
  line(g, [[x, y], [x, y + 0.72]], 0.14, "#2a3050");
}
function printer(g, x, y, d) {
  rect(g, x - 1.9, x - 0.2, y, y + 1.2, "#dfe6f7", 0.1);
  rect(g, x - 1.75, x - 0.35, y + 0.85, y + 1.0, "#33406e", 0.04);
  for (let i = 0; i < 5; i += 1) { const q = x - 0.4 + i * 0.55, h = y + 1.1 + Math.sin(i * 1.2) * 0.35 - i * 0.1; poly(g, [[q, h], [q + 0.42, h + 0.12], [q + 0.36, h + 0.55], [q - 0.06, h + 0.42]], C.paper); } // paper flies out
  rect(g, x - 2.9, x - 2.2, y, y + 1.6, "#8fd8ff", 0.1); // the water
  rect(g, x - 2.85, x - 2.25, y, y + 0.95, "#f4f6ff", 0.06);
  poster(g, x + 1.9, y + 1.5, d);
  chair(g, x + 2.2, y, 1, "#7f8ff0");
}
function kitchenette(g, x, y) {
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
}
function table(g, x, y, d) { // breakfast
  rect(g, x - 1.8, x + 1.8, y + 0.88, y + 1.05, "#ffc07a", 0.05);
  for (const s of [-1, 1]) line(g, [[x + s * 1.4, y + 0.88], [x + s * 1.55, y]], 0.13, "#a9714c");
  for (const [q, c] of [[-2.35, "#ff6f5a"], [2.35, "#5ac0f0"]]) { rect(g, x + q - 0.34, x + q + 0.34, y + 0.62, y + 0.76, c, 0.06); line(g, [[x + q, y + 0.62], [x + q, y]], 0.12, "#33406e"); }
  dot(g, x - 1, y + 1.25, 0.2, "#e2404e");
  dot(g, x - 0.72, y + 1.22, 0.17, "#7fd85a");
  rect(g, x + 0.05, x + 0.45, y + 1.05, y + 1.55, "#ffffff", 0.05); // milk
  rect(g, x + 0.05, x + 0.45, y + 1.2, y + 1.36, "#4f9ae0");
  for (let i = 0; i < 3; i += 1) oval(g, x + 1.15, y + 1.1 + i * 0.1, 0.36, 0.07, "#f0b060"); // pancakes
  dot(g, x + 1.15, y + 1.38, 0.08, "#fff0a0");
  for (let i = 0; i < 2; i += 1) { rect(g, x - 1.9 + i * 2, x - 0.1 + i * 2, y + 2.1, y + 2.18, "#c98a5a"); for (let k = 0; k < 4; k += 1) rect(g, x - 1.75 + i * 2 + k * 0.42, x - 1.45 + i * 2 + k * 0.42, y + 2.18, y + 2.4 + d.next() * 0.25, d.pick(["#ffe08a", "#ff8ab0", "#8fe0c0", "#ffffff"]), 0.05); }
}
function drinks(g, x, y, d) { // machines with cans and ice cream
  rect(g, x - 2.6, x - 0.5, y, y + 3.0, "#e2404e", 0.12);
  rect(g, x - 2.4, x - 1.05, y + 0.95, y + 2.75, "#5a1a30", 0.05);
  for (let r = 0; r < 4; r += 1) for (let k = 0; k < 4; k += 1) rect(g, x - 2.32 + k * 0.32, x - 2.1 + k * 0.32, y + 1.02 + r * 0.44, y + 1.34 + r * 0.44, d.pick(["#ffe04a", "#6fe0a0", "#ffffff", "#ff9a4a", "#8fb8ff"]), 0.04);
  rect(g, x - 2.3, x - 0.8, y + 0.25, y + 0.6, "#3a1020", 0.04);
  for (let k = 0; k < 4; k += 1) dot(g, x - 0.78, y + 1.4 + k * 0.3, 0.08, "#ffe0a0");
  rect(g, x + 0.4, x + 2.7, y, y + 1.15, "#bfeaff", 0.1); // the ice cream box
  rect(g, x + 0.3, x + 2.8, y + 1.08, y + 1.24, "#ffffff", 0.05);
  for (const [q, c] of [[0.95, "#ff9ac4"], [1.55, "#fff0c8"], [2.15, "#8a5538"]]) { poly(g, [[x + q - 0.2, y + 2.1], [x + q + 0.2, y + 2.1], [x + q, y + 1.5]], "#e8a24c"); dot(g, x + q, y + 2.25, 0.27, c); }
}
function arcade(g, x, y, d) { // a game machine, a bean bag
  const hue = d.pick(["#ff5f8a", "#ffb24a", "#4fc8e0"]);
  poly(g, [[x - 2.6, y], [x - 1.2, y], [x - 1.2, y + 1.15], [x - 1.42, y + 1.35], [x - 1.42, y + 2.5], [x - 2.6, y + 2.75]], hue);
  screen(g, x - 2.0, y + 1.5, 0.86, 0.7, "#1f2a6a", 2);
  rect(g, x - 2.5, x - 1.15, y + 1.12, y + 1.26, darker(hue, 0.35), 0.04);
  for (const k of [0, 0.25, 0.5]) dot(g, x - 1.9 + k, y + 1.3, 0.07, "#ffe27a");
  shape(g, [[x + 0.4, y + 1.1], [x + 1.3, y + 0.8], [x + 1.5, y + 0.02], [x - 0.6, y + 0.02], [x - 0.45, y + 0.7]], "#4fc8b0");
  shape(g, [[x + 0.4, y + 1.0], [x + 0.95, y + 0.75], [x + 0.6, y + 0.5], [x + 0.05, y + 0.65]], "#7fe6d0");
  for (const [r, c] of [[0.62, "#f4f1e4"], [0.47, "#e2584e"], [0.3, "#f4f1e4"], [0.13, "#e2584e"]]) dot(g, x + 2.4, y + 2.3, r, c); // darts
}
function pingPong(g, x, y, d) {
  rect(g, x - 1.9, x + 1.9, y + 0.86, y + 1.02, "#3f7fe0", 0.04);
  line(g, [[x - 1.9, y + 1.02], [x + 1.9, y + 1.02]], 0.05, C.paper);
  for (const s of [-1, 1]) line(g, [[x + s * 1.5, y + 0.86], [x + s * 1.7, y]], 0.12, "#2a3050");
  rect(g, x - 0.04, x + 0.04, y + 1.0, y + 1.4, C.paper);
  dot(g, x + 0.8, y + 1.5, 0.1, "#ffb24a");
  poster(g, x - 1.2, y + 1.9, d);
  poster(g, x + 1.2, y + 1.9, d);
}
function tent(g, x, y, d) { // a camp indoors, and a tower of blocks
  poly(g, [[x - 3.1, y], [x - 1.5, y + 2.4], [x + 0.1, y]], "#ffb24a");
  poly(g, [[x - 2.3, y], [x - 1.5, y + 2.4], [x - 0.7, y]], "#ffd98a");
  poly(g, [[x - 1.9, y], [x - 1.5, y + 1.5], [x - 1.1, y]], "#4a2a5a");
  line(g, [[x - 1.5, y + 2.3], [x - 1.5, y + 2.9]], 0.06, C.paper);
  poly(g, [[x - 1.5, y + 2.9], [x - 0.95, y + 2.72], [x - 1.5, y + 2.54]], "#ff5f8a");
  [[0.9, 0], [1.6, 0], [2.3, 0], [1.25, 0.66], [1.95, 0.66], [1.6, 1.32]].forEach(([q, h], i) => { rect(g, x + q, x + q + 0.64, y + h, y + h + 0.64, ["#ff6f5a", "#5ac0f0", "#ffe04a", "#6fe0a0", "#ff8ac4", "#8f9aff"][i], 0.08); dot(g, x + q + 0.32, y + h + 0.32, 0.16, fade("#ffffff", 0.7)); });
  for (let i = 0; i < 7; i += 1) poly(g, [[x + 0.1 + i * 0.45, y + 3.0 - Math.sin(i * 0.52) * 0.25], [x + 0.5 + i * 0.45, y + 3.0 - Math.sin(i * 0.52) * 0.25], [x + 0.3 + i * 0.45, y + 2.6 - Math.sin(i * 0.52) * 0.25]], d.pick(["#ffe04a", "#6fe0a0", "#ff8ac4", "#8fb8ff"]));
}
function racks(g, x, y, d) {
  for (let k = 0; k < 4; k += 1) {
    const q = x - 2.7 + k * 1.45;
    if (k === 2) { screen(g, q + 0.6, y + 1.3, 2.1, 1.35, "#133a5a", d.int(0, 2)); rect(g, q - 0.4, q + 1.6, y, y + 0.95, "#3a4f80", 0.08); k += 1; continue; }
    rect(g, q - 0.6, q + 0.6, y, y + 3.0, "#1d2b52", 0.08);
    for (let r = 0; r < 6; r += 1) { rect(g, q - 0.48, q + 0.48, y + 0.18 + r * 0.46, y + 0.5 + r * 0.46, "#2f4478", 0.03); for (let i = 0; i < 3; i += 1) dot(g, q - 0.36 + i * 0.16, y + 0.34 + r * 0.46, 0.05, d.pick(["#6ff0d8", "#ffcf5a", "#ff6f8a", "#33508c"])); }
  }
}
function workbench(g, x, y) { // a small robot is being built
  rect(g, x - 2.4, x + 1.6, y + 0.85, y + 1.02, "#ffb24a", 0.04);
  for (const s of [-2.1, 1.3]) line(g, [[x + s, y], [x + s, y + 0.85]], 0.16, "#33508c");
  rect(g, x - 1.2, x - 0.2, y + 1.02, y + 1.75, "#c4d4ff", 0.14);
  rect(g, x - 1.05, x - 0.35, y + 1.85, y + 2.4, "#e4ecff", 0.14);
  for (const s of [-0.88, -0.52]) dot(g, x + s, y + 2.13, 0.1, "#1f6f8a");
  line(g, [[x - 0.7, y + 2.4], [x - 0.7, y + 2.65]], 0.05, "#8fa8ea");
  dot(g, x - 0.7, y + 2.7, 0.09, "#ff6f8a");
  line(g, [[x + 2.4, y], [x + 2.4, y + 1.6], [x + 1.2, y + 2.6], [x + 0.35, y + 1.9]], 0.24, "#ff9a3c"); // the big arm
  for (const [a, b] of [[2.4, 1.6], [1.2, 2.6]]) dot(g, x + a, y + b, 0.2, "#33406e");
  for (const s of [-1, 1]) line(g, [[x + 0.35, y + 1.9], [x + 0.2 + s * 0.16, y + 1.62]], 0.1, "#33406e");
  rect(g, x + 2, x + 2.8, y, y + 0.35, "#33406e", 0.05);
}
function control(g, x, y, d) { // a long desk before three screens
  for (const [q, c, k] of [[-2.1, "#1f6f8a", 0], [0, "#6a3f9a", 2], [2.1, "#1f6f8a", 1]]) screen(g, x + q, y + 1.75, 1.75, 1.15, c, k);
  poly(g, [[x - 2.9, y], [x + 2.9, y], [x + 2.6, y + 1.2], [x - 2.6, y + 1.2]], "#3a4f80");
  for (let i = 0; i < 20; i += 1) dot(g, x - 2.35 + (i % 10) * 0.52, y + 0.65 + Math.floor(i / 10) * 0.28, 0.08, d.pick(["#6ff0d8", "#ffcf5a", "#ff6f8a", "#c4d4ff"]));
  chair(g, x, y, 1, "#ff6f8a");
}
function books(g, x, y, d) {
  shelf(g, x - 1.6, y, d, 2.4, 3);
  frame(g, x + 1.7, y + 1.7);
  rect(g, x + 0.9, x + 2.5, y, y + 0.8, C.wood, 0.06);
  dot(g, x + 1.35, y + 1.12, 0.3, "#4f9ae0"); // a globe
  oval(g, x + 1.28, y + 1.2, 0.14, 0.1, "#62c78c");
  line(g, [[x + 1.35, y + 0.8], [x + 1.35, y + 0.86]], 0.2, C.gold);
}
function telescope(g, x, y) {
  line(g, [[x, y + 1.3], [x - 0.6, y]], 0.09, "#6a4038");
  line(g, [[x, y + 1.3], [x + 0.6, y]], 0.09, "#6a4038");
  line(g, [[x - 0.7, y + 1.05], [x + 0.75, y + 1.75]], 0.28, C.gold);
  line(g, [[x + 0.55, y + 1.65], [x + 1.0, y + 1.87]], 0.4, "#ffe2a0");
  plant(g, x - 2.3, y, 1.25);
  rect(g, x + 1.5, x + 3.2, y + 1.6, y + 2.9, "#2a3470", 0.06); // a map of the stars
  for (const [a, b] of [[1.8, 2.6], [2.2, 2.3], [2.6, 2.55], [2.9, 2.0], [2.1, 1.85]]) dot(g, x + a, y + b, 0.06, "#ffe27a");
  line(g, [[x + 1.8, y + 2.6], [x + 2.2, y + 2.3], [x + 2.6, y + 2.55], [x + 2.9, y + 2.0]], 0.03, fade("#ffffff", 0.6));
}
function trophies(g, x, y, d) {
  rect(g, x - 2.5, x + 2.5, y, y + 3.0, "#6a3038", 0.08);
  for (let r = 0; r < 2; r += 1) {
    rect(g, x - 2.35, x + 2.35, y + 0.2 + r * 1.42, y + 1.45 + r * 1.42, "#3a1a28", 0.04);
    for (let k = 0; k < 5; k += 1) {
      const q = x - 1.86 + k * 0.93, h = y + 0.2 + r * 1.42, c = d.pick([C.gold, "#dfe6f7", "#e8a06a"]);
      rect(g, q - 0.2, q + 0.2, h, h + 0.16, "#8a5038");
      line(g, [[q, h + 0.16], [q, h + 0.45]], 0.09, c);
      shape(g, [[q - 0.27, h + 0.95], [q + 0.27, h + 0.95], [q + 0.19, h + 0.55], [q, h + 0.42], [q - 0.19, h + 0.55]], c);
      for (const s of [-1, 1]) line(g, [[q + s * 0.27, h + 0.88], [q + s * 0.4, h + 0.75], [q + s * 0.22, h + 0.6]], 0.05, c);
    }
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
  expose: [1.25, 1.25, 1.2],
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
        const mid = (b.x0 + b.x1) / 2;
        rect(g, b.x0 - 0.02, b.x1 + 0.02, y, y1, vertical(g, y, y1, R.wall));
        if (b.kind === "panes") {
          R.panes(g, mid, y, y1 - SLAB + 0.42, R, d);
          if (d.chance(0.35)) plant(g, mid + d.pick([-3.6, 0, 3.6]), y, 0.8 + d.next() * 0.3);
          continue;
        }
        rect(g, b.x0, b.x1, y, y + 0.95, fade("#10142c", 0.22)); // the lower wall
        line(g, [[b.x0, y + 0.95], [b.x1, y + 0.95]], 0.09, fade(R.stripe, 0.7));
        for (let x = b.x0 + 0.5; x < b.x1; x += 0.75) line(g, [[x, y + 1.05], [x, y1]], 0.05, fade("#ffffff", 0.05));
        if (b.kind === "big") R.big(g, mid, y, d, y1);
        else if (b.kind === "lift") {
          lift(g, mid, y, no + 1);
          for (const s of [-1, 1]) rect(g, mid + s * 2.6 - 0.22, mid + s * 2.6 + 0.22, y + 0.6, y + 2.9, fade(R.stripe, 0.35), 0.2);
        } else R.fill[b.nth % R.fill.length](g, mid, y, d);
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
        if (b.kind === "panes") continue;
        const x = (b.x0 + b.x1) / 2;
        puff(g, x, y + 2.2, 3.4, b.kind === "big" ? BIG_LIGHT[no % ROOMS.length] : R.warm, b.kind === "big" ? 0.34 : 0.13, 0.75);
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
