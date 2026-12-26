import { describe, expect, it } from "vitest";
import { LEAF_KINDS, bookTabOf, cameSince, idOf, kindOf, leaves, marks, newLeaves, placeOf, seeLeaves } from "../src/config/marks.js";
import { FREE, ROAD, SEEN_VERSION, createProgress, itemKey, normalizeProgress, openDay, recordMatch } from "../src/config/progress.js";
import { SECTIONS, tabsOf } from "../src/core/nav.js";
import { CARDS } from "../src/hero/lantern/cards.js";
import { ROSTER, heroOrder } from "../src/hero/roster.js";
import { buildDuelLayout } from "../src/scenes/DuelScene.js";
import { LanternBookScene } from "../src/scenes/LanternBookScene.js";
import { buildWorkshopLayout, itemsOf } from "../src/scenes/WorkshopScene.js";

const DAY = "2026-12-23";
const copy = (o) => JSON.parse(JSON.stringify(o));
const win = (extra = {}) => ({ won: true, playerScore: 3, botScore: 1, rounds: [true, false, true, true], ...extra });
const NOTHING = { map: false, heroes: false, road: false, book: false };
const lit = (m) => Object.entries(m.tabs).flatMap(([section, tabs]) => Object.entries(tabs).filter(([, on]) => on).map(([tab]) => `${section}.${tab}`));
// A save as a build before the marks wrote it: no seenVersion; the hall and the workshop put their kinds in `seen`.
const OLD = Object.freeze({
  version: 2, newCards: [], stars: 70, coins: 500, matches: 40, wins: 22, levels: "3231231", tutorialDone: true, bestRank: 3, botRank: 2,
  dailyPlays: 2, goalsDone: 11, eggs: ["tower.mug"], heroWins: { dot: 12, zip: 6 },
  unlocked: ["thing:moon", "palette:mint", "map:warehouse", "thing:light", "thing:mill", "map:spire", "palette:sky", "hero:zip", "hero:hoop"],
  seen: ["thing:moon", "palette:mint", "thing:light", "thing:mill", "palette:sky", "hero:zip", "hero:hoop"],
  cards: ["creature.dot", "creature.clunk", "creature.zip", "creature.hoop", "moment.firstWin", "moment.wins10", "moment.glowup.dot", "road.firstSteps", "road.depot", "road.capStand", "road.spire", "daily.duels1", "daily.goals10", "secret.tower.mug"],
});

describe("leaves", () => {
  it("lists what a new player owns, and none of it is new", () => {
    const p = createProgress();
    expect(leaves(p)).toEqual(["hero:dot", "hero:clunk", "thing:tree", "thing:house", "thing:shroom", "palette:default", "design:0", "map:tower", "card:creature.dot", "card:creature.clunk"]);
    expect(newLeaves(p)).toEqual([]);
    expect(marks(p)).toMatchObject({ sections: NOTHING, leaves: [] });
    expect(lit(marks(p))).toEqual([]);
    // also after the first loads and a save that an empty object stands for
    expect(newLeaves(normalizeProgress(copy(p)))).toEqual([]);
    expect(newLeaves(normalizeProgress({}))).toEqual([]);
  });

  it("lists the heroes in the order they open, as heroOrder gives it", () => {
    expect(heroOrder()).toHaveLength(ROSTER.length);
    const at = heroOrder().map((id) => ROSTER.find((c) => c.id === id).earn.value ?? 0);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(heroOrder([{ id: "b", ready: true, earn: { value: 9 } }, { id: "x", ready: false, earn: {} }, { id: "a", ready: true, earn: { kind: "free" } }])).toEqual(["a", "b"]);
    const all = normalizeProgress({ ...copy(createProgress()), unlocked: ROSTER.map((c) => `hero:${c.id}`) });
    expect(newLeaves(all).filter((key) => kindOf(key) === "hero").map(idOf)).toEqual(heroOrder().filter((id) => !FREE.hero.includes(id)));
  });

  it("has a leaf for every kind of the brief", () => {
    expect(LEAF_KINDS).toEqual(["hero", "night", "thing", "palette", "design", "map", "card"]);
    const all = leaves(normalizeProgress({ stars: 999, levels: "3".repeat(100), wins: 100, heroWins: { dot: 10, zip: 12, hoop: 9 }, bestRank: 5, cards: CARDS.map((c) => c.id) }));
    for (const kind of LEAF_KINDS) expect(all.some((key) => kindOf(key) === kind), kind).toBe(true);
    for (const step of ROAD) expect(all, step.id).toContain(itemKey(step.kind, step.id));
    for (const c of ROSTER) expect(all).toContain(`hero:${c.id}`);
    expect(all.filter((key) => kindOf(key) === "design")).toEqual([0, 1, 2, 3, 4, 5, 6].map((n) => `design:${n}`));
    expect(all.filter((key) => kindOf(key) === "night")).toEqual(["night:dot", "night:zip"]); // ten wins each
    expect(new Set(all).size).toBe(all.length);
    expect(idOf("card:moment.glowup.dot")).toBe("moment.glowup.dot");
  });

  it("leaves out a thing that is not owned and a card it cannot draw", () => {
    const p = { ...createProgress(), cards: ["creature.dot", "moment.firstWin", "moment.madeUp"], seen: ["hero:gulp", "map:spire"] };
    expect(leaves(p)).not.toContain("hero:gulp");
    expect(leaves(p)).not.toContain("map:spire");
    expect(leaves(p).filter((key) => kindOf(key) === "card")).toEqual(["card:creature.dot", "card:moment.firstWin"]);
  });
});

