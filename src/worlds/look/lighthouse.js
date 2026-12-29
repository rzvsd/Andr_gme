// THE LOST LIGHTHOUSE (chapter 9) and its LANTERN ROOM (chapter 10): a stone tower in the night sea, where the Keeper has
// lived alone since the lamp was lit. The rooms tell about somebody who waits: one bunk, one cup, one chair, and a second
// chair that nobody uses. At the top the Great Lamp stands dark behind glass, with a small blue light deep inside.

import { darker, dot, fade, lighter, line, oval, poly, puff, rect, round, shape, vertical, wave } from "../paint.js";
import { decorSpots, paintGround, paintLadders, paintLips } from "./common.js";
import { things } from "./things.js";

const C = { brass: "#e0b04a", brassDeep: "#8a6420", dark: "#0c1428", red: "#c94a48", white: "#eef0ea", wood: "#8f6244", rope: "#d8bd8a", sea: "#1a5570", blue: "#7fb8ff" };
const SLAB = 0.42;
const TAU = Math.PI * 2;

// ---------- the night outside ----------

function nightSky(g, o, stops) {
  const { d } = o;
  g.fillStyle = vertical(g, o.bottom, o.top, stops);
  g.fillRect(o.left, o.bottom, o.w, o.h);
  for (let i = 0; i < 240; i += 1) dot(g, o.left + d.next() * o.w, o.bottom + o.h * (0.42 + d.next() * 0.58), 0.025 + d.next() ** 5 * 0.11, fade("#ffffff", 0.35 + d.next() * 0.65));
}
function moonAt(g, x, y, r) {
  puff(g, x, y, r * 3.2, "#cfe0ff", 0.4);
  dot(g, x, y, r, "#eef4ff");
  for (const [a, b, s] of [[-0.35, 0.3, 0.22], [0.3, 0.4, 0.14], [0.2, -0.3, 0.26], [-0.45, -0.35, 0.14]]) dot(g, x + a * r, y + b * r, s * r, fade("#b4c6ea", 0.7));
}
function clouds(g, o, y, n, hue, alpha) {
  for (let i = 0; i < n; i += 1) {
    const x = o.left + o.w * ((i + o.d.next()) / n), s = 1.6 + o.d.next() * 2.6, up = y + (o.d.next() - 0.5) * o.h * 0.2;
    for (const [a, b, r] of [[-1.2, 0, 0.7], [0, 0.35, 1], [1.2, 0.05, 0.75], [2.1, -0.1, 0.45]]) oval(g, x + a * s * 0.8, up + b * s * 0.5, r * s, r * s * 0.42, fade(hue, alpha));
  }
}
// The sea in bands of waves, each with a pale crest.
function waves(g, o, from, rows, hues, seed) {
  for (let i = 0; i < rows; i += 1) {
    const w = wave(seed + i * 3), y = o.bottom + o.h * from * (1 - i / rows);
    const pts = [];
    for (let x = o.left; x <= o.right + 0.4; x += 0.4) pts.push([x, y + w(x * 0.5) * 0.35 + Math.abs(w(x * 1.4 + 7)) * 0.22]);
    poly(g, [[o.left, o.bottom - 1], ...pts, [o.right + 0.4, o.bottom - 1]], hues[i % hues.length]);
    line(g, pts, 0.07, fade("#d8f4ff", 0.3 + 0.1 * i));
  }
}

// ---------- the rooms ----------

