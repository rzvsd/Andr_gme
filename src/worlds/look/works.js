// WORKS: inside a clockwork factory. Warm brass and rust against cold green-blue steel; wheels turn, a furnace burns.

import { darker, dot, fade, level, lighter, line, mix, oval, poly, puff, rect, round, vertical } from "../paint.js";
import { decorSpots, paintGround, paintHollows, paintLadders, paintLips } from "./common.js";
import { sides } from "./sides.js";
import { drawPad, things } from "./things.js";

const C = { brass: "#e2a24a", rust: "#a8553a", steel: "#4f7f8a", dark: "#16242e", warm: "#ffb35c", stripe: "#ffc93c" };

export function gear(g, r, teeth, color, { hole = 0.22, spokes = 5, rim = 0.2 } = {}) {
  const outline = () => {
    g.beginPath();
    for (let i = 0; i < teeth; i += 1) {
      const a = (i / teeth) * Math.PI * 2, s = (Math.PI * 2) / teeth;
      for (const [k, q] of [[0, 0.86], [0.22, 0.86], [0.32, 1], [0.68, 1], [0.78, 0.86]]) g.lineTo(Math.cos(a + k * s) * r * q, Math.sin(a + k * s) * r * q);
    }
    g.closePath();
  };
  outline();
  // Holes between the spokes.
  for (let i = 0; i < spokes; i += 1) {
    const a0 = ((i + 0.17) / spokes) * Math.PI * 2, a1 = ((i + 0.83) / spokes) * Math.PI * 2, out = r * (0.86 - rim), inn = r * (hole + 0.14);
    g.moveTo(Math.cos(a0) * out, Math.sin(a0) * out);
    g.arc(0, 0, out, a0, a1);
    g.arc(0, 0, inn, a1 - 0.12, a0 + 0.12, true);
    g.closePath();
  }
  g.fillStyle = round(g, -r * 0.4, r * 0.5, 0, r * 1.7, [lighter(color, 0.45), color, darker(color, 0.45)]);
  g.fill("evenodd");
  g.strokeStyle = fade(darker(color, 0.7), 0.6);
  g.lineWidth = r * 0.03;
  g.stroke();
  g.strokeStyle = fade(lighter(color, 0.6), 0.6);
  g.beginPath();
  g.arc(0, 0, r * 0.78, 0, 7);
  g.stroke();
  dot(g, 0, 0, r * hole, darker(color, 0.4));
  dot(g, -r * 0.03, r * 0.03, r * hole * 0.6, lighter(color, 0.3));
}

function pipe(g, pts, w, color) {
  line(g, pts, w, darker(color, 0.6));
  line(g, pts, w * 0.82, color);
  line(g, pts.map(([x, y]) => [x - w * 0.18, y + w * 0.18]), w * 0.2, lighter(color, 0.45));
  for (const [x, y] of pts) dot(g, x, y, w * 0.62, darker(color, 0.15));
}
function bricks(g, x0, x1, y0, y1, color, d, h = 0.55) {
  rect(g, x0, x1, y0, y1, darker(color, 0.35));
  for (let y = y0, k = 0; y < y1; y += h, k += 1) for (let x = x0 - (k % 2) * h; x < x1; x += h * 2.1) {
    g.fillStyle = mix(color, d.chance(0.5) ? "#000000" : "#ffffff", d.next() * 0.13);
    g.fillRect(x + 0.03, y + 0.03, h * 2.1 - 0.07, h - 0.07);
  }
}

