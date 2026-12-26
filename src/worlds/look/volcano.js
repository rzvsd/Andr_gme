// VOLCANO: a temple of gold and green stone in a lake of lava. The light comes from below.

import { dot, fade, line, oval, poly, puff, rect, round, shape, vertical, wave } from "../paint.js";
import { decorSpots, paintGround, paintHollows, paintLadders, paintLips, topping } from "./common.js";
import { sides } from "./sides.js";
import { drawPad, things } from "./things.js";

const C = { stone: "#b9835f", dark: "#3a1a22", gold: "#ffc744", jade: "#35b89a", hot: "#ff7a2c", leaf: "#4f9a4f" };

const rock = {
  base: ["#8a4a48", "#6d363c", "#4f2632", "#341824", "#1f0e18"],
  light: "#ff9a5c", shade: "#12060e", grain: 0.9, grainSize: 7, rough: 0.6, corner: 0.4, droop: 0.4, edge: 1.6, edgeAlpha: 0.28,
  details(g, o) {
    const { d } = o;
    // Cracks with fire in them.
    for (let i = 0; i < o.w * 0.7; i += 1) {
      let x = o.left + d.next() * o.w, y = o.bottom + d.next() * o.h;
      const pts = [[x, y]];
      for (let k = 0; k < 4; k += 1) pts.push([x += (d.next() - 0.5) * 1.5, y -= 0.35 + d.next() * 0.7]);
      line(g, pts, 0.2, fade("#ff5a1c", 0.35));
      line(g, pts, 0.08, "#ffb04a");
    }
  },
};
const inside = (r) => r.y0 >= -0.1 && Math.abs((r.x0 + r.x1) / 2) + (r.x1 - r.x0) / 2 < 31;
const temple = {
  straight: true, base: ["#e8b583", "#c8906a", "#a06c58", "#74474a", "#4a2a38"],
  light: "#ffe0a8", shade: "#2a101a", grain: 0.8, grainSize: 6, edge: 0.7, edgeAlpha: 0.35,
  details(g, o) {
    const { map, d } = o;
    // Big cut blocks, and a green band with signs under each edge one stands on.
    for (const r of map.solids.filter(inside)) {
      for (let y = r.y1, k = 0; y > r.y0; y -= 1.1, k += 1) {
        const y0 = Math.max(r.y0, y - 1.1);
        for (let x = r.x0 - (k % 2) * 0.9; x < r.x1; x += 1.8) {
          const a = Math.max(r.x0, x), b = Math.min(r.x1, x + 1.8);
          rect(g, a + 0.04, b - 0.04, y0 + 0.04, y - 0.04, fade(d.chance(0.5) ? "#fff0c8" : "#5a2c30", 0.05 + d.next() * 0.13), 0.08);
          line(g, [[a + 0.08, y - 0.07], [b - 0.08, y - 0.07]], 0.05, fade("#fff0c8", 0.3));
        }
        line(g, [[r.x0, y0], [r.x1, y0]], 0.07, fade("#2a101a", 0.6));
      }
      for (let i = 0; i < (r.x1 - r.x0) * 0.25; i += 1) {
        const x = r.x0 + d.next() * (r.x1 - r.x0), y = r.y0 + d.next() * (r.y1 - r.y0);
        line(g, [[x, y], [x + 0.3, y - 0.35], [x + 0.2, y - 0.7]], 0.05, fade("#2a101a", 0.6));
      }
    }
    for (const f of map.floors) if (!f.thin && f.y > 1 && f.x1 - f.x0 > 1.4) {
      rect(g, f.x0, f.x1, f.y - 0.95, f.y - 0.4, "#1f7a6c");
      rect(g, f.x0, f.x1, f.y - 0.45, f.y - 0.38, C.gold);
      rect(g, f.x0, f.x1, f.y - 0.98, f.y - 0.9, C.gold);
      for (let x = f.x0 + 0.5, i = 0; x < f.x1 - 0.3; x += 0.9, i += 1) glyph(g, x, f.y - 0.67, 0.17, i % 4, "#ffe08a");
    }
  },
};

