import { describe, expect, it } from "vitest";
import { KINDS, levelFor } from "../src/config/levels.js";
import { seeLeaves } from "../src/config/marks.js";
import { LINE_MAX, NEXT_KINDS, nextThing } from "../src/config/nextThing.js";
import { UPGRADES } from "../src/config/powers.js";
import { GOALS, ROAD, buyUpgrade, createProgress, dailyFor, dayKey, normalizeProgress, openDay, recordMatch } from "../src/config/progress.js";
import { SCENES, tabsOf } from "../src/core/nav.js";
import { DESIGNS } from "../src/hero/dots/world.js";
import { CARDS } from "../src/hero/lantern/cards.js";
import { ROSTER } from "../src/hero/roster.js";

const DAY = "2026-12-23";
const win = (extra = {}) => ({ won: true, playerScore: 3, botScore: 1, rounds: [true, false, true, true], ...extra });
// A player in the middle of the game with nothing waiting: the Daily is played, no coins, no goal nearly done.
const quiet = (extra = {}) => ({
  ...openDay(createProgress(), DAY), tutorialDone: true, matches: 6, wins: 3, stars: 1,
  daily: { day: DAY, played: true, won: true, score: [3, 1], rounds: [true, false, true, true] },
  ...extra,
});
const ALL_HEROES = ROSTER.map((c) => `hero:${c.id}`);

// The shape every answer has, and the two lines as the bubble can show them.
function check(next, label = "") {
  expect(Object.keys(next), label).toEqual(["id", "kind", "lines", "picture", "target"]);
  expect(NEXT_KINDS, label).toContain(next.kind);
  expect(next.lines, label).toHaveLength(2);
  for (const line of next.lines) {
    expect(typeof line, label).toBe("string");
    expect(line.length, `${label} "${line}"`).toBeGreaterThan(0);
    expect(line.length, `${label} "${line}"`).toBeLessThanOrEqual(LINE_MAX);
    expect(line, label).toBe(line.toUpperCase());
    expect(line, label).toBe(line.trim());
  }
  expect(next.picture.kind, label).toEqual(expect.any(String));
  expect(next.picture.id, label).toBeDefined();
  expect(SCENES, label).toContain(next.target.scene);
  expect(next.target.payload, label).toEqual(expect.any(Object));
  return next;
}

