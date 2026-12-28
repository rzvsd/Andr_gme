import { ball, blend, box, cut, egg, join, ring, tube } from "../sdf.js";
import { limbs } from "../limbs.js";
import { horn, spike } from "../champions/kit.js";

// LIGHTS OUT! The Hollow King: the boss of chapter 8, Fractured Worlds (the ten-chapter story plan). A giant suit of armour
// with nobody in it: six plates, one of each family, that guard the way to the lighthouse on their own. Only the plate that
// glows can be hit, and it is on his left or on his right (TRICKS "plates", tower/bossTricks.js); each lost plate shows more
// of the nothing inside, and he gets faster. He moves like Clunk (base "clunk").
export const PLATES = Object.freeze(["#59d98a", "#a05cff", "#8fb4ff", "#ff7a2e", "#38f5e0", "#ffcf4a"]); // Sprouts, Voids, Dreamers, Embers, Bolts, Royals
const CENTRE = [0, 0.88, 0];
const L = limbs({ hip: [0.3, 0.36], shoulder: [0.62, 0.92, 0.04], hand: [0.98, 0.64, 0.18], thick: 1.3, foot: 1.3 });
// The nothing inside: a thin dark shape, much smaller than the armour.
const nothing = blend(0.08, egg([0, 0.78, 0], [0.4, 0.46, 0.34]), ball([0, 1.3, 0], 0.24));
// The helmet is a shell one can see into: no face, only two far lights.
const helmet = blend(0.03,
  cut(cut(egg([0, 1.36, 0], [0.4, 0.42, 0.4]), box([0, 0.9, 0], [1, 0.2, 1], 0.02), 0.02), box([0, 1.36, 0.42], [0.27, 0.13, 0.3], 0.04), 0.02),
  ring([0, 1.12, 0], 0.32, 0.05));
const horns = join(...[1, -1].map((s) => horn(s, [[0.3, 1.58, 0, 0.1], [0.5, 1.74, -0.02, 0.075], [0.56, 1.96, -0.04, 0.045], [0.46, 2.12, -0.06, 0.012]])));
const chest = (s) => cut(cut(egg([0, 0.86, 0], [0.62, 0.46, 0.52]), box([-s * 0.5, 0.86, 0], [0.485, 1, 1], 0.01), 0.02), egg([0, 0.86, 0], [0.5, 0.38, 0.42]), 0.02);
const shoulder = (s) => blend(0.03, egg([s * 0.7, 1.08, 0], [0.3, 0.2, 0.28], [0, 0, s * -20]), spike([s * 0.8, 1.18, 0], [s * 1.06, 1.42, -0.02], 0.08));
const skirt = (s) => cut(blend(0.03, egg([s * 0.3, 0.44, 0.02], [0.28, 0.2, 0.4]), box([s * 0.32, 0.32, 0.06], [0.2, 0.08, 0.26], 0.05)), egg([0, 0.6, 0], [0.2, 0.3, 0.3]), 0.03);
// In the order they are lost: a shoulder, a skirt, a chest half, then the other side.
const SHAPES = [shoulder(1), skirt(-1), chest(1), shoulder(-1), skirt(1), chest(-1)];
const PIVOTS = [[0.62, 1.0, 0], [-0.3, 0.46, 0], [0.26, 0.86, 0.2], [-0.62, 1.0, 0], [0.3, 0.46, 0], [-0.26, 0.86, 0.2]];
// Where each plate flies in from when he puts himself together, and where it goes when he loses it.
const FROM = [[2.4, 1.6, 0], [-2.6, -0.2, 0], [1.2, 2.6, 0], [-2.4, 1.6, 0], [2.6, -0.2, 0], [-1.2, 2.6, 0]];
const crest = tube([[0, 1.76, 0.12, 0.05], [0, 1.9, -0.08, 0.08], [0, 1.84, -0.34, 0.09], [0, 1.6, -0.5, 0.04]], 0.04, 8);

