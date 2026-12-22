import { describe, expect, it } from "vitest";
import { RULES, UI_COLORS, contrastOnBg, deltaE2000, relLumHex } from "../src/hero/lantern/rules.js";
import {
  COLORS,
  HIT,
  KIN,
  SPACE,
  TEAM_COLORS,
  TYPE,
  displayFont,
  font,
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
