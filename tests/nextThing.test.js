import { describe, expect, it } from "vitest";
import { MEDAL_IDS } from "../src/config/awards.js";
import { levelFor, levelRank, rivalCreatures } from "../src/config/levels.js";
import { cameSince, seeLeaves } from "../src/config/marks.js";
import { LINE_MAX, NEXT_KINDS, nearestPrize, nextThing } from "../src/config/nextThing.js";
import { FAIR_SHARE, UPGRADES, priceAt } from "../src/config/powers.js";
import { GOALS, ROAD, buyUpgrade, createProgress, dailyFor, dayKey, nextLevel, normalizeProgress, openDay, recordMatch } from "../src/config/progress.js";
import { SCENES, tabsOf } from "../src/core/nav.js";
import { DESIGNS } from "../src/hero/dots/world.js";
import { CARDS } from "../src/hero/lantern/cards.js";
import { ROSTER } from "../src/hero/roster.js";
import { seededRandom } from "../src/utils/seeded.js";

const DAY = "2026-12-23";
const win = (extra = {}) => ({ won: true, playerScore: 3, botScore: 1, rounds: [true, false, true, true], ...extra });
// A player in the middle of the game with nothing waiting: the Daily is played, no coins, no goal nearly done.
const quiet = (extra = {}) => ({
  ...openDay(createProgress(), DAY), tutorialDone: true, matches: 8, wins: 3, stars: 1,
  daily: { day: DAY, played: true, won: true, score: [3, 1], rounds: [true, false, true, true] },
  ...extra,
});
const ALL_HEROES = ROSTER.map((c) => `hero:${c.id}`);
const ROAD_KEYS = ROAD.map((s) => `${s.kind}:${s.id}`);
const ALL = [...ALL_HEROES, ...ROAD_KEYS, ...DESIGNS.map((_, n) => `design:${n}`), ...ROSTER.map((c) => `night:${c.id}`)];
const FULL = Object.fromEntries(UPGRADES.map((u) => [u.id, u.prices.length])); // every step of a hero
// The Star Road is done, nothing is new, and the night lights are on: only the levels lead further.
const roadDone = (levels, extra = {}) => quiet({ stars: 240, levels: "2".repeat(levels), unlocked: ROAD_KEYS, seen: ALL, heroWins: { dot: 10 }, ...extra });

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
    expect(check(toy)).toEqual({ id: "thing:moon", kind: "gift", lines: ["NEW TOY", "MOON"], picture: { kind: "thing", id: "moon" }, target: { scene: "workshop", payload: { tab: "thing", item: "moon" } } }); // the page points at it
    const colour = nextThing(quiet({ unlocked: ["palette:mint"] }), DAY);
    expect(check(colour)).toMatchObject({ kind: "gift", lines: ["NEW COLOUR", "MINT"], target: { scene: "workshop", payload: { tab: "palette", item: "mint" } } });
    const map = nextThing(quiet({ unlocked: ["map:warehouse"] }), DAY);
    expect(check(map)).toMatchObject({ id: "map:warehouse", kind: "gift", lines: ["NEW DUEL MAP", "DEPOT"], picture: { kind: "map", id: "warehouse" }, target: { scene: "duel", payload: { map: "warehouse" } } }); // the page has it chosen
    // a design from a champion is a gift too, after the gifts of the road
    const design = nextThing(quiet({ unlocked: ["design:1"] }), DAY);
    expect(check(design)).toMatchObject({ id: "design:1", kind: "gift", lines: ["NEW DESIGN", "STRIPES"], picture: { kind: "design", id: 1 }, target: { scene: "workshop", payload: { tab: "design", item: 1 } } });
    expect(nextThing(quiet({ unlocked: ["design:1", "palette:sky", "map:warehouse", "thing:light"] }), DAY).id).toBe("map:warehouse"); // in the order of the road
    expect(nextThing(quiet({ unlocked: ["thing:moon"], seen: ["thing:moon"] }), DAY).kind).not.toBe("gift");
  });

  it("a gift that a match gives is the next thing after it", () => {
    const before = { ...quiet({ stars: 3, matches: 9 }) };
    before.goals.ids = [];
    const after = recordMatch(before, win(), DAY).state; // 6 stars: the moon at 4; and the first win card
    expect(nextThing(after, DAY)).toMatchObject({ kind: "gift", lines: ["NEW TOY", "MOON"] });
  });

  it("new night lights: the page of their own hero, tab COLOURS, with the hero in its lights", () => {
    const p = quiet({ levels: "222", seen: ["hero:zip"], heroWins: { zip: 10 } }); // DOT is in use
    expect(check(nextThing(p, DAY))).toEqual({ id: "night:zip", kind: "gift", lines: ["NEW LOOK", "NIGHT LIGHTS"], picture: { kind: "hero", id: "zip", glowUp: true }, target: { scene: "workshop", payload: { hero: "zip", tab: "palette" } } });
    expect(nextThing(seeLeaves(p, ["night:zip"]), DAY).kind).toBe("road");
    // after a new hero and the gifts of the road, before a design
    expect(nextThing({ ...p, seen: [] }, DAY).id).toBe("hero:zip");
    expect(nextThing({ ...p, unlocked: ["design:1", "thing:moon"] }, DAY).id).toBe("thing:moon");
    expect(nextThing({ ...p, unlocked: ["design:1"] }, DAY).id).toBe("night:zip");
  });

  it("an upgrade the coins can pay: the hero page, UPGRADES", () => {
    const paid = (extra) => quiet({ matches: 7, ...extra });
    const p = paid({ coins: 60 });
    expect(check(nextThing(p, DAY))).toEqual({ id: "upgrade:power", kind: "upgrade", lines: ["UPGRADE", "POWER · 60"], picture: { kind: "upgrade", id: "power" }, target: { scene: "workshop", payload: { tab: "upgrades" } } });
    expect(nextThing(paid({ coins: 59 }), DAY).kind).not.toBe("upgrade");
    // the cheapest step it can pay
    expect(nextThing(paid({ coins: 250, upgrades: { dot: { power: 2, charge: 1, speed: 3 } } }), DAY).lines).toEqual(["UPGRADE", "CHARGE · 140"]);
    expect(nextThing(paid({ coins: 250, upgrades: { dot: { power: 3, charge: 3, speed: 3 } } }), DAY).lines).toEqual(["UPGRADE", "HEARTS · 200"]);
    // buying it moves on
    const bought = buyUpgrade(p, "dot", "power");
    expect(bought.coins).toBe(0);
    expect(nextThing(bought, DAY).kind).not.toBe("upgrade");
  });

  it("an upgrade for another open hero when the hero in use has every step", () => {
    const paid = (extra) => quiet({ matches: 7, ...extra });
    // Clunk starts fair (T-420): at 3 of 4 of Dot's steps, so its first step left is its first heart.
    expect(check(nextThing(paid({ coins: 200, upgrades: { dot: FULL } }), DAY))).toEqual({ id: "upgrade:clunk:hearts", kind: "upgrade", lines: ["UPGRADE", "CLUNK · 200"], picture: { kind: "hero", id: "clunk" }, target: { scene: "workshop", payload: { hero: "clunk", tab: "upgrades" } } });
    // in the order the heroes open, and never one that is still locked
    expect(nextThing(paid({ coins: 60, upgrades: { dot: FULL, clunk: FULL } }), DAY).kind).not.toBe("upgrade");
    expect(nextThing(paid({ coins: 200, upgrades: { dot: FULL, clunk: FULL }, unlocked: ["hero:hoop", "hero:zip"], seen: ["hero:hoop", "hero:zip"] }), DAY).lines).toEqual(["UPGRADE", "ZIP · 200"]);
    // one that cannot have a step for these coins does not hide the next one
    expect(nextThing(paid({ coins: 200, upgrades: { dot: FULL, clunk: { power: 1, charge: 1, hearts: 1, speed: 1 } }, unlocked: ["hero:zip"], seen: ["hero:zip"] }), DAY).lines).toEqual(["UPGRADE", "ZIP · 200"]);
    // while the hero in use saves for a step of its own, no other asks for its coins
    expect(nextThing(paid({ coins: 60, upgrades: { dot: { power: 1, charge: 1, speed: 1 } } }), DAY).kind).not.toBe("upgrade");
    // every first step of every hero: a step further for the hero in use, the cheapest (they never end), when the coins pay it
    const allFull = Object.fromEntries(ROSTER.map((c) => [c.id, FULL]));
    expect(nextThing(paid({ coins: 9999, upgrades: allFull }), DAY).lines).toEqual(["UPGRADE", `POWER · ${priceAt("power", 3)}`]);
    expect(nextThing(paid({ coins: priceAt("power", 3) - 1, upgrades: allFull }), DAY).kind).not.toBe("upgrade");
  });

  it("asks for an upgrade after every second match, so a child who keeps its coins sees what else there is", () => {
    const said = [7, 8, 9, 10].map((matches) => nextThing(quiet({ coins: 500, matches }), DAY).kind);
    expect(said).toEqual(["upgrade", "road", "upgrade", "road"]);
  });

  it("never says what the TODAY card or PLAY says on the same screen", () => {
    for (const matches of [0, 1, 2, 3]) {
      const next = check(nextThing(quiet({ matches, daily: { day: DAY, played: false, won: false, score: null, rounds: [] } }), DAY));
      expect([next.kind, next.lines.join(" ")]).toEqual(["road", "3 STARS TO GO TOY · MOON"]);
    }
    for (let n = 0; n < 45; n += 1) {
      const { lines } = check(nextThing(roadDone(n), DAY));
      expect(lines.join(" ")).not.toMatch(/DAILY|LEVEL \d/);
    }
    for (const kind of ["daily", "level"]) expect(NEXT_KINDS).not.toContain(kind);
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
    // of several the newest, as the save keeps them
    const won = ["moment.wins10", "moment.firstWin", "road.depot"];
    expect(nextThing(quiet({ cards: [...createProgress().cards, ...won] }), DAY).id).toBe("card:road.depot");
    expect(nextThing(quiet({ cards: [...createProgress().cards, ...won.reverse()] }), DAY).id).toBe("card:moment.wins10");
    expect(nextThing(quiet({ cards: [...createProgress().cards, ...won], seen: ["card:moment.wins10"] }), DAY).id).toBe("card:moment.firstWin");
    for (const tab of ["creatures", "moments"]) expect(tabsOf("book").map((t) => t.id)).toContain(tab);
  });

  it("leaves out all that is new after every third match, so a line that nobody follows does not stand", () => {
    const fresh = { levels: "222", unlocked: ["thing:moon"], cards: [...createProgress().cards, "road.depot"] };
    const said = (extra) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((matches) => nextThing(quiet({ ...fresh, ...extra, matches }), DAY).kind).join(" ");
    expect(said({})).toBe("hero hero hero hero hero road hero hero road hero"); // not in the first three matches
    expect(said({ seen: ["hero:zip"] })).toBe("gift gift gift gift gift road gift gift road gift");
    expect(said({ seen: ["hero:zip", "thing:moon", "card:creature.zip"] })).toBe("card card card card card road card card road card");
    // the turn of the coins comes too
    expect(said({ coins: 60 })).toBe("hero hero hero hero hero road hero hero upgrade hero");
  });

  it("never leaves out what the last match gave, also after a third match", () => {
    const before = quiet({ levels: "22", unlocked: ["thing:moon"], matches: 8, medals: [...MEDAL_IDS] }); // the moon is older and was not looked at
    before.goals.ids = [];
    const after = recordMatch(before, win({ level: { n: 3, rank: 0 } }), DAY).state; // the ninth match opens Zip
    expect(after.matches).toBe(9);
    const given = cameSince(before, after);
    expect(given).toContain("hero:zip");
    expect(nextThing(after, DAY).kind).toBe("road"); // it cannot know by the save alone
    expect(nextThing(after, DAY, given)).toMatchObject({ id: "hero:zip", lines: ["NEW HERO", "ZIP"] });
    // looked at: then its card. The moon does not come back before the next match
    const seen = seeLeaves(after, ["hero:zip"]);
    expect(nextThing(seen, DAY, given).kind).toBe("card");
    expect(nextThing(seeLeaves(seen, given), DAY, given).kind).toBe("road");
    expect(nextThing({ ...seen, matches: 10 }, DAY).id).toBe("thing:moon");
  });

  it("names what the last match gave before older things that are still new, also before an older hero", () => {
    const p = quiet({ levels: "222", unlocked: ["thing:moon", "palette:mint"], matches: 10 }); // nobody looked at Zip and the moon
    expect(nextThing(p, DAY).id).toBe("hero:zip");
    expect(nextThing(p, DAY, ["palette:mint"])).toMatchObject({ id: "palette:mint", lines: ["NEW COLOUR", "MINT"] });
    expect(nextThing(seeLeaves(p, ["palette:mint"]), DAY, ["palette:mint"]).id).toBe("hero:zip"); // looked at: then the older ones
    expect(nextThing(p, DAY, ["card:road.depot"]).id).toBe("hero:zip"); // a card is less than a hero
    // of one match the hero comes before the gift, and before an older hero
    const two = quiet({ levels: "222222", unlocked: ["thing:moon"], matches: 10 }); // Zip is older
    expect(nextThing(two, DAY, ["thing:moon", "hero:hoop"]).id).toBe("hero:hoop");
    expect(nextThing(seeLeaves(two, ["hero:hoop"]), DAY, ["thing:moon", "hero:hoop"]).id).toBe("thing:moon");
  });

  it("else the road: the stars to go and what they bring", () => {
    expect(check(nextThing(quiet({ stars: 1 }), DAY))).toEqual({ id: "road:thing:moon", kind: "road", lines: ["3 STARS TO GO", "TOY · MOON"], picture: { kind: "thing", id: "moon" }, target: { scene: "road", payload: { tab: "road" } } });
    expect(nextThing(createProgress(), DAY).lines).toEqual(["4 STARS TO GO", "TOY · MOON"]);
    const at = (stars, more = []) => quiet({ stars, unlocked: [...ROAD.filter((s) => s.stars <= stars).map((s) => `${s.kind}:${s.id}`), ...more], seen: ROAD_KEYS });
    expect(nextThing(at(14), DAY).lines).toEqual(["1 STAR TO GO", "DUEL MAP · DEPOT"]);
    expect(nextThing(at(15), DAY)).toMatchObject({ id: "road:thing:light", lines: ["7 STARS TO GO", "TOY · LIGHTHOUSE"] });
    expect(nextThing(at(60), DAY).lines).toEqual(["5 STARS TO GO", "COLOUR · ICE"]);
    expect(nextThing(at(239), DAY).lines).toEqual(["1 STAR TO GO", "TOY · UFO"]);
    // an older save that holds a gift past its stars: the road leads to the one after it
    const far = { levels: "2".repeat(30), seen: ALL, heroWins: { dot: 10 } };
    expect(nextThing({ ...at(94), ...far }, DAY).lines).toEqual(["2 STARS TO GO", "COLOUR · LAVA"]);
    expect(nextThing({ ...at(94, ["palette:coral"]), ...far }, DAY).lines).toEqual(["20 STARS TO GO", "TOY · ROCKET"]);
  });

  it("the prize that is the fewest wins away: a gift, a hero, a champion or the night lights", () => {
    // 26 stars are about nine wins; Zip is three levels away
    const p = quiet({ stars: 70, unlocked: ROAD.filter((s) => s.stars <= 70).map((s) => `${s.kind}:${s.id}`), seen: ALL });
    expect(check(nextThing(p, DAY)).lines).toEqual(["3 LEVELS TO GO", "HERO · ZIP"]);
    expect(nextThing({ ...p, stars: 94 }, DAY).lines).toEqual(["2 STARS TO GO", "COLOUR · LAVA"]);
    expect(check(nextThing({ ...p, heroWins: { dot: 8 } }, DAY))).toEqual({ id: "ahead:night:dot", kind: "ahead", lines: ["2 WINS TO GO", "NIGHT LIGHTS"], picture: { kind: "hero", id: "dot", glowUp: true }, target: { scene: "workshop", payload: { tab: "palette" } } });
    expect(nextThing({ ...p, heroWins: { dot: 10 } }, DAY).lines).toEqual(["3 LEVELS TO GO", "HERO · ZIP"]); // they are on
  });

  it("says how far the way to the prize is done, from the one before it of its own kind", () => {
    const share = (p, stars) => nearestPrize(p, stars).share;
    expect(share(quiet({ stars: 1 }))).toBeCloseTo(1 / 4);
    expect(share(quiet({ stars: 2 }), 1.5)).toBeCloseTo(1.5 / 4); // while the stars are counted up
    expect(share(roadDone(2))).toBeCloseTo(2 / 3); // ZIP
    expect(share(roadDone(20))).toBe(0); // GULP, right after RAY
    expect(share(roadDone(26))).toBeCloseTo(6 / 10);
    expect(share(roadDone(33))).toBeCloseTo(3 / 10); // the champion of level 40
    expect(share(roadDone(33, { heroWins: { dot: 8 } }))).toBeCloseTo(8 / 10); // the night lights
    for (let n = 0; n < 160; n += 1) for (const stars of [0, 100, 250]) {
      const p = nearestPrize(roadDone(n, { stars }));
      expect(p.share, `${n}, ${stars}`).toBeGreaterThanOrEqual(0);
      expect(p.share, `${n}, ${stars}`).toBeLessThan(1);
      expect(p.gift, `${n}, ${stars}`).toBe(!p.thing.id.includes("champion"));
    }
  });

  it("road done: the next hero and the levels to it", () => {
    expect(check(nextThing(roadDone(2), DAY))).toEqual({ id: "ahead:zip", kind: "ahead", lines: ["1 LEVEL TO GO", "HERO · ZIP"], picture: { kind: "hero", id: "zip" }, target: { scene: "levels", payload: { level: 3 } } });
    expect(nextThing(roadDone(20), DAY).lines).toEqual(["10 LEVELS TO GO", "HERO · GULP"]);
    // a hero the save holds from older rules is not ahead any more
    expect(nextThing(roadDone(2, { unlocked: [...ROAD_KEYS, "hero:zip"] }), DAY).lines).toEqual(["4 LEVELS TO GO", "HERO · HOOP"]);
  });

  it("every hero open: the next design, else the champion before it; and there is always a next champion", () => {
    const [rival] = rivalCreatures(levelFor(40), "dot");
    expect(check(nextThing(roadDone(33), DAY))).toEqual({ id: "ahead:champion:40", kind: "ahead", lines: ["7 LEVELS TO GO", `CHAMPION · ${rival.toUpperCase()}`], picture: { kind: "hero", id: rival }, target: { scene: "levels", payload: { level: 40 } } });
    expect(check(nextThing(roadDone(44), DAY))).toEqual({ id: "ahead:design:4", kind: "ahead", lines: ["6 LEVELS TO GO", "DESIGN · ZIGZAG"], picture: { kind: "design", id: 4 }, target: { scene: "levels", payload: { level: 50 } } });
    expect(nextThing(roadDone(99), DAY).lines).toEqual(["1 LEVEL TO GO", "DESIGN · STARS"]); // the last design
    for (const n of [100, 109, 110, 999, 54321]) expect(check(nextThing(roadDone(n, { unlocked: ALL }), DAY)).id).toBe(`ahead:champion:${(Math.floor(n / 10) + 1) * 10}`);
  });

  it("takes the rungs in the order of the brief", () => {
    // everything waits at once; taking the top away shows the next rung
    let p = quiet({
      matches: 11, levels: "222", unlocked: ["thing:moon"], coins: 60, stars: 5,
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
    step((s) => ({ ...s, goals: { ...s.goals, counts: { win2: 2 }, done: ["win2"] } }));
    step((s) => seeLeaves(s, ["card:moment.firstWin", "card:creature.zip"]));
    step((s) => ({ ...s, stars: 240, unlocked: ROAD_KEYS, seen: [...s.seen, ...ROAD_KEYS] }));
    order.push(nextThing(p, DAY).kind);
    expect(order).toEqual(["hero", "gift", "upgrade", "goal", "card", "road", "ahead"]);
    expect(order).toEqual(NEXT_KINDS);
  });

  it("is the same for the same save and day, and does not change the save", () => {
    const p = Object.freeze(quiet({ levels: "222", coins: 500, matches: 7 }));
    const frozen = JSON.stringify(p);
    expect(nextThing(p, DAY)).toEqual(nextThing(p, DAY));
    expect(JSON.stringify(p)).toBe(frozen);
    expect(check(nextThing(p))).toBeTruthy(); // today from the clock
    expect(dayKey()).toMatch(/^\d{4}-\d\d-\d\d$/);
  });

  it("answers for a new player and for a save from before the marks", () => {
    expect(check(nextThing(createProgress(), DAY))).toMatchObject({ kind: "road", lines: ["4 STARS TO GO", "TOY · MOON"] });
    const old = normalizeProgress({ version: 2, newCards: [], stars: 70, coins: 0, matches: 40, wins: 22, levels: "2222222", tutorialDone: true, unlocked: ["hero:zip", "hero:hoop"], seen: ["hero:zip", "hero:hoop", "thing:moon", "palette:mint", "thing:light", "thing:mill", "palette:sky"], cards: ["moment.firstWin", "road.depot"], daily: { day: DAY, played: true } });
    // its maps and cards are not new, and Nap is nearer than the next gift of the road
    expect(check(nextThing(old, DAY))).toMatchObject({ kind: "ahead", lines: ["3 LEVELS TO GO", "HERO · NAP"] });
  });
});

