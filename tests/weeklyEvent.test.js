import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { existsSync } from "node:fs";
import { COLOURS } from "../src/hero/dots/world.js";
import { ROSTER } from "../src/hero/roster.js";
import { WEAPONS } from "../src/tower/towerData.js";
import { ARMS as MAP_ARMS } from "../src/tower/mapArms.js";
import { LEVEL_ARMS } from "../src/tower/levelArms.js";
import { eventDuel } from "../src/config/eventDuel.js";
import { easedLevel, levelFor, rivalCreatures } from "../src/config/levels.js";
import { ROAD, createProgress, dayKey, dressWorld, isUnlocked, loadProgress, normalizeProgress, recordMatch, saveProgress } from "../src/config/progress.js";
import {
  EVENT_COINS, EVENT_COLOURS, EVENT_DUELS, EVENT_FROM, EVENT_TWISTS, cleanEvent, daysLeft, daysUntil, eventFor, eventNumber, eventOf, eventOpen, eventWon, weekKey,
} from "../src/config/weeklyEvent.js";
import { DuelScene } from "../src/scenes/DuelScene.js";
import { EventScene, buildEventLayout } from "../src/scenes/EventScene.js";
import { GameOverScene } from "../src/scenes/GameOverScene.js";
import { LevelsScene } from "../src/scenes/LevelsScene.js";
import { MenuScene } from "../src/scenes/MenuScene.js";
import { WorkshopScene } from "../src/scenes/WorkshopScene.js";
import { GRID, HIT } from "../src/theme/tokens.js";
import { EVENT } from "../src/ui/words.js";
import { itemName } from "../src/ui/itemNames.js";
import { CASTLE, ISLAND } from "../src/ui/islandWorld.js";
import { checkTargets, gap, openScreen, useBakedMeshes } from "./helpers/menuScreens.js";

useBakedMeshes();

const day = (n) => new Date(Date.UTC(2026, 11, 21 + n)).toISOString().slice(0, 10); // day 0: Monday 2026-12-21, event #1
const player = (more = {}) => normalizeProgress({ ...createProgress(), tutorialDone: true, matches: 14, wins: 11, stars: 40, coins: 200, levels: "333323331233", medals: [], ...more });
// One duel of the event, as the match scene records it.
function duel(p, key, n, won, at = key) {
  const { event, duel: played, level } = eventDuel(p, key, n);
  const score = won ? [3, 1] : [1, 3];
  return recordMatch(p, { won, playerScore: score[0], botScore: score[1], rounds: [], event: { week: event.week, duel: played }, map: level.map, botHero: "zip", botHeroes: ["zip"] }, at);
}
const play = (p, key, results) => results.reduce((state, won) => duel(state, key, state.event.wins + 1, won).state, p);

describe("the week", () => {
  it("goes from Monday to Sunday, over a month, a year and a leap day", () => {
    for (let i = 0; i < 7; i += 1) {
      expect(weekKey(day(i))).toBe("2026-12-21");
      expect(daysLeft(day(i))).toBe(7 - i);
    }
    expect(weekKey(day(7))).toBe("2026-12-28");
    expect([weekKey("2027-01-01"), weekKey("2027-01-03"), weekKey("2027-01-04")]).toEqual(["2026-12-28", "2026-12-28", "2027-01-04"]);
    expect([weekKey("2028-02-29"), daysLeft("2028-02-29")]).toEqual(["2028-02-28", 6]);
    expect([eventNumber(day(0)), eventNumber(day(6)), eventNumber(day(7)), eventNumber("2027-12-20")]).toEqual([1, 1, 2, 53]);
  });

  it("does not move with summer time", () => {
    const zone = process.env.TZ;
    for (const tz of ["Europe/Bucharest", "America/New_York", "Pacific/Auckland"]) {
      process.env.TZ = tz;
      expect([weekKey("2027-03-28"), daysLeft("2027-03-28"), weekKey("2027-03-29"), weekKey("2027-10-31")]).toEqual(["2027-03-22", 1, "2027-03-29", "2027-10-25"]);
    }
    process.env.TZ = zone ?? "";
    if (zone === undefined) delete process.env.TZ;
  });
});

