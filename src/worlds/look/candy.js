// CANDY: a town in a layer cake. A mint sky with a pink edge, mint and chocolate, cream that drips, sprinkles everywhere.

import { darker, dot, fade, lighter, line, mix, oval, poly, puff, rect, round, shape, vertical, wave } from "../paint.js";
import { decorSpots, floatRock, paintGround, paintHollows, paintLadders, paintLips, topping } from "./common.js";
import { sides } from "./sides.js";
import { drawPad, things } from "./things.js";

const C = { choc: "#7a4334", chocDark: "#4a2528", cream: "#fff4e4", pink: "#ff8fb8", mint: "#7fe0c0", lemon: "#ffe07a", berry: "#e2405f", sponge: "#f2c27c" };
const SWEET = ["#ff6fa3", "#7fe0c0", "#ffe07a", "#8fb8ff", "#c79bff", "#ff9a5a"];

function sprinkles(g, x0, x1, y0, y1, n, d) {
  for (let i = 0; i < n; i += 1) {
    const x = x0 + d.next() * (x1 - x0), y = y0 + d.next() * (y1 - y0), a = d.next() * 3.2, r = 0.11;
    line(g, [[x - Math.cos(a) * r, y - Math.sin(a) * r], [x + Math.cos(a) * r, y + Math.sin(a) * r]], 0.085, d.pick(SWEET));
  }
}
// A striped stick from (x, y0) to (x, y1).
function stick(g, x, y0, y1, w, a = "#ffffff", b = "#ff5f7f") {
  g.save();
  g.beginPath();
  g.roundRect(x - w / 2, y0, w, y1 - y0, w / 2);
  g.fillStyle = a;
  g.fill();
  g.clip();
  for (let y = y0 - w; y < y1 + w; y += w * 1.5) poly(g, [[x - w, y], [x + w, y + w * 1.2], [x + w, y + w * 1.9], [x - w, y + w * 0.7]], b);
  rect(g, x - w * 0.34, x - w * 0.14, y0, y1, fade("#ffffff", 0.55));
  rect(g, x + w * 0.22, x + w / 2, y0, y1, fade("#7a2038", 0.18));
  g.restore();
}
function lolly(g, x, y, h, r, hue, d) {
  rect(g, x - 0.07 * r - 0.04, x + 0.07 * r + 0.04, y, y + h, "#fff4e4", 0.04);
  const cy = y + h;
  dot(g, x, cy, r, lighter(hue, 0.55));
  const k = d.next() * 6;
  for (let i = 0; i < 4; i += 1) { // a whirl
    g.beginPath();
    g.moveTo(x, cy);
    for (let t = 0; t <= 1.001; t += 0.1) g.lineTo(x + Math.cos(k + i * 1.571 + t * 2.4) * r * t, cy + Math.sin(k + i * 1.571 + t * 2.4) * r * t);
    for (let t = 1; t >= -0.001; t -= 0.1) g.lineTo(x + Math.cos(k + i * 1.571 + 0.78 + t * 2.4) * r * t, cy + Math.sin(k + i * 1.571 + 0.78 + t * 2.4) * r * t);
    g.closePath();
    g.fillStyle = hue;
    g.fill();
  }
  oval(g, x - r * 0.35, cy + r * 0.45, r * 0.28, r * 0.15, fade("#ffffff", 0.65), 0.6);
}
function cupcake(g, x, y, s, hue, d) {
  poly(g, [[x - s * 0.55, y], [x + s * 0.55, y], [x + s * 0.75, y + s * 0.7], [x - s * 0.75, y + s * 0.7]], "#ffb45e");
  for (let i = -2; i <= 2; i += 1) line(g, [[x + i * s * 0.22, y], [x + i * s * 0.29, y + s * 0.7]], 0.06 * s, "#d97a3c");
  for (const [k, w] of [[0.8, 0.9], [1.12, 0.66], [1.4, 0.4]]) oval(g, x, y + s * k, s * w, s * 0.26, mix(hue, "#ffffff", (k - 0.8) * 0.6));
  dot(g, x, y + s * 1.72, s * 0.17, C.berry);
  sprinkles(g, x - s * 0.6, x + s * 0.6, y + s * 0.75, y + s * 1.3, 8, d);
}
function house(g, x, y, s, d) {
  const h = s * (1.1 + d.next() * 0.5), wall = d.pick(["#c9824f", "#b87048", "#d9975f"]);
  rect(g, x - s, x + s, y, y + h, vertical(g, y, y + h, [lighter(wall, 0.15), darker(wall, 0.2)]), 0.1);
  const roof = [[x - s * 1.3, y + h - 0.05], [x, y + h + s * 1.25], [x + s * 1.3, y + h - 0.05]];
  poly(g, roof, d.pick(["#ff8fb8", "#fff4e4", "#7fe0c0"]));
  for (let i = 0; i < 7; i += 1) dot(g, x - s * 1.2 + (i * s * 2.4) / 6, y + h - 0.05, s * 0.21, "#fff8ee");
  for (let i = 0; i < 7; i += 1) {
    const t = d.next(), u = d.next() * (1 - Math.abs(t - 0.5) * 2) * 0.8;
    dot(g, x - s * 1.1 + t * s * 2.2, y + h + 0.15 + u * s * 1.1, s * 0.09, d.pick(SWEET));
  }
  g.beginPath();
  g.roundRect(x - s * 0.25, y, s * 0.5, h * 0.6, [0, 0, s * 0.25, s * 0.25]);
  g.fillStyle = C.chocDark;
  g.fill();
  for (const k of [-0.62, 0.62]) {
    puff(g, x + k * s, y + h * 0.55, s * 0.8, "#ffd98a", 0.6);
    rect(g, x + k * s - s * 0.18, x + k * s + s * 0.18, y + h * 0.38, y + h * 0.74, "#fff0b0", 0.05);
    line(g, [[x + k * s, y + h * 0.38], [x + k * s, y + h * 0.74]], 0.05 * s, "#fff8ee");
  }
}

