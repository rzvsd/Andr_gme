// What every world paints in the same order: walls behind the hollows, the ground, ladders, slides, thin floors, and the
// bright lip on every floor by which one reads the map. A world hands in its brushes (`style`).

import { flip } from "../geometry.js";
import { fade, line, organic, outlines, pathOf, poly, rim, roughen, skin, vertical, wave } from "../paint.js";

// The ground goes on past the walls of the map, so its sides are never seen.
const stretch = (map, r) => ({ ...r, x0: r.x0 <= -map.half ? -map.half - 9 : r.x0, x1: r.x1 >= map.half ? map.half + 9 : r.x1, y0: r.y0 <= -5 ? -9 : r.y0 });

// The outline of a piece of ground: soft like clay, or straight as it was built.
export function groundOf(map, d, style, solids = map.solids) {
  const loops = outlines(solids.map((r) => stretch(map, r)));
  return pathOf(style.straight ? loops : loops.map((l) => organic(l, d, style)), !style.straight);
}

// A world with two kinds of ground (rock and a ship) splits it: is this box inside a part of that kind?
export const inPart = (map, kind) => (r) => (map.parts ?? []).some((p) => p.kind === kind && (r.x0 + r.x1) / 2 > p.x0 && (r.x0 + r.x1) / 2 < p.x1 && r.y0 > p.y0 - 0.1 && r.y1 < p.y1 + 0.1);

// style: { base: colours from the top of the map down, light, shade, grain, details(g, o, path) } and the form of `organic`.
export function paintGround(g, o, style, solids = o.map.solids) {
  const { map, d } = o;
  if (!solids.length) return null;
  const path = groundOf(map, d, style, solids);
  g.save();
  g.clip(path, "nonzero");
  g.fillStyle = vertical(g, -6, map.top, style.base);
  g.fillRect(o.left, o.bottom, o.w, o.h);
  if (style.grain) roughen(g, { x0: o.left, x1: o.right, y0: o.bottom, y1: o.top }, style.grain, style.grainSize ?? 9);
  style.details?.(g, o, path);
  g.restore();
  // Deep inside it is dark, near the edges light: big ground stays quiet.
  skin(g, path, style.edge ?? 2.4, style.light, style.edgeAlpha ?? 0.35, 12);
  rim(g, path, -0.1, 0.16, 0.34, style.light, 0.7, 3); // the light comes from the upper left
  rim(g, path, 0.12, -0.2, 0.7, style.shade, 0.5, 3);
  return path;
}

// A rock that floats: flat on top, broken below.
export function floatRock(g, f, d, style, deep = 1) {
  const w = f.x1 - f.x0, n = Math.max(5, Math.round(w / 0.9));
  const h = Math.min(2.6, 0.9 + w * 0.17) * deep;
  const pts = [[f.x0 + 0.05, f.y], [f.x0 - 0.05, f.y - 0.3]];
  for (let i = 1; i < n; i += 1) pts.push([f.x0 + (w * i) / n, f.y - 0.35 - h * Math.sin((Math.PI * i) / n) ** 0.8 * (0.55 + d.next() * 0.6)]);
  pts.push([f.x1 + 0.05, f.y - 0.3], [f.x1 - 0.05, f.y]);
  const path = pathOf([pts], false);
  g.save();
  g.clip(path);
  g.fillStyle = vertical(g, f.y - h - 0.4, f.y, [style.base[0], style.base[1], style.base[3]]);
  g.fillRect(f.x0 - 1, f.y - 5, w + 2, 6);
  for (let i = 1; i < n; i += 1) {
    const [x, y] = pts[i + 1];
    poly(g, [[x, y], [x + 0.5, f.y], [x - 0.35, f.y]], fade(d.chance(0.5) ? style.light : style.shade, 0.22));
  }
  roughen(g, { x0: f.x0 - 1, x1: f.x1 + 1, y0: f.y - 5, y1: f.y + 1 }, style.grain, 6);
  g.restore();
  rim(g, path, -0.1, 0.12, 0.3, style.light, 0.6, 3);
  rim(g, path, 0.1, -0.16, 0.5, style.shade, 0.55, 3);
  return pts;
}

// Walls behind caves, arches and rooms.
export function paintHollows(g, o, { color, light, grain = 0.5, details, grow = 0.6 }) {
  const { map } = o;
  if (!map.hollows.length) return;
  const loops = outlines(map.hollows.map((r) => ({ x0: r.x0 - 0.02, x1: r.x1 + 0.02, y0: r.y0 - grow, y1: r.y1 + grow })));
  const path = pathOf(loops, false);
  g.save();
  g.clip(path, "nonzero");
  g.fillStyle = color;
  g.fillRect(o.left, o.bottom, o.w, o.h);
  roughen(g, { x0: o.left, x1: o.right, y0: o.bottom, y1: o.top }, grain, 7);
  details?.(g, o, path);
  g.restore();
  if (light) skin(g, path, 1.6, light, 0.4, 10);
}