describe("an old save", () => {
  it("lights nothing on its first start with the marks", () => {
    const p = normalizeProgress(copy(OLD));
    expect(p.unlocked).toEqual(expect.arrayContaining(["map:warehouse", "map:spire"]));
    expect(leaves(p)).toContain("night:dot"); // twelve wins with DOT
    expect(newLeaves(p)).toEqual([]);
    expect(marks(p)).toEqual({ sections: NOTHING, tabs: marks(createProgress()).tabs, leaves: [] });
  });

  it("lights nothing for a version 1 save either, but what its scenes showed as new", () => {
    const v1 = {
      version: 1, stars: 70, matches: 30, wins: 14, botRank: 3, tutorialDone: true, eggs: ["tower.mug"],
      unlocked: ["hat:beanie", "palette:mint", "map:warehouse", "hero:ninja", "hat:headband", "palette:coral", "map:spire", "hero:vector"],
      seen: ["hat:beanie", "hero:ninja"],
    };
    const p = normalizeProgress(copy(v1));
    const fresh = newLeaves(p);
    expect(fresh.filter((key) => ["map", "card"].includes(kindOf(key)))).toEqual([]);
    expect(marks(p).sections).toEqual({ map: false, heroes: true, road: false, book: false });
    // the same leaves the hall and the workshop call NEW today: owned, not free, not in `seen`
    const today = p.unlocked.filter((key) => /^(hero|thing|palette|design):/.test(key) && !p.seen.includes(key));
    expect([...fresh].sort()).toEqual([...today].sort());
  });

  it("keeps a mark it had: a toy that was new before is new now", () => {
    const p = normalizeProgress({ ...copy(OLD), seen: OLD.seen.filter((key) => key !== "thing:mill") });
    expect(newLeaves(p)).toEqual(["thing:mill"]);
    expect(marks(p).sections).toEqual({ ...NOTHING, heroes: true });
    expect(lit(marks(p))).toEqual(["heroes.thing"]);
  });

  it("is seeded once: what comes later is new", () => {
    const once = normalizeProgress(copy(OLD));
    const saved = copy(once);
    saved.unlocked.push("palette:coral");
    saved.cards.push("moment.flawless");
    const again = normalizeProgress(saved);
    expect(newLeaves(again)).toEqual(["palette:coral", "card:moment.flawless"]);
  });
});

