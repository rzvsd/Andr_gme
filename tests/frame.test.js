import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SCENES, SECTIONS, TRAVEL_KINDS, tabsOf } from "../src/core/nav.js";
import { GRID, HIT, MOTION, TYPE } from "../src/theme/tokens.js";
import { saveSettings } from "../src/config/settings.js";
import { MenuScene } from "../src/scenes/MenuScene.js";
import { BAR } from "../src/ui/lobbyParts.js";
import { FRAME, buildFrame, tabRects } from "../src/ui/frame.js";
import * as topBar from "../src/ui/topBar.js";
import { coinsPlace, starsPlace } from "../src/ui/topBar.js";
import { ScreenBase } from "../src/ui/uiKit.js";
import { ROAD, createProgress, loadProgress } from "../src/config/progress.js";
import { openScreen, withMatrix } from "./helpers/menuScreens.js";

// The frame of harness/design/lobby.md 2: the same band on every menu page.
const R = (x, y, width, height) => ({ x, y, width, height });
const gap = (a, b) => Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width), b.y - (a.y + a.height), a.y - (b.y + b.height));
const HERO_PAGE = [["upgrades", "UPGRADES"], ["thing", "TOYS"], ["palette", "COLOURS"], ["design", "DESIGNS"]]; // the tabs of the workshop
const PAGES = [
  { scene: "menu" },
  { scene: "levels" },
  { scene: "duel" },
  { scene: "hall", payload: { hero: "zip" } },
  { scene: "workshop", payload: { tab: "thing" }, tabs: HERO_PAGE },
  { scene: "workshop" },
  { scene: "road", payload: { tab: "road" } },
  { scene: "road", payload: { tab: "today" } },
  { scene: "book" },
  { scene: "book", payload: { card: "moment.firstWin", back: { scene: "game_over", payload: { seen: true } } }, active: "moments" },
  { scene: "book", tabs: tabsOf("book") }, // round 2
  { scene: "settings" },
];
const name = (page) => `${page.scene}${page.payload?.tab ? ` ${page.payload.tab}` : ""}${page.tabs ? ` ${page.tabs.length} tabs` : ""}`;

// The touch rules of the brief for a list of [name, rect]: 56 or more each way, 10 or more apart, inside the band.
function checkBand(rects) {
  for (const [id, r] of rects) {
    expect(r.width, `${id} width`).toBeGreaterThanOrEqual(HIT.touch);
    expect(r.height, `${id} height`).toBeGreaterThanOrEqual(HIT.touch);
    expect(r.x, `${id} left`).toBeGreaterThanOrEqual(48);
    expect(r.x + r.width, `${id} right`).toBeLessThanOrEqual(840);
    expect(r.y, `${id} top`).toBeGreaterThanOrEqual(20);
    expect(r.y + r.height, `${id} bottom`).toBeLessThanOrEqual(76);
  }
  for (let i = 0; i < rects.length; i += 1) {
    for (let j = i + 1; j < rects.length; j += 1) expect(gap(rects[i][1], rects[j][1]), `${rects[i][0]} and ${rects[j][0]}`).toBeGreaterThanOrEqual(HIT.touchGap);
  }
}
// Every rect a frame shows: its parts, whether they take a tap or not.
const partsOf = (f) => [
  ...(f.back ? [["back", f.back.rect]] : []), ...(f.wordmark ? [["wordmark", f.wordmark]] : []),
  ...f.tabs.map((t) => [`tab:${t.id}`, t.rect]), ...(f.stars ? [["stars", f.stars.rect]] : []), ["coins", f.coins.rect], ...(f.tool ? [["tool", f.tool.rect]] : []),
];

describe("the rects of the frame", () => {
  it("are the rects of the brief", () => {
    expect(FRAME.back).toEqual(R(48, 20, 112, 56));
    expect(FRAME.stars).toEqual(R(520, 20, 164, 56));
    expect(FRAME.coins).toEqual(R(694, 20, 80, 56));
    expect(FRAME.tool).toEqual(R(784, 20, 56, 56));
    expect(FRAME.tabsX).toBe(172);
    expect(FRAME.tab).toEqual({ min: 96, max: 124, letter: 13, gap: 10, count: 4 });
    expect(HIT.touch).toBe(56);
    expect(HIT.touchGap).toBe(10);
    expect([GRID.left, GRID.right, GRID.bandTop, GRID.bandBottom]).toEqual([48, 840, 20, 76]);
  });

  it("are 56 or more each way, 10 or more apart, inside x 48..840 and y 20..76", () => {
    checkBand([["back", FRAME.back], ["stars", FRAME.stars], ["coins", FRAME.coins], ["tool", FRAME.tool]]);
    expect(FRAME.tool.x + FRAME.tool.width).toBe(GRID.right); // the band ends where a page's primary key ends
  });

  it("cannot be changed by a page", () => {
    expect(Object.isFrozen(FRAME)).toBe(true);
    for (const part of [FRAME.back, FRAME.stars, FRAME.coins, FRAME.tool, FRAME.tab]) expect(Object.isFrozen(part)).toBe(true);
    for (const r of tabRects(["A", "B"])) expect(Object.isFrozen(r)).toBe(true);
  });
});

