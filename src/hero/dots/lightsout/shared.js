import { rotMatrix } from "../sdf.js";

// Helpers for the LIGHTS OUT! mockup looks (forms 1 and 4 of Gulp, Nap and Dot). Mockup only: nothing in the game uses them.

// A point of a flat ring (axis y, radius R, centre c) at angle `deg`, after the ring's own tilt `rot` (sdf.js ring()).
export function onRing(c, R, rot, deg) {
  const a = (deg * Math.PI) / 180;
  const p = [R * Math.cos(a), 0, R * Math.sin(a)];
  const m = rotMatrix(rot);
  const q = m ? [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]] : p;
  return [c[0] + q[0], c[1] + q[1], c[2] + q[2]];
}

// Gulp's grin as paint: a cream crescent on the front of the face with the chipped tooth on one side (always x > 0, the
// side of the big eye). cy: the middle of the face; w, h: half width and depth; up: how far the corners turn up.
export function grinGlsl(cy, w, h, up, tooth = 0.13, tw = 0.05, th = 0.085) {
  const f = (v) => (Number.isInteger(v) ? `${v}.` : String(v));
  const vt = `(-.03+${f(up)}*q.x*q.x)`; // the top edge
  const v = `(q.y-${f(cy)})`;
  return `max(max(length(vec2(q.x/${f(w)},(${v}+.04)/${f(h)})),1.+(${v}-${vt})*16.),1.+(${v}-(${vt}-${f(th)}+${f(th / tw)}*abs(q.x-${f(tooth)})))*22.)`;
}

// A five-point star outline for blade(): radius r, inner radius r * inner.
export const starOutline = (r, inner = 0.45) => Array.from({ length: 10 }, (_, i) => {
  const a = Math.PI / 2 + (i * Math.PI) / 5;
  const k = i % 2 ? r * inner : r;
  return [Math.cos(a) * k, Math.sin(a) * k, 1];
});

// Little bright specks spread on a surface (stars on a galaxy belly or a cape). k < 1 is painted.
export const specksGlsl = (scale = 7, size = 0.09, seed = 0) =>
  `length(fract(q.xy*${scale.toFixed(2)}+vec2(q.z*2.3+${seed.toFixed(2)},0.))-.5)/${size.toFixed(3)}+step(.45,fract(sin(dot(floor(q.xy*${scale.toFixed(2)}+vec2(q.z*2.3+${seed.toFixed(2)},0.)),vec2(12.9898,78.233)))*43758.5))*9.`;
