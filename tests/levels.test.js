import { afterEach, describe, expect, it, vi } from "vitest";
import { LevelsScene, buildLevelsLayout, nodeAt } from "../src/scenes/LevelsScene.js";
import { DuelScene } from "../src/scenes/DuelScene.js";
import { BOT_RANKS, createProgress, isUnlocked, loadProgress, mostCoins, normalizeProgress, recordMatch, saveProgress } from "../src/config/progress.js";
import { LEVEL_GIFTS, giftsOfLevel, nextLevelGift } from "../src/config/gifts.js";
import { CHAPTER, levelFor, levelNews, levelSetup, playPayload } from "../src/config/levels.js";
import { nearestPrize } from "../src/config/nextThing.js";
import { getMap } from "../src/tower/towerMaps.js";
import { ROSTER } from "../src/hero/roster.js";
import { CASTLE, ISLAND, STOPS, islandPicture } from "../src/ui/islandWorld.js";
import { placeCache } from "../src/ui/placeCache.js";
import * as topBar from "../src/ui/topBar.js";
import { FRAME } from "../src/ui/frame.js";
import { GRID, HIT, MOTION } from "../src/theme/tokens.js";
import { beforeMatch } from "../src/ui/lobbyParts.js";
import { saveSettings } from "../src/config/settings.js";
import { checkTargets, gap, openScreen, useBakedMeshes, withMatrix } from "./helpers/menuScreens.js";

useBakedMeshes();

