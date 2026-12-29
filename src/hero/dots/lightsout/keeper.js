import { ball, blend, box, both, cut, disc, egg, join, limb, tube } from "../sdf.js";
import { limbs } from "../limbs.js";

// LIGHTS OUT! The Keeper: the boss of chapter 9, The Lost Lighthouse (the ten-chapter story plan). The last guardian, very
// old and very tired: a small lighthouse of a man, in a striped coat, with a lamp for a hat, a white beard and worried
// brows. He holds the seal shut with what light he has left, and he knows whose smile that spark has. Hoop's teacher, so he
// has Hoop's rig, hit box and moves (base "hoop"). His ring of light is the match's (tower/bossTricks.js createRing).
const CENTRE = [0, 0.86, 0];
const L = limbs({ hip: [0.2, 0.34], shoulder: [0.42, 0.8, 0.08], hand: [0.78, 0.72, 0.22], thick: 0.95 });
const coat = blend(0.12, egg([0, 0.56, 0], [0.52, 0.42, 0.46]), egg([0, 1.02, 0], [0.4, 0.42, 0.38]));
const beard = blend(0.06, egg([0, 0.86, 0.3], [0.27, 0.16, 0.14]), egg([0, 0.66, 0.36], [0.2, 0.2, 0.1]), ball([0, 0.46, 0.4], 0.07));
const brow = both(tube([[0.06, 1.24, 0.38, 0.03], [0.16, 1.27, 0.38, 0.05], [0.31, 1.18, 0.32, 0.035]], 0.03, 8));
const gallery = blend(0.02, disc([0, 1.42, 0], 0.4, 0.035, 0.02), disc([0, 1.74, 0], 0.3, 0.03, 0.02)); // the gallery and the roof of the lamp he wears
const bars = join(...[0, 60, 120, 180, 240, 300].map((d) => { const a = (d * Math.PI) / 180, x = Math.cos(a) * 0.25, z = Math.sin(a) * 0.25; return limb([x, 1.42, z], [x, 1.74, z], 0.02); }));
const roof = blend(0.03, cut(ball([0, 1.7, 0], 0.27), box([0, 1.45, 0], [0.5, 0.27, 0.5], 0.01), 0.02), ball([0, 1.99, 0], 0.05));

export default {
  id: "keeper", base: "hoop", form: 4, name: "Keeper", kind: "BOSS", foeName: "THE KEEPER", kin: "champion", size: 1.4, top: 2.04, height: 1.9, centre: CENTRE, radius: 0.52, yaw: [0.4, 0.5],
  pal: ["#f0e9da", "#b8433a", "#3a3f58", "#ffd98a"],
  feel: { k: 240, c: 12, stride: 7, lean: 0.05, waddle: 0.18, bounce: 0.5, twirl: false },
  hand: L.hand,
  bones: { ...L.bones, lamp: { pivot: [0, 1.4, 0], tip: [0, 2, 0], k: 120, c: 6, loose: 0.3 }, beard: { pivot: [0, 0.96, 0.3], tip: [0, 0.44, 0.42], k: 50, c: 4, loose: 0.7 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.3, ground: true, cell: 0.036, shape: coat },
    { name: "beard", color: "#ffffff", gloss: 0.1, glow: 0.06, cell: 0.03, bone: "beard", shape: beard },
    { name: "brow", color: "#ffffff", gloss: 0.1, glow: 0.06, cell: 0.022, shape: brow },
    { name: "gallery", pal: 2, gloss: 0.8, cell: 0.026, bone: "lamp", weight: () => 1, shape: gallery },
    { name: "bars", pal: 2, gloss: 0.8, cell: 0.018, bone: "lamp", weight: () => 1, shape: bars },
    { name: "flame", pal: 3, gloss: 0.6, glow: 1, cell: 0.024, noShade: true, bone: "lamp", weight: () => 1, shape: egg([0, 1.56, 0], [0.13, 0.12, 0.13]) },
    { name: "roof", pal: 1, gloss: 0.7, cell: 0.028, bone: "lamp", weight: () => 1, shape: roof },
    ...L.parts,
  ],
  paint: [
    { on: "body", ground: true, pal: 1, front: false, mirror: false, glsl: "min(abs(q.y-.62-q.x*.12)/.075,abs(q.y-.32-q.x*.12)/.075)" }, // the stripes of a lighthouse
    { on: "body", color: "#e8b99a", mirror: false, glsl: "length((q.xy-vec2(0.,1.1))*vec2(1.,1.25))/.3" }, // his face
    { on: "body", color: "#e0806a", alpha: 0.7, soft: 0.4, mirror: true, glsl: "length(q.xy-vec2(.2,1.0))/.06" },
  ],
  eyes: { at: [0.13, 1.12, 0.33], size: [0.085, 0.1, 0.06], turn: [-8, 14, 0], white: "#fff6e0", glow: 0.4, pupilSize: 0.5, lid: "#e8b99a", lids: 0.34, slant: -0.5 },
  mouth: { on: ["body"], at: [0, 0.96], width: 0.06, smile: -0.02, open: 0.06, rest: 0.1, minZ: 0.2 },
  pose({ B, t, s, act }) { // he is tired: the lamp on his head nods, and sinks when he is hit
    B.lamp.toRot = [0.05 * Math.sin(t * 1.1), 0, 0.05 * Math.sin(t * 0.8) + (act === "out" ? 0.5 : 0)];
    B.lamp.toMove = [0, act === "hit" ? -0.06 : 0.02 * s.kick, 0];
  },
  quirk: "yawn", ko: "roll",
  bio: ["HOLDS: the seal, with his last light", "SAYS: ask him his name", "HOPES: that he is wrong"],
  sounds: { shot: "chime", hit: "donk", land: "thud", ko: "wilt" },
  tellMark: "ember",
  haunt: { tint: "#ffd98a", smile: 0.03, size: 2, says: "TWO WORRIED EYES UNDER WHITE BROWS" },
  earn: { kind: "free" },
};