const ground = {
  straight: true, base: ["#6f9aa0", "#4f7f8a", "#3a6070", "#27424f", "#182a35"],
  light: "#b5e0dc", shade: "#0a141b", grain: 0.7, edge: 1.2, edgeAlpha: 0.3,
  details(g, o) {
    const { map, d } = o;
    for (const r of map.solids) {
      const x0 = Math.max(r.x0, o.left), x1 = Math.min(r.x1, o.right);
      for (let y = r.y1; y > Math.max(r.y0, o.bottom); y -= 2.2) {
        line(g, [[x0, y - 0.55], [x1, y - 0.55]], 0.07, fade("#0a141b", 0.7));
        line(g, [[x0, y - 0.62], [x1, y - 0.62]], 0.05, fade("#d3f1ea", 0.25));
        for (let x = Math.ceil(x0 / 2.4) * 2.4; x < x1; x += 2.4) {
          line(g, [[x, y - 0.55], [x, y - 2.75]], 0.07, fade("#0a141b", 0.55));
          for (const k of [0.25, 2.15]) for (const q of [-0.85, -2.45]) {
            dot(g, x + k, y + q, 0.09, fade("#0a141b", 0.6));
            dot(g, x + k - 0.02, y + q + 0.03, 0.06, fade("#cfeae6", 0.6));
          }
          if (d.chance(0.22)) for (let k = 0; k < 4; k += 1) rect(g, x + 0.6, x + 1.8, y - 1.15 - k * 0.36, y - 1 - k * 0.36, fade("#0a141b", 0.75), 0.06);
          else if (d.chance(0.12)) puff(g, x + 1.2, y - 1.6, 1.1, C.rust, 0.5);
        }
      }
    }
  },
};

