// MANOR: a funny old haunted house. Every room has its own wallpaper; candles, portraits whose eyes shine, a fat moon.

import { darker, dot, fade, level, line, oval, poly, puff, rect, shape, vertical, wave } from "../paint.js";
import { decorSpots, floatRock, paintGround, paintHollows, paintLadders, paintLips, topping } from "./common.js";
import { sides } from "./sides.js";
import { sign, things } from "./things.js";

const C = { wood: "#7a4a3a", dark: "#2a1626", gold: "#f0be5c", candle: "#ffb84d", bone: "#f2e7d2" };
const PAPERS = [["#6f3f7d", "#8a5599"], ["#2f6a63", "#3f847a"], ["#8a3f4d", "#a5535f"], ["#3f4f8f", "#5464a8"], ["#7d6a35", "#968147"], ["#5a3f8f", "#7053aa"], ["#35607d", "#467796"]];

// The rooms of a house: { x0, x1, y0, y1 } between floors and walls.
function roomsOf(map) {
  const levels = [...new Set(map.floors.filter((f) => !f.thin).map((f) => f.y))].sort((a, b) => a - b);
  const out = [];
  levels.forEach((y, i) => {
    const top = (levels[i + 1] ?? map.top + 0.8) - 0.8;
    const walls = map.solids.filter((r) => r.y0 < top - 0.2 && r.y1 > top - 0.6 && r.y1 - r.y0 > 1).map((r) => [r.x0, r.x1]).sort((a, b) => a[0] - b[0]);
    let x = -map.half;
    for (const [a, b] of [...walls, [map.half, map.half]]) {
      if (a - x > 2) out.push({ x0: x, x1: Math.min(a, map.half), y0: y, y1: top });
      x = Math.max(x, b);
    }
  });
  return out;
}

// The house has outer walls: nobody gets there, but one sees them.
const solidsOf = (map) => (map.closed ? [...map.solids, ...[-1, 1].map((s) => ({ x0: Math.min(s * map.half, s * (map.half + 9)), x1: Math.max(s * map.half, s * (map.half + 9)), y0: 0, y1: map.top }))] : map.solids);
const walls = {
  straight: true, base: ["#9a6350", "#7f4d42", "#633a38", "#47282f", "#301a26"],
  light: "#e8a87c", shade: "#170a16", grain: 0.7, edge: 0.6, edgeAlpha: 0.35,
  details(g, o) {
    const { map, d } = o;
    for (const r of solidsOf(map)) {
      const x0 = Math.max(r.x0, o.left), x1 = Math.min(r.x1, o.right), y0 = Math.max(r.y0, o.bottom), y1 = Math.min(r.y1, o.top);
      if (y1 - y0 < 1.4) { // floor boards
        for (let x = x0 + d.next() * 2; x < x1; x += 1.8 + d.next() * 1.8) line(g, [[x, y0], [x, y1]], 0.06, fade("#1d0d18", 0.6));
        line(g, [[x0, y0 + 0.22], [x1, y0 + 0.22]], 0.09, fade("#1d0d18", 0.5));
        line(g, [[x0, y0 + 0.13], [x1, y0 + 0.13]], 0.05, fade(C.gold, 0.55));
      } else if (x1 - x0 < 2) { // a wall: panels
        for (let y = y0 + 0.3; y < y1 - 0.8; y += 1.5) {
          rect(g, x0 + 0.17, x1 - 0.17, y, y + 1.15, fade("#1d0d18", 0.45), 0.06);
          rect(g, x0 + 0.21, x1 - 0.21, y + 0.06, y + 1.12, fade("#c4826a", 0.35), 0.05);
        }
      } else for (let y = y0, k = 0; y < y1; y += 0.62, k += 1) for (let x = x0 - (k % 2) * 0.7; x < x1; x += 1.45) { // cellar stones
        rect(g, x + 0.04, x + 1.38, y + 0.04, y + 0.57, fade(d.chance(0.5) ? "#1d0d18" : "#c98f7a", 0.1 + d.next() * 0.14), 0.12);
      }
    }
  },
};

