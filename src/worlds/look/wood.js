// WOOD: a giant tree in a misty night wood. Teal air, brown bark, red mushrooms that shine a little, fireflies.

import { createDice } from "../../utils/seeded.js";
import { dot, fade, line, mix, oval, poly, puff, rect, shape, vertical, wave } from "../paint.js";
import { decorSpots, paintGround, paintHollows, paintLadders, paintLips, topping } from "./common.js";
import { sides } from "./sides.js";
import { drawPad, things } from "./things.js";

const C = { bark: "#8a5f45", barkDark: "#3a2430", moss: "#7fc96a", leaf: "#3f9a6a", cap: "#e8503f", glow: "#ffd98a" };

const isTrunk = (r) => r.y1 > 1;
const ground = {
  base: ["#a37352", "#8a5c44", "#6d4538", "#50312f", "#2c1d22"],
  light: "#e0ad7c", shade: "#1d0f18", grain: 0.7, rough: 0.55, corner: 0.6, droop: 0.3, edge: 1.8, edgeAlpha: 0.3,
  details(g, o) {
    const { d, map } = o;
    // Bark: long wavy lines on the trunk, stones and roots in the soil.
    for (const r of map.solids.filter(isTrunk)) {
      for (let x = r.x0; x < r.x1; x += 0.3 + d.next() * 0.35) {
        const w = wave(Math.round(x * 31) + 7), pts = [], hi = [];
        for (let y = r.y0 - 0.5; y <= r.y1 + 0.5; y += 0.5) {
          pts.push([x + w(y * 0.5) * 0.35, y]);
          hi.push([x + 0.12 + w(y * 0.5) * 0.35, y]);
        }
        line(g, pts, 0.1 + d.next() * 0.1, fade("#2c1720", 0.5));
        line(g, hi, 0.05, fade("#ffd2a0", 0.22));
      }
      for (let i = 0; i < (r.y1 - r.y0) / 3; i += 1) {
        const x = r.x0 + 1 + d.next() * (r.x1 - r.x0 - 2), y = r.y0 + 0.8 + d.next() * Math.max(0.1, r.y1 - r.y0 - 1.6), s = 0.35 + d.next() * 0.35;
        for (let k = 3; k > 0; k -= 1) oval(g, x, y, s * k * 0.36, s * k * 0.55, k % 2 ? fade("#2c1720", 0.55) : fade("#b98259", 0.5));
      }
    }
    for (let i = 0; i < o.w * 1.6; i += 1) {
      const x = o.left + d.next() * o.w, y = o.bottom + d.next() * (5 - 0.7), r = 0.1 + d.next() * 0.45;
      oval(g, x, y - 0.6, r * 1.3, r, fade(d.pick(["#8b6a62", "#6a4a48", "#a58574"]), 0.6), d.next());
    }
  },
};

function mushroom(g, x, y, h, w, color, d) {
  g.beginPath();
  g.moveTo(x - w * 0.11, y);
  g.quadraticCurveTo(x - w * 0.05, y + h * 0.5, x - w * 0.08, y + h * 0.8);
  g.lineTo(x + w * 0.08, y + h * 0.8);
  g.quadraticCurveTo(x + w * 0.05, y + h * 0.5, x + w * 0.13, y);
  g.fillStyle = "#e9dcc4";
  g.fill();
  g.beginPath();
  g.moveTo(x - w / 2, y + h * 0.72);
  g.bezierCurveTo(x - w * 0.5, y + h * 1.18, x + w * 0.5, y + h * 1.18, x + w / 2, y + h * 0.72);
  g.quadraticCurveTo(x, y + h * 0.62, x - w / 2, y + h * 0.72);
  g.fillStyle = color;
  g.fill();
  for (let i = 0; i < 4; i += 1) oval(g, x + (d.next() - 0.5) * w * 0.7, y + h * (0.82 + d.next() * 0.16), w * 0.05, w * 0.035, fade("#fff3dc", 0.85));
}