export default {
  id: "hollow", base: "clunk", form: 4, name: "Hollow King", kind: "BOSS", foeName: "HOLLOW KING", kin: "champion", size: 1.5, top: 2.14, height: 1.9, centre: CENTRE, radius: 0.62, yaw: [0.4, 0.5],
  pal: ["#0a0812", "#6d7488", "#3a3f52", "#cfe4ff"],
  feel: { k: 340, c: 14, stride: 7, lean: 0.05, waddle: 0.2, bounce: 0.5, twirl: false },
  hand: L.hand,
  bones: {
    ...L.bones,
    helmet: { pivot: [0, 1.12, 0], tip: [0, 1.8, 0], k: 120, c: 6, loose: 0.35 },
    ...Object.fromEntries(PIVOTS.map((p, i) => [`plate${i}`, { pivot: p, tip: [p[0] * 1.2, p[1] + 0.3, p[2]], k: 160, c: 8, loose: 0.2 }])),
  },
  parts: [
    { name: "body", pal: 0, gloss: 0.15, ground: true, cell: 0.036, shape: nothing },
    { name: "helmet", pal: 1, gloss: 1, cell: 0.026, bone: "helmet", weight: () => 1, shape: helmet },
    { name: "horns", pal: 2, gloss: 0.9, cell: 0.028, bone: "helmet", weight: () => 1, shape: horns },
    { name: "crest", pal: 3, gloss: 0.5, glow: 0.4, cell: 0.03, bone: "helmet", weight: () => 1, shape: crest },
    ...SHAPES.map((shape, i) => ({ name: `plate${i}`, color: PLATES[i], gloss: 1, glow: 0.18, cell: 0.042, bone: `plate${i}`, weight: () => 1, shape })),
    ...L.parts.map((p) => ({ ...p, gloss: 1 })),
  ],
  paint: [
    ...PLATES.map((_, i) => ({ on: `plate${i}`, color: "#fff6dc", alpha: 0.65, glow: 0.4, mirror: false, front: false, glsl: "abs(fract(q.y*3.2)-.5)/.05" })), // engraved lines
    { on: "helmet", pal: 2, mirror: false, front: false, glsl: "abs(q.x)/.035" },
  ],
  eyes: { at: [0.12, 1.36, 0.2], size: [0.07, 0.07, 0.05], turn: [0, 6, 0], white: "#cfe4ff", glow: 1, pupil: "#cfe4ff", pupilSize: 0.3, lidPal: 0, lids: 0.1, slant: 0.4 },
  mouth: { on: ["body"], at: [0, 1.0], width: 0.01, smile: 0, open: 0, rest: 0, ink: "#0a0812", inside: "#0a0812", minZ: 2 }, // he has none
  // left: how many plates he still wears (of six). join: 0 all six are far away, 1 they are on him (his entrance).
  pose({ B, t, left, join: on }) {
    for (let i = 0; i < 6; i += 1) {
      const b = B[`plate${i}`];
      const gone = i < 6 - left;
      const away = gone ? 1 : 1 - Math.min(1, Math.max(0, on * 2.4 - i * 0.28));
      const k = away * away;
      b.toMove = gone ? [0, 0, 0] : FROM[i].map((v) => v * k); // a lost plate has no size: keep it inside him, not a dot far away
      b.toRot = [0, 0, k * 3];
      b.toScale = gone ? 0 : 1 - 0.3 * k;
    }
    B.helmet.toMove = [0, 0.03 * Math.sin(t * 2.2) + (6 - left) * 0.012, 0]; // it floats: nothing holds it
  },
  quirk: "stomp", ko: "roll",
  bio: ["GUARDS: the way to the lamp", "INSIDE: nobody", "MADE OF: six promises"],
  sounds: { shot: "clank", hit: "ring", land: "thud", ko: "clank" },
  tellMark: "gem",
  haunt: { tint: "#cfe4ff", size: 1.6, says: "TWO FAR LIGHTS IN AN EMPTY HELMET" },
  earn: { kind: "free" },
};