function candle(g, x, y, s = 1, flame = true) {
  rect(g, x - 0.09 * s, x + 0.09 * s, y, y + 0.42 * s, C.bone, 0.03);
  oval(g, x + 0.07 * s, y + 0.3 * s, 0.05 * s, 0.1 * s, "#fffaf0");
  if (flame) {
    shape(g, [[x, y + 0.9 * s], [x + 0.11 * s, y + 0.6 * s], [x, y + 0.46 * s], [x - 0.11 * s, y + 0.6 * s]], C.candle);
    shape(g, [[x, y + 0.75 * s], [x + 0.05 * s, y + 0.6 * s], [x, y + 0.5 * s], [x - 0.05 * s, y + 0.6 * s]], "#fff3c4");
  }
}
function web(g, x, y, s, dx) {
  for (let i = 0; i <= 4; i += 1) {
    const a = (i / 4) * (Math.PI / 2);
    line(g, [[x, y], [x + dx * Math.cos(a) * s, y - Math.sin(a) * s]], 0.03, fade("#ffffff", 0.35));
  }
  for (const r of [0.35, 0.6, 0.85]) {
    const pts = [];
    for (let i = 0; i <= 4; i += 1) {
      const a = (i / 4) * (Math.PI / 2);
      pts.push([x + dx * Math.cos(a) * s * r, y - Math.sin(a) * s * r]);
      if (i < 4) pts.push([x + dx * Math.cos(a + 0.39) * s * r * 0.86, y - Math.sin(a + 0.39) * s * r * 0.86]);
    }
    line(g, pts, 0.03, fade("#ffffff", 0.35));
  }
}
function frame(g, x, y, w, h) {
  rect(g, x - w / 2 - 0.16, x + w / 2 + 0.16, y - 0.16, y + h + 0.16, darker(C.gold, 0.45), 0.14);
  rect(g, x - w / 2 - 0.12, x + w / 2 + 0.12, y - 0.1, y + h + 0.14, C.gold, 0.12);
  rect(g, x - w / 2, x + w / 2, y, y + h, "#2c2438", 0.05);
}
// Funny ancestors: a potato with a hat, a cat, a one-eyed lady.
function portrait(g, x, y, kind, d) {
  const w = 1.3, h = 1.7;
  frame(g, x, y, w, h);
  g.save();
  g.beginPath();
  g.rect(x - w / 2, y, w, h);
  g.clip();
  rect(g, x - w, x + w, y, y + h, vertical(g, y, y + h, [["#4d6a5f", "#5f4d7a", "#7a5a45"][kind], "#241a30"]));
  const skin = ["#d9b38a", "#8a8fb5", "#b5d99a"][kind];
  oval(g, x, y + 0.02, 0.62, 0.5, ["#8a3f4d", "#3f4f8f", "#5a3f8f"][kind]);
  oval(g, x, y + 0.82, 0.4, 0.46, skin);
  if (kind === 0) {
    rect(g, x - 0.44, x + 0.44, y + 1.12, y + 1.2, "#16101e");
    rect(g, x - 0.28, x + 0.28, y + 1.16, y + 1.6, "#16101e");
    line(g, [[x - 0.2, y + 0.66], [x, y + 0.7], [x + 0.2, y + 0.66]], 0.09, "#4a2c24");
  } else if (kind === 1) {
    for (const s of [-1, 1]) poly(g, [[x + s * 0.38, y + 1.0], [x + s * 0.36, y + 1.48], [x + s * 0.06, y + 1.2]], skin);
    for (const s of [-1, 1]) for (const k of [0, 0.08]) line(g, [[x + s * 0.12, y + 0.7 - k], [x + s * 0.55, y + 0.74 - k * 2]], 0.025, "#f2e7d2");
  } else {
    dot(g, x, y + 1.42, 0.24, "#6a3f8a");
    oval(g, x, y + 1.14, 0.42, 0.2, "#6a3f8a");
  }
  if (kind === 2) dot(g, x, y + 0.86, 0.17, "#fffbe6");
  else for (const s of [-0.15, 0.15]) oval(g, x + s, y + 0.9, 0.09, 0.11, "#fffbe6");
  if (kind === 2) dot(g, x + 0.04, y + 0.86, 0.08, "#1d0d18");
  else for (const s of [-0.13, 0.17]) dot(g, x + s, y + 0.9, 0.05, "#1d0d18");
  g.restore();
  d.next();
}
function window_(g, x, y, w, h, d) {
  g.save();
  const path = new Path2D();
  path.moveTo(x - w / 2, y);
  path.lineTo(x - w / 2, y + h * 0.65);
  path.bezierCurveTo(x - w / 2, y + h * 1.08, x + w / 2, y + h * 1.08, x + w / 2, y + h * 0.65);
  path.lineTo(x + w / 2, y);
  path.closePath();
  g.fillStyle = vertical(g, y, y + h, ["#1b2a63", "#33509a", "#6f9ad0"]);
  g.fill(path);
  g.clip(path);
  dot(g, x + w * 0.16, y + h * 0.66, w * 0.24, "#fff6d0");
  puff(g, x + w * 0.16, y + h * 0.66, w * 0.8, "#cfe2ff", 0.5);
  for (let i = 0; i < 14; i += 1) dot(g, x + (d.next() - 0.5) * w, y + d.next() * h, 0.03, "#ffffff");
  line(g, [[x - w * 0.5, y + h * 0.1], [x - w * 0.2, y + h * 0.42], [x - w * 0.05, y + h * 0.4]], 0.12, "#101a3c"); // a bare branch
  line(g, [[x - w * 0.25, y + h * 0.36], [x - w * 0.28, y + h * 0.62]], 0.08, "#101a3c");
  g.restore();
  g.strokeStyle = "#5a3430";
  g.lineWidth = 0.2;
  g.stroke(path);
  line(g, [[x, y], [x, y + h * 0.93]], 0.1, "#5a3430");
  line(g, [[x - w / 2, y + h * 0.5], [x + w / 2, y + h * 0.5]], 0.1, "#5a3430");
  rect(g, x - w / 2 - 0.2, x + w / 2 + 0.2, y - 0.2, y + 0.02, "#8a5a48", 0.04);
  // Curtains.
  for (const s of [-1, 1]) {
    const q = [[x + s * (w / 2 + 0.55), y + h + 0.15], [x + s * w * 0.12, y + h + 0.15], [x + s * w * 0.3, y + h * 0.62], [x + s * (w / 2 + 0.05), y + h * 0.4], [x + s * (w / 2 + 0.12), y - 0.35], [x + s * (w / 2 + 0.6), y - 0.35]];
    poly(g, q, "#9a3050");
    for (let k = 1; k < 4; k += 1) line(g, [[x + s * (w / 2 + 0.55 - k * 0.16), y + h + 0.1], [x + s * (w / 2 + 0.5 - k * 0.1), y - 0.3]], 0.05, fade("#4a1230", 0.6));
    rect(g, x + s * (w / 2 + 0.3) - 0.26, x + s * (w / 2 + 0.3) + 0.26, y + h * 0.38, y + h * 0.44, C.gold);
  }
  line(g, [[x - w / 2 - 0.75, y + h + 0.2], [x + w / 2 + 0.75, y + h + 0.2]], 0.13, C.gold);
}
function shelf(g, x, y, w, h, d) {
  rect(g, x - w / 2, x + w / 2, y, y + h, "#4f2c2c", 0.05);
  const rows = Math.round(h / 0.85);
  for (let r = 0; r < rows; r += 1) {
    const y0 = y + 0.12 + r * ((h - 0.15) / rows);
    rect(g, x - w / 2 + 0.1, x + w / 2 - 0.1, y0, y0 + 0.7, "#2a1626");
    for (let q = x - w / 2 + 0.14; q < x + w / 2 - 0.25;) {
      const b = 0.1 + d.next() * 0.12, t = 0.4 + d.next() * 0.24;
      if (d.chance(0.86)) rect(g, q, q + b, y0, y0 + t, d.pick(["#c2554e", "#4f8f8a", "#d9a648", "#6a5aa8", "#7fa05a", "#b8a58a"]));
      q += b + 0.02;
    }
  }
  if (d.chance(0.6)) { // a friendly skull
    const sx = x + (d.next() - 0.5) * w * 0.4, sy = y + h;
    oval(g, sx, sy + 0.24, 0.24, 0.22, C.bone);
    rect(g, sx - 0.13, sx + 0.13, sy, sy + 0.12, C.bone, 0.03);
    for (const s of [-0.09, 0.09]) dot(g, sx + s, sy + 0.24, 0.065, "#2a1626");
  }
}

