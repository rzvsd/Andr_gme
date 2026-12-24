import { describe, expect, it } from "vitest";
import { ROSTER } from "../src/hero/roster.js";
import { RULES, UI_COLORS, contrastOnBg, deltaE2000, relLumHex } from "../src/hero/lantern/rules.js";
import {
  BRAND,
  COLORS,
  EASE,
  GRID,
  HIT,
  LOBBY,
  MOTION,
  RADII,
  SPACE,
  TEAM_COLORS,
  TINTS,
  TYPE,
  bezier,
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
    expect(RADII).toEqual({ panel: 14, control: 12, tag: 10, bar: 5 });
    expect(MOTION).toMatchObject({ pressMs: 90, releaseMs: 180, revealMs: 300, fadeMs: 150, pressScale: 0.96 });
  });

  it("adds the Phase 8 colour, hit and motion tokens", () => {
    expect(COLORS).toMatchObject({
      surface3: "rgba(255, 255, 255, 0.10)",
      dialog: "#0d0f15",
      scrim: "rgba(5, 6, 10, 0.82)",
      floorGlow: "rgba(255, 255, 255, 0.06)",
      accentSoft: "rgba(94, 240, 184, 0.12)",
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
    // `back` makes a curve; every other entry is one.
    const curves = Object.entries(EASE).filter(([name]) => name !== "back");
    expect(curves.map(([name]) => name)).toEqual(["outQuad", "outQuart", "inOutCubic", "outQuint", "inCubic", "decel", "accel", "settle", "spring", "toss"]);
    for (const [name, ease] of [...curves, ["back(2)", EASE.back(2)]]) {
      expect(ease(0), name).toBe(0);
      expect(ease(1), name).toBe(1);
      expect(ease(-1), name).toBe(0);
      expect(ease(2), name).toBe(1);
      expect(ease("x"), name).toBe(0);
    }
    expect(EASE.outQuad(0.5)).toBe(0.75);
    expect(EASE.outQuart(0.5)).toBe(0.9375);
    expect(EASE.inOutCubic(0.5)).toBe(0.5);
    expect(EASE.inOutCubic(0.25)).toBe(0.0625);
    expect(EASE.outQuint(0.5)).toBe(0.96875);
    expect(EASE.inCubic(0.5)).toBe(0.125);
  });

  // harness/design/lobby.md 6. The match HUD and the pause overlay read the old names, which keep their values.
  it("adds the lobby motion tokens and keeps the old press values", () => {
    expect(MOTION).toMatchObject({
      tapInMs: 70, tapScale: 0.95, tapWide: 1.02, tapOutMs: 260, keySinkPx: 4,
      travelMs: 300, travelBackMs: 250, slideMs: 220, slidePx: 24, carryMs: 300, hopPx: 14, irisMs: 240, heroInMs: 140,
      sheetInMs: 220, sheetOutMs: 120, staggerMs: 40, popMs: 220, dropMs: 240, dropPx: 40, brandMs: 1000, lightsMs: 300,
      flyMs: 480, flyGapMs: 60, bumpMs: 180, bumpScale: 1.18, showMs: 1600, shineEveryMs: 6500, idleTurnMs: 4000,
      idleQuietMs: 60000, seenMs: 400,
    });
    expect(MOTION).toMatchObject({ pressMs: 90, releaseMs: 180, pressScale: 0.96, revealMs: 300, fadeMs: 150, baseMs: 250, slowMs: 400, holdMs: 2000, risePx: 8, flashMs: 600, walkMs: 1000, cheerMs: 1300 });
    expect(Object.isFrozen(MOTION)).toBe(true);
    // A press shows before its action may fire, and a release is slower than a press.
    expect(MOTION.tapInMs).toBeLessThan(MOTION.pressMs);
    expect(MOTION.tapOutMs).toBeGreaterThan(MOTION.tapInMs);
    // The whole reward show holds six stars: the last one lands inside it.
    expect(5 * MOTION.flyGapMs + MOTION.flyMs).toBeLessThan(MOTION.showMs);
  });

  it("has room for the whole reward show: the reveal, the stars, the coins, the ring and the next gift", () => {
    expect(MOTION).toMatchObject({ flyRoomMs: 300, coinGapMs: 45, tickGapMs: 45, giftPop: 1.45 });
    expect(LOBBY.fly).toMatchObject({ stars: 12, coins: 5 });
    const lastStar = MOTION.revealMs + MOTION.flyRoomMs;
    const lastCoin = lastStar + MOTION.flyGapMs * 2 + (LOBBY.fly.coins - 1) * MOTION.coinGapMs;
    expect(lastCoin + MOTION.flyMs + MOTION.bumpMs).toBeLessThanOrEqual(MOTION.showMs);
    expect(lastStar + MOTION.flyMs + MOTION.pressMs + MOTION.sheetOutMs + MOTION.popMs).toBeLessThanOrEqual(MOTION.showMs);
    // A toss is fast at both ends and slower at the top of its way.
    const speed = (t) => EASE.toss(t + 0.02) - EASE.toss(t - 0.02);
    expect(speed(0.1)).toBeGreaterThan(speed(0.5) * 1.5);
    expect(speed(0.9)).toBeGreaterThan(speed(0.5) * 1.5);
    expect(speed(0.5)).toBeGreaterThan(0);
  });

  it("back(c) follows 1 + (c + 1)(t - 1)^3 + c(t - 1)^2: one peak past 1, then down to 1 without ringing", () => {
    const peakOf = (ease) => {
      let peak = { t: 0, v: 0 };
      for (let i = 0; i <= 1000; i += 1) if (ease(i / 1000) > peak.v) peak = { t: i / 1000, v: ease(i / 1000) };
      return peak;
    };
    for (const c of [1, 1.70158, 4.3]) {
      const ease = EASE.back(c);
      for (const t of [0.1, 0.25, 0.5, 0.8]) expect(ease(t), `back(${c})(${t})`).toBeCloseTo(1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2, 12);
      // Up to the peak it only rises, after it it only falls, and it never goes under 1 again.
      const peak = peakOf(ease);
      expect(peak.t, `back(${c}) peak`).toBeCloseTo(1 - (2 * c) / (3 * (c + 1)), 2);
      for (let i = 1; i <= 1000; i += 1) {
        const [a, b] = [ease((i - 1) / 1000), ease(i / 1000)];
        if (i / 1000 <= peak.t) expect(b, `back(${c}) rises at ${i}`).toBeGreaterThanOrEqual(a);
        else {
          expect(b, `back(${c}) falls at ${i}`).toBeLessThanOrEqual(a);
          expect(b, `back(${c}) stays over 1 at ${i}`).toBeGreaterThanOrEqual(1);
        }
      }
    }
    // settle goes 10 % past (arrivals); spring 42 %, so a press at 0.95 peaks near 1.02 and rests at 1.
    expect(peakOf(EASE.settle).v).toBeCloseTo(1.1, 3);
    const spring = peakOf(EASE.spring);
    expect(spring.v).toBeCloseTo(1.419, 3);
    const height = (t) => MOTION.tapScale + (1 - MOTION.tapScale) * EASE.spring(t);
    expect(height(0)).toBe(MOTION.tapScale);
    expect(height(spring.t)).toBeCloseTo(1.021, 3);
    expect(height(1)).toBe(1);
    expect(spring.t * MOTION.tapOutMs).toBeGreaterThan(100); // the peak is seen: about 120 ms after the release
    expect(spring.t * MOTION.tapOutMs).toBeLessThan(140);
  });

  it("makes decel and accel from the cubic-bezier solver", () => {
    // The point of a cubic bezier at s = 0.5 is known: 0.375 (p1 + p2) + 0.125 on both axes.
    expect(EASE.decel(0.375 * (0.05 + 0.1) + 0.125)).toBeCloseTo(0.375 * (0.7 + 1) + 0.125, 6);
    expect(EASE.accel(0.375 * (0.3 + 0.8) + 0.125)).toBeCloseTo(0.375 * (0 + 0.15) + 0.125, 6);
    expect(bezier(0.05, 0.7, 0.1, 1)(0.3)).toBe(EASE.decel(0.3));
    expect(bezier(0.3, 0, 0.8, 0.15)(0.3)).toBe(EASE.accel(0.3));
    // decel is nearly there after a fifth of its time; accel has hardly left after half of it.
    expect(EASE.decel(0.2)).toBeGreaterThan(0.75);
    expect(EASE.accel(0.5)).toBeLessThan(0.2);
    for (let i = 1; i <= 200; i += 1) {
      expect(EASE.decel(i / 200), `decel ${i}`).toBeGreaterThanOrEqual(EASE.decel((i - 1) / 200));
      expect(EASE.accel(i / 200), `accel ${i}`).toBeGreaterThanOrEqual(EASE.accel((i - 1) / 200));
    }
  });
});

