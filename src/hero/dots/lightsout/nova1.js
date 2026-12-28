import { blade, egg, join } from "../sdf.js";

// LIGHTS OUT! Nova, form 1 (Baby): a small round star who came down to see who was making all that noise. She kept a stage
// ready in the Fractured Worlds for a crowd that never came back. Nova's rig, hit box and moves.
const C = [0, 0.74], OUT = 0.84, IN = 0.54;
const point = (deg, r) => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r];
const outline = Array.from({ length: 5 }, (_, i) => [point(90 + i * 72, OUT), point(126 + i * 72, IN)]).flat();
const star = blade(outline, 0.4, 0.2, [C[0], C[1], 0]); // plump, with blunt points
const at = (deg, r) => { const [x, y] = point(deg, r); return [x, C[1] + y, 0]; };
const arm = (s) => ({ pivot: at(s > 0 ? 18 : 162, 0.4), tip: at(s > 0 ? 18 : 162, 0.82), stiff: 0.9, limb: true });
const leg = (s) => ({ pivot: at(s > 0 ? -54 : 234, 0.34), tip: at(s > 0 ? -54 : 234, 0.82), stiff: 0.8, limb: true });
const pick = (x, y) => { // the point a place belongs to
  const a = (Math.atan2(y - C[1], x) * 180) / Math.PI;
  return ["armL", "top", "armR", "legR", "legL"][Math.floor((((a + 18 + 360) % 360)) / 72) % 5];
};

export default {
  id: "nova1", base: "nova", form: 1, name: "Nova", kind: "BABY", foeName: "NOVA", kin: "shiny", size: 1.02, top: 1.58, height: 1.9, centre: [0, C[1], 0], radius: 0.5, yaw: [0.42, 0.5],
  pal: ["#ffe36b", "#fff6b0", "#ffb03a"],
  feel: { k: 190, c: 6.5, lean: 0.12, waddle: 0.2, bounce: 1.3 },
  hand: at(18, 0.8),
  bones: { armL: arm(1), armR: arm(-1), legL: leg(1), legR: leg(-1), top: { pivot: at(90, 0.4), tip: at(90, 0.84), k: 70, c: 4, loose: 0.8 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.8, glow: 0.12, ground: true, cell: 0.036, bone: pick, shape: star },
    { name: "feet", pal: 2, gloss: 0.7, bone: (x) => (x > 0 ? "legL" : "legR"), weight: () => 1, shape: join(...[1, -1].map((s) => egg([s * 0.48, 0.07, 0.06], [0.15, 0.085, 0.2]))) },
  ],
  paint: [
    { on: "body", ground: true, pal: 1, glow: 0.25, mirror: false, front: false, soft: 0.25, alpha: 0.8, glsl: "2.-length((q.xy-vec2(0.,.74)))/.46" },
    { on: "body", color: "#ff8f6b", alpha: 0.75, oval: [0.32, 0.63, 0.3], size: [0.08, 0.055, 0.3] },
  ],
  eyes: { at: [0.16, 0.82, 0.32], size: [0.12, 0.15, 0.07], turn: [-4, 8, 0], lidPal: 0, lids: 0.06, slant: 0 },
  mouth: { on: ["body"], at: [0.02, 0.63], width: 0.13, smile: 0.09, open: 0.2, rest: 0.45, minZ: 0.1 },
  quirk: "spin", ko: "roll",
  bio: ["LIKES: loud clapping", "KEEPS: a stage for everyone", "ALWAYS: one more song"],
  sounds: { shot: "chime", hit: "ring", land: "clink", ko: "ring" },
  tellMark: "gem",
  haunt: { tint: "#fff2a8", says: "TWO STARRY EYES" },
  earn: { kind: "free" },
};
