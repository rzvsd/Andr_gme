import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DAILY_GIFT, giftDue, giftThing, nextGift, takeGift, tomorrowThing } from "../src/config/dailyGift.js";
import { LINE_MAX } from "../src/config/nextThing.js";
import { COINS, createProgress, islandPay, loadProgress, normalizeProgress, openDay, recordMatch, saveProgress } from "../src/config/progress.js";
import { saveSettings } from "../src/config/settings.js";
import { MenuScene } from "../src/scenes/MenuScene.js";
import { openScreen, useBakedMeshes } from "./helpers/menuScreens.js";

useBakedMeshes();

// A-407: a daily gift can be taken once a day; a missed day takes nothing away.
const played = (extra = {}) => ({ ...createProgress(), tutorialDone: true, matches: 5, wins: 2, ...extra });
const take = (p, key) => takeGift(p, key).state;

describe("the daily gift", () => {
  it("is taken once a day", () => {
    const p = played({ coins: 7 });
    expect(giftDue(p, "2026-12-26")).toBe(true);
    const { state, gift } = takeGift(p, "2026-12-26");
    expect(gift).toEqual({ n: 1, big: false, coins: DAILY_GIFT.coins });
    expect(state.coins).toBe(7 + DAILY_GIFT.coins);
    expect(giftDue(state, "2026-12-26")).toBe(false);
    expect(takeGift(state, "2026-12-26")).toBeNull(); // a second tap gives nothing
    expect(giftDue(state, "2026-12-27")).toBe(true);
    expect(p.coins).toBe(7); // the save it was given is not changed
  });

  it("takes nothing away for a missed day, a week or a year: the next gift is the next one of the seven", () => {
    let p = played();
    const got = [];
    for (const day of ["2026-12-26", "2026-12-27", "2026-12-30", "2027-01-15", "2027-01-16", "2028-02-29", "2028-03-01", "2028-03-09"]) {
      const before = p.coins;
      const { state, gift } = takeGift(p, day);
      expect(state.coins - before).toBe(gift.coins);
      got.push([gift.n, gift.big]);
      p = state;
    }
    expect(got).toEqual([[1, false], [2, false], [3, false], [4, false], [5, false], [6, false], [7, true], [1, false]]);
  });

  it("asks for nothing: the gift of a missed day is not said, and no other count of the save changes", () => {
    const p = take(played({ streak: 3, days: ["2026-12-01"], dayCount: 1 }), "2026-12-26");
    const later = take(p, "2027-02-01");
    const rest = ({ coins, gift, ...others }) => others;
    expect(rest(later)).toEqual(rest(p));
  });

  it("is worth less than a won match on level 1, the big one more, and grows with the islands", () => {
    expect(DAILY_GIFT.coins).toBeLessThan(COINS.level + COINS.flame);
    expect(DAILY_GIFT.big).toBeGreaterThan(3 * DAILY_GIFT.coins);
    const far = played({ levels: "2".repeat(40) }); // island 5
    expect(nextGift(far).coins).toBe(Math.round((DAILY_GIFT.coins * islandPay(41)) / 5) * 5);
    expect(nextGift(far).coins).toBeGreaterThan(nextGift(played()).coins);
  });

  it("waits until the first match is played: a new player sees PLAY first", () => {
    const fresh = createProgress();
    expect(giftDue(fresh, "2026-12-26")).toBe(false);
    expect(takeGift(fresh, "2026-12-26")).toBeNull();
    const { state } = recordMatch(openDay(fresh, "2026-12-26"), { won: false, playerScore: 1, botScore: 3, rounds: [false, true, false, false] }, "2026-12-26");
    expect(giftDue(state, "2026-12-26")).toBe(true);
  });

  it("has lines the bubble can show", () => {
    let p = played({ levels: "2".repeat(2000) });
    for (let i = 0; i < 8; i += 1) {
      const key = `2026-12-${10 + i}`;
      const now = giftThing(p, key);
      expect(Object.keys(now)).toEqual(["id", "kind", "lines", "picture", "target"]);
      p = take(p, key);
      expect(giftThing(p, key)).toBeNull();
      for (const line of [...now.lines, ...tomorrowThing(p).lines]) expect(line.length, line).toBeLessThanOrEqual(LINE_MAX);
    }
    expect(giftThing(played(), "2026-12-26").lines).toEqual(["DAILY GIFT 1/7", "+30 COINS"]);
    expect(giftThing(played({ gift: { day: "2026-12-20", taken: 6 } }), "2026-12-26").lines).toEqual(["BIG GIFT 7/7", `+${DAILY_GIFT.big} COINS`]);
    expect(tomorrowThing(played({ gift: { day: "2026-12-26", taken: 1 } })).lines).toEqual(["NEXT GIFT", "TOMORROW"]);
    expect(tomorrowThing(played({ gift: { day: "2026-12-26", taken: 6 } })).lines).toEqual(["BIG GIFT", "TOMORROW"]);
  });
});