// The stretches of wall behind the floors: one bay every eight units from the middle, so left and right mirror.
function baysOf(map) {
  const n = Math.ceil(map.half / 8);
  return Array.from({ length: n * 2 + 1 }, (_, i) => ({ x: (i - n) * 8, i: i - n })).filter((b) => Math.abs(b.x) < map.half + 1);
}
function bricks(g, x0, x1, y0, y1, d, hue) {
  for (let y = y0, r = 0; y < y1; y += 0.62, r += 1) for (let x = x0 - (r % 2) * 0.65; x < x1; x += 1.3) {
    if (!d.chance(0.34)) continue;
    const a = Math.max(x0, x + 0.04), b = Math.min(x1, x + 1.24);
    if (b - a > 0.2) rect(g, a, b, y + 0.04, Math.min(y1, y + 0.56), fade(d.chance(0.5) ? lighter(hue, 0.18) : darker(hue, 0.2), 0.4), 0.08);
  }
}
// A deep round window with the sea and a star in it.
function porthole(g, x, y, r = 1.15) {
  dot(g, x, y, r + 0.3, C.brassDeep);
  dot(g, x, y, r + 0.2, C.brass);
  g.save();
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.clip();
  g.fillStyle = vertical(g, y - r, y + r, ["#0f3a58", "#2a6a90", "#22407e", "#101a4a"]);
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
  for (const [a, b] of [[-0.4, 0.5], [0.3, 0.7], [0.55, 0.3]]) dot(g, x + a * r, y + b * r, 0.05, "#ffffff");
  for (const h of [-0.15, -0.42, -0.68]) line(g, [[x - r, y + h * r], [x - r * 0.4, y + (h + 0.09) * r], [x + r * 0.2, y + h * r], [x + r, y + (h + 0.08) * r]], 0.06, fade("#c8f0ff", 0.6));
  poly(g, [[x - r, y + r * 0.2], [x - r * 0.2, y + r], [x + r * 0.1, y + r], [x - r, y - r * 0.1]], fade("#ffffff", 0.14));
  g.restore();
  for (let k = 0; k < 6; k += 1) dot(g, x + Math.cos((k / 6) * TAU) * (r + 0.24), y + Math.sin((k / 6) * TAU) * (r + 0.24), 0.06, C.brassDeep);
}
const chair = (g, x, y, s, hue) => {
  rect(g, x - 0.38, x + 0.38, y + 0.52, y + 0.66, hue, 0.05);
  for (const q of [-0.3, 0.3]) line(g, [[x + q, y], [x + q, y + 0.54]], 0.1, darker(hue, 0.25));
  rect(g, x + s * 0.34 - 0.06, x + s * 0.34 + 0.06, y + 0.5, y + 1.5, hue, 0.04);
  for (const q of [0.9, 1.2]) rect(g, x + s * 0.34 - 0.09, x + s * 0.34 + 0.09, y + q, y + q + 0.12, lighter(hue, 0.2));
};
function barrel(g, x, y, s = 1) {
  shape(g, [[x - 0.42 * s, y + 0.04], [x - 0.56 * s, y + 0.6 * s], [x - 0.42 * s, y + 1.16 * s], [x + 0.42 * s, y + 1.16 * s], [x + 0.56 * s, y + 0.6 * s], [x + 0.42 * s, y + 0.04]], "#9a6a46");
  for (const h of [0.3, 0.9]) rect(g, x - 0.54 * s, x + 0.54 * s, y + h * s - 0.05, y + h * s + 0.05, "#5b6a80");
  for (const q of [-0.2, 0.16]) line(g, [[x + q * s, y + 0.1], [x + q * s, y + 1.1 * s]], 0.03, fade("#3a2418", 0.6));
}
function coil(g, x, y, r) {
  for (let k = 0; k < 3; k += 1) { g.strokeStyle = k % 2 ? darker(C.rope, 0.2) : C.rope; g.lineWidth = 0.13; g.beginPath(); g.arc(x, y, r - k * 0.14, 0, TAU); g.stroke(); }
}
function gear(g, x, y, r, teeth, hue) {
  const pts = [];
  for (let k = 0; k < teeth * 4; k += 1) { const a = (k / (teeth * 4)) * TAU, q = k % 4 < 2 ? r : r * 0.82; pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); }
  poly(g, pts, hue);
  dot(g, x, y, r * 0.6, darker(hue, 0.35));
  for (let k = 0; k < 3; k += 1) line(g, [[x + Math.cos(k * 1.05) * r * 0.65, y + Math.sin(k * 1.05) * r * 0.65], [x - Math.cos(k * 1.05) * r * 0.65, y - Math.sin(k * 1.05) * r * 0.65]], r * 0.14, hue);
  dot(g, x, y, r * 0.2, lighter(hue, 0.5));
}

