import { ball, blend, egg, join, limb, tube } from "../sdf.js";
import { limbs } from "../limbs.js";
import { spike } from "../champions/kit.js";

// LIGHTS OUT! Thorn, the Last Gardener: the boss of chapter 6, Upside-Down Garden (the ten-chapter story plan). An old plant
// as big as a door: a knotted trunk of a body, a ring of heavy petals round a tired face, thorns on the shoulders, a
// seedling in a crook of the stem that he guards. In light his flowers open; in the dark every flower is an eye
// (tower/towerWorld.js TRICKS). A Sprout, so he has Dot's rig, hit box and moves (base "dot").
const CENTRE = [0, 0.86, 0];
const L = limbs({ hip: [0.26, 0.36], shoulder: [0.52, 0.72, 0.06], hand: [0.88, 0.56, 0.18], thick: 1.15, foot: 1.3 });
const trunk = blend(0.14, ball([0, 0.6, 0], 0.46), ball([0, 1.0, 0], 0.44),
  tube([[0.34, 0.3, 0.2, 0.12], [0.44, 0.62, 0.2, 0.08], [0.3, 0.9, 0.32, 0.05]], 0.05, 10), tube([[-0.36, 0.26, 0.16, 0.13], [-0.46, 0.6, 0.12, 0.09], [-0.4, 0.94, 0.16, 0.05]], 0.05, 10));
const petals = join(...Array.from({ length: 9 }, (_, i) => {
  const a = (i * 40 + 10) * (Math.PI / 180);
  return egg([0.56 * Math.cos(a), 1.1 + 0.56 * Math.sin(a), 0.2], [0.28, 0.15, 0.08], [0, 0, i * 40 + 10]);
}));
const thorns = join(...[1, -1].flatMap((s) => [
  spike([s * 0.46, 0.66, 0], [s * 0.7, 0.86, -0.06], 0.07), spike([s * 0.44, 0.44, 0.06], [s * 0.7, 0.44, 0.06], 0.06), spike([s * 0.3, 0.4, 0.36], [s * 0.42, 0.32, 0.58], 0.05),
]));
const seedling = blend(0.02, limb([-0.42, 1.0, 0.22], [-0.46, 1.2, 0.3], 0.025, 0.02), egg([-0.54, 1.24, 0.3], [0.13, 0.05, 0.06], [0, 0, 24]), egg([-0.39, 1.26, 0.3], [0.13, 0.05, 0.06], [0, 0, -28]));

export default {
  id: "thorn", base: "dot", form: 4, name: "Thorn", kind: "BOSS", foeName: "THORN", kin: "rocky", size: 1.42, top: 1.85, height: 1.9, centre: CENTRE, radius: 0.6, yaw: [0.35, 0.45],
  pal: ["#3f5a34", "#8f2f5e", "#2c4026", "#ffc857"],
  feel: { k: 200, c: 9, stride: 7, lean: 0.06, waddle: 0.14, bounce: 0.6 },
  hand: L.hand,
  bones: { ...L.bones, petals: { pivot: [0, 1.1, 0], tip: [0, 1.8, 0], k: 50, c: 3, loose: 0.5 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.25, ground: true, cell: 0.036, shape: trunk },
    { name: "petals", pal: 1, gloss: 0.35, cell: 0.03, bone: "petals", shape: petals },
    { name: "thorns", color: "#e8d9a8", gloss: 0.5, cell: 0.024, shape: thorns },
    { name: "seedling", color: "#9be36a", gloss: 0.5, glow: 0.7, cell: 0.018, shape: seedling },
    ...L.parts,
  ],
  paint: [
    { on: "body", pal: 2, ground: true, mirror: false, front: false, glsl: "abs(fract(q.x*5.+sin(q.y*7.)*.25)-.5)/.1+step(.82,q.y)*9." }, // the grain of old bark
    { on: "body", color: "#c9b06a", soft: 0.35, mirror: false, glsl: "length((q.xy-vec2(0.,1.08))*vec2(1.,1.05))/.37" }, // the face: the dusty middle of the flower
    { on: "petals", pal: 3, soft: 0.6, mirror: false, front: false, glsl: "length(q.xy-vec2(0.,1.1))/.5" }, // gold toward the middle
  ],
  eyes: { at: [0.15, 1.14, 0.39], size: [0.1, 0.1, 0.06], turn: [-6, 14, 0], white: "#fff3c4", glow: 0.8, pupil: "#3a1220", pupilSize: 0.5, lidPal: 0, lids: 0.42, slant: -0.4 },
  mouth: { on: ["body"], at: [0, 0.94], width: 0.12, smile: -0.03, open: 0.12, rest: 0.25, ink: "#3a2a12", minZ: 0.2 },
  quirk: "stomp", ko: "roll",
  bio: ["GUARDS: the last seedlings", "SAYS: everyone takes. Nobody gives", "ALWAYS: waters at dawn"],
  sounds: { shot: "rustle", hit: "thud", land: "thud", ko: "creak" },
  tellMark: "leaf",
  haunt: { tint: "#ffc857", smile: 0.04, wide: 1.1, size: 2.4, lights: true, says: "FLOWERS THAT OPEN AS STARING EYES" },
  earn: { kind: "free" },
};