// The tint of each hero, measured with CIEDE2000 and contrast on the arena black.
describe("hero tints", () => {
  const tints = Object.entries(TINTS);

  it("has one hex per hero, in the order of the roster", () => {
    expect(Object.keys(TINTS)).toEqual(ROSTER.map((c) => c.id));
    for (const [id, hex] of tints) expect(HEX.test(hex), id).toBe(true);
  });

  it("keeps delta E 10 or more between any two heroes", () => {
    for (const [a, hexA] of tints) for (const [b, hexB] of tints) if (a < b) expect(deltaE2000(hexA, hexB), `${a}-${b}`).toBeGreaterThanOrEqual(10);
  });

  it("keeps every tint 20 or more from the accent and both team colours, and 7 : 1 on the arena black", () => {
    for (const [id, hex] of tints) {
      for (const [ui, uiHex] of Object.entries(UI_COLORS)) expect(deltaE2000(hex, uiHex), `${id}-${ui}`).toBeGreaterThanOrEqual(RULES.uiDeltaE);
      expect(contrastOnBg(relLumHex(hex)), id).toBeGreaterThanOrEqual(RULES.contrastMin);
    }
  });

  it("measures delta E symmetrically and 0 for one colour", () => {
    expect(deltaE2000(COLORS.accent, COLORS.accent)).toBe(0);
    expect(deltaE2000(COLORS.p1, COLORS.p2)).toBeCloseTo(deltaE2000(COLORS.p2, COLORS.p1), 6);
  });
});

