import { ball, blend, ring, wavy } from "../sdf.js";
import { limbs } from "../limbs.js";
import { corona } from "../champions/kit.js";

// LIGHTS OUT! Maw, the Bottomless King: the boss of chapter 3, Bottomless Kitchen (the ten-chapter story plan). His old
// champion figure remade: a huge black fluffy shape, tiny eyes, rows of glowing teeth, and a small crown of thorns he is
// far too proud of. Gulp's uncle in spirit: rude, proud, loyal. He swallows shots and spits them back (tower/towerWorld.js
// TRICKS). A Void, so he has Gulp's rig, hit box and moves (base "gulp").
const CENTRE = [0, 0.9, 0], R = 0.62;
const L = limbs({ hip: [0.26, 0.4], shoulder: [0.52, 0.74, 0.1], hand: [0.86, 0.62, 0.22], thick: 1.25, foot: 1.2 });
const fluff = (x, y, z) => 0.05 * Math.sin(x * 13 + 1.1) * Math.sin(y * 12 + 0.2) * Math.sin(z * 14 + 2.4) + 0.02 * Math.sin(x * 31) * Math.sin(y * 29 + 1) * Math.sin(z * 33);
const crown = blend(0.03, corona([0, 1.44, -0.02], 7, 0.05, 0.42, 0.075, { alt: 0.55, start: 90, spread: 140 }), ring([0, 1.44, -0.02], 0.26, 0.05, [0, 0, 0]));

export default {
  id: "mawking", base: "gulp", form: 4, name: "Maw", kind: "BOSS", foeName: "MAW", kin: "shiny", size: 1.42, top: 1.9, height: 1.9, centre: CENTRE, radius: R, yaw: [0.5, 0.6],
  pal: ["#0d0a16", "#2a1f3d", "#191326", "#ffd23a"],
  feel: { k: 170, c: 5.5, lean: 0.1, waddle: 0.14, bounce: 0.95 },
  hand: L.hand,
  bones: { ...L.bones, crown: { pivot: [0, 1.4, 0], tip: [0, 1.75, 0], k: 70, c: 3, loose: 0.6 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.2, ground: true, shape: wavy(ball(CENTRE, R), fluff) },
    { name: "crown", color: "#c9a33a", gloss: 0.9, glow: 0.25, cell: 0.024, bone: "crown", shape: crown },
    ...L.parts,
  ],
  paint: [
    { on: "body", pal: 1, alpha: 0.5, soft: 0.6, mirror: false, glsl: "length(q.xy-vec2(0.,.5))/.32" }, // a dim belly
  ],
  eyes: { at: [0.16, 1.18, 0.52], size: [0.06, 0.06, 0.04], turn: [-12, 16, 0], white: "#ffd23a", glow: 1, pupil: "#2a0a20", pupilSize: 0.4, lidPal: 0, lids: 0.3, slant: 0.7 },
  // Row after row of glowing teeth: a mouth nearly as wide as he is.
  mouth: { on: ["body"], at: [0, 0.86], width: 0.46, smile: 0.12, open: 0.32, rest: 0.85, teeth: 1, tooth: 0.12, inside: "#05030b", tongue: "#ff3fa4", ink: "#05030b", minZ: 0.15 },
  quirk: "gulp", ko: "roll",
  bio: ["WANTS: Gulp left alone", "SAYS: that wasn't a bite", "ALWAYS: hungry for more"],
  sounds: { shot: "pop", hit: "pfft", land: "bloop", ko: "wheeze" },
  tellMark: "dot",
  haunt: { tint: "#ffd23a", smile: 0.16, wide: 1.15, size: 2.4, says: "ROW AFTER ROW OF GLOWING TEETH" },
  earn: { kind: "free" },
};
