import { ball, blend, box, join, limb, turn } from "../sdf.js";
import { limbs } from "../limbs.js";

// LIGHTS OUT! Ray, form 1 (Baby): a small sun who guards the door of the Golden Palace. A Royal, so he is proud: he wears
// his sunglasses at night and a guard's red sash, and nobody ever told him what he guards. Ray's rig, hit box and moves.
const CENTRE = [0, 0.8, 0], R = 0.46;
const L = limbs({ hip: [0.19, 0.38], shoulder: [0.36, 0.68, 0.12], hand: [0.66, 0.58, 0.26], thick: 0.92 });
const N = 8;
const ray = limb([0, CENTRE[1] + 0.42, -0.04], [0, CENTRE[1] + 0.62, -0.04], 0.13, 0.06); // short and round: a baby's rays
const rays = join(...Array.from({ length: N }, (_, i) => turn(ray, CENTRE, [0, 0, (360 / N) * i])));
const lens = (s) => box([s * 0.19, 0.9, 0.43], [0.17, 0.12, 0.05], 0.05, [-8, s * 20, 0]); // a little too big for him

export default {
  id: "ray1", base: "ray", form: 1, name: "Ray", kind: "BABY", foeName: "RAY", kin: "shiny", size: 1.04, top: 1.45, height: 1.9, centre: CENTRE, radius: R, yaw: [0.5, 0.6],
  pal: ["#ffc02e", "#ff7a1a", "#ff9a2a", "#ffe45c"],
  feel: { k: 210, c: 7, lean: 0.18, waddle: 0.12, bounce: 1.2 },
  hand: L.hand,
  bones: { ...L.bones, rays: { pivot: CENTRE, tip: [0, CENTRE[1], 0.5] }, shades: { pivot: [0, 0.97, 0.36], tip: [0, 0.82, 0.56], k: 120, c: 5, loose: 0.5 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.7, glow: 0.1, ground: true, shape: ball(CENTRE, R) },
    { name: "rays", pal: 3, gloss: 0.7, glow: 0.25, cell: 0.036, bone: "rays", weight: () => 1, shape: rays },
    { name: "shades", color: "#191424", gloss: 1, cell: 0.024, bone: "shades", weight: () => 1, shape: blend(0.03, lens(1), lens(-1), box([0, 0.95, 0.48], [0.1, 0.03, 0.03], 0.02)) },
    ...L.parts,
  ],
  paint: [
    { on: "body", ground: true, pal: 1, front: false, mirror: false, soft: 0.3, alpha: 0.5, glsl: "(q.y-.32)/.24" },
    { on: "body", color: "#c8233f", gloss: 0.8, mirror: false, front: false, glsl: "abs(q.y-.62-q.x*.55)/.065" }, // the sash
    { on: "body", color: "#ffe9a8", glow: 0.5, mirror: false, glsl: "length(q.xy-vec2(.2,.73))/.06" }, // its badge
    { on: "shades", color: "#7fd4ff", alpha: 0.85, glow: 0.9, mirror: false, glsl: "min(abs((q.x-.13)+(q.y-.94)*.7)/.03,abs((q.x+.2)+(q.y-.94)*.7)/.03)" },
  ],
  eyes: { at: [0.18, 0.9, 0.36], size: [0.12, 0.13, 0.08], turn: [-8, 20, 0], white: "#ffe9a8", glow: 0.6, lidPal: 0, lids: 0 },
  mouth: { on: ["body"], at: [0.05, 0.55], width: 0.13, smile: 0.05, open: 0.16, rest: 0.25, minZ: 0.25 },
  pose({ B, s, act, dt, run }) { // the rays turn; the glasses jump off the nose when he is hit
    s.turn = (s.turn ?? 0) + dt * (0.7 + run * 3 + (act === "win" ? 7 : 0) + s.kick * 9) * (act === "out" ? 0 : 1);
    B.rays.toRot = [0, 0, -(s.turn % ((Math.PI * 2) / N))];
    B.rays.rot = [...B.rays.toRot];
    B.rays.toScale = 1 + 0.05 * Math.sin(s.t * 5) + s.kick * 0.18;
    const off = act === "hit" ? 1 : act === "out" ? 0.8 : act === "win" && s.at < 1.6 ? 0.55 : 0;
    B.shades.toRot = [-0.5 * off, 0, 0.35 * off];
    B.shades.toMove = [0, 0.3 * off, 0.04 * off];
  },
  quirk: "shades", ko: "roll",
  bio: ["GUARDS: a very big door", "ASKED: what is behind it?", "THEY SAID: stand up straight"],
  sounds: { shot: "puff", hit: "gutter", land: "tap", ko: "hiss" },
  tellMark: "ember",
  haunt: { tint: "#ffcf5a", size: 2, says: "TWO GOLDEN EYES BEHIND DARK GLASSES" },
  earn: { kind: "free" },
};