export const manor = {
  house: true, // nothing outside is seen from inside
  expose: [1.4, 1.4, 1.4],
  night: { sky: [0.66, 0.62, 0.78], far: [0.5, 0.46, 0.62], mid: [0.36, 0.33, 0.46], back: [0.26, 0.23, 0.34], play: [0.3, 0.26, 0.37], things: [0.3, 0.26, 0.36] },
  air: { count: 40, hue: [1, 0.88, 0.7], size: 0.11, drift: [0.1, -0.12], sway: 0.8, opacity: 0.5, twinkle: 0.8 },
  pulse: (t, calm) => 0.86 + (calm ? 0.03 : 0.09) * Math.sin(t * 7.1) * Math.sin(t * 2.3),

  sky(g, o) {
    const { d } = o;
    g.fillStyle = vertical(g, o.bottom, o.top, ["#120b2e", "#2c1a52", "#5a3a7d", "#a5668a", "#e59a86"]);
    g.fillRect(o.left, o.bottom, o.w, o.h);
    for (let i = 0; i < 160; i += 1) dot(g, o.left + d.next() * o.w, o.bottom + o.h * (0.4 + d.next() * 0.6), 0.02 + d.next() ** 4 * 0.09, fade("#ffffff", 0.4 + d.next() * 0.6));
    const x = o.left + o.w * 0.64, y = o.bottom + o.h * 0.64;
    puff(g, x, y, 13, "#ffdca8", 0.55);
    dot(g, x, y, 4.2, "#fff0c4");
    for (const [a, b, r] of [[-1.5, 1, 0.9], [1.2, 1.8, 0.6], [0.7, -1.2, 1.1], [-1.8, -1.4, 0.6]]) dot(g, x + a, y + b, r, fade("#e8c48a", 0.6));
    for (let i = 0; i < 9; i += 1) { // bats
      const bx = x - 7 + d.next() * 13, by = y - 2 + d.next() * 7, s = 0.4 + d.next() * 0.5;
      shape(g, [[bx, by + 0.12 * s], [bx + s * 0.6, by + 0.5 * s], [bx + s * 1.4, by + 0.1 * s], [bx + s * 0.6, by + 0.05 * s], [bx, by - 0.25 * s], [bx - s * 0.6, by + 0.05 * s], [bx - s * 1.4, by + 0.1 * s], [bx - s * 0.6, by + 0.5 * s]], "#2c1a52");
    }
  },
  far(g, o) {
    const w = wave(8), y = o.bottom + o.h * 0.22, top = (x) => y + w(x * 0.12) * 2.2;
    const pts = [];
    for (let x = o.left; x <= o.right + 0.5; x += 0.5) pts.push([x, top(x)]);
    poly(g, [[o.left, o.bottom], ...pts, [o.right, o.bottom]], vertical(g, o.bottom, y + 2, ["#5a3a7d", "#3a2260", "#1e1240"]));
    const x = o.left + o.w * 0.3, b = top(x) - 0.5; // the manor on its hill
    for (const [dx, bw, h, roof] of [[-3.4, 1.4, 4.4, 2.4], [0, 2.6, 5.6, 2.6], [3.6, 1.2, 6.6, 3.2], [1.8, 0.6, 7.6, 1.6]]) {
      rect(g, x + dx - bw, x + dx + bw, b, b + h, "#2a1a4a");
      poly(g, [[x + dx - bw - 0.4, b + h], [x + dx, b + h + roof], [x + dx + bw + 0.4, b + h]], "#1b1036");
      for (let k = 1.2; k < h - 0.8; k += 1.6) rect(g, x + dx - 0.25, x + dx + 0.25, b + k, b + k + 0.8, "#ffc46b", 0.1);
    }
  },
  mid(g, o) {
    const { d } = o;
    const w = wave(5), y = o.bottom + o.h * 0.14, top = (x) => y + w(x * 0.2);
    for (let i = 0; i < 9; i += 1) {
      const x = o.left + o.w * ((i + d.next()) / 9);
      const grow = (px, py, a, len, t, n) => {
        const q = [px + Math.cos(a) * len, py + Math.sin(a) * len];
        line(g, [[px, py], q], t, "#2a1a45");
        if (n) for (const k of [-1, 1]) grow(...q, a + k * (0.3 + d.next() * 0.5), len * 0.72, t * 0.62, n - 1);
      };
      grow(x, top(x) - 0.4, Math.PI / 2 + (d.next() - 0.5) * 0.4, 2.6 + d.next() * 1.6, 0.6, 5);
    }
    const pts = [];
    for (let x = o.left; x <= o.right + 0.5; x += 0.5) pts.push([x, top(x)]);
    poly(g, [[o.left, o.bottom], ...pts, [o.right, o.bottom]], vertical(g, o.bottom, y + 1, ["#4a3568", "#22143c"]));
    for (let x = o.left; x < o.right; x += 0.8) {
      line(g, [[x, top(x) - 0.2], [x, top(x) + 1.7]], 0.1, "#1b1036");
      poly(g, [[x - 0.14, top(x) + 1.65], [x + 0.14, top(x) + 1.65], [x, top(x) + 2.05]], "#1b1036");
    }
  },

  back(g, o) {
    const { map, d } = o;
    if (!map.closed) paintHollows(g, o, { color: "#4a2f45", light: "#a5668a" });
    else {
      rect(g, o.left, o.right, o.bottom, o.top, "#1d0f1c");
      let last = -1;
      for (const r of roomsOf(map)) {
        let p = d.int(0, PAPERS.length - 1);
        if (p === last) p = (p + 1) % PAPERS.length;
        last = p;
        room(g, r, PAPERS[p], d, map);
      }
      for (const r of map.hollows) rect(g, r.x0 - 0.05, r.x1 + 0.05, r.y0, r.y1, "#2a1626");
    }
  },

  play(g, o) {
    const { map, d } = o;
    if (!map.closed) for (const { x, y, f } of decorSpots(o, { every: 5, room: 2.4 })) {
      if (d.chance(0.5)) { // round gravestones and pumpkins
        rect(g, x - 0.5, x + 0.5, y - 0.1, y + 1.2, vertical(g, y, y + 1.2, ["#a79ab8", "#6a5f80"]), 0.45);
        for (const s of [-0.16, 0.16]) dot(g, x + s, y + 0.75, 0.08, "#2a1626");
      } else pumpkin(g, x, y, 0.5 + d.next() * 0.25, true);
      if (f.y < -99) break;
    }
    paintGround(g, o, walls, solidsOf(map));
    paintLadders(g, o, { rail: "#8a5a48", rung: C.gold });
    for (const f of map.floors) {
      if (f.thin) floatRock(g, f, d, walls);
      if (map.closed) { // a long carpet in the bigger rooms
        for (const r of roomsOf(map)) if (Math.abs(r.y0 - f.y) < 0.05 && r.x0 >= f.x0 - 1 && r.x1 <= f.x1 + 1 && r.x1 - r.x0 > 9) {
          const a = r.x0 + 1.4, b = r.x1 - 1.4;
          rect(g, a, b, f.y - 0.3, f.y, "#a8324e", 0.06);
          line(g, [[a, f.y - 0.22], [b, f.y - 0.22]], 0.06, C.gold);
          for (let x = a; x < b; x += 0.24) line(g, [[x, f.y - 0.28], [x, f.y - 0.42]], 0.05, C.gold);
        }
      } else topping(g, f.x0 <= -map.half ? f.x0 - 9 : f.x0, f.x1 >= map.half ? f.x1 + 9 : f.x1, f.y, { depth: 0.3, drop: 0.4, color: "#6a7f5a", light: "#b8d08a", seed: Math.round(f.x0 * 5 + f.y * 9) });
    }
    paintLips(g, o, { color: "#ffd9a8", width: 0.11 });
  },

  glow(g, o) {
    const { map, d } = o;
    if (map.closed) for (const r of roomsOf(map)) for (const [x, y] of candlesOf(r, map)) {
      for (const k of [-0.32, 0, 0.32]) candleFlame(g, x + k, y + (k ? 0.42 : 0.55));
      puff(g, x, y + 0.7, 3, C.candle, 0.42);
    }
    else for (const { x, y } of decorSpots(o, { every: 6, room: 2 })) if (d.chance(0.3)) puff(g, x, y + 0.5, 1.4, "#ff9a3c", 0.4);
  },

  movers({ map, d }) {
    if (!map.closed) return [];
    // Two shy ghosts that float through the rooms, behind everything.
    return roomsOf(map).filter((r) => r.x1 - r.x0 > 10).slice(0, 5).map((r, i) => ({ thing: "ghost", x: r.x0 + 3 + d.next() * (r.x1 - r.x0 - 6), y: (r.y0 + r.y1) / 2 + 0.3, z: -9.2, bob: 0.4, pace: 0.7 + i * 0.1, sway: 0.09, kind: "glow", scale: 0.75, flip: i % 2 === 1 }));
  },

  ...sides({ wall: ["#6a4a78", "#46305a", "#281a38"], bar: "#c98f6a", light: "#b98aff" }),

  things: {
    ...things({ wood: "#7a4a3a", frame: "#5a3430", metal: C.gold, cap: "#9a3050", spots: "#ffd9a8", blocks: ["#8a5599", "#a5535f", "#3f847a"] }),
    ghost: {
      size: [1.9, 2.1],
      draw(g) {
        shape(g, [[0, 1.95], [0.55, 1.65], [0.68, 0.9], [0.8, 0.2], [0.42, 0.42], [0.1, 0.14], [-0.25, 0.42], [-0.72, 0.16], [-0.68, 0.9], [-0.55, 1.65]], fade("#a8b6ff", 0.42));
        for (const s of [-0.2, 0.24]) oval(g, s, 1.3, 0.1, 0.14, "#1d1838");
        oval(g, 0.02, 0.98, 0.09, 0.07, "#1d1838");
      },
    },
    // A big wardrobe with one door open.
    hide: {
      size: [2.9, 2.8],
      draw(g) {
        rect(g, -1.25, 1.25, 0.1, 2.45, level(g, -1.25, 1.25, ["#a5644c", "#7a4a3a", "#4f2c2c"]), 0.1);
        poly(g, [[-1.38, 2.4], [-0.6, 2.62], [0, 2.78], [0.6, 2.62], [1.38, 2.4]], "#8a5542");
        rect(g, -0.92, 0.92, 0.28, 2.22, "#160a16", 0.08);
        poly(g, [[0.92, 2.22], [1.34, 2.36], [1.34, 0.12], [0.92, 0.28]], "#a5644c");
        poly(g, [[-0.92, 2.22], [-1.34, 2.36], [-1.34, 0.12], [-0.92, 0.28]], "#c07a5c");
        for (const x of [-0.5, -0.1, 0.3]) line(g, [[x, 2.05], [x + 0.05, 1.7]], 0.05, C.gold);
        line(g, [[-0.9, 2.06], [0.9, 2.06]], 0.07, C.gold);
        for (const s of [-1, 1]) dot(g, s * 1.05, 1.2, 0.07, C.gold);
        for (const s of [-1, 1]) dot(g, s * 1.05, 0.08, 0.13, "#4f2c2c");
      },
    },
    lamp: { size: [1.8, 2.2], bulb: 0.5, draw: (g) => { // a small chandelier
      line(g, [[0, 2.2], [0, 1.1]], 0.07, C.gold);
      g.strokeStyle = C.gold;
      g.lineWidth = 0.09;
      g.beginPath();
      g.moveTo(-0.7, 0.85);
      g.quadraticCurveTo(-0.5, 0.35, 0, 0.75);
      g.quadraticCurveTo(0.5, 0.35, 0.7, 0.85);
      g.stroke();
      for (const x of [-0.7, 0, 0.7]) candle(g, x, 0.85, 0.62, false);
      dot(g, 0, 1.1, 0.12, C.gold);
    } },
    crate: {
      size: [1.5, 1.35],
      draw(g) { // a travel chest
        rect(g, -0.62, 0.62, 0, 0.8, vertical(g, 0, 0.8, ["#a5644c", "#6b3f35"]), 0.06);
        g.beginPath();
        g.moveTo(-0.64, 0.78);
        g.bezierCurveTo(-0.64, 1.25, 0.64, 1.25, 0.64, 0.78);
        g.closePath();
        g.fillStyle = "#b87356";
        g.fill();
        for (const x of [-0.42, 0.42]) rect(g, x - 0.07, x + 0.07, 0, 1.08, C.gold);
        rect(g, -0.13, 0.13, 0.55, 0.88, C.gold, 0.04);
        dot(g, 0, 0.7, 0.05, "#2a1626");
      },
    },
  },
};

