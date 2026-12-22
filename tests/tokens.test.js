import { describe, expect, it } from "vitest";
import { RULES, UI_COLORS, contrastOnBg, deltaE2000, relLumHex } from "../src/hero/lantern/rules.js";
import {
  COLORS,
  EASE,
  GRID,
  HIT,
  KIN,
  MOTION,
  RADII,
  SPACE,
  TEAM_COLORS,
  TYPE,
  colX,
  designBoxTransform,
  displayFont,
  font,
  fontPx,
  span,
  textFont,
  trackingPx,
  typeScale,
  withAlpha,
} from "../src/theme/tokens.js";

const HEX = /^#[0-9a-f]{6}$/i;
const RGBA = /^rgba\(\d+, \d+, \d+, (0|1|0?\.\d+)\)$/;

describe("design tokens", () => {
  it("defines every colour as hex or rgba", () => {
    for (const [name, value] of Object.entries(COLORS)) {
      expect(HEX.test(value) || RGBA.test(value), `${name}=${value}`).toBe(true);
    }
    expect(TEAM_COLORS[0].main).toBe(COLORS.p1);
    expect(TEAM_COLORS[1].main).toBe(COLORS.p2);
  });

  it("keeps the type scale descending and never below the 11 px floor", () => {
    expect(TYPE.d0).toBeGreaterThan(TYPE.d1);
    expect(TYPE.d1).toBeGreaterThan(TYPE.d2);
    expect(TYPE.d2).toBeGreaterThan(TYPE.t1);
    expect(TYPE.t1).toBeGreaterThan(TYPE.t2);
    expect(TYPE.t2).toBeGreaterThanOrEqual(TYPE.min);
    expect(font(600, 4).startsWith(`600 ${TYPE.min}px`)).toBe(true);
  });

  it("builds canvas font strings from the two families", () => {
    expect(displayFont(32)).toBe('700 32px "Chakra Petch", "Trebuchet MS", Arial, sans-serif');
    expect(textFont(16)).toBe('600 16px Inter, "Segoe UI", Roboto, Arial, sans-serif');
    expect(trackingPx(32)).toBe(3);
  });

  it("meets the touch rules: 48 px targets, 8 px gaps, 40 px edge strips", () => {
    expect(HIT.min).toBeGreaterThanOrEqual(48);
    expect(HIT.gap).toBeGreaterThanOrEqual(8);
    expect(HIT.primary).toBeGreaterThanOrEqual(56);
    expect(SPACE.noTapX).toBeGreaterThanOrEqual(40);
  });

  it("scales type with the viewport height inside a legible band", () => {
    expect(typeScale(411)).toBe(1);
    expect(typeScale(390)).toBeCloseTo(0.949, 2);
    expect(typeScale(200)).toBe(0.85);
    expect(typeScale(2000)).toBe(1.3);
    expect(typeScale("x")).toBe(1);
  });

  it("converts hex to rgba and leaves other strings alone", () => {
    expect(withAlpha("#5ef0b8", 0.5)).toBe("rgba(94, 240, 184, 0.5)");
    expect(withAlpha("rgba(1, 2, 3, 0.4)", 0.9)).toBe("rgba(1, 2, 3, 0.4)");
  });

  it("keeps the values that the match and pinned tests read (Phase 8 tokens are additive)", () => {
    expect(COLORS).toMatchObject({
      bg: "#05060a",
      surface: "rgba(255, 255, 255, 0.03)",
      surface2: "rgba(255, 255, 255, 0.06)",
      line: "rgba(255, 255, 255, 0.12)",
      lineStrong: "rgba(255, 255, 255, 0.22)",
      text: "#e8ecf4",
      muted: "#8e97a8",
      dim: "#5d6577",
      accent: "#5ef0b8",
      accentGlow: "rgba(94, 240, 184, 0.45)",
    });
    expect(TYPE).toMatchObject({ d0: 56, d1: 32, d2: 24, t1: 16, t2: 12, min: 11, trackCaps: 0.1 });
    expect(HIT).toMatchObject({ min: 48, gap: 8, primary: 64, secondary: 48, compact: 40 });
    expect(RADII).toEqual({ panel: 14, control: 12 });
    expect(MOTION).toMatchObject({ pressMs: 90, releaseMs: 180, revealMs: 300, fadeMs: 150, pressScale: 0.96 });
  });

  it("adds the Phase 8 colour, hit and motion tokens", () => {
    expect(COLORS).toMatchObject({
      surface3: "rgba(255, 255, 255, 0.10)",
      dialog: "#0d0f15",
      scrim: "rgba(5, 6, 10, 0.82)",
      floorGlow: "rgba(255, 255, 255, 0.06)",
      accentSoft: "rgba(94, 240, 184, 0.12)",
      accentBase: "rgba(6, 17, 13, 0.30)",
    });
    expect(HIT).toMatchObject({ touch: 56, touchGap: 10, row: 56, hero: 88 });
    expect(MOTION).toMatchObject({ baseMs: 250, slowMs: 400, holdMs: 2000, risePx: 8 });
    expect(TYPE).toMatchObject({ trackDisplay: 0.12, floorReal: 12, kMax: 1.142, bodyLine: 26 });
  });

  it("lays out 12 columns from 48 to 840", () => {
    expect(GRID).toMatchObject({ left: 48, right: 840, col: 44, gutter: 24, bandTop: 20, bandBottom: 76, top: 96, bottom: 384, row: 12 });
    expect(colX(0)).toBe(GRID.left);
    expect(colX(2)).toBe(184);
    expect(colX(11) + GRID.col).toBe(GRID.right);
    expect([2, 3, 4, 6, 8].map(span)).toEqual([112, 180, 248, 384, 520]);
    expect(colX(0) + span(12)).toBe(GRID.right);
  });

  it("renders every type token at its own value in real px at the three check sizes", () => {
    for (const [w, h] of [[891, 411], [844, 390], [800, 360]]) {
      const { scale } = designBoxTransform(w, h);
      for (const token of [TYPE.d1, TYPE.d2, TYPE.t1, TYPE.t2]) {
        expect(Math.abs(fontPx(token, scale) - token), `${token} at ${w}x${h}`).toBeLessThanOrEqual(0.5);
      }
      expect(fontPx(TYPE.t2, scale)).toBeGreaterThanOrEqual(TYPE.floorReal);
    }
    // Above the design box the type grows with it; below 800x360 k stays at kMax and the text shrinks.
    expect(fontPx(TYPE.t1, 2)).toBe(32);
    expect(fontPx(TYPE.t1, 0.5)).toBe(Math.round(TYPE.t1 * TYPE.kMax * 0.5 * 2) / 2);
    expect(fontPx(TYPE.t1, 0.9473) % 0.5).toBe(0);
  });

  it("eases from 0 to 1 and clamps outside that range", () => {
    for (const ease of Object.values(EASE)) {
      expect(ease(0)).toBe(0);
      expect(ease(1)).toBe(1);
      expect(ease(-1)).toBe(0);
      expect(ease(2)).toBe(1);
    }
    expect(EASE.outQuad(0.5)).toBe(0.75);
    expect(EASE.outQuart(0.5)).toBe(0.9375);
    expect(EASE.inOutCubic(0.5)).toBe(0.5);
    expect(EASE.inOutCubic(0.25)).toBe(0.0625);
  });
});

