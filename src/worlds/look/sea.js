// SEA: a sunken ship among corals. Deep blue-green water, light from far above, warm portholes, jellyfish that shine.

import { darker, dot, fade, lighter, line, mix, oval, poly, puff, rect, round, shape, vertical, wave } from "../paint.js";
import { decorSpots, floatRock, inPart, paintGround, paintHollows, paintLadders, paintLips, topping } from "./common.js";
import { sides } from "./sides.js";
import { drawPad, things } from "./things.js";

const C = { sand: "#f1d9a0", plank: "#a56f47", plankDark: "#4d2f2c", gold: "#ffcf5c", warm: "#ffc46b", kelp: "#3f9e6e" };
const CORAL = ["#ff6f7d", "#ff9a4d", "#c86bff", "#ffd15c", "#ff7ec8", "#4fd6c0"];

const reef = {
  base: ["#7fa7ad", "#5f8a98", "#456c82", "#2f4d69", "#1c314c"],
  light: "#bfeee4", shade: "#0a1d33", grain: 0.9, grainSize: 7, rough: 0.75, corner: 0.9, droop: 0.5, edge: 2.2, edgeAlpha: 0.3,
  details(g, o) {
    const { d } = o;
    for (let i = 0; i < o.w * 2.4; i += 1) {
      const x = o.left + d.next() * o.w, y = o.bottom + d.next() * o.h, r = 0.12 + d.next() ** 2 * 0.55;
      oval(g, x, y, r * 1.15, r, fade("#12304a", 0.35));
      oval(g, x - r * 0.12, y - r * 0.18, r * 0.95, r * 0.7, fade("#9fd3cf", 0.16));
    }
    for (let i = 0; i < o.w * 1.1; i += 1) {
      const x = o.left + d.next() * o.w, y = o.bottom + d.next() * o.h, hue = d.pick(CORAL);
      for (let k = 0; k < 5; k += 1) dot(g, x + (d.next() - 0.5) * 1.2, y + (d.next() - 0.5) * 0.8, 0.06 + d.next() * 0.09, fade(hue, 0.5));
    }
  },
};
const ship = {
  straight: true, base: ["#c08a5a", "#a56f47", "#85553c", "#5d3a30", "#3c2627"],
  light: "#f0c28c", shade: "#1f1118", grain: 0.7, edge: 0.7, edgeAlpha: 0.3,
  details(g, o) {
    const { d, map } = o;
    for (const r of map.solids.filter(inPart(map, "ship"))) {
      const flat = r.x1 - r.x0 > r.y1 - r.y0;
      const rows = Math.max(1, Math.round((r.y1 - r.y0) / 0.42));
      if (flat || rows > 1) for (let i = 0; i <= rows; i += 1) {
        const y = r.y0 + ((r.y1 - r.y0) * i) / rows;
        line(g, [[r.x0, y], [r.x1, y]], 0.06, fade("#24131a", 0.75));
        line(g, [[r.x0, y - 0.07], [r.x1, y - 0.07]], 0.04, fade("#ffdca8", 0.3));
        for (let x = r.x0 + (i % 2) * 1.6 + d.next(); x < r.x1; x += 2.4 + d.next() * 1.6) {
          line(g, [[x, y], [x, y + (r.y1 - r.y0) / rows]], 0.05, fade("#24131a", 0.7));
          dot(g, x - 0.14, y + 0.2, 0.04, "#2a1820");
          dot(g, x + 0.14, y + 0.2, 0.04, "#2a1820");
        }
      }
      for (let i = 0; i < (r.x1 - r.x0) * 0.6; i += 1) dot(g, r.x0 + d.next() * (r.x1 - r.x0), r.y0 + d.next() * (r.y1 - r.y0), 0.05 + d.next() * 0.1, fade(d.pick(["#7fd0b0", "#e9e2c8", "#4f9e86"]), 0.5));
    }
  },
};