function glyph(g, x, y, s, kind, color) {
  if (kind === 0) { dot(g, x, y, s, color); dot(g, x, y, s * 0.5, "#1f7a6c"); }
  else if (kind === 1) line(g, [[x - s, y - s], [x - s, y + s], [x + s, y + s], [x + s, y - s * 0.3], [x, y - s * 0.3]], s * 0.45, color);
  else if (kind === 2) poly(g, [[x - s, y - s], [x, y + s], [x + s, y - s]], color);
  else line(g, [[x - s, y + s * 0.6], [x - s * 0.4, y - s * 0.6], [x + s * 0.3, y + s * 0.6], [x + s, y - s * 0.6]], s * 0.45, color);
}
// A friendly stone face.
function face(g, x, y, s, d) {
  rect(g, x - s, x + s, y - s * 1.1, y + s * 1.15, "#8f5f52", s * 0.3);
  rect(g, x - s * 0.92, x + s * 0.92, y - s * 1.02, y + s * 1.07, "#b9835f", s * 0.26);
  rect(g, x - s * 0.8, x + s * 0.8, y + s * 0.5, y + s * 0.74, "#8f5f52", s * 0.1);
  for (const k of [-1, 1]) {
    dot(g, x + k * s * 0.42, y + s * 0.25, s * 0.25, "#3a1a22");
    dot(g, x + k * s * 0.42, y + s * 0.25, s * 0.14, C.jade);
  }
  poly(g, [[x - s * 0.13, y + s * 0.4], [x + s * 0.13, y + s * 0.4], [x + s * 0.24, y - s * 0.2], [x - s * 0.24, y - s * 0.2]], "#8f5f52");
  rect(g, x - s * 0.55, x + s * 0.55, y - s * 0.72, y - s * 0.38, "#3a1a22", s * 0.08);
  for (let i = -2; i <= 2; i += 1) if (d.chance(0.8)) rect(g, x + i * s * 0.2 - s * 0.08, x + i * s * 0.2 + s * 0.08, y - s * 0.55, y - s * 0.38, "#ffe0a8");
}
function palm(g, x, y, h, d) {
  const lean = (d.next() - 0.5) * 1.2, tip = [x + lean, y + h];
  for (let i = 0; i < 9; i += 1) {
    const t = i / 9, a = [x + lean * t * t, y + h * t], b = [x + lean * (t + 0.12) ** 2, y + h * (t + 0.12)];
    line(g, [a, b], 0.34 - 0.16 * t, i % 2 ? "#6d4238" : "#8a5a44");
  }
  // Leaves: a bent spine with a comb of fingers hanging from it. The far ones first, dark.
  const leaves = [0.12, 0.88, 0.3, 0.7, -0.04, 1.04, 0.5, 0.2, 0.8].map((t, i) => ({ a: t * Math.PI, dark: i < 4 }));
  for (const { a, dark } of leaves) {
    const len = Math.min(3.4, h * 0.46) * (0.85 + d.next() * 0.3), droop = len * (0.42 + d.next() * 0.2);
    const spine = (t) => [tip[0] + Math.cos(a) * len * t, tip[1] + Math.sin(a) * len * 0.62 * Math.sin(t * 2.1) - droop * t * t];
    const top = [], comb = [];
    for (let k = 0; k <= 12; k += 1) {
      const t = k / 12, [px, py] = spine(t);
      top.push([px, py + 0.06]);
      const deep = len * 0.26 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)) ** 0.7;
      comb.push([px + Math.cos(a) * 0.12, py - (k % 2 ? deep : deep * 0.45)]);
    }
    poly(g, [...top, ...comb.reverse()], dark ? "#24583f" : "#3b8a55");
    line(g, top, 0.07, dark ? "#357a50" : "#7cc26a");
  }
  for (const [ox, oy] of [[-0.18, -0.16], [0.16, -0.22], [0, -0.05]]) dot(g, tip[0] + ox, tip[1] + oy, 0.17, "#5a3527");
}