const ground = {
  base: ["#a8644c", "#8a4d3e", "#7a4334", "#5f3230", "#4a2528"],
  light: "#e8a27c", shade: "#2a1018", grain: 0.45, rough: 0.12, corner: 0.5, droop: 0.12, edge: 1.4, edgeAlpha: 0.25,
  details(g, o) {
    const { d } = o;
    // Chocolate with layers of cream, nuts and jelly in it.
    for (let y = o.bottom + 1.2, i = 0; y < o.top; y += 2.3, i += 1) {
      const w = wave(i + 3), a = [], b = [];
      for (let x = o.left; x <= o.right; x += 0.6) {
        a.push([x, y + w(x * 0.4) * 0.12]);
        b.push([x, y - 0.42 + w(x * 0.5 + 4) * 0.12]);
      }
      poly(g, [...a, ...b.reverse()], i % 2 ? "#ffd3a0" : "#ff9ab8");
    }
    for (let i = 0; i < o.w * 1.5; i += 1) {
      const x = o.left + d.next() * o.w, y = o.bottom + d.next() * o.h, r = 0.1 + d.next() * 0.16;
      oval(g, x, y, r * 1.4, r, fade(d.pick(["#e8b98a", "#3a1a20", "#fff4e4"]), 0.7), d.next() * 3);
    }
  },
};