describe("the two lines of the bubble", () => {
  // Every text the ladder can make, from the tables of the game.
  it("fit for every hero, gift, upgrade, goal, card, road step, design, champion and count", () => {
    const lines = [];
    const take = (p, kind, label) => {
      const next = check(nextThing(p, DAY), label);
      expect(next.kind, label).toBe(kind);
      lines.push(next.lines.join(" / "));
    };
    const seenBut = (key) => ALL.filter((k) => k !== key);
    for (const c of ROSTER.filter((h) => h.earn.kind !== "free")) take(quiet({ unlocked: ALL, seen: seenBut(`hero:${c.id}`) }), "hero", c.id);
    for (const s of ROAD) take(quiet({ unlocked: ALL, seen: seenBut(`${s.kind}:${s.id}`) }), "gift", s.id);
    for (const n of DESIGNS.keys()) if (n) take(quiet({ unlocked: ALL, seen: seenBut(`design:${n}`) }), "gift", `design ${n}`);
    for (const { id } of ROSTER) take(quiet({ unlocked: ALL, seen: seenBut(`night:${id}`), heroWins: { [id]: 10 } }), "gift", `night ${id}`);
    for (const u of UPGRADES) {
      u.prices.forEach((price, step) => {
        const steps = { ...FULL, [u.id]: step };
        take(quiet({ matches: 7, coins: price, upgrades: { dot: steps } }), "upgrade", `${u.id} ${step}`);
        for (const { id } of ROSTER) {
          if (id === "dot" || step < Math.floor(FAIR_SHARE * u.prices.length)) continue; // under its fair start (T-420)
          const upgrades = Object.fromEntries(ROSTER.map((c) => [c.id, c.id === id ? steps : FULL]));
          take(quiet({ matches: 7, coins: price, upgrades, unlocked: ALL_HEROES, seen: ALL_HEROES }), "upgrade", `${id} ${u.id} ${step}`);
        }
      });
    }
    for (const [id, goal] of Object.entries(GOALS)) {
      if (goal.target < 2) continue;
      take(quiet({ goals: { day: DAY, ids: [id], counts: { [id]: goal.target - 1 }, done: [] } }), "goal", id);
    }
    for (const card of CARDS.filter((c) => c.ready && !createProgress().cards.includes(c.id))) take(quiet({ cards: [...createProgress().cards, card.id] }), "card", card.id);
    // every star of the road, for a player whose next champion is ten wins away, and one win before each hero
    for (let stars = 0; stars < 240; stars += 1) {
      const unlocked = ALL.filter((key) => !ROAD.some((s) => s.stars > stars && key === `${s.kind}:${s.id}`));
      const next = check(nextThing(quiet({ stars, unlocked, seen: ALL, heroWins: { dot: 10 } }), DAY), `${stars} stars`);
      lines.push(next.lines.join(" / "));
    }
    for (const c of ROSTER.filter((h) => h.earn.kind === "level")) take(roadDone(c.earn.value - 1), "ahead", c.id);
    for (let wins = 0; wins < 10; wins += 1) take(roadDone(30, { heroWins: { dot: wins } }), "ahead", `${wins} wins`);
    for (const n of [...Array(140).keys(), 1000, 54321]) take(roadDone(n), "ahead", `level ${n}`);
    for (const { id } of ROSTER) take(roadDone(35, { equipped: { hero: id, map: "tower" }, heroWins: { [id]: 10 } }), "ahead", `champion against ${id}`);
    expect(new Set(lines).size).toBeGreaterThan(150);
    for (const word of ["TOY ·", "COLOUR ·", "MAP ·", "DESIGN ·", "HERO ·", "CHAMPION ·"]) expect(lines.some((l) => l.includes(word)), word).toBe(true);
  });
});