describe("tabRects", () => {
  it("lays one to four tabs from x 172, 96 to 124 wide and all alike when their words are as long, 10 apart", () => {
    for (let n = 1; n <= 4; n += 1) {
      const rects = tabRects(Array.from({ length: n }, (_, i) => `TAB ${i}`));
      expect(rects).toHaveLength(n);
      expect(rects[0].x).toBe(172);
      rects.forEach((r, i) => {
        expect(r.width, `${n} tabs`).toBeGreaterThanOrEqual(96);
        expect(r.width, `${n} tabs`).toBeLessThanOrEqual(124);
        expect(r.width, `${n} tabs`).toBe(rects[0].width);
        expect([r.y, r.height]).toEqual([20, 56]);
        if (i) expect(r.x - (rects[i - 1].x + rects[i - 1].width)).toBe(10);
      });
      checkBand([["back", FRAME.back], ...rects.map((r, i) => [`tab ${i}`, r]), ["coins", FRAME.coins], ["tool", FRAME.tool]]);
    }
    expect(tabRects([])).toEqual([]);
    expect(tabRects()).toEqual([]);
  });

  it("gives a longer word the wider tab, inside the same band, and takes the words in every form", () => {
    expect(tabRects(["ISLANDS", "FREE DUEL"]).map((r) => [r.x, r.width])).toEqual([[172, 111], [293, 137]]);
    expect(tabRects(["STAR ROAD", "TODAY"]).map((r) => [r.x, r.width])).toEqual([[172, 150], [332, 98]]);
    expect(tabRects(["HEROES", "TROPHIES", "RECORDS"]).map((r) => [r.x, r.width])).toEqual([[172, 93], [275, 119], [404, 106]]);
    expect(tabRects([["a", "ISLANDS"], ["b", "FREE DUEL"]])).toEqual(tabRects(["ISLANDS", "FREE DUEL"]));
    expect(tabRects([{ word: "ISLANDS" }, { word: "FREE DUEL" }])).toEqual(tabRects(["ISLANDS", "FREE DUEL"]));
  });

  it("fits up to three tabs before the stars", () => {
    expect(tabRects(["ISLANDS"]).map((r) => r.width)).toEqual([124]);
    for (const n of [1, 2, 3]) {
      const rects = tabRects(Array(n).fill("TAB"));
      checkBand([["back", FRAME.back], ...rects.map((r, i) => [`tab ${i}`, r]), ["stars", FRAME.stars], ["coins", FRAME.coins], ["tool", FRAME.tool]]);
    }
  });

  it("fits four tabs of 120 in the middle before the coins, where the stars give way", () => {
    const rects = tabRects(HERO_PAGE);
    expect(rects).toEqual([R(172, 20, 140, 56), R(322, 20, 87, 56), R(419, 20, 127, 56), R(556, 20, 126, 56)]);
    expect(FRAME.coins.x - (rects[3].x + rects[3].width)).toBe(12);
    // four tabs of the smallest width and their gaps do not fit before the stars: 414 px for 338
    expect(4 * FRAME.tab.min + 3 * FRAME.tab.gap).toBeGreaterThan(FRAME.stars.x - FRAME.tab.gap - FRAME.tabsX);
    expect(gap(rects[3], FRAME.stars)).toBeLessThan(0);
  });

  it("holds four tabs at most", () => {
    expect(() => tabRects(["A", "B", "C", "D", "E"])).toThrow(RangeError);
  });
});

