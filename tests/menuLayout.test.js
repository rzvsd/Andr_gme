import { describe, expect, it } from "vitest";
import { buildMenuLayout } from "../src/scenes/MenuScene.js";
import { buildLockerLayout } from "../src/scenes/LockerScene.js";
import { buildResultLayout } from "../src/scenes/GameOverScene.js";
import { DESIGN_BOX, HIT, SPACE } from "../src/theme/tokens.js";

// DESIGN.md touch rules: 48 px targets, 8 px gaps, nothing tappable within 40 px of the left or right edge,
// inside the top and bottom insets.
function checkTargets(rects) {
  for (const [name, r] of rects) {
    expect(Math.min(r.width, r.height), `${name} size`).toBeGreaterThanOrEqual(HIT.min);
    expect(r.x, `${name} left`).toBeGreaterThanOrEqual(SPACE.noTapX);
    expect(r.x + r.width, `${name} right`).toBeLessThanOrEqual(DESIGN_BOX.width - SPACE.noTapX);
    expect(r.y, `${name} top`).toBeGreaterThanOrEqual(SPACE.insetTop);
    expect(r.y + r.height, `${name} bottom`).toBeLessThanOrEqual(DESIGN_BOX.height - SPACE.insetBottom);
  }
  for (let i = 0; i < rects.length; i += 1) {
    for (let j = i + 1; j < rects.length; j += 1) {
      const [an, a] = rects[i];
      const [bn, b] = rects[j];
      const gapX = Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width));
      const gapY = Math.max(b.y - (a.y + a.height), a.y - (b.y + b.height));
      expect(Math.max(gapX, gapY), `${an} vs ${bn}`).toBeGreaterThanOrEqual(HIT.gap);
    }
  }
}

describe("home layout", () => {
  it("keeps every tap target to the touch rules", () => {
    const b = buildMenuLayout();
    checkTargets([
      ["sound", b.sound], ["locker", b.locker], ["play", b.play], ["daily", b.daily],
      ...b.maps.map((m) => [m.id, m.rect]),
    ]);
  });
  it("makes PLAY the biggest button", () => {
    const b = buildMenuLayout();
    const area = (r) => r.width * r.height;
    for (const r of [b.daily, b.locker, ...b.maps.map((m) => m.rect)]) expect(area(b.play)).toBeGreaterThan(area(r));
  });
});

describe("locker layout", () => {
  it.each(["hero", "hat", "palette"])("keeps the %s tab to the touch rules", (kind) => {
    const b = buildLockerLayout(kind);
    checkTargets([["back", b.back], ["done", b.done], ...b.tabs.map((t) => [t.id, t.rect]), ...b.items.map((t) => [t.id, t.rect])]);
  });
});

describe("result layout", () => {
  it("keeps both buttons to the touch rules", () => {
    const b = buildResultLayout(false);
    checkTargets([["primary", b.primary], ["secondary", b.secondary]]);
    expect(b.primary.height).toBeGreaterThanOrEqual(60);
  });
});