// What stands in a bay, from the door at the bottom to the works under the lamp.
const FILL = [
  (g, x, y) => { barrel(g, x - 1.7, y); barrel(g, x - 0.5, y); barrel(g, x - 1.1, y + 1.16, 0.9); coil(g, x + 1.5, y + 2.2, 0.62); line(g, [[x + 1.5, y + 2.8], [x + 1.5, y + 3.1]], 0.09, C.brass); rect(g, x + 0.9, x + 2.3, y, y + 0.7, C.wood, 0.05); },
  (g, x, y) => { // the stove, one cup
    rect(g, x - 1.9, x - 0.2, y + 0.16, y + 1.5, "#33405c", 0.12);
    rect(g, x - 1.55, x - 0.55, y + 0.4, y + 1, "#ff8a3c", 0.1);
    for (const q of [-1.3, -1.05, -0.8]) line(g, [[x + q, y + 0.4], [x + q, y + 1]], 0.07, "#33405c");
    rect(g, x - 1.25, x - 0.85, y + 1.5, y + 3.55, "#2a344c");
    oval(g, x - 1.5, y + 1.78, 0.34, 0.27, C.red);
    line(g, [[x - 1.76, y + 1.98], [x - 1.5, y + 2.24], [x - 1.24, y + 1.98]], 0.06, "#20283c");
    rect(g, x + 0.7, x + 2.5, y + 0.82, y + 0.96, C.wood, 0.03);
    for (const q of [0.85, 2.35]) line(g, [[x + q, y], [x + q, y + 0.84]], 0.12, darker(C.wood, 0.2));
    rect(g, x + 1.4, x + 1.7, y + 0.96, y + 1.26, C.white, 0.05);
  },
  (g, x, y) => { // one bunk with a patched blanket, a lamp that is out
    rect(g, x - 2.4, x + 1.2, y + 0.42, y + 0.66, C.wood, 0.05);
    for (const q of [-2.3, 1.1]) rect(g, x + q - 0.1, x + q + 0.1, y, y + 1.35, darker(C.wood, 0.2), 0.04);
    shape(g, [[x - 1.6, y + 1.05], [x + 1.05, y + 1], [x + 1.1, y + 0.62], [x - 1.6, y + 0.62]], "#3f78a8");
    for (const [q, c] of [[-1.0, C.red], [-0.2, "#e8c56a"], [0.5, "#7fb89a"]]) rect(g, x + q, x + q + 0.42, y + 0.68, y + 0.98, c, 0.03);
    oval(g, x - 1.95, y + 0.92, 0.4, 0.22, C.white);
    rect(g, x + 1.8, x + 2.4, y, y + 0.9, darker(C.wood, 0.1), 0.04);
  },
  (g, x, y) => { // two chairs: one worn, one new
    chair(g, x - 1.3, y, -1, C.wood);
    chair(g, x + 1.3, y, 1, "#c98a5a");
    rect(g, x - 0.55, x + 0.55, y + 0.9, y + 1.02, C.wood, 0.03);
    line(g, [[x, y], [x, y + 0.9]], 0.14, darker(C.wood, 0.25));
    for (let i = 0; i < 9; i += 1) rect(g, x - 0.4 + (i % 3) * 0.28, x - 0.18 + (i % 3) * 0.28, y + 1.02 + Math.floor(i / 3) * 0.1, y + 1.1 + Math.floor(i / 3) * 0.1, i % 2 ? C.white : C.red);
  },
  (g, x, y, d) => { // the days, counted on the wall
    rect(g, x - 2.3, x + 2.3, y + 1.2, y + 3.05, fade(C.dark, 0.34), 0.1);
    for (let k = 0; k < 24; k += 1) {
      const q = x - 2.05 + (k % 8) * 0.55, h = y + 1.4 + Math.floor(k / 8) * 0.55;
      for (let i = 0; i < 4; i += 1) line(g, [[q + i * 0.09, h], [q + i * 0.09 + (d.next() - 0.5) * 0.03, h + 0.34]], 0.035, fade(C.white, 0.75));
      line(g, [[q - 0.05, h + 0.04], [q + 0.33, h + 0.3]], 0.035, fade(C.white, 0.75));
    }
    barrel(g, x + 1.9, y, 0.9);
  },
  (g, x, y) => { // the book of the light, and a ship in a bottle
    rect(g, x - 1.5, x + 1.5, y + 0.95, y + 1.1, C.wood, 0.03);
    for (const q of [-1.3, 1.3]) line(g, [[x + q, y], [x + q, y + 0.95]], 0.13, darker(C.wood, 0.25));
    poly(g, [[x - 1, y + 1.12], [x - 0.35, y + 1.28], [x + 0.3, y + 1.12], [x + 0.3, y + 1.2], [x - 0.35, y + 1.38], [x - 1, y + 1.2]], C.white);
    oval(g, x + 0.95, y + 1.34, 0.42, 0.22, fade("#bfe8ff", 0.5));
    poly(g, [[x + 0.75, y + 1.25], [x + 1.1, y + 1.25], [x + 0.93, y + 1.5]], C.white);
    rect(g, x - 2.3, x + 2.3, y + 2.3, y + 2.4, C.wood);
    for (let i = 0; i < 9; i += 1) rect(g, x - 2.1 + i * 0.42, x - 1.75 + i * 0.42, y + 2.4, y + 2.95 + (i % 3) * 0.12, ["#c94a48", "#3f78a8", "#e0b04a", "#5a8a70"][i % 4], 0.03);
  },
  (g, x, y) => { gear(g, x - 1.1, y + 1.9, 1.25, 11, C.brass); gear(g, x + 0.95, y + 2.5, 0.8, 8, "#b98a4a"); gear(g, x + 1.1, y + 1.05, 0.62, 7, "#8fa0b8"); line(g, [[x + 2.3, y + 0.8], [x + 2.3, y + 3.5]], 0.07, C.rope); rect(g, x + 2.05, x + 2.55, y + 0.35, y + 0.9, "#5b6a80", 0.06); },
];
const WALLS = [["#2f5468", "#3f6d80"], ["#574d5e", "#76687a"], ["#2f4f74", "#40668e"], ["#4d5566", "#667186"], ["#3b5a5c", "#517678"], ["#5a4c50", "#7a6668"], ["#33496e", "#48628c"], ["#4a4868", "#625f88"]];

