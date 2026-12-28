import { ball } from "../sdf.js";
import { limbs } from "../limbs.js";
import { emberCracks, emberRock } from "./embers.js";

// LIGHTS OUT! Ruby, the Heart of the Mountain: the boss of chapter 4, Mount Meltdown (the ten-chapter story plan). Cracked
// black stone with a small, sweet molten face underneath, and a glowing shard in her chest that beats: the Embers' furnace
// was lit from the lamp's very first spark. The darker the arena, the stronger she is (tower/towerWorld.js TRICKS). An
// Ember, so she has Clunk's rig, hit box and moves (base "clunk").
const CENTRE = [0, 0.86, 0];
const L = limbs({ hip: [0.28, 0.34], shoulder: [0.55, 0.76, 0.06], hand: [0.9, 0.6, 0.18], thick: 1.2, foot: 1.2 });

export default {
  id: "ruby", base: "clunk", form: 4, name: "Ruby", kind: "BOSS", foeName: "RUBY", kin: "rocky", size: 1.32, top: 1.6, height: 1.9, centre: CENTRE, radius: 0.64,
  pal: ["#17110f", "#ff5a2a", "#0e0a09", "#ffb347"],
  feel: { k: 320, c: 12, stride: 8, lean: 0.06, waddle: 0.16, bounce: 0.6 },
  hand: L.hand, bones: L.bones,
  parts: [
    { name: "body", pal: 0, gloss: 0.5, ground: true, cell: 0.036, shape: emberRock(CENTRE, 1.06, [[0.5, 1.4, 0.3, 0.16], [-0.66, 0.5, 0.36, 0.13]]) },
    { name: "heart", color: "#ff3b2f", glow: 1, gloss: 0.9, cell: 0.02, noShade: true, shape: ball([0, 0.62, 0.66], 0.1) },
    ...L.parts,
  ],
  paint: [
    ...emberCracks({ pal: 1 }),
    { on: "body", color: "#ff9a3c", glow: 0.9, soft: 0.6, mirror: false, glsl: "length((q.xy-vec2(0.,1.0))*vec2(1.,1.15))/.46" }, // the molten face under the stone
  ],
  eyes: { at: [0.14, 1.06, 0.6], size: [0.09, 0.1, 0.06], turn: [-8, 12, 0], white: "#fff0c4", glow: 0.9, pupil: "#4a1408", pupilSize: 0.5, lidPal: 1, lids: 0.18, slant: -0.3 },
  mouth: { on: ["body"], at: [0, 0.88], width: 0.09, smile: 0.07, open: 0.1, rest: 0.3, ink: "#5a1408", inside: "#ffcf7a", minZ: 0.2 },
  quirk: "stomp", ko: "roll",
  bio: ["WANTS: her furnace warm", "SAYS: it's alive", "ALWAYS: a heart that beats"],
  sounds: { shot: "clank", hit: "donk", land: "thud", ko: "creak" },
  tellMark: "soot",
  haunt: { tint: "#ff9a3c", smile: 0.08, size: 2.3, says: "A SMALL MOLTEN FACE BEHIND THE CRACKS" },
  earn: { kind: "free" },
};
