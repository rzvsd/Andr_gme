// Character directions v2 (harness/design/character-directions.md, sections 1 to 3) as plain data.
// Dev page only (character-options.html); not part of the game build.
//
// Local space of a fighter: feet at the origin, y up, +x = forward (the rig is mirrored with
// scale.x = facing), +z = toward the camera. Height of the body zone: 1.71 to 2.1 units (36 to 44 px
// at 21 px per unit). Shared muzzle: x 0.75, y 1.15. Face light within 0.15 u of y 1.15.
//
// Part: { g: group (default "body"), s: shape, d: dims, p: [x,y,z], r: [rx,ry,rz], sc: [x,y,z],
//         orbit: rotation about the fighter's y axis after placing, c: colour key }
// Colour keys: any key of `colors`; keys that start with "light" are emissive (unlit) parts.
// Shapes: sphere [r], capsule [r, len], box [w,h,d], rbox [w,h,d,radius], cyl [rTop,rBot,h,seg],
//         cone [r,h,seg], torus [R,tube,radSeg,tubSeg,arc], shape {pts, holes, depth}.
// Group: { pivot, parent, hull, soft, ownMat, sway, flap, spin, hidden, transparent }
//   soft: never counts for the body zone (rule 2). Chains are always soft.
// Chain: { group, strands: [{ at, offs }], r: [first, last] or list, c or cs, grav, light, flicker,
//          shape: "sphere" | "ring", curlTo }   One InstancedMesh per chain (rule 9).

const TAU = Math.PI * 2;
const PI = Math.PI;

function circle(r, n = 28, cx = 0, cy = 0) {
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * TAU;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

function rrect(w, h, r, n = 5) {
  const pts = [];
  const corners = [
    [w / 2 - r, h / 2 - r, 0],
    [-w / 2 + r, h / 2 - r, PI / 2],
    [-w / 2 + r, -h / 2 + r, PI],
    [w / 2 - r, -h / 2 + r, PI * 1.5],
  ];
  for (const [cx, cy, a0] of corners) {
    for (let i = 0; i <= n; i += 1) {
      const a = a0 + (i / n) * (PI / 2);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  }
  return pts;
}

// Crescent: disc of radius R minus a disc of radius r2 shifted by dx (bite on the +x side).
function crescent(R, r2, dx, cx = 0, cy = 0, n = 20) {
  const xi = (R * R - r2 * r2 + dx * dx) / (2 * dx);
  const yi = Math.sqrt(Math.max(0, R * R - xi * xi));
  const aOuter = Math.atan2(yi, xi);
  const aInner = Math.atan2(yi, xi - dx);
  const pts = [];
  for (let i = 0; i <= n; i += 1) {
    const a = aOuter + (i / n) * (TAU - 2 * aOuter);
    pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]);
  }
  for (let i = 1; i < n; i += 1) {
    const a = -aInner + (i / n) * (2 * aInner - TAU);
    pts.push([cx + dx + Math.cos(-a) * r2, cy - Math.sin(-a) * r2]);
  }
  return pts;
}