describe("marks", () => {
  it("lights HEROES for a hero that opens, and seeing it clears the mark", () => {
    let p = { ...createProgress(), levels: "22", tutorialDone: true };
    expect(marks(p).sections).toEqual(NOTHING);
    p = recordMatch(p, win({ level: { n: 3, rank: 0 } }), DAY).state; // level 3 opens Zip
    expect(newLeaves(p)).toContain("hero:zip");
    expect(marks(p).sections.heroes).toBe(true);
    expect(lit(marks(p)).filter((t) => t.startsWith("heroes"))).toEqual([]); // the hall has no tabs
    const seen = seeLeaves(p, ["hero:zip"]);
    expect(seen.seen).toContain("hero:zip");
    expect(newLeaves(seen)).not.toContain("hero:zip");
    expect(marks(seen).sections.heroes).toBe(false);
  });

  it("lights the tab of the hero page a toy, a colour or a design lies on", () => {
    const p = createProgress();
    for (const [key, tab] of [["thing:moon", "thing"], ["palette:mint", "palette"], ["design:1", "design"]]) {
      const m = marks({ ...p, unlocked: [key] });
      expect(m.leaves).toEqual([key]);
      expect(m.sections).toEqual({ ...NOTHING, heroes: true });
      expect(lit(m)).toEqual([`heroes.${tab}`]);
      expect(placeOf(key)).toEqual({ section: "heroes", tab });
    }
    expect(placeOf("hero:zip")).toEqual({ section: "heroes", tab: null });
  });

  it("lights HEROES for new night lights, and COLOURS on the page of their own hero only", () => {
    const at = (hero) => ({ ...createProgress(), levels: "222", seen: ["hero:zip"], heroWins: { zip: 10 }, equipped: { ...createProgress().equipped, hero } });
    for (const [hero, tabs] of [["zip", ["heroes.palette"]], ["dot", []]]) {
      const m = marks(at(hero));
      expect(m.leaves).toEqual(["night:zip"]);
      expect(m.sections).toEqual({ ...NOTHING, heroes: true });
      expect(lit(m), hero).toEqual(tabs);
    }
    expect(placeOf("night:zip")).toEqual({ section: "heroes", tab: "palette" });
    expect(marks(seeLeaves(at("zip"), ["night:zip"])).leaves).toEqual([]);
    // the tenth win of a hero that is not open makes no mark
    expect(leaves({ ...at("dot"), heroWins: { gulp: 10 } }).join()).not.toContain("night");
  });

  it("lights MAP and its FREE DUEL tab for a map from the road", () => {
    let p = { ...openDay(createProgress(), DAY), stars: 14, tutorialDone: true };
    p.goals.ids = [];
    p = recordMatch(p, win(), DAY).state; // 17 stars: the Depot at 15
    expect(newLeaves(p)).toContain("map:warehouse");
    expect(marks(p).sections.map).toBe(true);
    expect(marks(p).tabs.map).toEqual({ islands: false, event: false, duel: true });
    expect(marks(seeLeaves(p, ["map:warehouse"])).sections.map).toBe(false);
  });

  it("lights BOOK and the tab the card lies on", () => {
    const p = createProgress();
    const hero = marks({ ...p, cards: [...p.cards, "moment.glowup.dot"] });
    expect(hero.sections).toEqual({ ...NOTHING, book: true });
    expect(hero.tabs.book).toEqual({ creatures: true, moments: false, records: false });
    const moment = marks({ ...p, cards: [...p.cards, "moment.firstWin", "road.depot"] });
    expect(moment.tabs.book).toEqual({ creatures: false, moments: true, records: false });
    expect(moment.leaves).toEqual(["card:moment.firstWin", "card:road.depot"]);
    // a card won in a match
    const won = recordMatch({ ...p, tutorialDone: true }, win(), DAY).state;
    expect(newLeaves(won)).toContain("card:moment.firstWin");
    expect(marks(won).sections.book).toBe(true);
  });

  it("sorts every card under the tab where the book shows it", () => {
    const book = new LanternBookScene();
    for (const tab of ["creatures", "moments"]) {
      for (const card of book.shelfLists[tab].flatMap((shelf) => shelf.cards)) expect(bookTabOf(card.id), card.id).toBe(tab);
    }
    expect(placeOf("card:creature.zip")).toEqual({ section: "book", tab: "creatures" });
    expect(placeOf("card:secret.tower.mug")).toEqual({ section: "book", tab: "moments" });
  });

  it("keeps a parent lit while another leaf below it is new", () => {
    const p = { ...createProgress(), unlocked: ["thing:moon", "thing:light", "palette:mint"] };
    const one = seeLeaves(p, ["thing:moon"]);
    expect(lit(marks(one))).toEqual(["heroes.thing", "heroes.palette"]);
    const two = seeLeaves(one, ["thing:light"]);
    expect(lit(marks(two))).toEqual(["heroes.palette"]);
    expect(marks(two).sections.heroes).toBe(true);
    const all = seeLeaves(two, ["palette:mint"]);
    expect(marks(all)).toMatchObject({ sections: NOTHING, leaves: [] });
  });

  it("never comes from a thing to do", () => {
    const calm = { ...openDay(createProgress(), DAY), tutorialDone: true, matches: 5, wins: 3 };
    const busy = {
      ...calm,
      coins: 9999, // every upgrade can be paid
      daily: { day: DAY, played: false, won: false, score: null, rounds: [] }, // the Daily waits
      goals: { day: DAY, ids: ["play3", "win2", "rounds5"], counts: { play3: 2, win2: 1, rounds5: 4 }, done: [] }, // each one step from done
      stars: 3, // one star before the first gift of the road
      levels: "22", // one level before Zip
    };
    expect(marks(busy)).toEqual(marks(calm));
    expect(marks(busy).sections).toEqual(NOTHING);
    expect(lit(marks(busy))).toEqual([]);
    // ROAD holds only things to do: nothing lights it, whatever the save
    const rich = normalizeProgress({ stars: 999, levels: "3".repeat(40), wins: 100, seenVersion: 1 });
    expect(newLeaves(rich).length).toBeGreaterThan(20);
    expect(marks(rich).sections.road).toBe(false);
    expect(marks(rich).tabs.road).toEqual({ road: false, today: false });
    expect(marks(rich).tabs.map.islands).toBe(false);
    expect(marks(rich).tabs.heroes.upgrades).toBe(false);
  });

  it("has a place for every tab of the rail and of the hero page", () => {
    const { sections, tabs } = marks(createProgress());
    expect(Object.keys(sections)).toEqual(SECTIONS.map((s) => s.id));
    for (const s of SECTIONS) for (const t of tabsOf(s.id)) expect(tabs[s.id], `${s.id}.${t.id}`).toHaveProperty(t.id);
    expect(Object.keys(tabs.heroes)).toEqual(buildWorkshopLayout("upgrades").tabs.map((t) => t.id));
  });
});