function coral(g, x, y, s, hue, kind, d) {
  if (kind === 0) { // a branching one
    const grow = (px, py, a, len, w, depth) => {
      const q = [px + Math.cos(a) * len, py + Math.sin(a) * len];
      line(g, [[px, py], q], w, hue);
      line(g, [[px - w * 0.2, py], [q[0] - w * 0.2, q[1]]], w * 0.3, lighter(hue, 0.4));
      if (depth) for (const k of [-1, 1]) grow(...q, a + k * (0.35 + d.next() * 0.3), len * 0.72, w * 0.72, depth - 1);
      else dot(g, ...q, w * 0.75, lighter(hue, 0.5));
    };
    grow(x, y - 0.1, Math.PI / 2 + (d.next() - 0.5) * 0.3, s * 0.55, s * 0.17, 3);
  } else if (kind === 1) { // a fan
    g.save();
    g.translate(x, y);
    for (let i = 0; i <= 14; i += 1) {
      const a = 0.35 + (i / 14) * 2.45, r = s * (1.1 + 0.18 * Math.sin(i * 2.2));
      line(g, [[0, -0.1], [Math.cos(a) * r, Math.sin(a) * r]], 0.07 * s, hue);
    }
    for (const r of [0.45, 0.72, 0.98]) {
      g.strokeStyle = fade(lighter(hue, 0.3), 0.8);
      g.lineWidth = 0.05 * s;
      g.beginPath();
      g.arc(0, 0, r * s, 0.35, 2.8);
      g.stroke();
    }
    g.restore();
  } else if (kind === 2) { // tubes
    for (const [dx, h] of [[-0.42, 0.8], [0.4, 0.95], [0, 1.35]]) {
      rect(g, x + dx * s - 0.17 * s, x + dx * s + 0.17 * s, y - 0.1, y + h * s, vertical(g, y, y + h * s, [lighter(hue, 0.25), hue, darker(hue, 0.35)]), 0.1 * s);
      oval(g, x + dx * s, y + h * s, 0.19 * s, 0.09 * s, lighter(hue, 0.5));
      oval(g, x + dx * s, y + h * s, 0.11 * s, 0.05 * s, darker(hue, 0.65));
    }
  } else { // a brain
    g.save();
    g.beginPath();
    g.arc(x, y - 0.1, s * 0.65, 0, Math.PI);
    g.closePath();
    g.fillStyle = round(g, x - s * 0.2, y + s * 0.4, 0, s, [lighter(hue, 0.35), hue, darker(hue, 0.45)]);
    g.fill();
    g.clip();
    for (let i = 0; i < 7; i += 1) {
      const w = wave(i + Math.round(x * 10));
      line(g, Array.from({ length: 9 }, (_, k) => [x - s * 0.7 + (k / 8) * 1.4 * s, y + i * s * 0.11 + w(k) * s * 0.06]), 0.05 * s, fade(darker(hue, 0.5), 0.6));
    }
    g.restore();
  }
}
function weed(g, x, y, h, hue, d) {
  for (let k = 0; k < 4; k += 1) {
    const w = wave(Math.round(x * 13) + k * 7), dx = (k - 1.5) * 0.2, H = h * (0.6 + d.next() * 0.5), L = [], R = [];
    for (let i = 0; i <= 10; i += 1) {
      const t = i / 10, cx = x + dx * (1 + t) + w(t * 4 + k) * 0.35 * t * Math.min(1.6, h * 0.5), s = 0.13 * (1 - t) ** 0.6 + 0.02;
      L.push([cx - s, y - 0.1 + t * H]);
      R.push([cx + s, y - 0.1 + t * H]);
    }
    poly(g, [...L, ...R.reverse()], k % 2 ? hue : darker(hue, 0.25));
  }
}
function fish(g, x, y, s, hue, way) {
  g.save();
  g.translate(x, y);
  g.scale(way * s, s);
  poly(g, [[-0.42, 0], [-0.85, 0.32], [-0.72, 0], [-0.85, -0.32]], hue);
  oval(g, 0, 0, 0.55, 0.3, hue);
  g.restore();
}