function keyhole(cx, cy, r, stemW, stemBottom, n = 22) {
  const pts = [];
  const a0 = -PI / 2 + Math.asin(Math.min(0.95, stemW / 2 / r));
  const a1 = PI * 1.5 - (a0 + PI / 2);
  for (let i = 0; i <= n; i += 1) {
    const a = a0 + (i / n) * (a1 - a0);
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  pts.push([cx - stemW * 0.75, cy + stemBottom], [cx + stemW * 0.75, cy + stemBottom]);
  return pts;
}

function star(outer, inner, cx = 0, cy = 0) {
  const pts = [];
  for (let i = 0; i < 10; i += 1) {
    const a = PI / 2 + (i / 10) * TAU;
    const r = i % 2 === 0 ? outer : inner;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

function leaf(hw, hh, n = 26) {
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const t = (i / n) * TAU;
    const s = Math.sin(t);
    pts.push([Math.sign(s) * Math.pow(Math.abs(s), 1.4) * hw, -Math.cos(t) * hh]);
  }
  return pts;
}

// Leaf vein: a mid rib with one pair of side veins, as one simple polygon (cy = centre).
function vein(cy) {
  const w = 0.05;
  const p = [
    [-w, -0.24], [-w, -0.02], [-0.17, 0.1], [-0.13, 0.16], [-w, 0.08], [-w, 0.24],
    [w, 0.24], [w, 0.08], [0.13, 0.16], [0.17, 0.1], [w, -0.02], [w, -0.24],
  ];
  return p.map(([x, y]) => [x, y + cy]);
}

// One fighter's floating hands (rule 5), the weapon anchor at the shared muzzle.
const hands = (c) => [
  { g: "hands", s: "sphere", d: [0.095], p: [0.62, 1.12, 0.32], c },
  { g: "hands", s: "sphere", d: [0.085], p: [0.5, 1.02, -0.3], c },
];
const HANDS_GROUP = { pivot: [0.56, 1.07, 0], soft: true, hull: false };

// ---------------------------------------------------------------------------------------------
// Direction 1: Lantern Folk
// ---------------------------------------------------------------------------------------------
const taper = {
  id: "taper", name: "Taper", tag: "odd", pers: "drift",
  bodyClass: "tall wedge: a thin taper in a ring holder", signature: "tall pale flame on top",
  faceLight: "two dots under the flame", trailing: "the flame tip",
  winText: "flame stretches tall, slow curl", koText: "flame shrinks to an ember, blinks once, smoke wisp",
  colors: { body: "#f4f1e2", holder: "#e8d79c", wick: "#8a8272", light: "#fff2c2", lightCore: "#fffdf2" },
  groups: {
    body: { hull: true },
    flame: { pivot: [0, 1.94, 0], soft: true, sway: 0.5, transparent: 0.82 },
    ring: { soft: true, hull: true },
    hands: HANDS_GROUP,
  },
  parts: [
    { s: "cyl", d: [0.44, 0.39, 0.1, 24], p: [0, 0.13, 0], c: "holder" },
    { s: "torus", d: [0.43, 0.05, 6, 28], p: [0, 0.19, 0], r: [PI / 2, 0, 0], c: "holder" },
    { g: "ring", s: "torus", d: [0.12, 0.04, 6, 14], p: [-0.52, 0.16, 0], c: "holder" },
    { s: "cyl", d: [0.28, 0.3, 0.14, 20], p: [0, 0.27, 0], c: "holder" },
    { s: "cyl", d: [0.2, 0.26, 1.56, 20], p: [0, 1.12, 0], c: "body" },
    { s: "sphere", d: [0.2], sc: [1, 0.4, 1], p: [0, 1.9, 0], c: "body" },
    { s: "cyl", d: [0.025, 0.025, 0.1, 6], p: [0, 1.96, 0], c: "wick" },
    { s: "sphere", d: [0.1], sc: [1, 1.1, 0.45], p: [-0.06, 1.26, 0.225], c: "lightCore" },
    { s: "sphere", d: [0.1], sc: [1, 1.1, 0.45], p: [0.17, 1.26, 0.15], c: "lightCore" },
    { g: "flame", s: "sphere", d: [0.13], sc: [1, 1.15, 1], p: [0, 2.09, 0], c: "light" },
    { g: "flame", s: "cone", d: [0.128, 0.3, 16], p: [0, 2.24, 0], c: "light" },
    { g: "flame", s: "sphere", d: [0.065], sc: [1, 1.4, 1], p: [0, 2.08, 0.06], c: "lightCore" },
    ...hands("holder"),
  ],
  chains: [{ group: "flame", strands: [{ at: [0, 2.36, 0], offs: [[0, 0.05, 0], [0, 0.05, 0], [0, 0.04, 0]] }],
    r: [0.05, 0.026], c: "light", light: true, flicker: true, grav: -3 }],
  feet: { r: 0.1, sep: 0.2, c: "holder", sc: [1, 0.55, 1.4] },
  face: [0.05, 1.26, 0.25],
  win: "flameCurl", ko: "ember",
};

const bulb = {
  id: "bulb", name: "Bulb", tag: "", pers: "boing",
  bodyClass: "round ball of glass, screw cap on top", signature: "the screw cap and a coil filament",
  faceLight: "the filament glows as a ring", trailing: "a short cord with a plug",
  winText: "flickers on and off like a disco", koText: "buzzes, goes dim, one last tiny flicker",
  colors: { body: "#eef6ee", cap: "#e6d9a2", tip: "#9a947f", shine: "#ffffff", cord: "#ddd3a8", light: "#fff7d6" },
  groups: { body: { hull: true }, hands: HANDS_GROUP },
  parts: [
    { s: "sphere", d: [0.6], p: [0, 0.76, 0], c: "body" },
    { s: "cyl", d: [0.25, 0.36, 0.22, 20], p: [0, 1.4, 0], c: "body" },
    { s: "cyl", d: [0.25, 0.25, 0.3, 18], p: [0, 1.63, 0], c: "cap" },
    { s: "torus", d: [0.255, 0.035, 6, 20], p: [0, 1.54, 0], r: [PI / 2, 0, 0], c: "cap" },
    { s: "torus", d: [0.255, 0.035, 6, 20], p: [0, 1.64, 0], r: [PI / 2, 0, 0], c: "cap" },
    { s: "torus", d: [0.255, 0.035, 6, 20], p: [0, 1.74, 0], r: [PI / 2, 0, 0], c: "cap" },
    { s: "sphere", d: [0.09], p: [0, 1.82, 0], c: "tip" },
    { s: "sphere", d: [0.09], sc: [1, 1.6, 0.4], p: [-0.3, 0.98, 0.47], c: "shine" },
    { s: "torus", d: [0.19, 0.05, 8, 26], p: [0.04, 1.04, 0.55], c: "light" },
    { s: "cyl", d: [0.025, 0.025, 0.36, 6], p: [-0.1, 0.84, 0.5], r: [0.2, 0, 0], c: "light" },
    { s: "cyl", d: [0.025, 0.025, 0.36, 6], p: [0.18, 0.84, 0.5], r: [0.2, 0, 0], c: "light" },
    ...hands("cap"),
  ],
  chains: [{ group: "body", strands: [{ at: [-0.12, 1.8, 0], offs: [[-0.1, 0.02, 0], [-0.1, -0.03, 0], [-0.09, -0.07, 0], [-0.06, -0.08, 0]] }],
    r: [0.035, 0.035, 0.035, 0.08], c: "cord", grav: 4 }],
  feet: { r: 0.12, sep: 0.22, c: "cap", sc: [1, 0.9, 1.3] },
  face: [0.04, 1.04, 0.57],
  win: "disco", ko: "buzzDim",
};

const lug = {
  id: "lug", name: "Lug", tag: "cool", pers: "slab",
  bodyClass: "wide block: an iron lantern with a pale door frame", signature: "swinging handle on top",
  faceLight: "a tall window slot", trailing: "the handle (chain links and a ring)",
  winText: "sets itself down with a thud, the window glows once", koText: "tips onto its back, door swings open, light blinks",
  colors: { body: "#dfe6dc", frame: "#f6f1de", trim: "#b9c7b5", link: "#cfd8cb", light: "#fff3c8", lightInner: "#fff9e6" },
  groups: {
    body: { hull: true },
    door: { pivot: [-0.31, 0.74, 0.34], hull: true },
    hands: HANDS_GROUP,
  },
  parts: [
    { s: "rbox", d: [1.1, 1.12, 0.62, 0.06], p: [0, 0.7, 0], c: "body" },
    { s: "box", d: [1.2, 0.12, 0.7], p: [0, 0.1, 0], c: "trim" },
    { s: "box", d: [1.2, 0.1, 0.7], p: [0, 1.3, 0], c: "trim" },
    { s: "cone", d: [0.68, 0.3, 4], r: [0, PI / 4, 0], p: [0, 1.5, 0], c: "trim" },
    { s: "sphere", d: [0.07], p: [0, 1.67, 0], c: "trim" },
    { s: "box", d: [0.1, 1.12, 0.1], p: [0.52, 0.7, 0.29], c: "trim" },
    { s: "box", d: [0.1, 1.12, 0.1], p: [-0.52, 0.7, 0.29], c: "trim" },
    { s: "box", d: [0.1, 1.12, 0.1], p: [0.52, 0.7, -0.29], c: "trim" },
    { s: "box", d: [0.1, 1.12, 0.1], p: [-0.52, 0.7, -0.29], c: "trim" },
    { s: "box", d: [0.56, 0.86, 0.02], p: [0, 0.74, 0.315], c: "lightInner" },
    { g: "door", s: "box", d: [0.62, 0.96, 0.04], p: [0, 0.74, 0.34], c: "frame" },
    { g: "door", s: "box", d: [0.32, 0.56, 0.016], p: [0, 1.02, 0.36], c: "trim" },
    { g: "door", s: "box", d: [0.22, 0.46, 0.02], p: [0, 1.02, 0.368], c: "light" },
    { g: "door", s: "box", d: [0.52, 0.05, 0.02], p: [0, 0.52, 0.365], c: "trim" },
    { g: "door", s: "sphere", d: [0.04], p: [0.23, 0.68, 0.37], c: "trim" },
    ...hands("trim"),
  ],
  chains: [{ group: "body", strands: [{ at: [0, 1.68, 0], offs: [[0, 0.1, 0], [0, 0.1, 0], [0, 0.18, 0]] }],
    r: [0.055, 0.055, 0.16], shape: "ring", c: "link" }],
  feet: { box: [0.24, 0.1, 0.3], sep: 0.34, c: "trim" },
  face: [0, 1.02, 0.38],
  win: "thudGlow", ko: "doorOpen",
};

const fizz = {
  id: "fizz", name: "Fizz", tag: "", pers: "snap",
  bodyClass: "small body, tall match stick", signature: "big pale-gold match head with a charred tip",
  faceLight: "two sparks", trailing: "spark trail",
  winText: "strikes itself on the floor, a big spark", koText: "head goes to a grey puff, it pats the puff out",
  colors: { body: "#efe2bc", head: "#f1e0a2", char: "#968a7c", light: "#fff8dc", lightSpark: "#fff1b3" },
  groups: {
    body: { hull: true },
    head: { pivot: [0, 1.0, 0], hull: true, ownMat: true },
    sparks: { parent: "head", pivot: [0, 2.0, 0], soft: true, hull: false, sway: 0.4 },
    hands: HANDS_GROUP,
  },
  parts: [
    { s: "capsule", d: [0.085, 0.6], r: [0, 0, 0.07], p: [0.02, 0.4, 0], c: "body" },
    { s: "capsule", d: [0.085, 0.36], r: [0, 0, -0.12], p: [0.0, 0.86, 0], c: "body" },
    { g: "head", s: "sphere", d: [0.43], sc: [1, 1.05, 0.95], p: [0, 1.56, 0], c: "head" },
    { g: "head", s: "cone", d: [0.4, 0.5, 18], r: [PI, 0, 0], sc: [1, 1, 0.95], p: [0, 1.25, 0], c: "head" },
    { g: "head", s: "sphere", d: [0.44], sc: [1.0, 0.45, 0.97], p: [0, 1.83, 0], c: "char" },
    { g: "head", s: "sphere", d: [0.06], p: [-0.08, 1.28, 0.4], c: "light" },
    { g: "head", s: "box", d: [0.2, 0.045, 0.02], p: [-0.08, 1.28, 0.39], r: [0, 0, PI / 4], c: "light" },
    { g: "head", s: "box", d: [0.2, 0.045, 0.02], p: [-0.08, 1.28, 0.39], r: [0, 0, -PI / 4], c: "light" },
    { g: "head", s: "sphere", d: [0.06], p: [0.2, 1.28, 0.35], c: "light" },
    { g: "head", s: "box", d: [0.2, 0.045, 0.02], p: [0.2, 1.28, 0.34], r: [0, 0, PI / 4], c: "light" },
    { g: "head", s: "box", d: [0.2, 0.045, 0.02], p: [0.2, 1.28, 0.34], r: [0, 0, -PI / 4], c: "light" },
    { g: "sparks", s: "sphere", d: [0.04], p: [0.3, 2.08, 0.1], c: "lightSpark" },
    { g: "sparks", s: "sphere", d: [0.03], p: [-0.2, 2.16, 0.05], c: "lightSpark" },
    { g: "sparks", s: "sphere", d: [0.035], p: [0.1, 2.24, -0.05], c: "lightSpark" },
    ...hands("body"),
  ],
  chains: [{ group: "head", strands: [{ at: [-0.3, 1.95, 0], offs: [[-0.07, 0.05, 0], [-0.07, 0.04, 0], [-0.06, 0.02, 0], [-0.05, 0, 0]] }],
    r: [0.06, 0.026], c: "lightSpark", light: true, flicker: true, grav: -2 }],
  feet: { r: 0.1, sep: 0.16, c: "body", sc: [1, 0.6, 1.4] },
  face: [0.06, 1.28, 0.42],
  win: "strike", ko: "puffPat",
};

// ---------------------------------------------------------------------------------------------
// Direction 2: Signal Masks
// ---------------------------------------------------------------------------------------------
const crescentF = {
  id: "crescent", name: "Crescent", tag: "cool", pers: "snap",
  bodyClass: "tall wedge", signature: "tall mask with a crescent cut-out",
  faceLight: "the crescent", trailing: "a long ribbon from the mask knot",
  winText: "tilts its head 10 deg, ribbon snaps", koText: "mask slides down over the cut-out, light goes dark, ribbon flops",
  colors: { body: "#d2e6c6", body2: "#b4d0a4", mask: "#e6d9f7", ribbon: "#c9b6ea", light: "#fffbea" },
  groups: {
    body: { hull: true },
    mask: { pivot: [0, 1.5, 0.24], hull: true },
    hands: HANDS_GROUP,
  },
  parts: [
    { s: "cyl", d: [0.16, 0.45, 1.1, 22], p: [0, 0.6, 0], c: "body" },
    { s: "sphere", d: [0.22], p: [0, 1.45, 0], c: "body" },
    { s: "sphere", d: [0.075], p: [-0.22, 1.62, 0], c: "ribbon" },
    { g: "mask", s: "shape", pts: rrect(0.44, 0.78, 0.2), holes: [crescent(0.15, 0.13, 0.09, 0, -0.2)], depth: 0.04, p: [0, 1.5, 0.24], c: "mask" },
    { g: "mask", s: "box", d: [0.3, 0.3, 0.01], p: [0, 1.3, 0.235], c: "light" },
    ...hands("body2"),
  ],
  chains: [{ group: "body", strands: [{ at: [-0.26, 1.62, 0], offs: [[-0.1, -0.03, 0], [-0.1, -0.05, 0], [-0.09, -0.06, 0], [-0.08, -0.07, 0], [-0.07, -0.07, 0]] }],
    r: [0.05, 0.038], c: "ribbon", grav: 2 }],
  feet: { r: 0.1, sep: 0.2, c: "body2", sc: [1, 0.6, 1.4] },
  face: [0, 1.3, 0.29],
  win: "headTilt", ko: "maskSlide",
};

const keyholeF = {
  id: "keyhole", name: "Keyhole", tag: "", pers: "boing",
  bodyClass: "wide block", signature: "broad mask with a keyhole cut-out",
  faceLight: "the keyhole", trailing: "a paper tassel",
  winText: "does a little stomp-stomp", koText: "falls flat like a dropped book, tassel bounces",
  colors: { body: "#efe2a6", body2: "#d9c983", mask: "#cdeedc", tassel: "#e2d3f6", light: "#fffbea" },
  groups: {
    body: { hull: true },
    mask: { pivot: [0, 1.47, 0.22], hull: true },
    hands: HANDS_GROUP,
  },
  parts: [
    { s: "rbox", d: [1.32, 1.0, 0.55, 0.2], p: [0, 0.6, 0], c: "body" },
    { s: "rbox", d: [0.7, 0.56, 0.4, 0.15], p: [0, 1.4, 0], c: "body2" },
    { g: "mask", s: "shape", pts: rrect(0.96, 0.74, 0.18), holes: [keyhole(0, -0.08, 0.09, 0.08, -0.22)], depth: 0.04, p: [0, 1.47, 0.22], c: "mask" },
    { g: "mask", s: "box", d: [0.24, 0.36, 0.01], p: [0, 1.29, 0.215], c: "light" },
    ...hands("body2"),
  ],
  chains: [{ group: "mask", strands: [{ at: [-0.46, 1.8, 0.18], offs: [[-0.06, -0.08, 0], [-0.03, -0.1, 0], [-0.02, -0.1, 0], [0, -0.1, 0]] }],
    r: [0.03, 0.03, 0.03, 0.09], c: "tassel", grav: 4 }],
  feet: { box: [0.24, 0.1, 0.3], sep: 0.4, c: "body2" },
  face: [0, 1.29, 0.27],
  win: "stomp", ko: "bookFlat",
};

const starF = {
  id: "star", name: "Star", tag: "", pers: "drift",
  bodyClass: "round ball", signature: "round mask with a 5-point star cut-out",
  faceLight: "the star", trailing: "two string ties",
  winText: "floats up 3 px and turns once", koText: "folds slowly like paper",
  colors: { body: "#e3d7f6", body2: "#cbbbe8", mask: "#f6efc6", light: "#fffbea" },
  groups: {
    body: { hull: true },
    mask: { pivot: [0, 1.48, 0.42], hull: true },
    hands: HANDS_GROUP,
  },
  parts: [
    { s: "sphere", d: [0.58], p: [0, 0.84, 0], c: "body" },
    { s: "sphere", d: [0.3], p: [0, 1.48, 0], c: "body2" },
    { g: "mask", s: "shape", pts: circle(0.4, 32), holes: [star(0.17, 0.075, 0, -0.18)], depth: 0.04, p: [0, 1.48, 0.42], c: "mask" },
    { g: "mask", s: "cyl", d: [0.19, 0.19, 0.01, 20], r: [PI / 2, 0, 0], p: [0, 1.3, 0.415], c: "light" },
    ...hands("body2"),
  ],
  chains: [{ group: "mask", strands: [
    { at: [-0.38, 1.52, 0.42], offs: [[-0.08, -0.02, -0.06], [-0.08, -0.05, -0.06], [-0.06, -0.07, -0.04]] },
    { at: [0.38, 1.52, 0.42], offs: [[0.02, -0.03, -0.1], [-0.05, -0.05, -0.1], [-0.08, -0.07, -0.06]] },
  ], r: [0.032, 0.032, 0.05], c: "body2", grav: 3 }],
  feet: { r: 0.12, sep: 0.26, c: "body2", sc: [1, 0.6, 1.4], leg: 0.3, legC: "body2" },
  face: [0, 1.3, 0.47],
  win: "floatTurn", ko: "fold",
};

const leafF = {
  id: "leaf", name: "Leaf", tag: "odd", pers: "slab",
  bodyClass: "small body, tall leaf-shaped mask", signature: "the leaf mask with a stem on top",
  faceLight: "a leaf vein light", trailing: "a pom-pom on a string",
  winText: "the stem sways while the body stays still", koText: "mask tips forward, pom-pom drops",
  colors: { body: "#eee8c4", body2: "#d8cfa6", leaf: "#cfe8b0", stem: "#b9d494", pom: "#e0d0f5", light: "#fffbea" },
  groups: {
    body: { hull: true },
    mask: { pivot: [0, 1.0, 0.24], hull: true },
    stem: { parent: "mask", pivot: [0, 1.9, 0.24], soft: true, hull: false, sway: 0.25 },
    hands: HANDS_GROUP,
  },
  parts: [
    { s: "capsule", d: [0.3, 0.3], p: [0, 0.48, 0], c: "body" },
    { s: "sphere", d: [0.22], p: [0, 1.3, 0], c: "body2" },
    { g: "mask", s: "shape", pts: leaf(0.5, 0.45), holes: [vein(-0.12)], depth: 0.04, p: [0, 1.45, 0.24], c: "leaf" },
    { g: "mask", s: "box", d: [0.34, 0.46, 0.01], p: [0, 1.3, 0.235], c: "light" },
    { g: "stem", s: "cyl", d: [0.03, 0.04, 0.24, 6], r: [0, 0, -0.35], p: [0.04, 2.0, 0.26], c: "stem" },
    ...hands("body2"),
  ],
  chains: [{ group: "body", strands: [{ at: [-0.26, 0.7, 0], offs: [[-0.05, -0.08, 0], [-0.03, -0.1, 0], [-0.02, -0.1, 0], [0, -0.08, 0]] }],
    r: [0.025, 0.025, 0.025, 0.12], c: "pom", grav: 5 }],
  feet: { r: 0.11, sep: 0.2, c: "body2", sc: [1, 0.6, 1.4] },
  face: [0, 1.3, 0.29],
  win: "stemSway", ko: "maskTip",
};

// ---------------------------------------------------------------------------------------------
// Direction 3: Tower Critters
// ---------------------------------------------------------------------------------------------
const gecko = {
  id: "gecko", name: "Gecko", tag: "cool", pers: "snap",
  bodyClass: "tall wedge leaning forward", signature: "long tail that curls up behind",
  faceLight: "two side eyes", trailing: "the tail",
  winText: "tail curls into a spiral, it does a push-up", koText: "lands on its belly, tail flicks once, eyes blink",
  colors: { body: "#d3eab8", belly: "#f3f2df", spots: "#b5d496", light: "#fff6c8" },
  groups: { body: { hull: true }, hands: HANDS_GROUP },
  parts: [
    { s: "capsule", d: [0.2, 0.82], r: [0, 0, -0.32], p: [0.0, 0.72, 0], c: "body" },
    { s: "sphere", d: [0.3], sc: [1.3, 0.78, 1], p: [0.16, 1.48, 0], c: "body" },
    { s: "sphere", d: [0.13], p: [0.16, 1.68, 0.17], c: "body" },
    { s: "sphere", d: [0.13], p: [0.16, 1.68, -0.17], c: "body" },
    { s: "sphere", d: [0.21], sc: [0.55, 1.5, 0.8], r: [0, 0, -0.32], p: [0.12, 0.72, 0.06], c: "belly" },
    { s: "sphere", d: [0.07], sc: [1, 1, 0.5], p: [-0.16, 0.62, 0.2], c: "spots" },
    { s: "sphere", d: [0.06], sc: [1, 1, 0.5], p: [0.0, 0.98, 0.2], c: "spots" },
    { s: "sphere", d: [0.06], sc: [1, 1, 0.5], p: [0.12, 1.52, 0.25], c: "spots" },
    { s: "sphere", d: [0.1], sc: [1, 1, 0.6], p: [0.2, 1.3, 0.25], c: "light" },
    { s: "sphere", d: [0.1], sc: [1, 1, 0.6], p: [0.2, 1.3, -0.25], c: "light" },
    ...hands("spots"),
  ],
  chains: [{ group: "body", strands: [{ at: [-0.16, 0.28, 0], offs: [[-0.17, -0.06, 0], [-0.18, 0.0, 0], [-0.16, 0.1, 0], [-0.08, 0.18, 0], [0.04, 0.18, 0], [0.12, 0.1, 0], [0.1, -0.02, 0], [0.0, -0.07, 0]] }],
    curlTo: [[[-0.15, -0.02, 0], [-0.12, 0.1, 0], [-0.02, 0.14, 0], [0.09, 0.08, 0], [0.08, -0.05, 0], [-0.03, -0.07, 0], [-0.07, 0.02, 0], [-0.02, 0.06, 0]]],
    r: [0.13, 0.045], c: "body", grav: 0.2 }],
  feet: { r: 0.1, sep: 0.26, c: "spots", sc: [1.3, 0.5, 1.1], toes: [-0.8, -0.27, 0.27, 0.8], toeR: 0.055, toeReach: 0.19 },
  face: [0.2, 1.3, 0.28],
  win: "tailPushup", ko: "bellyFlop",
};

const moth = {
  id: "moth", name: "Moth", tag: "", pers: "drift",
  bodyClass: "round ball, fuzzy", signature: "two big feather antennae",
  faceLight: "two big round eyes", trailing: "the antennae",
  winText: "wings flutter once and it hovers 3 px", koText: "sits down dizzy, antennae droop, eyes blink",
  colors: { body: "#e7ddf3", fuzz: "#f3eefa", wing: "#efe9cf", ant: "#e6d79a", light: "#fffbe6" },
  groups: {
    body: { hull: true },
    wings: { pivot: [0, 1.15, -0.25], hull: true, soft: true, flap: [0.18, 1.2] },
    hands: HANDS_GROUP,
  },
  parts: [
    { s: "sphere", d: [0.54], sc: [1, 1.36, 1], p: [0, 0.95, 0], c: "body" },
    { s: "sphere", d: [0.118], p: [0.52, 0.98, 0], c: "fuzz" },
    { s: "sphere", d: [0.118], p: [-0.52, 0.98, 0], c: "fuzz" },
    { s: "sphere", d: [0.118], p: [0.43, 1.4, 0], c: "fuzz" },
    { s: "sphere", d: [0.118], p: [-0.43, 1.4, 0], c: "fuzz" },
    { s: "sphere", d: [0.118], p: [0.41, 0.52, 0], c: "fuzz" },
    { s: "sphere", d: [0.118], p: [-0.41, 0.52, 0], c: "fuzz" },
    { s: "sphere", d: [0.118], p: [0, 1.74, 0], c: "fuzz" },
    { s: "sphere", d: [0.118], p: [0.25, 1.64, 0.18], c: "fuzz" },
    { s: "sphere", d: [0.118], p: [-0.25, 1.64, 0.18], c: "fuzz" },
    { s: "sphere", d: [0.14], sc: [1, 1, 0.5], p: [-0.08, 1.15, 0.53], c: "light" },
    { s: "sphere", d: [0.14], sc: [1, 1, 0.5], p: [0.27, 1.15, 0.46], c: "light" },
    { g: "wings", s: "sphere", d: [0.32], sc: [1, 0.75, 0.12], r: [0, 0, 0.3], p: [-0.58, 1.2, -0.25], c: "wing" },
    { g: "wings", s: "sphere", d: [0.32], sc: [1, 0.75, 0.12], r: [0, 0, -0.3], p: [0.58, 1.2, -0.25], c: "wing" },
    ...hands("fuzz"),
  ],
  chains: [{ group: "body", strands: [
    { at: [-0.06, 1.74, 0.1], offs: [[-0.03, 0.1, 0], [-0.04, 0.09, 0], [-0.05, 0.07, 0], [-0.05, 0.04, 0]] },
    { at: [0.16, 1.72, -0.06], offs: [[0.04, 0.1, 0], [0.04, 0.09, 0], [0.03, 0.07, 0], [0.02, 0.04, 0]] },
  ], r: [0.03, 0.03, 0.03, 0.1], c: "ant", grav: -1 }],
  feet: { r: 0.1, sep: 0.2, c: "ant", sc: [1, 0.6, 1.3] },
  face: [0.1, 1.15, 0.55],
  win: "flutterHover", ko: "dizzySit",
};

const owl = {
  id: "owl", name: "Owl", tag: "", pers: "slab",
  bodyClass: "wide block", signature: "two curved feather tufts",
  faceLight: "two big round eyes, very slow blink", trailing: "a short tail-feather fan",
  winText: "one very slow blink", koText: "tips over like a box, one eye opens",
  colors: { body: "#e9e3c6", belly: "#f7f4e6", tufts: "#d3c9a0", beak: "#d8c98a", pupil: "#4a4535", light: "#fff2b0" },
  groups: {
    body: { hull: true },
    tufts: { soft: true, hull: true },
    eyeA: { pivot: [-0.16, 1.27, 0.34] },
    eyeB: { pivot: [0.29, 1.27, 0.325] },
    hands: HANDS_GROUP,
  },
  parts: [
    { s: "rbox", d: [0.96, 1.9, 0.6, 0.3], p: [0, 1.04, 0], c: "body" },
    { s: "sphere", d: [0.4], sc: [1, 1.1, 0.22], p: [0.06, 0.72, 0.3], c: "belly" },
    { s: "cyl", d: [0.24, 0.24, 0.02, 20], r: [PI / 2, 0, 0], p: [-0.14, 1.27, 0.305], c: "belly" },
    { s: "cyl", d: [0.24, 0.24, 0.02, 20], r: [PI / 2, 0, 0], p: [0.27, 1.27, 0.29], c: "belly" },
    { s: "cone", d: [0.07, 0.2, 8], r: [PI, 0, 0], p: [0.07, 1.08, 0.35], c: "beak" },
    { g: "tufts", s: "sphere", d: [0.3], sc: [0.35, 1.3, 0.75], p: [0.5, 0.92, 0], c: "tufts" },
    { g: "tufts", s: "sphere", d: [0.3], sc: [0.35, 1.3, 0.8], p: [-0.5, 0.92, 0], c: "tufts" },
    { g: "tufts", s: "torus", d: [0.26, 0.055, 6, 10, PI / 2], r: [0, 0, PI / 2], p: [-0.12, 1.84, 0], c: "tufts" },
    { g: "tufts", s: "torus", d: [0.26, 0.055, 6, 10, PI / 2], p: [0.12, 1.84, 0], c: "tufts" },
    { g: "eyeA", s: "sphere", d: [0.16], sc: [1, 1, 0.3], p: [-0.16, 1.27, 0.34], c: "light" },
    { g: "eyeA", s: "sphere", d: [0.065], sc: [1, 1, 0.4], p: [-0.12, 1.27, 0.38], c: "pupil" },
    { g: "eyeB", s: "sphere", d: [0.16], sc: [1, 1, 0.3], p: [0.29, 1.27, 0.325], c: "light" },
    { g: "eyeB", s: "sphere", d: [0.065], sc: [1, 1, 0.4], p: [0.33, 1.27, 0.365], c: "pupil" },
    ...hands("tufts"),
  ],
  chains: [{ group: "body", strands: [{ at: [-0.56, 0.32, 0], offs: [[-0.08, -0.04, 0], [-0.07, -0.03, 0], [-0.06, -0.02, 0]] }],
    r: [0.07, 0.09, 0.1], c: "tufts", grav: 3 }],
  feet: { r: 0.11, sep: 0.32, c: "beak", sc: [1.3, 0.5, 1.1], toes: [-0.6, 0, 0.6], toeR: 0.045, toeReach: 0.15 },
  face: [0.07, 1.27, 0.37],
  win: "slowBlink", ko: "boxTip",
};

const hop = {
  id: "hop", name: "Hop", tag: "odd", pers: "boing",
  bodyClass: "wide squat body, low wide head (frog)", signature: "two round eye domes on the head corners",
  faceLight: "the eyes", trailing: "a back toe-chain (a sticky tongue on the win only)",
  winText: "catches a fly with its tongue", koText: "bounces once, lands on its back, legs kick",
  colors: { body: "#d7efb6", belly: "#f4f2df", mouth: "#93b57a", toes: "#ddccf4", fly: "#8a8476", light: "#fffbe2" },
  groups: {
    body: { hull: true },
    tongue: { pivot: [0.36, 1.05, 0.22], hidden: true, soft: true },
    hands: HANDS_GROUP,
  },
  parts: [
    { s: "sphere", d: [0.46], sc: [1.35, 0.95, 0.9], p: [0, 0.5, 0], c: "body" },
    { s: "sphere", d: [0.3], sc: [0.9, 0.9, 0.4], p: [0.1, 0.5, 0.33], c: "belly" },
    { s: "sphere", d: [0.4], sc: [1.92, 0.65, 0.95], p: [0, 1.15, 0], c: "body" },
    { s: "sphere", d: [0.24], p: [-0.46, 1.51, 0], c: "body" },
    { s: "sphere", d: [0.24], p: [0.46, 1.51, 0], c: "body" },
    { s: "sphere", d: [0.12], sc: [1, 1, 0.5], p: [-0.46, 1.29, 0.22], c: "light" },
    { s: "sphere", d: [0.12], sc: [1, 1, 0.5], p: [0.46, 1.29, 0.22], c: "light" },
    { s: "torus", d: [0.36, 0.022, 4, 16, PI * 0.6], r: [0, 0, PI * 1.2], p: [0.02, 1.36, 0.35], c: "mouth" },
    { g: "tongue", s: "cyl", d: [0.045, 0.045, 1, 8], r: [0, 0, -PI / 2], p: [0.86, 1.05, 0.22], c: "toes" },
    { g: "tongue", s: "sphere", d: [0.08], p: [1.36, 1.05, 0.22], c: "toes" },
    { g: "tongue", s: "sphere", d: [0.06], p: [1.4, 1.1, 0.24], c: "fly" },
    ...hands("toes"),
  ],
  chains: [{ group: "body", strands: [{ at: [-0.5, 0.26, 0], offs: [[-0.08, -0.06, 0], [-0.07, -0.04, 0], [-0.06, -0.02, 0]] }],
    r: [0.05, 0.05, 0.075], c: "toes", grav: 3 }],
  feet: { r: 0.12, sep: 0.5, c: "toes", sc: [1.4, 0.5, 1.2], toes: [-0.75, 0, 0.75], toeR: 0.06, toeReach: 0.19 },
  face: [0, 1.29, 0.3],
  win: "flyCatch", ko: "backKick",
};

// ---------------------------------------------------------------------------------------------
// Direction 4: Wind-ups
// ---------------------------------------------------------------------------------------------
const finFins = [0, (2 * PI) / 3, (-2 * PI) / 3].map((orbit) => ({
  s: "shape", pts: [[0, 0], [0.36, -0.1], [0.05, 0.5]], depth: 0.05, p: [0.27, 0.1, -0.025], orbit, c: "fins",
}));

const fin = {
  id: "fin", name: "Fin", tag: "", pers: "boing",
  bodyClass: "tall wedge, tin rocket", signature: "three fins at the base, nose cone",
  faceLight: "round porthole", trailing: "exhaust puff chain",
  winText: "short wobbly hover", koText: "tips over, fins up, one puff",
  colors: { body: "#f2ecd5", fins: "#c3e8d2", metal: "#e3d7a6", puff: "#eef0ee", light: "#fff9e0" },
  groups: { body: { hull: true }, hands: HANDS_GROUP },
  parts: [
    { s: "cyl", d: [0.33, 0.33, 0.95, 22], p: [0, 0.78, 0], c: "body" },
    { s: "cone", d: [0.33, 0.64, 22], p: [0, 1.57, 0], c: "body" },
    { s: "sphere", d: [0.06], p: [0, 1.9, 0], c: "fins" },
    { s: "cyl", d: [0.34, 0.34, 0.08, 22], p: [0, 0.5, 0], c: "fins" },
    { s: "cyl", d: [0.22, 0.28, 0.18, 16], p: [0, 0.21, 0], c: "metal" },
    { s: "sphere", d: [0.035], sc: [1, 1, 0.5], p: [-0.18, 0.72, 0.27], c: "metal" },
    { s: "sphere", d: [0.05], sc: [1, 0.7, 0.4], p: [0.2, 1.36, 0.22], c: "fins" },
    { s: "cyl", d: [0.17, 0.17, 0.03, 22], r: [PI / 2, 0, 0], p: [0.05, 1.08, 0.33], c: "light" },
    { s: "torus", d: [0.185, 0.035, 6, 24], p: [0.05, 1.08, 0.345], c: "metal" },
    ...finFins,
    ...hands("metal"),
  ],
  chains: [{ group: "body", strands: [{ at: [-0.08, 0.1, 0], offs: [[-0.1, -0.02, 0], [-0.11, 0, 0], [-0.12, 0.03, 0], [-0.12, 0.05, 0]] }],
    r: [0.06, 0.13], c: "puff", grav: -1 }],
  feet: null,
  face: [0.05, 1.08, 0.36],
  win: "wobblyHover", ko: "finsUp",
};

const drum = {
  id: "drum", name: "Drum", tag: "", pers: "slab",
  bodyClass: "short tin drum on legs, seen from the side", signature: "two drumsticks crossed in an X behind it",
  faceLight: "two dots", trailing: "the drum cord",
  winText: "one drum roll", koText: "tips onto its side and rocks in place",
  colors: { body: "#efdc9a", rim: "#e3d6f4", lace: "#f8f4e4", sticks: "#e3d6f4", light: "#fffbea" },
  groups: {
    body: { hull: true },
    sticks: { pivot: [0, 1.62, -0.3], hull: true, soft: true },
    hands: HANDS_GROUP,
  },
  parts: [
    { s: "cyl", d: [0.52, 0.52, 1.14, 24], p: [0, 1.14, 0], c: "body" },
    { s: "torus", d: [0.53, 0.05, 6, 24], r: [PI / 2, 0, 0], p: [0, 0.6, 0], c: "rim" },
    { s: "torus", d: [0.53, 0.05, 6, 24], r: [PI / 2, 0, 0], p: [0, 1.68, 0], c: "rim" },
    { s: "cyl", d: [0.018, 0.018, 0.96, 5], r: [0, 0, 0.19], p: [0, 1.14, 0.545], orbit: -1.05, c: "lace" },
    { s: "cyl", d: [0.018, 0.018, 0.96, 5], r: [0, 0, -0.19], p: [0, 1.14, 0.545], orbit: -0.7, c: "lace" },
    { s: "cyl", d: [0.018, 0.018, 0.96, 5], r: [0, 0, 0.19], p: [0, 1.14, 0.545], orbit: -0.35, c: "lace" },
    { s: "cyl", d: [0.018, 0.018, 0.96, 5], r: [0, 0, -0.19], p: [0, 1.14, 0.545], orbit: 0, c: "lace" },
    { s: "cyl", d: [0.018, 0.018, 0.96, 5], r: [0, 0, 0.19], p: [0, 1.14, 0.545], orbit: 0.35, c: "lace" },
    { s: "cyl", d: [0.018, 0.018, 0.96, 5], r: [0, 0, -0.19], p: [0, 1.14, 0.545], orbit: 0.7, c: "lace" },
    { s: "cyl", d: [0.018, 0.018, 0.96, 5], r: [0, 0, 0.19], p: [0, 1.14, 0.545], orbit: 1.05, c: "lace" },
    { s: "sphere", d: [0.1], sc: [1, 1, 0.4], p: [-0.06, 1.15, 0.56], c: "light" },
    { s: "sphere", d: [0.1], sc: [1, 1, 0.4], p: [0.22, 1.15, 0.53], c: "light" },
    { g: "sticks", s: "cyl", d: [0.035, 0.03, 1.4, 8], r: [0, 0, 1.0], p: [0, 1.62, -0.3], c: "sticks" },
    { g: "sticks", s: "cyl", d: [0.035, 0.03, 1.4, 8], r: [0, 0, -1.0], p: [0, 1.62, -0.3], c: "sticks" },
    { g: "sticks", s: "sphere", d: [0.07], p: [-0.59, 2.0, -0.3], c: "sticks" },
    { g: "sticks", s: "sphere", d: [0.07], p: [0.59, 2.0, -0.3], c: "sticks" },
    ...hands("lace"),
  ],
  chains: [{ group: "body", strands: [{ at: [-0.53, 0.9, 0], offs: [[-0.06, -0.08, 0], [-0.03, -0.1, 0], [-0.01, -0.1, 0], [0, -0.09, 0]] }],
    r: [0.03, 0.03, 0.03, 0.075], c: "sticks", grav: 5 }],
  feet: { r: 0.11, sep: 0.5, c: "rim", sc: [1.2, 0.6, 1.2], leg: 0.56, legC: "rim" },
  face: [0.08, 1.15, 0.56],
  win: "drumroll", ko: "sideRock",
};

const boxer = {
  id: "boxer", name: "Boxer", tag: "cool", pers: "snap",
  bodyClass: "wide block, tin robot", signature: "the big wind-up key on its back and one antenna",
  faceLight: "a square-ended visor slot", trailing: "the antenna ball",
  winText: "jerky raise of one arm", koText: "key slows, it winds down and falls forward, key turns once",
  colors: { body: "#d0e9dc", body2: "#a8cdbb", key: "#eadb9e", dark: "#46564e", light: "#fffae0" },
  groups: {
    body: { hull: true },
    key: { pivot: [-0.72, 0.75, 0], hull: true, soft: true, spin: 3 },
    armF: { pivot: [0.5, 1.0, 0], hull: true },
    armB: { pivot: [-0.5, 1.0, 0], hull: true },
  },
  parts: [
    { s: "rbox", d: [1.0, 0.9, 0.7, 0.08], p: [0, 0.65, 0], c: "body" },
    { s: "rbox", d: [0.78, 0.6, 0.62, 0.07], p: [0, 1.42, 0], c: "body" },
    { s: "cyl", d: [0.15, 0.15, 0.1, 12], p: [0, 1.1, 0], c: "body2" },
    { s: "box", d: [0.5, 0.3, 0.02], p: [0, 0.66, 0.355], c: "body2" },
    { s: "sphere", d: [0.035], p: [0.4, 0.96, 0.355], c: "body2" },
    { s: "sphere", d: [0.035], p: [-0.4, 0.96, 0.355], c: "body2" },
    { s: "sphere", d: [0.035], p: [0.4, 0.34, 0.355], c: "body2" },
    { s: "sphere", d: [0.035], p: [-0.4, 0.34, 0.355], c: "body2" },
    { s: "sphere", d: [0.06], sc: [1, 1, 0.4], p: [-0.22, 0.5, 0.35], c: "body2" },
    { s: "box", d: [0.62, 0.29, 0.02], p: [0.04, 1.28, 0.315], c: "dark" },
    { s: "box", d: [0.52, 0.19, 0.02], p: [0.04, 1.28, 0.325], c: "light" },
    { g: "key", s: "cyl", d: [0.045, 0.045, 0.28, 8], r: [0, 0, PI / 2], p: [-0.62, 0.75, 0], c: "key" },
    { g: "key", s: "torus", d: [0.12, 0.045, 6, 16], r: [0, PI / 2, 0], p: [-0.8, 0.75, 0.13], c: "key" },
    { g: "key", s: "torus", d: [0.12, 0.045, 6, 16], r: [0, PI / 2, 0], p: [-0.8, 0.75, -0.13], c: "key" },
    { g: "armF", s: "box", d: [0.16, 0.46, 0.22], p: [0.59, 0.76, 0], c: "body2" },
    { g: "armF", s: "rbox", d: [0.22, 0.22, 0.26, 0.06], p: [0.59, 0.45, 0], c: "body" },
    { g: "armB", s: "box", d: [0.16, 0.46, 0.22], p: [-0.59, 0.76, 0], c: "body2" },
    { g: "armB", s: "rbox", d: [0.22, 0.22, 0.26, 0.06], p: [-0.59, 0.45, 0], c: "body" },
  ],
  chains: [{ group: "body", strands: [{ at: [0.06, 1.72, 0], offs: [[0, 0.12, 0], [0, 0.12, 0], [0, 0.11, 0]] }],
    r: [0.026, 0.026, 0.1], cs: ["body2", "body2", "key"], grav: 1 }],
  feet: { box: [0.26, 0.12, 0.32], sep: 0.28, c: "body2" },
  face: [0.04, 1.28, 0.34],
  win: "armRaise", ko: "windDown",
};

const tock = {
  id: "tock", name: "Tock", tag: "odd", pers: "drift",
  bodyClass: "small body, tall tin bird", signature: "tall crest and beak",
  faceLight: "two dots", trailing: "a tail feather chain",
  winText: "pecks the floor twice", koText: "tips over slowly, legs up, a spring boing",
  colors: { body: "#ddd1f2", body2: "#c6b6e6", crest: "#ecd994", light: "#fffae4" },
  groups: {
    body: { hull: true },
    crest: { pivot: [0.08, 1.68, 0], hull: true, sway: 0.35 },
    hands: HANDS_GROUP,
  },
  parts: [
    { s: "sphere", d: [0.43], sc: [1, 1.15, 0.95], p: [-0.02, 0.74, 0], c: "body" },
    { s: "sphere", d: [0.25], p: [0.03, 1.14, 0], c: "body" },
    { s: "sphere", d: [0.3], p: [0.06, 1.42, 0], c: "body" },
    { s: "cone", d: [0.08, 0.18, 10], r: [0, 0, -PI / 2], p: [0.42, 1.34, 0], c: "crest" },
    { s: "torus", d: [0.43, 0.022, 6, 28], r: [PI / 2, 0, 0], p: [-0.02, 0.74, 0], c: "body2" },
    { s: "sphere", d: [0.2], sc: [1.3, 0.7, 0.4], p: [-0.14, 0.82, 0.37], c: "body2" },
    { s: "sphere", d: [0.03], p: [-0.3, 0.52, 0.33], c: "body2" },
    { s: "sphere", d: [0.1], sc: [1, 1, 0.5], p: [-0.03, 1.29, 0.27], c: "light" },
    { s: "sphere", d: [0.1], sc: [1, 1, 0.5], p: [0.23, 1.29, 0.22], c: "light" },
    { g: "crest", s: "capsule", d: [0.045, 0.26], r: [0, 0, 0.35], p: [-0.04, 1.82, 0], c: "crest" },
    { g: "crest", s: "capsule", d: [0.045, 0.3], p: [0.08, 1.85, 0], c: "crest" },
    { g: "crest", s: "capsule", d: [0.045, 0.26], r: [0, 0, -0.35], p: [0.2, 1.82, 0], c: "crest" },
    ...hands("body2"),
  ],
  chains: [{ group: "body", strands: [{ at: [-0.42, 0.74, 0], offs: [[-0.1, 0.04, 0], [-0.09, 0.06, 0], [-0.08, 0.07, 0], [-0.06, 0.08, 0]] }],
    r: [0.05, 0.08], c: "crest", grav: 0 }],
  feet: { r: 0.1, sep: 0.16, c: "crest", sc: [1.5, 0.5, 1.1], leg: 0.28, legC: "body2" },
  face: [0.1, 1.29, 0.28],
  win: "peck", ko: "slowTip",
};

export const DIRECTIONS = [
  { id: "lantern", name: "Lantern Folk", short: "LANTERN", idea: "the light is the character", fighters: [taper, bulb, lug, fizz] },
  { id: "masks", name: "Signal Masks", short: "MASKS", idea: "cool by not trying", fighters: [crescentF, keyholeF, starF, leafF] },
  { id: "critters", name: "Tower Critters", short: "CRITTERS", idea: "things in the walls", fighters: [gecko, moth, owl, hop] },
  { id: "windups", name: "Wind-ups", short: "WIND-UPS", idea: "tin toys from the attic", fighters: [fin, drum, boxer, tock] },
];

// Shared numbers from section 1 (21 px per unit at the 411 px frame).
export const RULES = Object.freeze({
  unitPx: 21,
  hitW: 1.1,
  hitH: 1.9,
  muzzle: Object.freeze([0.75, 1.15]),
  zoneH: Object.freeze([36, 44]),
  zoneW: Object.freeze([18, 30]),
  iouMax: 0.7,
  ratioGap: 0.1,
  contrastMin: 7,
  faceOverBody: 1.5,
  drawTarget: 12,
  drawCap: 16,
  triCap: 6000,
  hueGapDeg: 40,
  teamHues: Object.freeze([3, 212]),
});