export const candy = {
  day: { sky: [0.92, 0.94, 0.94], far: [0.86, 0.86, 0.88], mid: [0.8, 0.8, 0.82], back: [0.74, 0.72, 0.76] },
  expose: [0.62, 0.62, 0.76],
  night: { sky: [0.62, 0.66, 0.66], far: [0.64, 0.5, 0.54], mid: [0.54, 0.38, 0.43], back: [0.32, 0.25, 0.28], play: [0.38, 0.3, 0.33], things: [0.42, 0.33, 0.36] },
  air: { count: 46, hue: [1, 0.9, 0.96], size: 0.2, drift: [0.2, -0.55], sway: 0.8, opacity: 0.75, twinkle: 0.4 },
  pulse: (t) => 0.86 + 0.14 * Math.sin(t * 1.5),

  sky(g, o) {
    const { d } = o;
    g.fillStyle = vertical(g, o.bottom, o.top, ["#2f9f96", "#6fd0ba", "#c4f0d8", "#ffeedd", "#ff9fbc"]);
    g.fillRect(o.left, o.bottom, o.w, o.h);
    for (let i = 0; i < 90; i += 1) dot(g, o.left + d.next() * o.w, o.bottom + o.h * (0.55 + d.next() * 0.45), 0.03 + d.next() ** 3 * 0.1, fade(d.pick(["#ffffff", "#ffe07a", "#ff9fc0"]), 0.85));
    // A moon of biscuit.
    const x = o.left + o.w * 0.3, y = o.bottom + o.h * 0.68;
    puff(g, x, y, 9, "#fff0c0", 0.6);
    dot(g, x, y, 2.9, "#f0b86a");
    dot(g, x - 0.12, y + 0.14, 2.65, "#ffd594");
    for (let i = 0; i < 11; i += 1) dot(g, x + Math.cos(i * 2.4) * 0.72 * Math.sqrt(i), y + Math.sin(i * 2.4) * 0.72 * Math.sqrt(i), 0.24, "#8a4d3e");
    // Clouds of sugar floss.
    for (let i = 0; i < 13; i += 1) {
      const cx = o.left + d.next() * o.w, cy = o.bottom + o.h * (0.42 + d.next() * 0.5), s = 1 + d.next() * 1.7, hue = d.pick(["#ffd0e0", "#fff6ee", "#ffe9c8"]);
      for (let k = 0; k < 12; k += 1) dot(g, cx + (d.next() + d.next() - 1) * s * 2.6, cy + d.next() * s * 0.8, s * (0.35 + d.next() * 0.45), fade(hue, 0.75));
      for (let k = 0; k < 5; k += 1) dot(g, cx + (d.next() - 0.5) * s * 2.6, cy + s * (0.6 + d.next() * 0.4), s * 0.36, fade("#ffffff", 0.8));
    }
  },

  far(g, o) {
    const { d } = o;
    // Mountains of ice cream.
    for (const [y, r, n] of [[o.bottom + o.h * 0.27, 5.2, 9], [o.bottom + o.h * 0.12, 5, 10]]) {
      for (let i = 0; i < n; i += 1) {
        const x = o.left + o.w * ((i + d.next() * 0.8) / n), s = r * (0.7 + d.next() * 0.5), hue = d.pick(["#ff9ac4", "#a8e8d0", "#fff0d0", "#ffd08a", "#c98a68"]);
        g.beginPath();
        g.moveTo(x - s * 1.3, o.bottom);
        g.bezierCurveTo(x - s, y + s * 0.4, x - s * 0.5, y + s * 1.5, x, y + s * 1.55);
        g.bezierCurveTo(x + s * 0.5, y + s * 1.5, x + s, y + s * 0.4, x + s * 1.3, o.bottom);
        g.fillStyle = round(g, x - s * 0.5, y + s * 1.2, 0, s * 3, [lighter(hue, 0.4), hue, darker(hue, 0.3)]);
        g.fill();
        const cream = i % 2 ? "#fff8f0" : "#8a4d3e", w = wave(i + 4), pts = [];
        for (let k = 0; k <= 12; k += 1) {
          const t = k / 12 - 0.5;
          pts.push([x + t * s * 1.45, y + s * (0.95 - Math.abs(t) * 0.5) - Math.max(0, w(k * 1.3)) * s * 0.4]);
        }
        shape(g, [[x - s * 0.6, y + s * 1.0], [x - s * 0.3, y + s * 1.46], [x, y + s * 1.58], [x + s * 0.3, y + s * 1.46], [x + s * 0.6, y + s * 1.0], ...pts.reverse()], cream);
        if (d.chance(0.5)) dot(g, x, y + s * 1.7, s * 0.19, C.berry);
        sprinkles(g, x - s * 0.45, x + s * 0.45, y + s * 1.05, y + s * 1.45, 9, d);
      }
      g.fillStyle = vertical(g, o.bottom, y + r, [fade("#fff0e0", 0), fade("#fff0e0", 0.6)]);
      g.fillRect(o.left, o.bottom, o.w, y + r - o.bottom);
    }
    veil(g, o, 0.62);
  },

  mid(g, o) {
    const { d } = o;
    const w = wave(7), y = o.bottom + o.h * 0.15, top = (x) => y + w(x * 0.2) * 1.2;
    for (let i = 0; i < 13; i += 1) {
      const x = o.left + o.w * ((i + 0.2 + d.next() * 0.6) / 13);
      if (i % 2) lolly(g, x, top(x) - 0.4, 3 + d.next() * 4, 0.9 + d.next() * 0.8, d.pick(SWEET), d);
      else stick(g, x, top(x) - 0.4, top(x) + 2.4 + d.next() * 3, 0.42);
    }
    for (let i = 0; i < 8; i += 1) {
      const x = o.left + o.w * ((i + 0.4 + d.next() * 0.3) / 8);
      house(g, x, top(x) - 0.4, 1.3 + d.next() * 0.6, d);
    }
    const pts = [];
    for (let x = o.left; x <= o.right + 0.5; x += 0.5) pts.push([x, top(x)]);
    poly(g, [[o.left, o.bottom], ...pts, [o.right, o.bottom]], vertical(g, o.bottom, y + 1, ["#fffaf0", "#ffe0d0", "#f0a8b4"]));
    sprinkles(g, o.left, o.right, o.bottom, y, 220, d);
    veil(g, o, 0.5);
  },

  back(g, o) {
    const { map, d } = o;
    paintHollows(g, o, { color: "#c9826a", light: "#ffd3b0" });
    // Sticks of sugar that carry the layers, with a bow.
    const floors = map.floors.filter((f) => f.thin && f.x1 - f.x0 > 12);
    for (let x = -map.half + 5; x < -2; x += 8 + d.next() * 2) for (const s of [-1, 1]) {
      const at = s * x;
      if (map.ladders.some((l) => Math.abs(l.x - at) < 1.6)) continue;
      for (const f of floors) {
        if (Math.abs(at) > f.x1 - 1.5) continue; // a higher storey is smaller
        const below = Math.max(0, ...floors.filter((k) => k.y < f.y - 0.5).map((k) => k.y));
        stick(g, at, below, f.y - 0.3, 0.62, "#fff8f4", ["#ff7f9f", "#6fd0b0", "#8fb0ff"][Math.round(Math.abs(x)) % 3]);
        shape(g, [[at, f.y - 1.4], [at - 0.8, f.y - 1.05], [at - 0.85, f.y - 1.75]], C.berry);
        shape(g, [[at, f.y - 1.4], [at + 0.8, f.y - 1.05], [at + 0.85, f.y - 1.75]], C.berry);
        dot(g, at, f.y - 1.4, 0.2, lighter(C.berry, 0.3));
      }
    }
  },

  play(g, o) {
    const { map, d } = o;
    for (const { x, y } of decorSpots(o, { every: 5, room: 2.4 })) {
      const kind = d.int(0, 3);
      if (kind === 0) lolly(g, x, y - 0.05, 1.2 + d.next() * 0.5, 0.5, d.pick(SWEET), d);
      else if (kind === 1) cupcake(g, x, y, 0.65, d.pick(["#ff9ac4", "#a8e8d0", "#fff0d0"]), d);
      else if (kind === 2) { // jelly drops
        for (const [dx, s] of [[-0.45, 0.38], [0.3, 0.5]]) {
          const hue = d.pick(SWEET);
          shape(g, [[x + dx, y + s * 1.5], [x + dx + s * 0.62, y + s * 0.5], [x + dx + s * 0.5, y - 0.05], [x + dx - s * 0.5, y - 0.05], [x + dx - s * 0.62, y + s * 0.5]], hue);
          oval(g, x + dx - s * 0.2, y + s * 0.85, s * 0.12, s * 0.26, fade("#ffffff", 0.7), -0.3);
        }
      } else stick(g, x, y - 0.05, y + 1.5, 0.26, "#ffffff", d.pick(["#ff5f7f", "#5fcfae"]));
    }
    paintGround(g, o, ground);
    for (const f of map.floors) if (f.thin) (f.x1 - f.x0 > 12 || map.closed ? layer : biscuit)(g, f, map, d);
    paintLadders(g, o, { draw: (h, l) => {
      for (let y = l.y0 + 0.4; y < l.y1 - 0.1; y += 0.62) {
        line(h, [[l.x - 0.4, y - 0.05], [l.x + 0.4, y - 0.05]], 0.15, fade("#7a2038", 0.45));
        line(h, [[l.x - 0.4, y], [l.x + 0.4, y]], 0.13, "#8a4d3e");
      }
      for (const s of [-1, 1]) stick(h, l.x + s * 0.44, l.y0, l.y1, 0.2);
    } });
    for (const f of map.floors) {
      const x0 = f.x0 <= -map.half ? f.x0 - 9 : f.x0, x1 = f.x1 >= map.half ? f.x1 + 9 : f.x1;
      const hue = f.thin ? [C.cream, "#ffb8d2", "#c9f2e0"][Math.round(f.y) % 3] : C.cream;
      topping(g, x0, x1, f.y, { depth: 0.34, drop: 0.85, color: hue, light: "#ffffff", seed: Math.round(f.x0 * 5 + f.y * 11), every: 1.1 });
      sprinkles(g, x0, x1, f.y - 0.3, f.y - 0.1, (x1 - x0) * 1.2, d);
    }
    paintLips(g, o, { color: "#ffffff", width: 0.13 });
  },

  glow(g, o) {
    const { map, d } = o;
    // Strings of small lights under the layers.
    for (const f of map.floors) if (f.thin && f.x1 - f.x0 > 6) {
      for (let x = f.x0 + 1; x < f.x1 - 3; x += 4) {
        const pts = Array.from({ length: 9 }, (_, i) => [x + (i / 8) * 4, f.y - 1.0 - Math.sin((i / 8) * Math.PI) * 0.55]);
        line(g, pts, 0.03, fade("#ffffff", 0.2));
        pts.forEach(([px, py], i) => {
          if (i % 2 === 0) return;
          const hue = d.pick(["#ff6fa3", "#7fe0c0", "#ffe07a", "#8fb8ff"]);
          dot(g, px, py - 0.08, 0.1, hue);
          puff(g, px, py - 0.08, 0.7, hue, 0.4);
        });
      }
    }
  },

  ...sides({ wall: ["#ff9fc6", "#d9689f", "#8a3f6a"], bar: "#fff3e6", light: "#fff27a" }),

  things: {
    ...things({ wood: "#8a4d3e", frame: C.cream, cap: "#ff6fa3", spots: "#ffffff", metal: "#d9a0b8", trim: "#ffe07a", blocks: ["#f6c684", "#ff9fc0", "#8a5040"] }),
    pad: { size: [2.9, 1.5], top: 1.12, draw: drawPad("#7fd8c0", "#ffffff") },
    // A block of cake: sponge, cream in the middle, icing on top.
    block: {
      size: [1.66, 2.1], crumbs: ["#f6c684", "#ff9fc0", "#8a5040"],
      draw(g, { variant, d }) {
        const cake = ["#f6c684", "#ff9fc0", "#8a5040"][variant], icing = ["#ff8fb8", "#fff4e4", "#fff4e4"][variant];
        rect(g, -0.8, 0.8, 0.02, 2.0, vertical(g, 0, 2, [lighter(cake, 0.18), cake, darker(cake, 0.22)]), 0.12);
        for (let i = 0; i < 16; i += 1) oval(g, -0.7 + d.next() * 1.4, 0.12 + d.next() * 1.5, 0.03 + d.next() * 0.07, 0.03 + d.next() * 0.05, fade(darker(cake, 0.35), 0.45));
        rect(g, -0.8, 0.8, 0.78, 1.02, "#fff4e4");
        rect(g, -0.8, 0.8, 0.78, 0.86, variant === 1 ? "#ffe07a" : C.berry);
        topping(g, -0.78, 0.78, 2.05, { depth: 0.36, drop: 0.5, color: icing, light: "#ffffff", seed: 4 + variant * 3, over: 0.02, every: 0.9 });
        sprinkles(g, -0.66, 0.66, 1.8, 1.96, 5, d);
        rect(g, -0.8, -0.7, 0.1, 1.7, fade("#ffffff", 0.25), 0.04);
        rect(g, 0.68, 0.8, 0.1, 1.7, fade("#4a1a28", 0.2), 0.04);
      },
    },
    // A gingerbread house.
    hide: { size: [3, 2.9], draw(g, { d }) {
      rect(g, -1.1, 1.1, 0, 1.6, vertical(g, 0, 1.6, ["#d9975f", "#a8623f"]), 0.08);
      poly(g, [[-1.42, 1.5], [0, 2.78], [1.42, 1.5]], "#ff8fb8");
      for (let i = 0; i < 8; i += 1) dot(g, -1.32 + (i * 2.64) / 7, 1.5, 0.21, "#fff8ee");
      for (const [x, y] of [[-0.5, 1.95], [0.5, 1.95], [0, 2.35], [0, 1.88]]) dot(g, x, y, 0.13, d.pick(SWEET));
      g.beginPath();
      g.roundRect(-0.55, 0, 1.1, 1.32, [0, 0, 0.5, 0.5]);
      g.fillStyle = "#2a1018";
      g.fill();
      g.strokeStyle = "#fff8ee";
      g.lineWidth = 0.1;
      g.stroke();
      for (const s of [-1, 1]) stick(g, s * 0.95, 0, 1.45, 0.2);
    } },
    lamp: { size: [1.4, 2.2], bulb: 0.45, draw: (g) => {
      line(g, [[0, 2.2], [0, 1]], 0.09, "#fff4e4");
      poly(g, [[-0.55, 0.55], [-0.3, 1.02], [0.3, 1.02], [0.55, 0.55]], "#ff8fb8");
      for (let i = 0; i < 5; i += 1) dot(g, -0.48 + i * 0.24, 0.54, 0.13, "#fff8ee");
    } },
    post: { size: [1.8, 4.2], draw: (g) => {
      stick(g, 0, 0, 3.1, 0.26);
      g.strokeStyle = "#ffffff";
      g.lineWidth = 0.22;
      oval(g, 0, 0.06, 0.45, 0.14, "#fff4e4");
      poly(g, [[-0.6, 3.05], [-0.32, 3.52], [0.32, 3.52], [0.6, 3.05]], "#ff8fb8");
      for (let i = 0; i < 5; i += 1) dot(g, -0.52 + i * 0.26, 3.04, 0.14, "#fff8ee");
      dot(g, 0, 3.6, 0.15, C.berry);
    } },
    crate: { size: [1.4, 1.3], draw(g, { d }) { // a gift
      rect(g, -0.56, 0.56, 0, 0.92, vertical(g, 0, 0.92, ["#a8e8d0", "#5fc0a0"]), 0.07);
      rect(g, -0.62, 0.62, 0.72, 1.0, "#7fe0c0", 0.06);
      rect(g, -0.12, 0.12, 0, 1.0, C.berry);
      for (const s of [-1, 1]) shape(g, [[0, 1.0], [s * 0.42, 1.24], [s * 0.4, 0.98]], C.berry);
      for (let i = 0; i < 6; i += 1) dot(g, (d.chance(0.5) ? 1 : -1) * (0.22 + d.next() * 0.28), 0.12 + d.next() * 0.5, 0.05, "#ffffff");
    } },
  },
};