const stone = {
  straight: true, base: ["#8c9cb0", "#74849c", "#58677f", "#34425a"], light: "#d6e4f2", shade: "#0c1428", grain: 0.5, edge: 0.4, edgeAlpha: 0.3,
  details(g, o) {
    for (const f of o.map.floors) for (let x = Math.ceil(f.x0 / 1.5) * 1.5; x < f.x1; x += 1.5) line(g, [[x, f.y - SLAB], [x, f.y - 0.13]], 0.05, fade(C.dark, 0.45));
    for (let y = -1.2; y > o.bottom; y -= 0.9) for (let x = o.left + (Math.round(y * 5) % 2) * 0.8; x < o.right; x += 1.9) rect(g, x + 0.05, x + 1.8, y, y + 0.8, fade(C.dark, 0.2), 0.12);
  },
};
const planks = {
  ...stone, base: ["#c08a55", "#a87446", "#6a4a34", "#2a2030"], light: "#ffe2ac", shade: "#1a1020",
  details(g, o) {
    for (const f of o.map.floors) for (let x = Math.ceil(f.x0); x < f.x1; x += 1) line(g, [[x, f.y - SLAB], [x, f.y - 0.13]], 0.05, fade("#2a1810", 0.5));
  },
};
// The floors as pieces of ground, and what is outside of the tower. Only for the picture.
const pieces = (map) => [
  ...map.floors.filter((f) => f.level > 0).map((f) => ({ x0: f.x0, x1: f.x1, y0: f.y - SLAB, y1: f.y })),
  { x0: -map.half, x1: map.half, y0: -6, y1: 0 }, { x0: -map.half, x1: map.half, y0: map.top, y1: map.top + 6 },
  { x0: -map.half - 9, x1: -map.half, y0: -6, y1: map.top + 6 }, { x0: map.half, x1: map.half + 9, y0: -6, y1: map.top + 6 },
];
// Red and white rings on the outside, where the ground goes on past the walls.
function rings(g, o) {
  for (const s of [-1, 1]) for (let y = -6, k = 0; y < o.map.top + 6; y += 4, k += 1) if (k % 2) rect(g, s > 0 ? o.map.half + 0.5 : -o.map.half - 9, s > 0 ? o.map.half + 9 : -o.map.half - 0.5, y, y + 4, fade(C.red, 0.6));
}

