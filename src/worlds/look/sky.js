// SKY: islands over the clouds at the first sun, turquoise and gold. Grass, small waterfalls, windmills that turn with the wind, balloons.

import { dot, fade, lighter, line, oval, poly, puff, rect, round, shape, vertical } from "../paint.js";
import { decorSpots, floatRock, paintGround, paintHollows, paintLadders, paintLips, topping } from "./common.js";
import { sides } from "./sides.js";
import { things } from "./things.js";

const C = { grass: "#9adf5a", grassLight: "#efffa8", earth: "#d8c8a4", leaf: "#4fa05f", sail: "#fff4dc" };
const ground = {
  base: ["#f2e2bc", "#dccba6", "#b9b39c", "#8a9c98", "#5f8490"],
  light: "#fffbe0", shade: "#1c4450", grain: 0.8, grainSize: 7, rough: 0.6, corner: 0.6, droop: 0.4, edge: 2, edgeAlpha: 0.3,
  details(g, o) {
    const { d } = o;
    for (let i = 0; i < o.w * 2; i += 1) {
      const x = o.left + d.next() * o.w, y = o.bottom + d.next() * o.h, r = 0.15 + d.next() * 0.4;
      oval(g, x, y, r * 1.3, r * 0.8, fade(d.pick(["#fffbe0", "#5f8490"]), 0.24), d.next());
    }
  },
};
function cloud(g, x, y, s, light, dark, d, n = 11) {
  const list = Array.from({ length: n }, (_, i) => { const t = i / (n - 1) - 0.5; return [x + t * s * 4.4, y + (0.25 - t * t) * s * 2.6 * (0.6 + d.next() * 0.6), s * (0.45 + (0.25 - t * t) * 2.2) * (0.75 + d.next() * 0.4)]; });
  for (const [a, b, r] of list) dot(g, a, b - r * 0.16, r, dark);
  for (const [a, b, r] of list) dot(g, a, b + r * 0.06, r * 0.93, light);
  for (const [a, b, r] of list) dot(g, a - r * 0.16, b + r * 0.24, r * 0.66, lighter(light, 0.45));
}
function tree(g, x, y, s, d) {
  line(g, [[x, y - 0.1], [x + 0.1 * s, y + s * 0.8], [x, y + s * 1.5]], 0.24 * s, "#7a4f46");
  line(g, [[x + 0.06 * s, y + s * 0.8], [x + 0.5 * s, y + s * 1.4]], 0.13 * s, "#7a4f46");
  const blobs = [[-0.55, 1.6, 0.5], [0.6, 1.6, 0.5], [0, 2.1, 0.66], [-0.3, 1.8, 0.55], [0.35, 1.9, 0.55]];
  for (const [a, b, r] of blobs) dot(g, x + a * s, y + b * s - 0.08, r * s, "#2f6f5a");
  for (const [a, b, r] of blobs) dot(g, x + a * s, y + b * s, r * s * 0.93, C.leaf);
  for (const [a, b, r] of blobs) dot(g, x + a * s - 0.1 * s, y + b * s + 0.14 * s, r * s * 0.6, "#83cf68");
  for (let i = 0; i < 5; i += 1) dot(g, x + (d.next() - 0.5) * 1.5 * s, y + (1.5 + d.next() * 0.9) * s, 0.09 * s, "#ff7a5c");
}
function flower(g, x, y, hue) {
  line(g, [[x, y - 0.05], [x + 0.03, y + 0.34]], 0.05, "#4fa05f");
  for (let i = 0; i < 5; i += 1) dot(g, x + 0.03 + Math.cos(i * 1.257) * 0.1, y + 0.38 + Math.sin(i * 1.257) * 0.1, 0.075, hue);
  dot(g, x + 0.03, y + 0.38, 0.06, "#ffe07a");
}