describe("level ladder screen", () => {
  afterEach(() => vi.unstubAllGlobals());

  // The LEVELS screen without a browser, for a player with `beaten` levels.
  function openLevels(beaten, payload) {
    const store = new Map();
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal("localStorage", { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) });
    saveProgress({ ...createProgress(), levels: "2".repeat(beaten), tutorialDone: beaten > 0, playMode: "duel" });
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
    const tabs = s.controls.filter((c) => c.id.startsWith("tab:")).map((c) => [c.id, c.touch]);
    expect(tabs.map(([id]) => id)).toEqual(["tab:event", "tab:duel"]); // the lit tab leads nowhere
    const bar = s.controls.filter((c) => ["back", "stars", "coins"].includes(c.id)).map((c) => [c.id, c.touch]);
    expect(bar).toHaveLength(3);
    const buttons = [...tabs, ...bar, ["prev", b.pager.prev], ["next", b.pager.next], ["now", b.now], ["play", b.play]];
    const nodes = s.controls.filter((c) => c.id.startsWith("level:")).map((c) => [c.id, c.touch]);
    expect(nodes).toHaveLength(CHAPTER);
    checkTargets([...buttons, ...nodes]);
    for (const [name, r] of [...buttons, ...nodes]) {
      expect(Math.min(r.width, r.height), name).toBeGreaterThanOrEqual(HIT.touch);
      expect(r.x, name).toBeGreaterThanOrEqual(GRID.left);
      expect(r.x + r.width, name).toBeLessThanOrEqual(GRID.right);
      expect(r.y + r.height, name).toBeLessThanOrEqual(GRID.bottom);
      for (const [other, q] of [...buttons, ...nodes]) if (other !== name) expect(gap(r, q), `${name} and ${other}`).toBeGreaterThanOrEqual(HIT.touchGap);
    }
    // nothing of the page under the bar, the flag of the castle included
    for (const r of [b.pager.prev, b.pager.next, b.now, b.ticket, b.play, ...nodes.map(([, n]) => n)]) expect(r.y).toBeGreaterThanOrEqual(GRID.bandBottom + HIT.touchGap);
    expect(CASTLE.top - 18 - 1).toBeGreaterThanOrEqual(GRID.bandBottom);
    expect(b.name.y - 12).toBeGreaterThanOrEqual(GRID.bandBottom + HIT.touchGap);
    expect(levelsIn(s)).toContain(beaten + 1); // it opens at the next level
    for (const [name, r] of nodes) { // on the island, left of the ticket
      expect(r.x, name).toBeGreaterThanOrEqual(ISLAND.x);
      expect(r.x + r.width, name).toBeLessThan(b.ticket.x);
    }
    expect(STOPS).toHaveLength(CHAPTER);
  });

  it("goes to the free duel by its tab and back, and marks the tab while a map is new", () => {
    const { s, tap, travels, texts } = openScreen(new LevelsScene(), { state: { unlocked: ["map:warehouse"] } });
    const dots = vi.spyOn(topBar, "paintDot").mockImplementation(() => {});
    expect(texts()).toEqual(expect.arrayContaining(["HOME", "ISLANDS", "FREE DUEL"]));
    expect(dots).toHaveBeenCalledTimes(1);
    expect(dots.mock.calls[0][3]).toBe(s.bar.frame.tabs[2].rect);
    dots.mockRestore();
    tap("tab:duel");
    expect(travels.map((t) => [t.name, t.kind, t.dir])).toEqual([["duel", "slide", 1]]);
    expect(travels[0].region.y).toBeGreaterThan(s.transform.offsetY + 76 * s.transform.scale); // the band stands
    vi.unstubAllGlobals();
    const duel = openScreen(new DuelScene());
    expect(duel.texts()).toEqual(expect.arrayContaining(["ISLANDS", "FREE DUEL"]));
    checkTargets(duel.s.controls.map((c) => [c.id, c.touch]));
    duel.tap("tab:islands");
    expect(duel.travels.map((t) => [t.name, t.kind, t.dir])).toEqual([["levels", "slide", -1]]);
  });

  it("plays the next level and the ones before it; from one after it the next level", () => {
    const { s, went, press, settle } = openLevels(12);
    press("play");
    expect(went).toEqual([["versus", { level: 13 }]]);
    expect(loadProgress().playMode).toBe("levels");
    press("level:15");
    settle();
    expect([s.picked, s.open]).toEqual([15, false]);
    press("play");
    expect(went.at(-1)).toEqual(["versus", { level: 13 }]);
    expect(went).toHaveLength(2);
    press("now");
    settle();
    press("level:12");
    press("play");
    expect(went.at(-1)).toEqual(["versus", { level: 12 }]);
  });

  it("says on the ticket of a locked level how many levels are still to go, the same number as the bubble of Home, and leads on: its PLAY starts the next one, as PLAY everywhere", () => {
    const { s, texts, tap, went, travels, clicks } = openScreen(new LevelsScene(), { state: { levels: "2332", tutorialDone: true, playMode: "duel" } });
    const key = () => s.byId.get("play");
    for (const [n, line] of [[6, "2 LEVELS TO GO"], [10, "6 LEVELS TO GO"], [30, "26 LEVELS TO GO"], [40, "36 LEVELS TO GO"], [7, "BEAT LEVEL 6"], [14, "BEAT LEVEL 13"]]) { // 4 are beaten; 6 gives a hero, the tens are champions
      s.pick(n);
      expect(texts()).toEqual(expect.arrayContaining([line, "PLAY", "LEVEL 5", `LEVEL ${n}`]));
      expect(texts().join()).not.toMatch(/LOCKED|FIRST/);
      expect([key().kind, Boolean(key().locked), s.hapticOf(key())]).toEqual(["primary", false, "medium"]);
    }
    tap("play");
    expect([went, travels[0].kind, clicks.at(-1), loadProgress().playMode]).toEqual([[["versus", { level: 5 }]], "iris", { source: "play" }, "levels"]);
    s.pick(5);
    expect(texts().join()).not.toMatch(/TO GO|BEAT LEVEL/);
    s.pick(7);
    s.focusId = null;
    s.onKeyDown({ code: "Enter" });
    expect(went.at(-1)).toEqual(["versus", { level: 5 }]);
  });

  it("a level that the bubble of Home names says the same number on its ticket", () => {
    for (const beaten of [12, 13, 28, 45]) {
      const { s, texts } = openScreen(new LevelsScene(), { state: { levels: "3".repeat(beaten), stars: 250, tutorialDone: true } });
      const prize = nearestPrize({ ...loadProgress(), wins: 0 }).thing;
      expect([beaten, prize.kind, prize.target.scene]).toEqual([beaten, "ahead", "levels"]);
      s.pick(prize.target.payload.level);
      if (!s.open) expect(texts()).toContain(prize.lines[0]);
      vi.unstubAllGlobals();
    }
  });

  it("the ticket of a locked level starts the tutorial, and says so, when that is what PLAY starts", () => {
    const { s, texts, tap, went } = openScreen(new LevelsScene(), { state: { levels: "2332", tutorialDone: false }, payload: { level: 7 } });
    expect(texts()).toEqual(expect.arrayContaining(["BEAT LEVEL 6", "PLAY", "TUTORIAL"]));
    tap("play");
    expect(went).toEqual([["versus", playPayload({ ...loadProgress(), playMode: "levels" })]]);
    expect(went[0][1].level).toBeUndefined();
    s.pick(5);
    expect(texts()).not.toContain("TUTORIAL"); // a level that is picked is that level
  });

  it("picks the level of a round window and of the castle, and a stop of an island that still sails where it is drawn", () => {
    const { s, at, settle } = openLevels(4);
    const touch = (x, y) => {
      s.handlePointerDown(at(x, y), s.game);
      s.handlePointerUp(at(x, y), s.game);
      if (s.pending) s.firePending(s.game);
    };
    const six = nodeAt(6, 0);
    touch(six.x, six.y - 43); // HOOP in its window
    expect(s.picked).toBe(6);
    s.pick(5);
    const ten = nodeAt(10, 0);
    touch(ten.x + 66, ten.y - 78); // NAP over the castle
    expect(s.picked).toBe(10);
    s.pick(5);
    touch(ten.x - 66, ten.y - 78); // STRIPES on its other side
    expect(s.picked).toBe(10);
    s.pick(5);
    touch(CASTLE.x, CASTLE.top + 60);
    expect(s.picked).toBe(10);
    s.pick(5);
    s.pick(15); // it sails now
    const there = nodeAt(12, 1);
    touch(there.x, there.y); // where the stop will be: nothing is there yet
    expect(s.picked).toBe(15);
    while (Math.abs(s.at - s.goal) > 0.2) s.update(1 / 60);
    let now = nodeAt(12, s.at);
    expect(now.x - there.x).toBeGreaterThan(60);
    touch(now.x, now.y);
    expect(s.picked).toBe(12);
    // a finger that is down holds the stop it met, while the island sails on
    s.pick(5);
    s.pick(15);
    while (Math.abs(s.at - s.goal) > 0.3) s.update(1 / 60);
    now = nodeAt(13, s.at);
    s.handlePointerDown(at(now.x, now.y), s.game);
    for (let i = 0; i < 6; i += 1) s.update(1 / 60);
    expect(now.x - nodeAt(13, s.at).x).toBeGreaterThan(40);
    s.handlePointerUp(at(now.x, now.y), s.game);
    if (s.pending) s.firePending(s.game);
    expect(s.picked).toBe(13);
    settle();
    touch(there.x, there.y);
    expect(s.picked).toBe(12);
  });

  it("sails under a second finger while the first one only rests on the sea", () => {
    const { s, at } = openLevels(14);
    s.pick(5);
    s.at = s.goal;
    s.handlePointerDown(at(80, 300), s.game);
    const two = (x) => ({ ...at(x, 200), id: 2 });
    s.handlePointerDown(two(500), s.game);
    s.handlePointerMove(two(300));
    s.handlePointerUp(two(300), s.game);
    expect(s.goal).toBe(1);
  });

  it("sails one island when two fingers swipe together, whichever lifts first", () => {
    for (const first of [1, 2]) {
      const { s, at } = openLevels(14);
      s.pick(5);
      s.at = s.goal;
      const two = (id, k) => ({ ...at(500 + (id - 1) * 70 - k * 20, 200), id });
      for (const id of [1, 2]) s.handlePointerDown(two(id, 0), s.game);
      for (let k = 1; k < 9; k += 1) for (const id of [1, 2]) s.handlePointerMove(two(id, k));
      s.handlePointerUp(two(first, 8), s.game);
      s.update(1 / 60);
      s.handlePointerMove(two(3 - first, 9));
      s.handlePointerUp(two(3 - first, 9), s.game);
      expect([s.goal, s.fingers.size], `finger ${first}`).toEqual([1, 0]);
    }
  });

  it("starts from where the map is, not from where it was when the finger came down", () => {
    const { s, at } = openLevels(14);
    s.pick(5);
    s.pick(15); // it sails to the next island
    s.handlePointerDown(at(500, 200), s.game);
    while (Math.abs(s.at - s.goal) > 0.2) s.update(1 / 60);
    const here = s.at;
    s.handlePointerMove(at(491, 200));
    expect(Math.abs(s.at - here)).toBeLessThan(0.05);
  });

  it("sails under the first finger also when another one lands beside it, and under the second tap of a double tap", () => {
    for (const echo of [false, true]) {
      const { s, at } = openLevels(14);
      s.pick(5);
      s.at = s.goal;
      s.handlePointerDown({ ...at(500, 200), echo }, s.game);
      s.handlePointerDown({ ...at(80, 300), id: 2 }, s.game);
      s.handlePointerMove(at(300, 200));
      s.handlePointerUp(at(300, 200), s.game);
      expect(s.goal).toBe(1);
    }
  });

  it("keeps the lines of the ticket short enough for a small screen", () => {
    const { s, texts } = openScreen(new LevelsScene(), { state: { levels: "1332", tutorialDone: true }, payload: { level: 1 } });
    const lines = texts().filter((t) => t.includes("FLAME"));
    expect(lines).toEqual(["WIN 3\u20130: ALL 3 FLAMES", "+10 A NEW FLAME"]);
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(21); // 202 px of the ticket at 800 x 360 (scripts/film/audit.cjs measures it)
  });

  // The letters of Inter 600 in thousandths of their size, measured in the game. Chakra Petch is no wider.
  const LETTERS = Object.fromEntries("0:660 1:423 2:623 3:636 4:666 5:612 6:640 7:576 8:640 9:640 A:728 B:659 C:737 D:722 E:605 F:588 G:749 H:746 I:277 J:580 K:703 L:565 M:922 N:759 O:769 P:645 Q:773 R:652 S:650 T:660 U:736 V:728 W:1020 X:720 Y:713 Z:652 \u00b7:319 \u2013:500 -:465 +:673"
    .split(" ").map((pair) => [pair[0], Number(pair.slice(2))]).concat([[" ", 252], [":", 319]]));
  it.each([[800, 360], [844, 390], [891, 411]])("keeps every line of the ticket of the first 400 levels inside it at %ix%i, and loses none", (width, height) => {
    const { s } = openScreen(new LevelsScene(), { state: { levels: "2", tutorialDone: true }, width, height });
    s.drawIsland = s.paintAhead = () => {};
    s.last = 400; // as if the map was open that far, with every gift still to win
    const gradient = { addColorStop() {} };
    const own = withMatrix({ font: "", letterSpacing: "0px", createLinearGradient: () => gradient, createRadialGradient: () => gradient });
    own.measureText = (text) => ({ width: [...String(text)].reduce((sum, l) => sum + LETTERS[l] / 1000 * parseFloat(own.font.match(/([\d.]+)px/)[1]) + parseFloat(own.letterSpacing), 0) });
    const ctx = new Proxy(own, { get: (o, k) => o[k] ?? (() => {}) });
    const { ticket, text } = s.box;
    // Every ticket with its level open, and with ten levels before it: that one with a gift has no room for a third line.
    for (let n = 1; n <= 400; n += 1) for (const next of [n, n - 10].filter((k) => k > 0)) {
      s.next = next;
      s.pick(n);
      s.render(ctx, 1, null);
      const said = s.kitLog.filter((e) => e.owner?.x === ticket.x);
      said.forEach((a, i) => said.slice(i + 1).forEach((b) => expect(gap(a.rect, b.rect), `level ${n}: ${a.text} and ${b.text}`).toBeGreaterThan(-3))); // the boxes of two lines may touch, no words do
      const lowest = Math.max(...said.map((e) => e.rect.y + e.rect.height / 2));
      expect(lowest, `level ${n}`).toBeLessThanOrEqual(s.box.play.y - 8);
      for (const e of said) {
        expect(e.rect.width, `level ${n}: ${e.text}`).toBeGreaterThan(0);
        expect(e.rect.x + e.rect.width, `level ${n}: ${e.text}`).toBeLessThanOrEqual(text.x + text.width + 0.5);
      }
      const all = said.map((e) => e.text).join(" ");
      const short = next < n && giftsOfLevel(s.progress, n).length > 0;
      // Two robots and a hero: a ticket with a gift has no room for the map, so it shows only while the level is open.
      if (n === 176 && width < 891) expect(said.some((e) => e.text === getMap(s.level.map).name), "the map of level 176").toBe(!short);
      const words = `${levelNews(s.level)} ${short ? "" : levelSetup(s.level)}`.split(" ").filter((word) => word && word !== "\u00b7"); // a line may break there
      for (const word of words) expect(all, `level ${n}`).toContain(word);
    }
  });

  it("names the hearts and the map of a champion, one or two, and no rank: a robot before it can have a higher one", () => {
    const { s, texts } = openScreen(new LevelsScene(), { state: { levels: "3".repeat(29), tutorialDone: true, coins: 2000 } });
    for (let n = 10; n <= 200; n += 10) {
      const level = levelFor(n);
      const hearts = level.rivals.map((r) => r.hp);
      expect([level.kind, levelNews(level)]).toEqual(["champion", hearts.length > 1 ? `2 CHAMPIONS · ${hearts.join(" + ")} HEARTS` : `${hearts[0]} HEARTS`]);
      expect(levelSetup(level)).not.toBe("");
    }
    // A player that holds the island's coins meets them with more hearts (config/championGate.js), and the ticket says why.
    // Beaten champions are played again as they are.
    s.pick(10);
    expect(texts()).toContain("6 HEARTS");
    s.pick(20);
    expect(texts()).toContain("2 CHAMPIONS · 3 + 3 HEARTS");
    s.pick(30);
    expect(texts()).toEqual(expect.arrayContaining(["10 HEARTS", "UPGRADE"]));
    expect(texts().filter((t) => BOT_RANKS.some((rank) => t.includes(rank)))).toEqual([]);
  });

  it("paints every island with all its shallow water inside its picture: no straight edge", () => {
    for (const px of [1, 2]) {
      for (let chapter = 0; chapter < 80; chapter += 1) {
        const water = []; // the outline of the first shape that is filled, the widest one
        let filled = false;
        let from;
        const line = (...to) => { if (!filled) water.push(to); from = to; };
        const own = withMatrix({
          createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
          moveTo: line,
          quadraticCurveTo: (cx, cy, x, y) => { const [ax, ay] = from; line((ax + 2 * cx + x) / 4, (ay + 2 * cy + y) / 4); line(x, y); },
          fill: () => { filled = true; },
        });
        vi.stubGlobal("document", { createElement: () => ({ getContext: () => new Proxy(own, { get: (o, k) => o[k] ?? (() => {}) }) }) });
        const { width, height } = islandPicture(chapter, px);
        expect(water.length).toBeGreaterThan(20);
        const m = own.getTransform();
        for (const [x, y] of water) {
          const at = [m.a * x + m.e, m.d * y + m.f];
          expect(Math.min(at[0], at[1], width - at[0], height - at[1]), `island ${chapter + 1} at ${x}, ${y}`).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });

  it("says how flames are lit only on a beaten level that misses some, and it is true", () => {
    const { s, texts } = openScreen(new LevelsScene(), { state: { levels: "132", tutorialDone: true } });
    const flames = (n) => { s.pick(n); return texts().filter((t) => t.includes("FLAME")).length; };
    expect([1, 2, 3, 4, 5].map(flames)).toEqual([2, 1, 2, 0, 0]);
    s.pick(2);
    expect(texts()).toContain("ALL 3 FLAMES WON");
    const play = (botScore) => recordMatch({ ...createProgress(), levels: "132" }, { won: true, playerScore: 3, botScore, rounds: [], level: { n: 1, rank: 0 }, map: "tower" }).state.levels[0];
    expect([0, 1, 2].map(play)).toEqual(["3", "2", "1"]);
  });

  it("names every gift of a level with its kind on the ticket, until it is won", () => {
    const { s, texts } = openScreen(new LevelsScene(), { state: { levels: "3".repeat(9), tutorialDone: true } });
    const said = (n) => { s.pick(n); return texts(); };
    expect(said(10)).toEqual(expect.arrayContaining(["YOU CAN WIN", "HERO", "NAP", "DESIGN", "STRIPES", "UP TO", `+${mostCoins(10)}`]));
    expect(said(15)).toEqual(expect.arrayContaining(["WIN A HERO", "NOVA", "UP TO", `+${mostCoins(15)}`]));
    expect(said(50)).toEqual(expect.arrayContaining(["WIN A DESIGN", "ZIGZAG", "UP TO", `+${mostCoins(50)}`]));
    for (const n of [3, 11, 40]) expect(said(n).join()).not.toMatch(/YOU CAN WIN|WIN A /); // won, or it gives coins only
    expect(said(11)).toContain(`UP TO +${mostCoins(11)}`);
  });

  it("the gifts of the levels are those a win really gives", () => {
    let state = createProgress();
    for (let n = 1; n <= 101; n += 1) {
      const promised = giftsOfLevel(state, n).map((g) => `${g.kind}:${g.id}`);
      expect(nextLevelGift(state)?.level ?? Infinity).toBeGreaterThanOrEqual(n);
      const { state: after, summary } = recordMatch(state, { won: true, playerScore: 3, botScore: 0, rounds: [true, true, true], botHero: "clunk", level: { n, rank: 0 }, map: "tower" });
      expect(summary.unlocked.filter((g) => ["hero", "design"].includes(g.kind)).map((g) => `${g.kind}:${g.id}`).sort(), `level ${n}`).toEqual(promised.sort());
      state = after;
    }
    expect(nextLevelGift(state)).toBeNull();
    expect(LEVEL_GIFTS).toHaveLength(12);
    const early = normalizeProgress({ ...createProgress(), unlocked: ["hero:gulp"], levels: "3" }); // an older save holds a hero before its level
    expect(giftsOfLevel(early, 30)).toEqual([{ level: 30, kind: "design", id: 3 }]);
  });

  // A design can come before a hero: an older save can hold every hero of the first levels, and no design.
  it("the next gift is the one with the fewest levels to go, whatever its kind", () => {
    expect(LEVEL_GIFTS.map((g) => g.level)).toEqual(LEVEL_GIFTS.map((g) => g.level).sort((a, b) => a - b));
    expect(LEVEL_GIFTS.filter((g) => g.level === 10).map((g) => g.kind)).toEqual(["hero", "design"]); // the hero of a level first
    const before = normalizeProgress({ ...createProgress(), tutorialDone: true, matches: 20, stars: 224, levels: "2".repeat(8), unlocked: ROSTER.filter((c) => c.id !== "gulp").map((c) => `hero:${c.id}`) });
    const { state } = recordMatch(before, { won: false, playerScore: 1, botScore: 3, rounds: [true, false, false, false], botHero: "clunk", level: { n: 9, rank: 1 }, map: "tower" });
    expect(isUnlocked(state, "hero", "gulp")).toBe(false);
    expect(nextLevelGift(state)).toEqual({ level: 10, kind: "design", id: 1 });
    expect(nearestPrize(state).thing).toMatchObject({ id: "ahead:design:1", lines: ["2 LEVELS TO GO", "DESIGN · STRIPES"] });
  });

  it("with REDUCE FLASHING fades to another island and never shows one on its way", () => {
    const { s, pages, texts, tap } = openScreen(new LevelsScene(), { state: { levels: "2332" } });
    texts();
    s.reduceFlashing = true;
    tap("level:7"); // the same island: nothing to fade
    expect([s.picked, pages.length]).toEqual([7, 0]);
    tap("next");
    expect([pages.length, s.at, s.picked]).toEqual([1, 1, 11]);
    expect(pages[0].region.y).toBeGreaterThan(s.transform.offsetY + GRID.bandBottom * s.transform.scale - 1); // the bar stands
  });

  it("leaves the arrows clear of a hero on the first stop, and the last island whole", () => {
    const b = buildLevelsLayout();
    const { x, y } = nodeAt(1, 0);
    const hero = { x: x - 24, y: y - 9 - 47, width: 48, height: 47 };
    expect(gap(hero, b.pager.prev)).toBeGreaterThanOrEqual(0);
    const { s, settle } = openLevels(4);
    s.pick(1e9);
    settle();
    expect(levelsIn(s)).toHaveLength(CHAPTER);
    expect(s.picked % CHAPTER).toBe(0);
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
    expect([s.picked, s.at]).toEqual([140, 13]); // a hundred levels ahead can be seen, up to the end of that island
    expect(levelsIn(s)).toHaveLength(CHAPTER);
    drag(560, 60);
    expect(s.at).toBe(13);
  });

  it("walks the hero on to the next stop after a win, and stands still when nothing changed", () => {
    const { s, game } = openLevels(4);
    const spot = (n) => { const { x, y } = nodeAt(n, 0); return { x, y: y - 9 }; };
    expect(s.walkSpot(0)).toEqual(spot(5));
    s.onExit();
    saveProgress({ ...loadProgress(), levels: "22223" });
    s.onEnter(game, {});
    expect(s.walkSpot(0).x).toBeCloseTo(spot(5).x, 3);
    const half = s.walkSpot(750);
    expect(half.x).toBeGreaterThan(spot(5).x);
    expect(half.x).toBeLessThan(spot(6).x);
    expect(s.walkSpot(5000)).toEqual(spot(6));
    s.onExit();
    s.onEnter(game, {});
    expect(s.walks).toBe(false);
  });

  it("puts what a level gives next to its stop, until it is won: a hero, and the design of a champion", () => {
    const shown = (state) => {
      const { s, texts } = openScreen(new LevelsScene(), { state });
      const gifts = [];
      s.drawGift = (_c, n, gift, i) => gifts.push(`${n} ${gift.kind} ${i}`);
      const words = texts();
      expect(words.join()).not.toMatch(/undefined|NaN/);
      return gifts;
    };
    const castle = (n) => [`${n} hero 0`, `${n} design 1`];
    expect(shown({})).toEqual(["3 hero 0", "6 hero 0", ...castle(10)]);
    expect(shown({ levels: "3333" })).toEqual(["6 hero 0", ...castle(10)]);
    expect(shown({ levels: "3".repeat(10) })).toEqual(["15 hero 0", ...castle(20)]);
    expect(shown({ levels: "3".repeat(40) })).toEqual(["50 design 0"]);
    expect(shown({ levels: "3".repeat(30) })).toEqual([]);
  });
});

// After a level the way back leads over the map (lobby.md 4): the reward show plays here.
describe("the level map after a level", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
  // The map as the Result opens it: the save of before the match, and what the match paid.
  function afterLevel({ calm = false, from = "game_over" } = {}) {
    let t = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => t);
    const o = openScreen(new LevelsScene(), { state: { tutorialDone: true, matches: 9, levels: "2332", stars: 27, coins: 240 } });
    o.s.onExit();
    beforeMatch.save = loadProgress();
    saveProgress({ ...loadProgress(), levels: "23323", stars: 31, coins: 300 });
    saveSettings({ reduceFlashing: calm });
    o.s.onEnter(o.game, { from });
    saveSettings({ reduceFlashing: false });
    const counts = () => o.texts().filter((w) => /^\d+$/.test(w)).map(Number).filter((n) => n > 20); // the stops are 1 to 10
    return { ...o, counts, pass: (ms) => { t += ms; } };
  }

  it("counts the stars and the coins up inside 1.6 s, once", () => {
    const o = afterLevel();
    const seen = [];
    for (let ms = 0; ms <= MOTION.showMs; ms += 16) { seen.push(o.counts()); o.pass(16); }
    expect([seen[0], seen.at(-1)]).toEqual([[27, 240], [31, 300]]);
    expect([...new Set(seen.map(([n]) => n))]).toEqual([27, 28, 29, 30, 31]);
    expect([o.s.reward, beforeMatch.save]).toEqual([null, null]);
  });

  it("lets the stars and the coins fly to their counts, each star with its tick, and paints no island meanwhile", () => {
    const o = afterLevel();
    const inAir = [];
    const draw = o.s.reward.draw.bind(o.s.reward);
    o.s.reward.draw = (ctx, ms, spots) => {
      let n = 0;
      draw(new Proxy(ctx, { get: (c, k) => (k === "drawImage" ? () => { n += 1; } : c[k]) }), ms, spots);
      inAir.push(n);
      const { coinAt, starAt, from } = spots;
      expect([coinAt.y, starAt.y]).toEqual([FRAME.coins.y + FRAME.coins.height / 2, FRAME.stars.y + FRAME.stars.height / 2]);
      expect(coinAt.x).toBeGreaterThan(FRAME.coins.x);
      expect(from.x).toBeCloseTo(o.s.walkSpot(o.s.visit.ms).x, 5); // from where the hero is now
    };
    placeCache.clear(); // no island is left from another test
    const painted = vi.spyOn(o.s, "islandOf");
    for (let ms = 0; ms <= MOTION.showMs && o.s.reward; ms += 16) { o.counts(); o.pass(16); }
    expect(Math.max(...inAir)).toBeGreaterThan(2);
    expect(inAir[0]).toBe(0);
    expect(o.sounds.length).toBeGreaterThanOrEqual(4);
    expect(new Set(painted.mock.calls.map(([ch]) => ch))).toEqual(new Set([0])); // the one on the screen
    for (let ms = 0; ms <= 2000; ms += 100) { o.counts(); o.pass(100); }
    expect(painted.mock.calls.some(([ch]) => ch === 1)).toBe(true); // and the next one after it
  });

  it("waits with the picture: a stop of a second eats nothing of it", () => {
    const o = afterLevel();
    expect(o.counts()).toEqual([27, 240]);
    o.pass(1000);
    expect(o.counts()).toEqual([27, 240]);
    expect(o.s.visit.ms).toBeLessThan(MOTION.baseMs);
  });

  it("is not played when the map is opened from another place: Home still pays it", () => {
    const o = afterLevel({ from: "menu" });
    expect(o.counts()).toEqual([31, 300]);
    expect(o.s.reward).toBe(null);
    expect(beforeMatch.save).toMatchObject({ stars: 27 });
    beforeMatch.save = null;
  });

  it("ends at the true counts on a touch and on a key, and does not play with REDUCE FLASHING", () => {
    const a = afterLevel();
    expect(a.counts()).toEqual([27, 240]);
    a.s.handlePointerDown(a.point(300, 200), a.game);
    expect(a.counts()).toEqual([31, 300]);
    const b = afterLevel();
    b.counts();
    b.s.onKeyDown({ code: "Tab", preventDefault() {} });
    expect(b.counts()).toEqual([31, 300]);
    expect(afterLevel({ calm: true }).counts()).toEqual([31, 300]);
  });
});

