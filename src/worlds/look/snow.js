// SNOW: a mountain at night under green northern lights. Moon-blue snow, clear ice, small warm windows far away.

import { darker, dot, fade, lighter, line, mix, oval, poly, puff, rect, round, vertical, wave } from "../paint.js";
import { decorSpots, paintGround, paintHollows, paintLadders, paintLips, topping } from "./common.js";
import { things } from "./things.js";

const C = { rock: "#4a5f8c", deep: "#1b2747", light: "#a9c6f5", snow: "#eef5ff", shade: "#9db9e8", ice: "#7fe3ff", iceDeep: "#2f8fd0", wood: "#8a5a3a", warm: "#ffc46b", leaf: "#2c5f6e" };

const ground = {
  base: ["#7d95c8", "#5f77ab", "#41557f", "#2a3860", "#1a2443"],
  light: "#bcd3ff", shade: "#0d1530", grain: 0.75, rough: 0.5, corner: 0.5, droop: 0.35, edge: 2.8,
  details(g, o) {
    const { d } = o;
    // Broken rock: leaning faces, each with a light and a dark side.
    for (let i = 0; i < o.w * 2.2; i += 1) {
      const x = o.left + d.next() * o.w, y = o.bottom + d.next() * o.h, s = 0.5 + d.next() * 1.7;
      const lean = 0.25 + d.next() * 0.4;
      poly(g, [[x, y], [x + s, y + s * lean], [x + s * 1.2, y - s * 0.6], [x + s * 0.3, y - s]], fade(d.chance(0.5) ? "#93abdc" : "#16203f", 0.16));
      line(g, [[x, y], [x + s, y + s * lean]], 0.05, fade("#cfe0ff", 0.22));
    }
  },
};

function pine(g, x, y, h, color, snow, d) {
  rect(g, x - h * 0.03, x + h * 0.03, y - 0.1, y + h * 0.3, darker(color, 0.4));
  for (let i = 0; i < 4; i += 1) {
    const w = h * (0.3 - i * 0.062), y0 = y + h * (0.14 + i * 0.2), tip = y0 + h * 0.34;
    const lean = (d.next() - 0.5) * 0.04 * h;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x + lean, tip);
    g.quadraticCurveTo(x + w * 0.35, y0 + h * 0.08, x + w, y0 - h * 0.02);
    g.quadraticCurveTo(x + w * 0.4, y0 + h * 0.02, x, y0 - h * 0.03);
    g.quadraticCurveTo(x - w * 0.4, y0 + h * 0.02, x - w, y0 - h * 0.02);
    g.quadraticCurveTo(x - w * 0.35, y0 + h * 0.08, x + lean, tip);
    g.fill();
    if (!snow) continue;
    g.fillStyle = snow;
    g.beginPath();
    g.moveTo(x + lean, tip);
    g.quadraticCurveTo(x - w * 0.3, y0 + h * 0.1, x - w, y0 - h * 0.01);
    g.quadraticCurveTo(x - w * 0.45, y0 + h * 0.07, x - w * 0.1, y0 + h * 0.1);
    g.quadraticCurveTo(x + w * 0.1, y0 + h * 0.2, x + lean, tip);
    g.fill();
  }
}

function mountains(g, o, { y, amp, color, snow, seed, width, haze }) {
  const { d } = o;
  for (let x = o.left - width; x < o.right + width; x += width * (0.55 + d.next() * 0.35)) {
    const h = amp * (0.6 + d.next() * 0.55), w = width * (0.75 + d.next() * 0.4), top = y + h;
    const cx = x + w * (d.next() - 0.5) * 0.15;
    const side = (s) => {
      const pts = [];
      for (let k = 0; k <= 6; k += 1) pts.push([cx + s * w * (k / 6) * (0.9 + 0.12 * Math.sin(k * 2.1 + x)), top - h * 1.25 * (k / 6) + Math.sin(k * 3.7 + x) * h * 0.035]);
      return pts;
    };
    const L = side(-1), R = side(1);
    poly(g, [...L.slice().reverse(), ...R.slice(1), [cx, o.bottom - 5]], color);
    // The far side of the ridge is dark.
    poly(g, [[cx, top], ...R.slice(1), [cx + w * 0.12, y - h * 0.4], [cx - w * 0.06, top - h * 0.55], [cx + w * 0.05, top - h * 0.3]], darker(color, 0.22));
    // Snow on top, with a torn edge.
    const cap = [[cx, top]];
    for (let k = 0; k <= 6; k += 1) cap.push([cx + w * (0.36 - k * 0.12) , top - h * (0.45 + (k % 2 ? 0.02 : 0.16)) + Math.abs(k - 3) * h * 0.005]);
    poly(g, [[cx, top], R[1], [cx + w * 0.3, top - h * 0.42], [cx + w * 0.18, top - h * 0.3], [cx + w * 0.08, top - h * 0.5], [cx - w * 0.04, top - h * 0.34], [cx - w * 0.16, top - h * 0.52], [cx - w * 0.24, top - h * 0.36], L[2]], snow);
    poly(g, [[cx, top], R[1], [cx + w * 0.3, top - h * 0.42], [cx + w * 0.18, top - h * 0.3], [cx + w * 0.08, top - h * 0.5], [cx + w * 0.02, top - h * 0.3]], mix(snow, color, 0.55));
  }
  if (haze) {
    g.fillStyle = vertical(g, y - amp * 0.6, y + amp * 0.75, [fade(haze, 0), fade(haze, 0.9)]);
    g.fillRect(o.left, o.bottom, o.w, o.h);
  }
  return seed;
}