describe("buildFrame", () => {
  it.each(PAGES.map((page) => [name(page), page]))("%s: every part and every control keeps the touch rules", (_, page) => {
    const f = buildFrame(page);
    checkBand(partsOf(f));
    checkBand(f.controls.map((c) => [c.id, c.touch]));
    expect(new Set(f.controls.map((c) => c.id)).size).toBe(f.controls.length);
    for (const c of f.controls) {
      expect(SCENES, c.id).toContain(c.target.scene);
      expect(TRAVEL_KINDS, c.id).toContain(c.travel);
      expect(c.travel, c.id).not.toBe("iris");
    }
    // the stars, the coins and the tool stand on the same pixels on every page
    if (f.stars) expect(f.stars.rect).toBe(FRAME.stars);
    expect(f.coins.rect).toBe(FRAME.coins);
    if (f.tool) expect(f.tool.rect).toBe(FRAME.tool);
    if (f.back) expect(f.back.rect).toBe(FRAME.back);
  });

  it("the lobby: the wordmark in place of BACK, the stars, the coins and the gear", () => {
    const f = buildFrame({ scene: "menu" });
    expect(f.back).toBeNull();
    expect(f.wordmark).toBe(FRAME.back);
    expect(f.tabs).toEqual([]);
    expect(f.title).toBeNull();
    expect(f.tool).toEqual({ rect: FRAME.tool, kind: "gear", target: { scene: "settings", payload: undefined } });
    expect(f.controls.map((c) => [c.id, c.target.scene, c.travel])).toEqual([["stars", "road", "open"], ["coins", "workshop", "carry"], ["settings", "settings", "open"]]);
    expect(f.controls.map((c) => c.touch)).toEqual([FRAME.stars, FRAME.coins, FRAME.tool]);
  });

  it("names BACK after its target on every page", () => {
    const back = (page) => buildFrame(page).back;
    for (const scene of ["levels", "duel", "hall", "road", "book", "settings"]) expect(back({ scene }), scene).toEqual({ rect: FRAME.back, word: "HOME", target: { scene: "menu", payload: undefined } });
    expect(back({ scene: "workshop" })).toMatchObject({ word: "HALL", target: { scene: "hall" } });
    const fromResult = { card: "moment.firstWin", back: { scene: "game_over", payload: { won: true, seen: true } } };
    expect(back({ scene: "book", payload: fromResult })).toEqual({ rect: FRAME.back, word: "RESULT", target: { scene: "game_over", payload: { won: true, seen: true } } });
    expect(back({ scene: "settings", payload: { back: { scene: "hall", payload: { hero: "zip" } } } })).toMatchObject({ word: "HALL", target: { scene: "hall", payload: { hero: "zip" } } });
    for (const page of PAGES.filter((p) => p.scene !== "menu")) {
      const f = buildFrame(page);
      expect(f.wordmark, name(page)).toBeNull();
      expect(f.controls[0], name(page)).toMatchObject({ id: "back", touch: FRAME.back, target: f.back.target });
    }
    expect(buildFrame({ scene: "hall" }).controls[0].travel).toBe("close");
    expect(buildFrame({ scene: "workshop" }).controls[0].travel).toBe("carry");
    expect(buildFrame({ scene: "book", payload: fromResult }).controls[0].travel).toBe("fade");
  });

  it("leads from the stars to the Star Road and from the coins to UPGRADES", () => {
    for (const page of PAGES) {
      const f = buildFrame(page);
      if (f.stars) expect(f.stars.target, name(page)).toEqual({ scene: "road", payload: { tab: "road" } });
      expect(f.coins.target, name(page)).toEqual({ scene: "workshop", payload: { tab: "upgrades" } });
    }
    expect(buildFrame({ scene: "levels" }).controls.map((c) => [c.id, c.travel])).toEqual([["back", "close"], ["tab:event", "slide"], ["tab:duel", "slide"], ["stars", "open"], ["coins", "open"]]);
    expect(buildFrame({ scene: "hall" }).controls.map((c) => [c.id, c.travel])).toEqual([["back", "close"], ["stars", "open"], ["coins", "carry"]]);
  });

  it("shows the gear on the lobby, HOME at depth 2, and no tool of its own elsewhere", () => {
    expect(buildFrame({ scene: "workshop" }).tool).toEqual({ rect: FRAME.tool, kind: "home", target: { scene: "menu", payload: undefined } });
    expect(buildFrame({ scene: "workshop" }).controls.at(-1)).toMatchObject({ id: "home", touch: FRAME.tool, travel: "carry" });
    for (const scene of ["levels", "duel", "hall", "road", "book", "settings"]) {
      const f = buildFrame({ scene });
      expect(f.tool, scene).toBeNull();
      expect(f.controls.some((c) => c.id === "home" || c.id === "settings"), scene).toBe(false);
    }
  });

  it("takes the tabs of the section, with the tab of the page lit", () => {
    const tabs = (page) => buildFrame(page).tabs.map((t) => [t.id, t.word, t.active]);
    expect(tabs({ scene: "levels" })).toEqual([["islands", "ISLANDS", true], ["event", "EVENT", false], ["duel", "FREE DUEL", false]]);
    expect(tabs({ scene: "duel" })).toEqual([["islands", "ISLANDS", false], ["event", "EVENT", false], ["duel", "FREE DUEL", true]]);
    expect(tabs({ scene: "road" })).toEqual([["road", "STAR ROAD", true], ["today", "TODAY", false]]);
    expect(tabs({ scene: "road", payload: { tab: "today" } })).toEqual([["road", "STAR ROAD", false], ["today", "TODAY", true]]);
    expect(tabs({ scene: "book" })).toEqual([["creatures", "HEROES", true], ["moments", "TROPHIES", false], ["records", "RECORDS", false]]);
    expect(tabs({ scene: "book", active: "moments" })).toEqual([["creatures", "HEROES", false], ["moments", "TROPHIES", true], ["records", "RECORDS", false]]);
    for (const scene of ["menu", "hall", "workshop", "settings"]) expect(tabs({ scene }), scene).toEqual([]);
    for (const s of SECTIONS) expect(buildFrame({ scene: s.scene }).tabs.map((t) => t.id)).toEqual(tabsOf(s.id).map((t) => t.id));
  });

  it("makes a control of every tab but the lit one, with the place it leads to", () => {
    const levels = buildFrame({ scene: "levels" });
    expect(levels.tabs.map((t) => t.target)).toEqual([{ scene: "levels", payload: undefined }, { scene: "event", payload: undefined }, { scene: "duel", payload: undefined }]);
    expect(levels.controls.filter((c) => c.id.startsWith("tab:"))).toEqual([{ id: "tab:event", touch: levels.tabs[1].rect, target: { scene: "event", payload: undefined }, travel: "slide" }, { id: "tab:duel", touch: levels.tabs[2].rect, target: { scene: "duel", payload: undefined }, travel: "slide" }]);
    const road = buildFrame({ scene: "road", payload: { tab: "today" } });
    expect(road.controls.filter((c) => c.id.startsWith("tab:"))).toEqual([{ id: "tab:road", touch: road.tabs[0].rect, target: { scene: "road", payload: { tab: "road" } }, travel: "slide" }]);
    expect(road.tabs.map((t) => t.rect)).toEqual(tabRects(["STAR ROAD", "TODAY"]));
  });

  it("hands the caller on with a tab of the same page: the book from Result still leads back to Result", () => {
    const back = { scene: "game_over", payload: { won: true, seen: true } };
    const opened = buildFrame({ scene: "book", payload: { card: "moment.firstWin", back }, active: "moments" }); // GameOverScene.openBook
    const other = opened.controls.find((c) => c.id === "tab:creatures");
    expect(other).toEqual({ id: "tab:creatures", touch: opened.tabs[0].rect, target: { scene: "book", payload: { back, tab: "creatures" } }, travel: "slide" });
    expect(other.target.payload).not.toHaveProperty("card"); // the open card is not carried to the other tab
    // from tab to tab and back again: BACK says RESULT and leads to it every time
    let at = other.target;
    for (const next of ["moments", "creatures", "moments"]) {
      const f = buildFrame(at);
      expect(f.back, next).toEqual({ rect: FRAME.back, word: "RESULT", target: back });
      expect(f.controls[0], next).toEqual({ id: "back", touch: FRAME.back, target: back, travel: "fade" });
      at = f.controls.find((c) => c.id === `tab:${next}`).target;
      expect(at, next).toEqual({ scene: "book", payload: { back, tab: next } });
      expect(at.payload.back, next).toBe(back);
    }
    // the book from the hall, with all its tabs
    const hall = { scene: "hall", payload: { hero: "zip" } };
    const fromHall = buildFrame({ scene: "book", payload: { back: hall } });
    expect(fromHall.tabs.map((t) => t.target)).toEqual(["creatures", "moments", "records"].map((tab) => ({ scene: "book", payload: { back: hall, tab } })));
    expect(buildFrame(fromHall.tabs[2].target).back).toMatchObject({ word: "HALL", target: hall });
  });

  it("adds no caller where there is none to keep", () => {
    const payloads = (page) => buildFrame(page).tabs.map((t) => t.target.payload);
    for (const payload of [undefined, { card: "moment.firstWin" }, { back: { scene: "versus" } }, { back: { scene: "book" } }]) {
      for (const p of payloads({ scene: "book", payload })) expect(p, JSON.stringify(payload)).not.toHaveProperty("back");
    }
    // only the book and Settings go back to a caller (core/nav.js)
    for (const p of payloads({ scene: "road", payload: { tab: "today", back: { scene: "hall" } } })) expect(p).not.toHaveProperty("back");
    for (const p of payloads({ scene: "workshop", payload: { tab: "thing", back: { scene: "menu" } }, tabs: HERO_PAGE })) expect(p).not.toHaveProperty("back");
    expect(payloads({ scene: "levels", payload: { back: { scene: "hall" } } })).toEqual([undefined, undefined, undefined]);
    expect(payloads({ scene: "book" })).toEqual([{ tab: "creatures" }, { tab: "moments" }, { tab: "records" }]);
  });

  it("gives a page without tabs the place of its title", () => {
    for (const scene of ["hall", "settings", "workshop"]) expect(buildFrame({ scene }).title, scene).toEqual({ x: 172, y: 48 });
    for (const scene of ["menu", "levels", "duel", "road", "book"]) expect(buildFrame({ scene }).title, scene).toBeNull(); // the lit tab is the title
  });

  it("takes the four tabs of the hero page: the stars give way, the coins stay", () => {
    const f = buildFrame({ scene: "workshop", payload: { tab: "palette" }, tabs: HERO_PAGE });
    expect(f.tabs.map((t) => [t.id, t.word, t.active])).toEqual([["upgrades", "UPGRADES", false], ["thing", "TOYS", false], ["palette", "COLOURS", true], ["design", "DESIGNS", false]]);
    expect(f.tabs.map((t) => t.target)).toEqual(["upgrades", "thing", "palette", "design"].map((tab) => ({ scene: "workshop", payload: { tab } })));
    expect(f.stars).toBeNull();
    expect(f.title).toBeNull();
    expect(f.controls.map((c) => [c.id, c.travel])).toEqual([["back", "carry"], ["tab:upgrades", "slide"], ["tab:thing", "slide"], ["tab:design", "slide"], ["coins", "slide"], ["home", "carry"]]);
    // without a payload the hero page opens on UPGRADES, as the workshop does
    expect(buildFrame({ scene: "workshop", tabs: HERO_PAGE }).tabs.find((t) => t.active).id).toBe("upgrades");
    expect(buildFrame({ scene: "workshop", tabs: HERO_PAGE.map(([id, word]) => ({ id, word })), active: "design" }).tabs.find((t) => t.active).id).toBe("design");
  });

  it("makes no control of a part that leads to the page that is shown", () => {
    const ids = (page) => buildFrame(page).controls.map((c) => c.id);
    expect(ids({ scene: "road" })).toEqual(["back", "tab:today", "coins"]); // the stars are drawn, the Star Road is here
    expect(ids({ scene: "road", payload: { tab: "today" } })).toEqual(["back", "tab:road", "stars", "coins"]);
    expect(buildFrame({ scene: "road" }).stars.rect).toBe(FRAME.stars);
    expect(ids({ scene: "workshop", tabs: HERO_PAGE })).toEqual(["back", "tab:thing", "tab:palette", "tab:design", "home"]); // UPGRADES is here
    expect(ids({ scene: "workshop", payload: { tab: "thing" }, tabs: HERO_PAGE })).toContain("coins");
    expect(buildFrame({ scene: "road", payload: { tab: "today" } }).controls.find((c) => c.id === "stars").travel).toBe("slide");
  });

  it("holds the three tabs of the book beside the stars", () => {
    const f = buildFrame({ scene: "book", payload: { tab: "records" } });
    expect(f.tabs.map((t) => t.rect.width)).toEqual([93, 119, 106]);
    expect(f.stars).not.toBeNull();
    expect(f.tabs[2]).toMatchObject({ active: true, target: { scene: "book", payload: { tab: "records" } } });
  });
});

