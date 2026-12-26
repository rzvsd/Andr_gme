// MOON: lilac dust under a black sky with a huge blue planet. A landed rocket, crystals with light in them.

import { darker, dot, fade, lighter, line, oval, pathOf, poly, puff, rect, round, shape, vertical, wave } from "../paint.js";
import { decorSpots, floatRock, paintGround, paintHollows, paintLadders, paintLips, topping } from "./common.js";
import { sides } from "./sides.js";
import { things } from "./things.js";

const C = { dust: "#c9bfe6", rock: "#8d82b8", deep: "#2b2450", crystal: "#ff8ad8", crystal2: "#6ff0e0", metal: "#e9ecf7" };

const ground = {
  base: ["#b6abd8", "#9a8ec6", "#6f64a0", "#473d78", "#2b2450"],
  light: "#e6defc", shade: "#1a1438", grain: 0.85, grainSize: 12, rough: 0.4, corner: 0.7, droop: 0.4, edge: 2.2, edgeAlpha: 0.28,
  details(g, o) {
    const { d } = o;
    // Holes with a lit lower lip and a dark upper one.
    for (let i = 0; i < o.w * 1.4; i += 1) {
      const x = o.left + d.next() * o.w, y = o.bottom + d.next() * (o.map.top + 4), r = 0.15 + d.next() ** 2 * 1.1;
      oval(g, x, y - r * 0.1, r * 1.1, r * 0.82, fade("#f3ecff", 0.28));
      oval(g, x, y + r * 0.06, r, r * 0.7, fade("#352b63", 0.55));
      oval(g, x, y - r * 0.12, r * 0.8, r * 0.45, fade("#6a5e9b", 0.5));
    }
  },
};

function crystals(g, x, y, s, hue, d) {
  for (const [dx, h, w, lean] of [[-0.35, 0.8, 0.2, -0.25], [0.35, 1, 0.22, 0.3], [0, 1.6, 0.28, 0.05 - d.next() * 0.1], [-0.12, 0.6, 0.16, -0.5]]) {
    const top = [x + (dx + lean) * s, y + h * s], b = x + dx * s;
    poly(g, [[b - w * s, y - 0.1], [b - w * s * 0.9 + lean * s * 0.6, y + h * s * 0.72], top, [b + w * s * 0.9 + lean * s * 0.6, y + h * s * 0.66], [b + w * s, y - 0.1]], hue);
    poly(g, [[b - w * s, y - 0.1], [b - w * s * 0.9 + lean * s * 0.6, y + h * s * 0.72], top, [b + lean * s * 0.4, y + h * s * 0.55], [b, y - 0.1]], lighter(hue, 0.45));
  }
}