export const snow = {
  expose: [1.12, 1.12, 1.08],
  night: { sky: [0.62, 0.66, 0.8], far: [0.5, 0.55, 0.7], mid: [0.34, 0.39, 0.55], back: [0.17, 0.2, 0.3], play: [0.21, 0.25, 0.38], things: [0.2, 0.24, 0.34] },
  air: { count: 90, hue: [0.86, 0.93, 1], size: 0.24, drift: [-0.7, -1.7], sway: 0.6, opacity: 0.55 },

  sky(g, o) {
    const { d } = o;
    g.fillStyle = vertical(g, o.bottom, o.top, ["#0b1238", "#142560", "#23478c", "#4a86b8", "#8cc4d4"]);
    g.fillRect(o.left, o.bottom, o.w, o.h);
    for (let i = 0; i < 260; i += 1) {
      const y = o.bottom + o.h * (0.35 + d.next() * 0.65), r = 0.02 + d.next() ** 4 * 0.09;
      dot(g, o.left + d.next() * o.w, y, r, fade("#ffffff", 0.35 + d.next() * 0.65));
    }
    // Northern lights: curtains of thin rays along a slow curve.
    for (const [y0, amp, hue, alpha, seed] of [[o.bottom + o.h * 0.66, 2.2, "#5dffb0", 0.13, 5], [o.bottom + o.h * 0.75, 1.7, "#58d6ff", 0.1, 9], [o.bottom + o.h * 0.6, 2.6, "#9a7bff", 0.07, 14]]) {
      const w = wave(seed);
      for (let x = o.left; x < o.right; x += 0.11) {
        const y = y0 + w(x * 0.12) * amp + w(x * 0.5) * 0.5;
        const h = 3.5 + 3 * Math.abs(w(x * 0.7 + 3)) + 1.4 * w(x * 3.1);
        g.fillStyle = vertical(g, y - 0.7, y + h, [fade(hue, 0), [0.75, fade(hue, alpha * (0.7 + 0.5 * w(x * 1.7)))], [0.9, fade(lighter(hue, 0.4), alpha * 1.5)], fade(hue, 0)]);
        g.fillRect(x, y - 0.7, 0.2, h + 0.7);
      }
    }
    // The moon, low and large.
    const mx = o.left + o.w * 0.7, my = o.bottom + o.h * 0.68;
    puff(g, mx, my, 9, "#bfe2ff", 0.4);
    dot(g, mx, my, 2.1, "#f4faff");
    g.save();
    g.beginPath();
    g.arc(mx, my, 2.1, 0, 7);
    g.clip();
    for (const [x, y, r] of [[-0.7, 0.5, 0.6], [0.5, 0.9, 0.35], [0.4, -0.5, 0.7], [-0.9, -0.8, 0.4]]) dot(g, mx + x, my + y, r, fade("#b9d3ee", 0.55));
    puff(g, mx + 1.6, my - 1.6, 2.6, "#7ea4d6", 0.5);
    g.restore();
  },

  far(g, o) {
    mountains(g, o, { y: o.bottom + o.h * 0.27, amp: 9, width: 13, color: "#4b6ea8", snow: "#c9def8", haze: "#5f93c4" });
    mountains(g, o, { y: o.bottom + o.h * 0.14, amp: 7.5, width: 10, color: "#36558f", snow: "#a9c5ee", haze: "#4474ad" });
  },

  mid(g, o) {
    const { d } = o;
    // Hills with a wood, and a village with warm windows.
    for (const [y, amp, color, trees, seed] of [[o.bottom + o.h * 0.27, 1.4, "#5c7fb4", "#2a4a74", 3], [o.bottom + o.h * 0.17, 1.8, "#7f9fd0", "#1f3a5e", 8]]) {
      const w = wave(seed);
      const top = (x) => y + w(x * 0.16) * amp + w(x * 0.5) * 0.3;
      for (let x = o.left; x < o.right; x += 0.35 + d.next() * 0.8) if (w(x * 0.33 + 7) > -0.1) pine(g, x, top(x) - 0.2, 1.6 + d.next() * 2, mix(trees, color, d.next() * 0.2), fade("#dceaff", 0.55), d);
      g.beginPath();
      g.moveTo(o.left, o.bottom);
      for (let x = o.left; x <= o.right + 0.5; x += 0.5) g.lineTo(x, top(x));
      g.lineTo(o.right, o.bottom);
      g.fillStyle = vertical(g, o.bottom, y + amp, [lighter(color, 0.3), color, darker(color, 0.35)]);
      g.fill();
      if (seed !== 8) continue;
      for (let i = 0; i < 7; i += 1) {
        const x = o.left + o.w * ((i + 0.3 + d.next() * 0.5) / 7), yy = top(x) - 0.35, s = 0.8 + d.next() * 0.3;
        rect(g, x - s, x + s, yy, yy + s * 1.1, "#3a3f63");
        poly(g, [[x - s * 1.35, yy + s], [x, yy + s * 2.1], [x + s * 1.35, yy + s]], "#e4efff");
        rect(g, x + s * 0.5, x + s * 0.8, yy + s * 1.4, yy + s * 2.2, "#3a3f63");
        puff(g, x, yy + s * 0.55, s * 1.9, C.warm, 0.6);
        for (const k of [-0.45, 0.45]) rect(g, x + k * s - 0.17, x + k * s + 0.17, yy + 0.3, yy + 0.75, "#ffe2a0", 0.04);
      }
    }
  },

  back(g, o) {
    const { d } = o;
    paintHollows(g, o, {
      color: vertical(g, 0, o.map.top, ["#5a72b0", "#3f5590", "#2c3d70"]), light: "#8fb0ee",
      details() {
        // Ice walls: long facets from top to bottom, some with light in them.
        for (let i = 0; i < o.w * 1.3; i += 1) {
          const x = o.left + d.next() * o.w, y = d.next() * o.map.top, h = 1.5 + d.next() * 3, w = 0.3 + d.next() * 0.7;
          poly(g, [[x, y + h], [x + w, y + h * 0.8], [x + w * 0.8, y], [x - w * 0.3, y + h * 0.25]], fade(d.pick(["#8cc6ff", "#bfe6ff", "#1f2d5e"]), 0.16));
        }
      },
    });
  },

  play(g, o) {
    const { map, d } = o;
    // Trees and stones behind the walkers.
    for (const { x, y, f } of decorSpots(o, { every: 5, room: 4.2, only: (f) => !f.thin && !f.icy })) if (d.chance(0.7)) pine(g, x, y - 0.1, 2.6 + d.next() * 2.2, "#2f5a72", "#dcebff", d, f);
    paintGround(g, o, ground);
    paintLadders(g, o, { rail: "#9a6a48", rung: "#c08a5e" });
    for (const r of map.rides) slide(g, r);
    for (const f of map.floors) {
      if (f.thin) {
        // A hanging slab of ice and rock.
        const m = (f.x0 + f.x1) / 2, w = f.x1 - f.x0;
        const pts = [[f.x0, f.y - 0.05]];
        const n = Math.max(4, Math.round(w / 0.7));
        for (let i = 0; i <= n; i += 1) pts.push([f.x0 + (w * i) / n, f.y - 0.45 - (0.35 + d.next() * 0.7) * Math.sin((Math.PI * i) / n) ** 0.6]);
        pts.push([f.x1, f.y - 0.05]);
        poly(g, pts, vertical(g, f.y - 1.4, f.y, ["#8fb4ea", "#5a7ab8", "#33487f"]));
        for (let x = f.x0 + 0.4; x < f.x1 - 0.3; x += 0.35 + d.next() * 0.6) {
          const len = (0.35 + d.next() * 0.8) * (0.5 + 0.5 * Math.sin((Math.PI * (x - f.x0)) / w)), y = f.y - 0.55;
          poly(g, [[x - 0.09, y], [x + 0.09, y], [x + 0.01, y - len]], fade("#c9efff", 0.8));
        }
        if (Math.abs(m) < 0) dot(g, m, f.y, 1, C.ice);
      }
      if (f.icy) iceTop(g, f, map, d);
      else topping(g, f.x0 <= -map.half ? f.x0 - 9 : f.x0, f.x1 >= map.half ? f.x1 + 9 : f.x1, f.y, { depth: f.thin ? 0.32 : 0.42, drop: 0.55, color: C.snow, light: "#ffffff", seed: Math.round(f.x0 * 7 + f.y * 13) });
    }
    // Icicles under overhangs.
    for (const r of map.solids) {
      for (let x = r.x0 + 0.4; x < r.x1 - 0.3; x += 0.4 + d.next() * 1.3) {
        if (map.solids.some((q) => q !== r && x > q.x0 - 0.1 && x < q.x1 + 0.1 && q.y1 > r.y0 - 0.6 && q.y0 < r.y0)) continue;
        if (r.y0 < 1) continue;
        const len = 0.3 + d.next() ** 2 * 1.1;
        poly(g, [[x - 0.1, r.y0 + 0.15], [x + 0.1, r.y0 + 0.15], [x + 0.01, r.y0 - len]], fade("#bfeaff", 0.75));
      }
    }
    paintLips(g, o, { color: "#ffffff", icy: "#d8fbff", width: 0.12 });
  },

  glow(g, o) {
    for (const f of o.map.floors) if (f.icy) {
      g.fillStyle = vertical(g, f.y - 0.9, f.y, [fade(C.ice, 0.3), fade(C.ice, 0)]);
      g.fillRect(f.x0, f.y - 0.9, f.x1 - f.x0, 0.9);
    }
    for (const r of o.map.rides) line(g, [[r.ax, r.ay - 0.1], [r.bx, r.by - 0.1]], 0.35, fade(C.ice, 0.16));
  },

  things: {
    ...things({ wood: "#8a5a3a", frame: "#eef5ff", cap: "#7fe3ff", spots: "#ffffff", metal: "#5b78b8", blocks: ["#eef5ff", "#dbeaff", "#c3ddff"] }),
    // A small igloo to hide in.
    hide: {
      size: [3, 2.7],
      draw(g) {
        g.beginPath();
        g.moveTo(-1.35, 0);
        g.bezierCurveTo(-1.4, 2.9, 1.4, 2.9, 1.35, 0);
        g.closePath();
        g.fillStyle = round(g, -0.5, 1.6, 0.1, 2.3, ["#ffffff", "#d5e6ff", "#8aa9de"]);
        g.fill();
        g.save();
        g.clip();
        g.strokeStyle = fade("#5f82c4", 0.6);
        g.lineWidth = 0.05;
        for (let y = 0.45; y < 2.4; y += 0.45) {
          line(g, [[-1.5, y], [1.5, y]], 0.05, fade("#6a8ccb", 0.6));
          for (let x = -1.4 + ((y / 0.45) % 2) * 0.3; x < 1.5; x += 0.62) line(g, [[x, y], [x * 0.96, y + 0.45]], 0.05, fade("#6a8ccb", 0.6));
        }
        g.restore();
        g.beginPath();
        g.moveTo(-0.62, 0);
        g.bezierCurveTo(-0.66, 1.75, 0.66, 1.75, 0.62, 0);
        g.closePath();
        g.fillStyle = "#16224a";
        g.fill();
        g.strokeStyle = "#f4f9ff";
        g.lineWidth = 0.16;
        g.stroke();
      },
    },
    lamp: { size: [1.2, 2.2], bulb: 0.35, draw: (g) => lantern(g, 0.75, true) },
    post: {
      size: [1.6, 4.2],
      draw(g) {
        rect(g, -0.09, 0.09, 0, 3.3, "#5d4030", 0.05);
        rect(g, -0.05, 0, 0, 3.3, "#a87a55");
        line(g, [[-0.05, 3.45], [0.45, 3.45]], 0.12, "#5d4030");
        topping(g, -0.35, 0.35, 0.2, { depth: 0.2, drop: 0.1, color: C.snow, seed: 4 });
        g.save();
        g.translate(0, 2.1);
        lantern(g, 0.75, false);
        g.restore();
      },
    },
    // A block of clear ice with something frozen in it.
    crate: {
      size: [1.5, 1.35],
      draw(g, { d }) {
        rect(g, -0.58, 0.58, 0, 1.1, vertical(g, 0, 1.1, ["#d9f7ff", "#86d6f7", "#3f8fd0"]), 0.12);
        g.save();
        g.beginPath();
        g.roundRect(-0.58, 0, 1.16, 1.1, 0.12);
        g.clip();
        poly(g, [[-0.6, 1.1], [-0.1, 1.1], [-0.6, 0.35]], fade("#ffffff", 0.5));
        poly(g, [[0.1, 0], [0.62, 0], [0.62, 0.75]], fade("#1c5fa8", 0.35));
        oval(g, 0.05, 0.5, 0.26, 0.16, fade("#ff9a5a", 0.75), 0.3); // a little fish
        poly(g, [[0.26, 0.56], [0.46, 0.74], [0.42, 0.44]], fade("#ff9a5a", 0.75));
        dot(g, -0.08, 0.5, 0.035, "#1b2747");
        for (let i = 0; i < 9; i += 1) dot(g, -0.5 + d.next(), 0.1 + d.next() * 0.9, 0.02 + d.next() * 0.03, fade("#ffffff", 0.7));
        g.restore();
        topping(g, -0.58, 0.58, 1.14, { depth: 0.14, drop: 0.12, color: C.snow, seed: 6, over: 0.04 });
      },
    },
  },
};