describe("the one next thing", () => {
  it("a new hero: the hall, at that hero", () => {
    const p = quiet({ levels: "222" }); // level 3 opened Zip
    expect(check(nextThing(p, DAY))).toEqual({ id: "hero:zip", kind: "hero", lines: ["NEW HERO", "ZIP"], picture: { kind: "hero", id: "zip" }, target: { scene: "hall", payload: { hero: "zip" } } });
    expect(nextThing(seeLeaves(p, ["hero:zip"]), DAY).kind).not.toBe("hero");
    // two at once: the one that opened first
    expect(nextThing(quiet({ levels: "222222" }), DAY).id).toBe("hero:zip");
    expect(nextThing(quiet({ levels: "222222", seen: ["hero:zip"] }), DAY).lines).toEqual(["NEW HERO", "HOOP"]);
  });

  it("a new gift of the road: the page where it is used", () => {
    const toy = nextThing(quiet({ unlocked: ["thing:moon"] }), DAY);
    expect(check(toy)).toEqual({ id: "thing:moon", kind: "gift", lines: ["NEW TOY", "MOON"], picture: { kind: "thing", id: "moon" }, target: { scene: "workshop", payload: { tab: "thing" } } });
    const colour = nextThing(quiet({ unlocked: ["palette:mint"] }), DAY);
    expect(check(colour)).toMatchObject({ kind: "gift", lines: ["NEW COLOUR", "MINT"], target: { scene: "workshop", payload: { tab: "palette" } } });
    const map = nextThing(quiet({ unlocked: ["map:warehouse"] }), DAY);
    expect(check(map)).toMatchObject({ id: "map:warehouse", kind: "gift", lines: ["NEW MAP", "DEPOT"], picture: { kind: "map", id: "warehouse" }, target: { scene: "duel" } });
    // a design from a champion is a gift too, after the gifts of the road
    const design = nextThing(quiet({ unlocked: ["design:1"] }), DAY);
    expect(check(design)).toMatchObject({ id: "design:1", kind: "gift", lines: ["NEW DESIGN", "STRIPES"], picture: { kind: "design", id: 1 }, target: { scene: "workshop", payload: { tab: "design" } } });
    expect(nextThing(quiet({ unlocked: ["design:1", "palette:sky", "map:warehouse", "thing:light"] }), DAY).id).toBe("map:warehouse"); // in the order of the road
    expect(nextThing(quiet({ unlocked: ["thing:moon"], seen: ["thing:moon"] }), DAY).kind).not.toBe("gift");
  });

  it("a gift that a match gives is the next thing after it", () => {
    const before = { ...quiet({ stars: 3 }) };
    before.goals.ids = [];
    const after = recordMatch(before, win(), DAY).state; // 6 stars: the moon at 4; and the first win card
    expect(nextThing(after, DAY)).toMatchObject({ kind: "gift", lines: ["NEW TOY", "MOON"] });
  });

  it("an upgrade the coins can pay: the hero page, UPGRADES", () => {
    const p = quiet({ coins: 60 });
    expect(check(nextThing(p, DAY))).toEqual({ id: "upgrade:power", kind: "upgrade", lines: ["UPGRADE", "POWER · 60"], picture: { kind: "upgrade", id: "power" }, target: { scene: "workshop", payload: { tab: "upgrades" } } });
    expect(nextThing(quiet({ coins: 59 }), DAY).kind).not.toBe("upgrade");
    // only the hero in use counts: Dot has every step, Clunk has none
    const full = Object.fromEntries(UPGRADES.map((u) => [u.id, u.prices.length]));
    expect(nextThing(quiet({ coins: 9999, upgrades: { dot: full } }), DAY).kind).not.toBe("upgrade");
    expect(nextThing(quiet({ coins: 9999, upgrades: { dot: full }, equipped: { hero: "clunk", map: "tower" } }), DAY).kind).toBe("upgrade");
    // the cheapest step it can pay
    expect(nextThing(quiet({ coins: 250, upgrades: { dot: { power: 2, charge: 1, speed: 3 } } }), DAY).lines).toEqual(["UPGRADE", "CHARGE · 140"]);
    expect(nextThing(quiet({ coins: 250, upgrades: { dot: { power: 3, charge: 3, speed: 3 } } }), DAY).lines).toEqual(["UPGRADE", "HEARTS · 200"]);
    // buying it moves on
    const bought = buyUpgrade(p, "dot", "power");
    expect(bought.coins).toBe(0);
    expect(nextThing(bought, DAY).kind).not.toBe("upgrade");
  });

  it("the Daily Duel, not played today: ROAD, tab TODAY", () => {
    const p = quiet({ daily: { day: DAY, played: false, won: false, score: null, rounds: [] } });
    expect(check(nextThing(p, DAY))).toEqual({ id: `daily:${DAY}`, kind: "daily", lines: ["DAILY DUEL", "NOT PLAYED"], picture: { kind: "daily", id: dailyFor(DAY).map }, target: { scene: "road", payload: { tab: "today" } } });
    expect(nextThing(quiet(), DAY).kind).not.toBe("daily"); // played
    expect(nextThing(quiet(), "2026-12-24").kind).toBe("daily"); // yesterday's result does not count today
    expect(nextThing(quiet({ daily: { day: "2026-12-22", played: true } }), DAY).kind).toBe("daily");
    // before the first match the Daily is locked: the bubble does not send a new player there
    expect(nextThing({ ...p, matches: 0 }, DAY).kind).not.toBe("daily");
    expect(nextThing(createProgress(), DAY).kind).toBe("road");
  });

  it("a goal of today one step from done: ROAD, tab TODAY", () => {
    const goals = (ids, counts, done = []) => quiet({ goals: { day: DAY, ids, counts, done } });
    expect(check(nextThing(goals(["play3", "win2", "locker"], { play3: 2 }), DAY))).toEqual({ id: "goal:play3", kind: "goal", lines: ["PLAY 3 MATCHES", "2 OF 3"], picture: { kind: "goal", id: "play3" }, target: { scene: "road", payload: { tab: "today" } } });
    expect(nextThing(goals(["play3", "win2", "rounds5"], { play3: 1, win2: 1, rounds5: 3 }), DAY).lines).toEqual(["WIN 2 MATCHES", "1 OF 2"]);
    expect(nextThing(goals(["rounds5"], { rounds5: 4 }), DAY).lines).toEqual(["WIN 5 ROUNDS", "4 OF 5"]);
    // not begun, two steps left, done, or a goal of one step that was one step away all day
    expect(nextThing(goals(["play3", "win2", "rounds5"], { play3: 1, rounds5: 3 }), DAY).kind).not.toBe("goal");
    expect(nextThing(goals(["play3", "win2"], { play3: 3, win2: 2 }, ["play3", "win2"]), DAY).kind).not.toBe("goal");
    expect(nextThing(goals(["locker", "flare", "clean", "pickupKo", "daily"], {}), DAY).kind).not.toBe("goal");
    // the goals of another day are gone
    expect(nextThing(goals(["play3"], { play3: 2 }), "2026-12-24").kind).not.toBe("goal");
    expect(nextThing(quiet({ goals: { day: "2026-12-22", ids: ["play3"], counts: { play3: 2 }, done: [] } }), DAY).kind).not.toBe("goal");
  });

  it("a new star card: the book, at that card", () => {
    const p = quiet({ cards: [...createProgress().cards, "moment.firstWin"] });
    expect(check(nextThing(p, DAY))).toEqual({ id: "card:moment.firstWin", kind: "card", lines: ["NEW CARD", "FIRST WIN"], picture: { kind: "card", id: "moment.firstWin" }, target: { scene: "book", payload: { card: "moment.firstWin", tab: "moments" } } });
    expect(nextThing(quiet({ cards: [...createProgress().cards, "moment.glowup.dot"] }), DAY).target.payload).toEqual({ card: "moment.glowup.dot", tab: "creatures" });
    expect(nextThing(seeLeaves(p, ["card:moment.firstWin"]), DAY).kind).toBe("road");
    for (const tab of ["creatures", "moments"]) expect(tabsOf("book").map((t) => t.id)).toContain(tab);
  });

  it("else the road: the next gift and the stars to go", () => {
    expect(check(nextThing(quiet({ stars: 1 }), DAY))).toEqual({ id: "road:thing:moon", kind: "road", lines: ["3 STARS TO", "MOON"], picture: { kind: "thing", id: "moon" }, target: { scene: "road", payload: { tab: "road" } } });
    expect(nextThing(createProgress(), DAY).lines).toEqual(["4 STARS TO", "MOON"]);
    const at = (stars, more = []) => quiet({ stars, unlocked: [...ROAD.filter((s) => s.stars <= stars).map((s) => `${s.kind}:${s.id}`), ...more], seen: ROAD.map((s) => `${s.kind}:${s.id}`) });
    expect(nextThing(at(14), DAY).lines).toEqual(["1 STAR TO", "DEPOT"]);
    expect(nextThing(at(15), DAY)).toMatchObject({ id: "road:thing:light", lines: ["7 STARS TO", "LIGHTHOUSE"] });
    expect(nextThing(at(239), DAY).lines).toEqual(["1 STAR TO", "UFO"]);
    // an older save that holds a gift past its stars: the road leads to the one after it
    expect(nextThing(at(70), DAY).lines).toEqual(["26 STARS TO", "LAVA"]);
    expect(nextThing(at(70, ["palette:coral"]), DAY).lines).toEqual(["44 STARS TO", "ROCKET"]);
  });

  it("road done: the next hero and the level that opens it", () => {
    const done = (levels, extra = {}) => quiet({ stars: 240, levels, unlocked: ROAD.map((s) => `${s.kind}:${s.id}`), seen: [...ROAD.map((s) => `${s.kind}:${s.id}`), ...ALL_HEROES, "design:1", "design:2", "design:3"], ...extra });
    expect(check(nextThing(done("22"), DAY))).toEqual({ id: "ahead:zip", kind: "ahead", lines: ["AT LEVEL 3", "ZIP"], picture: { kind: "hero", id: "zip" }, target: { scene: "levels", payload: {} } });
    expect(nextThing(done("2".repeat(20)), DAY).lines).toEqual(["AT LEVEL 30", "GULP"]);
    // a hero the save holds from older rules is not ahead any more
    expect(nextThing(done("22", { unlocked: [...ROAD.map((s) => `${s.kind}:${s.id}`), "hero:zip"] }), DAY).lines).toEqual(["AT LEVEL 6", "HOOP"]);
  });

  it("everything open: the next level", () => {
    const p = quiet({ stars: 300, levels: "2".repeat(30), unlocked: ROAD.map((s) => `${s.kind}:${s.id}`), seen: [...ROAD.map((s) => `${s.kind}:${s.id}`), ...ALL_HEROES, "design:1", "design:2", "design:3"] });
    expect(check(nextThing(p, DAY))).toEqual({ id: "level:31", kind: "level", lines: ["LEVEL 31", KINDS[levelFor(31).kind]], picture: { kind: "level", id: 31 }, target: { scene: "levels", payload: { level: 31 } } });
  });

  it("takes the rungs in the order of the brief", () => {
    // everything waits at once; taking the top away shows the next rung
    let p = quiet({
      levels: "222", unlocked: ["thing:moon"], coins: 60, stars: 5,
      daily: { day: DAY, played: false, won: false, score: null, rounds: [] },
      goals: { day: DAY, ids: ["play3", "win2", "locker"], counts: { win2: 1 }, done: [] },
      cards: [...createProgress().cards, "moment.firstWin"],
    });
    const order = [];
    const step = (change) => {
      order.push(nextThing(p, DAY).kind);
      p = change(p);
    };
    step((s) => seeLeaves(s, ["hero:zip"]));
    step((s) => seeLeaves(s, ["thing:moon"]));
    step((s) => buyUpgrade(s, "dot", "power"));
    step((s) => ({ ...s, daily: { ...s.daily, played: true } }));
    step((s) => ({ ...s, goals: { ...s.goals, counts: { win2: 2 }, done: ["win2"] } }));
    step((s) => seeLeaves(s, ["card:moment.firstWin", "card:creature.zip"]));
    step((s) => ({ ...s, stars: 240, unlocked: ROAD.map((r) => `${r.kind}:${r.id}`), seen: [...s.seen, ...ROAD.map((r) => `${r.kind}:${r.id}`)] }));
    step((s) => ({ ...s, levels: "2".repeat(30), seen: [...s.seen, ...ALL_HEROES, "design:1", "design:2", "design:3"] }));
    order.push(nextThing(p, DAY).kind);
    expect(order).toEqual(["hero", "gift", "upgrade", "daily", "goal", "card", "road", "ahead", "level"]);
    expect(order).toEqual(NEXT_KINDS);
  });

  it("is the same for the same save and day, and does not change the save", () => {
    const p = Object.freeze(quiet({ levels: "222", coins: 500 }));
    const frozen = JSON.stringify(p);
    expect(nextThing(p, DAY)).toEqual(nextThing(p, DAY));
    expect(JSON.stringify(p)).toBe(frozen);
    expect(check(nextThing(p))).toBeTruthy(); // today from the clock
    expect(dayKey()).toMatch(/^\d{4}-\d\d-\d\d$/);
  });

  it("answers for a new player and for a save from before the marks", () => {
    expect(check(nextThing(createProgress(), DAY))).toMatchObject({ kind: "road", lines: ["4 STARS TO", "MOON"] });
    const old = normalizeProgress({ version: 2, newCards: [], stars: 70, coins: 0, matches: 40, wins: 22, levels: "2222222", tutorialDone: true, unlocked: ["hero:zip", "hero:hoop"], seen: ["hero:zip", "hero:hoop", "thing:moon", "palette:mint", "thing:light", "thing:mill", "palette:sky"], cards: ["moment.firstWin", "road.depot"], daily: { day: DAY, played: true } });
    // its maps and cards are not new: the bubble goes on to the road
    expect(check(nextThing(old, DAY))).toMatchObject({ kind: "road", lines: ["26 STARS TO", "LAVA"] });
  });
});

