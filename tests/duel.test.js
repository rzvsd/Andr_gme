import { afterEach, describe, expect, it, vi } from "vitest";
import { DuelScene, buildDuelLayout } from "../src/scenes/DuelScene.js";
import { LevelsScene } from "../src/scenes/LevelsScene.js";
import { MAP_IDS, getMap } from "../src/tower/towerMaps.js";
import { BOT_RANKS, createProgress, loadProgress } from "../src/config/progress.js";
import { GRID, HIT, MOTION } from "../src/theme/tokens.js";
import { FRAME, tabRects } from "../src/ui/frame.js";
import { rankLine } from "../src/ui/robotRanks.js";
import { checkTargets, gap, later, openScreen, stand, useBakedMeshes } from "./helpers/menuScreens.js";

// The free duel (harness/design/lobby.md 2): the second tab of MAP, under the same bar and over the same sea as the
// islands. What the page plays: tests/hall.test.js "free duel".
useBakedMeshes();
const SIZES = [[844, 390], [800, 360], [891, 411]];

describe("the free duel page", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("lights the robots up to the best rank, rings the one now and puts the star on the best one", () => {
    const log = [];
    let at = null;
    const ctx = new Proxy({}, {
      get: (_o, k) => (k === "translate" ? (x) => { at = x; } : k === "drawImage" ? (image) => log.push(["head", at, image.lit]) : k === "stroke" ? () => log.push(["ring", at]) : k === "fill" ? () => log.push(["fill", at]) : () => {}),
      set: () => true,
    });
    const cache = { get: (key) => ({ canvas: { lit: key.includes(":null") }, pad: 0, w: 1, h: 1, px: 1 }), has: () => true, set() {} };
    rankLine({ kitLabel() {} }, ctx, { x: 0, y: 0, width: 60, height: 20 }, { cache, px: 1, now: 1, best: 3, y: 0, size: 10 });
    const heads = log.filter(([what]) => what === "head");
    expect(heads.map(([, x]) => x)).toEqual([5, 15, 25, 35, 45, 55]);
    expect(heads.map(([, , lit]) => lit)).toEqual([true, true, true, true, false, false]);
    expect(log.filter(([what]) => what === "ring")).toEqual([["ring", 15]]);
    expect(log.filter(([what, x]) => what === "fill" && x === 35)).toHaveLength(2); // the star, over its dark edge
  });

  it.each([
    ["a new save", {}, "ROOKIE", ["0 / 2", "0 / 2", "0 / 2"], null, "WIN AND IT GETS STRONGER"],
    ["a save on its way", { botRank: 1, bestRank: 3, eggs: ["tower.mug", "spire.clock", "spire.cuckoo"] }, "SCOUT", ["1 / 2", "0 / 2", "2 / 2"], "RANGER", "WIN AND IT GETS STRONGER"],
    ["the last rank", { botRank: 5, bestRank: 5 }, "LEGEND", ["0 / 2", "0 / 2", "0 / 2"], null, "NO ROBOT IS STRONGER"],
    ["REPLAY TUTORIAL", { botRank: 2, bestRank: 3, matches: 9, tutorialDone: false }, "HUNTER", ["0 / 2", "0 / 2", "0 / 2"], "RANGER", "TUTORIAL", "ROOKIE"],
  ])("shows the rank now and the best one, and the secrets of each map: %s", (_name, state, now, secrets, best, line, rival = now) => {
    const { s, texts } = openScreen(new DuelScene(), { state: { tutorialDone: true, ...state } });
    const words = texts();
    for (const rank of BOT_RANKS) expect(words.filter((w) => w === rank), rank).toHaveLength(rank === rival ? 2 : 1); // on the line, and after VS
    expect(words[words.indexOf("VS") + 1]).toBe(rival);
    expect(words).toEqual(expect.arrayContaining(["VS", "NOW", line]));
    expect(words[words.indexOf("NOW") - 1]).toBe(now);
    expect(words.includes("BEST")).toBe(Boolean(best));
    if (best) expect(words[words.indexOf("BEST") - 1]).toBe(best);
    expect(words.filter((w) => w.startsWith("SECRETS "))).toEqual(secrets.map((n) => `SECRETS ${n}`));
    expect(words).toContain(`${getMap(s.progress.equipped.map).name} · FIRST TO 3`);
  });

  it("keeps the map the phone has when the pick is not stored, says so, and PLAY starts on it", () => {
    const { s, tap, texts, full } = openScreen(new DuelScene(), { state: { unlocked: ["map:spire"] } });
    tap("map:spire");
    expect(texts()).toContain("SPIRE · FIRST TO 3");
    tap("map:tower");
    full.on = true;
    tap("map:spire");
    expect(s.progress.equipped.map).toBe("tower");
    expect(texts()).toEqual(expect.arrayContaining(["TOWER · FIRST TO 3", "NOT SAVED ON THIS PHONE"]));
    expect(texts()).not.toContain("SPIRE · FIRST TO 3");
    full.on = false;
    tap("map:spire");
    expect(texts()).not.toContain("NOT SAVED ON THIS PHONE");
    expect(texts()).toContain("SPIRE · FIRST TO 3");
  });

  it("opens with the map it was asked for picked and saved, and says NEW on its picture until the page is left", () => {
    const state = { unlocked: ["map:warehouse"] };
    const { s, texts, tap, went } = openScreen(new DuelScene(), { state, payload: { map: "warehouse" } });
    expect([s.progress.equipped.map, loadProgress().equipped.map]).toEqual(["warehouse", "warehouse"]);
    expect(texts().filter((w) => w === "NEW")).toHaveLength(1);
    expect(texts()).toContain("DEPOT · FIRST TO 3");
    const tag = s.kitLog.find((l) => l.text === "NEW");
    const tile = buildDuelLayout().maps.find((m) => m.id === "warehouse").rect;
    expect([tag.rect.x > tile.x, tag.rect.x + tag.rect.width < tile.x + tile.width, tag.rect.y > tile.y, tag.realPx]).toEqual([true, true, true, 12]);
    stand(texts);
    expect(loadProgress().seen).toContain("map:warehouse"); // its dot is gone
    expect(texts()).toContain("NEW"); // the word stays
    tap("play");
    expect([went.at(-1)[0], loadProgress().equipped.map, loadProgress().playMode]).toEqual(["versus", "warehouse", "duel"]);
    // the next visit
    s.onExit();
    s.onEnter(s.game ?? { viewWidth: 891, viewHeight: 411 }, {});
    expect(texts()).not.toContain("NEW");
  });

  it("leaves the map as it is for a locked one, for a name it does not know and without a wish, and says so when the phone refuses it", () => {
    for (const payload of [{ map: "spire" }, { map: "nowhere" }, {}, undefined]) {
      const { texts } = openScreen(new DuelScene(), { state: { unlocked: ["map:warehouse"] }, payload });
      expect([texts().includes("TOWER · FIRST TO 3"), loadProgress().equipped.map], JSON.stringify(payload)).toEqual([true, "tower"]);
      vi.unstubAllGlobals();
    }
    const { s, texts, full, game } = openScreen(new DuelScene(), { state: { unlocked: ["map:warehouse"] } });
    s.onExit();
    full.on = true;
    s.onEnter(game, { payload: { map: "warehouse" } });
    expect(texts()).toEqual(expect.arrayContaining(["TOWER · FIRST TO 3", "NOT SAVED ON THIS PHONE"]));
  });

  it.each(SIZES)("keeps the touch rules at %ix%i, with nothing of its own under the bar", (width, height) => {
    const { s, texts } = openScreen(new DuelScene(), { width, height });
    texts();
    const all = s.controls.map((c) => [c.id, c.touch]);
    expect(all.map(([id]) => id)).toEqual(["back", "tab:islands", "tab:event", "stars", "coins", ...MAP_IDS.map((id) => `map:${id}`), ...BOT_RANKS.map((_, i) => `robot:${i}`), "play"]);
    checkTargets(all);
    for (const [id, r] of all) {
      expect(Math.min(r.width, r.height), id).toBeGreaterThanOrEqual(HIT.touch);
      expect(r.x, id).toBeGreaterThanOrEqual(GRID.left);
      expect(r.x + r.width, id).toBeLessThanOrEqual(GRID.right + 0.01);
      expect(r.y + r.height, id).toBeLessThanOrEqual(GRID.bottom);
      for (const [other, q] of all) if (other !== id) expect(gap(r, q), `${id} and ${other}`).toBeGreaterThanOrEqual(HIT.touchGap);
    }
    const b = buildDuelLayout();
    for (const r of [b.play, b.rival, ...b.maps.map((m) => m.rect)]) expect(r.y).toBeGreaterThanOrEqual(GRID.bandBottom + HIT.touchGap);
    expect(gap(b.rival, b.play)).toBeGreaterThanOrEqual(HIT.touchGap);
  });

  it.each([
    [1, "SCOUT", "BEAT ROOKIE TO MEET SCOUT", false],
    [2, "HUNTER", "YOU PLAY HUNTER NOW", false],
    [0, "ROOKIE", "ROOKIE IS TOO EASY NOW", false],
    [3, "RANGER", "BEAT HUNTER TO MEET RANGER", false],
    [5, "LEGEND", "BEAT SHADOW TO MEET LEGEND", true],
  ])("a robot answers a tap: %i, %s says how it comes, and shakes when the player has not met it", (i, _name, line, shakes) => {
    const now = i === 1 ? 0 : 2;
    const { s, tap, texts, clicks, travels } = openScreen(new DuelScene(), { state: { tutorialDone: true, botRank: now, bestRank: 3 } });
    tap(`robot:${i}`);
    expect(texts()).toContain(line);
    expect(texts()).not.toContain("WIN AND IT GETS STRONGER");
    expect([s.shakes.has(`robot:${i}`), clicks.at(-1).sound === "pod_locked"]).toEqual([shakes, shakes]);
    later(MOTION.holdMs + 1);
    expect(texts()).toContain("WIN AND IT GETS STRONGER");
    expect([travels, s.focusable().some((c) => c.id.startsWith("robot:"))]).toEqual([[], false]); // it starts nothing, and the keyboard passes it
  });

  it.each(SIZES)("keeps every word of the robots inside their panel at %ix%i", (width, height) => {
    const { s, texts } = openScreen(new DuelScene(), { state: { tutorialDone: true, botRank: 3, bestRank: 5 }, width, height });
    texts();
    const { rival } = buildDuelLayout();
    const words = s.kitLog.filter((l) => l.rect.y > rival.y && l.rect.x < rival.x + rival.width);
    expect(words.map((l) => l.text)).toEqual(expect.arrayContaining(["NOW", "BEST", ...BOT_RANKS]));
    for (const l of words) expect(l.rect.y + l.rect.height, l.text).toBeLessThanOrEqual(rival.y + rival.height - 4);
  });

  it("shows the bar of the section: HOME, the two tabs, the stars and the coins of the save", () => {
    const { texts } = openScreen(new DuelScene(), { state: { stars: 27, coins: 240 } });
    expect(texts()).toEqual(expect.arrayContaining(["HOME", "ISLANDS", "FREE DUEL", "27", "240"]));
  });

  it("slides to the islands and back under a bar that stands, and BACK leads Home from both", () => {
    const duel = openScreen(new DuelScene());
    duel.tap("tab:islands");
    duel.tap("back");
    expect(duel.travels.map((t) => [t.name, t.payload, t.kind, t.dir])).toEqual([["levels", undefined, "slide", -1], ["menu", undefined, "close", undefined]]);
    expect(duel.clicks).toEqual([{ source: "tab:islands" }, { source: "back", sound: "back" }]);
    vi.unstubAllGlobals();
    const map = openScreen(new LevelsScene());
    map.tap("tab:duel");
    map.tap("back");
    expect(map.travels.map((t) => [t.name, t.payload, t.kind, t.dir])).toEqual([["duel", undefined, "slide", 1], ["menu", undefined, "close", undefined]]);
    // the slide moves the page, from under the band to the foot of the screen, and the bar has the same rects on both
    const { scale, offsetY } = map.s.transform;
    for (const { region } of [duel.travels[0], map.travels[0]]) {
      expect(region.y).toBeGreaterThan(offsetY + GRID.bandBottom * scale);
      expect(region.y).toBeLessThan(offsetY + buildDuelLayout().maps[0].rect.y * scale);
      expect([region.x, region.width, region.y + region.height]).toEqual([0, 891, 411]);
    }
    const [islands, event, free] = tabRects(["ISLANDS", "EVENT", "FREE DUEL"]);
    const rects = (s) => Object.fromEntries(s.controls.filter((c) => /^(back|tab:.*|stars|coins)$/.test(c.id)).map((c) => [c.id, c.touch]));
    expect(rects(duel.s)).toEqual({ back: FRAME.back, "tab:islands": islands, "tab:event": event, stars: FRAME.stars, coins: FRAME.coins });
    expect(rects(map.s)).toEqual({ back: FRAME.back, "tab:event": event, "tab:duel": free, stars: FRAME.stars, coins: FRAME.coins });
  });

  it("counts no map as seen while the page still travels", () => {
    const { s, texts } = openScreen(new DuelScene(), { state: { unlocked: ["map:warehouse"] } });
    s.game.travelling = true;
    stand(texts, 1000);
    expect(loadProgress().seen).toEqual(createProgress().seen);
    s.game.travelling = false;
    stand(texts);
    expect(loadProgress().seen).toContain("map:warehouse");
  });

  it("clears the dot of a new map only when the page stood long enough", () => {
    const state = { unlocked: ["map:warehouse"] };
    const quick = openScreen(new DuelScene(), { state });
    quick.texts();
    quick.s.onExit();
    expect(loadProgress().seen).toEqual(createProgress().seen);
    vi.unstubAllGlobals();
    const long = openScreen(new DuelScene(), { state });
    stand(long.texts);
    long.s.onExit();
    expect(loadProgress().seen).toContain("map:warehouse");
  });
});
