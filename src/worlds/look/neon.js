// NEON: inside an arcade machine. Black glass, pink and blue tubes, a striped sun over a grid, a city of lights.

import { darker, dot, fade, level, lighter, line, outlines, pathOf, poly, puff, rect, vertical } from "../paint.js";
import { decorSpots, paintGround, paintHollows, paintLadders } from "./common.js";
import { things } from "./things.js";

const C = { cyan: "#35f0ff", pink: "#ff3fa8", violet: "#8f5fff", lime: "#b6ff4a", sun: "#ffd24a", black: "#0d0820" };
const PIX = {
  cat: ["x.....x", "xx...xx", "xxxxxxx", "x.xxx.x", "xxxxxxx", "xx.x.xx", ".xxxxx."],
  bird: ["...xxx....", "..xxxxxx..", "xxx.xxxxx.", "..xxxxxxxx", "..xxxxxx..", "...x..x..."],
  heart: [".xx.xx.", "xxxxxxx", "xxxxxxx", ".xxxxx.", "..xxx..", "...x..."],
  star: ["...x...", "...x...", ".xxxxx.", "..xxx..", ".xx.xx.", ".x...x."],
};
function pixels(g, name, x, y, s, color) {
  const rows = PIX[name], h = rows.length, w = rows[0].length;
  g.fillStyle = color;
  rows.forEach((row, j) => [...row].forEach((c, i) => { if (c === "x") g.fillRect(x + (i - w / 2) * s, y + (h / 2 - j - 1) * s, s * 0.94, s * 0.94); }));
}
// A tube of light.
function tube(g, path, color, w = 0.1) {
  g.strokeStyle = fade(color, 0.16);
  g.lineWidth = w * 7;
  g.stroke(path);
  g.strokeStyle = fade(color, 0.3);
  g.lineWidth = w * 3.4;
  g.stroke(path);
  g.strokeStyle = color;
  g.lineWidth = w * 1.5;
  g.stroke(path);
  g.strokeStyle = lighter(color, 0.75);
  g.lineWidth = w * 0.6;
  g.stroke(path);
}
const pathFrom = (points) => { const p = new Path2D(); points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); return p; };

const ground = {
  straight: true, base: ["#3a2a6d", "#2a1d55", "#1f1545", "#150e33", "#0d0820"],
  light: "#6f5fd0", shade: "#05020f", grain: 0.3, edge: 1, edgeAlpha: 0.3,
  details(g, o) {
    for (let x = Math.floor(o.left); x < o.right; x += 1.1) line(g, [[x, o.bottom], [x, o.top]], 0.05, fade("#0a0518", 0.6));
    for (let y = Math.floor(o.bottom); y < o.top; y += 1.1) line(g, [[o.left, y], [o.right, y]], 0.05, fade("#0a0518", 0.6));
    for (let i = 0; i < o.w * 1.4; i += 1) {
      const x = Math.floor(o.d.next() * o.w / 1.1) * 1.1 + Math.floor(o.left), y = Math.floor(o.d.next() * o.h / 1.1) * 1.1 + Math.floor(o.bottom);
      rect(g, x + 0.05, x + 1.05, y + 0.05, y + 1.05, fade(o.d.pick(["#6f4fd0", "#35a0ff", "#ff3fa8"]), 0.12));
    }
  },
};

const FRAME = 0.35; // how far the frame of the machine covers the end of the floors
// The gates at the two sides: one at the end of each floor that reaches a side.
const gates = (map) => (map.env.wrap ? [-1, 1].flatMap((s) => [...new Set(map.floors.filter((f) => Math.max(Math.abs(f.x0), Math.abs(f.x1)) >= map.half - 0.1).map((f) => f.y))].map((y) => ({ s, y }))) : []);

