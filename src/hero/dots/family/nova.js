import { blade, egg, join } from "../sdf.js";

// Nova: a star, and it knows it. Its points are its arms and legs.
const C = [0, 0.83], OUT = 0.98, IN = 0.5;
const point = (deg, r) => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r];
const outline = Array.from({ length: 5 }, (_, i) => [point(90 + i * 72, OUT), point(126 + i * 72, IN)]).flat();
const star = blade(outline, 0.34, 0.12, [C[0], C[1], 0]);
const at = (deg, r) => { const [x, y] = point(deg, r); return [x, C[1] + y, 0]; };
const arm = (s) => ({ pivot: at(s > 0 ? 18 : 162, 0.42), tip: at(s > 0 ? 18 : 162, 0.95), stiff: 0.9, limb: true });
const leg = (s) => ({ pivot: at(s > 0 ? -54 : 234, 0.36), tip: at(s > 0 ? -54 : 234, 0.95), stiff: 0.8, limb: true });
const pick = (x, y) => { // the point a place belongs to
  const a = (Math.atan2(y - C[1], x) * 180) / Math.PI;
  return ["armL", "top", "armR", "legR", "legL"][Math.floor((((a + 18 + 360) % 360)) / 72) % 5];
};

export default {
  id: "nova", name: "Nova", kind: "STAR", kin: "shiny", size: 1.0, top: 1.81, height: 1.9, centre: [0, C[1], 0], radius: 0.5, yaw: [0.42, 0.5],
  pal: ["#ffd91f", "#fff6b0", "#ff9d1f"],
  feel: { k: 210, c: 7, lean: 0.12, waddle: 0.18, bounce: 1.2 },
  hand: at(18, 0.93),
  bones: { armL: arm(1), armR: arm(-1), legL: leg(1), legR: leg(-1), top: { pivot: at(90, 0.42), tip: at(90, 0.98), k: 70, c: 4, loose: 0.7 } },
  parts: [
    { name: "body", pal: 0, gloss: 0.8, glow: 0.08, ground: true, cell: 0.036, bone: pick, shape: star },
    { name: "feet", pal: 2, gloss: 0.7, bone: (x) => (x > 0 ? "legL" : "legR"), weight: () => 1, shape: join(...[1, -1].map((s) => egg([s * 0.57, 0.07, 0.06], [0.15, 0.085, 0.2]))) },
  ],
  paint: [
    { on: "body", ground: true, pal: 1, glow: 0.2, mirror: false, front: false, soft: 0.25, alpha: 0.8, glsl: "2.-length((q.xy-vec2(0.,.83)))/.52" },
    { on: "body", color: "#ff8f6b", alpha: 0.75, oval: [0.33, 0.72, 0.3], size: [0.075, 0.05, 0.3] },
  ],
  eyes: { at: [0.17, 0.94, 0.3], size: [0.13, 0.165, 0.07], turn: [-4, 8, 0], lidPal: 0, lids: 0.12, slant: 0.1 },
  mouth: { on: ["body"], at: [0.02, 0.72], width: 0.17, smile: 0.1, open: 0.22, rest: 0.5, teeth: 2, minZ: 0.1 },
  quirk: "spin", ko: "roll",
  bio: ["LIKES: applause", "HIDES FROM: clouds", "HABIT: bows when nobody looks"],
  sounds: { shot: "chime", hit: "ring", land: "clink", ko: "ring" },
  tellMark: "gem",
  earn: { kind: "level", value: 15 },
};
