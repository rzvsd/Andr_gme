import { afterEach, describe, expect, it, vi } from "vitest";
import { MenuScene, buildMenuLayout } from "../src/scenes/MenuScene.js";
import { rigFor } from "../src/scenes/WorkshopScene.js";
import { loadProgress } from "../src/config/progress.js";
import { POWERS } from "../src/config/powers.js";
import { FAMILY } from "../src/hero/dots/family/index.js";
import { SIZES, THINGS } from "../src/hero/dots/things.js";
import { EMPTY_WORLD, addThing, sizeThing } from "../src/hero/dots/world.js";
import { GRID, HIT } from "../src/theme/tokens.js";
import { HERO_RIG_HEIGHT_UNITS, getHeroDef, heroLookId } from "../src/scenes/versus/versusHeroLayer.js";
import { R, expectRect, gap, menuPoints, openScreen, useBakedMeshes } from "./helpers/menuScreens.js";

useBakedMeshes();

const fullWorld = THINGS.reduce((world, t) => sizeThing(addThing(world, t.id), t.id, SIZES.length), EMPTY_WORLD);

// The touch rects the kit hit-tests on Home (no implicit padding).
function homeTouch(b) {
  return [["settings", b.settings.touch], ["stage", b.stage], ["today", b.today], ...b.doors.map((d) => [d.id, d.rect]), ["daily", b.daily], ["duel", b.duel], ["play", b.play]];
}

describe("home layout (harness/design/hero-hall.md)", () => {
  const b = buildMenuLayout();

  it("has one door for each place, side by side and equally large", () => {
    expect(b.doors.map((d) => d.id)).toEqual(["hall", "workshop", "levels"]);
    for (const { id, rect } of b.doors) {
      expect(rect.y, id).toBe(b.doors[0].rect.y);
      expect(rect.width, id).toBeCloseTo(144, 5);
      expect(rect.height, id).toBeGreaterThanOrEqual(128); // a picture, not a button
    }
    expectRect("settings touch", b.settings.touch, R(660, 20, 180, 56));
    expectRect("stage", b.stage, R(48, 96, 316, 288));
  });

  it("keeps the touch rules: 56 x 56, 10 apart, inside x 48..840 and y 20..384 (principle 6)", () => {
    const rects = homeTouch(b);
    for (const [name, r] of rects) {
      expect(Math.min(r.width, r.height), `${name} size`).toBeGreaterThanOrEqual(HIT.touch);
      expect(r.x, `${name} left`).toBeGreaterThanOrEqual(GRID.left);
      expect(r.x + r.width, `${name} right`).toBeLessThanOrEqual(GRID.right + 0.01);
      expect(r.y, `${name} top`).toBeGreaterThanOrEqual(GRID.bandTop);
      expect(r.y + r.height, `${name} bottom`).toBeLessThanOrEqual(GRID.bottom);
    }
    for (let i = 0; i < rects.length; i += 1) {
      for (let j = i + 1; j < rects.length; j += 1) {
        expect(gap(rects[i][1], rects[j][1]), `${rects[i][0]} vs ${rects[j][0]}`).toBeGreaterThanOrEqual(HIT.touchGap - 0.01);
      }
    }
    expect(gap(b.roadBox, b.today)).toBeGreaterThanOrEqual(HIT.touchGap - 0.01);
    expect(b.play.height).toBeGreaterThanOrEqual(HIT.hero);
    const inside = (outer, inner) => inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;
    expect(inside(b.stage, b.plate)).toBe(true);
    expect(inside(b.settings.touch, b.settings.visual)).toBe(true);
  });

  it("keeps every hero between the band and the feet, with a bare planet and with every toy at its largest", () => {
    const f = b.fighter;
    const rigOf = (def) => rigFor(def, f.feetY);
    for (const member of FAMILY) {
      const bare = rigOf(getHeroDef(heroLookId(member.id, EMPTY_WORLD)));
      const unit = bare / HERO_RIG_HEIGHT_UNITS; // design px per rig unit, as the kit maps it
      const top = Math.max(...menuPoints(member, 480, (t) => t % 12 === 0).map(([, y]) => y)); // 8 seconds: the moves of the menu
      expect(f.feetY - top * unit, `${member.id} moving`).toBeGreaterThanOrEqual(GRID.bandBottom - 20); // a hop may go into the band, not up to the words
      const def = getHeroDef(heroLookId(member.id, fullWorld));
      const rig = rigOf(def);
      expect(rig, `${member.id} with toys`).toBeLessThanOrEqual(bare);
      expect(rig, `${member.id} with toys`).toBeGreaterThanOrEqual(120); // still a hero, not a dot on a big stage
      expect(f.feetY - def.top * (rig / HERO_RIG_HEIGHT_UNITS), `${member.id} with toys`).toBeGreaterThanOrEqual(GRID.bandBottom - 0.01);
    }
  });
});

describe("home", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("goes through each door to its own place, and to the hall from the hero", () => {
    const { tap, went, texts } = openScreen(new MenuScene(), { state: { tutorialDone: true, coins: 35 } });
    expect(texts()).toEqual(expect.arrayContaining(["HERO HALL", "2 / 8 HEROES", "WORKSHOP", "LEVEL MAP", "LEVEL 1", "35", "DOT", POWERS.dot.name]));
    for (const id of ["door:hall", "door:workshop", "door:levels", "duel", "stage", "settings"]) tap(id);
    expect(went).toEqual([["hall", undefined], ["workshop", undefined], ["levels", undefined], ["duel", undefined], ["hall", { hero: "dot" }], ["settings", expect.anything()]].map(([n, p]) => (n === "settings" ? [n, went.at(-1)[1]] : [n, p])));
  });

  it("starts the next level with PLAY, also after a free duel", () => {
    const { tap, went } = openScreen(new MenuScene(), { state: { tutorialDone: true, playMode: "duel", levels: "22" } });
    tap("play");
    expect(went).toEqual([["versus", { level: 3 }]]);
    expect(loadProgress().playMode).toBe("levels");
  });

  it("marks a door behind which something new waits", () => {
    const news = (state) => {
      const { s } = openScreen(new MenuScene(), { state: { tutorialDone: true, ...state } });
      return [s.doors.hall.news, s.doors.workshop.news];
    };
    expect(news({})).toEqual(["", ""]);
    expect(news({ levels: "333" })[0]).toBe("NEW"); // Zip
    expect(news({ levels: "333", seen: ["hero:zip"] })[0]).toBe("");
    expect(news({ coins: 1000 })).toEqual(["", "READY"]);
    expect(news({ unlocked: ["thing:moon"] })[1]).toBe("NEW");
  });

  it("lists the goals of the day after a tap on TODAY", () => {
    const { tap, texts } = openScreen(new MenuScene(), { state: { tutorialDone: true } });
    tap("today");
    expect(texts().filter((t) => /^(Done|\d+ of \d+) · /.test(t))).toHaveLength(3);
  });
});