describe("the event of a week", () => {
  it("is the same on every day of its week, for everybody", () => {
    for (let w = 0; w < 60; w += 1) {
      const first = eventFor(day(w * 7));
      for (let i = 1; i < 7; i += 1) expect(eventFor(day(w * 7 + i))).toEqual(first);
      const twins = [player(), player({ levels: "3".repeat(47), wins: 90, equipped: { hero: "zip", map: "tower" } })].map((p) => eventDuel(p, day(w * 7), 1));
      expect(twins[1].event).toEqual(twins[0].event);
      expect([twins[1].level.map, twins[1].level.arms, twins[1].level.start]).toEqual([twins[0].level.map, twins[0].level.arms, twins[0].level.start]);
    }
  });

  it("has a new twist and a new reward in the next week, and every pair comes round", () => {
    const pairs = new Set();
    for (let w = 0; w < 80; w += 1) {
      const [now, next] = [eventFor(day(w * 7)), eventFor(day(w * 7 + 7))];
      expect(next.twist.id).not.toBe(now.twist.id);
      expect(next.colour).not.toBe(now.colour);
      expect(next.week).not.toBe(now.week);
      pairs.add(`${now.twist.id}:${now.colour}`);
    }
    expect(pairs.size).toBe(EVENT_TWISTS.length * EVENT_COLOURS.length);
  });

  it("is also there on a phone whose clock is wrong", () => {
    for (const key of ["2020-01-01", "1970-01-01", "2099-12-31"]) {
      const event = eventFor(key);
      expect(EVENT_TWISTS).toContain(event.twist);
      expect(EVENT_COLOURS).toContain(event.colour);
    }
  });

  it("has three duels on three maps, against three heroes, never the player's own", () => {
    for (let w = 0; w < 30; w += 1) {
      const key = day(w * 7);
      const { duels } = eventFor(key);
      expect(duels.length).toBe(EVENT_DUELS);
      expect(new Set(duels.map((d) => d.map)).size).toBe(EVENT_DUELS);
      for (const { id } of ROSTER) {
        const rivals = [1, 2, 3].map((n) => rivalCreatures(eventDuel(player(), key, n).level, id));
        expect(rivals.every((list) => list.length === 1 && list[0] !== id)).toBe(true);
      }
    }
  });

  it("uses weapons and colours the game has, in words a card can hold", () => {
    for (const { label, line, arm } of EVENT_TWISTS) {
      expect(WEAPONS[arm]?.uses, arm).toBeGreaterThan(0);
      expect(["quiet", ...Object.keys({ ...MAP_ARMS, ...LEVEL_ARMS })]).toContain(arm);
      expect(label.length).toBeLessThanOrEqual(13);
      expect(line.length).toBeLessThanOrEqual(20);
    }
    for (const id of EVENT_COLOURS) {
      expect(COLOURS[id]?.name, id).toBeTruthy();
      expect(ROAD.some((s) => s.kind === "palette" && s.id === id)).toBe(false); // nothing else gives it
    }
  });
});

describe("the robot of a duel", () => {
  it("is as strong as those of the island the player is on, one of them, and climbs", () => {
    for (const levels of ["", "333", "3".repeat(12), "3".repeat(35), "3".repeat(99), "3".repeat(480)]) {
      const p = player({ levels });
      const chapter = Math.floor(levels.length / 10);
      const power = [1, 2, 3].map((n) => {
        const { level } = eventDuel(p, day(2), n);
        expect(level.rivals.length).toBe(1);
        expect(level.champion).toBeNull();
        expect(level.chapter).toBe(chapter);
        expect(levelFor(level.n).rivals[0]).toEqual(level.rivals[0]);
        return level.rivals[0].power;
      });
      expect(power).toEqual([...power].sort((a, b) => a - b));
    }
  });

  it("gets weaker with each loss on the duel that comes next, and is itself again after a win", () => {
    let p = player();
    const strong = eventDuel(p, day(1), 1).level;
    p = duel(p, day(1), 1, false).state;
    p = duel(p, day(1), 1, false).state;
    expect(p.event).toEqual({ week: day(0), wins: 0, losses: 2 });
    expect(eventDuel(p, day(1), 1).level.rivals).toEqual(easedLevel(strong.n, 2).rivals);
    p = duel(p, day(1), 1, true).state;
    expect(p.event).toEqual({ week: day(0), wins: 1, losses: 0 });
    expect(p.levelLosses).toBe(0); // the ladder knows nothing of it
  });

  it("starts the duel that comes next when a shut one or none is asked for", () => {
    const p = player({ event: { week: day(0), wins: 1, losses: 0 } });
    expect([undefined, 3, 2, 1, 0, -4, "x"].map((n) => eventDuel(p, day(1), n).duel)).toEqual([2, 2, 2, 1, 2, 1, 2]);
  });
});