function lantern(g, y, hung) {
  if (hung) line(g, [[0, 2.2], [0, y + 0.6]], 0.06, "#3a3f63");
  rect(g, -0.3, 0.3, y - 0.42, y - 0.3, "#2a2f55", 0.05);
  rect(g, -0.26, 0.26, y - 0.32, y + 0.34, fade("#ffdf9c", 0.5), 0.06);
  for (const x of [-0.26, 0, 0.26]) line(g, [[x, y - 0.32], [x, y + 0.34]], 0.05, "#2a2f55");
  poly(g, [[-0.38, y + 0.32], [0, y + 0.64], [0.38, y + 0.32]], "#2a2f55");
  topping(g, -0.3, 0.3, y + 0.5, { depth: 0.12, drop: 0.05, color: C.snow, seed: 2, over: 0.02 });
}

function iceTop(g, f, map, d) {
  const x0 = f.x0 <= -map.half ? f.x0 - 9 : f.x0 - 0.1, x1 = f.x1 >= map.half ? f.x1 + 9 : f.x1 + 0.1;
  g.save();
  g.beginPath();
  g.roundRect(x0, f.y - 0.62, x1 - x0, 0.62, 0.16);
  g.fillStyle = vertical(g, f.y - 0.62, f.y, ["#e4fcff", "#8fe4ff", "#3fa2df", "#2c6fb5"]);
  g.fill();
  g.clip();
  for (let x = x0; x < x1; x += 0.8 + d.next() * 2) {
    const w = 0.15 + d.next() * 0.5;
    poly(g, [[x, f.y], [x + w, f.y], [x + w - 0.5, f.y - 0.62], [x - 0.5, f.y - 0.62]], fade("#ffffff", 0.35));
  }
  g.restore();
}

