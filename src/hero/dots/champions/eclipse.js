import { ball, blend, ring } from "../sdf.js";
import { limbs } from "../limbs.js";
import { corona } from "./kit.js";

// Eclipse: the sun with the moon in front of it. Only a ring of fire is left, and it is angry about it.
const CENTRE = [0, 0.94, 0], R = 0.56;
const L = limbs({ hip: [0.22, 0.42], shoulder: [0.44, 0.78, 0.12], hand: [0.8, 0.64, 0.24], thick: 1.15 });
const flames = blend(0.04, corona([0, CENTRE[1], -0.06], 14, 0.5, 1.02, 0.12, { alt: 0.62 }), ring([0, CENTRE[1], -0.04], 0.6, 0.06, [90, 0, 0]));

export default {
  id: "eclipse", name: "Eclipse", kind: "DARK SUN", kin: "champion", size: 1.42, top: 2.1, height: 1.9, centre: CENTRE, radius: R, yaw: [0.5, 0.6],
  pal: ["#1f1630", "#ff5a1f", "#2c2142", "#ffbd4a"],
  feel: { k: 240, c: 8, lean: 0.16, waddle: 0.08, bounce: 0.9 },
  hand: L.hand,
  bones: { ...L.bones, flames: { pivot: CENTRE, tip: [0, CENTRE[1], 0.5] } },
  parts: [
    { name: "body", pal: 0, gloss: 0.9, ground: true, shape: ball(CENTRE, R) },
    { name: "flames", pal: 1, glow: 1, gloss: 0.5, cell: 0.03, bone: "flames", weight: () => 1, shape: flames },
    ...L.parts,
  ],
  paint: [
    { on: "flames", pal: 3, glow: 1, soft: 0.5, front: false, mirror: false, glsl: "(length(q.xy-vec2(0.,.94))-.5)/.22" },
    { on: "body", ground: true, pal: 1, glow: 0.8, alpha: 0.9, soft: 0.4, mirror: false, glsl: "abs(length(q.xy-vec2(0.,.94))-.53)/.05" },
  ],
  eyes: { at: [0.18, 1.0, 0.55], size: [0.15, 0.11, 0.07], turn: [-6, 16, 0], white: "#ff4a1f", glow: 1, pupil: "#ffe9a8", pupilSize: 0.3, lid: "#0c0814", lids: 0.3, slant: 1.0 },
  mouth: { on: ["body"], at: [0.03, 0.74], width: 0.24, smile: -0.04, open: 0.18, rest: 0.4, teeth: 1, tooth: 0.05, inside: "#3a0a04", minZ: 0.2 },
  pose({ B, s, act, dt, run }) { // the ring of fire turns faster when it runs
    s.turn = (s.turn ?? 0) + dt * (0.5 + run * 2.5 + (act === "win" ? 6 : 0) + s.kick * 8) * (act === "out" ? 0 : 1);
    B.flames.toRot = [0, 0, -(s.turn % ((Math.PI * 2) / 7))];
    B.flames.rot = [...B.flames.toRot];
    B.flames.toScale = 1 + 0.06 * Math.sin(s.t * 6) + s.kick * 0.2;
  },
  quirk: "spin", ko: "roll",
  bio: ["GUARDS: the burning islands", "HITS: like a solar flare", "WEAK SPOT: daylight"],
  sounds: { shot: "puff", hit: "gutter", land: "tap", ko: "hiss" },
  tellMark: "ember",
};
