import { afterEach, describe, expect, it, vi } from "vitest";
import { HallScene, buildHallLayout, hallHeroes } from "../src/scenes/HallScene.js";
import { DuelScene, buildDuelLayout } from "../src/scenes/DuelScene.js";
import { loadProgress } from "../src/config/progress.js";
import { POWERS } from "../src/config/powers.js";
import { DESIGN_BOX, HIT, SPACE } from "../src/theme/tokens.js";
import { area, checkTargets, openScreen, useBakedMeshes } from "./helpers/menuScreens.js";

useBakedMeshes();

describe("hero hall", () => {
  afterEach(() => vi.unstubAllGlobals());
  const count = hallHeroes().length;

  it.each(Array.from({ length: 8 }, (_, i) => i))("keeps the touch rules with pod %i in front, and every pod on the screen", (i) => {
    const b = buildHallLayout(i, count);
    checkTargets([["back", b.back], ["book", b.book], ["side", b.side], ["play", b.play]]);
    b.pods.forEach((r, k) => {
      expect(Math.min(r.width, r.height), `pod ${k}`).toBeGreaterThanOrEqual(HIT.touch);
      expect(r.x, `pod ${k}`).toBeGreaterThanOrEqual(SPACE.noTapX);
      expect(r.x + r.width, `pod ${k}`).toBeLessThanOrEqual(DESIGN_BOX.width - SPACE.noTapX);
      expect(r.y, `pod ${k}`).toBeGreaterThanOrEqual(b.back.y + b.back.height);
      expect(r.y + r.height, `pod ${k}`).toBeLessThanOrEqual(b.strip.y);
      if (k) expect(r.x - (b.pods[k - 1].x + b.pods[k - 1].width)).toBeGreaterThanOrEqual(6);
    });
    const [front, ...rest] = [b.pods[i], ...b.pods.filter((_, k) => k !== i)];
    for (const r of rest) expect(area(front)).toBeGreaterThan(2 * area(r));
  });

  it("shows all eight heroes in the order in which levels open them, each with its superpower and its level", () => {
    const { s, texts, tap } = openScreen(new HallScene());
    expect(s.heroes).toEqual(["dot", "clunk", "zip", "hoop", "nap", "nova", "ray", "gulp"]);
    expect(texts()).toEqual(expect.arrayContaining(["2 / 8", "DOT", "CLUNK", "LEVEL 3", "LEVEL 6", "LEVEL 10", "LEVEL 15", "LEVEL 20", "LEVEL 30"]));
    for (const id of s.heroes) {
      tap(`pod:${id}`);
      const all = texts();
      expect(all, id).toContain(POWERS[id].name);
      expect(all, id).toContain(POWERS[id].line);
      expect(all.join(), id).not.toMatch(/undefined|NaN/);
    }
  });

  it("keeps a locked hero out of the match: it says which level opens it, and PLAY starts the next level", () => {
    const { s, texts, tap, went, sounds } = openScreen(new HallScene(), { state: { levels: "2222222", tutorialDone: true, playMode: "duel" } });
    tap("pod:gulp");
    expect(sounds).toEqual(["pod_locked"]);
    expect(loadProgress().equipped.hero).toBe("dot");
    expect(texts()).toEqual(expect.arrayContaining(["BEAT LEVEL 30", "7 / 30"]));
    expect(s.controls.some((c) => c.id === "upgrade")).toBe(false);
    tap("play");
    expect(went).toEqual([["versus", { level: 8 }]]);
  });

  it("puts an open hero in use when its pod comes forward, and goes on to its upgrades", () => {
    const { tap, went, sounds } = openScreen(new HallScene());
    tap("pod:clunk");
    expect(sounds).toEqual(["pod_open"]);
    expect(loadProgress().equipped.hero).toBe("clunk");
    tap("upgrade");
    tap("book");
    tap("back");
    expect(went).toEqual([["workshop", { tab: "upgrades" }], ["book", { back: { scene: "hall", payload: { hero: "clunk" } } }], ["menu", undefined]]);
  });

  it("opens at a hero that is new, and marks it as seen when the player leaves", () => {
    const { s, texts } = openScreen(new HallScene(), { state: { levels: "333" } });
    expect(s.hero).toBe("zip");
    expect(texts()).toContain("NEW");
    expect(loadProgress().equipped.hero).toBe("dot"); // only shown: a tap, UPGRADE or PLAY puts it in use
    s.onExit();
    expect(loadProgress().seen).toContain("hero:zip");
    expect(loadProgress().seen).not.toContain("hero:gulp");
    s.onEnter(s.game ?? { viewWidth: 891, viewHeight: 411 }, { payload: { hero: "nova" } });
    expect(s.hero).toBe("nova");
    expect(texts()).not.toContain("NEW");
  });

  it("walks along the pods with a swipe, taps nothing then, and stops at both ends", () => {
    const { s, point } = openScreen(new HallScene());
    const swipe = (from, to) => { s.handlePointerDown(point(from, 200)); s.handlePointerMove(point(to, 200)); s.handlePointerUp(point(to, 200)); };
    swipe(600, 440);
    expect(s.hero).toBe("zip");
    swipe(800, 60);
    expect(s.hero).toBe("gulp");
    swipe(60, 860);
    expect(s.hero).toBe("dot");
    expect(loadProgress().equipped.hero).toBe("dot");
  });
});

describe("free duel", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("keeps the touch rules and plays on the map that was picked, not on a locked one", () => {
    const b = buildDuelLayout();
    checkTargets([["back", b.back], ["play", b.play], ...b.maps.map((m) => [m.id, m.rect])]);
    const { tap, went, texts } = openScreen(new DuelScene(), { state: { tutorialDone: true, unlocked: ["map:warehouse"], stars: 27, botRank: 2 } });
    tap("map:spire");
    tap("map:warehouse");
    expect(texts().join()).not.toMatch(/undefined|NaN|\?/);
    tap("play");
    expect(went).toEqual([["versus", { daily: false, map: "warehouse", botRank: 2 }]]);
    expect(loadProgress()).toMatchObject({ playMode: "duel", equipped: { map: "warehouse" } });
  });
});
