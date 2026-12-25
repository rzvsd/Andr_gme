import { blend, egg, meet } from "../sdf.js";
import { limbs } from "../limbs.js";
import { brows, corona, spike } from "./kit.js";

// Frostbite: a giant of ice from the tail of a comet. Everything it touches gets a crown of icicles.
const CENTRE = [0, 0.9, 0];
const L = limbs({ hip: [0.26, 0.36], shoulder: [0.56, 0.84, 0.04], hand: [0.92, 0.64, 0.18], thick: 1.3, foot: 1.2 });
const CUTS = [[0, 1, 0, 0.62], [0.8, 0.5, 0.3, 0.6], [-0.8, 0.5, 0.3, 0.6], [0.9, -0.3, 0.2, 0.58], [-0.9, -0.3, 0.2, 0.58], [0, -1, 0.1, 0.56], [0.3, 0.2, 1, 0.5], [-0.3, 0.2, 1, 0.5], [0, 0.3, -1, 0.5]]
  .map(([x, y, z, h]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l, h]; });
const gem = CUTS.reduce((f, [a, b, c, h]) => meet(f, (x, y, z) => x * a + (y - CENTRE[1]) * b + z * c - h, 0.025), egg(CENTRE, [0.62, 0.7, 0.56]));
const crown = corona([0, 1.0, -0.04], 7, 0.52, 1.04, 0.09, { alt: 0.7, start: 90, spread: 150 });
const shards = blend(0.03, spike([0.6, 1.0, 0], [0.98, 1.18, -0.06], 0.1), spike([0.56, 0.86, -0.12], [0.94, 0.88, -0.24], 0.08),
  spike([-0.6, 1.0, 0], [-0.98, 1.18, -0.06], 0.1), spike([-0.56, 0.86, -0.12], [-0.94, 0.88, -0.24], 0.08));

export default {
  id: "frost", name: "Frostbite", kind: "ICE GIANT", kin: "champion", size: 1.42, top: 2.1, height: 1.9, centre: CENTRE, radius: 0.6,
  pal: ["#7fd6ff", "#e9fbff", "#2f78c4", "#c4f5ff"],
  feel: { k: 320, c: 13, stride: 8, lean: 0.07, waddle: 0.18, bounce: 0.6 },
  hand: L.hand, bones: L.bones,
  parts: [
    { name: "body", pal: 0, gloss: 1, ground: true, cell: 0.032, shape: gem },
    { name: "crown", pal: 3, gloss: 1, glow: 0.35, cell: 0.026, shape: crown },
    { name: "shards", pal: 3, gloss: 1, glow: 0.25, cell: 0.028, shape: shards },
    { name: "brows", pal: 2, gloss: 1, cell: 0.022, shape: brows([0.19, 1.0, 0.5], { up: 0.11, len: 0.16 }) },
    ...L.parts,
  ],
  paint: [ // frost lines and a cold glow inside
    { on: "body", ground: true, pal: 1, glow: 0.5, alpha: 0.85, mirror: false, front: false, glsl: "min(abs(q.x-q.y*.5-.05)/.025+step(q.y,.4)*9.+step(.82,q.y)*9.,abs(q.x+q.y*.6+.05)/.02+step(q.y,.4)*9.+step(.8,q.y)*9.)" },
    { on: "body", ground: true, color: "#2a5fae", alpha: 0.5, soft: 0.5, front: false, mirror: false, glsl: "(q.y-.32)/.36" },
  ],
  eyes: { at: [0.19, 1.0, 0.5], size: [0.13, 0.08, 0.07], turn: [-6, 16, 0], white: "#eaffff", glow: 1, pupil: "#0a7ad6", pupilSize: 0.36, lidPal: 2, lids: 0.22, slant: 0.9 },
  mouth: { on: ["body"], at: [0.03, 0.7], width: 0.24, smile: -0.05, open: 0.2, rest: 0.5, teeth: 1, tooth: 0.07, inside: "#0b2a5a", minZ: 0.2 },
  quirk: "stomp", ko: "roll",
  bio: ["GUARDS: the frozen islands", "HITS: like a blizzard", "WEAK SPOT: a hot drink"],
  sounds: { shot: "chime", hit: "ring", land: "clink", ko: "ring" },
  tellMark: "gem",
};
