// Brushes: painting in world units on a canvas (y goes up, as in the game). Everything here is drawn with the dice of the
// map, so a map looks the same on every phone. No Three.js, no game rules.

import { createDice } from "../utils/seeded.js";
import { sculpt } from "./geometry.js";

// A canvas that shows the world from (left, bottom), w x h units, with `ppu` pixels per unit.
export function board(left, bottom, w, h, ppu) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * ppu));
  canvas.height = Math.max(1, Math.round(h * ppu));
  const g = canvas.getContext("2d");
  g.setTransform(canvas.width / w, 0, 0, -canvas.height / h, (-left * canvas.width) / w, canvas.height + (bottom * canvas.height) / h);
  g.lineCap = g.lineJoin = "round";
  return { canvas, g, left, bottom, w, h, ppu };
}

const channel = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
export const mix = (a, b, t) => `#${[0, 1, 2].map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t).toString(16).padStart(2, "0")).join("")}`;
export const fade = (hex, a) => `rgba(${channel(hex, 0)},${channel(hex, 1)},${channel(hex, 2)},${a})`;
export const lighter = (hex, t) => mix(hex, "#ffffff", t);
export const darker = (hex, t) => mix(hex, "#000000", t);

export function vertical(g, y0, y1, stops) { // stops from the top (y1) down
  const grad = g.createLinearGradient(0, y1, 0, y0);
  stops.forEach((s, i) => (Array.isArray(s) ? grad.addColorStop(s[0], s[1]) : grad.addColorStop(i / (stops.length - 1), s)));
  return grad;
}
export function level(g, x0, x1, stops) {
  const grad = g.createLinearGradient(x0, 0, x1, 0);
  stops.forEach((s, i) => (Array.isArray(s) ? grad.addColorStop(s[0], s[1]) : grad.addColorStop(i / (stops.length - 1), s)));
  return grad;
}
export function round(g, x, y, r0, r1, stops) {
  const grad = g.createRadialGradient(x, y, r0, x, y, r1);
  stops.forEach((s, i) => (Array.isArray(s) ? grad.addColorStop(s[0], s[1]) : grad.addColorStop(i / (stops.length - 1), s)));
  return grad;
}
// A soft ball of light or shade.
export function puff(g, x, y, r, color, alpha = 1, squash = 1) {
  g.save();
  g.translate(x, y);
  g.scale(1, squash);
  g.fillStyle = round(g, 0, 0, 0, r, [fade(color, alpha), [0.45, fade(color, alpha * 0.45)], fade(color, 0)]);
  g.fillRect(-r, -r, 2 * r, 2 * r);
  g.restore();
}
export function dot(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
export function oval(g, x, y, rx, ry, color, turn = 0) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  g.fill();
}
export function rect(g, x0, x1, y0, y1, color, r = 0) {
  g.fillStyle = color;
  g.beginPath();
  if (r) g.roundRect(x0, y0, x1 - x0, y1 - y0, r);
  else g.rect(x0, y0, x1 - x0, y1 - y0);
  g.fill();
}
export function line(g, points, width, color) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
}
// A smooth curve through the points. close: back to the first one.
export function curve(target, points, close = false) {
  const n = points.length;
  const at = (i) => (close ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);
  target.moveTo(...points[0]);
  for (let i = 0; i < (close ? n : n - 1); i += 1) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    target.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]);
  }
  if (close) target.closePath();
}
export function shape(g, points, color) {
  g.fillStyle = color;
  g.beginPath();
  curve(g, points, true);
  g.fill();
}
export function poly(g, points, color) {
  g.fillStyle = color;
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
}

// Smooth noise over x, -1..1.
export function wave(seed) {
  const d = createDice(seed);
  const parts = [1, 2.3, 5.1].map((f, i) => ({ f: f * (0.8 + d.next() * 0.4), p: d.next() * 9, a: [0.6, 0.28, 0.12][i] }));
  return (x) => parts.reduce((s, { f, p, a }) => s + Math.sin(x * f + p) * a, 0);
}

// A grey tile of soft grain, to lay over flat colour (once per page).
let grainTile = null;
export function grain() {
  if (grainTile) return grainTile;
  const n = 256;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d");
  const d = createDice(77);
  g.fillStyle = "#808080";
  g.fillRect(0, 0, n, n);
  for (let i = 0; i < 900; i += 1) {
    const x = d.next() * n, y = d.next() * n, r = 2 + d.next() ** 3 * 34;
    const light = d.chance(0.5) ? 255 : 0;
    for (const [ox, oy] of [[0, 0], [n, 0], [0, n], [-n, 0], [0, -n]]) {
      if (x + ox + r < 0 || x + ox - r > n || y + oy + r < 0 || y + oy - r > n) continue;
      const grad = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      const a = 0.05 + 0.13 * d.next() * (r < 8 ? 1.6 : 0.8);
      grad.addColorStop(0, `rgba(${light},${light},${light},${a})`);
      grad.addColorStop(1, `rgba(${light},${light},${light},0)`);
      g.fillStyle = grad;
      g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r);
    }
  }
  grainTile = c;
  return c;
}
// Lays the grain over what is drawn inside the current clip. size: units per tile.
export function roughen(g, box, alpha = 0.6, size = 9, how = "overlay") {
  g.save();
  g.globalCompositeOperation = how;
  g.globalAlpha *= alpha;
  const pattern = g.createPattern(grain(), "repeat");
  pattern.setTransform(new DOMMatrix().scale(size / 256));
  g.fillStyle = pattern;
  g.fillRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
  g.restore();
}