// Travel (harness/design/lobby.md 5): PLAY closes the iris on its key, BACK closes to the lobby.
describe("the level map travels", () => {
  it("closes the iris on PLAY with the picked level, and closes to the lobby with BACK", () => {
    for (const [width, height] of [[891, 411], [800, 360]]) {
      const { s, tap, travels } = openScreen(new LevelsScene(), { state: { levels: "2332", tutorialDone: true }, width, height });
      tap("play");
      tap("back");
      const r = s.box.play;
      const { scale, offsetX, offsetY } = s.transform;
      expect(travels).toEqual([
        { name: "versus", payload: { level: 5 }, kind: "iris", origin: { x: offsetX + (r.x + r.width / 2) * scale, y: offsetY + (r.y + r.height / 2) * scale, r: (Math.min(r.width, r.height) / 2) * scale }, lit: false },
        { name: "menu", payload: undefined, kind: "close", origin: undefined, lit: undefined },
      ]);
      expect(s.sceneName).toBe("levels");
      vi.unstubAllGlobals();
    }
  });

  it("keeps the pictures of three islands at most in the place cache, and the sea with them", () => {
    placeCache.clear();
    const { s, texts } = openScreen(new LevelsScene(), { state: { levels: "3".repeat(45), tutorialDone: true } });
    texts();
    for (let chapter = 0; chapter < 5; chapter += 1) {
      s.sail?.(chapter);
      for (let i = 0; i < 80; i += 1) s.update(1 / 60);
      texts();
    }
    expect(s.islands.size).toBeLessThanOrEqual(3);
    expect([...placeCache.map.keys()].filter((k) => k.startsWith("island")).length).toBeLessThanOrEqual(3);
    expect([...placeCache.map.keys()].some((k) => k.startsWith("sea|"))).toBe(true);
    s.onExit();
    expect([...placeCache.map.keys()].some((k) => k.startsWith("sea|"))).toBe(true); // kept for the next visit
    placeCache.clear();
  });
});