describe("cameSince", () => {
  it("names the new leaves that the earlier save did not have", () => {
    const before = { ...openDay(createProgress(), DAY), tutorialDone: true, stars: 14, levels: "22", unlocked: ["thing:moon"], heroWins: { dot: 9 } };
    before.goals.ids = [];
    const after = recordMatch(before, win({ level: { n: 3, rank: 0 } }), DAY).state; // Zip, the Depot, the lights of DOT; and their cards
    const came = cameSince(before, after);
    expect(came).toEqual(expect.arrayContaining(["hero:zip", "night:dot", "map:warehouse", "card:moment.firstWin", "card:moment.glowup.dot"]));
    expect(came).not.toContain("thing:moon"); // it was there, and is still new
    expect(newLeaves(after)).toContain("thing:moon");
    expect(cameSince(before, seeLeaves(after, ["hero:zip"]))).not.toContain("hero:zip"); // looked at on the way
    expect(cameSince(after, after)).toEqual([]);
  });
});

describe("seeLeaves", () => {
  const p = Object.freeze({ ...createProgress(), unlocked: ["thing:moon", "palette:mint"], seen: Object.freeze(["thing:moon"]) });

  it("adds the keys to seen, each once", () => {
    const next = seeLeaves(p, ["palette:mint", "palette:mint"]);
    expect(next.seen).toEqual(["thing:moon", "palette:mint"]);
    expect(next).not.toBe(p);
    expect(p.seen).toEqual(["thing:moon"]); // the save it got is not changed
    expect(seeLeaves(next, new Set(["palette:mint"]))).toBe(next);
  });

  it("gives the same object when nothing changes", () => {
    expect(seeLeaves(p, [])).toBe(p);
    expect(seeLeaves(p, ["thing:moon"])).toBe(p); // seen before
    expect(seeLeaves(p, ["thing:tree", "hero:dot", "map:tower", "card:creature.dot"])).toBe(p); // there from the start
  });

  it("leaves out what is not a new leaf of this save", () => {
    // a locked tile on the screen must not use up the mark of the day it opens
    expect(seeLeaves(p, ["hero:gulp", "thing:ufo", "map:spire", "card:moment.wins100"])).toBe(p);
    expect(seeLeaves(p, ["junk", "tip.tower", 7, null])).toBe(p);
    const later = { ...p, unlocked: [...p.unlocked, "thing:ufo"] };
    expect(newLeaves(seeLeaves(later, ["hero:gulp"]))).toEqual(["thing:ufo", "palette:mint"]);
  });

  it("does not see a leaf by leaving a page: only the keys it is given", () => {
    const next = seeLeaves({ ...p, cards: [...p.cards, "moment.firstWin"] }, ["card:moment.firstWin"]);
    expect(newLeaves(next)).toEqual(["palette:mint"]);
  });
});