describe("four weeks with the bubble", () => {
  // Six matches a day, the second one the Daily, 65 of 100 won. looks: the child follows the bubble to each new thing.
  // buys: it buys what the bubble says ("bubble"), what it can on its own way ("alone"), or keeps its coins (null).
  // It returns what the bubble said before each match, with the save it said it for.
  function weeks(seed, { looks, buys }) {
    const random = seededRandom(seed);
    const said = [];
    let p = createProgress();
    let given = []; // what the last match gave, as Home hands it in
    for (let day = 0; day < 28; day += 1) {
      const today = dayKey(new Date(2026, 11, 1 + day));
      for (let match = 0; match < 6; match += 1) {
        p = openDay(p, today);
        if (buys === "alone") p = UPGRADES.reduce((s, u) => buyUpgrade(s, s.equipped.hero, u.id), p);
        let next = check(nextThing(p, today, given));
        for (; (looks && ["hero", "gift", "card"].includes(next.kind)) || (buys === "bubble" && next.kind === "upgrade"); next = check(nextThing(p, today, given))) {
          const was = JSON.stringify([p.seen, p.upgrades]);
          p = next.kind === "upgrade" ? buyUpgrade(p, next.target.payload.hero ?? p.equipped.hero, next.id.split(":").at(-1)) : seeLeaves(p, [next.id]);
          expect(JSON.stringify([p.seen, p.upgrades]), `${next.id} can be done`).not.toBe(was);
        }
        said.push({ line: next.lines.join(" / "), next, p });
        const won = random() < 0.65;
        const n = nextLevel(p);
        const level = levelFor(n);
        const result = win({ won, playerScore: won ? 3 : 1, botScore: won ? 1 : 3, rounds: won ? [true, false, true, true] : [false, true, false, false], cleanRounds: random() < 0.3 ? 1 : 0, lockers: random() < 0.2 ? 1 : 0 });
        const daily = match === 1;
        const before = p;
        p = recordMatch(p, daily ? { ...result, daily, dailyDay: today, botHero: dailyFor(today).botHero } : { ...result, map: level.map, botHero: rivalCreatures(level, p.equipped.hero)[0], level: { n, rank: levelRank(level) } }, today).state;
        given = cameSince(before, p);
      }
    }
    return said;
  }

  it("no line stands for more than about a day, and none is false", () => {
    const children = {
      "follows the bubble": { looks: true, buys: "bubble" }, "keeps its coins": { looks: true, buys: null },
      "never follows it": { looks: false, buys: "alone" }, "only plays": { looks: false, buys: null },
    };
    for (const [who, child] of Object.entries(children)) {
      for (const seed of [1, 2, 7]) {
        const said = weeks(seed, child);
        let stand = 0;
        said.forEach(({ line, next, p }, i) => {
          stand = line === said[i - 1]?.line ? stand + 1 : 1;
          expect(stand, `${who}: "${line}", match ${i}, seed ${seed}`).toBeLessThanOrEqual(8);
          const left = Number(next.lines[0].match(/^(\d+) (STAR|LEVEL|WIN)S? TO GO$/)?.[1]);
          if (next.kind === "road") expect(left).toBe(ROAD.find((s) => `road:${s.kind}:${s.id}` === next.id).stars - p.stars);
          if (next.kind === "ahead" && next.target.scene === "levels") expect(left).toBe(next.target.payload.level - p.levels.length);
          if (next.kind === "upgrade") expect(p.coins).toBeGreaterThanOrEqual(Number(next.lines[1].split(" · ")[1]));
        });
        // and it says many different things on the way, also to a child that never looks: on each day more than one
        expect(new Set(said.map((x) => x.next.id)).size, `${who}, seed ${seed}`).toBeGreaterThan(child.looks ? 20 : 15);
        for (let day = 1; day < 28; day += 1) expect(new Set(said.slice(day * 6, day * 6 + 6).map((x) => x.line)).size, `${who}, seed ${seed}, day ${day}`).toBeGreaterThan(1);
      }
    }
  });
});
