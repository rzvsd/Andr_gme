import { KIN } from "../../theme/tokens.js";

// Lantern Folk creature defs in the template schema (DDC 6.7). Starters: Taper, Bonkle, Lug, Fizz
// (DDC 2.1, 6.1 to 6.4). Geometry came from the options page (src/hero/options/directions.js), with
// a role on every part (DDC 2.3) and Bonkle in place of Bulb.
//
// Local space: feet at the origin, y up, +x forward (the rig mirrors with scale.x = facing), +z toward
// the camera. 21 px per unit at match size: the hit box 1.1 x 1.9 u is 23 x 40 px.
// Part: { id, g: group (default "body"), role, prim, d: dims, p, r, sc, c: colour key }
//   prims: sphere [r], capsule [r, len], box [w,h,d], rbox [w,h,d,radius], cyl [rTop,rBot,h,seg],
//          cone [r,h,seg], torus [R,tube,radSeg,tubSeg,arc].
//   Colour keys that start with "light" are unlit glow parts; every `face` part glows too.
// Group: { pivot, parent, role (for its rim), hull, sway, transparent, ownMat }
// Chain: { group, strands: [{ at, offs }], r: [first, last] or list, c or cs, grav, light, shape }
//   Chains are always role `trailing`. One InstancedMesh per chain.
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
  sounds: { shot: "puff", hit: "gutter", land: "pop", ko: "hiss" },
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
  colors: { body: "#eef6ee", cap: "#e6d9a2", tip: "#9a947f", cord: "#ddd3a8", tint: KIN.filament, light: "#fff7d6", lightCore: "#fff7d6" },
  groups: { body: { hull: true }, hands: HANDS_GROUP },
  parts: [
    { id: "glass", role: "body", prim: "sphere", d: [0.6], p: [0, 0.76, 0], c: "body" },
    { id: "neck", role: "body", prim: "cyl", d: [0.25, 0.36, 0.22, 20], p: [0, 1.4, 0], c: "body" },
    { id: "shine", role: "body", prim: "sphere", d: [0.09], sc: [1, 1.6, 0.4], p: [-0.3, 0.98, 0.47], c: "tint" },
    { id: "cap", role: "signature", prim: "cyl", d: [0.25, 0.25, 0.3, 18], p: [0, 1.63, 0], c: "cap" },
    { id: "thread1", role: "signature", prim: "torus", d: [0.255, 0.035, 6, 20], p: [0, 1.54, 0], r: [PI / 2, 0, 0], c: "cap" },
    { id: "thread2", role: "signature", prim: "torus", d: [0.255, 0.035, 6, 20], p: [0, 1.64, 0], r: [PI / 2, 0, 0], c: "cap" },
    { id: "thread3", role: "signature", prim: "torus", d: [0.255, 0.035, 6, 20], p: [0, 1.74, 0], r: [PI / 2, 0, 0], c: "cap" },
    { id: "tip", role: "signature", prim: "sphere", d: [0.09], p: [0, 1.82, 0], c: "tip" },
    { id: "ring", role: "face", prim: "torus", d: [0.19, 0.05, 8, 26], p: [0.04, 1.04, 0.55], c: "lightCore" },
    { id: "legB", role: "face", prim: "cyl", d: [0.025, 0.025, 0.36, 6], p: [-0.1, 0.84, 0.5], r: [0.2, 0, 0], c: "light" },
    { id: "legF", role: "face", prim: "cyl", d: [0.025, 0.025, 0.36, 6], p: [0.18, 0.84, 0.5], r: [0.2, 0, 0], c: "light" },
    { id: "filament2", role: "face", prim: "torus", d: [0.11, 0.035, 6, 20], p: [0.04, 1.04, 0.56], c: "lightCore" },
    ...hands("cap"),
  ],
  chains: [{ group: "body", strands: [{ at: [-0.12, 1.8, 0], offs: [[-0.1, 0.02, 0], [-0.1, -0.03, 0], [-0.09, -0.07, 0], [-0.06, -0.08, 0]] }],
    r: [0.035, 0.035, 0.035, 0.08], cs: ["cord", "cord", "cord", "tint"], grav: 4 }],
  feet: { r: 0.12, sep: 0.22, c: "cap", sc: [1, 0.9, 1.3] },
  face: [0.04, 1.04, 0.57],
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
  colors: { body: "#dfe6dc", frame: "#f6f1de", trim: "#b9c7b5", link: "#cfd8cb", tint: KIN.oil, light: "#fff3c8", lightCore: "#fff9e6" },
  groups: {
    body: { hull: true },
    door: { pivot: [-0.31, 0.74, 0.34], hull: true },
    hands: HANDS_GROUP,
  },
  parts: [
    { id: "box", role: "body", prim: "rbox", d: [1.1, 1.12, 0.62, 0.06], p: [0, 0.7, 0], c: "body" },
    { id: "foot", role: "body", prim: "box", d: [1.2, 0.12, 0.7], p: [0, 0.1, 0], c: "trim" },
    { id: "lid", role: "body", prim: "box", d: [1.2, 0.1, 0.7], p: [0, 1.3, 0], c: "trim" },
    { id: "roof", role: "signature", prim: "cone", d: [0.68, 0.3, 4], r: [0, PI / 4, 0], p: [0, 1.5, 0], c: "trim" },
    { id: "knob", role: "signature", prim: "sphere", d: [0.07], p: [0, 1.67, 0], c: "trim" },
    { id: "postFF", role: "body", prim: "box", d: [0.1, 1.12, 0.1], p: [0.52, 0.7, 0.29], c: "trim" },
    { id: "postBF", role: "body", prim: "box", d: [0.1, 1.12, 0.1], p: [-0.52, 0.7, 0.29], c: "trim" },
    { id: "postFB", role: "body", prim: "box", d: [0.1, 1.12, 0.1], p: [0.52, 0.7, -0.29], c: "trim" },
    { id: "postBB", role: "body", prim: "box", d: [0.1, 1.12, 0.1], p: [-0.52, 0.7, -0.29], c: "trim" },
    { id: "glass", role: "body", prim: "box", d: [0.56, 0.86, 0.02], p: [0, 0.74, 0.315], c: "tint" },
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
  sounds: { shot: "clank", hit: "bong", land: "bong", ko: "creak" },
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
  colors: { body: "#efe2bc", head: "#f1e0a2", char: "#968a7c", tint: KIN.strike, light: "#fff8dc", lightCore: "#fff8dc" },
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
  sounds: { shot: "scratch", hit: "fizz", land: "tink", ko: "puff" },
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

// `rig: "lantern"` picks the lantern rig on the legacy path until T-216 (DDC 8.1 item 7).
export const CREATURES = deepFreeze([taper, bonkle, lug, fizz].map((d) => ({ rig: "lantern", ...d })));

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
  tellMark: ["ember", "ring", "soot", "spark", "dot", "leaf", "drop"],
  earn: ["free", "road", "firstWin", "rounds", "variety", "daily", "rank", "secret"],
  sounds: ["puff", "tink", "clank", "scratch", "rustle", "chirp", "pop", "chime", "gutter", "buzz", "bong", "fizz", "hiss", "creak", "squeak", "ring"],
});