// Where the candle holders hang in a room.
function candlesOf(r, map) {
  const w = r.x1 - r.x0, n = Math.max(1, Math.round(w / 9)), out = [];
  for (let i = 0; i < n; i += 1) {
    const x = r.x0 + (w * (i + 0.5)) / n;
    if (map.doors.every((q) => Math.abs(q.x - x) > 1.5 || Math.abs(q.y - r.y0) > 1)) out.push([x, r.y0 + 2.35]);
  }
  return out;
}
function candleFlame(g, x, y) {
  shape(g, [[x, y + 0.34], [x + 0.09, y + 0.1], [x, y], [x - 0.09, y + 0.1]], C.candle);
}

function room(g, r, [a, b], d, map) {
  const w = r.x1 - r.x0, h = r.y1 - r.y0;
  g.save();
  g.beginPath();
  g.rect(r.x0, r.y0, w, h);
  g.clip();
  rect(g, r.x0, r.x1, r.y0, r.y1, a);
  const kind = d.int(0, 3);
  if (kind === 0) for (let x = r.x0; x < r.x1; x += 1.1) rect(g, x, x + 0.55, r.y0, r.y1, b);
  else for (let y = r.y0 + 1.6, k = 0; y < r.y1 + 1; y += 0.95, k += 1) for (let x = r.x0 - (k % 2) * 0.6; x < r.x1 + 1; x += 1.2) {
    if (kind === 1) poly(g, [[x, y - 0.42], [x + 0.36, y], [x, y + 0.42], [x - 0.36, y]], b);
    else if (kind === 2) sign(g, x, y, 0, 0.2, b);
    else for (const [p, q] of [[0, 0.17], [0.17, 0], [0, -0.17], [-0.17, 0]]) dot(g, x + p, y + q, 0.13, b);
  }
  // Wainscot, a rail, a cornice.
  rect(g, r.x0, r.x1, r.y0, r.y0 + 1.25, "#5f3835");
  for (let x = r.x0 + 0.2; x < r.x1; x += 1.05) rect(g, x, x + 0.8, r.y0 + 0.2, r.y0 + 1.02, "#75473f", 0.05);
  rect(g, r.x0, r.x1, r.y0 + 1.2, r.y0 + 1.36, "#8f5a4a");
  rect(g, r.x0, r.x1, r.y1 - 0.24, r.y1, "#8f5a4a");
  const lights = candlesOf(r, map);
  // Furniture on the wall, between the doors and the candles.
  const busy = [...lights.map(([x]) => [x, 0.7]), ...map.doors.filter((q) => Math.abs(q.y - r.y0) < 1).map((q) => [q.x, 1.25]), ...map.lockers.filter((q) => Math.abs(q.y - r.y0) < 1).map((q) => [q.x, 1.4]), ...map.ladders.map((l) => [l.x, 0.8])];
  for (let x = r.x0 + 1.5, i = d.int(0, 4); x < r.x1 - 1.3; x += 0.5) {
    const kinds = ["window", "portrait", "shelf", "portrait", "clock"];
    const k = kinds[i % kinds.length];
    const half = { window: 1.7, portrait: 0.95, shelf: 1.15, clock: 0.6 }[k];
    if (x - half < r.x0 || x + half > r.x1 || busy.some(([q, s]) => Math.abs(q - x) < s + half)) continue;
    if (k === "window" && h > 4) window_(g, x, r.y0 + 1.7, 1.9, 2.1, d);
    else if (k === "shelf") shelf(g, x, r.y0, 1.9, Math.min(3, h - 1.4), d);
    else if (k === "clock") {
      rect(g, x - 0.36, x + 0.36, r.y0, r.y0 + 2.5, "#6b3f35", 0.08);
      poly(g, [[x - 0.5, r.y0 + 2.45], [x, r.y0 + 2.95], [x + 0.5, r.y0 + 2.45]], "#8a5542");
      dot(g, x, r.y0 + 2.05, 0.27, "#fff3d0");
      line(g, [[x, r.y0 + 2.2], [x, r.y0 + 2.05], [x + 0.13, r.y0 + 1.98]], 0.05, "#2a1626");
      rect(g, x - 0.2, x + 0.2, r.y0 + 0.4, r.y0 + 1.6, "#1d0f1c", 0.05);
      line(g, [[x, r.y0 + 1.6], [x + 0.06, r.y0 + 0.85]], 0.04, C.gold);
      dot(g, x + 0.06, r.y0 + 0.8, 0.1, C.gold);
    } else portrait(g, x, r.y0 + 1.9, d.int(0, 2), d);
    busy.push([x, half]);
    i += 1;
    x += half;
  }
  for (const [x, y] of lights) {
    line(g, [[x - 0.32, y], [x, y - 0.22], [x + 0.32, y]], 0.09, C.gold);
    line(g, [[x, y - 0.4], [x, y + 0.1]], 0.1, C.gold);
    for (const k of [-0.32, 0, 0.32]) candle(g, x + k, y + (k ? 0 : 0.13), 1);
  }
  web(g, r.x0, r.y1, 1.5 + d.next(), 1);
  if (d.chance(0.6)) web(g, r.x1, r.y1, 1.2 + d.next(), -1);
  // Dark in the corners.
  g.fillStyle = vertical(g, r.y0, r.y1, [fade("#160a1c", 0.5), fade("#160a1c", 0), fade("#160a1c", 0.12)]);
  g.fillRect(r.x0, r.y0, w, h);
  g.fillStyle = level(g, r.x0, r.x1, [fade("#160a1c", 0.45), [0.15, fade("#160a1c", 0)], [0.85, fade("#160a1c", 0)], fade("#160a1c", 0.45)]);
  g.fillRect(r.x0, r.y0, w, h);
  g.restore();
}

export function pumpkin(g, x, y, s, lit) {
  for (const k of [-0.5, 0.5, 0]) oval(g, x + k * s, y + s * 0.62, s * 0.62, s * 0.66, k ? "#d9742c" : "#f09a44");
  rect(g, x - 0.08 * s, x + 0.1 * s, y + s * 1.2, y + s * 1.5, "#5f8a45", 0.04);
  const c = lit ? "#ffe79a" : "#2a1626";
  for (const k of [-0.3, 0.3]) poly(g, [[x + (k - 0.16) * s, y + 0.7 * s], [x + (k + 0.16) * s, y + 0.7 * s], [x + k * s, y + 0.98 * s]], c);
  line(g, [[x - 0.42 * s, y + 0.46 * s], [x - 0.15 * s, y + 0.34 * s], [x + 0.15 * s, y + 0.34 * s], [x + 0.42 * s, y + 0.46 * s]], 0.12 * s, c);
}