describe("what it gives", () => {
  const [event1] = [eventFor(day(0))];
  const colour = `palette:${event1.colour}`;

  it("pays coins for each new win and the colour for all three, once", () => {
    let p = player();
    const pay = 1.25; // of island 2
    const gains = [];
    for (const n of [1, 2, 3]) {
      const { state, summary } = duel(p, day(3), n, true);
      expect(summary.event).toMatchObject({ duel: n, wins: n, first: true, gift: n === 3 ? event1.colour : null });
      expect(summary.unlocked.filter((u) => u.kind === "palette" && u.id === event1.colour).length).toBe(n === 3 ? 1 : 0);
      gains.push(summary.coins.lines.reduce((sum, l) => sum + l.coins, 0));
      p = state;
    }
    expect(gains).toEqual([50, 50, 50]);
    expect(EVENT_COINS.duel * pay).toBe(50);
    expect(p.unlocked.filter((key) => key === colour).length).toBe(1);
    expect(eventWon(eventOf(p, day(0)))).toBe(true);
    expect(isUnlocked(p, "palette", event1.colour)).toBe(true);
    expect(dressWorld(p, "dot", { colour: event1.colour, design: 0, things: [] })).not.toBe(p); // it can be worn
    const again = duel(p, day(3), 3, true);
    expect(again.summary.event).toMatchObject({ first: false, gift: null, big: false, wins: 3 });
    expect(again.summary.unlocked.filter((u) => u.kind === "palette" && u.id === event1.colour)).toEqual([]);
  });

  it("gives big coins in place of a colour the player has already", () => {
    const p = play(player({ unlocked: [colour], event: { week: day(0), wins: 2, losses: 0 } }), day(3), [true]);
    const { summary } = duel(player({ unlocked: [colour], event: { week: day(0), wins: 2, losses: 0 } }), day(3), 3, true);
    expect(summary.event).toMatchObject({ gift: null, big: true });
    expect(summary.coins.lines.find((l) => l.label === "EVENT WON").coins).toBeGreaterThan(100);
    expect(p.unlocked.filter((key) => key === colour).length).toBe(1);
  });

  it("does not count a won duel twice, nor a shut one", () => {
    let p = duel(player(), day(1), 1, true).state;
    p = duel(p, day(1), 1, true).state;
    expect(p.event.wins).toBe(1);
    const { state } = recordMatch(p, { won: true, playerScore: 3, botScore: 0, rounds: [], event: { week: day(0), duel: 3 }, map: "tower" }, day(1));
    expect(state.event.wins).toBe(1);
  });

  it("pays a lost duel too, less than a won one, and moves neither the ladder nor the rank of the robot", () => {
    const p = player({ botRank: 2, bestRank: 2 });
    const lost = duel(p, day(1), 1, false);
    const paid = lost.summary.coins.lines.reduce((sum, l) => sum + l.coins, 0);
    expect(paid).toBeGreaterThan(0);
    expect(paid * 2).toBeLessThanOrEqual(50);
    const twice = duel(duel(lost.state, day(1), 1, false).state, day(1), 1, false).state;
    expect([twice.levels, twice.levelLosses, twice.botRank]).toEqual([p.levels, p.levelLosses, 2]);
    expect(duel(p, day(1), 1, true).state.botRank).toBe(2);
  });

  it("starts the next week at nothing and takes nothing away", () => {
    const p = play(player(), day(5), [true, true]);
    expect(eventOf(p, weekKey(day(6))).wins).toBe(2);
    expect(eventOf(p, weekKey(day(7)))).toEqual({ week: day(7), wins: 0, losses: 0 });
    const next = duel(p, day(7), 1, true).state;
    expect(next.event).toEqual({ week: day(7), wins: 1, losses: 0 });
    expect([next.coins >= p.coins, next.unlocked]).toEqual([true, expect.arrayContaining(p.unlocked)]);
  });

  it("counts a duel that ends after midnight on Sunday for the week it began in", () => {
    const p = player({ event: { week: day(0), wins: 2, losses: 0 } });
    const { state, summary } = duel(p, day(6), 3, true, day(7));
    expect(summary.event.gift).toBe(event1.colour);
    expect(state.unlocked).toContain(colour);
    expect(eventOf(state, day(7)).wins).toBe(0);
  });

  it("opens after the first few matches", () => {
    expect([0, EVENT_FROM - 1, EVENT_FROM, 50].map((matches) => eventOpen({ matches }))).toEqual([false, false, true, true]);
  });

  it("goes on from a save whose event lies ahead: the clock of the phone was wrong once", () => {
    let p = player({ event: { week: day(42), wins: 1, losses: 2 } });
    const seen = [];
    for (const n of [1, 2, 3]) {
      const { state, summary } = duel(p, day(3), n, true);
      seen.push([summary.event.wins, summary.event.first, state.event.week]);
      p = state;
    }
    expect(seen).toEqual([[1, true, day(0)], [2, true, day(0)], [3, true, day(0)]]);
    expect(p.unlocked).toContain(colour);
  });

  it("says in how many days a colour comes back", () => {
    for (let d = 0; d < 63; d += 1) {
      for (const id of EVENT_COLOURS) {
        const days = daysUntil(id, day(d));
        expect(eventFor(day(d + days)).colour).toBe(id);
        if (days) expect(eventFor(day(d + days - 1)).colour).not.toBe(id); // not a day sooner
      }
    }
    expect([EVENT.back(1), EVENT.back(9)]).toEqual(["COMES TOMORROW", "COMES IN 9 DAYS"]);
  });
});

