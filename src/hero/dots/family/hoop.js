import { ball, disc, cut } from "../sdf.js";
import { limbs } from "../limbs.js";

// Hoop: a planet with a ring, and it never stops hula-hooping.
const CENTRE = [0, 0.82, 0], R = 0.52;
const L = limbs({ hip: [0.2, 0.36], shoulder: [0.42, 0.98, 0.04], hand: [0.72, 1.06, 0.12], thick: 0.92 });
const TILT = [12, 0, 24]; // seen from the front, its near side hangs under the face
const ring = cut(disc(CENTRE, 0.86, 0.045, 0.04, TILT), disc(CENTRE, 0.64, 0.2, 0.02, TILT), 0.03);

export default {
  id: "hoop", name: "Hoop", kind: "RING WORLD", kin: "rocky", size: 1.14, top: 1.34, height: 1.9, centre: CENTRE, radius: R,
  pal: ["#ff6fb0", "#ffe6c4", "#e0458c", "#ffd23f"],
  feel: { k: 200, c: 6.5, lean: 0.12, waddle: 0.14, bounce: 1.1 },
  hand: L.hand,
  bones: { ...L.bones, hoop: { pivot: CENTRE, tip: [CENTRE[0], CENTRE[1] + 0.5, 0], k: 60, c: 3.5, loose: 0.7 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.8, ground: true, shape: ball(CENTRE, R) },
    { name: "ring", pal: 3, gloss: 0.9, glow: 0.12, cell: 0.034, bone: "hoop", weight: () => 1, shape: ring },
    ...L.parts,
  ],
  paint: [
    { on: "body", ground: true, pal: 1, front: false, mirror: false, glsl: "min(abs(q.y-1.2+.05*sin(q.x*7.))/.07,min(abs(q.y-.58-.04*sin(q.x*6.+1.))/.06,abs(q.y-.42)/.04))" },
    { on: "ring", color: "#ff9f1c", front: false, mirror: false, glsl: "abs(length(q-vec3(0.,.82,0.))-.755)/.028" },
  ],
  eyes: { at: [0.18, 1.02, 0.42], size: [0.135, 0.16, 0.09], turn: [-14, 20, 0], lidPal: 0, lids: 0.1, slant: -0.1 },
  mouth: { on: ["body"], at: [0.04, 0.84], width: 0.13, smile: 0.09, open: 0.2, rest: 0.5, minZ: 0.25 },
  pose({ B, t, run, act, s }) { // the ring circles the waist; faster on the run and in a win
    const w = t * (4 + run * 5) + (act === "win" ? s.at * 6 : 0);
    const a = 0.16 + run * 0.1 + (act === "win" ? 0.2 : 0);
    B.hoop.toRot = [Math.sin(w) * a, 0, Math.cos(w) * a];
    if (act === "out") B.hoop.toMove = [0, -0.45 * Math.min(1, s.at * 3), 0]; // it drops to the feet
  },
  quirk: "spin", ko: "roll",
  bio: ["LIKES: hula hoops", "HIDES FROM: narrow doors", "HABIT: gets dizzy, does it again"],
  sounds: { shot: "chirp", hit: "squeak", land: "tick", ko: "wilt" },
  tellMark: "drop",
  earn: { kind: "road", value: 40 },
};