// ---------- the bar as a part of the kit (ScreenBase.frameControls and drawFrame) ----------
// A page that is nothing but its bar.
class BarPage extends ScreenBase {
  constructor(name, spec = {}) {
    super();
    this.sceneName = name;
    this.spec = spec;
    this.shown = [];
  }

  onEnter(game, transition) {
    this.enterBase(game, transition);
    this.progress = loadProgress();
    this.list(this.spec.active);
  }

  list(active) {
    const change = this.spec.tabs ? (id) => { this.shown.push(id); this.list(id); } : undefined;
    this.controls = this.frameControls({ change, ...this.spec, active });
  }

  render(ctx) {
    this.startFrame(ctx);
    ctx.save();
    ctx.translate(this.transform.offsetX, this.transform.offsetY);
    ctx.scale(this.transform.scale, this.transform.scale);
    this.drawFrame(ctx, this.draw);
    ctx.restore();
  }
}
const open = (name, spec, opts) => openScreen(new BarPage(name, spec), opts);
const ids = (s) => s.controls.map((c) => c.id);
// Every image and every text of one frame with its place on the screen, in the order drawn.
function marksOnScreen(s) {
  const out = [];
  const own = withMatrix({ globalAlpha: 1, createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), measureText: (t) => ({ width: t.length * 6 }) });
  own.drawImage = (_i, ...a) => out.push(["image", ...a.slice(-4)]);
  own.fillText = (text, x, y) => out.push([text, x, y, own.font, own.globalAlpha]);
  s.render(new Proxy(own, { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => { o[k] = v; return true; } }), 1, null);
  return out;
}