describe("its field in the save", () => {
  it("is empty in an old save, and a broken one is repaired", () => {
    const old = { ...createProgress() };
    delete old.event;
    expect(normalizeProgress(old).event).toEqual({ week: null, wins: 0, losses: 0 });
    const isDay = (key) => typeof key === "string" && /^\d{4}-\d\d-\d\d$/.test(key);
    for (const raw of [null, 7, "x", [], { week: 3 }, { week: "soon", wins: 2 }, { week: "2026-12-23", wins: 2 }, { week: "2026-99-99", wins: 2 }]) expect(cleanEvent(raw, isDay)).toEqual({ week: null, wins: 0, losses: 0 });
    expect(cleanEvent({ week: day(0), wins: 99, losses: -3 }, isDay)).toEqual({ week: day(0), wins: 3, losses: 0 });
    expect(cleanEvent({ week: day(0), wins: "2", losses: NaN, more: 1 }, isDay)).toEqual({ week: day(0), wins: 2, losses: 0 });
  });

  it("stays through a second repair", () => {
    const p = play(player(), day(2), [true, false]);
    expect(normalizeProgress(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });
});

// ---------- the screens ----------
const DONE = { tutorialDone: true, matches: 14, wins: 11, stars: 40, coins: 200, levels: "333323331233" };
const thisWeek = () => weekKey(dayKey());
const ids = (s) => s.controls.map((c) => c.id);

describe("its door on Home", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is not there before three matches, and leads to the island from then on", () => {
    const early = openScreen(new MenuScene(), { state: { ...DONE, matches: EVENT_FROM - 1 } });
    expect(ids(early.s)).not.toContain("event");
    expect(early.texts()).not.toContain("EVENT");
    vi.unstubAllGlobals();
    const { s, texts, tap, travels } = openScreen(new MenuScene(), { state: { ...DONE, matches: EVENT_FROM } });
    expect(texts()).toEqual(expect.arrayContaining(["EVENT", "NEW"]));
    checkTargets(s.controls.map((c) => [c.id, c.touch]));
    tap("event");
    expect(travels.map((t) => [t.name, t.payload, t.kind])).toEqual([["event", undefined, "open"]]);
  });

  it.each([[800, 360], [844, 390], [891, 411]])("stands clear of the bubble with its longest line, of TODAY and of the bar at %ix%i", (width, height) => {
    const { s, texts } = openScreen(new MenuScene(), { state: DONE, width, height });
    s.thing = { ...s.thing, lines: ["NEW", "W".repeat(90)] };
    s.bubbleRects = new Map();
    texts();
    const at = (id) => s.controls.find((c) => c.id === id).touch;
    for (const id of ids(s)) if (id !== "event") expect(gap(at("event"), at(id)), id).toBeGreaterThanOrEqual(HIT.touchGap);
  });

  it("says how far the player is: NEW, 1/3, WON, and NEW again for the next one", () => {
    for (const [event, word] of [[{ week: thisWeek(), wins: 1, losses: 0 }, "1/3"], [{ week: thisWeek(), wins: 3, losses: 0 }, "WON"], [{ week: "2026-01-05", wins: 3, losses: 0 }, "NEW"]]) {
      expect(openScreen(new MenuScene(), { state: { ...DONE, event } }).texts(), word).toContain(word);
      vi.unstubAllGlobals();
    }
  });
});

