import { ball, blend, box, egg, join, limb, ring } from "../sdf.js";
import { limbs } from "../limbs.js";
import { corona, spike } from "../champions/kit.js";

// LIGHTS OUT! Eclipse, King of the Golden Palace: the boss of chapter 7 (the ten-chapter story plan). An elegant golden sun
// with a dark moon for a face and a cold, kind smile: he knows what the Royals locked in, and he is ashamed. His face lies
// (the glow before a shot shows when no shot comes), his crown does not: it tips before every real one (TRICKS "lie",
// tower/bossTricks.js). A Royal, so he has Ray's rig, hit box and moves (base "ray"). The id "eclipse" is the champion's.
const CENTRE = [0, 0.94, 0], R = 0.54;
const L = limbs({ hip: [0.2, 0.44], shoulder: [0.42, 0.8, 0.1], hand: [0.8, 0.68, 0.24], thick: 0.92 });
const collar = corona([0, 0.9, -0.12], 16, 0.46, 0.86, 0.085, { alt: 0.7 }); // the fine golden rays behind him
const robe = blend(0.05, egg([0, 0.5, -0.02], [0.44, 0.2, 0.4]), ring([0, 0.46, 0], 0.42, 0.05));
const crown = blend(0.02, ring([0, 1.44, 0], 0.27, 0.05), box([0, 1.47, 0.02], [0.24, 0.05, 0.2], 0.05),
  ...[-0.24, -0.12, 0, 0.12, 0.24].map((x, i) => spike([x, 1.48, 0.1], [x * 1.3, 1.48 + [0.24, 0.3, 0.42, 0.3, 0.24][i], 0.08], 0.06)));
const stones = join(...[-0.24, -0.12, 0, 0.12, 0.24].map((x, i) => ball([x * 1.3, 1.5 + [0.24, 0.3, 0.42, 0.3, 0.24][i], 0.08], 0.042)), ball([0, 1.47, 0.26], 0.06));

export default {
  id: "eclking", base: "ray", form: 4, name: "Eclipse", kind: "BOSS", foeName: "ECLIPSE", kin: "shiny", size: 1.36, top: 1.98, height: 1.9, centre: CENTRE, radius: R, yaw: [0.42, 0.5],
  pal: ["#d99a1c", "#ffe08a", "#7a1f3a", "#fff3c4"],
  feel: { k: 280, c: 10, stride: 9, lean: 0.08, waddle: 0.05, bounce: 0.7, twirl: false },
  hand: L.hand,
  bones: { ...L.bones, collar: { pivot: CENTRE, tip: [0, CENTRE[1], 0.5] }, crown: { pivot: [0.2, 1.42, 0], tip: [0, 1.9, 0], k: 260, c: 14, loose: 0.15 } },
  parts: [
    { name: "body", pal: 0, gloss: 1, glow: 0.1, ground: true, shape: ball(CENTRE, R) },
    { name: "collar", pal: 1, gloss: 0.9, glow: 0.25, cell: 0.028, bone: "collar", weight: () => 1, shape: collar },
    { name: "robe", pal: 2, gloss: 0.5, cell: 0.036, shape: robe },
    { name: "crown", pal: 1, gloss: 1, glow: 0.6, cell: 0.024, bone: "crown", weight: () => 1, shape: crown },
    { name: "stones", color: "#ff5a7a", gloss: 1, glow: 1, cell: 0.02, bone: "crown", weight: () => 1, shape: stones },
    { name: "chain", pal: 3, gloss: 1, glow: 0.3, cell: 0.024, shape: limb([-0.22, 0.6, 0.46], [0.22, 0.6, 0.46], 0.03) },
    ...L.parts,
  ],
  paint: [
    { on: "body", color: "#120c26", gloss: 0.9, mirror: false, glsl: "length((q.xy-vec2(.03,.98)))/.4" }, // the moon before the sun
    { on: "body", pal: 3, glow: 1, mirror: false, glsl: "abs(length((q.xy-vec2(.03,.98)))/.4-1.)/.045" }, // and the thin ring of light it leaves
  ],
  eyes: { at: [0.17, 1.05, 0.5], size: [0.12, 0.075, 0.06], turn: [-6, 16, 0], white: "#ffe9b8", glow: 1, pupil: "#2a1030", pupilSize: 0.36, lid: "#120c26", lids: 0.3, slant: 0.35 },
  mouth: { on: ["body"], at: [0.02, 0.83], width: 0.2, smile: 0.08, open: 0.05, rest: 0.1, ink: "#ffe9b8", inside: "#3a1230", minZ: 0.2 },
  pose({ B, s, act, dt, run, tip }) { // the collar turns slowly like a clock; the crown tips before a real shot
    s.turn = (s.turn ?? 0) + dt * (0.12 + run * 0.4 + (act === "win" ? 2 : 0)) * (act === "out" ? 0 : 1);
    B.collar.toRot = [0, 0, -(s.turn % ((Math.PI * 2) / 8))];
    B.collar.rot = [...B.collar.toRot];
    const off = act === "out" ? 1 : act === "hit" ? 0.5 : 0;
    B.crown.toRot = [0, 0, -0.62 * tip - 0.8 * off];
    B.crown.toMove = [0.1 * tip, 0.05 * tip + 0.18 * off, 0.02 * tip];
    B.crown.toScale = 1 + 0.18 * tip;
  },
  quirk: "yawn", ko: "roll",
  bio: ["RULES: the Golden Palace", "SAYS: leave it shut. Please", "HIDES: what the Royals did"],
  sounds: { shot: "chime", hit: "ring", land: "tap", ko: "ring" },
  tellMark: "ember",
  haunt: { tint: "#ffe9b8", smile: 0.09, size: 2, crown: ["crown", "stones"], says: "A COLD SMILE. WATCH THE CROWN, NOT THE FACE" },
  earn: { kind: "free" },
};