// ---------- outlines ----------
// The outlines of a set of boxes: lists of corners [x, y], the inside on the left hand.
export function outlines(boxes) {
  const clean = sculpt(boxes.map((r) => ["add", r]));
  const xs = [...new Set(clean.flatMap((r) => [r.x0, r.x1]))].sort((a, b) => a - b);
  const ys = [...new Set(clean.flatMap((r) => [r.y0, r.y1]))].sort((a, b) => a - b);
  const full = (i, j) => i >= 0 && j >= 0 && i + 1 < xs.length && j + 1 < ys.length &&
    clean.some((r) => r.x0 <= xs[i] && r.x1 >= xs[i + 1] && r.y0 <= ys[j] && r.y1 >= ys[j + 1]);
  const next = new Map(); // corner -> the corners it goes to
  const go = (a, b) => next.set(`${a}`, [...(next.get(`${a}`) ?? []), b]);
  for (let j = 0; j + 1 < ys.length; j += 1) {
    for (let i = 0; i + 1 < xs.length; i += 1) {
      if (!full(i, j)) continue;
      if (!full(i, j - 1)) go([i, j], [i + 1, j]);
      if (!full(i + 1, j)) go([i + 1, j], [i + 1, j + 1]);
      if (!full(i, j + 1)) go([i + 1, j + 1], [i, j + 1]);
      if (!full(i - 1, j)) go([i, j + 1], [i, j]);
    }
  }
  const loops = [];
  for (const [key, list] of next) {
    while (list.length) {
      const loop = [];
      let at = key.split(",").map(Number);
      do {
        loop.push([xs[at[0]], ys[at[1]]]);
        at = next.get(`${at}`).shift();
      } while (`${at}` !== key && next.get(`${at}`)?.length);
      // Corners on a straight line go out.
      loops.push(loop.filter((p, i) => {
        const a = loop[(i + loop.length - 1) % loop.length], b = loop[(i + 1) % loop.length];
        return !((a[0] === p[0] && b[0] === p[0]) || (a[1] === p[1] && b[1] === p[1]));
      }));
    }
  }
  return loops;
}

// An outline as nature makes it: tops stay flat where one walks, sides and undersides are rough, corners are round.
// rough: how far the sides wander; corner: how much of a corner is cut; droop: how far undersides hang down.
export function organic(loop, d, { rough = 0.25, corner = 0.35, droop = 0, step = 1.1 } = {}) {
  const out = [];
  const n = loop.length;
  for (let i = 0; i < n; i += 1) {
    const a = loop[i], b = loop[(i + 1) % n];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
    const top = ux < -0.5; // the inside is on the left: a top edge runs to the left
    const cut = Math.min(corner, len * 0.3);
    const m = Math.max(1, Math.round((len - 2 * cut) / step));
    for (let k = 0; k <= m; k += 1) {
      const s = cut + ((len - 2 * cut) * k) / m;
      let off = top ? 0 : (d.next() - 0.45) * rough * (k === 0 || k === m ? 0.4 : 1);
      if (!top && Math.abs(ux) > 0.5) off += droop * d.next() * (k === 0 || k === m ? 0.2 : 1); // underside
      out.push([a[0] + ux * s + uy * off, a[1] + uy * s - ux * off]);
    }
  }
  return out;
}

// One path for all outlines.
export function pathOf(loops, smooth = true) {
  const p = new Path2D();
  for (const loop of loops) {
    if (smooth) curve(p, loop, true);
    else {
      loop.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
      p.closePath();
    }
  }
  return p;
}

// Light along the edges of a path that look toward (dx, dy): drawn inside the path only.
export function rim(g, path, dx, dy, width, color, alpha = 1, soft = 3) {
  g.save();
  g.clip(path, "nonzero");
  g.translate(-dx, -dy);
  g.strokeStyle = color;
  for (let i = soft; i > 0; i -= 1) {
    g.globalAlpha = alpha / soft;
    g.lineWidth = (width * i) / soft;
    g.stroke(path);
  }
  g.restore();
}
// The inside near all edges.
export function skin(g, path, width, color, alpha = 1, soft = 4) {
  rim(g, path, 0, 0, width, color, alpha, soft);
}

// A tube of light along a path.
export function tube(g, path, color, w = 0.1) {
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