// The tiles each page lays out today, as keys. A page clears its own marks with them when it calls seeLeaves.
describe("the pages", () => {
  const book = new LanternBookScene();
  const cardsOn = (tab) => book.shelfLists[tab].flatMap((shelf) => shelf.cards.map((c) => `card:${c.id}`));
  const tiles = (kind) => itemsOf(kind).map((id) => itemKey(kind, id));
  const PAGES = [
    ["the hall", "heroes", null, heroOrder().map((id) => itemKey("hero", id))],
    ["the hero page, TOYS", "heroes", "thing", tiles("thing")],
    ["the hero page, COLOURS, with the switch of its hero", "heroes", "palette", [...tiles("palette"), "night:dot"]],
    ["the hero page, DESIGNS", "heroes", "design", tiles("design")],
    ["the free duel page", "map", "duel", buildDuelLayout().maps.map((m) => itemKey("map", m.id))],
    ["the book, HEROES", "book", "creatures", cardsOn("creatures")],
    ["the book, TROPHIES", "book", "moments", cardsOn("moments")],
  ];
  const all = () => normalizeProgress({ stars: 999, levels: "3".repeat(100), wins: 100, heroWins: { dot: 10 }, bestRank: 5, cards: CARDS.map((c) => c.id), seenVersion: SEEN_VERSION });

  it("show every leaf on one page, so no kind keeps its dot for want of a page", () => {
    const fresh = newLeaves(all());
    for (const kind of LEAF_KINDS) expect(fresh.some((key) => kindOf(key) === kind), kind).toBe(true);
    for (const key of fresh) expect(PAGES.filter(([, , , keys]) => keys.includes(key)).map(([name]) => name), key).toHaveLength(1);
    for (const [name, section, tab, keys] of PAGES) for (const key of keys.filter((k) => fresh.includes(k))) expect(placeOf(key), `${name} ${key}`).toEqual({ section, tab });
  });

  it("clear their own marks with the keys of their tiles, and no mark of another page", () => {
    let p = all();
    for (const [name, section, tab, keys] of PAGES) {
      const before = newLeaves(p);
      expect(before.some((key) => keys.includes(key)), name).toBe(true);
      p = seeLeaves(p, keys); // locked tiles and tiles from the start are among the keys
      expect(newLeaves(p), name).toEqual(before.filter((key) => !keys.includes(key)));
      if (tab) expect(marks(p).tabs[section][tab], name).toBe(false);
    }
    expect(marks(p)).toMatchObject({ sections: NOTHING, leaves: [] });
    // the keys of the hero page take no map with them
    const depot = { ...createProgress(), unlocked: ["thing:moon", "map:warehouse"] };
    expect(newLeaves(seeLeaves(depot, [...tiles("thing"), ...tiles("palette"), ...tiles("design")]))).toEqual(["map:warehouse"]);
  });
});

describe("what you own from the start", () => {
  it("is never new, whatever `seen` holds", () => {
    const p = { ...createProgress(), seen: [] };
    for (const kind of Object.keys(FREE)) for (const id of FREE[kind]) expect(newLeaves(p), `${kind}:${id}`).not.toContain(itemKey(kind, id));
    expect(newLeaves(p)).toEqual([]);
  });
});