export const neon = {
  tileHues: ["#35f0ff", "#ff4fae"], // the tiles that the two teams light
  day: { sky: [0.95, 0.95, 0.95], far: [0.9, 0.9, 0.9], mid: [0.8, 0.8, 0.84] },
  expose: [1.12, 1.12, 1.12],
  night: { sky: [0.62, 0.58, 0.7], far: [0.56, 0.52, 0.66], mid: [0.42, 0.38, 0.5], back: [0.3, 0.28, 0.38], play: [0.32, 0.29, 0.42], things: [0.3, 0.27, 0.38] },
  air: { count: 34, hue: [0.6, 0.8, 1], size: 0.1, drift: [0, 0.8], sway: 0.1, opacity: 0.8, twinkle: 0.8, add: true },
  pulse: (t, calm) => 0.92 + (calm ? 0.03 : 0.07) * Math.sin(t * 3),

  sky(g, o) {
    const { d } = o;
    g.fillStyle = vertical(g, o.bottom, o.top, ["#0a0420", "#1c0a45", "#4a1470", "#a01f7f", "#ff5f7a"]);
    g.fillRect(o.left, o.bottom, o.w, o.h);
    for (let i = 0; i < 240; i += 1) {
      const s = d.chance(0.12) ? 0.14 : 0.07;
      g.fillStyle = fade(d.pick(["#ffffff", "#8fe0ff", "#ffb0e0"]), 0.4 + d.next() * 0.6);
      g.fillRect(o.left + d.next() * o.w, o.bottom + o.h * (0.42 + d.next() * 0.58), s, s);
    }
    // The striped sun.
    const x = o.left + o.w * 0.5, y = o.bottom + o.h * 0.52, r = 6.6;
    puff(g, x, y, r * 2.2, "#ff4f9a", 0.7);
    g.save();
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.clip();
    g.fillStyle = vertical(g, y - r, y + r, ["#ffe66a", "#ffab4a", "#ff5f7a", "#e02f9f"]);
    for (let k = 0, top = y + r; top > y - r; k += 1) {
      const h = k < 1 ? r * 0.95 : 0.85 - k * 0.055;
      g.fillRect(x - r, top - h, 2 * r, h);
      top -= h + 0.1 + k * 0.055;
    }
    g.restore();
  },

  far(g, o) {
    const { d } = o;
    // The grid that runs to the horizon, and wire mountains on it.
    const hy = o.bottom + o.h * 0.3, cx = o.left + o.w / 2;
    for (const [k, amp] of [[0, 4.2], [1, 2.8]]) for (const s of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 14; i += 1) pts.push([cx + s * (5.5 + k * 4 + i * 1.9), hy + (i ? (0.35 + d.next() * 0.65) * amp * Math.min(1, i / 4) : 0)]);
      poly(g, [...pts, [cx + s * 40, hy], [cx + s * 5, hy]], k ? "#2a0f55" : "#1c0a40");
      line(g, pts, 0.1, k ? C.pink : C.violet);
      for (const [px, py] of pts) line(g, [[px, py], [px - s * 0.9, hy]], 0.05, fade(k ? C.pink : C.violet, 0.55));
    }
    g.fillStyle = vertical(g, o.bottom, hy, ["#3a1070", "#12062e"]);
    g.fillRect(o.left, o.bottom, o.w, hy - o.bottom);
    for (let i = -26; i <= 26; i += 1) line(g, [[cx + i * 0.7, hy], [cx + i * 4.2, o.bottom]], 0.06, fade(C.pink, 0.75));
    for (let k = 0; k < 11; k += 1) { const y = hy - (hy - o.bottom) * (k / 11) ** 2; line(g, [[o.left, y], [o.right, y]], 0.04 + k * 0.012, fade(C.pink, 0.8)); }
    line(g, [[o.left, hy], [o.right, hy]], 0.14, "#ffd0f0");
  },

  mid(g, o) {
    const { d } = o;
    // Towers with windows, signs on some.
    for (let i = 0; i < 17; i += 1) {
      const t = (i + d.next() * 0.6) / 17, x = o.left + o.w * t, w = 1.1 + d.next() * 1.2;
      const side = Math.abs(t - 0.5) * 2, h = o.h * (0.12 + side ** 1.4 * 0.62 * (0.7 + d.next() * 0.4));
      rect(g, x - w, x + w, o.bottom, o.bottom + h, vertical(g, o.bottom, o.bottom + h, ["#2a1a5f", "#160c38"]));
      const hue = d.pick([C.cyan, C.pink, C.violet]);
      line(g, [[x - w, o.bottom], [x - w, o.bottom + h], [x + w, o.bottom + h], [x + w, o.bottom]], 0.08, hue);
      for (let yy = o.bottom + 0.6; yy < o.bottom + h - 0.8; yy += 0.75) for (let k = -w + 0.35; k < w - 0.3; k += 0.55) if (d.chance(0.5)) rect(g, x + k, x + k + 0.28, yy, yy + 0.36, fade(d.pick(["#ffd98a", "#8fe0ff", "#ff8fd0"]), 0.85));
      if (h > 7 && d.chance(0.6)) {
        rect(g, x - w * 0.75, x + w * 0.75, o.bottom + h * 0.62, o.bottom + h * 0.62 + 2.1, "#0d0820");
        pixels(g, d.pick(["heart", "star", "bird", "cat"]), x, o.bottom + h * 0.62 + 1.05, 0.17, hue);
      }
    }
  },

  back(g, o) {
    paintHollows(g, o, { color: "#1f1545", light: "#6f5fd0" });
  },

  play(g, o) {
    const { map, d } = o;
    for (const { x, y } of decorSpots(o, { every: 6, room: 3 })) if (d.chance(0.7)) cabinet(g, x, y, d.pick([C.pink, C.cyan, C.violet, "#ff8a3c"]), d);
    paintGround(g, o, ground);
    for (const f of map.floors) if (f.thin) {
      rect(g, f.x0, f.x1, f.y - 0.62, f.y, vertical(g, f.y - 0.62, f.y, ["#5a4aa8", "#33256b", "#1c1240"]), 0.1);
      for (let x = Math.ceil(f.x0 * 1.1) / 1.1; x < f.x1 - 0.2; x += 0.91) line(g, [[x, f.y - 0.6], [x, f.y - 0.05]], 0.06, "#120a30");
      for (let x = Math.ceil(f.x0 * 1.1) / 1.1 + 0.45; x < f.x1 - 0.2; x += 0.91) dot(g, x, f.y - 0.3, 0.07, "#8f7fe0");
    }
    paintLadders(g, o, { rail: C.cyan, rung: C.violet });
    for (const f of map.floors) line(g, [[Math.max(f.x0, -map.half - 5) + 0.06, f.y - 0.06], [Math.min(f.x1, map.half + 5) - 0.06, f.y - 0.06]], 0.12, "#e6dcff");
  },

  glow(g, o) {
    const { map } = o;
    for (const f of map.floors) if (f.thin) {
      const hue = [C.cyan, C.pink, C.violet, C.lime][Math.round(f.y / 2.2) % 4];
      const p = new Path2D();
      p.roundRect(f.x0 + 0.05, f.y - 0.62, f.x1 - f.x0 - 0.1, 0.62, 0.12);
      tube(g, p, darker(hue, 0.25), 0.055);
    }
    if (map.solids.length) tube(g, pathOf(outlines(map.solids.map((r) => ({ ...r, x0: Math.max(r.x0, -map.half - 9), x1: Math.min(r.x1, map.half + 9), y0: r.y0 <= -5 ? -9 : r.y0 }))), false), darker(C.cyan, 0.35), 0.055);
    for (const { s, y } of gates(map)) {
      // The light of the gates falls on the floor in front of them.
      g.fillStyle = level(g, Math.min(s * (map.half - 3), s * map.half), Math.max(s * (map.half - 3), s * map.half), s > 0 ? [fade(C.lime, 0), fade(C.lime, 0.3)] : [fade(C.lime, 0.3), fade(C.lime, 0)]);
      g.fillRect(Math.min(s * (map.half - 3), s * map.half), y, 3, 3.1);
    }
  },

  // Where the sides join, the match is a picture in an arcade machine: its frame hides the way round.
  front(g, o) {
    const { map, d } = o;
    if (!map.env.wrap) return;
    for (const s of [-1, 1]) {
      const inner = map.half - FRAME, outer = map.half + 6, x0 = Math.min(s * inner, s * outer), x1 = Math.max(s * inner, s * outer);
      g.fillStyle = level(g, x0, x1, s > 0 ? ["#4b36a0", "#2a1c66", "#1a1145"] : ["#1a1145", "#2a1c66", "#4b36a0"]);
      g.fillRect(x0, o.bottom, x1 - x0, o.h);
      for (let y = o.bottom - 4; y < o.top; y += 2.4) line(g, [[s * (inner + 0.55), y], [s * (inner + 6), y + 5]], 0.5, fade("#6a52cf", 0.35));
      for (let y = o.bottom + 1; y < o.top; y += 4.4) pixels(g, d.pick(["heart", "star", "cat", "bird"]), s * (inner + 2.1), y + 2.2, 0.13, "#7d64e6");
      rect(g, Math.min(s * inner, s * (inner + 0.42)), Math.max(s * inner, s * (inner + 0.42)), o.bottom, o.top, "#8f7fe0");
      line(g, [[s * (inner + 0.05), o.bottom], [s * (inner + 0.05), o.top]], 0.1, "#cfc4ff");
      for (let y = o.bottom + 0.5; y < o.top; y += 1.1) dot(g, s * (inner + 0.24), y, 0.1, "#3a2a80");
    }
    for (const { s, y } of gates(map)) {
      const x = s * (map.half - FRAME);
      rect(g, Math.min(x, x + s * 1.9), Math.max(x, x + s * 1.9), y - 0.1, y + 3.3, "#0f0a2a", 0.25);
    }
  },

  frontGlow(g, o) {
    const { map } = o;
    if (!map.env.wrap) return;
    const inner = map.half - FRAME;
    for (const s of [-1, 1]) tube(g, pathFrom([[s * (inner + 0.55), o.bottom], [s * (inner + 0.55), o.top]]), darker(C.pink, 0.2), 0.07);
    for (const { s, y } of gates(map)) {
      const x = s * inner, p = new Path2D();
      p.roundRect(Math.min(x, x + s * 1.9), y - 0.1, 1.9, 3.4, 0.25);
      tube(g, p, darker(C.lime, 0.15), 0.07);
      for (const k of [0.45, 1.05]) tube(g, pathFrom([[x + s * k, y + 2.2], [x + s * (k + 0.42), y + 1.6], [x + s * k, y + 1]]), C.lime, 0.08);
      // A curtain of light: who goes through it comes in at the other side.
      const wide = 0.9;
      g.fillStyle = level(g, Math.min(x, x - s * wide), Math.max(x, x - s * wide), s > 0 ? [fade(C.lime, 0), fade(C.lime, 0.24)] : [fade(C.lime, 0.24), fade(C.lime, 0)]);
      g.fillRect(Math.min(x, x - s * wide), y, wide, 3.1);
    }
  },

  movers({ d, half, top }) {
    const kinds = ["cat", "bird", "heart", "star"];
    return Array.from({ length: 7 }, (_, i) => ({ thing: "pixel", variant: i % kinds.length, x: -half + (2 * half * (i + d.next())) / 7, y: 3 + d.next() * (top - 5), z: -9.6, kind: "glow", bob: 0.5, pace: 1.2, drift: [(i % 2 ? 1 : -1) * (0.5 + d.next() * 0.6), 0], scale: 0.7 + d.next() * 0.5 }));
  },

  things: {
    ...things({ wood: "#5a4aa8", frame: C.pink, metal: "#8f7fe0", cap: C.pink, spots: "#ffe0f4", trim: C.lime, blocks: ["#35c0ff", "#ff4fae", "#8f5fff"] }),
    pixel: { size: [2.4, 2.2], draw: (g, { variant }) => {
      const name = ["cat", "bird", "heart", "star"][variant], hue = [C.lime, C.cyan, C.pink, C.sun][variant];
      puff(g, 0, 1.1, 1.1, hue, 0.2);
      pixels(g, name, 0, 1.1, 0.2, fade(hue, 0.5));
    } },
    // An arcade machine whose screen is a door.
    hide: { size: [2.8, 2.9], draw(g) {
      poly(g, [[-1.15, 0], [1.15, 0], [1.15, 2.6], [0.95, 2.8], [-0.95, 2.8], [-1.15, 2.6]], "#2a1d55");
      rect(g, -1.15, -0.85, 0, 2.6, C.pink);
      rect(g, 0.85, 1.15, 0, 2.6, C.pink);
      rect(g, -0.85, 0.85, 2.3, 2.68, C.cyan, 0.05);
      for (const x of [-0.5, 0, 0.5]) pixels(g, "heart", x, 2.49, 0.045, "#0d0820");
      rect(g, -0.8, 0.8, 0.12, 2.18, "#05020f", 0.12);
      for (let y = 0.3; y < 2.1; y += 0.22) line(g, [[-0.76, y], [0.76, y]], 0.03, fade(C.violet, 0.35));
      line(g, [[-0.8, 0.12], [-0.8, 2.18], [0.8, 2.18], [0.8, 0.12]], 0.07, C.lime);
    } },
    lamp: { size: [1.6, 2.2], bulb: 0.45, draw: (g) => {
      for (const x of [-0.4, 0.4]) line(g, [[x, 2.2], [x, 0.85]], 0.04, "#8f7fe0");
      rect(g, -0.68, 0.68, 0.66, 0.88, "#5a4aa8", 0.08);
      line(g, [[-0.55, 0.62], [0.55, 0.62]], 0.1, "#e6dcff");
    } },
    post: { size: [1.6, 4.2], draw: (g) => {
      rect(g, -0.4, 0.4, 0, 0.2, "#5a4aa8", 0.05);
      rect(g, -0.1, 0.1, 0.2, 3.5, "#33256b");
      line(g, [[0, 0.3], [0, 3.3]], 0.06, C.pink);
      rect(g, -0.6, 0.6, 3.3, 3.52, "#5a4aa8", 0.08);
      line(g, [[-0.5, 3.26], [0.5, 3.26]], 0.1, "#e6dcff");
    } },
    crate: { size: [1.4, 1.3], draw(g) { // a prize block
      rect(g, -0.57, 0.57, 0, 1.12, "#ffb02c", 0.08);
      rect(g, -0.49, 0.49, 0.08, 1.04, "#ffd24a", 0.05);
      pixels(g, "star", 0, 0.56, 0.11, "#b0601c");
      for (const x of [-0.42, 0.42]) for (const y of [0.14, 0.98]) rect(g, x - 0.05, x + 0.05, y - 0.05, y + 0.05, "#b0601c");
    } },
  },
};

function cabinet(g, x, y, hue, d) {
  poly(g, [[x - 0.6, y], [x + 0.6, y], [x + 0.6, y + 1.0], [x + 0.75, y + 1.15], [x + 0.55, y + 1.3], [x + 0.55, y + 2.3], [x - 0.6, y + 2.3]], darker(hue, 0.55));
  rect(g, x - 0.6, x - 0.42, y, y + 2.3, hue);
  rect(g, x - 0.38, x + 0.5, y + 1.95, y + 2.22, lighter(hue, 0.4), 0.04);
  rect(g, x - 0.36, x + 0.46, y + 1.25, y + 1.88, "#05020f", 0.05);
  pixels(g, d.pick(["cat", "heart", "bird"]), x + 0.05, y + 1.56, 0.06, C.lime);
  dot(g, x + 0.05, y + 1.14, 0.06, "#ffd24a");
  line(g, [[x + 0.35, y + 1.08], [x + 0.35, y + 1.26]], 0.05, "#e6dcff");
  rect(g, x - 0.2, x + 0.3, y + 0.3, y + 0.62, "#0d0820", 0.04);
}