// DDC 2.1 and 7.3: kin tints measured with CIEDE2000 and contrast on the arena black.
describe("kin tints", () => {
  const kins = Object.entries(KIN);

  it("lists the nine kins in shelf order as hex", () => {
    expect(Object.keys(KIN)).toEqual(["wick", "filament", "oil", "strike", "moss", "glowbug", "spore", "paper", "prism"]);
    for (const [name, hex] of kins) expect(HEX.test(hex), name).toBe(true);
  });

  it("keeps delta E 12 or more between any two kins", () => {
    let min = Infinity;
    for (let i = 0; i < kins.length; i += 1) {
      for (let j = i + 1; j < kins.length; j += 1) {
        const d = deltaE2000(kins[i][1], kins[j][1]);
        expect(d, `${kins[i][0]}-${kins[j][0]}`).toBeGreaterThanOrEqual(RULES.kinDeltaE);
        min = Math.min(min, d);
      }
    }
    // the T-66 script measured 12.3
    expect(min).toBeCloseTo(12.3, 1);
  });

  it("keeps every kin 20 or more from the accent and both team colours", () => {
    for (const [name, hex] of kins) {
      for (const [ui, uiHex] of Object.entries(UI_COLORS)) {
        expect(deltaE2000(hex, uiHex), `${name}-${ui}`).toBeGreaterThanOrEqual(RULES.uiDeltaE);
      }
    }
  });

  it("gives every kin 7 : 1 or more on the arena black", () => {
    for (const [name, hex] of kins) {
      expect(contrastOnBg(relLumHex(hex)), name).toBeGreaterThanOrEqual(RULES.contrastMin);
    }
  });

  it("measures delta E symmetrically and 0 for one colour", () => {
    expect(deltaE2000(COLORS.accent, COLORS.accent)).toBe(0);
    expect(deltaE2000(COLORS.p1, COLORS.p2)).toBeCloseTo(deltaE2000(COLORS.p2, COLORS.p1), 6);
  });
});