export const volcano = {
  day: { sky: [0.95, 0.92, 0.95], mid: [0.75, 0.74, 0.78] },
  expose: [1.15, 1.25, 1.4],
  night: { sky: [0.62, 0.55, 0.62], far: [0.48, 0.42, 0.5], mid: [0.33, 0.28, 0.36], back: [0.2, 0.17, 0.23], play: [0.29, 0.23, 0.31], things: [0.29, 0.23, 0.31] },
  air: { count: 70, hue: [1, 0.5, 0.16], size: 0.17, drift: [0.5, 1.6], sway: 0.7, opacity: 1, twinkle: 0.7, add: true },
  pulse: (t) => 0.8 + 0.12 * Math.sin(t * 1.9) + 0.08 * Math.sin(t * 5.1),

  sky(g, o) {
    const { d } = o;
    g.fillStyle = vertical(g, o.bottom, o.top, ["#1c0a26", "#43143a", "#8a2440", "#e0532f", "#ffb04a"]);
    g.fillRect(o.left, o.bottom, o.w, o.h);
    for (let i = 0; i < 90; i += 1) dot(g, o.left + d.next() * o.w, o.bottom + o.h * (0.6 + d.next() * 0.4), 0.02 + d.next() ** 4 * 0.07, fade("#ffe0c0", 0.7));
    // The mountain that burns.
    const x = o.left + o.w * 0.56, y = o.bottom + o.h * 0.02, h = o.h * 0.58, w = o.w * 0.36;
    for (let i = 0; i < 46; i += 1) { // smoke, lit from below
      const t = i / 46, px = x + Math.sin(t * 5) * 1.2 + t * t * 9 + (d.next() - 0.5) * (1 + t * 5), py = y + h + t * o.h * 0.42, r = 0.9 + t * 3.4;
      dot(g, px, py, r, fade(d.pick(["#5a2038", "#7a2c3c", "#431830"]), 0.75));
      dot(g, px + r * 0.15, py - r * 0.3, r * 0.6, fade("#ff8a4a", 0.3 * (1 - t)));
    }
    const wv = wave(3), L = [], R = [];
    for (let k = 0; k <= 14; k += 1) {
      const t = k / 14, s = 1.3 + (w - 1.3) * t ** 1.5;
      L.push([x - s + wv(k) * 0.4 * t, y + h * (1 - t)]);
      R.push([x + s + wv(k + 9) * 0.4 * t, y + h * (1 - t)]);
    }
    poly(g, [...L.slice().reverse(), ...R], vertical(g, y, y + h, ["#6d2438", "#4a1a38", "#2c1030"]));
    poly(g, [[x + 0.2, y + h], ...R, [x + w * 0.25, y]], fade("#1c0a26", 0.4));
    puff(g, x, y + h + 0.3, 6, "#ffb04a", 0.95);
    oval(g, x, y + h, 1.35, 0.3, "#fff0b0");
    for (const [a, b, n] of [[-0.6, -0.42, 11], [0.3, 0.2, 8], [0.9, 0.62, 13]]) { // rivers of fire
      const pts = [];
      for (let k = 0; k <= n; k += 1) pts.push([x + a + (b * w * (k / 14) ** 1.4) + wv(k * 1.3 + a) * 0.5, y + h * (1 - k / 14)]);
      line(g, pts, 0.7, fade("#ff5a1c", 0.55));
      line(g, pts, 0.32, "#ffc24a");
    }
  },

  far(g, o) {
    const { d } = o;
    for (const [y, amp, color, seed] of [[o.bottom + o.h * 0.25, 5.5, "#7a2c40", 4], [o.bottom + o.h * 0.13, 5, "#521c34", 9]]) {
      const w = wave(seed);
      const pts = [];
      for (let x = o.left; x <= o.right + 0.7; x += 0.7) pts.push([x, y + Math.abs(w(x * 0.5)) * amp * 1.4 + (d.next() - 0.5) * 0.5]);
      poly(g, [[o.left, o.bottom], ...pts, [o.right, o.bottom]], vertical(g, o.bottom, y + amp, ["#8a3444", color, "#ff7a3c"]));
    }
    // Two steps-pyramids in the haze.
    for (const k of [0.16, 0.86]) {
      const x = o.left + o.w * k, y = o.bottom + o.h * 0.16;
      for (let i = 0; i < 6; i += 1) {
        rect(g, x - 5.4 + i * 0.8, x + 5.4 - i * 0.8, y + i * 1.1, y + (i + 1) * 1.1, i % 2 ? "#6a2a40" : "#7c3446");
        line(g, [[x - 5.4 + i * 0.8, y + (i + 1) * 1.1], [x + 5.4 - i * 0.8, y + (i + 1) * 1.1]], 0.1, "#d9724a");
      }
      rect(g, x - 1, x + 1, y + 6.6, y + 8.2, "#7c3446");
      rect(g, x - 0.4, x + 0.4, y + 6.6, y + 7.7, "#ffb04a");
    }
    g.fillStyle = vertical(g, o.bottom, o.bottom + o.h * 0.45, [fade("#ff7a3c", 0), fade("#ff7a3c", 0.45)]);
    g.fillRect(o.left, o.bottom, o.w, o.h * 0.45);
  },

  mid(g, o) {
    const { d } = o;
    for (let i = 0; i < 11; i += 1) {
      const x = o.left + o.w * ((i + d.next()) / 11), y = o.bottom, h = o.h * (0.2 + d.next() * 0.32), w = 0.9 + d.next() * 0.7;
      if (i % 3 === 0) { // a broken pillar with a head on it
        rect(g, x - w * 0.8, x + w * 0.8, y, y + h, "#5f2c3a");
        for (let k = y + 1; k < y + h; k += 1.5) line(g, [[x - w * 0.8, k], [x + w * 0.8, k]], 0.1, "#3a1626");
        rect(g, x - w * 1.15, x + w * 1.15, y + h, y + h + 0.7, "#7a3c44");
        line(g, [[x - w * 0.8, y], [x - w * 0.8, y + h]], 0.14, "#c0603f");
      } else palm(g, x, y - 0.5, h * 0.95, d);
    }
    const w = wave(12), top = (x) => o.bottom + o.h * 0.09 + w(x * 0.3);
    const pts = [];
    for (let x = o.left; x <= o.right + 0.4; x += 0.4) pts.push([x, top(x)]);
    poly(g, [[o.left, o.bottom], ...pts, [o.right, o.bottom]], vertical(g, o.bottom, o.bottom + o.h * 0.13, ["#4a1c30", "#2a0e20"]));
  },

  back(g, o) {
    const { map, d } = o;
    paintHollows(g, o, {
      color: vertical(g, 0, map.top, ["#7a4a4c", "#5f363f", "#452634"]), light: "#d98a5c",
      details() {
        for (const r of map.hollows) for (let x = r.x0 + 1.2; x < r.x1 - 0.8; x += 2.6) if (r.y1 - r.y0 > 2.4) {
          rect(g, x - 0.62, x + 0.62, r.y0 + 0.7, r.y0 + 2.4, "#3f222e", 0.12);
          glyph(g, x, r.y0 + 1.55, 0.36, d.int(0, 3), "#a5664c");
        }
      },
    });
  },

  play(g, o) {
    const { map, d } = o;
    for (const { x, y, f } of decorSpots(o, { every: 5, room: 2.8 })) {
      if (f.thin) continue;
      if (f.y > 1 && d.chance(0.45)) torch(g, x, y);
      else if (f.y > 1 && d.chance(0.4)) face(g, x, y + 0.85, 0.72, d);
      else if (d.chance(0.6)) for (let k = 0; k < 6; k += 1) { // ferns
        const a = 0.5 + (k / 5) * 2.1;
        shape(g, [[x, y - 0.05], [x + Math.cos(a) * 0.5 - 0.06, y + Math.sin(a) * 0.62], [x + Math.cos(a) * 1.05, y + Math.sin(a) * 0.8], [x + Math.cos(a) * 0.55 + 0.05, y + Math.sin(a) * 0.45]], k % 2 ? "#4f9a4f" : "#2f7a54");
      }
    }
    paintGround(g, o, rock, map.solids.filter((r) => !inside(r)));
    paintGround(g, o, temple, map.solids.filter(inside));
    for (const f of map.floors) {
      if (!f.thin) continue;
      if (f.skin === "bridge") bridge(g, f);
      else slab(g, f, d);
    }
    paintLadders(g, o, { rail: "#6fae5c", rung: "#d9a066" });
    for (const f of map.floors) if (!f.thin && (f.y < 1 || Math.abs(f.x0 + f.x1) / 2 > 28)) topping(g, f.x0 <= -map.half ? f.x0 - 9 : f.x0, f.x1 >= map.half ? f.x1 + 9 : f.x1, f.y, { depth: 0.24, drop: 0.3, color: "#c0683f", light: "#ffb878", seed: Math.round(f.x0 * 3 + f.y * 7) });
    // Vines from the edges.
    for (const f of map.floors) if (!f.thin && f.y > 3) for (const x of [f.x0 + 0.25, f.x1 - 0.25]) if (d.chance(0.6)) {
      const len = 1.2 + d.next() * 1.8, w = wave(Math.round(x * 9));
      for (let k = 0; k < len / 0.25; k += 1) oval(g, x + w(k * 0.4) * 0.25, f.y - 0.15 - k * 0.25, 0.17, 0.11, k % 2 ? "#4f9a4f" : "#7cc25a", d.next() * 3);
    }
    paintLips(g, o, { color: "#fff0b8", width: 0.13 });
  },

  glow(g, o) {
    const { map, d } = o;
    for (const { x, y, f } of decorSpots({ ...o, d }, { every: 7, room: 3 })) if (!f.thin && f.y > 1) {
      puff(g, x, y + 0.2, 1.4, C.hot, 0.3);
      for (let k = 0; k < 3; k += 1) dot(g, x + (d.next() - 0.5) * 0.9, y + 0.1 + d.next() * 0.2, 0.06, "#ffc24a");
    }
    for (const f of map.floors) if (!f.thin && f.y > 1) for (let x = f.x0 + 0.5, i = 0; x < f.x1 - 0.3; x += 0.9, i += 1) if (i % 3 === 0) {
      glyph(g, x, f.y - 0.67, 0.17, i % 4, "#5fbf9f");
    }
  },

  ...sides({ wall: ["#a5605a", "#6a343c", "#38202a"], bar: "#e8b583", light: "#5fffc0" }),

  things: {
    ...things({ wood: "#a5664c", frame: "#e8b583", cap: C.jade, spots: "#ffe08a", metal: C.gold, blocks: ["#e8b583", "#c8906a", "#a06c58"] }),
    pad: { size: [2.9, 1.5], top: 1.12, draw: drawPad("#35b89a", "#ffe08a") },
    // A stone head with an open mouth.
    hide: {
      size: [3, 2.9],
      draw(g) {
        rect(g, -1.3, 1.3, 0, 2.6, vertical(g, 0, 2.6, ["#f0c492", "#c8906a", "#7a4a4c"]), 0.45);
        rect(g, -1.42, 1.42, 2.2, 2.75, "#1f7a6c", 0.12);
        for (let i = -2; i <= 2; i += 1) glyph(g, i * 0.52, 2.47, 0.15, (i + 2) % 4, "#ffe08a");
        for (const s of [-1, 1]) {
          dot(g, s * 0.62, 1.82, 0.3, "#5a3038");
          dot(g, s * 0.62, 1.82, 0.19, "#7ff0d0");
          dot(g, s * 0.62 - 0.05, 1.87, 0.06, "#ffffff");
          rect(g, s * 1.36 - 0.2, s * 1.36 + 0.2, 1.1, 1.8, C.gold, 0.1);
        }
        g.beginPath();
        g.moveTo(-0.85, 0);
        g.lineTo(-0.85, 0.85);
        g.quadraticCurveTo(0, 1.65, 0.85, 0.85);
        g.lineTo(0.85, 0);
        g.closePath();
        g.fillStyle = "#1c0a16";
        g.fill();
        for (const x of [-0.42, 0.18]) rect(g, x, x + 0.24, 0.98, 1.3, "#ffe9c0", 0.04);
      },
    },
    lamp: { size: [1.4, 2.2], bulb: 0.45, draw: (g) => { // a hanging bowl of fire
      for (const s of [-1, 1]) line(g, [[0, 2.2], [s * 0.5, 0.62]], 0.06, C.gold);
      bowl(g, 0, 0.3, 0.55);
    } },
    post: { size: [1.6, 4.2], draw: (g) => {
      rect(g, -0.42, 0.42, 0, 0.35, "#a06c58", 0.05);
      rect(g, -0.2, 0.2, 0.35, 2.5, vertical(g, 0.3, 2.5, ["#e8b583", "#a06c58"]));
      for (const y of [0.9, 1.5, 2.1]) rect(g, -0.25, 0.25, y, y + 0.14, C.jade);
      bowl(g, 0, 2.5, 0.6);
    } },
    crate: {
      size: [1.4, 1.3],
      draw(g) { // a clay jar
        shape(g, [[0, 0], [0.42, 0.06], [0.58, 0.5], [0.34, 0.92], [-0.34, 0.92], [-0.58, 0.5], [-0.42, 0.06]], "#d9803f");
        rect(g, -0.34, 0.34, 0.88, 1.12, "#f0a45c", 0.08);
        line(g, [[-0.54, 0.5], [0.54, 0.5]], 0.17, "#1f7a6c");
        for (const x of [-0.32, 0, 0.32]) glyph(g, x, 0.5, 0.07, 2, "#ffe08a");
        oval(g, -0.25, 0.66, 0.08, 0.16, fade("#ffffff", 0.5), -0.4);
      },
    },
  },
};