describe("the bar of a page", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("keeps the stars clear of the coins, however many there are", () => {
    const wide = { measureLabel: (_ctx, text) => text.length * 12 }; // as wide as at 800 x 360
    for (const [stars, coins] of [[250, 940], [9999, 99999], [99999, 999999]]) {
      const p = { ...createProgress(), stars, coins, unlocked: ROAD.map((g) => `${g.kind}:${g.id}`) };
      const place = starsPlace(wide, null, FRAME.stars, { progress: p });
      expect(place.end.done).toBe(true);
      expect(coinsPlace(wide, null, FRAME.coins, coins).x - 9 - place.x - place.width, `${stars} ${coins}`).toBeGreaterThanOrEqual(12 - 0.01);
    }
  });

  it("gives the controls of the frame with their sounds, and leads where the frame says", () => {
    const { s, tap, travels, clicks, texts } = open("levels", {}, { state: { stars: 27, coins: 240 } });
    expect(texts()).toEqual(["HOME", "ISLANDS", "EVENT", "FREE DUEL", "27", "240"]);
    expect(ids(s)).toEqual(["back", "tab:event", "tab:duel", "stars", "coins"]);
    checkBand(s.controls.map((c) => [c.id, c.touch]));
    for (const id of ids(s)) tap(id);
    expect(travels.map((t) => [t.name, t.payload, t.kind])).toEqual([
      ["menu", undefined, "close"], ["event", undefined, "slide"], ["duel", undefined, "slide"], ["road", { tab: "road" }, "open"], ["workshop", { tab: "upgrades" }, "open"],
    ]);
    expect(clicks).toEqual([{ source: "back", sound: "back" }, { source: "tab:event" }, { source: "tab:duel" }, { source: "stars", sound: "pod_open" }, { source: "coins", sound: "pod_open" }]);
  });

  it("draws a part whose scene is not registered and makes no control of it", () => {
    const { s, game, texts } = open("levels", {}, { state: { stars: 27 } });
    game.scenes = new Map([["menu", {}], ["levels", s], ["duel", {}]]); // no road, no hero page
    s.list();
    expect(ids(s)).toEqual(["back", "tab:duel"]);
    expect(texts()).toEqual(["HOME", "ISLANDS", "EVENT", "FREE DUEL", "27", "0"]);
    const at = (r) => ({ id: 1, x: r.x + r.width / 2, y: r.y + r.height / 2 });
    s.handlePointerDown(at(FRAME.stars), game);
    expect([s.kitPressed.size, s.pressAt.size]).toEqual([0, 0]); // no press either
  });

  it("changes its own tabs in place: the page under the bar slides to the right side, the caller stays", () => {
    const back = { scene: "game_over", payload: { won: true } };
    const three = [["creatures", "HEROES"], ["moments", "TROPHIES"], ["records", "RECORDS"]];
    const { s, tap, pages, travels, texts } = open("book", { tabs: three }, { payload: { card: "moment.firstWin", back } });
    expect(texts()).toEqual(["RESULT", "HEROES", "TROPHIES", "RECORDS", "0", "0"]);
    tap("tab:records");
    expect(s.shown).toEqual(["records"]);
    expect(ids(s)).toEqual(["back", "tab:creatures", "tab:moments", "stars", "coins"]);
    expect(s.payload).toEqual({ back, tab: "records" });
    tap("tab:moments");
    expect(pages.map((p) => [p.payload.tab, p.dir, p.region.x, p.region.width])).toEqual([["records", 1, 0, 891], ["moments", -1, 0, 891]]);
    expect(pages[0].region.y).toBeGreaterThan(GRID.bandBottom);
    expect(pages[0].region.y + pages[0].region.height).toBeCloseTo(411, 6);
    tap("back");
    expect(travels.map((t) => [t.name, t.payload])).toEqual([["game_over", { won: true }]]);
  });

  it("holds the four tabs of the hero page: no stars, HOME at the end, and the coins slide to UPGRADES", () => {
    const { s, tap, pages, travels, texts } = open("workshop", { tabs: HERO_PAGE, active: "design", region: R(330, 86, 520, 300), spare: R(587, 315, 248, 64) }, { state: { coins: 35 } });
    expect(texts()).toEqual(["HALL", "UPGRADES", "TOYS", "COLOURS", "DESIGNS", "35"]);
    expect(ids(s)).toEqual(["back", "tab:upgrades", "tab:thing", "tab:palette", "coins", "home"]);
    tap("coins");
    expect(pages[0]).toMatchObject({ payload: { tab: "upgrades" }, dir: -1, region: R(330, 86, 520, 300), spare: R(587, 315, 248, 64) });
    expect(ids(s)).toEqual(["back", "tab:thing", "tab:palette", "tab:design", "home"]); // UPGRADES is here
    tap("home");
    expect(travels.map((t) => [t.name, t.kind])).toEqual([["menu", "carry"]]);
  });

  it("shows the title of a page without tabs, and its one tool", () => {
    const press = vi.fn();
    const draw = vi.fn();
    const { s, tap, texts, clicks } = open("hall", { title: "HEROES", tool: { id: "book", draw, onPress: press, sound: "pod_open" } });
    expect(texts()).toEqual(["HOME", "HEROES", "0", "0"]);
    expect(draw.mock.calls[0].slice(1, 3)).toEqual([FRAME.tool.x + 28, 48]);
    expect(s.controls.at(-1)).toMatchObject({ id: "book", touch: FRAME.tool });
    tap("book");
    expect(press).toHaveBeenCalledTimes(1);
    expect(clicks).toEqual([{ source: "book", sound: "pod_open" }]);
  });

  it("takes no touch while a card of the page owns it", () => {
    const { s, tap, travels } = open("levels", { disabled: true });
    for (const id of ids(s)) tap(id);
    expect(travels).toEqual([]);
  });

  it("puts a dot at each tab with something new under it, and only there", () => {
    const dots = vi.spyOn(topBar, "paintDot").mockImplementation(() => {});
    const at = (name, spec, state) => {
      dots.mockClear();
      const { s, texts } = open(name, spec, { state });
      texts();
      const got = dots.mock.calls.map(([, , , r]) => s.bar.frame.tabs.find((t) => t.rect === r).id);
      vi.unstubAllGlobals();
      return got;
    };
    expect(at("levels", {}, {})).toEqual([]);
    expect(at("levels", {}, { unlocked: ["map:warehouse"] })).toEqual(["duel"]);
    expect(at("levels", {}, { unlocked: ["map:warehouse"], seen: [...createProgress().seen, "map:warehouse"] })).toEqual([]);
    expect(at("workshop", { tabs: HERO_PAGE }, { unlocked: ["thing:moon", "map:warehouse"] })).toEqual(["thing"]);
  });

  it("fades the dot of a tab away once what was new under it has been seen", () => {
    const dots = vi.spyOn(topBar, "paintDot").mockImplementation(() => {});
    const { s, texts } = open("levels", {}, { state: { unlocked: ["map:warehouse"] } });
    const share = vi.spyOn(s, "dotShare");
    const frame = () => {
      dots.mockClear();
      share.mockClear();
      texts();
      const at = share.mock.calls.findIndex(([key]) => key === "dot:duel");
      return { share: share.mock.results[at].value, drawn: dots.mock.calls.length };
    };
    expect(frame()).toEqual({ share: 1, drawn: 1 });
    s.progress = { ...s.progress, seen: [...s.progress.seen, "map:warehouse"] };
    const fade = [];
    for (let ms = 0; ms <= MOTION.releaseMs + 32; ms += 16) fade.push(frame());
    expect(fade[0].share).toBeGreaterThan(0.5); // no cut
    expect(fade.map((f) => f.share)).toEqual(fade.map((f) => f.share).sort((a, b) => b - a));
    expect(fade.at(-1)).toEqual({ share: 0, drawn: 0 });
  });

  it("keeps the coins of Home on their pixels, and its stars too when the road is done", () => {
    for (const [width, height] of [[844, 390], [800, 360], [891, 411]]) {
      for (const state of [{ stars: 0 }, { stars: 27, coins: 240 }, { stars: 250, coins: 1940 }]) {
        const full = { tutorialDone: true, levels: "22", ...state };
        const home = openScreen(new MenuScene(), { state: full, width, height }).s;
        home.brand = null;
        const onHome = marksOnScreen(home);
        vi.unstubAllGlobals();
        const { s } = open("levels", {}, { state: full, width, height });
        const page = marksOnScreen(s);
        const text = (list, word) => list.filter(([t]) => t === String(word)).map((m) => m.slice(1, 4));
        const done = state.stars === 250; // while the road runs, Home shows the next gift right of its stars
        for (const word of [...(done ? [state.stars] : []), state.coins ?? 0]) {
          const got = text(page, word).at(-1);
          expect(text(onHome, word), `${word} at ${width}`).toContainEqual(got);
        }
        // the star and the coin: the two pictures of the bar of a page; the dot of the last tab is left of them
        const glyphs = page.filter(([t, x]) => t === "image" && x > s.transform.offsetX + (FRAME.stars.x + 30) * s.transform.scale); // the dot may stand up to there
        expect(glyphs).toHaveLength(2);
        for (const g of done ? glyphs : glyphs.slice(1)) expect(onHome).toContainEqual(g);
        vi.unstubAllGlobals();
      }
    }
  });

  it("puts the stars beside the coins on every page and every tab, and at the left end on Home while the road runs", () => {
    const wide = (sceneName) => ({ sceneName, measureLabel: (_ctx, text) => text.length * 12 });
    const p = { ...createProgress(), stars: 27, coins: 240 };
    const at = (scene, more) => starsPlace(wide(scene), null, FRAME.stars, { progress: p, ...more }).x;
    const [first, ...rest] = ["levels", "duel", "hall", "road", "book", "settings"].map((scene) => at(scene));
    expect(rest.every((x) => x === first)).toBe(true); // nothing jumps from tab to tab
    expect(first + 16 + 6 + 24).toBe(FRAME.stars.x + FRAME.stars.width - 10); // the veil of its press ends where its rect does
    expect(at("menu")).toBe(FRAME.stars.x + 4);
    // after a match a page counts up on the same place
    expect(at("levels", { show: { road: { done: false }, next: 0 } })).toBe(first);
  });

  it("shows a count on its way, and its bump", () => {
    const { s, texts } = open("levels", {}, { state: { stars: 27, coins: 240 } });
    s.draw = { show: { stars: 25, coins: 200, starBump: 1.1, coinBump: 1 } };
    expect(texts()).toEqual(expect.arrayContaining(["25", "200"]));
  });
});

