import { afterEach, describe, expect, it, vi } from "vitest";
import { FIGHTER, WorkshopScene, buildWorkshopLayout } from "../src/scenes/WorkshopScene.js";
import { loadProgress, saveProgress } from "../src/config/progress.js";
import { POWERS, UPGRADES } from "../src/config/powers.js";
import { COLOURS, addThing, firstWorld } from "../src/hero/dots/world.js";
import { deltaE2000 } from "../src/hero/lantern/rules.js";
import { COLORS } from "../src/theme/tokens.js";
import { HERO_RIG_HEIGHT_UNITS, heroLookId } from "../src/scenes/versus/versusHeroLayer.js";
import { menuStills } from "../src/ui/lanternCard.js";
import { checkTargets, contrast, onBg, openScreen, stand, useBakedMeshes } from "./helpers/menuScreens.js";

useBakedMeshes();

const openWorkshop = (options) => openScreen(new WorkshopScene(), options);

describe("workshop layout", () => {
  it.each(["upgrades", "thing", "palette", "design"])("keeps the %s tab to the touch rules", (kind) => {
    const b = buildWorkshopLayout(kind);
    const line = kind === "thing" ? [["small", b.small], ["big", b.big], ["off", b.off]] : kind === "upgrades" ? [] : [["glow", b.glow]];
    checkTargets([["back", b.back], ["heroes", b.heroes], ["prev", b.prev], ["next", b.next], ["play", b.play], ...line, ...b.tabs.map((t) => [t.id, t.rect]), ...b.items.map((t) => [t.id, t.rect])]);
  });
});