export const sea = {
  expose: [0.76, 0.76, 0.84],
  night: { sky: [0.62, 0.72, 0.85], far: [0.5, 0.62, 0.74], mid: [0.36, 0.46, 0.58], back: [0.2, 0.25, 0.33], play: [0.23, 0.29, 0.38], things: [0.22, 0.27, 0.35] },
  air: { count: 46, hue: [0.75, 0.95, 1], size: 0.34, drift: [0, 1.1], sway: 0.35, opacity: 0.5, ring: 1 },
  pulse: (t) => 0.82 + 0.18 * Math.sin(t * 1.1),

  sky(g, o) {
    const { d } = o;
    g.fillStyle = vertical(g, o.bottom, o.top, ["#8ff0e4", "#3fbecb", "#1c86ab", "#125a8a", "#0a2f5c"]);
    g.fillRect(o.left, o.bottom, o.w, o.h);
    puff(g, o.left + o.w * 0.56, o.top + 1, 15, "#eafff2", 0.75, 0.6);
    for (let i = 0; i < 16; i += 1) {
      const x = o.left + o.w * (0.3 + d.next() * 0.5), w = 0.4 + d.next() * 1.4, lean = (x - o.left - o.w * 0.56) * 1.3;
      g.fillStyle = vertical(g, o.bottom + 2, o.top, [fade("#eafff4", 0.3), fade("#c4fff0", 0.1), fade("#c4fff0", 0)]);
      g.beginPath();
      g.moveTo(x, o.top);
      g.lineTo(x + w, o.top);
      g.lineTo(x + w * 2.6 + lean, o.bottom);
      g.lineTo(x + lean, o.bottom);
      g.fill();
    }
    // The bright skin of the sea.
    const w = wave(6);
    for (let k = 0; k < 5; k += 1) for (let x = o.left; x < o.right; x += 0.9) oval(g, x + d.next(), o.top - 0.3 - k * 0.55 + w(x + k * 3) * 0.3, 0.5 + d.next() * 0.9, 0.09, fade("#ffffff", 0.35 - k * 0.06));
    // A great whale far off.
    const [x, y] = [o.left + o.w * 0.3, o.bottom + o.h * 0.6], hue = "#1f7598";
    shape(g, [[x - 5.4, y + 0.2], [x - 3, y + 1.7], [x + 1, y + 1.4], [x + 4.6, y + 0.3], [x + 6.2, y + 0.9], [x + 4.4, y - 0.35], [x + 1, y - 1.1], [x - 3, y - 1.3], [x - 5.2, y - 0.8]], hue);
    shape(g, [[x + 5.6, y + 0.5], [x + 7.4, y + 2.1], [x + 6.9, y + 0.8], [x + 7.9, y - 0.2], [x + 6.1, y + 0.2]], hue);
    shape(g, [[x - 1.9, y - 0.9], [x - 0.6, y - 2.6], [x - 0.2, y - 0.9]], darker(hue, 0.15));
    shape(g, [[x - 5.2, y - 0.7], [x - 3, y - 0.55], [x + 1, y - 0.75], [x - 2.8, y - 1.25]], "#4ba7bd");
    dot(g, x - 3.9, y + 0.15, 0.13, "#c9f6f4");
  },

  far(g, o) {
    const { d } = o;
    for (const [y, amp, color, seed] of [[o.bottom + o.h * 0.32, 4.4, "#2f8ea6", 4], [o.bottom + o.h * 0.18, 3.6, "#1f6f8f", 12]]) {
      const w = wave(seed), top = (x) => y + w(x * 0.24) * amp + Math.max(0, w(x * 0.8 + 4)) * 1.6;
      for (let x = o.left; x < o.right; x += 1 + d.next() * 3) if (w(x * 0.4) > 0) weed(g, x, top(x) - 0.4, 3 + d.next() * 5, mix(color, "#2f9f86", 0.35), d);
      const pts = [];
      for (let x = o.left; x <= o.right + 0.4; x += 0.4) pts.push([x, top(x)]);
      poly(g, [[o.left, o.bottom], ...pts, [o.right, o.bottom]], vertical(g, o.bottom, y + amp, [lighter(color, 0.2), color, darker(color, 0.45)]));
    }
    for (let k = 0; k < 4; k += 1) {
      const x = o.left + d.next() * o.w, y = o.bottom + o.h * (0.45 + d.next() * 0.35), way = d.chance(0.5) ? 1 : -1;
      for (let i = 0; i < 16; i += 1) fish(g, x + (d.next() + d.next() - 1) * 4, y + (d.next() + d.next() - 1) * 1.5, 0.28 + d.next() * 0.2, "#7fd6dd", way);
    }
  },

  mid(g, o) {
    const { d } = o;
    const w = wave(17), y = o.bottom + o.h * 0.13, top = (x) => y + w(x * 0.2) * 1.4;
    for (let x = o.left; x < o.right; x += 2.2 + d.next() * 4) weed(g, x, top(x) - 0.3, 6 + d.next() * 10, mix("#1f7f74", "#3aa27c", d.next()), d);
    for (let x = o.left; x < o.right; x += 1.2 + d.next() * 1.6) coral(g, x, top(x), 1.1 + d.next() * 1.4, mix(d.pick(CORAL), "#1f6f8f", 0.45), d.int(0, 3), d);
    const pts = [];
    for (let x = o.left; x <= o.right + 0.5; x += 0.5) pts.push([x, top(x)]);
    poly(g, [[o.left, o.bottom], ...pts, [o.right, o.bottom]], vertical(g, o.bottom, y + 1, ["#8fb9a4", "#4d8790", "#1d4a63"]));
    g.fillStyle = vertical(g, o.bottom, o.top, [fade("#1c86ab", 0), fade("#1c86ab", 0.15), fade("#12608a", 0.55)]);
    g.fillRect(o.left, o.bottom, o.w, o.h);
  },

  back(g, o) {
    const { map, d } = o;
    paintHollows(g, o, { color: "#24506a", light: "#5fa9b5" });
    for (const p of map.parts.filter((k) => k.kind === "ship")) {
      const s = p.x0 < 0 ? 1 : -1;
      const X = (t) => (s > 0 ? p.x0 + t * (p.x1 - p.x0) : p.x1 - t * (p.x1 - p.x0)); // 0 the bow, 1 the broken end
      // The far side of the hull: planks, ribs, round windows.
      const hull = new Path2D();
      hull.moveTo(X(0.02), 10);
      hull.lineTo(X(0.1), 5.2);
      hull.lineTo(X(0.26), 2.6);
      hull.lineTo(X(0.96), 2.6);
      for (const [t, y] of [[1.02, 4], [0.95, 5.2], [1.0, 6.6], [0.93, 7.7], [0.98, 10]]) hull.lineTo(X(t), y);
      hull.closePath();
      g.save();
      g.clip(hull);
      g.fillStyle = vertical(g, 2, 10, ["#8a5c42", "#6b4437", "#44292b"]);
      g.fillRect(p.x0 - 3, 0, p.x1 - p.x0 + 6, 12);
      for (let y = 2.8; y < 10; y += 0.62) {
        line(g, [[p.x0 - 1, y], [p.x1 + 2, y]], 0.06, fade("#1f1118", 0.7));
        line(g, [[p.x0 - 1, y - 0.07], [p.x1 + 2, y - 0.07]], 0.04, fade("#e0a878", 0.2));
      }
      for (let i = 1; i < 9; i += 1) rect(g, X(i / 9) - 0.2, X(i / 9) + 0.2, 2, 10, fade("#3b2326", 0.85));
      roughen2(g, p);
      g.restore();
      for (const t of [0.2, 0.42, 0.64, 0.86]) {
        const x = X(t), y = 7.2;
        dot(g, x, y, 0.72, C.gold);
        dot(g, x, y, 0.72, fade("#5d3a18", 0.35));
        dot(g, x, y, 0.55, "#ffe9ad");
        line(g, [[x - 0.5, y], [x + 0.5, y]], 0.08, "#8a6a2c");
        line(g, [[x, y - 0.5], [x, y + 0.5]], 0.08, "#8a6a2c");
      }
      // A broken mast, a torn sail, ropes.
      const mx = X(0.36);
      poly(g, [[mx - 0.32, 10], [mx - 0.22 + s * 0.7, 21.5], [mx + 0.1 + s * 0.7, 21], [mx + 0.2 + s * 0.75, 22], [mx + 0.32, 10]], "#7d5340");
      line(g, [[mx - 0.12, 10], [mx + s * 0.6, 21]], 0.1, fade("#e0a878", 0.5));
      const yard = 19.2, cx = mx + s * 0.55;
      line(g, [[cx - 5, yard + 0.5], [cx + 5, yard - 0.4]], 0.28, "#6b4437");
      const sail = [[cx - 4.6, yard + 0.3], [cx - 4.9, 16], [cx - 3.9, 14.2], [cx - 3.1, 15.1], [cx - 1.9, 13.2], [cx - 0.8, 14.4], [cx + 0.6, 12.8], [cx + 1.7, 14.7], [cx + 2.8, 13.9], [cx + 4.3, 15.4], [cx + 4.7, yard - 0.5]];
      poly(g, sail, vertical(g, 13, 19, ["#e9e4cd", "#b9c4b8", "#7ea0a0"]));
      for (let i = 1; i < 8; i += 1) line(g, [[cx - 4.6 + i * 1.15, yard + 0.2], [cx - 4.7 + i * 1.15, 14.8]], 0.05, fade("#4f7a80", 0.5));
      oval(g, cx + 0.2, 16.8, 1.15, 1.2, fade("#d2574e", 0.75));
      dot(g, cx - 0.25, 17, 0.2, "#e9e4cd");
      dot(g, cx + 0.65, 17, 0.2, "#e9e4cd");
      line(g, [[cx - 0.35, 16.35], [cx + 0.2, 16.1], [cx + 0.75, 16.35]], 0.14, "#e9e4cd"); // a smile, not a skull
      for (const t of [0.03, 0.97]) line(g, [[X(t), 10.2], [mx + s * 0.66, 20.6]], 0.06, "#4f3a34");
      // Treasure under the hatch.
      const tx = X(0.72);
      rect(g, tx - 0.9, tx + 0.9, 3.4, 4.3, "#7a4a2c", 0.08);
      for (const k of [-0.7, 0, 0.7]) rect(g, tx + k - 0.1, tx + k + 0.1, 3.4, 4.3, C.gold);
      for (let i = 0; i < 26; i += 1) oval(g, tx + (d.next() - 0.5) * 1.7, 4.25 + d.next() ** 2 * 0.6, 0.16, 0.11, d.pick([C.gold, "#ffe79a", "#e0a02c"]));
    }
  },

  play(g, o) {
    const { map, d } = o;
    const built = inPart(map, "ship");
    for (const { x, y, f } of decorSpots(o, { every: 3, room: 2.2 })) {
      const onShip = built({ x0: x - 0.1, x1: x + 0.1, y0: y - 0.3, y1: y });
      if (d.chance(onShip ? 0.2 : 0.55)) coral(g, x, y, 0.7 + d.next() * 0.9, d.pick(CORAL), d.int(0, 3), d);
      else if (d.chance(onShip ? 0.2 : 0.7)) weed(g, x, y, 1.6 + d.next() * 2.4, d.pick(["#46b77a", "#2f8f78", "#8fc95a"]), d);
      if (f.x0 > 1e9) break;
    }
    paintGround(g, o, reef, map.solids.filter((r) => !built(r)));
    paintGround(g, o, ship, map.solids.filter(built));
    paintLadders(g, o, { rail: "#c9a26a", rung: "#8a5f45" });
    for (const f of map.floors) {
      if (f.thin) floatRock(g, f, d, reef);
      const wood = built({ x0: f.x0, x1: f.x1, y0: f.y - 0.3, y1: f.y });
      if (wood) {
        line(g, [[f.x0 + 0.05, f.y - 0.16], [f.x1 - 0.05, f.y - 0.16]], 0.1, fade(C.gold, 0.9));
        continue;
      }
      topping(g, f.x0 <= -map.half ? f.x0 - 9 : f.x0, f.x1 >= map.half ? f.x1 + 9 : f.x1, f.y, { depth: 0.36, drop: 0.35, color: C.sand, light: "#fff5cf", seed: Math.round(f.x0 * 5 + f.y * 9), over: 0.05 });
      for (let x = f.x0 + 0.5; x < f.x1 - 0.4; x += 0.5 + d.next() * 1.6) {
        if (d.chance(0.12)) star(g, x, f.y - 0.12, 0.22, d.pick(CORAL));
        else dot(g, x, f.y - 0.16 - d.next() * 0.1, 0.035 + d.next() * 0.03, fade("#a9814a", 0.7));
      }
    }
    // Weed that hangs under rock.
    for (const r of map.solids) if (r.y0 > 1 && !built(r)) for (let x = r.x0 + 0.5; x < r.x1 - 0.4; x += 0.6 + d.next() * 1.6) line(g, [[x, r.y0 + 0.1], [x + 0.12, r.y0 - 0.4 - d.next() * 0.5], [x, r.y0 - 0.8 - d.next() * 0.9]], 0.1, fade("#3aa27c", 0.85));
    paintLips(g, o, { color: "#fff8d8", width: 0.11, alpha: 0.95 });
  },

  glow(g, o) {
    const { map, d } = o;
    for (const p of map.parts.filter((k) => k.kind === "ship")) for (const t of [0.2, 0.42, 0.64, 0.86]) {
      const x = p.x0 < 0 ? p.x0 + t * (p.x1 - p.x0) : p.x1 - t * (p.x1 - p.x0);
      puff(g, x, 7.2, 2.6, C.warm, 0.45);
      dot(g, x, 7.2, 0.5, fade(C.warm, 0.35));
    }
    for (const { x, y } of decorSpots(o, { every: 4, room: 2 })) if (d.chance(0.45)) {
      const hue = d.pick(["#5fffe0", "#ff8ad8", "#ffd15c"]);
      for (let i = 0; i < 7; i += 1) {
        const a = 0.5 + (i / 6) * 2.1, q = [x + Math.cos(a) * 0.45, y + Math.sin(a) * 0.55];
        line(g, [[x, y], q], 0.07, darker(hue, 0.4));
        dot(g, ...q, 0.09, hue);
      }
      puff(g, x, y + 0.35, 1.5, hue, 0.35);
    }
  },

  movers({ d, half, top }) {
    const out = [];
    for (let i = 0; i < 5; i += 1) out.push({ thing: "jelly", variant: i % 3, x: -half + (2 * half * (i + d.next())) / 5, y: 5 + d.next() * (top - 10), z: -9.5, bob: 1.6, pace: 0.5, breathe: 0.12, drift: [0.12, 0], kind: "glow", scale: 0.8 + d.next() * 0.6 });
    for (let i = 0; i < 4; i += 1) out.push({ thing: "school", variant: i % 3, x: -half + (2 * half * (i + d.next())) / 4, y: 4 + d.next() * (top - 8), z: -9.6, bob: 0.5, pace: 0.6, drift: [i % 2 ? 1.5 : -1.2, 0], flip: i % 2 === 0, night: [0.42, 0.5, 0.6] });
    return out;
  },

  ...sides({ wall: ["#3f7f92", "#245a72", "#123a50"], bar: "#c9a26a", light: "#7fffe6" }),

  things: {
    ...things({ wood: "#a56f47", frame: "#c9a26a", cap: "#ff7ec8", metal: "#c9a26a", blocks: ["#ff9ab0", "#ffc07a", "#c79bff"] }),
    pad: { size: [2.9, 1.5], top: 1.12, draw: drawPad("#c86bff", "#ffe0f6") },
    jelly: {
      size: [2, 3],
      draw(g, { variant }) {
        const hue = ["#ff7ed0", "#6fe0ff", "#b08aff"][variant];
        puff(g, 0, 2.1, 1, hue, 0.4);
        for (let k = -3; k <= 3; k += 1) {
          const w = wave(k + 20);
          line(g, Array.from({ length: 9 }, (_, i) => [k * 0.17 + w(i * 0.7) * 0.09, 2 - i * (0.2 - Math.abs(k) * 0.018)]), 0.045, fade(hue, 0.55));
        }
        g.beginPath();
        g.moveTo(-0.72, 1.95);
        g.bezierCurveTo(-0.75, 3.05, 0.75, 3.05, 0.72, 1.95);
        g.quadraticCurveTo(0.36, 2.15, 0, 1.95);
        g.quadraticCurveTo(-0.36, 2.15, -0.72, 1.95);
        g.fillStyle = vertical(g, 1.9, 2.8, [fade("#ffffff", 0.75), fade(hue, 0.6), fade(hue, 0.35)]);
        g.fill();
      },
    },
    school: {
      size: [5, 3],
      draw(g, { variant, d }) {
        const hue = ["#ffb14d", "#ff7d6b", "#ffe06b"][variant];
        for (let i = 0; i < 6; i += 1) {
          const x = -1.7 + ((i * 1.37) % 3.4), y = 0.5 + ((i * 0.83 + d.next() * 0.3) % 2.1), s = 0.42 + d.next() * 0.16;
          fish(g, x, y, s, hue, 1);
          line(g, [[x + 0.02, y - 0.24 * s], [x + 0.02, y + 0.24 * s]], 0.14 * s, "#fff3dc");
          dot(g, x + 0.33 * s, y + 0.06 * s, 0.07 * s, "#1b2747");
        }
      },
    },
    // A giant shell that stands open.
    hide: {
      size: [3.1, 2.7],
      draw(g) {
        const fan = (cx, cy, r, a0, a1, hue) => {
          for (let i = 0; i < 9; i += 1) {
            const a = a0 + ((a1 - a0) * i) / 9, b = a0 + ((a1 - a0) * (i + 1)) / 9;
            g.beginPath();
            g.moveTo(cx, cy);
            g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
            g.quadraticCurveTo(cx + Math.cos((a + b) / 2) * r * 1.13, cy + Math.sin((a + b) / 2) * r * 1.13, cx + Math.cos(b) * r, cy + Math.sin(b) * r);
            g.closePath();
            g.fillStyle = i % 2 ? hue : lighter(hue, 0.22);
            g.fill();
          }
        };
        fan(0, 0.2, 2.05, 0.38, Math.PI - 0.38, "#f08a9e");
        g.beginPath();
        g.arc(0, 0.25, 1.5, 0.3, Math.PI - 0.3);
        g.closePath();
        g.fillStyle = round(g, 0, 0.4, 0, 1.6, ["#2b1a3a", "#4a2650", "#8a4a6e"]);
        g.fill();
        g.save();
        g.translate(0, 0.55);
        g.scale(1, -0.38);
        fan(0, 0.2, 1.45, -0.15, Math.PI + 0.15, "#d96a86");
        g.restore();
        line(g, [[-1.4, 0.55], [-0.7, 0.68], [0, 0.6], [0.7, 0.68], [1.4, 0.55]], 0.12, "#ffd7dc");
      },
    },
    lamp: { size: [1.4, 2.2], bulb: 0.45, draw: (g) => { line(g, [[0, 2.2], [0.06, 1.6], [-0.04, 1.1]], 0.08, "#c9a26a"); bubbleLamp(g, 0.6); } },
    post: { size: [1.8, 4.2], draw: (g, { d }) => {
      coral(g, 0, 0, 1.1, "#ff9a4d", 2, d);
      line(g, [[0, 0.8], [0.12, 1.9], [0, 2.9]], 0.18, "#c9a26a");
      line(g, [[-0.04, 0.8], [0.08, 1.9], [-0.04, 2.9]], 0.06, "#ffe0a6");
      g.save();
      g.translate(0, 2.5);
      bubbleLamp(g, 0.6);
      g.restore();
    } },
  },
};

function bubbleLamp(g, y) {
  poly(g, [[-0.34, y + 0.32], [-0.2, y + 0.6], [0.2, y + 0.6], [0.34, y + 0.32]], "#c9a26a");
  dot(g, 0, y, 0.42, fade("#cffcff", 0.35));
  for (const a of [-0.36, 0, 0.36]) line(g, [[a, y + 0.32], [a * 1.15, y], [a * 0.8, y - 0.34]], 0.05, "#c9a26a");
  dot(g, -0.14, y + 0.14, 0.08, "#ffffff");
}
function star(g, x, y, r, hue) {
  const pts = [];
  for (let k = 0; k < 10; k += 1) {
    const a = (k * Math.PI) / 5 + 0.3, q = k % 2 ? r * 0.5 : r;
    pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q * 0.7]);
  }
  shape(g, pts, hue);
}
function roughen2(g, p) {
  g.fillStyle = vertical(g, 2.6, 10, [fade("#0a1d33", 0.05), fade("#0a1d33", 0.45)]);
  g.fillRect(p.x0 - 3, 0, p.x1 - p.x0 + 6, 12);
}