describe("its island", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const open = (event = {}, more = {}, size = {}) => openScreen(new EventScene(), { state: { ...DONE, event: { week: thisWeek(), wins: 0, losses: 0, ...event }, ...more }, ...size });

  it.each([[800, 360], [844, 390], [891, 411]])("keeps the touch rules at %ix%i", (width, height) => {
    const { s, texts } = open({}, {}, { width, height });
    texts();
    expect(ids(s)).toEqual(["back", "tab:islands", "tab:duel", "stars", "coins", "stop:1", "stop:2", "stop:3", "play"]);
    checkTargets(s.controls.map((c) => [c.id, c.touch]));
    const b = buildEventLayout();
    for (const r of [...b.stops, b.ticket, b.play]) expect(r.y).toBeGreaterThanOrEqual(GRID.bandBottom + HIT.touchGap);
    for (const r of b.stops) {
      expect(r.x).toBeGreaterThanOrEqual(ISLAND.x);
      expect(r.x + r.width).toBeLessThan(b.ticket.x);
      expect(r.y).toBeGreaterThan(CASTLE.top);
    }
    for (const { rect, owner, text } of s.kitLog.filter((e) => e.owner && e.rect)) { // no word leaves its card
      expect(rect.x, text).toBeGreaterThanOrEqual(owner.x - 0.5);
      expect(rect.x + rect.width, text).toBeLessThanOrEqual(owner.x + owner.width + 0.5);
    }
  });

  it("says what is special this week, what it gives and what is left of it, and PLAY starts the next duel", () => {
    const { texts, tap, went } = open();
    const { twist, colour } = eventFor(dayKey());
    const said = texts();
    expect(said).toEqual(expect.arrayContaining(["PARTY ISLE", twist.label, twist.line, "WIN ALL 3", `COLOUR ${itemName("palette", colour)}`, "PLAY", "DUEL 1 OF 3"]));
    expect(said.some((t) => /^(\d DAYS LEFT|LAST DAY)$/.test(t))).toBe(true);
    tap("play");
    expect(went).toEqual([["versus", { event: { duel: 1 } }]]);
  });

  it("shows a shut stop when it is tapped, but PLAY starts the open one; a won one can be played again", () => {
    const { s, texts, tap, went } = open({ wins: 1 });
    expect(texts()).toContain("DUEL 2 OF 3");
    tap("stop:3");
    expect(s.level.map).toBe(eventFor(dayKey()).duels[2].map);
    expect(texts()).toContain("DUEL 2 OF 3");
    tap("play");
    tap("stop:1");
    expect(texts()).toContain("AGAIN \u00b7 +25 COINS");
    tap("play");
    expect(went).toEqual([["versus", { event: { duel: 2 } }], ["versus", { event: { duel: 1 } }]]);
  });

  it("shows coins to who has the colour already, and the next event to who has won this one", () => {
    const { colour } = eventFor(dayKey());
    const owner = open({ wins: 0 }, { unlocked: [`palette:${colour}`] });
    expect(owner.texts()).toEqual(expect.arrayContaining(["WIN ALL 3", "+190 COINS"]));
    vi.unstubAllGlobals();
    const said = open({ wins: 3 }, { unlocked: [`palette:${colour}`] }).texts();
    expect(said).toContain("YOU WON IT");
    expect(said.some((t) => /^NEW ONE (TOMORROW|IN \d DAYS)$/.test(t))).toBe(true);
  });

  it("is shut before three matches: it says so, and PLAY starts what PLAY on Home starts", () => {
    const { texts, tap, went } = open({}, { matches: 1, levels: "3" });
    expect(texts()).toEqual(expect.arrayContaining(["PLAY 2 MORE MATCHES", "LEVEL 2"]));
    tap("play");
    expect(went).toEqual([["versus", { level: 2 }]]);
  });

  it("changes to the new event on Monday while it is open, and a tap then does not start the old one", () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 27, 23, 59) }); // Sunday
    const { s, texts, tap, went } = open({ week: "2026-12-21", wins: 2 });
    expect(texts()).toEqual(expect.arrayContaining(["LAST DAY", "DUEL 3 OF 3", eventFor("2026-12-27").twist.label]));
    vi.setSystemTime(new Date(2026, 11, 28, 0, 1));
    tap("play");
    expect(went).toEqual([]);
    expect(s.event.week).toBe("2026-12-28");
    expect(texts()).toEqual(expect.arrayContaining(["7 DAYS LEFT", "DUEL 1 OF 3", eventFor("2026-12-28").twist.label]));
    tap("play");
    expect(went).toEqual([["versus", { event: { duel: 1 } }]]);
  });

  it("is one of the tabs of the map", () => {
    for (const Scene of [LevelsScene, DuelScene]) {
      const { tap, travels } = openScreen(new Scene(), { state: DONE });
      tap("tab:event");
      expect(travels.map((t) => [t.name, t.kind])).toEqual([["event", "slide"]]);
      vi.unstubAllGlobals();
    }
  });
});

