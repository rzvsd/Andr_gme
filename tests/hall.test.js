import { afterEach, describe, expect, it, vi } from "vitest";
import { HallScene, buildHallLayout } from "../src/scenes/HallScene.js";
import { DuelScene, buildDuelLayout } from "../src/scenes/DuelScene.js";
import { createProgress, loadProgress, openDay, recordMatch } from "../src/config/progress.js";
import { marks, newLeaves } from "../src/config/marks.js";
import { goUp } from "../src/core/nav.js";
import { nextThing } from "../src/config/nextThing.js";
import { LanternBookScene } from "../src/scenes/LanternBookScene.js";
import { WorkshopScene } from "../src/scenes/WorkshopScene.js";
import { heroOrder } from "../src/hero/roster.js";
import { heroLayer } from "../src/scenes/versus/versusHeroLayer.js";
import { menuStills } from "../src/ui/lanternCard.js";
import { POWERS, UPGRADES } from "../src/config/powers.js";
import { COLORS, DESIGN_BOX, GRID, HIT, MOTION, SPACE } from "../src/theme/tokens.js";
import { FRAME, tabRects } from "../src/ui/frame.js";
const WINGS = [["heroes", "HEROES"], ["champions", "CHAMPIONS"], ["medals", "MEDALS"]];
import * as hallWorld from "../src/ui/hallWorld.js";
import { area, checkTargets, gap, later, openScreen, stand, useBakedMeshes } from "./helpers/menuScreens.js";

useBakedMeshes();

