import * as THREE from "three";
import { COLORS } from "../../theme/tokens.js";

// Lantern Folk numbers and the one measure method (harness/DESIGN-DIRECTION-CHARACTERS.md, cited DDC).
// DDC 1 (principles), 2.1 (tokens), 2.2 (measure method), 2.3 (silhouettes), 3.1 (rig), 4.3 (light timing).
// Pure helpers run in Node. `measureRig` needs a WebGL renderer (dev page or browser check).

export const ROLES = Object.freeze(["body", "signature", "face", "soft", "trailing"]);

export const RULES = Object.freeze({
  unitPx: 21, // px per unit on the 411 px design frame
  hitW: 1.1,
  hitH: 1.9,
  muzzle: Object.freeze({ x: 0.75, y: 1.15 }),
  faceY: 1.15,
  faceTol: 0.15,
  zoneH: Object.freeze([36, 44]),
  zoneW: Object.freeze([18, 30]),
  zoneRoles: Object.freeze(["body", "signature", "face"]),
  softTopPx: 50, // soft parts end 50 px above the feet or lower
  softWidthPx: 6, // ... and are 6 px wide or less, or
  softOpacity: 0.6, // ... have opacity 0.6 or less
  signatureBreakPx: 8,
  contrastMin: 7,
  faceOverBody: 1.5,
  drawTarget: 12,
  drawCap: 16,
  triCap: 6000,
  iouCrossClass: 0.7,
  iouRatioOver: 0.6, // cross-class pairs over this IoU need width/height ratios 10 % apart
  ratioGap: 0.1,
  iouSameClass: 0.75,
  iouSignature: 0.5,
  signatureCentrePx: 6,
  perClassMax: 6,
  chromaMax: 15, // one colour over this chroma per creature: its kin tint
  faceCoreLum: 0.85,
  kinDeltaE: 12,
  uiDeltaE: 20, // kin tints and paints keep this far from the accent and both team colours
  paintDeltaE: 6,
  // light timing (DDC 4.3); the motion module drives the curve, the rig applies the level
  faceFlare: 1.7, // face light level in a reveal
  faceFlareReduced: 1.3, // reduceFlashing ramp target
  faceDark: 0.6, // own creature in the dark
  bodyLift: 0.5, // body emissive at reveal 1 (light shines through the glass), under the face level
  rimPx: 2, // team rim width at match size
  measureScale: 4, // the 2.2 render is 4 x match size
});

export const UI_COLORS = Object.freeze({ accent: COLORS.accent, p1: COLORS.p1, p2: COLORS.p2 });

// Paints (DDC 6.8): recolour body (shell) parts only. "default" keeps the creature's own body colour.
export const PAINTS = Object.freeze({
  default: null,
  mint: "#e2efe4",
  lavender: "#ddd2f5",
  lemon: "#f3ecb8",
  coral: "#f6d0b8",
  sky: "#d2e4ec",
  bone: "#e6e6e6",
});

// --- colour maths ---------------------------------------------------------------------------

