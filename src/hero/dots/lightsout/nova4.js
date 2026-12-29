import { ball, blade, egg, join, ring } from "../sdf.js";

// LIGHTS OUT! Nova, form 4 (Cosmic): sharing her light. A big star with a ring of six small ones round her, one for each
// world she sings to, and a comet's tail of hair. Same rig and hit box.
const C = [0, 0.86], OUT = 1.0, IN = 0.48;
const point = (deg, r) => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r];
const starOf = (out, inn) => Array.from({ length: 5 }, (_, i) => [point(90 + i * 72, out), point(126 + i * 72, inn)]).flat();
const star = blade(starOf(OUT, IN), 0.34, 0.12, [C[0], C[1], 0]);
const at = (deg, r) => { const [x, y] = point(deg, r); return [x, C[1] + y, 0]; };
const arm = (s) => ({ pivot: at(s > 0 ? 18 : 162, 0.42), tip: at(s > 0 ? 18 : 162, 0.97), stiff: 0.9, limb: true });
const leg = (s) => ({ pivot: at(s > 0 ? -54 : 234, 0.36), tip: at(s > 0 ? -54 : 234, 0.97), stiff: 0.8, limb: true });
const pick = (x, y) => {
  const a = (Math.atan2(y - C[1], x) * 180) / Math.PI;
  return ["armL", "top", "armR", "legR", "legL"][Math.floor((((a + 18 + 360) % 360)) / 72) % 5];
};
const HOOP = [0, 0.86, 0], TILT = [16, 0, 12];
const small = join(...Array.from({ length: 6 }, (_, i) => { // the six small stars ride on the ring
  const a = (i / 6) * Math.PI * 2;
  return blade(starOf(0.13, 0.065), 0.05, 0.02, [Math.cos(a) * 1.02, 0.86 + Math.cos(a) * 0.2 - Math.sin(a) * 0.26, Math.sin(a) * 0.98]);
}));

export default {
  id: "nova4", base: "nova", form: 4, name: "Nova", kind: "COSMIC", foeName: "COSMIC NOVA", kin: "shiny", size: 1.06, top: 1.88, height: 1.9, centre: [0, C[1], 0], radius: 0.5, yaw: [0.42, 0.5],
  pal: ["#ffd23f", "#fffbe0", "#ff8f4a"],
  feel: { k: 210, c: 7, lean: 0.12, waddle: 0.18, bounce: 1.2 },
  hand: at(18, 0.95),
  bones: { armL: arm(1), armR: arm(-1), legL: leg(1), legR: leg(-1), top: { pivot: at(90, 0.42), tip: at(90, 1), k: 70, c: 4, loose: 0.7 }, choir: { pivot: HOOP, tip: [0, 1.4, 0], k: 60, c: 5, loose: 0.3 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.9, glow: 0.18, ground: true, cell: 0.036, bone: pick, shape: star },
    { name: "feet", pal: 2, gloss: 0.7, bone: (x) => (x > 0 ? "legL" : "legR"), weight: () => 1, shape: join(...[1, -1].map((s) => egg([s * 0.58, 0.08, 0.06], [0.15, 0.085, 0.2]))) },
    { name: "hoop", pal: 1, gloss: 0.6, glow: 0.5, cell: 0.024, noShade: true, bone: "choir", weight: () => 1, shape: ring(HOOP, 1.0, 0.016, TILT) },
    { name: "choir", pal: 1, gloss: 0.6, glow: 1, cell: 0.02, noShade: true, bone: "choir", weight: () => 1, shape: small },
    { name: "gem", color: "#ff6fae", gloss: 1, glow: 0.8, cell: 0.02, bone: "top", weight: () => 1, shape: ball([0, 1.36, 0.27], 0.075) },
  ],
  paint: [
    { on: "body", ground: true, pal: 1, glow: 0.45, mirror: false, front: false, soft: 0.3, alpha: 0.85, glsl: "2.-length((q.xy-vec2(0.,.86)))/.5" },
    { on: "body", color: "#ff8f6b", alpha: 0.75, oval: [0.33, 0.75, 0.3], size: [0.075, 0.05, 0.3] },
  ],
  eyes: { at: [0.17, 0.97, 0.3], size: [0.13, 0.17, 0.07], turn: [-4, 8, 0], lidPal: 0, lids: 0.1, slant: 0 },
  mouth: { on: ["body"], at: [0.02, 0.75], width: 0.18, smile: 0.11, open: 0.24, rest: 0.55, teeth: 2, minZ: 0.1 },
  pose({ B, t, s }) { // the choir sways with her song, and jumps with each shot
    B.choir.toRot = [0.1 * Math.sin(t * 1.3), 0, 0.12 * Math.sin(t * 0.9)];
    B.choir.toScale = 1 + 0.03 * Math.sin(t * 4) + s.kick * 0.12;
  },
  quirk: "spin", ko: "roll",
  bio: ["LIKES: six worlds singing", "WISHES: for a seventh voice", "ALWAYS: one more song"],
  sounds: { shot: "chime", hit: "ring", land: "clink", ko: "ring" },
  tellMark: "gem",
  haunt: { tint: "#fffbe0", says: "TWO BRIGHT EYES IN A RING OF STARS" },
  earn: { kind: "free" },
};