describe("hero hall", () => {
  afterEach(() => vi.unstubAllGlobals());
  const count = heroOrder().length;

  it.each(Array.from({ length: 8 }, (_, i) => i))("keeps the touch rules with pod %i in front, and every pod on the screen", (i) => {
    const b = buildHallLayout(i, count);
    checkTargets([["book", b.book], ["side", b.side], ["play", b.play]]);
    b.pods.forEach((r, k) => {
      expect(Math.min(r.width, r.height), `pod ${k}`).toBeGreaterThanOrEqual(HIT.touch);
      expect(r.x, `pod ${k}`).toBeGreaterThanOrEqual(SPACE.noTapX);
      expect(r.x + r.width, `pod ${k}`).toBeLessThanOrEqual(DESIGN_BOX.width - SPACE.noTapX);
      expect(r.y, `pod ${k}`).toBeGreaterThanOrEqual(GRID.bandBottom + HIT.touchGap);
      expect(r.y + r.height, `pod ${k}`).toBeLessThanOrEqual(b.strip.y);
      if (k) expect(r.x - (b.pods[k - 1].x + b.pods[k - 1].width)).toBeGreaterThanOrEqual(HIT.touchGap - 1e-6);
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

  it("starts the next level with PLAY, also after a free duel, and the key says which", () => {
    const { texts, tap, went } = openScreen(new HallScene(), { state: { levels: "2222", tutorialDone: true, playMode: "duel", seen: ["hero:zip"] } });
    expect(texts()).toEqual(expect.arrayContaining(["PLAY", "LEVEL 5 · AS DOT"]));
    tap("pod:clunk");
    expect(texts()).toContain("LEVEL 5 · AS CLUNK");
    tap("pod:gulp"); // locked: the hero in use plays
    expect(texts()).toContain("LEVEL 5 · AS CLUNK");
    tap("play");
    expect([went, loadProgress().playMode]).toEqual([[["versus", { level: 5 }]], "levels"]);
  });

  it("says on PLAY that the tutorial comes again", () => {
    const { texts, tap, went } = openScreen(new HallScene(), { state: { levels: "2222", tutorialDone: false, seen: ["hero:zip"] } });
    expect(texts()).toContain("THE TUTORIAL AGAIN");
    tap("play");
    expect(went[0][1].level).toBeUndefined();
  });

  // The upgrades never end (T-382), so UPGRADE leads to them even when every first step is bought (T-399).
  it("sends a hero with every first step bought on to its upgrades", () => {
    const all = Object.fromEntries(UPGRADES.map((u) => [u.id, u.prices.length]));
    const { texts, tap, went } = openScreen(new HallScene(), { state: { upgrades: { dot: all } } });
    expect(texts()).toContain("UPGRADE");
    expect(texts()).not.toContain("DRESS UP");
    tap("upgrade");
    expect(went).toEqual([["workshop", { tab: "upgrades" }]]);
  });

  // The third wing (T-399): the medal shelf, every medal, with the count of the won ones after the tabs.
  it("shows the medal shelf in the MEDALS wing, and PLAY still starts a match", () => {
    const { s, texts, tap, went } = openScreen(new HallScene(), { state: { levels: "3", wins: 1, medals: ["firstWin"] } });
    tap("tab:medals");
    expect(s.wing).toBe("medals");
    expect(texts()).toEqual(expect.arrayContaining(["MEDALS", "FIRST WIN", "1 / 12", "1 WON · 20 COINS FROM MEDALS"]));
    expect(s.controls.some((c) => c.id.startsWith("pod:"))).toBe(false);
    expect(s.byId.has("upgrade")).toBe(false);
    tap("play");
    expect(went.at(-1)[0]).toBe("versus");
  });

  it("writes the name of a locked hero in the colour for words on lit glass", () => {
    const { words } = openScreen(new HallScene());
    expect(words().find((w) => w.text === "GULP").color).toBe(COLORS.mutedOn);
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

  it("the coins lead to the upgrades of the hero in front, and leave the hero in use when that one is locked", () => {
    const { s, tap, went } = openScreen(new HallScene(), { state: { levels: "333" } });
    expect([s.hero, loadProgress().equipped.hero]).toEqual(["zip", "dot"]); // it is new, so the hall opened there
    tap("coins");
    expect(loadProgress().equipped.hero).toBe("zip");
    tap("pod:gulp");
    tap("coins");
    expect(loadProgress().equipped.hero).toBe("zip");
    expect(went.map(([name, p]) => [name, p.tab])).toEqual([["workshop", "upgrades"], ["workshop", "upgrades"]]);
  });

  it("says NOT SAVED when storage refuses the hero, and names the one a match starts with", () => {
    const { texts, tap } = openScreen(new HallScene(), { state: { levels: "333", tutorialDone: true, equipped: { hero: "zip" }, seen: ["hero:zip"] } });
    const kept = globalThis.localStorage.getItem;
    vi.stubGlobal("localStorage", { getItem: kept, setItem: () => { throw new Error("full"); } });
    vi.spyOn(console, "warn").mockImplementation(() => {});
    tap("pod:clunk");
    expect(texts()).toEqual(expect.arrayContaining(["CLUNK", "NOT SAVED ON THIS PHONE", "LEVEL 4 · AS ZIP"]));
    tap("pod:zip");
    expect(texts()).not.toContain("NOT SAVED ON THIS PHONE");
    vi.restoreAllMocks();
  });

  it("goes nowhere with a hero that was not stored: the first tap says so, the next one goes on with the stored hero", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const [id, place] of [["play", "versus"], ["upgrade", "workshop"], ["coins", "workshop"]]) {
      const { s, texts, tap, went, full } = openScreen(new HallScene(), { state: { levels: "333", tutorialDone: true } });
      expect([s.hero, texts().includes("LEVEL 4 · AS ZIP")]).toEqual(["zip", true]); // it is new, so the hall opened there
      full.on = true;
      tap(id);
      expect([id, went]).toEqual([id, []]);
      expect(texts()).toEqual(expect.arrayContaining(["NOT SAVED ON THIS PHONE", "LEVEL 4 · AS DOT"]));
      tap(id);
      expect([id, went.map(([name]) => name), loadProgress().equipped.hero]).toEqual([id, [place], "dot"]);
      vi.unstubAllGlobals();
    }
    const { tap, went } = openScreen(new HallScene(), { state: { levels: "333", tutorialDone: true } });
    tap("play"); // stored: one tap
    expect([went.map(([name]) => name), loadProgress().equipped.hero]).toEqual([["versus"], "zip"]);
    vi.restoreAllMocks();
  });

  it("opens at a hero that is new, and marks it as seen when it stood there long enough", () => {
    const { s, texts } = openScreen(new HallScene(), { state: { levels: "333" } });
    expect(s.hero).toBe("zip");
    expect(texts()).toContain("NEW");
    expect(loadProgress().equipped.hero).toBe("dot"); // only shown: a tap, UPGRADE or PLAY puts it in use
    s.onExit();
    expect(loadProgress().seen).not.toContain("hero:zip"); // in and out at once: nobody saw it
    s.onEnter({ viewWidth: 891, viewHeight: 411 }, {});
    s.game.travelling = true;
    stand(texts);
    s.onExit();
    expect(loadProgress().seen).not.toContain("hero:zip"); // the time of the travel does not count
    s.onEnter({ viewWidth: 891, viewHeight: 411 }, {});
    expect(s.hero).toBe("zip");
    stand(texts);
    s.onExit();
    expect(loadProgress().seen).toContain("hero:zip");
    expect(loadProgress().seen).not.toContain("hero:gulp");
    s.onEnter(s.game ?? { viewWidth: 891, viewHeight: 411 }, { payload: { hero: "nova" } });
    expect(s.hero).toBe("nova");
    expect(texts()).not.toContain("NEW");
  });

  it("shows a dot on the pod of a hero with new night lights, which only its page clears", () => {
    const { s, texts } = openScreen(new HallScene(), { state: { heroWins: { dot: 10 } } });
    const dots = () => { const drawn = vi.spyOn(s.marks, "draw"); texts(); const keys = drawn.mock.calls.map((c) => c[2]).filter((key) => s.marks.alpha(key, performance.now())); drawn.mockRestore(); return keys; };
    expect(dots()).toEqual(["night:dot"]);
    expect(texts()).not.toContain("NEW"); // the hero itself is not new
    stand(texts);
    s.onExit();
    expect(loadProgress().seen).toEqual([]);
    s.onEnter({ viewWidth: 891, viewHeight: 411 }, {});
    expect(dots()).toEqual(["night:dot"]);
    const seen = openScreen(new HallScene(), { state: { heroWins: { dot: 10 }, seen: ["night:dot"] } });
    expect(seen.s.marks.has("night:dot")).toBe(false);
  });

  it("clears the mark of a hero while its pod stands, not on the way out, and leaves a locked one its mark", () => {
    const { s, texts } = openScreen(new HallScene(), { state: { levels: "333", unlocked: ["thing:moon"] } });
    expect(marks(loadProgress()).sections.heroes).toBe(true);
    texts();
    expect(s.marks.alpha("hero:zip", performance.now())).toBe(1);
    later(MOTION.seenMs);
    texts();
    expect(loadProgress().seen).toEqual(["hero:zip"]); // at once: the page is still open
    expect(texts()).toContain("NEW"); // the word stays for this visit
    later(MOTION.releaseMs / 2);
    const half = s.marks.alpha("hero:zip", performance.now());
    expect(half).toBeGreaterThan(0);
    expect(half).toBeLessThan(1);
    expect(s.marks.alpha("hero:zip", performance.now(), true)).toBe(0); // REDUCE FLASHING: at once
    later(MOTION.releaseMs);
    expect(s.marks.alpha("hero:zip", performance.now())).toBe(0);
    expect(newLeaves(loadProgress())).toEqual(["thing:moon"]); // the hall shows no toy
  });

  it("opens at the hero that stood on the hero page, also while another one is new", () => {
    const { s, game } = openScreen(new HallScene(), { state: { levels: "333", equipped: { hero: "clunk" } } });
    expect(s.hero).toBe("zip");
    s.onExit();
    s.onEnter(game, { from: "workshop" });
    expect(s.hero).toBe("clunk");
  });

  // The bar of every page (harness/design/lobby.md 2): BACK, the tabs of the two wings (T-396), the stars, the coins, and
  // the star book as the tool.
  it.each([[844, 390], [800, 360], [891, 411]])("stands under the bar at %ix%i, by the touch rules, with nothing under the band", (width, height) => {
    const { s, texts } = openScreen(new HallScene(), { state: { levels: "3".repeat(9), stars: 27, coins: 240 }, width, height });
    expect(texts()).toEqual(expect.arrayContaining(["HOME", "HEROES", "CHAMPIONS", "4 / 8", "27", "240"]));
    expect(texts()).not.toContain("STAR BOOK");
    const all = s.controls.map((c) => [c.id, c.touch]);
    expect(all.slice(0, 6)).toEqual([["back", FRAME.back], ["tab:champions", tabRects(WINGS)[1]], ["tab:medals", tabRects(WINGS)[2]], ["stars", FRAME.stars], ["coins", FRAME.coins], ["book", FRAME.tool]]);
    checkTargets(all);
    for (const [i, [id, r]] of all.entries()) {
      expect(Math.min(r.width, r.height), id).toBeGreaterThanOrEqual(HIT.touch);
      expect(r.x, id).toBeGreaterThanOrEqual(GRID.left);
      expect(r.x + r.width, id).toBeLessThanOrEqual(GRID.right + 0.01);
      expect(r.y + r.height, id).toBeLessThanOrEqual(GRID.bottom);
      if (i > 5) expect(r.y, id).toBeGreaterThanOrEqual(GRID.bandBottom + HIT.touchGap);
      for (const [other, q] of all.slice(i + 1)) expect(gap(r, q), `${id} and ${other}`).toBeGreaterThanOrEqual(HIT.touchGap - 1e-6);
    }
  });

  it("leads from the bar to the road and to the upgrades, and Android Back leads Home", () => {
    const { tap, travels, game } = openScreen(new HallScene());
    tap("stars");
    tap("coins");
    game.currentSceneName = "hall";
    expect(goUp(game)).toBe(true);
    expect(travels.map((t) => [t.name, t.payload, t.kind])).toEqual([["road", { tab: "road" }, "open"], ["workshop", { tab: "upgrades" }, "carry"], ["menu", undefined, "close"]]);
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

  it("walks under the finger that moves first, beside one that rests, and the resting one taps nothing then", () => {
    for (const [rests, moves] of [[1, 2], [2, 1]]) {
      const { s, point } = openScreen(new HallScene());
      const at = (id, x) => ({ ...point(x, 200), id });
      const pod = s.controls.find((c) => c.id === "pod:nap").touch;
      const rest = pod.x + pod.width / 2;
      for (const id of [1, 2]) s.handlePointerDown(at(id, id === rests ? rest : 600));
      s.handlePointerMove(at(moves, 440));
      expect(s.hero).toBe("zip");
      s.handlePointerUp(at(rests, rest), s.game);
      s.handlePointerUp(at(moves, 440), s.game);
      expect([s.hero, s.pending]).toEqual(["zip", null]);
    }
  });
});

describe("free duel", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("keeps the touch rules and plays on the map that was picked, not on a locked one", () => {
    const b = buildDuelLayout();
    checkTargets([["back", FRAME.back], ["play", b.play], ...b.maps.map((m) => [m.id, m.rect])]);
    const { tap, went, texts } = openScreen(new DuelScene(), { state: { tutorialDone: true, unlocked: ["map:warehouse"], stars: 27, botRank: 2 } });
    tap("map:spire");
    tap("map:warehouse");
    expect(texts().join()).not.toMatch(/undefined|NaN|\?/);
    tap("play");
    expect(went).toEqual([["versus", { daily: false, map: "warehouse", botRank: 2 }]]);
    expect(loadProgress()).toMatchObject({ playMode: "duel", equipped: { map: "warehouse" } });
  });
});

// Travel (harness/design/lobby.md 5): each key goes through the game's travel, from its own rect; BACK is one level
// up the menu tree. An origin is the middle of the control in CSS px.
describe("the hall travels", () => {
  const middle = (s, r) => ({ x: s.transform.offsetX + (r.x + r.width / 2) * s.transform.scale, y: s.transform.offsetY + (r.y + r.height / 2) * s.transform.scale, r: (Math.min(r.width, r.height) / 2) * s.transform.scale });

  it("opens the book and the hero page from their keys, closes to the lobby, and closes the iris on PLAY", () => {
    for (const [width, height] of [[891, 411], [800, 360]]) {
      const { s, tap, travels } = openScreen(new HallScene(), { state: { levels: "2222222", tutorialDone: true }, width, height });
      for (const id of ["book", "upgrade", "back", "play"]) tap(id);
      expect(travels.map((t) => [t.name, t.kind])).toEqual([["book", "open"], ["workshop", "carry"], ["menu", "close"], ["versus", "iris"]]);
      expect(travels[0]).toMatchObject({ payload: { back: { scene: "hall", payload: { hero: s.hero } } }, origin: middle(s, s.box.book) });
      expect(travels[1]).toMatchObject({ payload: { tab: "upgrades" }, origin: middle(s, s.box.side) });
      expect(travels[2].origin).toBeUndefined(); // the game knows where the hall was opened from
      expect(travels[3]).toMatchObject({ origin: s.heroSpot(), lit: true }); // on the hero, not on the key
      const pod = s.box.pods[s.chosen];
      const chest = s.toDesign(s.heroSpot());
      expect(chest.x).toBeCloseTo(pod.x + pod.width / 2, 3);
      expect(chest.y).toBeGreaterThan(pod.y + pod.height * 0.3);
      expect(chest.y).toBeLessThan(pod.y + pod.height * 0.75);
      vi.unstubAllGlobals();
    }
  });

  it("closes the iris on the key while the pod in front holds a picture", () => {
    const { s, tap, travels } = openScreen(new HallScene(), { state: { levels: "2222222", tutorialDone: true } });
    tap("pod:gulp"); // locked
    expect(s.heroSpot()).toBeNull();
    tap("play");
    expect(travels[0]).toMatchObject({ origin: middle(s, s.box.play), lit: false });
  });

  it("can be drawn once ahead, without a trace: nothing saved, no key listener, no rig, no still", () => {
    const { s, game } = openScreen(new HallScene());
    s.onExit();
    const hall = new HallScene();
    const listen = vi.spyOn(window, "addEventListener");
    const made = menuStills.made;
    const before = JSON.stringify(loadProgress());
    const gradient = { addColorStop() {} };
    vi.stubGlobal("document", { createElement: () => ({ getContext: () => new Proxy({}, { get: (_o, k) => (/Gradient$/.test(String(k)) ? () => gradient : k === "measureText" ? () => ({ width: 40 }) : k === "getTransform" ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) : () => {}) }) }) });
    expect(hall.rehearse(game)).toBe("done");
    expect([Boolean(hall.rehearsal), hall.game, listen.mock.calls.length, menuStills.made - made, JSON.stringify(loadProgress()) === before]).toEqual([true, null, 0, 0, true]);
    expect(hall.pods.size).toBeGreaterThan(0); // the pods at rest are kept for the visit
    expect(hall.rehearse(game)).toBe("none");
  });

  it("says where its keys to the book and to the hero page are, for a way back with no opener on record", () => {
    const { s } = openScreen(new HallScene());
    expect([s.originOf("workshop"), s.originOf("book"), s.originOf("menu"), s.originOf("versus")]).toEqual([s.box.side, s.box.book, null, null]);
    expect(s.sceneName).toBe("hall");
  });

  it("one tap makes one sound: a key its own, a pod the voice of its hero and no click", () => {
    const { s, tap, clicks, sounds } = openScreen(new HallScene(), { state: { levels: "2222222", tutorialDone: true } });
    const other = s.heroes.findIndex((id, i) => i !== s.chosen && s.isOpen(id));
    tap(`pod:${s.heroes[other]}`); // another pod steps forward
    expect([clicks.map((c) => c.sound), sounds]).toEqual([["none"], ["pod_open"]]);
    tap(`pod:${s.hero}`); // the pod in front: the plain click
    expect([clicks.at(-1).sound, sounds]).toEqual([undefined, ["pod_open"]]);
    const locked = s.heroes.findIndex((id) => !s.isOpen(id));
    tap(`pod:${s.heroes[locked]}`);
    expect([clicks.at(-1).sound, sounds.at(-1)]).toEqual(["none", "pod_locked"]);
    clicks.length = 0;
    tap("book");
    tap("back");
    expect(clicks.map((c) => [c.source, c.sound])).toEqual([["book", "pod_open"], ["back", "back"]]);
    expect(sounds).toHaveLength(2);
  });

  it("wakes the pod that comes to the front with one light; a touch ends it, and REDUCE FLASHING has none", () => {
    const wake = vi.spyOn(hallWorld, "drawWake");
    const { s, texts, tap, point } = openScreen(new HallScene());
    // In how many frames from now on a light goes up in the pod in front.
    const lit = () => {
      wake.mockClear();
      for (let t = 0; t < 2 * MOTION.shineMs; t += 50) { later(34); s.update(0.05); texts(); }
      return wake.mock.calls.filter(([, , , , k]) => k > 0 && k < 1).length;
    };
    tap("pod:clunk");
    expect(lit()).toBeGreaterThan(5);
    expect(lit()).toBe(0); // once
    tap("pod:gulp");
    s.handlePointerDown(point(445, 200));
    expect(lit()).toBe(0);
    s.handlePointerUp(point(445, 200), s.game);
    s.reduceFlashing = true;
    tap("pod:dot");
    expect(lit()).toBe(0);
    vi.restoreAllMocks();
  });

  it("makes the row picture of the hero in front ahead, so it is there when its pod steps back", () => {
    let shut = false; // no picture can be made
    vi.spyOn(heroLayer, "snapshot").mockImplementation((_def, _pose, width, height) => (shut ? null : { width, height, close() {} }));
    menuStills.clear();
    const { s, texts, tap } = openScreen(new HallScene());
    const walk = () => { for (let i = 0; i < 40; i += 1) { later(34); s.update(0.05); texts(); } };
    walk();
    expect(s.isLive(0)).toBe(true); // the rig stands there, not a picture
    shut = true;
    tap("pod:clunk");
    walk();
    expect(s.waits.has("dot|false")).toBe(false); // nothing was missing
    vi.restoreAllMocks();
    menuStills.clear();
  });

  it("keeps its stills for the next visit, and draws the pods at rest from pictures painted once", () => {
    const hall = new HallScene();
    const { s, texts } = openScreen(hall);
    expect(s.stills).toBe(menuStills);
    s.doors = s.doors.map((d, i) => (i === s.chosen ? 0 : d)); // the doors of the pod in front stand open
    const made = vi.spyOn(document, "createElement");
    texts();
    const first = made.mock.calls.length;
    expect(s.pods.size).toBe(2 * s.heroes.length); // behind the hero and the glass in front, for every pod
    texts();
    texts();
    expect(made.mock.calls.length).toBe(first);
    const kept = vi.spyOn(menuStills, "clear");
    s.onExit();
    expect(kept).not.toHaveBeenCalled();
  });
});

// A mark goes where the player saw the thing (harness/design/lobby.md 3): the free duel shows its maps, the book the
// cards of the tabs that were shown, the workshop its toys, colours and designs. No page clears what it did not show.
describe("marks clear where the player sees the thing", () => {
  const DAY = "2026-12-23";
  // One won match at 14 stars: the Depot (15) and its card, the first win and its card.
  function afterTheMatch() {
    const p = { ...openDay(createProgress(), DAY), stars: 14, tutorialDone: true, matches: 3, unlocked: ["thing:moon", "palette:mint"], seen: ["thing:moon", "palette:mint"] };
    p.goals.ids = [];
    p.daily = { day: DAY, played: true, won: false, score: [0, 3], rounds: [] };
    return recordMatch(p, { won: true, playerScore: 3, botScore: 1, rounds: [true, false, true, true] }, DAY).state;
  }
  const dots = (p) => Object.entries(marks(p).sections).filter(([, on]) => on).map(([s]) => s);
  const line = (p) => nextThing(p, DAY).lines.join(" / ");
  // A visit: enter the scene on the save, leave it; the save afterwards.
  function visit(scene, save, payload) {
    const { texts } = openScreen(scene, { state: save, payload });
    stand(texts);
    scene.onExit();
    const after = loadProgress();
    vi.unstubAllGlobals();
    return after;
  }

  it("each page clears what it showed, and nothing else", () => {
    let p = afterTheMatch();
    expect(newLeaves(p)).toEqual(["map:warehouse", "card:moment.firstWin", "card:moment.rank2", "card:road.firstSteps", "card:road.depot"]);
    expect([dots(p), line(p)]).toEqual([["map", "book"], "NEW DUEL MAP / DEPOT"]);
    p = visit(new WorkshopScene(), p);
    expect([dots(p), line(p)]).toEqual([["map", "book"], "NEW DUEL MAP / DEPOT"]); // the workshop shows no map
    p = visit(new HallScene(), p);
    expect([dots(p), line(p)]).toEqual([["map", "book"], "NEW DUEL MAP / DEPOT"]);
    p = visit(new DuelScene(), p);
    expect([dots(p), line(p)]).toEqual([["book"], "NEW CARD / DEPOT"]);
    expect(p.seen).toContain("map:warehouse");
    expect(p.seen).not.toContain("map:spire"); // locked on the page: its mark waits
    // the book, HEROES tab only: the cards of TROPHIES stay new
    p = visit(new LanternBookScene(), p);
    expect([dots(p), marks(p).tabs.book]).toEqual([["book"], { creatures: false, moments: true, records: false }]);
    // the book opened at a card (the bubble's target): the large card covers the shelves, so only this one was seen
    p = visit(new LanternBookScene(), p, { card: "road.depot", tab: "moments" });
    expect([dots(p), newLeaves(p)]).toEqual([["book"], ["card:moment.firstWin", "card:moment.rank2", "card:road.firstSteps"]]);
    p = visit(new LanternBookScene(), p, { tab: "moments" }); // and the shelves show the others
    expect([dots(p), newLeaves(p)]).toEqual([[], []]);
    expect(nextThing(p, DAY).kind).toBe("road");
  });

  it("the hero page marks the tabs that stood, and leaves the other tabs, a hero and a map new", () => {
    const save = { tutorialDone: true, levels: "3".repeat(10), stars: 60, unlocked: ["thing:moon", "palette:mint", "design:1", "map:warehouse"], seen: [] };
    const fresh = newLeaves({ ...createProgress(), ...save });
    expect(fresh).toEqual(expect.arrayContaining(["thing:moon", "palette:mint", "design:1", "map:warehouse", "hero:zip"]));
    expect(visit(new WorkshopScene(), save).seen).toEqual([]); // UPGRADES only
    const page = new WorkshopScene();
    const { texts, tap } = openScreen(page, { state: save });
    const toys = newLeaves(loadProgress()).filter((key) => key.startsWith("thing:")); // the save adds what 60 stars give
    stand(texts);
    tap("tab:palette"); // passed through
    texts();
    tap("tab:thing");
    stand(texts);
    page.onExit();
    expect(loadProgress().seen).toEqual(toys);
  });
});