export function paintLadders(g, o, { rail, rung, width = 0.42, gap = 0.62, thick = 0.13, draw }) {
  for (const l of o.map.ladders) {
    if (draw) {
      draw(g, l, o);
      continue;
    }
    for (let y = l.y0 + 0.4; y < l.y1 - 0.1; y += gap) {
      line(g, [[l.x - width, y - 0.05], [l.x + width, y - 0.05]], thick, fade("#000000", 0.45));
      line(g, [[l.x - width, y], [l.x + width, y]], thick * 0.9, rung);
    }
    for (const s of [-1, 1]) {
      line(g, [[l.x + s * width, l.y0 - 0.02], [l.x + s * width, l.y1 + 0.02]], thick * 1.5, rail);
      line(g, [[l.x + s * width - 0.03, l.y0], [l.x + s * width - 0.03, l.y1]], thick * 0.4, fade("#ffffff", 0.4));
    }
  }
}

// The lip: one clean bright line on top of every floor, the same brightness in every world.
export function paintLips(g, o, { color, icy = null, width = 0.13, alpha = 1 }) {
  for (const f of o.map.floors) {
    const x0 = f.x0 <= -o.map.half ? f.x0 - 9 : f.x0, x1 = f.x1 >= o.map.half ? f.x1 + 9 : f.x1;
    g.save();
    g.globalAlpha = alpha;
    line(g, [[x0 + 0.12, f.y - width / 2], [x1 - 0.12, f.y - width / 2]], width, f.icy && icy ? icy : color);
    g.restore();
  }
}

// A soft topping (snow, grass, cream) on a floor: flat on top, hanging down in drops.
export function topping(g, x0, x1, y, { depth = 0.5, drop = 0.5, color, light, seed = 1, over = 0.16, every = 0.9 }) {
  const w = wave(seed);
  const pts = [];
  const n = Math.max(3, Math.round((x1 - x0) / (every / 3)));
  for (let i = 0; i <= n; i += 1) {
    const x = x0 - over + ((x1 - x0 + 2 * over) * i) / n;
    const end = Math.min(1, Math.min(i, n - i) / 2.2);
    pts.push([x, y - (depth * (0.7 + 0.3 * w(x * 0.7)) + drop * Math.max(0, w(x * 2.1 + 5)) ** 1.5) * (0.35 + 0.65 * end)]);
  }
  g.beginPath();
  g.moveTo(x0 - over, y - 0.1);
  g.quadraticCurveTo(x0 - over, y, x0 - over + 0.14, y);
  g.lineTo(x1 + over - 0.14, y);
  g.quadraticCurveTo(x1 + over, y, x1 + over, y - 0.1);
  for (let i = pts.length - 1; i > 0; i -= 1) {
    const [ax, ay] = pts[i], [bx, by] = pts[i - 1];
    g.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2);
  }
  g.closePath();
  g.fillStyle = color;
  g.fill();
  if (light) {
    g.save();
    g.clip();
    g.fillStyle = vertical(g, y - depth - drop, y, [light, [0.35, fade(light, 0)], fade(light, 0)]);
    g.fillRect(x0 - 1, y - depth - drop, x1 - x0 + 2, depth + drop);
    g.restore();
  }
}

// Places on the floors where a decoration can stand: away from ladders, doors, starts and things.
export function decorSpots(o, { every = 4, room = 2.6, from = 0.9, only = () => true } = {}) {
  const { map, d } = o;
  const busy = [...map.ladders.flatMap((l) => [[l.x, l.y0], [l.x, l.y1]]), ...map.lockers.map((p) => [p.x, p.y]), ...map.crates.map((p) => [p.x, p.y]),
    ...map.pads.map((p) => [p.x, p.y]), ...map.doors.map((p) => [p.x, p.y]), ...map.lamps.filter((p) => !p.hang).map((p) => [p.x, p.y])];
  const out = [];
  for (const f of map.floors) {
    if (!only(f)) continue;
    for (let x = f.x0 + from + d.next() * every; x < f.x1 - from; x += every * (0.6 + d.next() * 0.9)) {
      if (busy.some(([bx, by]) => Math.abs(by - f.y) < 0.2 && Math.abs(bx - x) < 1.5)) continue;
      if (map.solids.some((r) => x > r.x0 - 0.4 && x < r.x1 + 0.4 && r.y0 < f.y + room && r.y1 > f.y + 0.1)) continue;
      out.push({ x, y: f.y, f });
    }
  }
  return out;
}

export { flip };

// Blue ice on top of a floor: the same in every world, so a child knows it again.
export function iceTop(g, f, map, d) {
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

// The ice of a world that does not paint it by itself.
export function paintIce(g, { map, d }) {
  for (const f of map.floors) if (f.icy) {
    iceTop(g, f, map, d);
    line(g, [[f.x0 + 0.12, f.y - 0.06], [f.x1 - 0.12, f.y - 0.06]], 0.12, "#d8fbff");
  }
}
export function glowIce(g, { map }) {
  for (const f of map.floors) if (f.icy) {
    g.fillStyle = vertical(g, f.y - 0.9, f.y, [fade("#7fe3ff", 0.3), fade("#7fe3ff", 0)]);
    g.fillRect(f.x0, f.y - 0.9, f.x1 - f.x0, 0.9);
  }
}
