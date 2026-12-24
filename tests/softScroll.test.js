import { describe, expect, it } from "vitest";
import { MOTION } from "../src/theme/tokens.js";
import { glideAt, pulled, runOn, speedOf, track } from "../src/ui/softScroll.js";

describe("the soft scroll of the menu", () => {
  it("gives way less and less past its ends", () => {
    expect([pulled(40, 500), pulled(0, 500), pulled(500, 500)]).toEqual([40, 0, 500]);
    const over = [20, 60, 200, 2000].map((d) => pulled(500 + d, 500) - 500);
    for (let i = 1; i < over.length; i += 1) expect(over[i]).toBeGreaterThan(over[i - 1]);
    expect(over[0]).toBeLessThan(20);
    expect(over.at(-1)).toBeLessThan(64);
    expect(pulled(-60, 500)).toBeCloseTo(-(over[1]), 6);
  });

  it("reads the speed from the last moment of the finger, and none from one that stood still", () => {
    const trail = [];
    for (let i = 0; i <= 10; i += 1) track(trail, 600 - i * 10, i * 10);
    expect(speedOf(trail, 100)).toBeCloseTo(1, 1);
    expect(speedOf(trail, 100 + MOTION.sampleMs * 3)).toBe(0);
    expect(speedOf([{ p: 900, ms: 0 }, { p: 0, ms: 1 }], 1)).toBe(4); // no finger is faster
  });

  it("rests on a whole card, never back against a flick and never past an end", () => {
    expect(runOn(120, 0, 500, 100).to).toBe(100); // no flick: the nearest one
    expect(runOn(120, 0.2, 500, 100).to).toBe(200);
    expect(runOn(180, -0.2, 500, 100).to).toBe(100);
    expect(runOn(480, 3, 500, 100).to).toBe(500);
    expect(runOn(20, -3, 500, 100).to).toBe(0);
    const { to } = runOn(130, 0.5, 5000);
    expect(to).toBe(130 + 0.5 * MOTION.glideMs); // a page without steps
  });

  it("slows down on its way and ends exactly at its place", () => {
    const g = { from: 0, to: 300, tau: 200 };
    const at = [0, 100, 200, 300, 400].map((ms) => glideAt(g, ms));
    for (let i = 2; i < at.length; i += 1) expect(at[i] - at[i - 1]).toBeLessThan(at[i - 1] - at[i - 2]);
    expect(glideAt(g, 5000)).toBe(300);
  });
});