export const sky = {
  day: { far: [0.98, 0.96, 0.98], mid: [0.92, 0.9, 0.95] },
  expose: [0.62, 0.65, 0.78],
  night: { sky: [0.6, 0.66, 0.68], far: [0.52, 0.6, 0.64], mid: [0.44, 0.54, 0.6], back: [0.27, 0.32, 0.35], play: [0.38, 0.4, 0.37], things: [0.38, 0.4, 0.38] },
  air: { count: 40, hue: [1, 0.97, 0.8], size: 0.17, drift: [0.7, 0.05], sway: 0.6, opacity: 0.6, twinkle: 0.6 },
  pulse: (t) => 0.85 + 0.15 * Math.sin(t * 1.2),

  sky(g, o) {
    const { d } = o;
    g.fillStyle = vertical(g, o.bottom, o.top, ["#0f4a6e", "#1c7f9a", "#54bfc0", "#b8e8c8", "#ffe9a8", "#ffd27a"]);
    g.fillRect(o.left, o.bottom, o.w, o.h);
    for (let i = 0; i < 120; i += 1) dot(g, o.left + d.next() * o.w, o.top - d.next() ** 2 * o.h * 0.5, 0.02 + d.next() ** 4 * 0.09, fade("#ffffff", 0.75));
    const x = o.left + o.w * 0.68, y = o.bottom + o.h * 0.4;
    puff(g, x, y, 17, "#fff0b0", 0.8);
    for (let i = 0; i < 14; i += 1) { // rays
      const a = (i / 14) * 6.28;
      g.fillStyle = fade("#fff6d0", 0.13);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * 80, y + Math.sin(a) * 80);
      g.lineTo(x + Math.cos(a + 0.16) * 80, y + Math.sin(a + 0.16) * 80);
      g.fill();
    }
    dot(g, x, y, 2.7, "#fffbe4");
    for (let i = 0; i < 16; i += 1) { // thin high clouds
      const cy = o.bottom + o.h * (0.5 + d.next() * 0.45), cx = o.left + d.next() * o.w;
      for (let k = 0; k < 5; k += 1) oval(g, cx + k * 1.3, cy + k * 0.09, 1.8, 0.12 + d.next() * 0.1, fade("#fff6d8", 0.4), 0.05);
    }
    for (let i = 0; i < 9; i += 1) cloud(g, o.left + o.w * ((i + d.next() * 0.7) / 9), o.bottom + o.h * (0.1 + d.next() * 0.13), 1.5 + d.next(), "#fff0c4", "#e0b078", d);
  },

  far(g, o) {
    const { d } = o;
    // Islands in the distance, one with a castle.
    for (const [k, y, s, castle] of [[0.12, 0.5, 1.5, 0], [0.38, 0.62, 2.2, 1], [0.6, 0.44, 1.2, 0], [0.86, 0.6, 1.7, 0]]) {
      const x = o.left + o.w * k, yy = o.bottom + o.h * y;
      shape(g, [[x - 2.6 * s, yy], [x + 2.6 * s, yy], [x + 1.5 * s, yy - 1.1 * s], [x + 0.3 * s, yy - 2.3 * s], [x - 0.9 * s, yy - 1.3 * s]], "#4a8fa0");
      shape(g, [[x - 2.7 * s, yy + 0.05], [x, yy + 0.34 * s], [x + 2.7 * s, yy + 0.05], [x + 1.6 * s, yy - 0.28 * s], [x - 1.4 * s, yy - 0.3 * s]], "#a8c890");
      line(g, [[x + 1.7 * s, yy - 0.1], [x + 1.75 * s, yy - 3.2 * s]], 0.3, fade("#fff4f0", 0.65));
      puff(g, x + 1.75 * s, yy - 3.2 * s, 1.4, "#fff4f0", 0.5);
      if (castle) for (const [dx, w, h] of [[-1.2, 0.3, 1.8], [0, 0.55, 2.3], [1, 0.28, 1.5], [0.45, 0.2, 3.1]]) {
        rect(g, x + (dx - w) * s, x + (dx + w) * s, yy + 0.1, yy + h * s, "#8fc4c4");
        poly(g, [[x + (dx - w * 1.35) * s, yy + h * s], [x + dx * s, yy + (h + w * 2.6) * s], [x + (dx + w * 1.35) * s, yy + h * s]], "#3f7f96");
        rect(g, x + dx * s - 0.12, x + dx * s + 0.12, yy + h * s * 0.55, yy + h * s * 0.55 + 0.5, "#ffe9a0", 0.05);
      }
      else for (let i = 0; i < 3; i += 1) dot(g, x + (i - 1) * 0.9 * s, yy + 0.55 * s, 0.5 * s, i % 2 ? "#5fa088" : "#74b08c");
    }
    for (let i = 0; i < 10; i += 1) cloud(g, o.left + o.w * ((i + d.next() * 0.8) / 10), o.bottom + o.h * (0.1 + d.next() * 0.1), 1.9 + d.next() * 1.1, "#e8f0d8", "#8fbcbc", d);
  },

  mid(g, o) {
    const { d } = o;
    for (let i = 0; i < 12; i += 1) cloud(g, o.left + o.w * ((i + d.next() * 0.8) / 12), o.bottom + o.h * (0.02 + d.next() * 0.1), 2 + d.next() * 1.2, "#bfe4e0", "#4f97a8", d);
    for (let i = 0; i < 4; i += 1) cloud(g, o.left + d.next() * o.w, o.bottom + o.h * (0.45 + d.next() * 0.45), 0.7 + d.next() * 0.5, "#fff2cc", "#a8ccc0", d, 8);
  },

  back(g, o) { paintHollows(g, o, { color: "#7fa8a0", light: "#fff0c0" }); },

  play(g, o) {
    const { map, d } = o;
    for (const { x, y } of decorSpots(o, { every: 4, room: 3.4 })) if (d.chance(0.45)) tree(g, x, y, 0.85 + d.next() * 0.6, d);
    paintGround(g, o, ground);
    for (const f of map.floors) {
      const x0 = f.x0 <= -map.half ? f.x0 - 9 : f.x0, x1 = f.x1 >= map.half ? f.x1 + 9 : f.x1;
      if (f.thin) {
        // Water that falls off the side of some islands, then the rock with roots.
        const w = f.x1 - f.x0;
        if (w > 6 && Math.abs(f.x0 + f.x1) > 1) {
          const x = f.x0 < 0 ? f.x0 + 0.75 : f.x1 - 0.75;
          g.fillStyle = vertical(g, f.y - 6, f.y - 0.1, [fade("#d8fbff", 0.95), fade("#8fdcf4", 0.7), fade("#8fdcf4", 0)]);
          g.fillRect(x - 0.4, f.y - 6, 0.8, 5.9);
          for (let k = 0; k < 7; k += 1) line(g, [[x - 0.32 + k * 0.1, f.y - 0.2 - d.next()], [x - 0.32 + k * 0.1, f.y - 2 - d.next() * 2.4]], 0.05, fade("#ffffff", 0.75));
        }
        const pts = floatRock(g, f, d, ground, 1.25);
        for (const [x, y] of pts.slice(2, -2)) if (d.chance(0.6)) line(g, [[x, y + 0.12], [x + 0.1, y - 0.35], [x - 0.05, y - 0.6 - d.next() * 0.6]], 0.07, "#7a4f46");
      }
      topping(g, x0, x1, f.y, { depth: 0.36, drop: 0.6, color: C.grass, light: C.grassLight, seed: Math.round(f.x0 * 5 + f.y * 9), every: 0.7 });
      for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.2 + d.next() * 0.4) line(g, [[x, f.y - 0.06], [x + (d.next() - 0.5) * 0.2, f.y + 0.1 + d.next() * 0.18]], 0.055, d.pick(["#a8e56a", "#6fbf55", "#d9ff9a"]));
      for (let x = x0 + 0.6; x < x1 - 0.4; x += 1 + d.next() * 2.6) flower(g, x, f.y, d.pick(["#ff7aa0", "#ffffff", "#ffb04a", "#b88aff"]));
    }
    paintLadders(g, o, { rail: "#c98f6a", rung: "#8a5a50" });
    paintLips(g, o, { color: "#f4ffc4", width: 0.1, alpha: 0.9 });
  },

  glow(g, o) {
    const { d } = o;
    for (const { x, y } of decorSpots(o, { every: 3, room: 2 })) if (d.chance(0.4)) {
      const hue = d.pick(["#ffe07a", "#9affd0"]);
      dot(g, x, y + 0.5 + d.next(), 0.07, hue);
      puff(g, x, y + 0.9, 1.1, hue, 0.2);
    }
  },

  movers({ map, d, half, top }) {
    const out = [];
    for (let i = 0; i < 5; i += 1) out.push({ thing: "balloon", variant: i % 3, x: -half + (2 * half * (i + d.next())) / 5, y: 6 + d.next() * (top - 6), z: -9.6, bob: 0.9, pace: 0.35, sway: 0.05, drift: [0.25 + d.next() * 0.25, 0], scale: 0.7 + d.next() * 0.5, night: [0.4, 0.38, 0.5] });
    // A windmill on the biggest islands.
    const isles = map.floors.filter((f) => f.x1 - f.x0 > 6.4 && f.x0 < 0).sort((a, b) => b.x1 - b.x0 - a.x1 + a.x0).slice(0, 2);
    for (const f of isles) for (const s of f.x1 > 0 ? [1] : [1, -1]) {
      const x = s * (f.x1 > 0 ? f.x0 + 1.4 : (f.x0 + f.x1) / 2);
      out.push({ thing: "mill", x, y: f.y + 1.7, z: -9.3, night: [0.24, 0.22, 0.33] }, { thing: "sails", x, y: f.y + 3.05, z: -9.2, turn: 0.13 * s, night: [0.26, 0.24, 0.35] });
    }
    return out;
  },

  ...sides({ wall: ["#c9a27a", "#94705a", "#5f463c"], bar: "#fff4dc", light: "#ffe07a" }),

  things: {
    ...things({ wood: "#b0785a", frame: C.sail, cap: "#ff7a5c", metal: "#c98f6a", blocks: ["#8fd35a", "#c98f6a", "#fff4dc"] }),
    mill: { size: [2.4, 3.4], draw(g) {
      poly(g, [[-1, 0], [1, 0], [0.62, 2.6], [-0.62, 2.6]], vertical(g, 0, 2.6, ["#fff4dc", "#e8c8a8", "#b08a8a"]));
      for (const y of [0.55, 1.15, 1.75, 2.3]) line(g, [[-0.95 + y * 0.14, y], [0.95 - y * 0.14, y]], 0.05, fade("#8a5a58", 0.4));
      shape(g, [[-0.82, 2.5], [0, 3.36], [0.82, 2.5]], "#e2604f");
      g.beginPath();
      g.roundRect(-0.28, 0, 0.56, 0.95, [0, 0, 0.28, 0.28]);
      g.fillStyle = "#6a4256";
      g.fill();
      rect(g, -0.18, 0.18, 1.45, 1.85, "#ffe39a", 0.08);
    } },
    sails: { size: [5, 5], draw(g) {
      g.save();
      g.translate(0, 2.5);
      for (let i = 0; i < 4; i += 1) {
        g.rotate(Math.PI / 2);
        line(g, [[0, 0], [0, 2.35]], 0.12, "#7a4f46");
        poly(g, [[0.05, 0.5], [0.75, 0.6], [0.7, 2.3], [0.05, 2.35]], C.sail);
        for (const y of [0.95, 1.4, 1.85]) line(g, [[0.05, y], [0.72, y + 0.02]], 0.05, "#c98f6a");
        line(g, [[0.4, 0.55], [0.38, 2.3]], 0.05, "#c98f6a");
      }
      dot(g, 0, 0, 0.2, "#e2604f");
      g.restore();
    } },
    balloon: { size: [3.2, 4.6], draw(g, { variant }) {
      const [a, b] = [["#ff7a5c", "#fff0c8"], ["#6f8aff", "#ffd77a"], ["#ff8fc0", "#c9f2ff"]][variant];
      const path = new Path2D();
      path.moveTo(-0.35, 1.35);
      path.bezierCurveTo(-0.7, 2, -1.45, 2.3, -1.45, 3.1);
      path.bezierCurveTo(-1.45, 4.95, 1.45, 4.95, 1.45, 3.1);
      path.bezierCurveTo(1.45, 2.3, 0.7, 2, 0.35, 1.35);
      path.closePath();
      g.save();
      g.clip(path);
      rect(g, -2, 2, 1, 5, a);
      for (const [x, w] of [[-1.05, 0.34], [0, 0.42], [1.05, 0.34]]) shape(g, [[x * 0.25, 1.2], [x - w, 3], [x * 0.5, 4.7], [x + w, 3]], b);
      g.fillStyle = round(g, -0.5, 3.7, 0.1, 2.6, [fade("#ffffff", 0.55), fade("#ffffff", 0), fade("#3a1a5a", 0.4)]);
      g.fillRect(-2, 1, 4, 4);
      g.restore();
      for (const x of [-0.3, 0.3]) line(g, [[x, 1.35], [x * 0.8, 0.62]], 0.04, "#7a4f46");
      rect(g, -0.32, 0.32, 0.15, 0.65, "#b0785a", 0.08);
      line(g, [[-0.3, 0.42], [0.3, 0.42]], 0.05, "#7a4f46");
    } },
    // A basket hut with a straw roof.
    hide: { size: [3, 2.8], draw(g, { d }) {
      rect(g, -1.05, 1.05, 0, 1.6, "#c98f6a", 0.1);
      for (let y = 0.15; y < 1.6; y += 0.24) for (let x = -1; x < 1; x += 0.36) oval(g, x + ((y * 4) % 0.36), y, 0.16, 0.08, d.chance(0.5) ? "#e0ab7f" : "#b0785a");
      g.beginPath();
      g.roundRect(-0.58, 0, 1.16, 1.4, [0, 0, 0.55, 0.55]);
      g.fillStyle = "#2a1838";
      g.fill();
      shape(g, [[-1.45, 1.45], [-0.6, 2.35], [0, 2.7], [0.6, 2.35], [1.45, 1.45], [0, 1.62]], "#f0c86a");
      for (let i = 0; i < 16; i += 1) { const x = -1.3 + i * 0.175; line(g, [[x, 1.52], [x * 0.35, 2.45]], 0.05, fade("#a8763c", 0.55)); }
      line(g, [[0, 2.6], [0, 2.78]], 0.05, "#7a4f46");
    } },
    lamp: { size: [1.2, 2.2], bulb: 0.4, draw: (g) => { line(g, [[0, 2.2], [0, 0.85]], 0.05, "#7a4f46"); paper(g, 0.4); } },
    post: { size: [1.8, 4.2], draw: (g) => {
      line(g, [[-0.35, 0], [-0.35, 3.75], [0.1, 3.75]], 0.14, "#8a5a50");
      line(g, [[-0.35, 3.25], [0, 3.72]], 0.08, "#8a5a50");
      line(g, [[0, 3.72], [0, 3.35]], 0.05, "#8a5a50");
      paper(g, 2.9);
    } },
    crate: { size: [1.5, 1.3], draw(g, { d }) { // a bale of hay
      rect(g, -0.62, 0.62, 0, 1.08, vertical(g, 0, 1.08, ["#ffe08a", "#e0a848", "#a8702c"]), 0.2);
      for (let i = 0; i < 26; i += 1) { const x = -0.55 + d.next() * 1.0, y = 0.08 + d.next() * 0.9; line(g, [[x, y], [x + 0.2, y + (d.next() - 0.5) * 0.12]], 0.03, fade(d.pick(["#fff2c0", "#8a5a24"]), 0.6)); }
      for (const x of [-0.3, 0.3]) line(g, [[x, 0], [x, 1.08]], 0.06, "#d2574e");
    } },
  },
};
function paper(g, y) {
  oval(g, 0, y, 0.46, 0.4, fade("#ffe9b8", 0.55));
  for (const k of [-0.24, -0.08, 0.08, 0.24]) line(g, [[-Math.sqrt(0.16 - k * k) * 1.12, y + k], [Math.sqrt(0.16 - k * k) * 1.12, y + k]], 0.03, "#d98a5c");
  rect(g, -0.18, 0.18, y + 0.36, y + 0.46, "#b0503c", 0.03);
  rect(g, -0.18, 0.18, y - 0.46, y - 0.36, "#b0503c", 0.03);
}
