import { ball, cut, disc, ring } from "../sdf.js";
import { limbs } from "../limbs.js";

// Gulp: a black hole. It only wants a snack.
const CENTRE = [0, 0.86, 0], R = 0.54;
const L = limbs({ hip: [0.2, 0.38], shoulder: [0.4, 0.66, 0.1], hand: [0.72, 0.6, 0.2], thick: 0.95 });
const TILT = [16, 0, 10];
const swirl = cut(disc(CENTRE, 0.84, 0.035, 0.03, TILT), disc(CENTRE, 0.68, 0.2, 0.02, TILT), 0.02);

export default {
  id: "gulp", name: "Gulp", kind: "BLACK HOLE", kin: "shiny", size: 1.12, top: 1.57, height: 1.9, centre: CENTRE, radius: R, yaw: [0.5, 0.6],
  pal: ["#3a1c78", "#2fe6ff", "#8a4dff", "#ff9a2e"],
  feel: { k: 170, c: 5.5, lean: 0.12, waddle: 0.12, bounce: 1.1 },
  hand: L.hand,
  bones: { ...L.bones, halo: { pivot: CENTRE, tip: [0, CENTRE[1], 0.5] }, swirl: { pivot: CENTRE, tip: [0, CENTRE[1] + 0.5, 0], k: 50, c: 3, loose: 0.6 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.9, ground: true, shape: ball(CENTRE, R) },
    { name: "halo", pal: 3, glow: 1, gloss: 0.4, cell: 0.032, noShade: true, bone: "halo", weight: () => 1, shape: ring([CENTRE[0], CENTRE[1], -0.1], 0.64, 0.062, [90, 0, 0]) },
    { name: "swirl", pal: 1, glow: 0.8, gloss: 0.6, cell: 0.032, noShade: true, bone: "swirl", weight: () => 1, shape: swirl },
    ...L.parts,
  ],
  paint: [
    { on: "body", ground: true, pal: 1, alpha: 0.75, glow: 0.4, front: false, mirror: false, soft: 0.2, glsl: "abs(fract(atan(q.x,q.y-.86)*.4775+length(q.xy-vec2(0.,.86))*2.6)-.5)/.13+smoothstep(.5,.1,length(q.xy-vec2(0.,.86)))*9." },
  ],
  eyes: { at: [0.17, 1.08, 0.42], size: [0.12, 0.13, 0.08], turn: [-18, 18, 0], lidPal: 0, lids: 0.05, slant: 0.2, pupilSize: 0.5 },
  mouth: { on: ["body"], at: [0.02, 0.86], width: 0.27, smile: 0.09, open: 0.3, rest: 0.75, teeth: 1, tooth: 0.06, inside: "#12062e", tongue: "#ff3fa4", minZ: 0.15 },
  pose({ B, t, s, yaw, act }) { // the bright ring always faces the player
    B.halo.toRot = B.halo.rot = [0, -yaw, 0];
    B.halo.toScale = 1 + 0.04 * Math.sin(t * 3) + s.kick * 0.16;
    B.swirl.toRot = [Math.sin(t * 2.2) * 0.12, t * 0, Math.cos(t * 2.2) * 0.12];
    if (act === "out") B.halo.toScale = 0.75;
  },
  quirk: "gulp", ko: "roll",
  bio: ["LIKES: leftovers", "HIDES FROM: bright ideas", "HABIT: eats its own echo"],
  sounds: { shot: "pop", hit: "pfft", land: "bloop", ko: "wheeze" },
  tellMark: "dot",
  earn: { kind: "level", value: 30 },
};