export function hexToRgb(hex) {
  const v = parseInt(String(hex).replace("#", ""), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

const toLinear = (c8) => {
  const c = c8 / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

// Relative luminance of linear RGB in 0..1.
export function relLum(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function relLumHex(hex) {
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  return relLum(r, g, b);
}

export const BG_LUM = relLumHex(COLORS.bg);

// Contrast of a luminance against the arena black (DDC 2.2).
export function contrastOnBg(lum) {
  return (lum + 0.05) / (BG_LUM + 0.05);
}

export function hexToLab(hex) {
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

export function chroma(hex) {
  const [, a, b] = hexToLab(hex);
  return Math.hypot(a, b);
}

const rad = (deg) => (deg * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

// CIEDE2000 colour difference between two hex colours.
export function deltaE2000(hexA, hexB) {
  const [L1, a1, b1] = hexToLab(hexA);
  const [L2, a2, b2] = hexToLab(hexB);
  const C1 = Math.hypot(a1, b1);
  const C2 = Math.hypot(a2, b2);
  const Cb7 = ((C1 + C2) / 2) ** 7;
  const G = 0.5 * (1 - Math.sqrt(Cb7 / (Cb7 + 25 ** 7)));
  const a1p = (1 + G) * a1;
  const a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1);
  const C2p = Math.hypot(a2p, b2);
  const h1p = (deg(Math.atan2(b1, a1p)) + 360) % 360;
  const h2p = (deg(Math.atan2(b2, a2p)) + 360) % 360;
  const dL = L2 - L1;
  const dC = C2p - C1p;
  let dh = h2p - h1p;
  if (C1p * C2p === 0) dh = 0;
  else if (dh > 180) dh -= 360;
  else if (dh < -180) dh += 360;
  const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin(rad(dh / 2));
  const Lb = (L1 + L2) / 2;
  const Cbp = (C1p + C2p) / 2;
  let hb;
  if (C1p * C2p === 0) hb = h1p + h2p;
  else if (Math.abs(h1p - h2p) <= 180) hb = (h1p + h2p) / 2;
  else if (h1p + h2p < 360) hb = (h1p + h2p + 360) / 2;
  else hb = (h1p + h2p - 360) / 2;
  const T = 1 - 0.17 * Math.cos(rad(hb - 30)) + 0.24 * Math.cos(rad(2 * hb))
    + 0.32 * Math.cos(rad(3 * hb + 6)) - 0.2 * Math.cos(rad(4 * hb - 63));
  const dTheta = 30 * Math.exp(-(((hb - 275) / 25) ** 2));
  const Cbp7 = Cbp ** 7;
  const RC = 2 * Math.sqrt(Cbp7 / (Cbp7 + 25 ** 7));
  const SL = 1 + (0.015 * (Lb - 50) ** 2) / Math.sqrt(20 + (Lb - 50) ** 2);
  const SC = 1 + 0.045 * Cbp;
  const SH = 1 + 0.015 * Cbp * T;
  const RT = -Math.sin(rad(2 * dTheta)) * RC;
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
}

// --- roster rules -----------------------------------------------------------------------------

// DDC 2.3: no two creatures share (body class, signature side, personality).
export function uniquenessKey(def) {
  return `${def.bodyClass}/${def.signatureSide}/${def.pers}`;
}

// --- pixel helpers (pure) ---------------------------------------------------------------------

export function median(values) {
  if (!values.length) return 0;
  const s = Float64Array.from(values).sort();
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// Bounding box of a 0/1 mask (row 0 = any edge; only sizes are used).
export function maskBox(mask, w, h) {
  let x0 = w;
  let x1 = -1;
  let y0 = h;
  let y1 = -1;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (!mask[y * w + x]) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return x1 < 0 ? { x0: 0, y0: 0, w: 0, h: 0 } : { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

export function iou(a, b) {
  let i = 0;
  let u = 0;
  for (let k = 0; k < a.length; k += 1) {
    if (a[k] && b[k]) i += 1;
    if (a[k] || b[k]) u += 1;
  }
  return u ? i / u : 0;
}

// --- the measure method (DDC 2.2; needs WebGL) --------------------------------------------------

const ROLE_CODE = { none: 0, body: 1, signature: 2, face: 3, soft: 4, trailing: 5, rim: 6 };
const CODE_STEP = 36; // 8-bit red value per role code

// Swaps every drawable of the rig to a flat role colour, renders, restores. Returns role codes per pixel.
// The rim is not a part role: in the 40 px pass (`zone`) hulls are hidden, so zones and silhouettes are
// the black fill of the parts only (as the options page measured them); in the 4 x pass a hull keeps its
// own material (it pushes the rim out) with the rim code, so rim pixels never count as body. Instance
// colours are switched off for the pass so a team bead keeps its role code. Everything is put back as it
// was, the caller's render target included. A material shared by several meshes (the rig's one hull) is
// saved once, so its colour comes back right.
function renderRoles(renderer, scene, cam, target, rig, zone, w, h) {
  const flat = new Map();
  const saved = [];
  const colors = new Map(); // material -> its own colour
  const hidden = [];
  const prevTarget = renderer.getRenderTarget();
  rig.root.traverse((o) => {
    if (!o.isMesh) return;
    const role = o.userData.role ?? "body";
    if (role === "rim") {
      if (zone) {
        if (o.visible) hidden.push(o);
        o.visible = false;
        return;
      }
      if (!colors.has(o.material)) colors.set(o.material, o.material.color.clone());
      o.material.color.setRGB((ROLE_CODE.rim * CODE_STEP) / 255, 0, 0, THREE.LinearSRGBColorSpace);
      return;
    }
    if (!flat.has(role)) {
      const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
      m.color.setRGB((ROLE_CODE[role] * CODE_STEP) / 255, 0, 0, THREE.LinearSRGBColorSpace);
      flat.set(role, m);
    }
    saved.push([o, o.material, o.isInstancedMesh ? o.instanceColor : null]);
    o.material = flat.get(role);
    if (o.isInstancedMesh) o.instanceColor = null;
  });
  const px = new Uint8Array(w * h * 4);
  scene.background = new THREE.Color(0, 0, 0);
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(scene, cam);
  renderer.readRenderTargetPixels(target, 0, 0, w, h, px);
  renderer.setRenderTarget(prevTarget);
  for (const [o, mat, instanceColor] of saved) {
    o.material = mat;
    if (instanceColor) o.instanceColor = instanceColor;
  }
  for (const [mat, color] of colors) mat.color.copy(color);
  for (const o of hidden) o.visible = true;
  for (const m of flat.values()) m.dispose();
  const codes = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i += 1) codes[i] = Math.round(px[i * 4] / CODE_STEP);
  return codes;
}

const maskOf = (codes, roles) => {
  const want = new Set(roles.map((r) => ROLE_CODE[r]));
  const m = new Uint8Array(codes.length);
  for (let i = 0; i < codes.length; i += 1) m[i] = want.has(codes[i]) ? 1 : 0;
  return m;
};

// Measures one rig by DDC 2.2. The rig is moved into a private scene for the call and put back
// (parent, position, reveal and the renderer's target restored; the rim is left at the match width).
// Pose: idle rest pose, facing +1, `setReveal(1)` (the frame 2 ticks after the shot tick, body lift on),
// match lights in the dark phase (hemi 0, sun 0, no point light near) = no light at all.
// Returns the DDC 2.1 rows plus the 40 px masks (`silhouette`, `signature`) for the IoU matrix.
export function measureRig(renderer, rig) {
  const parent = rig.root.parent;
  const prevTarget = renderer.getRenderTarget();
  const savedPos = rig.root.position.clone();
  const savedReveal = rig.state.reveal;
  const scene = new THREE.Scene();
  scene.add(rig.root);
  rig.root.position.set(0, 0, 0);
  rig.root.updateMatrixWorld(true);
  rig.setRimPx(RULES.rimPx, RULES.unitPx);
  rig.setReveal(1);

  // 4 x match size, for light and contrast
  const S = RULES.unitPx * RULES.measureScale;
  const BW = Math.round(2.8 * S);
  const BH = Math.round(2.9 * S);
  const big = new THREE.WebGLRenderTarget(BW, BH, { samples: 0 });
  const camBig = new THREE.OrthographicCamera(-1.4, 1.4, 2.7, -0.2, 0.1, 100);
  camBig.position.set(0, 0, 20);
  const color = new Uint8Array(BW * BH * 4);
  scene.background = new THREE.Color(COLORS.bg);
  renderer.setRenderTarget(big);
  renderer.clear();
  renderer.info.reset();
  const autoReset = renderer.info.autoReset;
  renderer.info.autoReset = false;
  renderer.render(scene, camBig);
  const calls = renderer.info.render.calls;
  const tris = renderer.info.render.triangles;
  renderer.info.autoReset = autoReset;
  renderer.readRenderTargetPixels(big, 0, 0, BW, BH, color);
  renderer.setRenderTarget(prevTarget);
  const codesBig = renderRoles(renderer, scene, camBig, big, rig, false, BW, BH);
  const lums = { body: [], face: [] };
  for (let i = 0; i < BW * BH; i += 1) {
    const code = codesBig[i];
    const list = code === ROLE_CODE.body ? lums.body : code === ROLE_CODE.face ? lums.face : null;
    if (list) list.push(relLum(color[i * 4] / 255, color[i * 4 + 1] / 255, color[i * 4 + 2] / 255));
  }
  const bodyLum = median(lums.body);
  const faceLum = median(lums.face);

  // match size (40 px hit box), feet on the bottom edge, for sizes and silhouettes
  const W = 96;
  const H = 64;
  const small = new THREE.WebGLRenderTarget(W, H, { samples: 0 });
  const cam = new THREE.OrthographicCamera(-W / 2 / RULES.unitPx, W / 2 / RULES.unitPx, H / RULES.unitPx, 0, 0.1, 100);
  cam.position.set(0, 0, 20);
  const codes = renderRoles(renderer, scene, cam, small, rig, true, W, H);
  const silhouette = maskOf(codes, ROLES);
  const zone = maskBox(maskOf(codes, RULES.zoneRoles), W, H);
  const drawn = maskBox(silhouette, W, H);
  const faceBox = maskBox(maskOf(codes, ["face"]), W, H);
  const signature = maskOf(codes, ["signature"]);
  const sigBox = maskBox(signature, W, H);
  // soft parts: the highest soft pixel, in px above the feet (row 0 of the read-back is the bottom)
  const softBox = maskBox(maskOf(codes, ["soft"]), W, H);

  big.dispose();
  small.dispose();
  rig.setReveal(savedReveal);
  rig.root.position.copy(savedPos);
  if (parent) parent.add(rig.root);
  else scene.remove(rig.root);

  return {
    calls,
    tris,
    bodyLum,
    faceLum,
    contrast: contrastOnBg(bodyLum),
    faceRatio: faceLum / Math.max(1e-6, bodyLum),
    zoneW: zone.w,
    zoneH: zone.h,
    ratio: zone.h ? zone.w / zone.h : 0,
    drawnW: drawn.w,
    drawnH: drawn.h,
    faceW: faceBox.w,
    faceH: faceBox.h,
    softTopPx: softBox.h ? softBox.y0 + softBox.h : 0,
    signatureCentre: sigBox.w ? [sigBox.x0 + sigBox.w / 2, sigBox.y0 + sigBox.h / 2] : null,
    mask: { w: W, h: H, silhouette, signature },
  };
}
