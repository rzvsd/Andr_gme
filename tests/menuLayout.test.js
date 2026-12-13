import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { buildMenuLayout } from "../src/scenes/MenuScene.js";
import { buildLockerLayout } from "../src/scenes/LockerScene.js";
import { buildResultLayout } from "../src/scenes/GameOverScene.js";
import { DESIGN_BOX, GRID, HIT, SPACE, colX } from "../src/theme/tokens.js";
import { HERO_RIG_HEIGHT_UNITS, getHeroDef, heroLookId } from "../src/scenes/versus/versusHeroLayer.js";
import { buildCharacter } from "../src/hero/buildCharacter.js";
import { HATS } from "../src/hero/cosmetics.js";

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

const R = (x, y, width, height) => ({ x, y, width, height });
const area = (r) => r.width * r.height;
const gap = (a, b) => Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width), b.y - (a.y + a.height), a.y - (b.y + b.height));
const colStarts = Array.from({ length: 12 }, (_, n) => colX(n));
const onStart = (x) => colStarts.some((s) => Math.abs(x - s) <= 0.5);
const onEnd = (x) => colStarts.some((s) => Math.abs(x - (s + GRID.col)) <= 0.5);
const on4 = (v) => Math.abs(v - Math.round(v / 4) * 4) <= 0.5;

function expectRect(name, got, want) {
  for (const k of ["x", "y", "width", "height"]) expect(Math.abs(got[k] - want[k]), `${name}.${k} ${got[k]} vs ${want[k]}`).toBeLessThanOrEqual(0.5);
}

// The touch rects the kit hit-tests on Home (no implicit padding).
function homeTouch(b) {
  return [["settings", b.settings.touch], ["stage", b.stage], ...b.maps.map((m) => [m.id, m.rect]), ["daily", b.daily], ["play", b.play]];
}

describe("home layout (DESIGN-DIRECTION.md 5.1, option 2)", () => {
  const b = buildMenuLayout();

  it("matches every rect of table 5.1 within 0.5 px", () => {
    expectRect("settings touch", b.settings.touch, R(660, 20, 180, 56));
    expectRect("settings visual", b.settings.visual, R(660, 24, 180, 48));
    expectRect("stage", b.stage, R(48, 96, 316, 288));
    expectRect("plate", b.plate, R(116, 328, 180, 56));
    expect(b.maps.map((m) => m.id)).toEqual(["tower", "warehouse", "spire"]);
    [388, 542, 696].forEach((x, i) => expectRect(`chip ${i}`, b.maps[i].rect, R(x, 228, 144, 56)));
    expectRect("daily", b.daily, R(388, 296, 180, 88));
    expectRect("play", b.play, R(592, 296, 248, 88));
    expect(b.wordmark).toEqual({ x: 48, y: 38 });
    expect(b.day).toEqual({ x: 48, y: 62 });
    // 5.1 says rig 226; 172 keeps the whole tallest look under the band (next test).
    expect(b.fighter).toEqual({ x: 206, feetY: 316, rig: 172 });
    expect(b.road).toEqual({ x: 388, y: 104, width: 452 });
    expect(b.today).toEqual({ x: 388, y: 140, width: 452 });
    expect(b.goals).toEqual({ checkX: 395, labelX: 410, rightX: 840, ys: [164, 186, 208] });
  });

  it("keeps the touch rules: 56 x 56, 10 apart, inside x 48..840 and y 20..384 (principle 6)", () => {
    const rects = homeTouch(b);
    for (const [name, r] of rects) {
      expect(Math.min(r.width, r.height), `${name} size`).toBeGreaterThanOrEqual(HIT.touch);
      expect(r.x, `${name} left`).toBeGreaterThanOrEqual(GRID.left);
      expect(r.x + r.width, `${name} right`).toBeLessThanOrEqual(GRID.right);
      expect(r.y, `${name} top`).toBeGreaterThanOrEqual(GRID.bandTop);
      expect(r.y + r.height, `${name} bottom`).toBeLessThanOrEqual(GRID.bottom);
    }
    for (let i = 0; i < rects.length; i += 1) {
      for (let j = i + 1; j < rects.length; j += 1) {
        expect(gap(rects[i][1], rects[j][1]), `${rects[i][0]} vs ${rects[j][0]}`).toBeGreaterThanOrEqual(HIT.touchGap);
      }
    }
    expect(b.play.height).toBeGreaterThanOrEqual(HIT.hero);
  });

  it("puts every box on the grid (principle 7)", () => {
    // Boxes on column lines: the stage, SETTINGS, Daily and PLAY. The chips are exception (a), the plate and the
    // SETTINGS visual are exception (b) (children placed by their parent).
    for (const [name, r] of [["settings", b.settings.touch], ["stage", b.stage], ["daily", b.daily], ["play", b.play]]) {
      expect(onStart(r.x), `${name} starts on a column`).toBe(true);
      expect(onEnd(r.x + r.width), `${name} ends on a column`).toBe(true);
    }
    const chips = b.maps.map((m) => m.rect);
    expect(onStart(chips[0].x)).toBe(true);
    expect(onEnd(chips.at(-1).x + chips.at(-1).width)).toBe(true);
    chips.slice(1).forEach((r, i) => {
      expect(r.x - (chips[i].x + chips[i].width)).toBeCloseTo(HIT.touchGap, 5);
      expect(r.width).toBeCloseTo(chips[0].width, 5);
      expect(r.y).toBe(chips[0].y);
    });
    const inside = (outer, inner) => inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;
    expect(inside(b.stage, b.plate)).toBe(true);
    expect(inside(b.settings.touch, b.settings.visual)).toBe(true);
    for (const [name, r] of [...homeTouch(b), ["plate", b.plate], ["settings visual", b.settings.visual]]) {
      expect(on4(r.y) && on4(r.y + r.height), `${name} edges on 4`).toBe(true);
      const inBand = r.y >= GRID.bandTop && r.y + r.height <= GRID.bandBottom;
      const inContent = r.y >= GRID.top && r.y + r.height <= GRID.bottom;
      expect(inBand || inContent, `${name} in the band or the content area`).toBe(true);
    }
    // Stacked boxes are GRID.row apart: chips over Daily and PLAY.
    expect(b.daily.y - (chips[0].y + chips[0].height)).toBe(GRID.row);
    expect(b.play.y).toBe(b.daily.y);
  });

  it("keeps every look a player can wear between the band and the feet (cone from y 76, never behind the wordmark)", () => {
    const f = b.fighter;
    const px = f.rig / HERO_RIG_HEIGHT_UNITS; // design px per rig unit, as the kit maps it
    for (const hero of ["pudd", "chonk", "ninja", "vector"]) {
      for (const hat of ["default", ...Object.keys(HATS)]) {
        const def = getHeroDef(heroLookId(hero, hat));
        const rig = buildCharacter(def);
        rig.root.updateMatrixWorld(true);
        const units = new THREE.Box3().setFromObject(rig.root).max.y;
        const breathe = 1 + (def.motion?.breatheAmplitude ?? 0) + 0.003; // the alive layer's breathing peak
        expect(f.feetY - units * breathe * px, `${hero} ${hat} top`).toBeGreaterThanOrEqual(GRID.bandBottom);
      }
    }
  });

  it("makes PLAY at least 1.3 times every other drawn box (principle 2)", () => {
    for (const [name, r] of [["daily", b.daily], ["plate", b.plate], ["settings", b.settings.touch], ...b.maps.map((m) => [m.id, m.rect])]) {
      expect(area(b.play), name).toBeGreaterThanOrEqual(1.3 * area(r));
    }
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