describe("the two lines of the bubble", () => {
  // Every text the ladder can make, from the tables of the game.
  it("fit for every hero, gift, upgrade, goal, card, road step and level", () => {
    const lines = [];
    const take = (p, kind, label) => {
      const next = check(nextThing(p, DAY), label);
      expect(next.kind, label).toBe(kind);
      lines.push(next.lines.join(" / "));
    };
    const seenBut = (key) => [...ALL_HEROES, ...ROAD.map((s) => `${s.kind}:${s.id}`), ...DESIGNS.map((_, n) => `design:${n}`)].filter((k) => k !== key);
    const owned = [...ALL_HEROES, ...ROAD.map((s) => `${s.kind}:${s.id}`), ...DESIGNS.map((_, n) => `design:${n}`)];
    for (const c of ROSTER.filter((h) => h.earn.kind !== "free")) take(quiet({ unlocked: owned, seen: seenBut(`hero:${c.id}`) }), "hero", c.id);
    for (const s of ROAD) take(quiet({ unlocked: owned, seen: seenBut(`${s.kind}:${s.id}`) }), "gift", s.id);
    for (const n of DESIGNS.keys()) if (n) take(quiet({ unlocked: owned, seen: seenBut(`design:${n}`) }), "gift", `design ${n}`);
    for (const u of UPGRADES) {
      u.prices.forEach((price, step) => {
        const steps = Object.fromEntries(UPGRADES.map((x) => [x.id, x.id === u.id ? step : x.prices.length]));
        take(quiet({ coins: price, upgrades: { dot: steps } }), "upgrade", `${u.id} ${step}`);
      });
    }
    take(quiet({ daily: { day: DAY, played: false } }), "daily", "daily");
    for (const [id, goal] of Object.entries(GOALS)) {
      if (goal.target < 2) continue;
      take(quiet({ goals: { day: DAY, ids: [id], counts: { [id]: goal.target - 1 }, done: [] } }), "goal", id);
    }
    for (const card of CARDS.filter((c) => c.ready && !createProgress().cards.includes(c.id))) take(quiet({ cards: [...createProgress().cards, card.id] }), "card", card.id);
    for (let stars = 0; stars < ROAD.at(-1).stars; stars += 1) take(quiet({ stars, unlocked: owned.filter((key) => !ROAD.some((s) => s.stars > stars && key === `${s.kind}:${s.id}`)), seen: owned }), "road", `${stars} stars`);
    for (const c of ROSTER.filter((h) => h.earn.kind === "level")) take(quiet({ stars: 240, levels: "2".repeat(c.earn.value - 1), unlocked: ROAD.map((s) => `${s.kind}:${s.id}`), seen: owned }), "ahead", c.id);
    for (const n of [31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 99, 100, 1000, 54321]) take(quiet({ stars: 240, levels: "2".repeat(n - 1), unlocked: owned, seen: owned }), "level", `level ${n}`);
    expect(new Set(lines).size).toBeGreaterThan(120);
    expect(Math.max(...lines.flatMap((l) => l.split(" / ")).map((l) => l.length))).toBeLessThanOrEqual(LINE_MAX);
  });

  it("can say every kind of level", () => {
    for (const word of Object.values(KINDS)) {
      expect(word.length, word).toBeLessThanOrEqual(LINE_MAX);
      expect(word).toBe(word.toUpperCase());
    }
    expect(`LEVEL ${999999}`.length).toBeLessThanOrEqual(LINE_MAX);
  });
});