export const moon = {
  expose: [1.35, 1.35, 1.25],
  night: { sky: [0.75, 0.75, 0.85], far: [0.5, 0.48, 0.66], mid: [0.36, 0.34, 0.5], back: [0.2, 0.19, 0.3], play: [0.23, 0.21, 0.35], things: [0.22, 0.21, 0.32] },
  air: { count: 46, hue: [0.86, 0.8, 1], size: 0.16, drift: [0.15, 0.25], sway: 0.5, opacity: 0.5, twinkle: 0.7 },
  pulse: (t) => 0.85 + 0.15 * Math.sin(t * 1.7),

  sky(g, o) {
    const { d } = o;
    g.fillStyle = vertical(g, o.bottom, o.top, ["#070414", "#120a2e", "#251450", "#43246f"]);
    g.fillRect(o.left, o.bottom, o.w, o.h);
    // A band of far suns and coloured clouds.
    for (let i = 0; i < 60; i += 1) {
      const t = d.next(), x = o.left + o.w * t, y = o.bottom + o.h * (0.3 + 0.5 * t) + (d.next() - 0.5) * 7;
      puff(g, x, y, 1.5 + d.next() * 4, d.pick(["#7b4fd0", "#c0509f", "#3f6fd6", "#5b3aa8"]), 0.1, 0.6);
    }
    for (let i = 0; i < 520; i += 1) {
      const t = d.next(), band = d.chance(0.5);
      const x = o.left + o.w * t, y = band ? o.bottom + o.h * (0.3 + 0.5 * t) + (d.next() + d.next() - 1) * 5 : o.bottom + o.h * d.next();
      dot(g, x, y, 0.02 + d.next() ** 5 * 0.12, fade(d.pick(["#ffffff", "#ffe6c9", "#cfe0ff"]), 0.4 + d.next() * 0.6));
    }
    for (let i = 0; i < 9; i += 1) {
      const x = o.left + d.next() * o.w, y = o.bottom + o.h * (0.4 + d.next() * 0.6), r = 0.35 + d.next() * 0.4;
      line(g, [[x - r, y], [x + r, y]], 0.035, fade("#ffffff", 0.7));
      line(g, [[x, y - r], [x, y + r]], 0.035, fade("#ffffff", 0.7));
      dot(g, x, y, 0.09, "#ffffff");
    }
    // The blue planet.
    const x = o.left + o.w * 0.33, y = o.bottom + o.h * 0.66, r = 4.6;
    puff(g, x, y, r * 2, "#4fa8ff", 0.45);
    g.save();
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.clip();
    g.fillStyle = round(g, x - r * 0.4, y + r * 0.45, 0, r * 1.7, ["#8be0ff", "#2f8de0", "#1a4fa8", "#0b1f55"]);
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
    for (const [cx, cy, s, n] of [[-1.8, 1.4, 1.5, 7], [1.1, 0.4, 1.9, 9], [-0.6, -2.2, 1.6, 7], [2.7, 2.6, 1, 6], [-3.4, -0.9, 1, 6]]) {
      const pts = Array.from({ length: n }, (_, i) => [x + cx + Math.cos((i / n) * 6.28) * s * (0.6 + d.next() * 0.6), y + cy + Math.sin((i / n) * 6.28) * s * (0.45 + d.next() * 0.5)]);
      shape(g, pts, "#5fc77a");
      shape(g, pts.map(([a, b]) => [a + 0.16, b - 0.16]), fade("#2f8f63", 0.55));
    }
    for (let i = 0; i < 9; i += 1) {
      const a = y - r + d.next() * 2 * r;
      oval(g, x - r + d.next() * 2 * r, a, 0.9 + d.next() * 1.6, 0.16 + d.next() * 0.16, fade("#ffffff", 0.7), 0.12);
    }
    g.fillStyle = round(g, x - r * 0.5, y + r * 0.55, r * 0.9, r * 2, [fade("#050a2a", 0), fade("#050a2a", 0.85)]);
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
    g.restore();
    // A small one with a ring.
    const [px, py] = [o.left + o.w * 0.78, o.bottom + o.h * 0.84];
    oval(g, px, py, 2.1, 0.45, fade("#ffd9a8", 0.55), 0.35);
    dot(g, px, py, 1.05, "#e58f6a");
    dot(g, px - 0.25, py + 0.25, 0.7, "#ffb98d");
    g.save();
    g.beginPath();
    g.rect(px - 3, py - 3, 6, 2.85);
    g.clip();
    g.strokeStyle = "#ffe3bd";
    g.lineWidth = 0.16;
    g.beginPath();
    g.ellipse(px, py, 1.9, 0.38, 0.35, 0, 7);
    g.stroke();
    g.restore();
  },

  far(g, o) {
    for (const [y, amp, color, seed] of [[o.bottom + o.h * 0.3, 3.2, "#5a4c93", 4], [o.bottom + o.h * 0.19, 2.4, "#776ab0", 11]]) {
      const w = wave(seed);
      const top = (x) => y + amp * (Math.abs(w(x * 0.22)) * 1.5 - 0.4) + w(x * 1.1) * 0.22;
      const pts = [];
      for (let x = o.left; x <= o.right + 0.3; x += 0.3) pts.push([x, top(x)]);
      poly(g, [[o.left, o.bottom], ...pts, [o.right, o.bottom]], vertical(g, o.bottom, y + amp, [lighter(color, 0.25), color, darker(color, 0.4)]));
      for (let i = 1; i < pts.length; i += 1) if (pts[i][1] >= pts[i - 1][1]) line(g, [pts[i - 1], pts[i]], 0.12, fade("#efe7ff", 0.5));
    }
  },

  mid(g, o) {
    const { d } = o;
    const w = wave(21), y = o.bottom + o.h * 0.17;
    const top = (x) => y + w(x * 0.14) * 1.2;
    // A small moon town: domes, dishes, a mast.
    for (let i = 0; i < 8; i += 1) {
      const x = o.left + o.w * ((i + 0.2 + d.next() * 0.6) / 8), b = top(x) - 0.4, s = 1.1 + d.next() * 1.3;
      if (i % 3 === 2) {
        line(g, [[x, b], [x, b + s * 2.4]], 0.16, "#8f84bd");
        g.save();
        g.translate(x, b + s * 2.4);
        g.rotate(0.7);
        g.beginPath();
        g.arc(0, 0.7, 1.1, Math.PI * 1.08, Math.PI * 1.92);
        g.closePath();
        g.fillStyle = "#d9d2f2";
        g.fill();
        g.restore();
        continue;
      }
      g.beginPath();
      g.arc(x, b, s * 1.3, 0, Math.PI);
      g.closePath();
      g.fillStyle = round(g, x - s * 0.5, b + s * 0.8, 0, s * 2, ["#e6e0fb", "#9b90c9", "#5b5090"]);
      g.fill();
      for (let k = -1; k <= 1; k += 1) {
        puff(g, x + k * s * 0.65, b + s * 0.42, 0.75, C.crystal2, 0.55);
        dot(g, x + k * s * 0.65, b + s * 0.42, 0.21, "#d8fff8");
      }
    }
    const pts = [];
    for (let x = o.left; x <= o.right + 0.5; x += 0.5) pts.push([x, top(x)]);
    poly(g, [[o.left, o.bottom], ...pts, [o.right, o.bottom]], vertical(g, o.bottom, y + 1.2, ["#b5a9dc", "#8478b5", "#463b75"]));
  },

  back(g, o) {
    paintHollows(g, o, { color: "#3a3068", light: "#9a8ed0" });
    // The rocket that brought everybody here: behind the middle of the map.
    const y = 2.4, s = 1.5;
    for (const k of [-1, 1]) poly(g, [[k * 1.1 * s, y + 3.2 * s], [k * 2.9 * s, y + 0.4 * s], [k * 2.9 * s, y - 0.3], [k * 2.3 * s, y - 0.3], [k * 1.6 * s, y + 1.2 * s], [k * 0.8 * s, y + 1.2 * s]], "#d9536b");
    const body = [[0, y + 9.4 * s], [1.05 * s, y + 7.6 * s], [1.45 * s, y + 5 * s], [1.2 * s, y + 1.6 * s], [0.8 * s, y + 0.6 * s], [-0.8 * s, y + 0.6 * s], [-1.2 * s, y + 1.6 * s], [-1.45 * s, y + 5 * s], [-1.05 * s, y + 7.6 * s]];
    const path = pathOf([body]);
    g.save();
    g.clip(path);
    g.fillStyle = C.metal;
    g.fillRect(-6, y - 2, 12, 20);
    g.fillStyle = "#d9536b";
    g.fillRect(-6, y + 7.4 * s, 12, 6);
    g.fillRect(-6, y + 2.3 * s, 12, 0.5 * s);
    g.fillStyle = fade("#4a4380", 0.45);
    g.fillRect(0.35 * s, y - 2, 4, 20);
    g.fillStyle = fade("#4a4380", 0.35);
    g.fillRect(0.9 * s, y - 2, 4, 20);
    g.restore();
    dot(g, 0, y + 5.4 * s, 0.78 * s, "#5b5490");
    dot(g, 0, y + 5.4 * s, 0.58 * s, "#7fe9ff");
    dot(g, -0.15 * s, y + 5.55 * s, 0.24 * s, "#e6fcff");
    rect(g, -0.5 * s, 0.5 * s, y - 0.3, y + 0.7 * s, "#6b6396", 0.1);
  },

  play(g, o) {
    const { map, d } = o;
    for (const { x, y } of decorSpots(o, { every: 6, room: 2 })) if (d.chance(0.55)) crystals(g, x, y, 0.55 + d.next() * 0.5, d.pick([C.crystal, C.crystal2]), d);
    paintGround(g, o, ground);
    paintLadders(g, o, { rail: "#cfd3ee", rung: "#9aa2cf" });
    for (const f of map.floors) {
      if (f.thin) floatRock(g, f, d, ground);
      topping(g, f.x0 <= -map.half ? f.x0 - 9 : f.x0, f.x1 >= map.half ? f.x1 + 9 : f.x1, f.y, { depth: 0.26, drop: 0.22, color: C.dust, light: "#f6f0ff", seed: Math.round(f.x0 * 5 + f.y * 11), over: 0.1 });
    }
    paintLips(g, o, { color: "#f4eeff", width: 0.11 });
  },

  glow(g, o) {
    const { d } = o;
    for (const { x, y } of decorSpots(o, { every: 5, room: 2 })) if (d.chance(0.4)) {
      const hue = d.pick([C.crystal, C.crystal2]);
      crystals(g, x, y, 0.32, darker(hue, 0.45), d);
      puff(g, x, y + 0.4, 1.5, hue, 0.3);
    }
    // The round window of the rocket, unless a rock floats before it.
    const eye = 2.4 + 5.4 * 1.5;
    if (o.map.floors.some((f) => f.x0 < 1 && f.x1 > -1 && f.y > eye - 1 && f.y < eye + 2.6)) return;
    puff(g, 0, eye, 2, "#7fe9ff", 0.35);
    dot(g, 0, eye, 0.85, fade("#7fe9ff", 0.35));
  },

  ...sides({ wall: ["#8678bd", "#544685", "#2f2558"], bar: "#c9bdf0", light: "#ff8ad8" }),

  things: {
    ...things({ wood: "#8d82b8", frame: "#e9ecf7", cap: "#b86bff", spots: "#ffe9ff", metal: "#a9aed0", blocks: ["#cfc4ee", "#b5a8dd", "#9a8cc9"] }),
    // A little dome with a dark way in.
    hide: {
      size: [3, 2.6],
      draw(g) {
        g.beginPath();
        g.arc(0, 0.35, 1.32, 0, Math.PI);
        g.lineTo(-1.32, 0);
        g.lineTo(1.32, 0);
        g.closePath();
        g.fillStyle = round(g, -0.5, 1.2, 0, 2.1, ["#ffffff", "#c6c9e6", "#7d7fb0"]);
        g.fill();
        for (const a of [0.6, 1.57, 2.5]) line(g, [[Math.cos(a) * 1.3, 0.35 + Math.sin(a) * 1.3], [Math.cos(a) * 0.95, 0.35 + Math.sin(a) * 0.95]], 0.07, fade("#5a5c90", 0.7));
        rect(g, -1.42, 1.42, 0, 0.26, "#d9536b", 0.1);
        g.beginPath();
        g.roundRect(-0.55, 0, 1.1, 1.45, [0, 0, 0.5, 0.5]);
        g.fillStyle = "#1a1438";
        g.fill();
        line(g, [[0.75, 1.45], [1.05, 2.3]], 0.06, "#c6c9e6");
        dot(g, 1.05, 2.35, 0.13, "#ff8ad8");
      },
    },
    // A cargo box of the rocket.
    crate: {
      size: [1.4, 1.3],
      draw(g) {
        rect(g, -0.56, 0.56, 0, 1.1, vertical(g, 0, 1.1, ["#f4f5fd", "#b9bddb", "#8488b3"]), 0.14);
        rect(g, -0.56, 0.56, 0.42, 0.66, "#d9536b");
        for (const x of [-0.42, 0.42]) for (const y of [0.16, 0.94]) dot(g, x, y, 0.06, "#6a6d9c");
        line(g, [[-0.46, 1.06], [0.46, 1.06]], 0.06, "#ffffff");
      },
    },
  },
};