// How wide Chakra Petch 700 draws the letters of the tabs, in thousandths of its size (measured in the browser).
const LETTERS = { " ": 272, A: 646, B: 670, C: 655, D: 688, E: 606, F: 576, G: 676, H: 698, I: 276, J: 580, K: 651, L: 561, M: 801, N: 697, O: 700, P: 646, Q: 700, R: 675, S: 637, T: 584, U: 700, V: 650, W: 879, X: 652, Y: 634, Z: 592 };

describe("the words of the tabs", () => {
  afterEach(() => vi.unstubAllGlobals());

  // One frame of a bar: every word with its font and its box, and the mint line.
  function barOf(scene, payload, spec, width, height) {
    const { s } = open(scene, spec, { payload, width, height, state: { stars: 27, coins: 240, unlocked: ["thing:moon", "map:warehouse"] } });
    const line = vi.spyOn(topBar, "paintLine");
    const fonts = new Map();
    const own = withMatrix({
      globalAlpha: 1, font: "", letterSpacing: "0px",
      measureText: (t) => ({ width: [...t].reduce((sum, ch) => sum + ((LETTERS[ch] ?? 650) / 1000) * parseFloat(own.font.split(" ")[1]) + parseFloat(own.letterSpacing), 0) }),
      fillText: (t) => fonts.set(t, own.font),
    });
    s.render(new Proxy(own, { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => { o[k] = v; return true; } }), 1, null);
    const at = line.mock.calls[0][2];
    line.mockRestore();
    return { log: s.kitLog, fonts, at, tabs: s.bar.frame.tabs };
  }
  const BARS = [...SECTIONS.flatMap(({ id }) => tabsOf(id).map((t) => [t.word, t.scene, t.payload, {}])), ...HERO_PAGE.map(([id, word]) => [word, "workshop", { tab: id }, { tabs: HERO_PAGE, active: id }])];

  it.each([[800, 360], [844, 390], [891, 411]])("have the font and the size of the bar at %ix%i, inside their tabs and evenly apart", (width, height) => {
    expect(BARS).toHaveLength(12);
    for (const [word, scene, payload, spec] of BARS) {
      const { log, fonts, at, tabs } = barOf(scene, payload, spec, width, height);
      const back = log.find((e) => e.kind === "back");
      const words = log.filter((e) => e.kind === "tab");
      expect(words.map((e) => e.text)).toEqual(tabs.map((t) => t.word));
      for (const e of words) {
        expect([e.realPx, fonts.get(e.text)], e.text).toEqual([TYPE.t1, fonts.get(back.text)]); // as HOME
        expect(e.rect.x, e.text).toBeGreaterThan(e.owner.x);
        expect(e.rect.x + e.rect.width, e.text).toBeLessThan(e.owner.x + e.owner.width);
      }
      expect(fonts.get("240")).toBe(fonts.get(back.text)); // and as the counts
      const gaps = words.slice(1).map((e, i) => e.rect.x - words[i].rect.x - words[i].rect.width);
      expect(Math.min(...gaps), word).toBeGreaterThan(16); // room for the dot of something new
      expect(Math.max(...gaps) - Math.min(...gaps), word).toBeLessThan(8);
      // the line lies under the lit word, as wide as it is
      const lit = words.find((e) => e.text === word);
      expect(Math.abs(at.x - lit.rect.x), word).toBeLessThan(1);
      expect(Math.abs(at.w - lit.rect.width), word).toBeLessThan(1);
      vi.unstubAllGlobals();
    }
  });

  it("a word that is too wide makes the tabs of its bar smaller, a px at a time, and never changes the font", () => {
    const kit = { measureLabel: (_ctx, text, { size }) => text.length * size };
    const tabs = (width) => [{ word: "TEN LETTER", rect: { width } }, { word: "A", rect: { width: 60 } }];
    expect(topBar.tabStyle(kit, null, tabs(164))).toEqual({ size: TYPE.t1, role: "display" });
    expect(topBar.tabStyle(kit, null, tabs(163))).toEqual({ size: TYPE.t1 - 1, role: "display" });
    expect(topBar.tabStyle(kit, null, tabs(20))).toEqual({ size: TYPE.t2, role: "display" });
    expect(topBar.backStyle(kit, null, { word: "HOME", rect: FRAME.back })).toEqual({ size: TYPE.t1, role: "display" });
  });
});