describe("the gift in the save", () => {
  it("is there for a save from before it, survives a round trip and cleans what is broken", () => {
    const { gift, ...old } = played();
    expect(gift).toEqual({ day: null, taken: 0 });
    expect(normalizeProgress(old).gift).toEqual({ day: null, taken: 0 });
    expect(normalizeProgress(JSON.parse(JSON.stringify(take(played(), "2026-12-26")))).gift).toEqual({ day: "2026-12-26", taken: 1 });
    for (const bad of [null, 5, "x", [], { day: 5, taken: -3 }, { day: "today", taken: "many" }, { taken: 2.7 }]) {
      const p = normalizeProgress({ ...played(), gift: bad });
      expect(p.gift.day, JSON.stringify(bad)).toBeNull();
      expect(Number.isInteger(p.gift.taken) && p.gift.taken >= 0, JSON.stringify(bad)).toBe(true);
      expect(takeGift(p, "2026-12-26").state.coins).toBeGreaterThan(0);
    }
  });
});

describe("the gift on Home", () => {
  let t = 0;
  beforeEach(() => {
    t = 1000;
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 26, 9) });
    vi.spyOn(performance, "now").mockImplementation(() => t);
    MenuScene.brandShown = true;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    saveSettings({ reduceFlashing: false });
  });
  const DUE = { tutorialDone: true, matches: 5, coins: 7, stars: 1, gift: { day: null, taken: 0 } };
  const run = (o, ms) => { let said = []; for (let i = 0; i < ms / 16; i += 1) { t += 16; said = o.texts(); } return said; };

  it("stands in the bubble; a tap gives the coins, says when the next one comes, and then the next thing", () => {
    const o = openScreen(new MenuScene(), { state: DUE });
    expect(run(o, 400)).toEqual(expect.arrayContaining(["DAILY GIFT 1/7", "+30 COINS", "7"]));
    o.tap("bubble");
    expect([o.went, loadProgress().coins, loadProgress().gift]).toEqual([[], 37, { day: "2026-12-26", taken: 1 }]); // it stays on Home
    expect(run(o, 200)).toEqual(expect.arrayContaining(["NEXT GIFT", "TOMORROW", "7"])); // the coins are still on their way
    const after = run(o, 5000);
    expect(after).toEqual(expect.arrayContaining(["37", "3 STARS TO GO"]));
    expect(after.join()).not.toMatch(/GIFT/);
    o.tap("bubble"); // now it leads on, as ever
    expect(o.went).toHaveLength(1);
    expect(loadProgress().coins).toBe(37);
  });

  it("gives it once for two fast taps", () => {
    const o = openScreen(new MenuScene(), { state: DUE });
    o.tap("bubble");
    o.tap("bubble");
    expect([loadProgress().coins, loadProgress().gift.taken, o.went]).toEqual([37, 1, []]);
  });

  it("a tap on the bubble that still says TOMORROW only ends that; the next tap leads on", () => {
    const o = openScreen(new MenuScene(), { state: DUE });
    o.tap("bubble");
    expect(run(o, 700)).toContain("TOMORROW");
    o.tap("bubble");
    expect(o.went).toEqual([]);
    expect(run(o, 32)).toEqual(expect.arrayContaining(["37", "3 STARS TO GO"]));
    o.tap("bubble");
    expect(o.went).toHaveLength(1);
  });

  it("guards the tap: the second one of a double tap is an echo for the game", () => {
    const o = openScreen(new MenuScene(), { state: DUE });
    o.game.guardTap = vi.fn();
    o.tap("bubble");
    expect(o.game.guardTap).toHaveBeenCalledTimes(1);
  });

  it("comes again over midnight while Home is open", () => {
    const o = openScreen(new MenuScene(), { state: { ...DUE, gift: { day: "2026-12-26", taken: 1 } } });
    expect(run(o, 400).join()).not.toMatch(/GIFT/);
    vi.setSystemTime(new Date(2026, 11, 27, 0, 1));
    o.s.lookAtDay();
    expect(run(o, 400)).toEqual(expect.arrayContaining(["DAILY GIFT 2/7"]));
  });

  it("is not there before the first match", () => {
    const o = openScreen(new MenuScene(), { state: { gift: { day: null, taken: 0 } } });
    expect(run(o, 400).join()).not.toMatch(/GIFT/);
  });

  it("with REDUCE FLASHING nothing flies: the coins are there at once", () => {
    saveSettings({ reduceFlashing: true });
    const o = openScreen(new MenuScene(), { state: DUE });
    o.tap("bubble");
    expect(run(o, 32)).toContain("37");
  });

  it("on a phone that refuses to save it says so and gives nothing", () => {
    const o = openScreen(new MenuScene(), { state: DUE });
    o.full.on = true;
    o.tap("bubble");
    expect(run(o, 400)).toEqual(expect.arrayContaining(["NOT SAVED", "ON THIS PHONE", "7"]));
    expect([loadProgress().coins, loadProgress().gift.taken]).toEqual([7, 0]);
  });

  it("on a phone that refuses to save, the Daily Duel and the goals stay those of today", () => {
    const old = { day: "2026-12-25", played: true, won: true, score: [3, 1], rounds: [true, false, true, true] };
    const o = openScreen(new MenuScene(), { state: { ...DUE, daily: old } });
    o.s.onExit();
    saveProgress({ ...loadProgress(), daily: old }); // the day was opened only on the screen
    o.full.on = true;
    o.s.onEnter(o.game, { from: "book" });
    expect(run(o, 400).join()).not.toMatch(/WON 3/);
    o.tap("bubble");
    expect(run(o, 400).join()).not.toMatch(/WON 3/);
  });
});