const shared = {
  hide: { // a cupboard with a raincoat in it
    size: [2.2, 2.8],
    draw(g) {
      rect(g, -0.9, 0.9, 0, 2.6, C.wood, 0.08);
      rect(g, -0.72, 0.72, 0.12, 2.46, C.dark, 0.05);
      shape(g, [[-0.5, 2.05], [-0.1, 2.05], [0.05, 0.9], [-0.65, 0.9]], "#f0c040");
      dot(g, -0.3, 2.16, 0.17, "#f0c040");
      poly(g, [[0.14, 2.5], [0.88, 2.5], [0.88, 0.1], [0.14, 0.1]], lighter(C.wood, 0.15));
      for (const y of [0.35, 1.45]) rect(g, 0.28, 0.76, y, y + 0.85, darker(C.wood, 0.1), 0.04);
      dot(g, 0.25, 1.3, 0.07, C.brass);
      line(g, [[-0.92, 2.6], [0.92, 2.6]], 0.1, lighter(C.wood, 0.45));
    },
  },
  crate: { // a chest of the sea
    size: [1.4, 1.3],
    draw(g) {
      rect(g, -0.6, 0.6, 0, 0.72, vertical(g, 0, 0.72, ["#8a5a3c", "#b57a4e"]), 0.05);
      shape(g, [[-0.6, 0.7], [-0.55, 0.98], [-0.3, 1.12], [0.3, 1.12], [0.55, 0.98], [0.6, 0.7]], "#c98a5a");
      for (const x of [-0.42, 0.42]) rect(g, x - 0.07, x + 0.07, 0, 1.08, C.brass);
      rect(g, -0.13, 0.13, 0.5, 0.82, "#ffe2a0", 0.04);
      dot(g, 0, 0.66, 0.05, C.dark);
      line(g, [[-0.5, 1.09], [0.5, 1.09]], 0.05, "#ffdcae");
    },
  },
  gull: {
    size: [2.4, 1.2],
    draw(g) {
      line(g, [[-1.1, 0.75], [-0.5, 1], [0, 0.55], [0.5, 1], [1.1, 0.75]], 0.16, "#dfe9f5");
      oval(g, 0, 0.52, 0.32, 0.16, "#ffffff");
      poly(g, [[0.3, 0.58], [0.55, 0.5], [0.3, 0.46]], "#ffb24a");
    },
  },
};