export const works = {
  day: { far: [0.8, 0.8, 0.82], mid: [0.62, 0.64, 0.68], back: [0.6, 0.62, 0.66] },
  expose: [1.15, 1.15, 1.2],
  night: { sky: [0.66, 0.6, 0.58], far: [0.46, 0.44, 0.48], mid: [0.34, 0.36, 0.42], back: [0.24, 0.26, 0.31], play: [0.33, 0.36, 0.42], things: [0.32, 0.34, 0.39] },
  air: { count: 30, hue: [1, 0.62, 0.25], size: 0.16, drift: [0.35, 0.9], sway: 0.5, opacity: 0.9, twinkle: 0.8, add: true },
  pulse: (t, calm) => 0.86 + (calm ? 0.04 : 0.1) * Math.sin(t * 5.3) * Math.sin(t * 3.1),

  sky(g, o) {
    const { d } = o;
    bricks(g, o.left, o.right, o.bottom, o.top, "#3b5a63", d, 0.75);
    g.fillStyle = vertical(g, o.bottom, o.top, [fade("#0e1c26", 0.75), fade("#0e1c26", 0.1), fade("#ff8a3c", 0.35)]);
    g.fillRect(o.left, o.bottom, o.w, o.h);
    // The glass of the great clock, seen from the inside; the evening sun behind it.
    const x = o.left + o.w * 0.5, y = o.bottom + o.h * 0.56, r = 8.6;
    puff(g, x, y, r * 2.2, "#ffb35c", 0.75);
    dot(g, x, y, r + 0.7, "#2a3a42");
    dot(g, x, y, r + 0.45, "#c98a3c");
    dot(g, x, y, r, "#ffd98a");
    g.save();
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.clip();
    g.fillStyle = vertical(g, y - r, y + r, ["#ffe9b0", "#ffc266", "#f08a4a", "#b8505a"]);
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
    dot(g, x + 2.8, y - 1.2, 2.2, "#fff6d8");
    puff(g, x + 2.8, y - 1.2, 6, "#fff2c4", 0.7);
    for (const [cx, h, w] of [[-7, 4.5, 2.2], [-4.6, 6.2, 1.3], [-2.4, 3.6, 2.6], [0.8, 5, 1.2], [4.6, 3.9, 2.4], [6.6, 6, 1.2]]) {
      rect(g, x + cx - w / 2, x + cx + w / 2, y - r, y - r + h, "#9a4a58");
      for (let k = 0; k < 4; k += 1) puff(g, x + cx + k * 0.7, y - r + h + 0.8 + k * 0.9, 0.9 + k * 0.35, "#fff0d8", 0.5);
    }
    g.restore();
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2, q = [Math.cos(a), Math.sin(a)];
      line(g, [[x, y], [x + q[0] * r, y + q[1] * r]], 0.14, "#3a4a50");
      line(g, [[x + q[0] * r * 0.8, y + q[1] * r * 0.8], [x + q[0] * r * 0.95, y + q[1] * r * 0.95]], i % 3 ? 0.3 : 0.62, "#26343b");
    }
    for (const k of [0.74, 0.985]) {
      g.strokeStyle = "#3a4a50";
      g.lineWidth = 0.2;
      g.beginPath();
      g.arc(x, y, r * k, 0, 7);
      g.stroke();
    }
    line(g, [[x + 0.7, y - 1.2], [x - 3.1, y + 5]], 0.42, "#1c272d");
    line(g, [[x - 0.8, y - 0.6], [x + 3.9, y + 2.4]], 0.55, "#1c272d");
    dot(g, x, y, 0.62, "#c98a3c");
    // Tall windows on both sides.
    for (const k of [-0.36, 0.36]) {
      const wx = x + o.w * k;
      for (let i = 0; i < 3; i += 1) for (let j = 0; j < 5; j += 1) {
        rect(g, wx - 2.4 + i * 1.6, wx - 0.95 + i * 1.6, y - 5 + j * 2.1, y - 3.1 + j * 2.1, d.chance(0.12) ? "#25363d" : mix("#ffb86a", "#e07a4a", 1 - j / 5));
      }
    }
  },

  far(g, o) {
    const { d } = o;
    // Boilers and chimneys.
    for (let i = 0; i < 9; i += 1) {
      const x = o.left + o.w * ((i + 0.2 + d.next() * 0.6) / 9), w = 1 + d.next() * 1.6, h = o.h * (0.35 + d.next() * 0.35);
      rect(g, x - w, x + w, o.bottom, o.bottom + h, level(g, x - w, x + w, ["#1f3a45", "#40707a", "#27474f", "#14272f"]), w * 0.7);
      for (let y = o.bottom + 1; y < o.bottom + h - 1; y += 2.2) {
        line(g, [[x - w, y], [x + w, y]], 0.16, "#122129");
        for (let k = -2; k <= 2; k += 1) dot(g, x + (k * w) / 2.6, y, 0.07, "#6fa3a8");
      }
      if (i % 2) {
        dot(g, x, o.bottom + h * 0.72, w * 0.52, "#c98a3c");
        dot(g, x, o.bottom + h * 0.72, w * 0.42, "#f4ecd2");
        line(g, [[x, o.bottom + h * 0.72], [x + w * 0.22, o.bottom + h * 0.72 + w * 0.24]], 0.09, "#c83c34");
      } else {
        rect(g, x - w * 0.5, x + w * 0.5, o.bottom + h * 0.36, o.bottom + h * 0.36 + 1.4, "#1a1210", 0.3);
        puff(g, x, o.bottom + h * 0.36 + 0.7, 2.4, "#ff7a2c", 0.8);
        for (let k = -2; k <= 2; k += 1) line(g, [[x + k * w * 0.18, o.bottom + h * 0.36 + 0.1], [x + k * w * 0.18, o.bottom + h * 0.36 + 1.3]], 0.08, "#1a1210");
      }
    }
    for (let i = 0; i < 6; i += 1) {
      const y = o.bottom + o.h * (0.3 + i * 0.12), x = o.left + d.next() * o.w;
      pipe(g, [[x - 9, y], [x, y], [x, y - 3 - d.next() * 3], [x + 7, y - 3]], 0.5, d.pick(["#3a6a74", "#8a5a3c"]));
    }
  },

  mid(g, o) {
    const { d } = o;
    // Iron arches with lamps: the hall goes on into the depth.
    for (let x = o.left + 2; x < o.right; x += 12.75) {
      rect(g, x - 0.45, x + 0.45, o.bottom, o.top, level(g, x - 0.45, x + 0.45, ["#4a7f88", "#2a4c57", "#17303a"]));
      for (let y = o.bottom + 1; y < o.top; y += 1.6) dot(g, x, y, 0.1, "#7fb3b5");
      g.strokeStyle = "#2a4c57";
      g.lineWidth = 0.55;
      g.beginPath();
      g.ellipse(x + 6.37, o.bottom + o.h * 0.66, 6.37, 4.25, 0, 0, Math.PI);
      g.stroke();
      rect(g, x, x + 12.75, o.bottom + o.h * 0.66 + 4.1, o.bottom + o.h * 0.66 + 4.7, "#2a4c57");
      for (let k = 0; k < 9; k += 1) line(g, [[x + k * 1.42, o.bottom + o.h * 0.66 + 4.2], [x + (k + 1) * 1.42, o.bottom + o.h * 0.66 + 5.6]], 0.16, "#2a4c57");
    }
    // Warm haze between the arches and the clock.
    g.save();
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = vertical(g, o.bottom, o.top, [fade("#7a5a4a", 0.25), fade("#a56a48", 0.42), fade("#4f6a70", 0.35)]);
    g.fillRect(o.left, o.bottom, o.w, o.h);
    g.restore();
    for (let i = 0; i < 5; i += 1) {
      const x = o.left + o.w * ((i + d.next()) / 5), y = o.bottom + o.h * (0.08 + d.next() * 0.12);
      pipe(g, [[x - 6, y], [x + 2, y], [x + 2, y + 2.6], [x + 8, y + 2.6]], 0.7, d.pick(["#b0683c", "#4f8a90", "#c98a3c"]));
    }
  },

  back(g, o) {
    const { map, d } = o;
    paintHollows(g, o, { color: "#26404b", light: "#5f9aa0" });
    // The shafts of the lifts: a dark slot, rails and chains.
    for (const l of map.lifts) {
      const w = l.w / 2 + 0.35;
      rect(g, l.x - w, l.x + w, l.y0 - 1, map.top + 5, fade("#0c161d", 0.72));
      for (const s of [-1, 1]) {
        rect(g, l.x + s * w - 0.14, l.x + s * w + 0.14, l.y0 - 1, map.top + 5, "#6f9aa0");
        for (let y = l.y0; y < map.top + 5; y += 1.15) rect(g, l.x + s * w - 0.3, l.x + s * w + 0.3, y, y + 0.18, "#a8553a");
      }
      for (let y = l.y0; y < map.top + 5; y += 0.5) oval(g, l.x, y, 0.09, 0.2, Math.round(y * 2) % 2 ? C.brass : "#8a5f2c");
    }
    // Pillars that carry the floors.
    for (let x = -map.half + 4; x < -5; x += 11 + d.next() * 3) for (const s of [-1, 1]) {
      if (map.lifts.some((l) => Math.abs(l.x - s * x) < l.w / 2 + 1.8)) continue;
      rect(g, s * x - 0.42, s * x + 0.42, 0, map.top + 5, level(g, s * x - 0.42, s * x + 0.42, ["#87b5b5", "#3f6a76", "#213a45"]));
      for (const f of map.floors) if (f.x0 < s * x && f.x1 > s * x) {
        poly(g, [[s * x - 1.7, f.y - 0.4], [s * x + 1.7, f.y - 0.4], [s * x + 0.4, f.y - 1.7], [s * x - 0.4, f.y - 1.7]], "#3f6a76");
        dot(g, s * x, f.y - 0.85, 0.24, "#16242e");
      }
    }
  },

  play(g, o) {
    const { map, d } = o;
    for (const { x, y, f } of decorSpots(o, { every: 6, room: 3, only: (f) => !f.belt })) {
      const kind = d.int(0, 3);
      if (kind === 0) { // a valve on a pipe
        pipe(g, [[x, y - 0.1], [x, y + 1.5]], 0.34, "#b0683c");
        g.save();
        g.translate(x, y + 1.55);
        gear(g, 0.46, 9, "#d2574e", { spokes: 4 });
        g.restore();
      } else if (kind === 1) { // a gauge
        rect(g, x - 0.1, x + 0.1, y, y + 1.2, "#8a5f2c");
        dot(g, x, y + 1.5, 0.52, C.brass);
        dot(g, x, y + 1.5, 0.4, "#f4ecd2");
        line(g, [[x, y + 1.5], [x + 0.2, y + 1.74]], 0.07, "#c83c34");
      } else if (kind === 2 && !f.thin) { // wheels left on the floor
        g.save();
        g.translate(x, y + 0.72);
        gear(g, 0.85, 12, "#a8553a");
        g.restore();
      } else { // an oil can
        poly(g, [[x - 0.35, y], [x + 0.35, y], [x + 0.22, y + 0.55], [x - 0.22, y + 0.55]], "#4f8a90");
        line(g, [[x + 0.1, y + 0.55], [x + 0.62, y + 1.05]], 0.08, "#4f8a90");
      }
    }
    paintGround(g, o, ground);
    for (const f of map.floors) if (f.thin) girder(g, f, d);
    paintLadders(g, o, { rail: C.brass, rung: "#8fb8ba" });
    paintLips(g, o, { color: "#ffe2a4", width: 0.13 });
  },

  glow(g, o) {
    const { map, d } = o;
    // Small lamps in a row under the floors, red ones where a shaft opens.
    for (const f of map.floors) if (f.thin) {
      for (const x of [f.x0 + 0.35, f.x1 - 0.35]) {
        if (Math.abs(x) > map.half - 1) continue;
        dot(g, x, f.y - 0.42, 0.13, "#ff5a3c");
        puff(g, x, f.y - 0.42, 0.9, "#ff5a3c", 0.5);
      }
      for (let x = f.x0 + 3; x < f.x1 - 2; x += 5.5) puff(g, x, f.y - 0.9, 1.6 + d.next() * 0.4, C.warm, 0.22);
    }
  },

  movers({ map, d, half, top }) {
    const out = [];
    const shafts = [...new Set(map.lifts.map((l) => l.x))];
    let x = -half + 2;
    while (x < half) {
      const r = 1.6 + d.next() * 2.1, y = 2 + d.next() * (top - 3);
      if (shafts.every((s) => Math.abs(s - x) > r + 2.4)) {
        out.push({ thing: "gear", variant: d.int(0, 2), x, y, z: -9.4, scale: r, turn: (d.chance(0.5) ? 1 : -1) * 0.12 / r, night: [0.2, 0.2, 0.24] });
        // Its partner turns the other way, as many teeth a second.
        const q = r * 0.62, last = out.at(-1);
        out.push({ thing: "gear", variant: d.int(0, 2), x: x + (r + q) * 0.7, y: y + (r + q) * 0.62, z: -9.5, scale: q, turn: (-last.turn * r) / q, night: [0.17, 0.18, 0.22] });
      }
      x += 11 + d.next() * 5;
    }
    return out.slice(0, 14);
  },

  belt: {
    size: [1.6, 0.62],
    draw(g) {
      rect(g, -0.8, 0.8, 0, 0.62, "#1d2a31");
      rect(g, -0.8, 0.8, 0.42, 0.62, "#39474e");
      for (const x of [-0.8, 0, 0.8]) poly(g, [[x - 0.34, 0.42], [x - 0.06, 0.42], [x + 0.2, 0.52], [x - 0.06, 0.62], [x - 0.34, 0.62], [x - 0.08, 0.52]], C.stripe);
      for (const x of [-0.4, 0.4]) {
        dot(g, x, 0.2, 0.17, "#8fb8ba");
        dot(g, x, 0.2, 0.07, "#1d2a31");
        line(g, [[x - 0.12, 0.2], [x + 0.12, 0.2]], 0.04, "#1d2a31");
      }
    },
  },

  ...sides({ wall: ["#5b7f86", "#35525c", "#1d333c"], bar: "#c98a3c", light: "#ffd24a" }),

  things: {
    ...things({ wood: "#a56f47", frame: C.brass, metal: "#7fa9ad", trim: C.stripe, blocks: ["#8fb8ba", "#c98a3c", "#a8553a"] }),
    gear: { size: [2, 2], draw: (g, { variant }) => { g.save(); g.translate(0, 1); gear(g, 0.99, [14, 11, 17][variant], ["#e2a24a", "#a8553a", "#6f9aa0"][variant], { spokes: [6, 5, 7][variant] }); g.restore(); } },
    pad: { size: [2.9, 1.5], top: 1.12, draw: drawPad("#d2574e", "#ffe2a4") },
    // A big locker of steel with a round window.
    hide: {
      size: [2.8, 2.7],
      draw(g) {
        rect(g, -1.2, 1.2, 0.1, 2.5, level(g, -1.2, 1.2, ["#8fc0c0", "#4f7f8a", "#2f505c"]), 0.28);
        rect(g, -1.25, 1.25, 2.1, 2.3, C.brass, 0.05);
        rect(g, -1.25, 1.25, 0.25, 0.45, C.brass, 0.05);
        dot(g, 0, 1.3, 0.82, "#c98a3c");
        dot(g, 0, 1.3, 0.66, "#0d171d");
        for (let i = 0; i < 8; i += 1) dot(g, Math.cos(i * 0.785) * 0.74, 1.3 + Math.sin(i * 0.785) * 0.74, 0.05, "#fff0c8");
        for (const x of [-1, 0.8]) rect(g, x, x + 0.25, 0, 0.14, "#16242e");
        line(g, [[-1.08, 0.6], [-1.08, 2]], 0.07, fade("#ffffff", 0.45));
      },
    },
    lamp: { size: [1.6, 2.2], bulb: 0.4, draw: (g) => factoryLamp(g, 2.2) },
    crate: {
      size: [1.4, 1.3],
      draw(g) { // a barrel
        rect(g, -0.5, 0.5, 0, 1.12, level(g, -0.5, 0.5, ["#ff9a5a", "#d2573c", "#7a2c28"]), 0.14);
        for (const y of [0.3, 0.8]) line(g, [[-0.51, y], [0.51, y]], 0.09, "#5f2422");
        poly(g, [[0, 0.76], [0.2, 0.42], [-0.2, 0.42]], C.stripe);
        line(g, [[-0.42, 1.08], [0.42, 1.08]], 0.06, "#ffd0a8");
      },
    },
  },
};