describe("workshop", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("sells the next step of an upgrade for coins, for the hero on the turntable only", () => {
    const { s, texts, tap, sounds } = openWorkshop({ state: { coins: 1000 } });
    const first = UPGRADES.map((u) => u.prices[0]);
    expect(texts()).toEqual(expect.arrayContaining(["POWER", "CHARGE", "HEARTS", "SPEED", "1000", ...first.map(String)]));
    tap("item:power");
    expect(loadProgress()).toMatchObject({ coins: 1000 - first[0], upgrades: { dot: { power: 1, charge: 0, hearts: 0, speed: 0 } } });
    expect(sounds).toEqual(["upgrade"]);
    for (let i = 0; i < 5; i += 1) tap("item:hearts"); // one step only
    expect(loadProgress().upgrades.dot.hearts).toBe(1);
    expect(texts()).toContain("FULL");
    tap("next");
    expect(s.hero).toBe("clunk");
    expect(texts()).toContain(POWERS.clunk.name);
    expect(loadProgress().upgrades.clunk?.power ?? 0).toBe(0);
    expect(texts().join()).not.toMatch(/undefined|NaN/);
  });

  it("sells nothing without the coins, and says how many are missing", () => {
    const { texts, tap, sounds } = openWorkshop({ state: { coins: 1 } });
    tap("item:speed");
    expect(loadProgress()).toMatchObject({ coins: 1 });
    expect(loadProgress().upgrades.dot?.speed ?? 0).toBe(0);
    expect(sounds).toEqual(["pod_locked"]);
    expect(texts().join()).toMatch(new RegExp(String(UPGRADES.find((u) => u.id === "speed").prices[0] - 1)));
  });

  it("turns through the open heroes only, round and round", () => {
    const { s, tap } = openWorkshop({ state: { levels: "333" } });
    const seen = [];
    for (let i = 0; i < 4; i += 1) { seen.push(s.hero); tap("next"); }
    expect(seen).toEqual(["dot", "clunk", "zip", "dot"]);
    tap("prev");
    tap("prev");
    expect(s.hero).toBe("zip");
  });

  it("shows the rule of a locked toy, colour and design", () => {
    const { texts, tap } = openWorkshop({ state: { stars: 5 } });
    tap("tab:palette");
    tap("item:mint");
    expect(texts()).toEqual(expect.arrayContaining(["REACH 9 STARS", "5 / 9"]));
    tap("tab:design");
    tap("item:1");
    expect(texts()).toEqual(expect.arrayContaining(["BEAT LEVEL 10", "0 / 10"]));
    expect(texts().join()).not.toMatch(/undefined|\?|NaN/);
  });

  it("keeps the name of a locked item readable on a normal and on a tapped tile", () => {
    const { words, tap } = openWorkshop();
    for (const [tab, id, name] of [["thing", "rocket", "ROCKET"], ["palette", "coral", "LAVA"], ["design", 3, "SWIRL"]]) {
      tap(`tab:${tab}`);
      for (const fill of [COLORS.surface, COLORS.surface2]) {
        const colors = words().filter((w) => w.text === name).map((w) => w.color);
        expect(colors.length).toBeGreaterThan(0);
        for (const color of colors) expect(contrast(color, onBg(fill)), `${name} on ${fill}`).toBeGreaterThanOrEqual(4.5);
        tap(`item:${id}`);
      }
    }
  });

  it("starts a match with PLAY as the hero in use, and goes to the hall: BACK is one level up, and says so", () => {
    const { s, texts, tap, went } = openWorkshop({ state: { equipped: { hero: "clunk" } } });
    expect(texts()).toEqual(expect.arrayContaining(["PLAY", "AS CLUNK", "HALL", "HEROES"]));
    expect(texts()).not.toContain("BACK");
    for (const id of ["play", "heroes", "back"]) tap(id);
    expect(went).toEqual([["versus", { level: 1 }], ["hall", undefined], ["hall", undefined]]);
    saveProgress({ ...loadProgress(), playMode: "duel" });
    s.progress = loadProgress();
    tap("play");
    expect(went.at(-1)).toEqual(["versus", { daily: false, map: "tower", botRank: 0 }]);
  });

  it("drops the preview when the tab changes, opens at the tab it is given, and marks what it showed as seen", () => {
    const { s, tap, game, texts } = openWorkshop({ state: { unlocked: ["thing:moon", "palette:mint"] } });
    tap("tab:thing");
    stand(texts);
    tap("item:rocket");
    expect(s.preview).toBe("rocket");
    tap("tab:palette");
    expect(s.preview).toBe(null);
    stand(texts);
    s.onExit();
    expect(loadProgress().seen).toEqual(expect.arrayContaining(["thing:moon", "palette:mint"]));
    expect(loadProgress().seen.join()).not.toMatch(/hero:/); // the hall does that
    s.onEnter(game, { payload: { tab: "design" } });
    expect(s.tab).toBe("design");
    s.onEnter(game, { payload: { tab: "nope" } });
    expect(s.tab).toBe("upgrades");
  });

  it("puts a toy, a colour and a design on any hero, each hero its own", () => {
    const { s, tap } = openWorkshop({ state: { wins: 1, stars: 60, levels: "3".repeat(10), unlocked: ["thing:moon", "palette:mint", "design:1"] } });
    for (const id of ["dot", "clunk", "zip", "hoop"]) {
      expect(s.hero).toBe(id);
      for (const step of ["tab:thing", "item:moon", "tab:palette", "item:mint", "tab:design", "item:1"]) tap(step);
      expect(s.look()).toBe(heroLookId(id, { ...addThing(firstWorld(id), "moon"), colour: "mint", design: 1 }));
      if (id === "dot") for (const step of ["tab:palette", "item:default"]) tap(step);
      tap("next");
    }
    expect(loadProgress().worlds.dot).not.toBe(loadProgress().worlds.clunk); // each planet keeps its own
  });

  it("grows a toy, makes it smaller and takes it off, and says what gives more growth when it is used up", () => {
    const { s, texts, tap } = openWorkshop({ state: { equipped: { hero: "clunk", map: "tower" } } });
    const size = () => s.world.things.map((t) => [t.id, t.size]);
    tap("tab:thing");
    tap("item:tree");
    expect([size(), texts().includes("GROWN 0 / 2")]).toEqual([[["tree", 1]], true]);
    tap("big");
    tap("big");
    expect(size()).toEqual([["tree", 3]]);
    tap("item:house");
    tap("big"); // nothing left
    expect(size()).toEqual([["tree", 3], ["house", 1]]);
    expect(texts()).toEqual(expect.arrayContaining(["GROWN 2 / 2", "LEVEL 10: 1 MORE"]));
    tap("item:tree"); // chosen again
    tap("small");
    expect([size(), texts().includes("GROWN 1 / 2")]).toEqual([[["tree", 2], ["house", 1]], true]);
    tap("off");
    expect(size()).toEqual([["house", 1]]);
    expect(loadProgress().worlds.clunk).toBe(s.progress.worlds.clunk);
  });

  it("turns the hero with a finger, and moves a toy to another place when the finger starts on it", () => {
    const { s, tap, point } = openWorkshop();
    s.update(1 / 60);
    const drag = (from, to) => { s.handlePointerDown(point(...from, 7)); s.handlePointerMove(point(...to, 7)); s.handlePointerUp(point(...to, 7), null); };
    drag([90, 260], [170, 260]);
    expect(s.turn).toBeGreaterThan(0.5);
    for (let i = 0; i < 120; i += 1) s.update(1 / 60);
    expect(s.turn).toBe(0); // on UPGRADES it turns back to the player
    tap("tab:thing");
    const house = () => s.world.things.find((t) => t.id === "house");
    const before = house();
    const unit = s.rig / HERO_RIG_HEIGHT_UNITS;
    let hit = null; // a point on the house: it stands near the top of Dot
    for (let y = 84; y < 260 && !hit; y += 6) for (let x = 90; x < 290 && !hit; x += 6) {
      s.handlePointerDown(point(x, y, 7));
      if (s.drag?.toy === "house") hit = [x, y];
      s.handlePointerCancel(point(x, y, 7));
    }
    expect(hit).not.toBe(null);
    drag(hit, [hit[0] - unit * 0.5, hit[1] + unit * 0.2]);
    expect(house()).not.toEqual(before);
    expect(loadProgress().worlds.dot).toBe(s.progress.worlds.dot);
  });
});

