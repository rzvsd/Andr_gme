import { afterEach, describe, expect, it, vi } from "vitest";
import { LevelsScene, buildLevelsLayout, nodeAt } from "../src/scenes/LevelsScene.js";
import { createProgress, loadProgress, saveProgress } from "../src/config/progress.js";
import { CHAPTER } from "../src/config/levels.js";
import { ISLAND, STOPS } from "../src/ui/islandWorld.js";
import { checkTargets, openScreen, useBakedMeshes } from "./helpers/menuScreens.js";

useBakedMeshes();

describe("level ladder screen", () => {
  afterEach(() => vi.unstubAllGlobals());

  // The LEVELS screen without a browser, for a player with `beaten` levels.
  function openLevels(beaten, payload) {
    const store = new Map();
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal("localStorage", { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) });
    saveProgress({ ...createProgress(), levels: "2".repeat(beaten), playMode: "duel" });
    const went = [];
    const game = { viewWidth: 891, viewHeight: 411, switchScene: (name, p) => went.push([name, p]) };
    const s = new LevelsScene();
    s.onEnter(game, { payload });
    const at = (x, y) => ({ id: 1, x: s.transform.offsetX + x * s.transform.scale, y: s.transform.offsetY + y * s.transform.scale });
    const press = (id) => {
      const c = s.controls.find((k) => k.id === id);
      const r = c.touch ?? c.rect;
      const p = at(r.x + r.width / 2, r.y + r.height / 2);
      s.handlePointerDown(p, game);
      s.handlePointerUp(p, game);
      if (s.pending) s.firePending(game);
    };
    return { s, went, game, at, press, settle: () => { for (let i = 0; i < 240; i += 1) s.update(1 / 60); } };
  }
  const levelsIn = (s) => s.controls.filter((c) => c.id.startsWith("level:")).map((c) => Number(c.id.slice(6)));

  it.each([0, 5, 99, 9999])("keeps the touch rules after %i levels, and shows the ten levels of one island", (beaten) => {
    const { s } = openLevels(beaten);
    const b = buildLevelsLayout();
    const buttons = [["back", b.back], ["prev", b.pager.prev], ["next", b.pager.next], ["now", b.now], ["play", b.play]];
    const nodes = s.controls.filter((c) => c.id.startsWith("level:")).map((c) => [c.id, c.rect]);
    expect(nodes).toHaveLength(CHAPTER);
    checkTargets([...buttons, ...nodes]);
    expect(levelsIn(s)).toContain(beaten + 1); // it opens at the next level
    for (const [name, r] of nodes) { // on the island, left of the ticket
      expect(r.x, name).toBeGreaterThanOrEqual(ISLAND.x);
      expect(r.x + r.width, name).toBeLessThan(b.ticket.x);
    }
    expect(STOPS).toHaveLength(CHAPTER);
  });

  it("plays the next level and the ones before it, not the ones after it", () => {
    const { s, went, press, settle } = openLevels(12);
    press("play");
    expect(went).toEqual([["versus", { level: 13 }]]);
    expect(loadProgress().playMode).toBe("levels");
    press("level:15");
    settle();
    expect([s.picked, s.open]).toEqual([15, false]);
    press("play");
    s.play(s.game);
    expect(went).toHaveLength(1);
    press("now");
    settle();
    press("level:12");
    press("play");
    expect(went.at(-1)).toEqual(["versus", { level: 12 }]);
  });

  it("sails to the next island with a swipe or an arrow, taps nothing then, and stops at both ends", () => {
    const { s, at, press, settle } = openLevels(30);
    const drag = (from, to) => {
      s.handlePointerDown(at(from, 150));
      s.handlePointerMove(at((from + to) / 2, 150));
      s.handlePointerMove(at(to, 150));
      s.handlePointerUp(at(to, 150), s.game);
      settle();
    };
    expect([s.picked, s.at]).toEqual([31, 3]);
    drag(200, 420);
    expect([s.at, s.picked, levelsIn(s)[0]]).toEqual([2, 21, 21]);
    drag(300, 260); // too short: the island comes back
    expect([s.at, s.picked]).toEqual([2, 21]);
    press("next");
    settle();
    expect([s.at, s.picked]).toEqual([3, 31]); // back on the island of the next level: that level
    for (let i = 0; i < 6; i += 1) drag(60, 560);
    expect([s.at, levelsIn(s)[0]]).toEqual([0, 1]);
    s.pick(1e9);
    settle();
    expect([s.picked, s.at]).toEqual([131, 13]); // a hundred levels ahead can be seen
    drag(560, 60);
    expect(s.at).toBe(13);
  });

  it("walks the hero on to the next stop after a win, and stands still when nothing changed", () => {
    const { s, game } = openLevels(4);
    const spot = (n) => { const { x, y } = nodeAt(n, 0); return { x, y: y - 9 }; };
    expect(s.heroSpot(performance.now())).toEqual(spot(5));
    s.onExit();
    saveProgress({ ...loadProgress(), levels: "22223" });
    s.onEnter(game, {});
    expect(s.heroSpot(s.walk).x).toBeCloseTo(spot(5).x, 3);
    const half = s.heroSpot(s.walk + 750);
    expect(half.x).toBeGreaterThan(spot(5).x);
    expect(half.x).toBeLessThan(spot(6).x);
    expect(s.heroSpot(s.walk + 5000)).toEqual(spot(6));
    s.onExit();
    s.onEnter(game, {});
    expect(s.walk).toBe(null);
  });

  it("puts the hero that a level opens next to its stop, until it is open", () => {
    const shown = (state) => {
      const { s, texts } = openScreen(new LevelsScene(), { state });
      const gifts = [];
      s.drawGift = (_c, n) => gifts.push(n);
      const words = texts();
      expect(words.join()).not.toMatch(/undefined|NaN/);
      return gifts;
    };
    expect(shown({})).toEqual([3, 6, 10]);
    expect(shown({ levels: "3333" })).toEqual([6, 10]);
    expect(shown({ levels: "3".repeat(10) })).toEqual([15, 20]);
  });
});
