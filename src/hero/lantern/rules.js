import { COLORS } from "../../theme/tokens.js";

// Numbers that the heroes, the match and the pictures share, and the colour maths of the checks. DDC is
// harness/DESIGN-DIRECTION-CHARACTERS.md. Pure: runs in Node.

export const RULES = Object.freeze({
  unitPx: 21, // px per unit on the 411 px design frame
  hitW: 1.1,
  hitH: 1.9,
  muzzle: Object.freeze({ x: 0.75, y: 1.15 }), // where every shot leaves, from the feet
  contrastMin: 7,
  uiDeltaE: 20, // the tint of a hero keeps this far from the accent and both team colours
  bodyLift: 0.5, // the most light a puff of dust or a body sends back in a match
  rimPx: 2, // team rim width at match size
});

export const UI_COLORS = Object.freeze({ accent: COLORS.accent, p1: COLORS.p1, p2: COLORS.p2 });

// --- colour maths ---------------------------------------------------------------------------

function hexToRgb(hex) {
  const v = parseInt(String(hex).replace("#", ""), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

const toLinear = (c8) => {
  const c = c8 / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

// Relative luminance of linear RGB in 0..1.
function relLum(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function relLumHex(hex) {
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  return relLum(r, g, b);
}

const BG_LUM = relLumHex(COLORS.bg);

// Contrast of a luminance against the arena black (DDC 2.2).
export function contrastOnBg(lum) {
  return (lum + 0.05) / (BG_LUM + 0.05);
}

function hexToLab(hex) {
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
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