describe("the Result of a duel of the event", () => {
  afterEach(() => vi.unstubAllGlobals());

  function result(wins, won, picked = wins + 1) {
    const week = thisWeek();
    const state = { ...DONE, event: { week, wins, losses: 0 } };
    const p = normalizeProgress({ ...createProgress(), ...state });
    const { event, duel: n, level } = eventDuel(p, dayKey(), picked);
    const score = won ? [3, 1] : [1, 3];
    const r = recordMatch(p, { won, playerScore: score[0], botScore: score[1], rounds: [], event: { week, duel: n }, map: level.map, botHero: "zip", botHeroes: ["zip"] }, dayKey());
    return openScreen(new GameOverScene(), { state: r.state, payload: { progress: r.summary, won, map: level.map, botRank: 0, stats: { p1Kills: score[0], p2Kills: score[1] }, playerLook: "dot", event: { duel: n, label: event.twist.label }, seen: true } });
  }

  it("leads to the next duel after a win, to the same one after a loss, and back to the island", () => {
    for (const [wins, won, word, next] of [[0, true, "NEXT DUEL", 2], [1, false, "TRY AGAIN", 2]]) {
      const { texts, tap, went, s } = result(wins, won);
      expect(texts()).toEqual(expect.arrayContaining([`EVENT ${wins + 1}/3 \u00b7 ${eventFor(dayKey()).twist.label}`, word, `DUEL ${next} OF 3`, "EVENT"]));
      expect(ids(s)).not.toContain("challenge"); // the friend has another event robot
      tap("rematch");
      tap("menu");
      expect(went).toEqual([["versus", { event: { duel: next }, ...(won ? {} : { again: true }) }], ["event", undefined]]);
      vi.unstubAllGlobals();
    }
  });

  it("tries the same duel again after a lost replay of a won one", () => {
    const { texts, tap, went } = result(2, false, 1);
    expect(texts()).toEqual(expect.arrayContaining(["TRY AGAIN", "DUEL 1 OF 3"]));
    tap("rematch");
    expect(went).toEqual([["versus", { event: { duel: 1 }, again: true }]]);
  });

  it("shows the new island first when Monday came while it was open", () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 27, 23, 59) });
    const { tap, went } = result(1, false);
    vi.setSystemTime(new Date(2026, 11, 28, 0, 1));
    tap("rematch");
    vi.useRealTimers();
    expect(went).toEqual([["event", undefined]]);
  });

  it("goes on with the levels once the event is won", () => {
    const { texts, s } = result(2, true);
    expect(isUnlocked(loadProgress(), "palette", eventFor(dayKey()).colour)).toBe(true);
    expect(texts()).not.toContain("NEXT DUEL");
    expect(ids(s)).toContain("play");
    expect(ids(s)).not.toContain("rematch");
  });
});

describe("its colours in the workshop", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("say where they come from while they are locked", () => {
    const { texts } = openScreen(new WorkshopScene(), { state: DONE, payload: { tab: "palette" } });
    expect(texts().filter((t) => t === "EVENT").length).toBe(EVENT_COLOURS.length);
  });
});