describe("planet colours", () => {
  it("keeps the ground of the colours apart from each other, and the land apart from its ground", () => {
    const own = Object.entries(COLOURS).filter(([, c]) => c.pal);
    for (const [i, [a, A]] of own.entries()) {
      expect(deltaE2000(A.pal[0], A.pal[1]), `${a} land`).toBeGreaterThanOrEqual(12);
      for (const [b, B] of own.slice(i + 1)) expect(deltaE2000(A.pal[0], B.pal[0]), `${a} vs ${b}`).toBeGreaterThanOrEqual(12);
    }
  });
});

// Travel (harness/design/lobby.md 5): BACK and HEROES lead one level up, to the hall; PLAY closes the iris on its key.
describe("the workshop travels", () => {
  it("carries the hero back to the hall from BACK and from HEROES, and closes the iris on PLAY", () => {
    for (const [width, height] of [[891, 411], [800, 360]]) {
      const { s, tap, travels, clicks } = openWorkshop({ state: { equipped: { hero: "clunk" } }, width, height });
      for (const id of ["back", "heroes", "play"]) tap(id);
      expect(travels.map((t) => [t.name, t.payload, t.kind])).toEqual([["hall", undefined, "carry"], ["hall", undefined, "carry"], ["versus", { level: 1 }, "iris"]]);
      expect(travels[2]).toMatchObject({ origin: s.heroSpot(), lit: true }); // on the hero, not on the key
      expect(s.toDesign(s.heroSpot()).x).toBeCloseTo(FIGHTER.x, 3);
      expect(clicks.map((c) => [c.source, c.sound])).toEqual([["back", undefined], ["heroes", "back"], ["play", undefined]]); // both ways back sound as the way back
      expect(s.sceneName).toBe("workshop");
      vi.unstubAllGlobals();
    }
  });

  it("slides the tiles to another tab, to the side of the tab, and keeps the way back; the hero and PLAY stand still", () => {
    const back = { scene: "hall" };
    const { s, tap, pages, went } = openWorkshop({ payload: { tab: "upgrades", back } });
    tap("tab:palette");
    tap("tab:thing");
    tap("tab:thing"); // the lit one: nothing slides
    expect(pages.map((p) => [p.payload, p.kind, p.dir])).toEqual([[{ tab: "palette", back }, "slide", 1], [{ tab: "thing", back }, "slide", -1]]);
    expect([s.tab, s.payload, went]).toEqual(["thing", { tab: "thing", back }, []]);
    const { region, spare } = pages[0];
    const k = s.transform;
    const box = (r) => [k.offsetX + r.x * k.scale, k.offsetY + r.y * k.scale];
    for (const it of s.box.items) {
      const [x, y] = box(it.rect);
      expect(x >= region.x && y >= region.y && x + it.rect.width * k.scale <= region.x + region.width).toBe(true);
    }
    expect(region.x).toBeGreaterThan(box({ x: FIGHTER.x, y: 0 })[0] + 100 * k.scale);
    const [px, py] = box(s.box.play);
    expect(spare.x <= px && spare.y <= py).toBe(true);
    expect(spare.x).toBeGreaterThan(box(s.box.glow)[0] + s.box.glow.width * k.scale);
  });

  it("one tap on an upgrade makes one sound: the upgrade, or the locked voice when the coins are short", () => {
    const rich = openWorkshop({ state: { coins: 999 }, payload: { tab: "upgrades" } });
    rich.tap("item:power");
    expect([rich.clicks.map((c) => c.sound), rich.sounds]).toEqual([["none"], ["upgrade"]]);
    vi.unstubAllGlobals();
    const poor = openWorkshop({ state: { coins: 0 }, payload: { tab: "upgrades" } });
    poor.tap("item:power");
    expect([poor.clicks.map((c) => c.sound), poor.sounds]).toEqual([["none"], ["pod_locked"]]);
  });

  it("keeps the stills of its tiles for the next visit", () => {
    const { s } = openWorkshop();
    expect(s.stills).toBe(menuStills);
    const cleared = vi.spyOn(menuStills, "clear");
    s.onExit();
    expect(cleared).not.toHaveBeenCalled();
  });
});
