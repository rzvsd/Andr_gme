// The two sides of a map whose left side joins the right one (rule `loop`): the match is a picture in a frame, and the
// frame hides the way round. A gate stands at the end of every floor that reaches a side. A world hands in its colours.

import { darker, dot, fade, level, line, rect, tube } from "../paint.js";

const FRAME = 0.35; // how far the frame covers the end of the floors
const REACH = 3; // how far the light of a gate falls into the map

function gatesOf(map) {
  const atSide = map.floors.filter((f) => Math.max(Math.abs(f.x0), Math.abs(f.x1)) >= map.half - 0.1).map((f) => f.y);
  return [-1, 1].flatMap((s) => [...new Set(atSide)].map((y) => ({ s, y })));
}
const pathFrom = (points) => {
  const p = new Path2D();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  return p;
};

// wall: three colours from the inside out; bar: the strip along the picture; pattern(g, o, s, x): what is on the wall.
export function sides({ wall, bar, edge = "#ffffff", light = "#c8ff3d", tube: glow = light, pattern }) {
  return {
    front(g, o) {
      const { map } = o;
      if (!map.env.wrap) return;
      const inner = map.half - FRAME, outer = map.half + 9;
      for (const s of [-1, 1]) {
        const x0 = Math.min(s * inner, s * outer), x1 = Math.max(s * inner, s * outer);
        g.fillStyle = level(g, x0, x1, s > 0 ? wall : [...wall].reverse());
        g.fillRect(x0, o.bottom, x1 - x0, o.h);
        for (let y = o.bottom - 4; y < o.top; y += 2.4) line(g, [[s * (inner + 0.55), y], [s * (inner + 6), y + 5]], 0.5, fade(bar, 0.2));
        pattern?.(g, o, s, inner);
        rect(g, Math.min(s * inner, s * (inner + 0.42)), Math.max(s * inner, s * (inner + 0.42)), o.bottom, o.top, bar);
        line(g, [[s * (inner + 0.05), o.bottom], [s * (inner + 0.05), o.top]], 0.1, fade(edge, 0.7));
        for (let y = o.bottom + 0.5; y < o.top; y += 1.1) dot(g, s * (inner + 0.24), y, 0.1, wall[1]);
      }
      for (const { s, y } of gatesOf(map)) {
        const x = s * inner;
        rect(g, Math.min(x, x + s * 1.9), Math.max(x, x + s * 1.9), y - 0.1, y + 3.3, darker(wall[2], 0.45), 0.25);
      }
    },
    frontGlow(g, o) {
      const { map } = o;
      if (!map.env.wrap) return;
      const inner = map.half - FRAME;
      for (const s of [-1, 1]) tube(g, pathFrom([[s * (inner + 0.55), o.bottom], [s * (inner + 0.55), o.top]]), darker(glow, 0.2), 0.07);
      const beam = (s, x, wide, y, alpha) => {
        g.fillStyle = level(g, Math.min(x, x - s * wide), Math.max(x, x - s * wide), s > 0 ? [fade(light, 0), fade(light, alpha)] : [fade(light, alpha), fade(light, 0)]);
        g.fillRect(Math.min(x, x - s * wide), y, wide, 3.1);
      };
      for (const { s, y } of gatesOf(map)) {
        const x = s * inner, p = new Path2D();
        p.roundRect(Math.min(x, x + s * 1.9), y - 0.1, 1.9, 3.4, 0.25);
        tube(g, p, darker(light, 0.15), 0.07);
        for (const k of [0.45, 1.05]) tube(g, pathFrom([[x + s * k, y + 2.2], [x + s * (k + 0.42), y + 1.6], [x + s * k, y + 1]]), light, 0.08);
        beam(s, x, 0.9, y, 0.24); // a curtain of light: who goes through it comes in at the other side
        beam(s, x, REACH, y, 0.26);
      }
    },
  };
}