function bowl(g, x, y, s) {
  shape(g, [[x, y + s * 1.55], [x + s * 0.42, y + s * 0.85], [x + s * 0.4, y + s * 0.4], [x - s * 0.4, y + s * 0.4], [x - s * 0.42, y + s * 0.85]], "#ff7a2c");
  shape(g, [[x, y + s * 1.2], [x + s * 0.24, y + s * 0.75], [x + s * 0.2, y + s * 0.4], [x - s * 0.2, y + s * 0.4], [x - s * 0.24, y + s * 0.75]], "#ffd98a");
  g.beginPath();
  g.moveTo(x - s, y + s * 0.62);
  g.quadraticCurveTo(x - s * 0.7, y, x, y);
  g.quadraticCurveTo(x + s * 0.7, y, x + s, y + s * 0.62);
  g.closePath();
  g.fillStyle = round(g, x - s * 0.4, y + s * 0.5, 0, s * 1.4, ["#ffe9a0", C.gold, "#a5641c"]);
  g.fill();
}
function torch(g, x, y) {
  rect(g, x - 0.34, x + 0.34, y, y + 0.25, "#a06c58", 0.05);
  rect(g, x - 0.13, x + 0.13, y + 0.2, y + 1.15, "#c8906a");
  bowl(g, x, y + 1.1, 0.42);
}
function bridge(g, f) {
  const sag = (x) => f.y;
  for (const dy of [1.05, 0.06]) {
    const pts = [];
    for (let i = 0; i <= 20; i += 1) {
      const t = i / 20;
      pts.push([f.x0 + (f.x1 - f.x0) * t, f.y + dy - (dy > 0.5 ? 0.55 * Math.sin(Math.PI * t) : 0)]);
    }
    line(g, pts, 0.11, "#d9a066");
    if (dy > 0.5) for (const [x, y] of pts.filter((_, i) => i % 2 === 0)) line(g, [[x, y], [x, f.y]], 0.05, "#b07c4c");
  }
  for (let x = f.x0 + 0.05; x < f.x1 - 0.3; x += 0.46) {
    rect(g, x, x + 0.4, sag(x) - 0.3, sag(x), Math.round(x * 2.17) % 2 ? "#b87a4c" : "#94583c", 0.06);
    dot(g, x + 0.2, f.y - 0.15, 0.04, "#3a1a22");
  }
}
function slab(g, f, d) {
  const w = f.x1 - f.x0;
  rect(g, f.x0, f.x1, f.y - 0.62, f.y, vertical(g, f.y - 0.62, f.y, ["#f0c492", "#c8906a", "#74474a"]), 0.08);
  rect(g, f.x0 + 0.05, f.x1 - 0.05, f.y - 0.5, f.y - 0.22, "#1f7a6c");
  for (let x = f.x0 + 0.5, i = 0; x < f.x1 - 0.3; x += 0.75, i += 1) glyph(g, x, f.y - 0.36, 0.11, i % 4, "#ffe08a");
  const n = Math.max(3, Math.round(w / 0.8)), pts = [[f.x0 + 0.1, f.y - 0.6]];
  for (let i = 1; i < n; i += 1) pts.push([f.x0 + (w * i) / n, f.y - 0.68 - d.next() * 0.75 * Math.sin((Math.PI * i) / n)]);
  poly(g, [...pts, [f.x1 - 0.1, f.y - 0.6]], "#74474a");
}
