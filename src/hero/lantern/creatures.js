import { KIN } from "../../theme/tokens.js";

// Lantern Folk creature defs in the template schema (DDC 6.7). Starters: Taper, Bonkle, Lug, Fizz
// (DDC 2.1, 6.1 to 6.4). Then the factory four: Tuft, Lumbit (id dottle), Poff, Glint (DDC 6.5).
// Geometry came from the options page (which now draws these defs), with
// a role on every part (DDC 2.3) and Bonkle in place of Bulb.
//
// Local space: feet at the origin, y up, +x forward (the rig mirrors with scale.x = facing), +z toward
// the camera. 21 px per unit at match size: the hit box 1.1 x 1.9 u is 23 x 40 px.
// Part: { id, g: group (default "body"), role, prim, d: dims, p, r, sc, c: colour key }
//   flat: true = cut faces; cs: [colour key, ...] then gives each cut face its own colour, in turn.
//   prims: sphere [r], capsule [r, len], box [w,h,d], rbox [w,h,d,radius], cyl [rTop,rBot,h,seg],
//          cone [r,h,seg], torus [R,tube,radSeg,tubSeg,arc], shape (pts: outline in x, y; depth in z).
//   Colour keys that start with "light" are unlit glow parts; every `face` part glows too.
// Group: { pivot, parent, role (for its rim), hull, sway, transparent, ownMat }
// Chain: { group, strands: [{ at, offs }], r: [first, last] or list, c or cs, grav, light, shape }
//   Chains are always role `trailing`. One InstancedMesh per chain. Shapes: round beads, "ring" or "cut".
// Feet: two steps of one shape, sphere { r, sc } or { box }. `legs: [x, ...]` puts one leg of each step at every x.
// The kin tint (`colors.tint`) is the one colour over chroma 15 that a creature adds (DDC 2.1).

const PI = Math.PI;

// Floating hands, the front one at the shared muzzle side (CD r5). Role soft: outside the body zone.
const hands = (c) => [
  { id: "handF", g: "hands", role: "soft", prim: "sphere", d: [0.095], p: [0.62, 1.12, 0.32], c },
  { id: "handB", g: "hands", role: "soft", prim: "sphere", d: [0.085], p: [0.5, 1.02, -0.3], c },
];
const HANDS_GROUP = { pivot: [0.56, 1.07, 0], role: "soft" };
const FACE_STATES = { squint: 0.5, wide: 1.3 };