// Pale air in front of what is far, so that the cake in front stands out.
function veil(g, o, a) {
  g.save();
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = vertical(g, o.bottom, o.top, [fade("#9fe6cc", a), fade("#ffe0cc", a), fade("#ff9fb8", a)]);
  g.fillRect(o.left, o.bottom, o.w, o.h);
  g.restore();
}

// A floor of the cake: sponge, jam, sponge.
function layer(g, f, map, d) {
  const x0 = f.x0 <= -map.half ? f.x0 - 9 : f.x0, x1 = f.x1 >= map.half ? f.x1 + 9 : f.x1;
  rect(g, x0, x1, f.y - 0.95, f.y, vertical(g, f.y - 0.95, f.y, ["#ffd894", C.sponge, "#c9884f"]), 0.12);
  rect(g, x0, x1, f.y - 0.62, f.y - 0.44, C.berry);
  rect(g, x0, x1, f.y - 0.48, f.y - 0.42, "#ff9ab0");
  for (let x = x0; x < x1; x += 0.3 + d.next() * 0.5) oval(g, x, f.y - 0.68 - d.next() * 0.2, 0.05, 0.035, fade("#a8623f", 0.6));
}
function biscuit(g, f, map, d) {
  if (f.x1 - f.x0 > 9) {
    floatRock(g, f, d, ground);
    return;
  }
  rect(g, f.x0, f.x1, f.y - 0.7, f.y, vertical(g, f.y - 0.7, f.y, ["#f0b86a", "#d9975f", "#9a5c3c"]), 0.28);
  for (let x = f.x0 + 0.5; x < f.x1 - 0.3; x += 0.6) dot(g, x, f.y - 0.42 - d.next() * 0.08, 0.08, "#8a4d3e");
}