function fern(g, x, y, s, color, d) {
  for (let i = 0; i < 5; i += 1) {
    const a = 0.5 + (i / 4) * 2.1, len = s * (0.7 + d.next() * 0.4);
    const tip = [x + Math.cos(a) * len, y + Math.sin(a) * len * 0.75];
    g.strokeStyle = color;
    g.lineWidth = 0.09;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * len * 0.4, y + Math.sin(a) * len * 0.8, ...tip);
    g.stroke();
    for (let k = 1; k < 6; k += 1) {
      const t = k / 6, px = x + Math.cos(a) * len * t * (0.7 + 0.3 * t), py = y + Math.sin(a) * len * (1.45 * t - 0.7 * t * t);
      oval(g, px, py, 0.15 * (1.1 - t) + 0.04, 0.05, color, a + 1.2);
      oval(g, px, py, 0.15 * (1.1 - t) + 0.04, 0.05, color, a - 1.2);
    }
  }
}

export const wood = {
  expose: [0.92, 0.92, 1.02],
  night: { sky: [0.62, 0.68, 0.7], far: [0.5, 0.58, 0.6], mid: [0.32, 0.4, 0.42], back: [0.2, 0.21, 0.24], play: [0.3, 0.32, 0.35], things: [0.3, 0.31, 0.34] },
  air: { count: 34, hue: [1, 0.9, 0.45], size: 0.26, drift: [0.25, 0.15], sway: 1.5, opacity: 0.9, twinkle: 1, add: true },
  pulse: (t) => 0.8 + 0.2 * Math.sin(t * 1.3),

  sky(g, o) {
    const { d } = o;
    g.fillStyle = vertical(g, o.bottom, o.top, ["#0d3440", "#176063", "#3a9a86", "#8fd3a4", "#c9e8a8"]);
    g.fillRect(o.left, o.bottom, o.w, o.h);
    // Moonlight through the leaves: slanting shafts.
    puff(g, o.left + o.w * 0.62, o.bottom + o.h * 0.8, 12, "#e6ffd6", 0.5);
    for (let i = 0; i < 11; i += 1) {
      const x = o.left + o.w * (0.2 + d.next() * 0.75), w = 0.5 + d.next() * 1.8;
      g.fillStyle = vertical(g, o.bottom, o.top, [fade("#eaffd8", 0.24), fade("#eaffd8", 0.09), fade("#eaffd8", 0)]);
      g.beginPath();
      g.moveTo(x, o.top);
      g.lineTo(x + w, o.top);
      g.lineTo(x + w * 2.4 - 9, o.bottom);
      g.lineTo(x - 9, o.bottom);
      g.fill();
    }
  },

  far(g, o) {
    const { d } = o;
    // Rows of trunks in the mist, the nearer the darker.
    for (const [n, color, w0, haze] of [[26, "#4d9a8c", 0.7, "#a6dcb4"], [17, "#2f7a76", 1.2, "#6fbfa2"]]) {
      for (let i = 0; i < n; i += 1) {
        const x = o.left + o.w * ((i + d.next()) / n), w = w0 * (0.6 + d.next() * 0.8);
        poly(g, [[x - w * 0.9, o.bottom], [x - w * 0.42, o.bottom + 5], [x - w * 0.36, o.top], [x + w * 0.36, o.top], [x + w * 0.42, o.bottom + 5], [x + w * 0.9, o.bottom]], color);
        for (let k = 0; k < 3; k += 1) {
          const y = o.bottom + o.h * (0.35 + d.next() * 0.5), s = d.chance(0.5) ? 1 : -1, len = 1.5 + d.next() * 3;
          line(g, [[x, y], [x + s * len * 0.6, y + len * 0.3], [x + s * len, y + len * 0.75]], w * 0.22, color);
        }
      }
      for (let i = 0; i < 40; i += 1) {
        const x = o.left + d.next() * o.w, r = 1.2 + d.next() * 2;
        for (let k = 0; k < 5; k += 1) oval(g, x + (d.next() - 0.5) * r * 2, o.top - d.next() * 4 * (w0 + 0.3), r * 0.9, r * 0.6, mix(color, "#123c3e", d.next() * 0.35));
      }
      g.fillStyle = vertical(g, o.bottom, o.bottom + o.h * 0.55, [fade(haze, 0), fade(haze, 0.75)]);
      g.fillRect(o.left, o.bottom, o.w, o.h * 0.55);
    }
  },

  mid(g, o) {
    const { d } = o;
    // Giant mushrooms and bushes.
    const w = wave(31), y = o.bottom + o.h * 0.14;
    for (let i = 0; i < 12; i += 1) {
      const x = o.left + o.w * ((i + d.next()) / 12), h = 3 + d.next() * 5;
      mushroom(g, x, y - 0.6 + w(x * 0.2), h, h * (0.75 + d.next() * 0.4), d.pick(["#b0484f", "#a85a86", "#4c7fae"]), d);
    }
    for (let x = o.left; x < o.right; x += 0.9) for (let k = 0; k < 3; k += 1) dot(g, x + d.next(), y + w(x * 0.2) - 0.4 + d.next() * 1.1, 0.5 + d.next() * 0.7, mix("#1c5550", "#3b8a68", d.next()));
    poly(g, [[o.left, o.bottom], [o.left, y], ...Array.from({ length: 60 }, (_, i) => [o.left + (o.w * i) / 59, y + w((o.left + (o.w * i) / 59) * 0.2)]), [o.right, o.bottom]], vertical(g, o.bottom, y, ["#1c5550", "#0f3438"]));
    g.fillStyle = vertical(g, o.bottom, o.bottom + o.h * 0.5, [fade("#5fb59a", 0), fade("#3b8f80", 0.5)]);
    g.fillRect(o.left, o.bottom, o.w, o.h);
  },

  back(g, o) {
    const { map } = o;
    // The crown of the great tree, and the wood inside the trunk.
    const trunk = map.solids.filter(isTrunk);
    if (trunk.length) {
      const top = Math.max(...trunk.map((r) => r.y1));
      const c = createDice(5);
      for (let i = 0; i < 150; i += 1) {
        const a = c.next() * Math.PI, r = 4 + c.next() * 15;
        const x = Math.cos(a) * r, y = top - 1.5 + Math.sin(a) * r * 0.42;
        dot(g, x, y, 1.1 + c.next() * 1.6, mix("#1d6152", "#4aa56c", Math.min(1, c.next() * 0.6 + (y - top + 1) * 0.07)));
      }
      for (let i = 0; i < 220; i += 1) {
        const a = c.next() * Math.PI, r = 3 + c.next() * 16;
        oval(g, Math.cos(a) * r, top - 1 + Math.sin(a) * r * 0.42, 0.45, 0.22, fade(c.pick(["#8fd98a", "#bdf09a", "#2f8a62"]), 0.6), c.next() * 3);
      }
    }
    paintHollows(g, o, {
      color: vertical(g, 0, map.top, ["#7a4d3c", "#5d3a34", "#432a2c"]), light: "#d19a6a",
      details() {
        for (const r of map.hollows) {
          const x = (r.x0 + r.x1) / 2, y = (r.y0 + r.y1) / 2;
          for (let k = 9; k > 0; k -= 1) {
            g.strokeStyle = fade(k % 2 ? "#a26c4d" : "#3a2226", 0.5);
            g.lineWidth = 0.12;
            g.beginPath();
            g.ellipse(x + 0.6, y, k * 0.75, k * 0.5, 0.1, 0, 7);
            g.stroke();
          }
          // A round window with the night behind it.
          for (const s of [-1, 1]) {
            dot(g, x + s * 2.6, y + 0.5, 0.75, "#c18a5c");
            dot(g, x + s * 2.6, y + 0.5, 0.58, "#7fd0b4");
            line(g, [[x + s * 2.6, y - 0.1], [x + s * 2.6, y + 1.1]], 0.09, "#c18a5c");
            line(g, [[x + s * 2.6 - 0.6, y + 0.5], [x + s * 2.6 + 0.6, y + 0.5]], 0.09, "#c18a5c");
          }
        }
      },
    });
    // Stems of the free caps, down to the ground.
    for (const f of map.floors.filter((k) => k.thin && k.skin === "cap")) {
      const x = (f.x0 + f.x1) / 2, w = wave(Math.round(x * 3));
      const L = [], R = [];
      for (let y = f.y - 0.5; y > -1.5; y -= 0.8) {
        const t = (f.y - y) / (f.y + 1.5), s = 0.45 + t * 0.55;
        L.push([x - s + w(y * 0.3) * 0.5, y]);
        R.push([x + s + w(y * 0.3) * 0.5, y]);
      }
      poly(g, [...L, ...R.reverse()], "#c9b899");
      poly(g, [...R, ...R.map(([a, b]) => [a - 0.35, b]).reverse()], fade("#6d5a58", 0.7));
      for (const [px, py] of L) line(g, [[px + 0.25, py], [px + 0.3, py - 0.6]], 0.06, fade("#8d7a68", 0.7));
    }
  },

  play(g, o) {
    const { map, d } = o;
    for (const { x, y, f } of decorSpots(o, { every: 3, room: 2 })) {
      if (d.chance(0.45)) fern(g, x, y - 0.05, 0.7 + d.next() * 0.6, d.pick(["#4fae6d", "#357f5f", "#79c76e"]), d);
      else if (d.chance(0.4) && !f.thin) mushroom(g, x, y - 0.05, 0.8 + d.next() * 0.7, 0.7 + d.next() * 0.5, d.pick(["#c98ad6", "#6fb7d9", "#e6a24b"]), d);
    }
    paintGround(g, o, ground);
    for (const f of map.floors) {
      if (!f.thin) continue;
      if (f.skin === "cap") bigCap(g, f, d);
      else branch(g, f, d);
    }
    paintLadders(g, o, { rail: "#6fae5c", rung: "#8a5f45" });
    for (const f of map.floors) {
      if (f.skin === "cap") continue;
      topping(g, f.x0 <= -map.half ? f.x0 - 9 : f.x0, f.x1 >= map.half ? f.x1 + 9 : f.x1, f.y, { depth: 0.3, drop: 0.5, color: C.moss, light: "#c8f59a", seed: Math.round(f.x0 * 9 + f.y * 7), every: 0.6 });
      for (let x = f.x0 + 0.2; x < f.x1 - 0.1; x += 0.22 + d.next() * 0.5) line(g, [[x, f.y - 0.06], [x + (d.next() - 0.5) * 0.24, f.y + 0.1 + d.next() * 0.16]], 0.055, d.pick(["#a9e57f", "#6fbf62", "#d5f7a0"]));
    }
    paintLips(g, o, { color: "#e9ffc0", width: 0.1, alpha: 0.9 });
  },

  glow(g, o) {
    const { map } = o;
    for (const f of map.floors.filter((k) => k.skin === "cap")) {
      const d = createDice(Math.round(f.x0 * 10 + f.y * 100));
      for (const [x, y, r] of spotsOf(f, d)) puff(g, x, y, r * 2.4, C.glow, 0.35);
    }
    for (const p of map.pads) {
      puff(g, p.x, p.cap - 0.2, 2.2, "#ff8a5c", 0.35);
    }
    for (const r of map.hollows) for (const s of [-1, 1]) puff(g, (r.x0 + r.x1) / 2 + s * 2.6, (r.y0 + r.y1) / 2 + 0.5, 1.7, "#8fe6c4", 0.22);
  },

  ...sides({ wall: ["#8a5f45", "#5f3f30", "#38241c"], bar: "#c18a5c", light: "#b6ff8a" }),

  things: {
    ...things({ wood: "#8a5f45", frame: "#c18a5c", metal: "#8f9a6a", blocks: ["#a37352", "#8f6146", "#b9855c"] }),
    pad: { size: [2.9, 1.5], top: 1.12, night: [0.5, 0.42, 0.42], draw: drawPad("#ec4a3c", "#fff3dc") },
    // A hollow log.
    hide: {
      size: [3, 2.5],
      draw(g, { d }) {
        rect(g, -1.3, 1.3, 0, 2.2, vertical(g, 0, 2.2, ["#b27f58", "#7c5140", "#452b2c"]), 0.5);
        for (let i = 0; i < 9; i += 1) line(g, [[-1.2 + d.next() * 0.5, 0.2 + i * 0.22], [0.9 + d.next() * 0.3, 0.24 + i * 0.22]], 0.05, fade("#2c1720", 0.45));
        oval(g, 0, 1.05, 0.95, 1, "#d6a477");
        oval(g, 0, 1.03, 0.76, 0.84, "#1f1218");
        topping(g, -1.25, 1.25, 2.26, { depth: 0.24, drop: 0.4, color: C.moss, light: "#c8f59a", seed: 5, every: 0.6 });
        mushroom(g, 1.05, 2.1, 0.45, 0.45, "#e6a24b", d);
      },
    },
    // A glowing seed on a stalk, or hanging from a leaf.
    lamp: { size: [1.4, 2.2], bulb: 0.4, draw: (g) => { line(g, [[0, 2.2], [0.1, 1.5], [0, 0.8]], 0.08, "#4f7a4a"); shape(g, [[0, 1.02], [0.52, 0.62], [0.46, 0.4], [0, 0.6], [-0.46, 0.4], [-0.52, 0.62]], "#79c76e"); } },
    post: { size: [1.8, 4.2], draw: (g) => {
      g.strokeStyle = "#4f7a4a";
      g.lineWidth = 0.16;
      g.beginPath();
      g.moveTo(0.35, 0);
      g.bezierCurveTo(-0.7, 1.6, 0.8, 3.2, 0, 3.55);
      g.lineTo(0, 3.1);
      g.stroke();
      oval(g, -0.15, 1.5, 0.42, 0.16, "#79c76e", 0.5);
      oval(g, 0.45, 2.4, 0.42, 0.16, "#79c76e", -0.5);
      shape(g, [[0, 3.42], [0.52, 3.05], [0.46, 2.84], [0, 3.02], [-0.46, 2.84], [-0.52, 3.05]], "#79c76e");
    } },
  },
};

