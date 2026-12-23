import { describe, expect, it } from "vitest";
import { SCENES, SECTIONS, TRAVEL_KINDS, tabsOf } from "../src/core/nav.js";
import { GRID, HIT } from "../src/theme/tokens.js";
import { FRAME, buildFrame, tabRects } from "../src/ui/frame.js";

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
  { scene: "book", tabs: [...tabsOf("book"), { id: "records", word: "RECORDS" }] }, // round 2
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
    expect(FRAME.tab).toEqual({ min: 96, max: 120, gap: 10, count: 4 });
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
  it("lays one to four tabs from x 172, 96 to 120 wide, 10 apart", () => {
    for (let n = 1; n <= 4; n += 1) {
      const rects = tabRects(Array.from({ length: n }, (_, i) => `TAB ${i}`));
      expect(rects).toHaveLength(n);
      expect(rects[0].x).toBe(172);
      rects.forEach((r, i) => {
        expect(r.width, `${n} tabs`).toBeGreaterThanOrEqual(96);
        expect(r.width, `${n} tabs`).toBeLessThanOrEqual(120);
        expect(r.width, `${n} tabs`).toBe(rects[0].width);
        expect([r.y, r.height]).toEqual([20, 56]);
        if (i) expect(r.x - (rects[i - 1].x + rects[i - 1].width)).toBe(10);
      });
      checkBand([["back", FRAME.back], ...rects.map((r, i) => [`tab ${i}`, r]), ["coins", FRAME.coins], ["tool", FRAME.tool]]);
    }
    expect(tabRects([])).toEqual([]);
    expect(tabRects()).toEqual([]);
  });

  it("fits up to three tabs before the stars", () => {
    expect(tabRects(["ISLANDS"]).map((r) => r.width)).toEqual([120]);
    expect(tabRects(["ISLANDS", "FREE DUEL"]).map((r) => [r.x, r.width])).toEqual([[172, 120], [302, 120]]);
    expect(tabRects(["HEROES", "MOMENTS", "RECORDS"]).map((r) => [r.x, r.width])).toEqual([[172, 106], [288, 106], [404, 106]]);
    for (const n of [1, 2, 3]) {
      const rects = tabRects(Array(n).fill("TAB"));
      checkBand([["back", FRAME.back], ...rects.map((r, i) => [`tab ${i}`, r]), ["stars", FRAME.stars], ["coins", FRAME.coins], ["tool", FRAME.tool]]);
    }
  });

  it("fits four tabs of 120 before the coins, where the stars give way", () => {
    const rects = tabRects(["UPGRADES", "TOYS", "COLOURS", "DESIGNS"]);
    expect(rects).toEqual([R(172, 20, 120, 56), R(302, 20, 120, 56), R(432, 20, 120, 56), R(562, 20, 120, 56)]);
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
    expect(buildFrame({ scene: "levels" }).controls.map((c) => [c.id, c.travel])).toEqual([["back", "close"], ["tab:duel", "slide"], ["stars", "open"], ["coins", "open"]]);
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
    expect(tabs({ scene: "levels" })).toEqual([["islands", "ISLANDS", true], ["duel", "FREE DUEL", false]]);
    expect(tabs({ scene: "duel" })).toEqual([["islands", "ISLANDS", false], ["duel", "FREE DUEL", true]]);
    expect(tabs({ scene: "road" })).toEqual([["road", "STAR ROAD", true], ["today", "TODAY", false]]);
    expect(tabs({ scene: "road", payload: { tab: "today" } })).toEqual([["road", "STAR ROAD", false], ["today", "TODAY", true]]);
    expect(tabs({ scene: "book" })).toEqual([["creatures", "HEROES", true], ["moments", "MOMENTS", false]]);
    expect(tabs({ scene: "book", active: "moments" })).toEqual([["creatures", "HEROES", false], ["moments", "MOMENTS", true]]);
    for (const scene of ["menu", "hall", "workshop", "settings"]) expect(tabs({ scene }), scene).toEqual([]);
    for (const s of SECTIONS) expect(buildFrame({ scene: s.scene }).tabs.map((t) => t.id)).toEqual(tabsOf(s.id).map((t) => t.id));
  });

  it("makes a control of every tab but the lit one, with the place it leads to", () => {
    const levels = buildFrame({ scene: "levels" });
    expect(levels.tabs.map((t) => t.target)).toEqual([{ scene: "levels", payload: undefined }, { scene: "duel", payload: undefined }]);
    expect(levels.controls.filter((c) => c.id.startsWith("tab:"))).toEqual([{ id: "tab:duel", touch: levels.tabs[1].rect, target: { scene: "duel", payload: undefined }, travel: "slide" }]);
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
    // the book from the hall, and a third tab of its own (round 2)
    const hall = { scene: "hall", payload: { hero: "zip" } };
    const fromHall = buildFrame({ scene: "book", payload: { back: hall }, tabs: [...tabsOf("book"), { id: "records", word: "RECORDS" }] });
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
    expect(payloads({ scene: "levels", payload: { back: { scene: "hall" } } })).toEqual([undefined, undefined]);
    expect(payloads({ scene: "book" })).toEqual([{ tab: "creatures" }, { tab: "moments" }]);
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

  it("keeps room for a third tab of the book", () => {
    const f = buildFrame({ scene: "book", tabs: [...tabsOf("book"), { id: "records", word: "RECORDS" }], active: "records" });
    expect(f.tabs.map((t) => t.rect.width)).toEqual([106, 106, 106]);
    expect(f.stars).not.toBeNull();
    expect(f.tabs[2]).toMatchObject({ active: true, target: { scene: "book", payload: { tab: "records" } } });
  });
});
