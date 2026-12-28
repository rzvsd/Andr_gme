import { ball, cut, meet } from "../sdf.js";

// The stone of the Embers (Clunk, Ruby): Clunk's rock of many flat faces, scaled and dented, and the glowing cracks over it.
// k: size; dents: [[x, y, z, r]] bitten out of it.
export function emberRock(centre, k = 1, dents = []) {
  const faces = [
    [0, 1, 0.12, 0.6], [0.72, 0.68, 0.2, 0.6], [-0.75, 0.6, 0.1, 0.64], [1, 0.08, -0.05, 0.6], [-1, -0.02, 0.1, 0.62], [0.05, 0.12, 1, 0.5], [0.1, 0.2, -1, 0.5],
    [0.7, -0.7, 0.15, 0.6], [-0.68, -0.72, 0.1, 0.6], [0, -1, 0, 0.56], [0.66, 0.3, 0.72, 0.58], [-0.62, 0.35, 0.72, 0.6], [0.6, 0.2, -0.75, 0.58], [-0.6, 0.4, -0.7, 0.56], [0.05, -0.62, 0.78, 0.56], [-0.05, 0.75, -0.68, 0.56],
  ].map(([x, y, z, h]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, h * k]; });
  const rock = faces.reduce((f, [a, b, c, h]) => meet(f, (x, y, z) => x * a + (y - centre[1]) * b + z * c - h, 0.07 * k), ball(centre, 0.72 * k));
  return dents.reduce((f, [x, y, z, r]) => cut(f, ball([x, y, z], r), 0.05), rock);
}

// Cracks that glow, as paint on the stone (Clunk's two seams), by colour: pal index or a colour.
export const emberCracks = (more) => [
  { on: "body", ground: true, glow: 0.9, mirror: false, front: false, glsl: "abs(q.x-.5+abs(fract(q.y*2.6)-.5)*.3)/.04+step(q.z,-.1)*9.+step(1.2,q.y)*9.+step(q.y,.42)*9.", ...more },
  { on: "body", ground: true, glow: 0.9, mirror: false, front: false, glsl: "abs(q.y-.6+abs(fract(q.x*2.4+.2)-.5)*.34)/.05+step(q.z,-.3)*9.+step(-.1,q.x)*9.", ...more },
];