export const lighthouse = {
  expose: [1.25, 1.27, 1.25],
  night: { sky: [0.75, 0.8, 0.92], far: [0.55, 0.62, 0.78], mid: [0.42, 0.48, 0.64], back: [0.21, 0.23, 0.33], play: [0.25, 0.27, 0.36], things: [0.25, 0.26, 0.35] },
  day: { back: [0.72, 0.74, 0.78] },
  air: { count: 30, hue: [0.8, 0.92, 1], size: 0.08, drift: [0.12, 0.04], sway: 0.6, opacity: 0.4, twinkle: 0.7 },
  pulse: (t, calm) => 0.92 + (calm ? 0.02 : 0.05) * Math.sin(t * 1.6),

  sky(g, o) {
    nightSky(g, o, ["#123a5a", "#15305e", "#101f4c", "#080d28"]);
    moonAt(g, o.left + o.w * 0.3, o.bottom + o.h * 0.74, 2.6);
    clouds(g, o, o.bottom + o.h * 0.6, 7, "#46619a", 0.4);
  },
  far(g, o) {
    waves(g, o, 0.36, 5, ["#173f63", "#143a58", "#1a4a68", "#123450", "#1d5270"], 5);
    // The road of the moon on the water.
    for (let i = 0; i < 26; i += 1) { const y = o.bottom + o.h * 0.34 * o.d.next(); oval(g, o.left + o.w * 0.3 + (o.d.next() - 0.5) * 5, y, 0.4 + o.d.next() * 0.9, 0.06, fade("#e6f2ff", 0.6)); }
  },
  mid(g, o) { // rocks round the foot of the tower
    const w = wave(17);
    const pts = [];
    for (let x = o.left; x <= o.right + 0.6; x += 0.6) pts.push([x, o.bottom + o.h * 0.1 + Math.abs(w(x * 0.35)) * 3.4 + w(x * 1.6) * 0.4]);
    poly(g, [[o.left, o.bottom - 1], ...pts, [o.right + 0.6, o.bottom - 1]], vertical(g, o.bottom, o.bottom + o.h * 0.25, ["#101a30", "#2a3a58", "#3d5274"]));
    line(g, pts, 0.1, fade("#a8c4e4", 0.5));
  },

  back(g, o) {
    const { map, d } = o, gap = map.floorGap;
    for (let no = 0; no < map.levels; no += 1) {
      const y = no * gap, y1 = y + gap, wall = WALLS[no % WALLS.length];
      rect(g, -map.half, map.half, y, y1, vertical(g, y, y1, [wall[0], wall[1]]));
      bricks(g, -map.half, map.half, y, y1, d, wall[0]);
      for (const b of baysOf(map)) {
        if ((b.i + no) % 2) porthole(g, b.x, y + 2.05);
        else if (b.x || no !== 6) FILL[(no + Math.abs(b.i)) % FILL.length](g, b.x, y, d);
        rect(g, b.x + 3.72, b.x + 4.28, y, y1, darker(wall[0], 0.28)); // a pillar between two bays
        line(g, [[b.x + 3.8, y], [b.x + 3.8, y1]], 0.08, fade("#ffffff", 0.16));
      }
      rect(g, -map.half, map.half, y1 - 0.78, y1 - 0.42, fade(C.dark, 0.35));
    }
  },

  play(g, o) {
    const { map } = o;
    for (const { x, y } of decorSpots(o, { every: 14, room: 1 })) { rect(g, x - 0.26, x + 0.26, y, y + 0.44, "#6b7a92", 0.05); g.strokeStyle = "#b9c6d8"; g.lineWidth = 0.06; g.beginPath(); g.arc(x, y + 0.44, 0.24, 0, Math.PI); g.stroke(); } // a bucket under a leak
    paintGround(g, { ...o, map: { ...map, solids: pieces(map) } }, stone);
    rings(g, o);
    paintLadders(g, o, { rail: C.brass, rung: "#ffe2a0" });
    paintLips(g, o, { color: "#eef6ff" });
  },

  glow(g, o) {
    const { map } = o, gap = map.floorGap;
    for (let no = 0; no < map.levels; no += 1) for (const b of baysOf(map)) {
      const y = no * gap;
      if ((b.i + no) % 2) puff(g, b.x, y + 2.05, 2, "#8fc8ff", 0.2);
      else if ((no + Math.abs(b.i)) % FILL.length === 1 && (b.x || no !== 6)) { puff(g, b.x - 1.05, y + 0.8, 1.8, "#ff8a3c", 0.4); rect(g, b.x - 1.55, b.x - 0.55, y + 0.4, y + 1, fade("#ff9a4a", 0.5), 0.1); }
    }
  },

  movers({ map, d }) {
    return [0, 1].map((i) => ({ thing: "gull", x: d.next() * 24 - 12, y: map.top * (0.4 + 0.25 * i), z: -24, follow: 0.8, drift: [i ? -0.7 : 0.9, 0], bob: 0.5, pace: 0.7, kind: "far", night: [0.75, 0.8, 0.9] }));
  },

  things: { ...things({ wood: C.wood, frame: "#3a4a64", cap: C.red, metal: C.brass, blocks: ["#c94a48", "#3f78a8", "#e0b04a"] }), ...shared },
};

