import { ball, blend, box, join, limb, turn } from "../sdf.js";
import { limbs } from "../limbs.js";

// Ray: a sun in sunglasses. Its rays turn round it like a wheel.
const CENTRE = [0, 0.9, 0], R = 0.5;
const L = limbs({ hip: [0.2, 0.42], shoulder: [0.38, 0.76, 0.12], hand: [0.72, 0.66, 0.26], thick: 0.92 });
const N = 10;
const ray = limb([0, CENTRE[1] + 0.46, -0.04], [0, CENTRE[1] + 0.78, -0.04], 0.15, 0.045);
const rays = join(...Array.from({ length: N }, (_, i) => turn(ray, CENTRE, [0, 0, (360 / N) * i])));
const lens = (s) => box([s * 0.2, 0.98, 0.47], [0.17, 0.115, 0.05], 0.05, [-8, s * 20, 0]);

export default {
  id: "ray", name: "Ray", kind: "SUN", kin: "shiny", size: 1.1, top: 1.72, height: 1.9, centre: CENTRE, radius: R, yaw: [0.5, 0.6],
  pal: ["#ffb01f", "#ff7a1a", "#ff8a1f", "#ffdf3d"],
  feel: { k: 230, c: 7.5, lean: 0.18, waddle: 0.09, bounce: 1.1 },
  hand: L.hand,
  bones: { ...L.bones, rays: { pivot: CENTRE, tip: [0, CENTRE[1], 0.5] }, shades: { pivot: [0, 1.05, 0.4], tip: [0, 0.9, 0.6], k: 120, c: 5, loose: 0.5 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.7, glow: 0.1, ground: true, shape: ball(CENTRE, R) },
    { name: "rays", pal: 3, gloss: 0.7, glow: 0.22, cell: 0.036, bone: "rays", weight: () => 1, shape: rays },
    { name: "shades", color: "#191424", gloss: 1, cell: 0.024, bone: "shades", weight: () => 1, shape: blend(0.03, lens(1), lens(-1), box([0, 1.03, 0.52], [0.1, 0.03, 0.03], 0.02)) },
    ...L.parts,
  ],
  paint: [
    { on: "body", ground: true, pal: 1, front: false, mirror: false, soft: 0.3, alpha: 0.55, glsl: "(q.y-.36)/.28" },
    { on: "shades", color: "#7fd4ff", alpha: 0.85, glow: 0.7, mirror: false, glsl: "min(abs((q.x-.14)+(q.y-1.02)*.7)/.03,abs((q.x+.2)+(q.y-1.02)*.7)/.03)" },
  ],
  eyes: { at: [0.19, 0.98, 0.4], size: [0.13, 0.14, 0.08], turn: [-8, 20, 0], lidPal: 0, lids: 0 },
  mouth: { on: ["body"], at: [0.06, 0.72], width: 0.16, smile: 0.07, open: 0.2, rest: 0.3, teeth: 2, minZ: 0.25 },
  pose({ B, s, act, dt, run }) { // the wheel of rays; the glasses jump off the nose when it is hit
    s.turn = (s.turn ?? 0) + dt * (0.7 + run * 3 + (act === "win" ? 7 : 0) + s.kick * 9) * (act === "out" ? 0 : 1);
    B.rays.toRot = [0, 0, -(s.turn % ((Math.PI * 2) / 10))];
    B.rays.rot = [...B.rays.toRot];
    B.rays.toScale = 1 + 0.05 * Math.sin(s.t * 5) + s.kick * 0.18;
    const off = act === "hit" ? 1 : act === "out" ? 0.8 : act === "win" && s.at < 1.6 ? 0.55 : 0;
    B.shades.toRot = [-0.5 * off, 0, 0.35 * off];
    B.shades.toMove = [0, 0.3 * off, 0.04 * off];
  },
  quirk: "shades", ko: "roll",
  bio: ["LIKES: being looked at", "HIDES FROM: umbrellas", "HABIT: wears shades at night"],
  sounds: { shot: "puff", hit: "gutter", land: "tap", ko: "hiss" },
  tellMark: "ember",
  earn: { kind: "variety", value: 3 },
};