// The big slide: a chute of ice between two banks of snow.
function slide(g, r) {
  const len = Math.hypot(r.bx - r.ax, r.by - r.ay), nx = (r.by - r.ay) / len, ny = -(r.bx - r.ax) / len;
  const s = ny > 0 ? 1 : -1; // up from the slide
  const at = (t, off) => [r.ax + (r.bx - r.ax) * t + nx * s * off, r.ay + (r.by - r.ay) * t + ny * s * off];
  const w = wave(3);
  const under = [], top = [];
  for (let i = 0; i <= 30; i += 1) {
    top.push(at(i / 30, 0));
    under.push(at(i / 30, -1.15 - 0.25 * w(i * 0.8)));
  }
  poly(g, [...top, ...under.slice().reverse()], "#cfe2ff");
  poly(g, [...top.map((p, i) => at(i / 30, -0.55)), ...under.slice().reverse()], fade("#7f9fd8", 0.75));
  line(g, [at(0.005, -0.28), at(0.995, -0.28)], 0.56, "#63c8f2");
  line(g, [at(0.005, -0.12), at(0.995, -0.12)], 0.22, "#d6f8ff");
  for (let i = 1; i < 16; i += 1) line(g, [at(i / 16, -0.42), at(i / 16 + 0.02, -0.2)], 0.07, fade("#ffffff", 0.75));
  // Arrows that say where it goes.
  for (let i = 1; i < 6; i += 1) {
    const [x, y] = at(i / 6, -0.8);
    const ux = (r.bx - r.ax) / len, uy = (r.by - r.ay) / len;
    line(g, [[x - ux * 0.3 + nx * 0.22, y - uy * 0.3 + ny * 0.22], [x, y], [x - ux * 0.3 - nx * 0.22, y - uy * 0.3 - ny * 0.22]], 0.11, "#2f7fc4");
  }
}
