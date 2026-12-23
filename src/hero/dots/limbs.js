import { ball, blend, egg, flipX, limb } from "./sdf.js";

// The soft arms and legs the family shares. The hand of `armL` (the far arm when a character faces right) holds the
// weapon, so a weapon sticks out in front of the body and never covers the face.
export function limbs({ hip = [0.22, 0.3], shoulder = [0.5, 0.72, 0.04], hand = [0.84, 0.56, 0.1], thick = 1, pal = 2, foot = 1, arms = true }) {
  const leg = blend(0.1, limb([hip[0], hip[1], 0], [hip[0] + 0.02, 0.12, 0.02], 0.13 * thick, 0.11 * thick), egg([hip[0] + 0.03, 0.07, 0.09 * foot], [0.16 * foot, 0.085, 0.22 * foot]));
  const arm = blend(0.08, limb(shoulder, hand.map((v, i) => v + (shoulder[i] - v) * 0.15), 0.115 * thick, 0.09 * thick), ball(hand, 0.115 * thick));
  const mirror = ([x, y, z]) => [-x, y, z];
  const legBone = (s) => ({ pivot: [s * hip[0], hip[1], 0], tip: [s * (hip[0] + 0.02), 0, 0.05], stiff: 0.6, limb: true });
  const look = { pal, gloss: 0.8 };
  return {
    hand,
    bones: {
      ...(arms && {
        armL: { pivot: shoulder, tip: hand, stiff: 0.5, limb: true },
        armR: { pivot: mirror(shoulder), tip: mirror(hand), stiff: 0.5, limb: true },
      }),
      legL: legBone(1),
      legR: legBone(-1),
    },
    parts: [
      ...(arms ? [{ ...look, name: "armL", bone: "armL", shape: arm }, { ...look, name: "armR", bone: "armR", shape: flipX(arm) }] : []),
      { ...look, name: "legL", bone: "legL", shape: leg },
      { ...look, name: "legR", bone: "legR", shape: flipX(leg) },
    ],
  };
}