// The lobby (harness/design/lobby.md 3, 4): the order of the cold start, the times of the life at rest, the paint.
describe("lobby tokens", () => {
  it("orders the cold start: eyes, wordmark, blink, lights, hero, the parts, PLAY, and the name where the wordmark was", () => {
    const order = ["eyesAtMs", "wordAtMs", "blinkAtMs", "lightsAtMs", "heroAtMs", "slotAtMs", "railAtMs", "cardAtMs", "bubbleAtMs", "playAtMs", "nameAtMs"];
    expect(Object.keys(BRAND)).toEqual([...order, "waitMs"]);
    for (let i = 1; i < order.length; i += 1) expect(BRAND[order[i]], order[i]).toBeGreaterThan(BRAND[order[i - 1]]);
    expect(BRAND.playAtMs + MOTION.popMs).toBe(MOTION.brandMs);
    // The name comes when the large wordmark is gone; the hero has landed on it by then.
    expect(BRAND.slotAtMs + MOTION.baseMs).toBeLessThanOrEqual(BRAND.nameAtMs);
    expect(BRAND.heroAtMs + MOTION.dropMs).toBeLessThan(BRAND.nameAtMs);
    expect(BRAND.heroAtMs - MOTION.tapInMs).toBeGreaterThanOrEqual(BRAND.blinkAtMs + MOTION.blinkMs); // blink, then shut
    expect(BRAND.blinkAtMs + MOTION.blinkMs).toBeLessThanOrEqual(BRAND.lightsAtMs); // the blink is over when the lights come
  });

  it("gives an actor at rest a turn that ends before the next one, and a poke run of two seconds", () => {
    for (const ms of [MOTION.shineMs, MOTION.glanceMs, MOTION.breathMs]) {
      expect(ms).toBeGreaterThan(0);
      expect(ms).toBeLessThan(MOTION.idleTurnMs);
    }
    expect(MOTION.breathScale).toBeGreaterThan(1);
    expect(MOTION.breathScale).toBeLessThanOrEqual(1.06); // a breath, not a pulse
    expect(MOTION.pokeRunMs).toBe(2000);
    expect(MOTION.idleQuietMs).toBeGreaterThanOrEqual(60000);
  });

  it("squashes a small disc more than a button, and lets the reward show end inside showMs", () => {
    expect(MOTION.railTall).toBeLessThan(MOTION.tapScale);
    expect(MOTION.railWide).toBeGreaterThan(MOTION.tapWide);
    expect(MOTION.revealMs + MOTION.slowMs + MOTION.giftHoldMs + MOTION.baseMs).toBeLessThanOrEqual(MOTION.showMs);
    expect(MOTION.bumpMs * 2).toBeLessThan(MOTION.giftHoldMs);
    expect(MOTION.glanceTurn).toBeLessThan(0.2);
    expect(MOTION.holdSquash).toBeLessThan(0.15);
  });

  it("keeps the radii, the shades and the paint of the lobby as tokens", () => {
    expect(LOBBY.radius.key).toBeGreaterThanOrEqual(RADII.control);
    expect(LOBBY.keyBase).toBeGreaterThan(0);
    for (const [name, hex] of Object.entries({ keyFoot: LOBBY.keyFoot, ...LOBBY.paint })) expect(HEX.test(hex), name).toBe(true);
    for (const name of ["edge", "rim", "rimOff", "sheen", "sheenOff", "shade", "shadeOff", "gloss", "glossOff", "keyShade", "keyShadeOff", "track", "disc", "discEdge"]) {
      expect(LOBBY[name], name).toMatch(/^rgba\(\d+, \d+, \d+, [\d.]+\)$/);
    }
    for (const name of ["dim", "shine", "aura"]) {
      expect(LOBBY[name], name).toBeGreaterThan(0);
      expect(LOBBY[name], name).toBeLessThan(1);
    }
    // the key is one colour: its deep base is the accent, darker
    expect(relLumHex(LOBBY.keyFoot)).toBeLessThan(relLumHex(COLORS.accentDeep));
  });
});
