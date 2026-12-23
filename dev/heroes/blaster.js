import { box, limb, join, blend, move, disc } from "./sdf.js";

// The one toy blaster every hero holds, so the eight are compared fairly.
// hand: { at: [x, y, z], bone, size } ; the barrel points along +z.
export function blasterParts({ at, bone, size = 1 }) {
  const m = (f) => { const g = (x, y, z) => f(x / size, y / size, z / size) * size; return move(g, at); };
  const w = () => 1;
  const base = { bone, weight: w, cell: 0.032 };
  return [
    { ...base, name: "gunBody", color: "#454a80", gloss: 0.8, shape: m(blend(0.05, box([0, 0.13, 0.12], [0.09, 0.1, 0.24], 0.07), limb([0, 0.05, 0.02], [0, -0.1, -0.05], 0.065))) },
    { ...base, name: "gunBarrel", color: "#46e0a6", gloss: 0.8, cell: 0.024, shape: m(join(limb([0, 0.14, 0.34], [0, 0.14, 0.5], 0.075), disc([0, 0.14, 0.54], 0.115, 0.04, 0.035, [90, 0, 0]))) },
    { ...base, name: "gunHole", color: "#1d7a63", gloss: 0.3, cell: 0.012, shape: m(disc([0, 0.14, 0.572], 0.062, 0.016, 0.012, [90, 0, 0])) },
    { ...base, name: "gunTank", color: "#ff5c9a", gloss: 1, shape: m(disc([0, 0.245, 0.08], 0.075, 0.07, 0.05)) },
  ];
}
export const muzzle = ({ at, size = 1 }) => [at[0], at[1] + 0.14 * size, at[2] + 0.6 * size];