describe("the mint line of the tabs", () => {
  let ms = 5000;
  const later = (by) => { ms += by; };
  beforeEach(() => { vi.spyOn(performance, "now").mockImplementation(() => ms); });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
  const slide = { travel: { kind: "slide" } };
  const lineOf = (s) => {
    const seen = vi.spyOn(topBar, "paintLine");
    marksOnScreen(s);
    const at = seen.mock.calls.at(-1).at(-1);
    seen.mockRestore();
    return at.x + at.w / 2;
  };
  const middle = (r) => r.x + r.width / 2;
  const [first, , second] = tabRects(["ISLANDS", "EVENT", "FREE DUEL"]);

  it("glides from scene to scene with a slide, in MOTION.slideMs, and starts where it was", () => {
    const { s, game } = open("levels");
    expect(lineOf(s)).toBeCloseTo(middle(first), 3);
    const duel = new BarPage("duel");
    duel.onEnter(game, slide);
    expect(lineOf(duel)).toBeCloseTo(middle(first), 3); // the first frame
    later(MOTION.slideMs / 2);
    const half = lineOf(duel);
    expect(half).toBeGreaterThan(middle(first) + 40);
    expect(half).toBeLessThan(middle(second));
    // back in the middle of the way: no jump
    const levels = new BarPage("levels");
    levels.onEnter(game, slide);
    expect(lineOf(levels)).toBeCloseTo(half, 3);
    later(MOTION.slideMs);
    expect(lineOf(levels)).toBeCloseTo(middle(first), 3);
  });

  it("stands at the lit tab at once after any other arrival, and with REDUCE FLASHING", () => {
    const { s, game } = open("levels");
    lineOf(s);
    const duel = new BarPage("duel");
    duel.onEnter(game, { travel: { kind: "open" } });
    expect(lineOf(duel)).toBeCloseTo(middle(second), 3);
    saveSettings({ reduceFlashing: true });
    const levels = new BarPage("levels");
    levels.onEnter(game, slide);
    expect(lineOf(levels)).toBeCloseTo(middle(first), 3);
    saveSettings({ reduceFlashing: false });
  });

  it("lies where the road bar of Home lies", () => {
    expect(FRAME.stars.y + FRAME.stars.height / 2 + BAR.roadY + BAR.roadH).toBeLessThan(GRID.bandBottom);
  });
});
