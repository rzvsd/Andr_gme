import { limbs } from "../limbs.js";
import { brows } from "../champions/kit.js";
import { emberCracks, emberRock } from "./embers.js";

// LIGHTS OUT! Clunk, form 1 (Baby): the rival of chapter 4, Mount Meltdown, who joins when Ruby is beaten (the ten-chapter
// story plan). An Ember now: the gentle giant of warm dark stone with orange cracks, who carries fragile china, back with
// two lava brows that glow in the dark. Same rig, size and hit box as today's Clunk.
const CENTRE = [0, 0.8, 0];
const L = limbs({ hip: [0.27, 0.32], shoulder: [0.52, 0.72, 0.06], hand: [0.86, 0.58, 0.16], thick: 1.18, foot: 1.2 });
const EYE = [0.19, 0.97, 0.5];

export default {
  id: "clunk1", base: "clunk", name: "Clunk", kind: "BABY", kin: "rocky", size: 1.18, top: 1.42, height: 1.9, centre: CENTRE, radius: 0.6,
  pal: ["#5b4036", "#ff8a2e", "#3f2b24", "#ffcf5a"],
  feel: { k: 330, c: 13, stride: 8, lean: 0.07, waddle: 0.2, bounce: 0.6 },
  hand: L.hand, bones: L.bones,
  parts: [
    { name: "body", pal: 0, gloss: 0.3, ground: true, cell: 0.036, shape: emberRock(CENTRE, 1, [[-0.52, 1.24, 0.26, 0.17], [0.62, 0.52, 0.36, 0.13]]) },
    { name: "brows", pal: 1, glow: 1, gloss: 0.6, cell: 0.022, shape: brows(EYE, { up: 0.15, len: 0.13, thick: 0.04, tilt: -12 }) }, // lava, and kind: they tip up
    ...L.parts,
  ],
  paint: emberCracks({ pal: 1 }),
  eyes: { at: EYE, size: [0.15, 0.15, 0.09], odd: [1.12, 0.82], turn: [-6, 10, 0], white: "#fff3dc", lidPal: 2, lids: 0.34, slant: -0.2 },
  mouth: { on: ["body"], at: [0.04, 0.68], width: 0.16, smile: 0.05, open: 0.12, rest: 0.4, minZ: 0.2 },
  quirk: "stomp", ko: "roll",
  bio: ["LIKES: a warm cup of tea", "CARRIES: grandma's china", "ALWAYS: says sorry"],
  sounds: { shot: "clank", hit: "donk", land: "thud", ko: "creak" },
  tellMark: "soot",
  haunt: { tint: "#ff8a2e", says: "TWO LAVA BROWS THAT GLOW IN THE DARK" },
  earn: { kind: "free" },
};