// The spots of a cap, the same in the picture and in the glow.
function spotsOf(f, d) {
  const w = f.x1 - f.x0, out = [];
  for (let x = f.x0 + 0.8; x < f.x1 - 0.6; x += 1.1 + d.next() * 0.8) {
    const u = (x - f.x0) / w;
    out.push([x, f.y - 0.45 - d.next() * 0.5 * Math.sin(Math.PI * u), 0.16 + d.next() * 0.2]);
  }
  return out;
}

// A cap that one can walk on: flat top, thick round edge, gills below.
function bigCap(g, f) {
  const d = createDice(Math.round(f.x0 * 10 + f.y * 100));
  const { x0, x1, y } = f, w = x1 - x0, m = (x0 + x1) / 2;
  g.beginPath();
  g.moveTo(x0 + 0.6, y - 1.1);
  g.quadraticCurveTo(m, y - 2.1, x1 - 0.6, y - 1.1);
  g.closePath();
  g.fillStyle = "#e6d2b0";
  g.fill();
  for (let i = 1; i < w * 2; i += 1) line(g, [[x0 + 0.6 + (i * (w - 1.2)) / (w * 2), y - 1.05], [m + (x0 + 0.6 + (i * (w - 1.2)) / (w * 2) - m) * 0.72, y - 1.55]], 0.05, fade("#8a6a5a", 0.6));
  g.beginPath();
  g.moveTo(x0 - 0.1, y - 0.9);
  g.quadraticCurveTo(x0 - 0.1, y, x0 + 0.7, y);
  g.lineTo(x1 - 0.7, y);
  g.quadraticCurveTo(x1 + 0.1, y, x1 + 0.1, y - 0.9);
  g.quadraticCurveTo(m, y - 1.6, x0 - 0.1, y - 0.9);
  g.fillStyle = vertical(g, y - 1.4, y, ["#8fd7c0", "#3f9f9a", "#246a78"]);
  g.fill();
  for (const [x, yy, r] of spotsOf(f, d)) oval(g, x, yy, r * 1.15, r * 0.85, "#fff0c4");
}

// A branch, or a shelf of wood.
function branch(g, f, d) {
  const w = wave(Math.round(f.x0 * 17 + f.y));
  const to = f.x0 < 0 ? f.x0 : f.x1, from = f.x0 < 0 ? f.x1 : f.x0;
  const pts = [], n = 10;
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    pts.push([from + (to - from) * t, f.y - 0.25 - (1.05 - 0.75 * t) * (1 + 0.25 * w(i))]);
  }
  poly(g, [[from, f.y], ...pts, [to, f.y]], vertical(g, f.y - 1.3, f.y, ["#a9774f", "#7c5140", "#452b2c"]));
  for (let k = 1; k < 4; k += 1) line(g, pts.map(([x, y]) => [x, f.y - ((f.y - y) * k) / 4]), 0.05, fade("#2c1720", 0.5));
  if (d.chance(0.8)) fern(g, to + (from - to) * 0.06, f.y - 0.3, 0.8, "#3f8f62", d);
}