function factoryLamp(g, top) {
  line(g, [[0, top], [0, 0.9]], 0.08, "#2f505c");
  g.beginPath();
  g.moveTo(-0.68, 0.48);
  g.quadraticCurveTo(-0.6, 1.02, 0, 1.04);
  g.quadraticCurveTo(0.6, 1.02, 0.68, 0.48);
  g.closePath();
  g.fillStyle = level(g, -0.68, 0.68, ["#ffd08a", "#c98a3c", "#7a4c24"]);
  g.fill();
  line(g, [[-0.68, 0.48], [0.68, 0.48]], 0.1, "#5a3a20");
}

// A steel beam: striped edge, a lattice below.
function girder(g, f, d) {
  const x0 = f.x0, x1 = f.x1, y = f.y;
  rect(g, x0, x1, y - 0.62, y, vertical(g, y - 0.62, y, ["#9cc6c4", "#568790", "#2f505c"]));
  if (!f.belt) {
    for (let x = Math.ceil(x0 / 1.2) * 1.2; x < x1; x += 1.2) dot(g, x, y - 0.3, 0.07, "#d5ede8");
    for (const [a, b] of [[x0, Math.min(x0 + 1.5, x1)], [Math.max(x1 - 1.5, x0), x1]]) {
      g.save();
      g.beginPath();
      g.rect(a, y - 0.55, b - a, 0.42);
      g.clip();
      rect(g, a, b, y - 0.55, y - 0.13, "#1d2a31");
      for (let x = a - 0.6; x < b + 0.6; x += 0.5) poly(g, [[x, y - 0.55], [x + 0.25, y - 0.55], [x + 0.55, y - 0.13], [x + 0.3, y - 0.13]], C.stripe);
      g.restore();
    }
  }
  const n = Math.max(1, Math.round((x1 - x0) / 1.5)), s = (x1 - x0) / n;
  for (let i = 0; i < n; i += 1) {
    line(g, [[x0 + i * s, y - 0.62], [x0 + (i + 0.5) * s, y - 1.12], [x0 + (i + 1) * s, y - 0.62]], 0.11, "#3f6a76");
    if (d.chance(0.12)) line(g, [[x0 + i * s, y - 1.1], [x0 + i * s, y - 1.9 - d.next()]], 0.05, "#a8553a");
  }
  rect(g, x0 + 0.1, x1 - 0.1, y - 1.2, y - 1.06, "#568790");
}