// ---------- the lantern room ----------

// The Great Lamp: brass, rings of cut glass, and behind them a small blue light that waits.
const lampSize = (map) => ({ y: map.top * 0.5, h: map.top * 0.86, w: 5.4 });
function greatLamp(g, map) {
  const { y, h, w } = lampSize(map), y0 = y - h / 2, y1 = y + h / 2;
  poly(g, [[-w * 0.75, 0], [w * 0.75, 0], [w * 0.5, y0 + 0.4], [-w * 0.5, y0 + 0.4]], vertical(g, 0, y0 + 0.4, ["#5a4420", C.brass]));
  const side = (s) => [[s * w * 0.62, y0], [s * w, y0 + h * 0.3], [s * w * 1.06, y], [s * w, y0 + h * 0.7], [s * w * 0.6, y1]];
  const glassy = [...side(1), ...side(-1).reverse()];
  shape(g, glassy, "#1b2c58");
  shape(g, glassy.map(([a, b]) => [a * 0.94, y + (b - y) * 0.97]), round(g, 0, y, 0.3, h * 0.6, ["#5f8fd8", "#2f4c90", "#1c2c60", "#141f48"]));
  for (let k = 1; k < 13; k += 1) { // the rings of cut glass
    const q = y0 + (h * k) / 13, r = w * (0.62 + 0.42 * Math.sin((k / 13) * Math.PI));
    line(g, [[-r * 0.95, q], [-r * 0.4, q - 0.18], [r * 0.4, q - 0.18], [r * 0.95, q]], 0.1, fade("#bcd8ff", 0.55));
    line(g, [[-r * 0.9, q + 0.14], [-r * 0.4, q - 0.04]], 0.07, fade("#ffffff", 0.45));
  }
  for (const s of [-1, -0.45, 0.45, 1]) line(g, [[s * w * 0.6, y0], [s * w * 1.02, y], [s * w * 0.58, y1]], 0.2, C.brassDeep);
  dot(g, 0, y, 1.5, fade("#0a1030", 0.6));
  rect(g, -w * 0.72, w * 0.72, y0 - 0.25, y0 + 0.3, C.brass, 0.12);
  rect(g, -w * 0.66, w * 0.66, y1 - 0.25, y1 + 0.35, C.brass, 0.12);
  line(g, [[-w * 0.6, y1 + 0.26], [w * 0.6, y1 + 0.26]], 0.08, "#ffe9b0");
}

