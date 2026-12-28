import { ball, blend, tube } from "../sdf.js";
import { limbs } from "../limbs.js";

// LIGHTS OUT! Zip, form 1 (Baby): the rival of chapter 5, Thunder Arcade, who joins when Crash is beaten (the ten-chapter
// story plan). A Bolt: a small comet that cannot stand still, with one short flame of a tail and a yellow bolt on his front.
// Every morning the top score of the arcade reads DOT, and he wants to beat Dot in person. In the dark: his own spark, two
// quick streaks over his eyes. Same rig, size and hit box as today's Zip.
const CENTRE = [0, 0.76, 0.06], R = 0.48;
const L = limbs({ hip: [0.19, 0.34], shoulder: [0.4, 0.72, 0.12], hand: [0.7, 0.6, 0.2], thick: 0.86 });
const tail = blend(0.1,
  tube([[0, 0.98, -0.1, 0.36], [0, 1.24, -0.42, 0.22], [0, 1.5, -0.62, 0.1], [0, 1.72, -0.66, 0.02]]),
  tube([[0.06, 0.76, -0.18, 0.28], [0.1, 0.9, -0.6, 0.13], [0.12, 1.08, -0.86, 0.02]]));
const streaks = blend(0.02,
  tube([[0.1, 1.2, 0.36, 0.02], [0.2, 1.24, 0.32, 0.034], [0.34, 1.2, 0.2, 0.012]], 0.02, 8),
  tube([[-0.1, 1.2, 0.36, 0.02], [-0.2, 1.24, 0.32, 0.034], [-0.34, 1.2, 0.2, 0.012]], 0.02, 8));

export default {
  id: "zip1", base: "zip", name: "Zip", kind: "BABY", kin: "shiny", size: 1.06, top: 1.74, height: 1.9, centre: CENTRE, radius: R, yaw: [0.6, 0.8],
  pal: ["#25b8f0", "#ffe14a", "#127fb8", "#a8efff"],
  feel: { k: 260, c: 7.5, stride: 14, lean: 0.3, waddle: 0.06, bounce: 1.15, twirl: false },
  hand: L.hand,
  bones: { ...L.bones, tail: { pivot: [0, 0.98, -0.1], tip: [0, 1.6, -0.66], k: 46, c: 5, loose: 0.6, curl: 1.3, sway: [0.12, 6, 0, 0] } },
  parts: [
    { name: "body", pal: 0, gloss: 0.9, ground: true, shape: ball(CENTRE, R) },
    { name: "tail", pal: 3, gloss: 0.6, glow: 0.35, cell: 0.042, bone: "tail", shape: tail },
    { name: "streaks", pal: 1, gloss: 0.5, glow: 1, cell: 0.02, shape: streaks },
    ...L.parts,
  ],
  paint: [
    { on: "tail", pal: 0, front: false, mirror: false, soft: 0.5, glsl: "length((q-vec3(0.,.86,0.))/vec3(.56))" },
    // the bolt on his tummy: two slanted bars that meet
    { on: "body", pal: 1, glow: 0.7, mirror: false, glsl: "min(max(abs(q.x+.5*(q.y-.5)-.02)/.045,abs(q.y-.53)/.08),max(abs(q.x+.5*(q.y-.42)+.02)/.045,abs(q.y-.41)/.08))" },
  ],
  eyes: { at: [0.17, 0.92, 0.45], size: [0.14, 0.16, 0.09], turn: [-10, 20, 0], lidPal: 0, lids: 0.18, slant: 0.4 },
  mouth: { on: ["body"], at: [0.05, 0.69], width: 0.16, smile: 0.08, open: 0.2, rest: 0.4, teeth: 2, minZ: 0.25 },
  pose({ B, run, s, act }) { // the tail lies flat behind a runner and a winner, and streams up behind a fall
    B.tail.toRot = [-0.35 * Math.max(run, act === "win" ? 1 : 0) - Math.max(-0.7, Math.min(0.9, -s.vy * 0.06)), 0, 0];
  },
  quirk: "spin", ko: "roll",
  bio: ["LIKES: races", "SAYS: who is DOT?", "ALWAYS: too early"],
  sounds: { shot: "scratch", hit: "fizz", land: "click", ko: "puff" },
  tellMark: "spark",
  haunt: { tint: "#7fe6ff", says: "TWO QUICK STREAKS OF LIGHT" },
  earn: { kind: "free" },
};