function deepFreeze(o) {
  if (o && typeof o === "object" && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

// Taper: Wick kin, class A tall wedge, flame on top, Drift. The flame is light only (no solid), so it
// keeps the soft limits (6 px wide, top at 50 px); the wick is its solid signature part.
const taper = {
  id: "taper", name: "Taper", kin: "wick", bodyClass: "A", signatureSide: "top", pers: "drift", trait: "stubby",
  colors: { body: "#f4f1e2", holder: "#e8d79c", wick: "#8a8272", tint: KIN.wick, light: KIN.wick, lightCore: "#fffdf2" },
  groups: {
    body: { hull: true },
    flame: { pivot: [0, 1.92, 0], role: "soft", sway: 0.5, transparent: 0.82 },
    ring: { role: "soft", hull: true },
    hands: HANDS_GROUP,
  },
  parts: [
    { id: "base", role: "body", prim: "cyl", d: [0.44, 0.39, 0.1, 24], p: [0, 0.13, 0], c: "holder" },
    { id: "rim", role: "body", prim: "torus", d: [0.43, 0.05, 6, 28], p: [0, 0.19, 0], r: [PI / 2, 0, 0], c: "holder" },
    { id: "fingerRing", g: "ring", role: "soft", prim: "torus", d: [0.12, 0.04, 6, 14], p: [-0.52, 0.16, 0], c: "holder" },
    { id: "socket", role: "body", prim: "cyl", d: [0.28, 0.3, 0.14, 20], p: [0, 0.27, 0], c: "holder" },
    { id: "stick", role: "body", prim: "cyl", d: [0.2, 0.26, 1.56, 20], p: [0, 1.12, 0], c: "body" },
    { id: "top", role: "body", prim: "sphere", d: [0.2], sc: [1, 0.4, 1], p: [0, 1.9, 0], c: "body" },
    { id: "wick", role: "signature", prim: "cyl", d: [0.025, 0.025, 0.1, 6], p: [0, 1.96, 0], c: "wick" },
    { id: "eyeB", role: "face", prim: "sphere", d: [0.1], sc: [1, 1.1, 0.45], p: [-0.06, 1.26, 0.225], c: "lightCore" },
    { id: "eyeF", role: "face", prim: "sphere", d: [0.1], sc: [1, 1.1, 0.45], p: [0.17, 1.26, 0.15], c: "lightCore" },
    { id: "flameBulb", g: "flame", role: "soft", prim: "sphere", d: [0.13], sc: [1, 1.15, 1], p: [0, 2.07, 0], c: "light" },
    { id: "flameTip", g: "flame", role: "soft", prim: "cone", d: [0.128, 0.26, 16], p: [0, 2.2, 0], c: "light" },
    { id: "flameCore", g: "flame", role: "soft", prim: "sphere", d: [0.065], sc: [1, 1.4, 1], p: [0, 2.06, 0.06], c: "lightCore" },
    { id: "flame2", g: "flame", role: "soft", prim: "sphere", d: [0.07], sc: [1, 1.6, 1], p: [-0.14, 2.02, 0], c: "light" },
    ...hands("holder"),
  ],
  chains: [{ group: "flame", strands: [{ at: [0, 2.26, 0], offs: [[0, 0.03, 0], [0, 0.03, 0], [0, 0.025, 0]] }],
    r: [0.045, 0.022], c: "tint", light: true, grav: -3 }],
  feet: { r: 0.1, sep: 0.2, c: "holder", sc: [1, 0.55, 1.4] },
  face: [0.05, 1.26, 0.25],
  faceStates: FACE_STATES,
  anchors: { cap: [-0.22, 1.62, 20] },
  win: "stretchCurl", ko: "emberFall", quirk: "flameSneeze",
  sounds: { shot: "puff", hit: "gutter", land: "tap", ko: "hiss" },
  tellMark: "ember",
  bio: ["LIKES: still air", "HIDES FROM: open windows", "HABIT: leans away from every draft"],
  earn: { kind: "road", value: 40 },
  glowUp: { tint: "#fff0cc", extra: ["flame2"] },
  originality: [
    ["Litwick (Pokemon)", "thin taper in a ring holder, not a stubby wax body", "warm flame, not violet", "two dots below the flame, no eye on the wax, no drip"],
    ["Candlemon (Digimon)", "no arms or face on the wax", "no eyes in the flame", "ring holder and finger ring"],
    ["Lumiere (Disney)", "one taper, not three arms", "no human face or body", "holder on the floor"],
  ],
};

// Bonkle (was Bulb): Filament kin, class B round ball, screw cap on top, Boing.
const bonkle = {
  id: "bonkle", name: "Bonkle", kin: "filament", bodyClass: "B", signatureSide: "top", pers: "boing", trait: "pads",
  colors: { body: "#eff7dc", cap: "#e6d9a2", tip: "#9a947f", cord: "#ddd3a8", tint: KIN.filament, light: "#fff7d6", lightCore: "#fff7d6" },
  groups: { body: { hull: true }, gloss: {}, hands: HANDS_GROUP },
  parts: [
    { id: "glass", role: "body", prim: "sphere", d: [0.6], p: [0, 0.76, 0], c: "body" },
    { id: "neck", role: "body", prim: "cyl", d: [0.25, 0.36, 0.22, 20], p: [0, 1.4, 0], c: "body" },
    { id: "shine", g: "gloss", role: "body", prim: "sphere", d: [0.09], sc: [1, 1.6, 0.4], p: [-0.3, 0.98, 0.47], c: "tint" },
    { id: "cap", role: "signature", prim: "cyl", d: [0.25, 0.25, 0.3, 18], p: [0, 1.63, 0], c: "cap" },
    { id: "thread1", role: "signature", prim: "torus", d: [0.255, 0.035, 6, 20], p: [0, 1.54, 0], r: [PI / 2, 0, 0], c: "cap" },
    { id: "thread2", role: "signature", prim: "torus", d: [0.255, 0.035, 6, 20], p: [0, 1.64, 0], r: [PI / 2, 0, 0], c: "cap" },
    { id: "thread3", role: "signature", prim: "torus", d: [0.255, 0.035, 6, 20], p: [0, 1.74, 0], r: [PI / 2, 0, 0], c: "cap" },
    { id: "tip", role: "signature", prim: "sphere", d: [0.09], p: [0, 1.82, 0], c: "tip" },
    { id: "ring", role: "face", prim: "torus", d: [0.19, 0.05, 8, 26], p: [0.04, 1.04, 0.6], c: "lightCore" },
    { id: "filament2", role: "face", prim: "torus", d: [0.11, 0.035, 6, 20], p: [0.04, 1.04, 0.61], c: "lightCore" },
    ...hands("cap"),
  ],
  chains: [{ group: "body", strands: [{ at: [-0.12, 1.8, 0], offs: [[-0.1, 0.02, 0], [-0.1, -0.03, 0], [-0.09, -0.07, 0], [-0.06, -0.08, 0]] }],
    r: [0.035, 0.035, 0.035, 0.08], cs: ["cord", "cord", "cord", "tint"], grav: 4 }],
  feet: { r: 0.12, sep: 0.22, c: "cap", sc: [1, 0.9, 1.3] },
  face: [0.04, 1.04, 0.62],
  faceStates: FACE_STATES,
  anchors: { cap: [-0.42, 1.22, 25] },
  win: "lightShow", ko: "dizzySpin", quirk: "tapGlass",
  sounds: { shot: "tink", hit: "buzz", land: "bong", ko: "buzz" },
  tellMark: "ring",
  bio: ["LIKES: thunderstorms", "HIDES FROM: dusters", "HABIT: hums when it thinks"],
  earn: { kind: "free" },
  glowUp: { tint: "#fff6c0", extra: ["filament2"] },
  originality: [
    ["Lanturn (Pokemon)", "the bulb is the whole body, not a lure on a fish", "lemon glass, not blue", "ring face, no eyes or mouth"],
    ["Luxo Jr. (Pixar)", "no lamp arm or shade", "round glass body", "hopping pads"],
    ["Rotom (Pokemon)", "no electric spirit shape or orange body", "a solid glass bulb with a screw cap", "no eyes"],
  ],
};

// Lug: Oil kin, class C wide block, swinging handle on top, Slab. The window slot on the door is the face.
// The peach tint is on the glass frame round the slot (it shows with the door shut) and on the glass
// behind the door (it shows when the door opens).
const lug = {
  id: "lug", name: "Lug", kin: "oil", bodyClass: "C", signatureSide: "top", pers: "slab", trait: "blockLegs",
  colors: { body: "#dee9fb", frame: "#f6f1de", trim: "#c9d3e6", link: "#d3dcea", tint: KIN.oil, light: "#fff3c8", lightCore: "#fff9e6" },
  groups: {
    body: { hull: true },
    inlay: {},
    door: { pivot: [-0.31, 0.74, 0.34] },
    hands: HANDS_GROUP,
  },
  parts: [
    { id: "box", role: "body", prim: "rbox", d: [1.1, 1.12, 0.62, 0.06], p: [0, 0.7, 0], c: "body" },
    { id: "foot", role: "body", prim: "box", d: [1.2, 0.12, 0.7], p: [0, 0.1, 0], c: "trim" },
    { id: "lid", role: "body", prim: "box", d: [1.2, 0.1, 0.7], p: [0, 1.3, 0], c: "trim" },
    { id: "roof", role: "signature", prim: "cone", d: [0.68, 0.3, 4], r: [0, PI / 4, 0], p: [0, 1.5, 0], c: "trim" },
    { id: "knob", g: "inlay", role: "signature", prim: "sphere", d: [0.07], p: [0, 1.67, 0], c: "trim" },
    { id: "postFF", g: "inlay", role: "body", prim: "box", d: [0.1, 1.12, 0.1], p: [0.495, 0.7, 0.29], c: "trim" },
    { id: "postBF", g: "inlay", role: "body", prim: "box", d: [0.1, 1.12, 0.1], p: [-0.495, 0.7, 0.29], c: "trim" },
    { id: "postFB", g: "inlay", role: "body", prim: "box", d: [0.1, 1.12, 0.1], p: [0.495, 0.7, -0.29], c: "trim" },
    { id: "postBB", g: "inlay", role: "body", prim: "box", d: [0.1, 1.12, 0.1], p: [-0.495, 0.7, -0.29], c: "trim" },
    { id: "glass", g: "inlay", role: "body", prim: "box", d: [0.56, 0.86, 0.02], p: [0, 0.74, 0.315], c: "tint" },
    { id: "door", g: "door", role: "body", prim: "box", d: [0.62, 0.96, 0.04], p: [0, 0.74, 0.34], c: "frame" },
    { id: "slotFrame", g: "door", role: "body", prim: "box", d: [0.32, 0.56, 0.016], p: [0, 1.02, 0.36], c: "tint" },
    { id: "slot", g: "door", role: "face", prim: "box", d: [0.22, 0.46, 0.02], p: [0, 1.02, 0.368], c: "lightCore" },
    { id: "kick", g: "door", role: "body", prim: "box", d: [0.52, 0.05, 0.02], p: [0, 0.52, 0.365], c: "trim" },
    { id: "latch", g: "door", role: "body", prim: "sphere", d: [0.04], p: [0.23, 0.68, 0.37], c: "trim" },
    { id: "doorLit", g: "door", role: "face", prim: "box", d: [0.36, 0.03, 0.02], p: [0, 0.72, 0.368], c: "light" },
    ...hands("trim"),
  ],
  chains: [{ group: "body", strands: [{ at: [0, 1.68, 0], offs: [[0, 0.1, 0], [0, 0.1, 0], [0, 0.18, 0]] }],
    r: [0.055, 0.055, 0.16], shape: "ring", cs: ["link", "link", "tint"] }],
  feet: { box: [0.24, 0.1, 0.3], sep: 0.34, c: "trim" },
  face: [0, 1.02, 0.38],
  faceStates: FACE_STATES,
  anchors: { cap: [-0.4, 1.45, 15] },
  win: "thud", ko: "hideInside", quirk: "doorYawn",
  sounds: { shot: "clank", hit: "donk", land: "thud", ko: "creak" },
  tellMark: "soot",
  bio: ["LIKES: rainy nights", "HIDES FROM: wind", "HABIT: rattles when nervous"],
  earn: { kind: "free" },
  glowUp: { tint: "#fff2ec", extra: ["doorLit"] },
  originality: [
    ["Lampent (Pokemon)", "pale iron block, not a black round lantern", "window slot face", "no arms, no violet flame"],
    ["Pumpkaboo (Pokemon)", "no pumpkin, no cut face", "metal frame and door", "handle on top"],
    ["Chochin-obake (folklore)", "iron, not paper", "no single eye, no tongue", "no torn mouth"],
  ],
};

// Fizz: Strike kin, class D small body with a tall signature (the match head), Snap. Two sparks are the face.
const fizz = {
  id: "fizz", name: "Fizz", kin: "strike", bodyClass: "D", signatureSide: "top", pers: "snap", trait: "tinyLegs",
  colors: { body: "#f4e7cc", head: "#f1e0a4", char: "#968a7c", tint: KIN.strike, light: "#fff8dc", lightCore: "#fff8dc" },
  groups: {
    body: { hull: true },
    head: { pivot: [0, 1.0, 0], role: "signature", hull: true, ownMat: true },
    sparks: { parent: "head", pivot: [0, 2.0, 0], role: "soft", sway: 0.4 },
    hands: HANDS_GROUP,
  },
  parts: [
    { id: "legStick", role: "body", prim: "capsule", d: [0.085, 0.6], r: [0, 0, 0.07], p: [0.02, 0.4, 0], c: "body" },
    { id: "neckStick", role: "body", prim: "capsule", d: [0.085, 0.36], r: [0, 0, -0.12], p: [0.0, 0.86, 0], c: "body" },
    { id: "head", g: "head", role: "signature", prim: "sphere", d: [0.43], sc: [1, 1.05, 0.95], p: [0, 1.56, 0], c: "head" },
    { id: "chin", g: "head", role: "signature", prim: "cone", d: [0.4, 0.5, 18], r: [PI, 0, 0], sc: [1, 1, 0.95], p: [0, 1.25, 0], c: "head" },
    { id: "char", g: "head", role: "signature", prim: "sphere", d: [0.44], sc: [1.0, 0.45, 0.97], p: [0, 1.83, 0], c: "char" },
    { id: "sparkB", g: "head", role: "face", prim: "sphere", d: [0.06], p: [-0.08, 1.28, 0.4], c: "lightCore" },
    { id: "sparkB1", g: "head", role: "face", prim: "box", d: [0.2, 0.045, 0.02], p: [-0.08, 1.28, 0.39], r: [0, 0, PI / 4], c: "lightCore" },
    { id: "sparkB2", g: "head", role: "face", prim: "box", d: [0.2, 0.045, 0.02], p: [-0.08, 1.28, 0.39], r: [0, 0, -PI / 4], c: "lightCore" },
    { id: "sparkF", g: "head", role: "face", prim: "sphere", d: [0.06], p: [0.2, 1.28, 0.35], c: "lightCore" },
    { id: "sparkF1", g: "head", role: "face", prim: "box", d: [0.2, 0.045, 0.02], p: [0.2, 1.28, 0.34], r: [0, 0, PI / 4], c: "lightCore" },
    { id: "sparkF2", g: "head", role: "face", prim: "box", d: [0.2, 0.045, 0.02], p: [0.2, 1.28, 0.34], r: [0, 0, -PI / 4], c: "lightCore" },
    { id: "ember1", g: "sparks", role: "soft", prim: "sphere", d: [0.04], p: [0.3, 2.08, 0.1], c: "light" },
    { id: "ember2", g: "sparks", role: "soft", prim: "sphere", d: [0.03], p: [-0.2, 2.16, 0.05], c: "light" },
    { id: "ember3", g: "sparks", role: "soft", prim: "sphere", d: [0.035], p: [0.1, 2.24, -0.05], c: "light" },
    { id: "spark3", g: "head", role: "face", prim: "sphere", d: [0.05], p: [0.06, 1.18, 0.4], c: "lightCore" },
    ...hands("body"),
  ],
  chains: [{ group: "head", strands: [{ at: [-0.3, 1.95, 0], offs: [[-0.07, 0.05, 0], [-0.07, 0.04, 0], [-0.06, 0.02, 0], [-0.05, 0, 0]] }],
    r: [0.06, 0.026], c: "tint", light: true, grav: -2 }],
  feet: { r: 0.1, sep: 0.16, c: "body", sc: [1, 0.6, 1.4] },
  face: [0.06, 1.28, 0.42],
  faceStates: FACE_STATES,
  anchors: { cap: [-0.12, 0.98, 0] }, // a collar at the head joint, back side; never on the head
  win: "highFive", ko: "smokeSulk", quirk: "doubleHop",
  sounds: { shot: "scratch", hit: "fizz", land: "click", ko: "puff" },
  tellMark: "spark",
  bio: ["LIKES: birthday cakes", "HIDES FROM: puddles", "HABIT: never sits still"],
  earn: { kind: "firstWin" },
  glowUp: { tint: "#fff4c8", extra: ["spark3"] },
  originality: [
    ["Match (Battle for Dream Island) [U]", "3D stick with a big round head", "floating hands", "spark face, no drawn eyes"],
    ["Calcifer (Ghibli)", "a match, not a flame body", "gold head, charred tip", "no mouth"],
    ["matchbox mascots (generic)", "no printed logo face", "class D proportions", "spark trail"],
  ],
};

// Tuft: Moss kin, class E top-heavy, Drift. A squat glass jar with a lumpy cushion of glow moss on its rim; the moss spills
// over the back of the rim only, so the lid ring, the jar shoulders and the glass stay in sight. The three dots are in the
// moss. The crown is one group: it slips, droops and puffs up as a whole.
const tuft = {
  id: "tuft", name: "Tuft", kin: "moss", bodyClass: "E", signatureSide: "top", pers: "drift", trait: "pads",
  colors: { body: "#bee6ec", glass: "#f2fbfc", lid: "#e6e2cf", moss: "#d8ebd5", deep: "#d0ddc5", tint: KIN.moss, light: "#fbffe6", lightCore: "#fdfff0" },
  groups: {
    body: { hull: true },
    crown: { pivot: [0, 0.87, 0], role: "signature", hull: true },
    hands: HANDS_GROUP,
  },
  parts: [
    { id: "jar", role: "body", prim: "cyl", d: [0.31, 0.29, 0.56, 18], p: [0, 0.44, 0], c: "body" },
    { id: "base", role: "body", prim: "sphere", d: [0.29], sc: [1, 0.4, 1], p: [0, 0.17, 0], c: "body" },
    { id: "shoulder", role: "body", prim: "cyl", d: [0.22, 0.31, 0.1, 18], p: [0, 0.77, 0], c: "body" },
    { id: "rim", role: "body", prim: "torus", d: [0.235, 0.055, 5, 18], p: [0, 0.85, 0], r: [PI / 2, 0, 0], c: "lid" },
    { id: "shine", role: "body", prim: "box", d: [0.05, 0.36, 0.02], p: [-0.12, 0.45, 0.29], r: [0, -0.4, 0], c: "glass" },
    { id: "shine2", role: "body", prim: "box", d: [0.03, 0.16, 0.02], p: [-0.03, 0.55, 0.305], r: [0, -0.1, 0], c: "glass" },
    { id: "cushion", g: "crown", role: "signature", prim: "sphere", d: [0.36], sc: [1.35, 0.75, 1], p: [0.02, 1.17, 0], c: "moss" },
    { id: "lumpB", g: "crown", role: "signature", prim: "sphere", d: [0.26], p: [-0.42, 1.18, 0.02], c: "tint" },
    { id: "lumpF", g: "crown", role: "signature", prim: "sphere", d: [0.2], p: [0.47, 1.12, 0.04], c: "deep" },
    { id: "lumpTop", g: "crown", role: "signature", prim: "sphere", d: [0.2], p: [-0.12, 1.61, 0], c: "tint" },
    { id: "lumpTop2", g: "crown", role: "signature", prim: "sphere", d: [0.14], p: [0.2, 1.47, 0.02], c: "tint" },
    // the spill: two short strands of moss over the back of the rim (x, y, z, half length)
    ...[[-0.58, 0.92, 0.1, 0.17, "deep"], [-0.44, 0.88, 0.2, 0.12, "tint"]]
      .map(([x, y, z, h, c], i) => ({ id: `spill${i}`, g: "crown", role: "signature", prim: "sphere", d: [0.09], sc: [1, h / 0.09, 1], p: [x, y, z], c })),
    { id: "dotB", g: "crown", role: "face", prim: "sphere", d: [0.075], sc: [1, 1, 0.5], p: [-0.14, 1.14, 0.35], c: "lightCore" },
    { id: "dotM", g: "crown", role: "face", prim: "sphere", d: [0.095], sc: [1, 1, 0.5], p: [0.06, 1.21, 0.37], c: "lightCore" },
    { id: "dotF", g: "crown", role: "face", prim: "sphere", d: [0.075], sc: [1, 1, 0.5], p: [0.25, 1.12, 0.33], c: "lightCore" },
    { id: "budGlow", g: "crown", role: "face", prim: "sphere", d: [0.065], p: [-0.1, 1.6, 0.16], c: "lightCore" },
    ...hands("deep"),
  ],
  chains: [{ group: "crown", strands: [{ at: [-0.66, 1.02, 0.05], offs: [[-0.03, -0.11, 0], [-0.01, -0.11, 0], [0.01, -0.1, 0], [0.02, -0.1, 0]] }],
    r: [0.085, 0.05], c: "tint", grav: 3 }],
  feet: { r: 0.12, sep: 0.26, c: "lid", sc: [1, 0.9, 1.3] },
  face: [0.06, 1.21, 0.4],
  faceStates: FACE_STATES,
  anchors: { cap: [-0.45, 1.45, 35] },
  win: "crownPuff", ko: "mossDroop", quirk: "crownSlip",
  sounds: { shot: "rustle", hit: "squelch", land: "pat", ko: "rustle" },
  tellMark: "leaf",
  bio: ["LIKES: morning fog", "HIDES FROM: garden scissors", "HABIT: grows a little when praised"],
  earn: { kind: "secret", value: "depot" }, // any secret of the DEPOT map
  glowUp: { tint: "#f6ffd8", extra: ["budGlow"] },
  originality: [
    ["Morelull (Pokemon)", "a wide glass jar with a lid ring, not a mushroom stalk", "lumpy moss that spills over the back of the rim, no smooth cap", "three dots in the moss, no eyes"],
    ["Bulbasaur (Pokemon)", "no plant on an animal back", "a jar for a body", "no four legs"],
    ["Totoro soot sprites (Ghibli)", "pale jar and sage moss, not black fuzz", "glow dots, no eyes with pupils", "hopping pads, no thin limbs"],
  ],
};

// Lumbit (id "dottle", the draft name, renamed on the name test of DDC 6.9): Glowbug kin, class D small body with a tall
// signature, Boing. A soft larva that holds its head up; its tail goes up behind it and hooks over its back with a lit
// tip. The last segments of the tail are the trailing part.
const dottle = {
  id: "dottle", name: "Lumbit", kin: "glowbug", bodyClass: "D", signatureSide: "back", pers: "boing", trait: "sixLegs",
  colors: { body: "#f5f2d7", belly: "#e2e1c9", leg: "#cfceb0", tint: KIN.glowbug, light: "#eeffb8", lightCore: "#fbffe4" },
  groups: {
    body: { hull: true },
    head: { pivot: [0.2, 0.72, 0], hull: true },
    tail: { pivot: [-0.36, 0.42, 0], role: "signature", hull: true },
    hands: HANDS_GROUP,
  },
  parts: [
    { id: "segRear", role: "body", prim: "sphere", d: [0.27], p: [-0.34, 0.4, 0], c: "body" },
    { id: "segMid", role: "body", prim: "sphere", d: [0.295], p: [-0.1, 0.4, 0], c: "belly" },
    { id: "segFront", role: "body", prim: "sphere", d: [0.28], p: [0.12, 0.54, 0], c: "body" },
    { id: "bandRear", role: "body", prim: "torus", d: [0.275, 0.035, 5, 14], p: [-0.22, 0.4, 0], r: [0, PI / 2, 0], c: "tint" },
    { id: "neck", g: "head", role: "body", prim: "sphere", d: [0.25], p: [0.245, 0.75, 0], c: "belly" },
    { id: "head", g: "head", role: "body", prim: "sphere", d: [0.33], sc: [1, 0.94, 0.95], p: [0.305, 1.08, 0], c: "body" },
    { id: "dotB", g: "head", role: "face", prim: "sphere", d: [0.095], sc: [1, 1, 0.5], p: [0.225, 1.12, 0.3], c: "lightCore" },
    { id: "dotF", g: "head", role: "face", prim: "sphere", d: [0.095], sc: [1, 1, 0.5], p: [0.465, 1.12, 0.25], c: "lightCore" },
    { id: "tail1", g: "tail", role: "signature", prim: "sphere", d: [0.21], p: [-0.5, 0.63, 0], c: "belly" },
    { id: "tail2", g: "tail", role: "signature", prim: "sphere", d: [0.18], p: [-0.59, 0.88, 0], c: "body" },
    { id: "tail3", g: "tail", role: "signature", prim: "sphere", d: [0.16], p: [-0.6, 1.13, 0], c: "belly" },
    { id: "tail4", g: "tail", role: "signature", prim: "sphere", d: [0.145], p: [-0.54, 1.33, 0], c: "body" },
    { id: "tail5", g: "tail", role: "signature", prim: "sphere", d: [0.13], p: [-0.43, 1.51, 0], c: "belly" },
    { id: "tail6", g: "tail", role: "signature", prim: "sphere", d: [0.118], p: [-0.26, 1.61, 0], c: "body" },
    { id: "tip", g: "tail", role: "signature", prim: "sphere", d: [0.12], p: [-0.04, 1.57, 0], c: "light" },
    { id: "cheek", g: "head", role: "face", prim: "sphere", d: [0.05], p: [0.325, 0.93, 0.31], c: "lightCore" },
    ...hands("leg"),
  ],
  // the beads are tint, not lit: only the tip glows, so the tail never reads as a third eye beside the face
  chains: [{ group: "tail", strands: [{ at: [-0.06, 1.45, 0], offs: [[-0.04, -0.08, 0], [-0.08, -0.07, 0], [-0.09, -0.03, 0], [-0.07, 0.03, 0]] }],
    r: [0.085, 0.05], c: "tint", grav: 2 }],
  feet: { r: 0.075, sep: 0.1, legs: [-0.21, 0, 0.21], c: "leg", sc: [1, 1.2, 1.2] },
  face: [0.345, 1.12, 0.32],
  faceStates: FACE_STATES,
  anchors: { cap: [0.185, 1.35, 12] },
  win: "wiggleDance", ko: "curlUp", quirk: "tailBoop",
  sounds: { shot: "chirp", hit: "squeak", land: "tick", ko: "wilt" },
  tellMark: "dot",
  bio: ["LIKES: moonless nights", "HIDES FROM: street lights", "HABIT: counts its legs twice"],
  earn: { kind: "road", value: 80 },
  glowUp: { tint: "#f4ffcc", extra: ["cheek"] },
  originality: [
    ["Volbeat and Illumise (Pokemon)", "a soft larva with six tiny legs, no wings", "does not stand on two legs", "lime light on a hooked tail tip"],
    ["Caterpie (Pokemon)", "no antenna, no eye spots", "pale body with a lit band, not green", "the tail curls up over the back"],
    ["Wormmon (Digimon)", "no big eyes, no mouth", "smooth round segments, no claws", "hooked tail light"],
  ],
};

// Poff: Spore kin, class B round ball, Snap. A puffball with a puff hole on top and a cluster of spore sacs on its back.
const poff = {
  id: "poff", name: "Poff", kin: "spore", bodyClass: "B", signatureSide: "back", pers: "snap", trait: "stubby",
  colors: { body: "#f6ebf6", sac: "#e3d8ec", lip: "#d6cddd", tint: KIN.spore, light: KIN.spore, lightCore: "#fff8ff" },
  groups: {
    body: { hull: true },
    marks: { parent: "body" },
    sacs: { parent: "body", pivot: [-0.3, 1.0, 0], role: "signature", hull: true },
    hands: HANDS_GROUP,
  },
  parts: [
    { id: "ball", role: "body", prim: "sphere", d: [0.5], p: [0.15, 0.7, 0], c: "body" },
    { id: "hole", role: "body", prim: "torus", d: [0.13, 0.055, 6, 16], p: [0.22, 1.2, 0], r: [PI / 2, 0.14, 0], c: "lip" },
    ...[[-0.14, 0.6, 0.45, 0.07], [0.06, 0.42, 0.45, 0.055], [0.32, 0.6, 0.48, 0.065], [0.48, 0.42, 0.28, 0.05], [0.56, 0.74, 0.22, 0.05]]
      .map(([x, y, z, r], i) => ({ id: `wart${i}`, g: "marks", role: "body", prim: "sphere", d: [r], sc: [1, 1, 0.5], p: [x, y, z], c: "lip" })),
    { id: "dotB", g: "marks", role: "face", prim: "sphere", d: [0.09], sc: [1.25, 0.8, 0.5], p: [0.11, 1.0, 0.4], c: "lightCore" },
    { id: "dotF", g: "marks", role: "face", prim: "sphere", d: [0.09], sc: [1.25, 0.8, 0.5], p: [0.41, 1.0, 0.31], c: "lightCore" },
    { id: "sacLow", g: "sacs", role: "signature", prim: "sphere", d: [0.19], p: [-0.44, 0.84, 0.08], c: "tint" },
    { id: "sacMid", g: "sacs", role: "signature", prim: "sphere", d: [0.25], p: [-0.36, 1.17, 0], c: "sac" },
    { id: "sacTop", g: "sacs", role: "signature", prim: "sphere", d: [0.24], p: [-0.26, 1.54, -0.02], c: "tint" },
    { id: "sacHigh", g: "sacs", role: "signature", prim: "sphere", d: [0.17], p: [-0.54, 1.46, 0.04], c: "sac" },
    { id: "sacBud", g: "sacs", role: "signature", prim: "sphere", d: [0.115], p: [-0.44, 1.71, 0.06], c: "sac" },
    { id: "sacLit", g: "sacs", role: "face", prim: "sphere", d: [0.09], p: [-0.34, 1.22, 0.2], c: "lightCore" },
    ...hands("sac"),
  ],
  chains: [{ group: "sacs", strands: [{ at: [-0.52, 1.7, 0], offs: [[-0.07, 0.07, 0], [-0.08, 0.06, 0], [-0.07, 0.07, 0], [-0.05, 0.08, 0]] }],
    r: [0.06, 0.035], c: "tint", light: true, grav: -2 }],
  feet: { r: 0.13, sep: 0.36, c: "lip", sc: [1, 0.75, 1.3] },
  face: [0.23, 1.0, 0.46],
  faceStates: FACE_STATES,
  anchors: { cap: [0.46, 1.12, -38] },
  win: "sporeRing", ko: "flatOut", quirk: "holdBreath",
  sounds: { shot: "pop", hit: "pfft", land: "bloop", ko: "wheeze" },
  tellMark: "drop",
  bio: ["LIKES: damp corners", "HIDES FROM: vacuum cleaners", "HABIT: holds its breath too long"],
  earn: { kind: "daily", value: 3 },
  glowUp: { tint: "#f8eeff", extra: ["sacLit"] },
  originality: [
    ["Foongus (Pokemon)", "no cap, no two-colour ball pattern", "a smooth blob with spore sacs on its back", "violet glow, no mouth"],
    ["Jigglypuff (Pokemon)", "no ears, no tuft, no big eyes", "violet spore sacs on the back", "a puff hole on top"],
    ["Shroomish (Pokemon)", "no cap and no spotted top", "lilac with violet sacs on the back, not tan and green", "two light dots, no eyes or mouth"],
  ],
};

// Glint: Prism kin, class A tall wedge, Slab. A cut crystal block with one tall shard on its back; a thin bright line inside
// it is the face. The fan is folded up inside the block (tiny, out of sight) until the win opens it.
const fanRay = (id, x0, x1, c) => ({ id, g: "fan", role: "soft", prim: "shape", pts: [[0, 0], [x0, -0.095], [x1, -0.095]], depth: 0.002, d: [], p: [0.1, 0.95, 0], c });
const GLINT_CUT = ["body", "side", "body", "tint", "side", "body"]; // one colour per cut side
const GLINT_TOP = ["side", "body", "tint", "body", "tint", "side"];
const glint = {
  id: "glint", name: "Glint", kin: "prism", bodyClass: "A", signatureSide: "back", pers: "slab", trait: "blockLegs",
  colors: {
    body: "#e0fbfd", side: "#cdeaf4", foot: "#b9cfda", tint: KIN.prism, light: "#e8faff", lightCore: "#f8feff",
    lightRose: "#ffe3ee", lightLemon: "#fff6d2", lightMint: "#dcfbe8",
  },
  groups: {
    body: { hull: true },
    inlay: {},
    shard: { pivot: [-0.28, 0.9, 0], role: "signature", hull: true },
    fan: { pivot: [0.1, 0.95, 0], role: "soft", transparent: 0.55 },
    hands: HANDS_GROUP,
  },
  parts: [
    { id: "block", role: "body", prim: "cyl", d: [0.36, 0.44, 0.95, 6], flat: true, cs: GLINT_CUT, r: [0, 0.25, 0], p: [0.04, 0.6, 0], c: "body" },
    { id: "shoulder", role: "body", prim: "cyl", d: [0.16, 0.36, 0.42, 6], flat: true, cs: GLINT_TOP, r: [0, 0.25, 0], p: [0.04, 1.285, 0], c: "body" },
    { id: "sill", role: "body", prim: "cyl", d: [0.45, 0.4, 0.1, 6], flat: true, r: [0, 0.25, 0], p: [0.04, 0.14, 0], c: "side" },
    { id: "lineBack", g: "inlay", role: "body", prim: "box", d: [0.17, 0.66, 0.02], r: [-0.06, 0, 0], p: [0.08, 1.06, 0.34], c: "tint" },
    { id: "line", g: "inlay", role: "face", prim: "box", d: [0.085, 0.56, 0.02], r: [-0.06, 0, 0], p: [0.08, 1.08, 0.355], c: "lightCore" },
    { id: "shard", g: "shard", role: "signature", prim: "cyl", d: [0.17, 0.2, 0.85, 5], flat: true, cs: ["side", "tint", "body", "side", "tint"], r: [0, 0, 0.2], p: [-0.36, 1.22, -0.06], c: "side" },
    { id: "shardTip", g: "shard", role: "signature", prim: "cone", d: [0.17, 0.32, 5], flat: true, cs: ["tint", "body", "side", "tint", "body"], r: [0, 0, 0.2], p: [-0.475, 1.795, -0.06], c: "tint" },
    { id: "chip", g: "shard", role: "signature", prim: "cone", d: [0.14, 0.5, 5], flat: true, cs: ["body", "side", "tint", "body", "side"], r: [0, 0, 0.55], p: [-0.5, 0.85, 0.08], c: "side" },
    { id: "line2", g: "inlay", role: "face", prim: "box", d: [0.05, 0.26, 0.02], r: [-0.06, 0, 0], p: [0.24, 1.0, 0.33], c: "lightCore" },
    fanRay("ray1", 0.012, 0.03, "lightRose"), fanRay("ray2", 0.03, 0.048, "lightLemon"),
    fanRay("ray3", 0.048, 0.066, "lightMint"), fanRay("ray4", 0.066, 0.084, "light"),
    ...hands("side"),
  ],
  chains: [{ group: "shard", strands: [{ at: [-0.58, 1.5, 0], offs: [[-0.05, -0.08, 0], [-0.03, -0.11, 0], [0, -0.11, 0], [0.01, -0.1, 0]] }],
    r: [0.065, 0.05], shape: "cut", c: "tint", grav: 4 }],
  feet: { box: [0.24, 0.12, 0.3], sep: 0.36, c: "foot" },
  face: [0.08, 1.08, 0.37],
  faceStates: FACE_STATES,
  anchors: { cap: [0.1, 1.5, -8] },
  win: "colourFan", ko: "shardPop", quirk: "bestSide",
  sounds: { shot: "chime", hit: "ring", land: "clink", ko: "ring" },
  tellMark: "gem",
  bio: ["LIKES: clean windows", "HIDES FROM: fingerprints", "HABIT: shows its best side"],
  earn: { kind: "variety", value: 3 },
  glowUp: { tint: "#eefaff", extra: ["line2"] },
  originality: [
    ["Carbink (Pokemon)", "a tall wedge with one shard on its back, not a round rock with gems", "ice white, not grey and pink", "a light line for a face, no eyes"],
    ["Diancie (Pokemon)", "no crown, no body or dress form", "one plain crystal block on short legs", "no eyes"],
    ["crystal golems (generic)", "small and short-legged, no arms", "one chain of cut beads", "a light line for a face"],
  ],
};

// `rig: "lantern"` picks the lantern rig on the legacy path until T-216 (DDC 8.1 item 7).
export const CREATURES = deepFreeze([taper, bonkle, lug, fizz, tuft, dottle, poff, glint].map((d) => ({ rig: "lantern", ...d })));

const BY_ID = new Map(CREATURES.map((c) => [c.id, c]));

export function getCreature(id) {
  return BY_ID.get(id) ?? null;
}

// Template enums (DDC 6.7), for the roster test and the factory WPs.
export const TEMPLATE = deepFreeze({
  kin: ["wick", "filament", "oil", "strike", "moss", "glowbug", "spore", "paper", "prism"],
  bodyClass: ["A", "B", "C", "D", "E", "F"],
  signatureSide: ["top", "back"],
  pers: ["snap", "drift", "slab", "boing"],
  trait: ["stubby", "pads", "blockLegs", "tinyLegs", "sixLegs"],
  prim: ["sphere", "capsule", "box", "rbox", "cyl", "cone", "torus", "shape"],
  tellMark: ["ember", "ring", "soot", "spark", "dot", "leaf", "drop", "gem"],
  earn: ["free", "road", "firstWin", "rounds", "variety", "daily", "rank", "secret"],
  sounds: ["puff", "tink", "clank", "scratch", "rustle", "chirp", "pop", "chime", "gutter", "buzz", "bong", "fizz", "hiss", "creak", "squeak", "ring", "thud", "click", "tap", "squelch", "pat", "tick", "clink", "pfft", "bloop", "donk", "wilt", "wheeze"],
});