export const lantern = {
  expose: [1.24, 1.25, 1.3],
  night: { sky: [0.8, 0.82, 0.95], far: [0.6, 0.62, 0.8], mid: [0.45, 0.46, 0.62], back: [0.25, 0.26, 0.38], play: [0.25, 0.25, 0.36], things: [0.25, 0.25, 0.35] },
  day: { back: [0.72, 0.72, 0.8] },
  air: { count: 34, hue: [0.7, 0.82, 1], size: 0.09, drift: [0.03, 0.1], sway: 0.7, opacity: 0.5, twinkle: 0.9 },
  pulse: (t, calm) => 0.88 + (calm ? 0.03 : 0.1) * Math.sin(t * 1.1),

  sky(g, o) {
    nightSky(g, o, ["#1c2f6e", "#16225a", "#0d143e", "#05071c"]);
    clouds(g, o, o.bottom + o.h * 0.2, 9, "#4a5a9c", 0.45); // so high that the clouds lie under it
  },
  far(g, o) {
    // The worlds far below: every one of them is a small dark ball with one last light.
    for (const [q, h, r, hue] of [[0.08, 0.34, 1.7, "#5a6ab8"], [0.24, 0.6, 1.2, "#8a5ab0"], [0.4, 0.3, 1.4, "#b0604a"], [0.6, 0.56, 1.3, "#4a90a0"], [0.76, 0.3, 1.8, "#5a9a5a"], [0.92, 0.62, 1.2, "#b89a4a"]]) {
      const x = o.left + o.w * q, y = o.bottom + o.h * h;
      dot(g, x, y, r, round(g, x - r * 0.4, y + r * 0.4, 0, r * 1.7, [lighter(hue, 0.25), darker(hue, 0.3), "#10142c"]));
      dot(g, x + r * 0.2, y - r * 0.1, 0.1, "#ffe08a");
    }
    clouds(g, o, o.bottom + o.h * 0.06, 8, "#39478a", 0.7);
  },
  mid(g, o) { // the balcony outside
    const y = o.bottom + o.h * 0.16;
    rect(g, o.left, o.right, o.bottom - 1, y, "#141c3c");
    for (let x = o.left; x < o.right; x += 1.1) line(g, [[x, y], [x, y + 1.5]], 0.09, "#33406e");
    for (const h of [0.75, 1.5]) line(g, [[o.left, y + h], [o.right, y + h]], 0.13, "#4a5a90");
  },

  back(g, o) {
    const { map } = o, half = map.half, top = map.top;
    // Glass all round: thin, so the night stands behind it, in brass bars that lean together to the roof.
    rect(g, -half, half, 0, top, vertical(g, 0, top, [fade("#26407e", 0.62), fade("#1a2a60", 0.5), fade("#121a44", 0.7)]));
    for (let x = -half; x < half; x += 6.5) poly(g, [[x + 0.6, 0], [x + 2, 0], [x + 5.4, top], [x + 4, top]], fade("#cfe4ff", 0.07));
    for (let x = -half; x <= half + 0.1; x += 6.5) { line(g, [[x, 0], [x, top]], 0.36, C.brassDeep); line(g, [[x - 0.08, 0], [x - 0.08, top]], 0.1, C.brass); }
    for (let y = map.floorGap; y < top; y += map.floorGap) { line(g, [[-half, y - 0.9], [half, y - 0.9]], 0.2, C.brassDeep); line(g, [[-half, y - 0.85], [half, y - 0.85]], 0.06, C.brass); }
    for (let x = -half; x < half; x += 6.5) for (let y = 0; y < top; y += map.floorGap * 2) line(g, [[x, y], [x + 6.5, y + map.floorGap * 2 - 0.9]], 0.06, fade(C.brass, 0.35));
    rect(g, -half, half, 0, 0.9, "#2b3560");
    line(g, [[-half, 0.9], [half, 0.9]], 0.12, C.brass);
    for (const s of [-1, 1]) { // six empty places, one for every relic: somebody else once stood here with them
      for (let k = 0; k < 3; k += 1) { const x = s * (9.6 + k * 4.4); rect(g, x - 0.7, x + 0.7, 0, 1.25, "#3d4a7c", 0.06); rect(g, x - 0.85, x + 0.85, 1.25, 1.45, C.brass, 0.04); }
    }
    greatLamp(g, map);
  },

  play(g, o) {
    const { map } = o;
    paintGround(g, { ...o, map: { ...map, solids: pieces(map) } }, planks);
    paintLadders(g, o, { rail: C.brass, rung: "#ffe9b8" });
    for (const f of map.floors) if (f.level > 0) line(g, [[f.x0 + 0.1, f.y - 0.3], [f.x1 - 0.1, f.y - 0.3]], 0.09, fade(C.brass, 0.9));
    paintLips(g, o, { color: "#fff2d4" });
  },

  glow(g, o) {
    const { y } = lampSize(o.map);
    puff(g, 0, y, 7, "#3f7fe8", 0.3);
    puff(g, 0, y, 2.4, C.blue, 0.5);
    dot(g, 0, y, 0.34, "#d8ecff");
    for (let x = -o.map.half; x <= o.map.half; x += 6.5) puff(g, x, o.map.top * 0.6, 2.4, "#6f9cf0", 0.08);
  },

  things: { ...things({ wood: C.wood, frame: "#3a3a5a", cap: "#6f8ff0", spots: "#e6f0ff", metal: C.brass, blocks: ["#6f8ff0", "#e0b04a", "#c94a48"] }), ...shared },
};
