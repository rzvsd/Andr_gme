import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BASIC_GOALS, BOT_RANKS, DAILY_HEROES, FREE, GOALS, PROGRESS_BACKUP_KEY, PROGRESS_STORAGE_KEY, ROAD, STARS, createProgress, dailyFor,
  dailyNumber, dayKey, equip, foundEgg, goalsFor, isFreshProgress, isUnlocked, loadProgress, normalizeProgress, openDay, progressSaved, recordMatch,
  replayTutorial, resetProgress, roadProgress, roadStep, saveProgress, seenTip, shareText, switchGlowUp,
} from "../src/config/progress.js";
import {
  CARDS, CARD_PROPS, FINISHES, RANK_NAMES, ROAD_CARDS, cardDef, cardFinish, cardHints, cardProgress, cardsEarned, makeCards,
} from "../src/hero/lantern/cards.js";
import { ROSTER, kindled } from "../src/hero/roster.js";
import { buildLantern } from "../src/hero/lantern/buildLantern.js";
import { CREATURES } from "../src/hero/lantern/creatures.js";
import { glowUpCard, glowUpCardId, glowUpOfCard, glowUpOpen, wearGlowUp, wearsGlowUp } from "../src/hero/lantern/glowups.js";
import { createMotion } from "../src/hero/lantern/motion.js";
import { createRigState } from "../src/hero/lantern/rigState.js";
import { LockerScene, buildLockerLayout, itemsOf } from "../src/scenes/LockerScene.js";
import { HATS } from "../src/hero/cosmetics.js";
import { RULES as RIG_RULES } from "../src/hero/lantern/rules.js";
import { itemName } from "../src/ui/itemNames.js";
import { DESIGN_BOX, HIT, SPACE } from "../src/theme/tokens.js";
import { load, save } from "../src/utils/storage.js";
import { EGGS, EGG_TOTAL, eggDef, secretCount } from "../src/tower/eggs.js";
import { PLAYER2_CHARACTER_STORAGE_KEY, PLAYER_CHARACTER_STORAGE_KEY } from "../src/theme/playerRoster.js";
import { VERSUS_MATCH_MODE_STORAGE_KEY } from "../src/config/versusMatchMode.js";
import {
  challengeFromHash, challengeLink, challengePage, challengeText, dailyChallenge, decodeChallenge, encodeChallenge, goalLine, verdict, withDailyLink,
} from "../src/config/challenge.js";
import { CHAPTER, KINDS, LEVEL_RULES, easedLevel, isLevel, levelFor, levelForPlayer, levelNews, levelSetup, playPayload, rivalCreatures } from "../src/config/levels.js";
import { FIGHTER, WEAPONS, markedWeapons } from "../src/tower/towerData.js";
import { POWER_MAX, powerParams } from "../src/tower/botRanks.js";
import { getMap, placeArms } from "../src/tower/towerMaps.js";
import { hashString } from "../src/utils/seeded.js";

const DAY = "2026-12-09";
const win = (extra = {}) => ({ won: true, playerScore: 3, botScore: 1, rounds: [true, false, true, true], ...extra });
const loss = (extra = {}) => ({ won: false, playerScore: 1, botScore: 3, rounds: [false, true, false, false], ...extra });

describe("progress", () => {
  it("starts with two free heroes and the tower", () => {
    const s = createProgress();
    expect(FREE.hero).toEqual(["bonkle", "lug"]);
    expect(isUnlocked(s, "hero", "bonkle")).toBe(true);
    expect(isUnlocked(s, "hero", "lug")).toBe(true);
    expect(isUnlocked(s, "hero", "fizz")).toBe(false);
    expect(isUnlocked(s, "map", "tower")).toBe(true);
    expect(isUnlocked(s, "map", "spire")).toBe(false);
  });

  it("gives stars for every match, more for a win and a flawless win", () => {
    const s0 = openDay(createProgress(), DAY);
    s0.goals.ids = []; // no goals, to count match stars only
    const a = recordMatch(s0, loss(), DAY).summary.earned;
    const b = recordMatch(s0, win(), DAY).summary.earned;
    const c = recordMatch(s0, win({ botScore: 0, rounds: [true, true, true] }), DAY).summary.earned;
    expect(a).toBe(STARS.loss);
    expect(b).toBe(STARS.win);
    expect(c).toBe(STARS.win + STARS.flawless);
  });

  it("moves the bot rank up on a win and down after two losses in a row", () => {
    let s = createProgress();
    s = recordMatch(s, win(), DAY).state;
    s = recordMatch(s, win(), DAY).state;
    expect(s.botRank).toBe(2);
    s = recordMatch(s, loss(), DAY).state;
    expect(s.botRank).toBe(2);
    s = recordMatch(s, loss(), DAY).state;
    expect(s.botRank).toBe(1);
    for (let i = 0; i < 20; i += 1) s = recordMatch(s, win(), DAY).state;
    expect(s.botRank).toBe(BOT_RANKS.length - 1);
    expect(s.bestStreak).toBe(20);
  });

  it("unlocks road steps in order and never twice", () => {
    let s = createProgress();
    const seen = [];
    for (let i = 0; i < 120; i += 1) {
      const r = recordMatch(s, win(), DAY);
      s = r.state;
      seen.push(...r.summary.unlocked.map((u) => `${u.kind}:${u.id}`));
    }
    const onRoad = (list) => list.filter((k) => !k.startsWith("hero:"));
    expect(onRoad(seen)).toEqual(onRoad(ROAD.map((u) => `${u.kind}:${u.id}`)));
    expect(new Set(seen).size).toBe(seen.length);
    expect(seen).toContain("hero:taper");
    expect(isUnlocked(s, "hero", "taper")).toBe(true);
  });

  it("reports road progress to the next step", () => {
    expect(roadProgress(0)).toMatchObject({ from: 0, to: ROAD[0].stars, fraction: 0 });
    expect(roadProgress(ROAD[0].stars).next).toBe(ROAD[1]);
    expect(roadProgress(10_000).done).toBe(true);
  });

  it("never names a creature that cannot be drawn yet as the next step", () => {
    for (let stars = 0; stars <= 240; stars += 1) {
      const { next, fraction } = roadProgress(stars);
      if (next?.kind === "hero") expect(ROSTER.find((c) => c.id === next.id).ready, `${stars} stars: ${next.id}`).toBe(true);
      expect(fraction, `${stars} stars`).toBeGreaterThanOrEqual(0);
      expect(fraction, `${stars} stars`).toBeLessThanOrEqual(1);
    }
  });

  it("counts days played without ever resetting them", () => {
    let s = createProgress();
    s = recordMatch(s, loss(), "2026-12-01").state;
    s = recordMatch(s, loss(), "2026-12-01").state;
    s = recordMatch(s, loss(), "2026-12-20").state;
    expect(s.days).toEqual(["2026-12-01", "2026-12-20"]);
    expect(s.dayCount).toBe(2);
  });

  it("keeps counting days past the stored history", () => {
    let s = normalizeProgress({ days: Array.from({ length: 400 }, (_, i) => `d${i}`) });
    expect(s.dayCount).toBe(400);
    s = recordMatch(s, loss(), DAY).state;
    s = normalizeProgress(JSON.parse(JSON.stringify(s)));
    expect(s.dayCount).toBe(401);
    expect(s.days.length).toBe(400);
  });

  it("does not let yesterday's Daily Duel use up today's try", () => {
    const s = openDay(createProgress(), "2026-12-10");
    const r = recordMatch(s, win({ daily: true, dailyDay: "2026-12-09" }), "2026-12-10");
    expect(r.summary.dailyCounted).toBe(false);
    expect(r.state.daily.played).toBe(false);
  });

  it("picks three different goals per day, the same on every phone", () => {
    const g = goalsFor(DAY);
    expect(new Set(g).size).toBe(3);
    expect(goalsFor(DAY)).toEqual(g);
    g.forEach((id) => expect(GOALS[id]).toBeDefined());
  });

  it("completes a goal once and pays its stars", () => {
    let s = openDay(createProgress(), DAY);
    s.goals.ids = ["play3", "win2", "locker"];
    s = recordMatch(s, loss({ lockers: 1 }), DAY).state;
    expect(s.goals.done).toEqual(["locker"]);
    s = recordMatch(s, win(), DAY).state;
    const r = recordMatch(s, win(), DAY);
    expect(r.summary.goalsDone.sort()).toEqual(["play3", "win2"]);
    expect(r.summary.earned).toBe(STARS.win + 2 * STARS.goal);
    expect(recordMatch(r.state, win(), DAY).summary.goalsDone).toEqual([]);
  });

  it("gives a new set of goals the next day without any loss", () => {
    let s = openDay(createProgress(), DAY);
    s = recordMatch(s, win(), DAY).state;
    const stars = s.stars;
    s = openDay(s, "2026-12-10");
    expect(s.goals.day).toBe("2026-12-10");
    expect(s.stars).toBe(stars);
  });

  it("makes the same Daily Duel for a date and counts only the first try", () => {
    expect(dailyFor(DAY)).toEqual(dailyFor(DAY));
    expect(dailyNumber("2026-12-01")).toBe(1);
    expect(dailyNumber(DAY)).toBe(9);
    let s = openDay(createProgress(), DAY);
    const first = recordMatch(s, win({ daily: true }), DAY);
    expect(first.summary.dailyCounted).toBe(true);
    // The summary carries the counted Daily, so Result can share it even when the save is refused.
    expect(shareText({ daily: first.summary.dailyResult }, dailyFor(first.summary.dailyDay))).toBe(shareText(first.state));
    const second = recordMatch(first.state, loss({ daily: true }), DAY);
    expect(second.summary.dailyCounted).toBe(false);
    expect(second.summary.dailyResult).toBe(null);
    expect(second.state.daily.won).toBe(true);
    // A daily never moves the bot rank.
    expect(second.state.botRank).toBe(0);
  });

  it("writes a share card with no personal data", () => {
    const s = recordMatch(openDay(createProgress(), DAY), win({ daily: true }), DAY).state;
    const text = shareText(s);
    expect(text).toContain("Daily #9");
    expect(text).toContain("WON 3-1");
    // The map by the name the screens show (DEPOT), never its id (warehouse).
    const depot = { ...dailyFor(DAY), map: "warehouse" };
    expect(shareText(s, depot)).toContain("· DEPOT ·");
    expect(shareText(s, depot)).not.toContain("WAREHOUSE");
    expect(text.split("\n")[2]).toBe("🟥🟦🟥🟥");
  });

  it("equips only unlocked items", () => {
    const s = createProgress();
    expect(equip(s, "hero", "fizz").equipped.hero).toBe("bonkle");
    expect(equip(s, "hero", "lug").equipped.hero).toBe("lug");
  });

  it("repairs a broken save", () => {
    expect(normalizeProgress("junk").stars).toBe(0);
    expect(normalizeProgress({ stars: 5, equipped: { hero: "lug" } }).equipped.map).toBe("tower");
  });

  it("formats local day keys", () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("start over and replay (DESIGN-DIRECTION.md 5.2, 5.3)", () => {
  const PREFIX = "bullet-dodge-arena:";
  let saved;
  beforeEach(() => {
    saved = globalThis.localStorage;
    const store = new Map();
    globalThis.localStorage = {
      setItem: (k, v) => store.set(String(k), String(v)),
      getItem: (k) => (store.has(String(k)) ? store.get(String(k)) : null),
      removeItem: (k) => store.delete(String(k)),
      clear: () => {
        throw new Error("resetProgress must never clear all storage");
      },
      keys: () => [...store.keys()],
    };
  });
  afterEach(() => {
    globalThis.localStorage = saved;
  });

  it("knows a fresh save", () => {
    expect(isFreshProgress(createProgress())).toBe(true);
    expect(isFreshProgress({ ...createProgress(), stars: 1 })).toBe(false);
    expect(isFreshProgress({ ...createProgress(), matches: 1 })).toBe(false);
    expect(isFreshProgress({ ...createProgress(), unlocked: ["hat:beanie"] })).toBe(false);
    expect(isFreshProgress({ ...createProgress(), tutorialDone: true })).toBe(false);
  });

  it("removes exactly the four game keys and keeps settings byte for byte", () => {
    const settings = JSON.stringify({ soundEnabled: false, musicEnabled: true, reduceFlashing: null, vibration: false });
    localStorage.setItem(`${PREFIX}settings`, settings);
    localStorage.setItem(`${PREFIX}other`, "1");
    saveProgress(recordMatch(createProgress(), win(), DAY).state);
    for (const key of [PLAYER_CHARACTER_STORAGE_KEY, PLAYER2_CHARACTER_STORAGE_KEY, VERSUS_MATCH_MODE_STORAGE_KEY]) {
      localStorage.setItem(`${PREFIX}${key}`, JSON.stringify("x"));
    }
    resetProgress();
    for (const key of [PROGRESS_STORAGE_KEY, PLAYER_CHARACTER_STORAGE_KEY, PLAYER2_CHARACTER_STORAGE_KEY, VERSUS_MATCH_MODE_STORAGE_KEY]) {
      expect(localStorage.getItem(`${PREFIX}${key}`)).toBeNull();
    }
    expect(localStorage.getItem(`${PREFIX}settings`)).toBe(settings);
    expect(localStorage.getItem(`${PREFIX}other`)).toBe("1");
    const fresh = loadProgress();
    expect(isFreshProgress(fresh)).toBe(true);
    expect(fresh.dayCount).toBe(0);
  });

  it("replays the tutorial without touching anything else", () => {
    const played = saveProgress(recordMatch(createProgress(), win(), DAY).state);
    expect(played.tutorialDone).toBe(true);
    expect(replayTutorial()).toBe(true);
    expect(loadProgress()).toEqual({ ...played, tutorialDone: false });
    // A Daily is not the tutorial: it leaves the replay pending.
    expect(recordMatch(loadProgress(), win({ daily: true }), DAY).state.tutorialDone).toBe(false);
    // The next match counts as a normal duel and ends the tutorial again.
    expect(recordMatch(loadProgress(), win(), DAY).state.tutorialDone).toBe(true);
  });

  it("never moves the bot rank in a replayed tutorial (it always plays ROOKIE)", () => {
    const hunter = { ...recordMatch(createProgress(), win(), DAY).state, botRank: 2, lossRun: 1, tutorialDone: false };
    const up = recordMatch(hunter, win(), DAY);
    expect(up.state.botRank).toBe(2);
    expect(up.summary.rankTo).toBe(up.summary.rankFrom);
    expect(up.state.tutorialDone).toBe(true);
    const down = recordMatch(hunter, loss(), DAY);
    expect(down.state.botRank).toBe(2);
    expect(down.state.lossRun).toBe(1);
    // The first duel ever is the tutorial too, and it still counts for the rank.
    expect(recordMatch(createProgress(), win(), DAY).state.botRank).toBe(1);
  });

  it("reports a reset that storage refused", () => {
    saveProgress(recordMatch(createProgress(), win(), DAY).state);
    expect(resetProgress()).toBe(true);
    saveProgress(recordMatch(createProgress(), win(), DAY).state);
    localStorage.removeItem = () => {
      throw new Error("refused");
    };
    expect(resetProgress()).toBe(false);
    expect(loadProgress().stars).toBeGreaterThan(0);
  });

  it("reports a refused save on REPLAY TUTORIAL and on a match (progressSaved)", () => {
    saveProgress(recordMatch(createProgress(), win(), DAY).state);
    expect(progressSaved()).toBe(true);
    const setItem = localStorage.setItem;
    localStorage.setItem = () => {
      throw new Error("refused");
    };
    expect(replayTutorial()).toBe(false);
    expect(loadProgress().tutorialDone).toBe(true);
    saveProgress(recordMatch(loadProgress(), win(), DAY).state);
    expect(progressSaved()).toBe(false);
    localStorage.setItem = setItem;
    saveProgress(loadProgress());
    expect(progressSaved()).toBe(true);
  });

  it("keeps the stars when storage refuses only a later key (progress goes last)", () => {
    saveProgress(recordMatch(createProgress(), win(), DAY).state);
    const removeItem = localStorage.removeItem.bind(localStorage);
    localStorage.removeItem = (k) => {
      if (k.endsWith(PLAYER2_CHARACTER_STORAGE_KEY)) throw new Error("refused");
      return removeItem(k);
    };
    expect(resetProgress()).toBe(false);
    expect(loadProgress().stars).toBeGreaterThan(0);
  });

  it("gives only the basic goals before the first duel", () => {
    expect(BASIC_GOALS.map((id) => GOALS[id].label)).toEqual(["PLAY 3 DUELS", "WIN 2 DUELS", "PLAY THE DAILY DUEL"]);
    expect(openDay(createProgress(), DAY).goals.ids).toEqual([...BASIC_GOALS]);
    expect(recordMatch(createProgress(), win(), DAY).state.goals.ids).toEqual([...BASIC_GOALS]);
    expect(openDay({ ...createProgress(), tutorialDone: true }, DAY).goals.ids).toEqual(goalsFor(DAY));
    expect(GOALS.clean.label).toBe("WIN A ROUND, NO HITS");
  });
});

import { backAction } from "../src/platform/back.js";
describe("android back", () => {
  it("pauses a match, leaves sub screens for Home, and minimizes on Home", () => {
    expect(backAction("versus")).toBe("pause");
    expect(backAction("locker")).toBe("menu");
    expect(backAction("game_over")).toBe("menu");
    expect(backAction("menu")).toBe("minimize");
    expect(backAction("book")).toBe("book");
  });
});

describe("secrets and tips in progress", () => {
  it("adds empty lists to an old save and repairs garbage", () => {
    expect(normalizeProgress({ stars: 3 }).eggs).toEqual([]);
    expect(normalizeProgress({ stars: 3 }).seenTips).toEqual([]);
    expect(normalizeProgress({ eggs: "tower.mug", seenTips: { a: 1 } })).toMatchObject({ eggs: [], seenTips: [] });
    expect(normalizeProgress({ eggs: [1, null, "tower.mug", "tower.mug", {}] }).eggs).toEqual(["tower.mug"]);
    expect(normalizeProgress({ eggs: ["tower.mug", "spire.clock"] }).eggs).toEqual(["tower.mug", "spire.clock"]);
  });

  it("saves a secret once: the second find gives the same state", () => {
    const s0 = createProgress();
    const s1 = foundEgg(s0, "depot.chicken");
    expect(s0.eggs).toEqual([]);
    expect(s1.eggs).toEqual(["depot.chicken"]);
    const s2 = foundEgg(s1, "depot.chicken");
    expect(s2).toBe(s1);
    expect(s2).toEqual(s1);
  });

  it("saves a tip once", () => {
    const s1 = seenTip(createProgress(), "tip.tower");
    expect(s1.seenTips).toEqual(["tip.tower"]);
    expect(seenTip(s1, "tip.tower")).toBe(s1);
  });

  it("has two secrets per map with the saved ids and short lines", () => {
    expect(Object.keys(EGGS).sort()).toEqual(["spire", "tower", "warehouse"]);
    const ids = Object.values(EGGS).flat().map((e) => e.id);
    expect(ids).toEqual(["tower.mug", "tower.chair", "depot.forklift", "depot.chicken", "spire.cuckoo", "spire.clock"]);
    for (const list of Object.values(EGGS)) expect(list).toHaveLength(EGG_TOTAL);
    for (const e of Object.values(EGGS).flat()) {
      expect(e.line).toBe(e.line.toUpperCase());
      expect(e.line.length).toBeLessThanOrEqual(22);
      expect(e.line).not.toMatch(/[!—]/);
      expect(eggDef(e.id)).toBe(e);
    }
    expect(eggDef("tower.plant")).toBeNull();
  });

  it("counts the saved secrets of one map for the SECRET n/2 line", () => {
    let s = createProgress();
    expect(secretCount(s.eggs, "warehouse")).toBe(0);
    s = foundEgg(s, "depot.chicken");
    s = foundEgg(s, "tower.mug");
    expect(secretCount(s.eggs, "warehouse")).toBe(1);
    expect(secretCount(s.eggs, "tower")).toBe(1);
    expect(secretCount(s.eggs, "spire")).toBe(0);
    s = foundEgg(foundEgg(s, "depot.chicken"), "depot.forklift");
    expect(secretCount(s.eggs, "warehouse")).toBe(2);
    expect(secretCount(normalizeProgress(JSON.parse(JSON.stringify(s))).eggs, "warehouse")).toBe(2);
    expect(secretCount(["depot.crane", "depot.forklift", "depot.forklift"], "warehouse")).toBe(1);
    expect(secretCount(undefined, "tower")).toBe(0);
    expect(secretCount(s.eggs, "moon")).toBe(0);
  });

  it("saves all six secrets and none twice, in any order", () => {
    const ids = Object.values(EGGS).flat().map((e) => e.id).reverse();
    let s = createProgress();
    for (const id of [...ids, ...ids]) s = foundEgg(s, id);
    expect(s.eggs).toHaveLength(6);
    expect(new Set(s.eggs).size).toBe(6);
    for (const map of Object.keys(EGGS)) expect(secretCount(s.eggs, map)).toBe(EGG_TOTAL);
  });

  it("keeps secrets and tips through a match result", () => {
    let s = foundEgg(createProgress(), "tower.mug");
    s = seenTip(s, "tip.tower");
    const r = recordMatch(s, win(), DAY);
    expect(r.state.eggs).toEqual(["tower.mug"]);
    expect(r.state.seenTips).toEqual(["tip.tower"]);
    expect(r.summary.earned).toBeGreaterThan(0);
  });
});

// Save version 2 (DDC 8.4). A v1 save as the released game writes it.
const V1 = Object.freeze({
  version: 1, stars: 70, matches: 30, wins: 14, streak: 1, bestStreak: 4, botRank: 3, lossRun: 0,
  days: ["2026-12-10", "2026-12-11"], dayCount: 2,
  unlocked: ["hat:beanie", "palette:mint", "map:warehouse", "hero:ninja", "hat:headband", "palette:coral", "map:spire", "hero:vector"],
  equipped: { hero: "ninja", hat: "beanie", palette: "coral", map: "spire" },
  goals: { day: "2026-12-11", ids: ["play3", "win2", "locker"], counts: { play3: 1 }, done: [] },
  daily: { day: "2026-12-11", played: true, won: true, score: [3, 1], rounds: [true, false, true, true] },
  tutorialDone: true, seen: ["hat:beanie", "hero:ninja"], eggs: ["tower.mug"], seenTips: ["map.tower"],
});
const copy = (o) => JSON.parse(JSON.stringify(o));

describe("save version 2", () => {
  beforeEach(() => {
    const store = new Map();
    globalThis.localStorage = {
      setItem: (k, v) => store.set(String(k), String(v)),
      getItem: (k) => store.get(String(k)) ?? null,
      removeItem: (k) => store.delete(String(k)),
    };
  });

  it("turns a v1 save into v2 and loses nothing", () => {
    save(PROGRESS_STORAGE_KEY, V1);
    const s = loadProgress();
    expect(s.version).toBe(2);
    expect(s.unlocked.slice(0, 8)).toEqual(["hat:beanie", "palette:mint", "map:warehouse", "hero:fizz", "hat:headband", "palette:coral", "map:spire", "hero:taper"]);
    expect(s.unlocked.slice(8)).toEqual(["hat:tophat", "palette:sky"]); // 70 stars pass these steps of the new road
    expect(s.seen).toEqual(["hat:beanie", "hero:fizz"]);
    expect(s.equipped).toEqual({ hero: "fizz", hat: "beanie", palette: "coral", map: "spire" });
    for (const key of ["stars", "matches", "wins", "streak", "bestStreak", "botRank", "lossRun", "days", "dayCount", "goals", "daily", "tutorialDone", "eggs", "seenTips"]) {
      expect(s[key], key).toEqual(V1[key]);
    }
    expect(s).toMatchObject({ heroWins: {}, newCards: [], cardDates: {}, mapMatches: {}, dailyPlays: 0, dailyWins: 0, bestRank: 3, flawless: 0, goalsDone: 0, glowUps: [], met: [] });
    for (const id of ["bonkle", "lug", "fizz", "taper"]) expect(isUnlocked(s, "hero", id), id).toBe(true);
  });

  it.each([["pudd", "bonkle"], ["chonk", "lug"], ["ninja", "fizz"], ["vector", "taper"], ["original", "bonkle"]])("maps hero %s to %s", (old, id) => {
    const s = normalizeProgress({ unlocked: [`hero:${old}`], seen: [`hero:${old}`], equipped: { hero: old }, heroWins: { [old]: 2 }, met: [old], glowUps: [old] });
    expect(s).toMatchObject({ unlocked: [`hero:${id}`], seen: [`hero:${id}`], equipped: { hero: id }, heroWins: { [id]: 2 }, met: [id], glowUps: [id] });
    expect(isUnlocked(s, "hero", old)).toBe(true);
    expect(equip(s, "hero", old).equipped.hero).toBe(id);
  });

  it("keeps an owned creature whose rule is not met", () => {
    const s = normalizeProgress({ unlocked: ["hero:vector", "palette:coral"], stars: 0 });
    expect(isUnlocked(s, "hero", "taper")).toBe(true);
    expect(isUnlocked(s, "palette", "coral")).toBe(true);
  });

  it("gives a v1 save at once what it has earned by the new rules, so a Locker visit marks it seen", () => {
    const s = normalizeProgress({ version: 1, stars: 45, wins: 10, unlocked: ["hat:beanie", "palette:mint", "map:warehouse"] });
    expect(s.unlocked).toEqual(["hat:beanie", "palette:mint", "map:warehouse", "hat:tophat", "hat:headband", "hero:taper", "hero:fizz"]);
    expect(recordMatch(s, loss(), DAY).summary.unlocked).toEqual([]);
  });

  it("gives the same save when it loads a second time", () => {
    const once = normalizeProgress(copy(V1));
    expect(normalizeProgress(copy(once))).toEqual(once);
  });

  it("cleans a v2 save that an older build wrote old ids into", () => {
    const s = copy(normalizeProgress(copy(V1)));
    s.unlocked.push("hero:ninja", "hero:vector");
    s.seen.push("hero:vector");
    s.equipped.hero = "chonk";
    s.heroWins = { lug: 2, chonk: 1 };
    save(PROGRESS_STORAGE_KEY, s);
    const clean = loadProgress();
    expect(clean.unlocked).toEqual(normalizeProgress(copy(V1)).unlocked);
    expect(clean.seen).toEqual(["hat:beanie", "hero:fizz", "hero:taper"]);
    expect(clean.equipped.hero).toBe("lug");
    expect(clean.heroWins).toEqual({ lug: 3 });
    saveProgress(clean);
    expect(loadProgress()).toEqual(clean);
  });

  it("copies the v1 save to the backup once, before the first v2 write", () => {
    save(PROGRESS_STORAGE_KEY, V1);
    const s = loadProgress();
    expect(load(PROGRESS_BACKUP_KEY)).toBeNull(); // loading writes nothing
    saveProgress(s);
    expect(PROGRESS_BACKUP_KEY).toBe("progress_v1_backup");
    expect(load(PROGRESS_BACKUP_KEY)).toEqual(V1);
    expect(load(PROGRESS_STORAGE_KEY).version).toBe(2);
    saveProgress({ ...s, stars: 99 });
    save(PROGRESS_STORAGE_KEY, { ...V1, stars: 1 }); // another v1 save must not replace the first backup
    saveProgress(loadProgress());
    expect(load(PROGRESS_BACKUP_KEY)).toEqual(V1);
  });

  it("keeps the v1 save when the backup cannot be written, and tries again at the next save", () => {
    save(PROGRESS_STORAGE_KEY, V1);
    const write = localStorage.setItem;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    localStorage.setItem = (k, v) => {
      if (k.endsWith(PROGRESS_BACKUP_KEY)) throw new Error("full");
      write(k, v);
    };
    const s = { ...loadProgress(), stars: 99 };
    expect(saveProgress(s)).toBe(s);
    expect(load(PROGRESS_STORAGE_KEY)).toEqual(V1);
    localStorage.setItem = write;
    warn.mockRestore();
    saveProgress(s);
    expect(load(PROGRESS_BACKUP_KEY)).toEqual(V1);
    expect(load(PROGRESS_STORAGE_KEY)).toMatchObject({ version: 2, stars: 99 });
  });

  it("writes no backup for a new player", () => {
    saveProgress(loadProgress());
    saveProgress(loadProgress());
    expect(load(PROGRESS_BACKUP_KEY)).toBeNull();
  });

  it("falls back on garbage and can still record a match", () => {
    for (const raw of ["junk", 7, true, []]) expect(normalizeProgress(raw)).toEqual(createProgress());
    const s = normalizeProgress({
      stars: "x", wins: null, botRank: 99, bestRank: -4, unlocked: { a: 1 }, seen: [1, null], equipped: "junk", goals: 3, daily: "no",
      heroWins: ["a"], cards: "c", newCards: 3, cardDates: { a: 7, b: null, c: "x" }, mapMatches: [1], dailyPlays: {}, dailyWins: "many", flawless: -1, goalsDone: [], glowUps: 1, met: [{}, "poff", "poff"],
    });
    expect(s).toEqual({
      ...createProgress(), botRank: BOT_RANKS.length - 1, bestRank: BOT_RANKS.length - 1, met: ["poff"],
      cards: [...createProgress().cards, ...[2, 3, 4, 5, 6].map((n) => `moment.rank${n}`)],
    });
    expect(normalizeProgress({ equipped: { hero: "constructor" } }).equipped.hero).toBe("bonkle");
    expect(normalizeProgress({ version: 2, equipped: { hero: "glint" } }).equipped.hero).toBe("bonkle"); // not earned yet
    expect(normalizeProgress({ heroWins: { lug: "two", fizz: 0, taper: 4 } }).heroWins).toEqual({ taper: 4 });
    expect(recordMatch(s, win(), DAY).state).toMatchObject({ wins: 1, heroWins: { bonkle: 1 } });
    expect(kindled(normalizeProgress({ heroWins: { junk: 1, foo: 2, bar: 3 } }))).not.toContain("glint");
    localStorage.setItem("bullet-dodge-arena:progress_v1", "{broken");
    expect(loadProgress()).toEqual(createProgress());
  });
});

describe("creature counters", () => {
  it("counts wins per creature, flawless wins and the best rank", () => {
    let s = createProgress();
    s = recordMatch(s, win(), DAY).state;
    s = recordMatch(s, loss(), DAY).state;
    s = recordMatch(equip(s, "hero", "lug"), win({ botScore: 0, rounds: [true, true, true] }), DAY).state;
    expect(s.heroWins).toEqual({ bonkle: 1, lug: 1 });
    expect(s.flawless).toBe(1);
    expect(s.bestRank).toBe(2);
    for (let i = 0; i < 4; i += 1) s = recordMatch(s, loss({ botScore: 0 }), DAY).state;
    expect(s).toMatchObject({ botRank: 0, bestRank: 2, flawless: 1 });
  });

  it("counts a Daily Duel once a day, and its win", () => {
    let s = createProgress();
    s = recordMatch(s, win({ daily: true }), DAY).state;
    s = recordMatch(s, win({ daily: true }), DAY).state;
    s = recordMatch(s, loss({ daily: true }), "2026-12-10").state;
    s = recordMatch(s, win({ daily: true, dailyDay: "2026-12-10" }), "2026-12-11").state;
    expect(s).toMatchObject({ dailyPlays: 2, dailyWins: 1 });
  });

  it("adds up the goals done over days", () => {
    let s = openDay(createProgress(), DAY);
    s.goals.ids = ["locker", "flare", "play3"];
    s = recordMatch(s, loss({ lockers: 1, flares: 1 }), DAY).state;
    expect(s.goalsDone).toBe(2);
    s = openDay(s, "2026-12-10");
    s.goals.ids = ["locker", "win2", "play3"];
    expect(recordMatch(s, loss({ lockers: 1 }), "2026-12-10").state.goalsDone).toBe(3);
  });

  it("remembers each creature the player met, once", () => {
    let s = recordMatch(createProgress(), loss({ botHero: "fizz" }), DAY).state;
    s = recordMatch(s, win({ botHero: "fizz" }), DAY).state;
    s = recordMatch(s, win({ botHero: "vector" }), DAY).state;
    s = recordMatch(s, win(), DAY).state;
    expect(s.met).toEqual(["fizz", "taper"]);
  });

  it("equips an earned creature only when it can be drawn", () => {
    const s = normalizeProgress({ version: 2, stars: 500, wins: 9, dailyWins: 9, heroWins: { bonkle: 1, lug: 1, fizz: 1 }, eggs: ["depot.chicken"] });
    expect(kindled(s)).toHaveLength(ROSTER.length);
    for (const c of ROSTER) {
      expect(isUnlocked(s, "hero", c.id), c.id).toBe(c.ready);
      expect(equip(s, "hero", c.id).equipped.hero, c.id).toBe(c.ready ? c.id : "bonkle");
    }
  });

  it("shows a kindled creature once in the match summary", () => {
    const first = recordMatch(createProgress(), win(), DAY);
    expect(first.summary.unlocked).toContainEqual({ kind: "hero", id: "fizz" });
    expect(first.state.unlocked).toContain("hero:fizz");
    expect(recordMatch(first.state, win(), DAY).summary.unlocked.map((u) => u.id)).not.toContain("fizz");
  });
});

describe("creatures on the road and in the Daily Duel", () => {
  it("has the two road creatures at 40 and 80 stars and keeps every other item", () => {
    expect(ROAD.filter((u) => u.kind === "hero")).toEqual([{ stars: 40, kind: "hero", id: "taper" }, { stars: 80, kind: "hero", id: "dottle" }]);
    expect(ROAD.find((u) => u.stars === 22).kind).toBe("hat");
    expect(ROAD.find((u) => u.stars === 65).kind).toBe("palette");
    const stars = ROAD.map((u) => u.stars);
    expect(stars).toEqual([4, 9, 15, 22, 30, 40, 52, 65, 80, 96, 114, 134, 156, 180, 210, 240]);
    const ids = (kind) => ROAD.filter((u) => u.kind === kind).map((u) => u.id).sort();
    expect(ids("map")).toEqual(["spire", "warehouse"]);
    expect(ids("hat")).toEqual(["beanie", "bucket", "crown", "fez", "headband", "tophat"]);
    expect(ids("palette")).toEqual(["bone", "coral", "lavender", "lemon", "mint", "sky"]);
  });

  it("finds the road step of a creature by its old id too", () => {
    expect(roadStep({ kind: "hero", id: "vector" })).toMatchObject({ stars: 40, id: "taper" });
    expect(roadStep({ kind: "hero", id: "taper" })).toMatchObject({ stars: 40, id: "taper" });
    expect(roadStep({ kind: "map", id: "spire" }).stars).toBe(52);
    expect(roadStep({ kind: "hero", id: "ninja" })).toBeNull(); // Fizz comes with the first win, not from the road
  });

  it("keeps the bot of every past Daily Duel at its index", () => {
    // Indexes into DAILY_HEROES for 2026-12-01 and the 39 days after it, read from the v1 code.
    const V1_INDEXES = "1221213321211030102131030002010033130300";
    const day = (i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10);
    expect([...V1_INDEXES].map((_, i) => DAILY_HEROES.indexOf(dailyFor(day(i)).botHero)).join("")).toBe(V1_INDEXES);
    expect(dailyFor("2026-12-01")).toEqual({ day: "2026-12-01", number: 1, map: "warehouse", botHero: "lug", rank: 3, twist: "boomer" });
    expect(DAILY_HEROES).toEqual(["bonkle", "lug", "fizz", "taper"]);
    for (const id of DAILY_HEROES) expect(ROSTER.map((c) => c.id)).toContain(id);
  });
});

// The pace target of DDC 7.4, played through recordMatch. One session is 10 minutes (4 matches). Each day:
// matches as "W" or "L" with a creature, "D" = a Daily Duel win, "d" = a Daily Duel loss. Each match also has one
// locker, one pickup knockout and one clean round, so the daily goals move as they do in real play.
describe("pace of new creatures and cards (DDC 7.4)", () => {
  it("gives a new creature at 10 minutes and on day 1, 2, 3, 5 and 7, and a new card in each of the first 5 sessions", () => {
    const DAYS = [
      [["bonkle", "WLWL"], ["lug", "WLWL"], ["bonkle", "WLWL"], ["lug", "WLWL"], ["bonkle", "WLWL"]],
      [["fizz", "DWLLWL"]],
      [["taper", "dWLWLL"]],
      [["bonkle", "DLL"]],
      [["lug", "DLL"]],
      [["glint", "dWL"]],
      [["dottle", "dWL"]],
    ];
    let s = createProgress();
    const owned = () => kindled(s);
    const news = {};
    const stars = [];
    const cardsPerSession = [];
    const given = []; // every card a match result or a secret gave, in order
    const play = (day, hero, code) => {
      const daily = "Dd".includes(code);
      const extra = { daily, lockers: 1, pickupKos: 1, cleanRounds: 1 };
      const result = "DW".includes(code) ? win(extra) : loss(extra);
      const r = recordMatch({ ...s, equipped: { ...s.equipped, hero } }, result, day);
      s = r.state;
      given.push(...r.summary.cards);
    };
    DAYS.forEach((sessions, d) => {
      const day = `2027-01-0${d + 1}`;
      sessions.forEach(([hero, codes], n) => {
        const before = owned();
        const cardsBefore = given.length;
        expect(before, `day ${d + 1} plays ${hero}`).toContain(hero);
        for (const code of codes) play(day, hero, code);
        cardsPerSession.push(given.length - cardsBefore);
        if (d === 6) {
          s = foundEgg(s, "depot.chicken", day);
          given.push(...s.newCards);
        }
        const fresh = owned().filter((id) => !before.includes(id));
        if (fresh.length) news[`day ${d + 1} session ${n + 1}`] = fresh;
        if (d === 0 && n === 0) stars.push(s.stars);
      });
      stars.push(s.stars);
    });
    // The star model: about 10 in the first 10 minutes, about 45 on day 1, about 130 by day 7.
    const near = (got, want) => expect(Math.abs(got - want) / want, `${got} stars, model ${want}`).toBeLessThanOrEqual(0.2);
    near(stars[0], 10);
    near(stars[1], 45);
    near(stars[7], 130);
    expect(Object.values(news).flat().sort()).toEqual(["dottle", "fizz", "glint", "poff", "taper", "tuft"]);
    expect(news["day 1 session 1"]).toEqual(["fizz"]);
    const days = Object.keys(news).map((k) => Number(k[4]));
    expect(days).toEqual([1, 1, 2, 3, 5, 7]);
    expect(owned()).toHaveLength(8);
    expect(cardsPerSession).toHaveLength(11);
    cardsPerSession.slice(0, 5).forEach((n, i) => expect(n, `new cards in session ${i + 1}`).toBeGreaterThanOrEqual(1));
    expect(new Set(given).size).toBe(given.length);
    expect(["creature.bonkle", "creature.lug", ...given]).toEqual(s.cards);
  });
});

describe("lantern cards (DDC 7.7)", () => {
  const ids = (kind) => CARDS.filter((c) => c.kind === kind).map((c) => c.id);
  const fresh = (extra) => ({ ...createProgress(), ...extra });

  it("has the cards of the table, each with one rule, a finish and a prop", () => {
    expect(ids("creature")).toEqual(ROSTER.map((c) => `creature.${c.id}`));
    expect(ids("moment")).toEqual([
      "moment.firstWin", "moment.flawless", "moment.wins10", "moment.wins50", "moment.wins100",
      "moment.rank2", "moment.rank3", "moment.rank4", "moment.rank5", "moment.rank6", ...ROSTER.map((c) => `moment.glowup.${c.id}`),
    ]);
    expect(ids("road")).toEqual(["firstSteps", "depot", "capStand", "spire", "freshPaint", "fezNight", "fullBucket", "roadsEnd"].map((id) => `road.${id}`));
    expect(ids("daily")).toEqual(["daily.duels1", "daily.duels7", "daily.duels30", "daily.goals10", "daily.goals50"]);
    expect(ids("secret")).toEqual(["tower", "depot", "spire"].flatMap((map) => [...Object.values(EGGS).flat().map((e) => e.id).filter((id) => id.startsWith(map)), `${map}.all`]).map((id) => `secret.${id}`));
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(CARDS.length);
    for (const c of CARDS) {
      expect(cardDef(c.id)).toBe(c);
      expect(c.rule, c.id).toMatch(/^[A-Z0-9 -]{5,40}$/);
      expect(c.title, c.id).toMatch(/^[A-Z0-9 -]{2,14}$/);
      for (const line of c.hints) expect(line, c.id).toMatch(/^[A-Z0-9 ,]{5,42}$/);
      expect(c.target, c.id).toBeGreaterThanOrEqual(1);
      if (c.kind === "creature") expect([c.finish, c.prop]).toEqual([null, null]);
      else expect([FINISHES.includes(c.finish), CARD_PROPS.includes(c.prop)], c.id).toEqual([true, true]);
    }
    expect(cardDef("moment.junk")).toBeNull();
  });

  it("keeps the road cards and rank names equal to the road and the bot ranks", () => {
    expect(RANK_NAMES).toEqual(BOT_RANKS);
    const steps = ROAD.filter((r) => r.kind !== "hero"); // a step that gives a creature gives only the creature card
    expect(ROAD_CARDS.flatMap((r) => r.items)).toEqual(steps.map((r) => `${r.kind}:${r.id}`));
    for (const card of ROAD_CARDS) {
      expect(card.stars, card.id).toBe(Math.max(...card.items.map((key) => steps.find((r) => `${r.kind}:${r.id}` === key).stars)));
    }
  });

  // [card, a state one short of the rule, a state that meets it]
  const RULES = [
    ["creature.fizz", { wins: 0 }, { wins: 1 }],
    ["creature.taper", { stars: 39 }, { stars: 40 }],
    ["creature.dottle", { stars: 79 }, { stars: 80 }],
    ["creature.poff", { dailyWins: 2 }, { dailyWins: 3 }],
    ["creature.glint", { heroWins: { lug: 1, fizz: 9 } }, { heroWins: { lug: 1, fizz: 1, bonkle: 1 } }],
    ["creature.tuft", { eggs: ["tower.mug"] }, { eggs: ["depot.forklift"] }],
    ["moment.firstWin", { wins: 0 }, { wins: 1 }],
    ["moment.flawless", { flawless: 0 }, { flawless: 1 }],
    ...[10, 50, 100].map((n) => [`moment.wins${n}`, { wins: n - 1 }, { wins: n }]),
    ...[2, 3, 4, 5, 6].map((n) => [`moment.rank${n}`, { bestRank: n - 2 }, { bestRank: n - 1 }]),
    ...ROSTER.map((c) => [`moment.glowup.${c.id}`, { heroWins: { [c.id]: 9 } }, { heroWins: { [c.id]: 10 } }]),
    ...ROAD_CARDS.map((r) => [`road.${r.id}`, { stars: r.stars - 1 }, { stars: r.stars }]),
    ...[1, 7, 30].map((n) => [`daily.duels${n}`, { dailyPlays: n - 1 }, { dailyPlays: n }]),
    ...[10, 50].map((n) => [`daily.goals${n}`, { goalsDone: n - 1 }, { goalsDone: n }]),
    ...Object.values(EGGS).flat().map((e) => [`secret.${e.id}`, { eggs: [] }, { eggs: [e.id] }]),
    ...Object.values(EGGS).map(([a, b]) => [`secret.${a.id.split(".")[0]}.all`, { eggs: [a.id] }, { eggs: [a.id, b.id] }]),
  ];

  it("has a rule case for every card", () => {
    expect([...RULES.map(([id]) => id), "creature.bonkle", "creature.lug"].sort()).toEqual(CARDS.map((c) => c.id).sort());
    expect(cardsEarned(createProgress())).toEqual(["creature.bonkle", "creature.lug"]);
    expect(createProgress().cards).toEqual(["creature.bonkle", "creature.lug"]); // owned from the start, so never new
  });

  it.each(RULES)("earns %s by its rule and not before", (id, short, met) => {
    const card = cardDef(id);
    expect(cardsEarned(fresh(short))).not.toContain(id);
    expect(cardProgress(fresh(short), card).count).toBeLessThan(card.target);
    expect(cardsEarned(fresh(met)).filter((c) => c === id)).toEqual([id]);
    expect(cardProgress(fresh(met), card)).toEqual({ count: card.target, target: card.target });
  });

  it("gives the same cards for the same state, and changes nothing in it", () => {
    const s = fresh({ wins: 55, stars: 120, bestRank: 4, eggs: ["spire.clock", "spire.cuckoo"], heroWins: { lug: 12 } });
    const before = copy(s);
    expect(cardsEarned(s)).toEqual(cardsEarned(copy(s)));
    expect(s).toEqual(before);
    const result = win({ daily: true, botHero: "fizz" });
    expect(recordMatch(s, result, DAY)).toEqual(recordMatch(s, result, DAY));
    expect(s).toEqual(before);
  });

  it("lets the creature card follow kindled() and nothing else", () => {
    const states = [{}, { wins: 1 }, { stars: 85 }, { unlocked: ["hero:taper"] }, { dailyWins: 3, eggs: ["depot.chicken"] }];
    for (const extra of states) {
      const s = fresh(extra);
      expect(cardsEarned(s).filter((id) => id.startsWith("creature."))).toEqual(kindled(s).map((id) => `creature.${id}`));
    }
  });

  it("gives each card its finish; a creature card turns gold at 10 wins and glows at 50", () => {
    const of = (finish) => CARDS.filter((c) => c.finish === finish).map((c) => c.id);
    expect(of("glow")).toEqual(["moment.wins100", "moment.rank6", "daily.duels30"]);
    expect(of("gold")).toEqual([
      "moment.wins10", "moment.wins50", "moment.rank4", "moment.rank5", ...ROSTER.map((c) => `moment.glowup.${c.id}`),
      "daily.duels7", "daily.goals50", "secret.tower.all", "secret.depot.all", "secret.spire.all",
    ]);
    const lug = cardDef("creature.lug");
    const finish = (n, id = "lug") => cardFinish(fresh({ wins: 500, heroWins: { [id]: n } }), lug);
    expect([0, 9, 10, 49, 50, 400].map((n) => finish(n))).toEqual(["plain", "plain", "gold", "gold", "glow", "glow"]);
    expect(finish(80, "fizz")).toBe("plain"); // only wins with this creature count
    expect(cardFinish(fresh({ heroWins: { lug: 80 } }), cardDef("moment.firstWin"))).toBe("plain");
  });

  it("has a full family card (glow) only for a family of two or more", () => {
    expect(CARDS.some((c) => c.id.startsWith("moment.shelf."))).toBe(new Set(ROSTER.map((c) => c.kin)).size < ROSTER.length);
    const table = makeCards(ROSTER.map((c) => (c.id === "taper" ? { ...c, kin: "oil" } : c))); // Lug and Taper
    const shelf = table.filter((c) => c.id.startsWith("moment.shelf."));
    expect(shelf.map((c) => [c.id, c.finish, c.target])).toEqual([["moment.shelf.oil", "glow", 2]]);
    expect(cardsEarned(fresh({ stars: 39 }), table)).not.toContain("moment.shelf.oil");
    expect(cardsEarned(fresh({ stars: 40 }), table)).toContain("moment.shelf.oil");
  });

  it("returns the new cards of a match once, with their date", () => {
    const first = recordMatch(createProgress(), win({ botScore: 0, rounds: [true, true, true] }), DAY);
    expect(first.summary.cards).toEqual(["creature.fizz", "moment.firstWin", "moment.flawless", "moment.rank2"]);
    expect(first.state.cards).toEqual(["creature.bonkle", "creature.lug", ...first.summary.cards]);
    expect(first.state.cardDates).toEqual(Object.fromEntries(first.summary.cards.map((id) => [id, DAY])));
    expect(first.state.newCards).toEqual([]);
    const second = recordMatch(first.state, win({ botScore: 0, rounds: [true, true, true] }), "2026-12-10");
    for (const id of second.summary.cards) expect(first.state.cards).not.toContain(id);
    expect(second.summary.cards).toContain("moment.rank3");
    expect(second.state.cardDates["moment.firstWin"]).toBe(DAY);
  });

  it("gives a road card with its last step, and only the creature card for a creature step", () => {
    const at = (stars) => {
      const s = openDay(normalizeProgress({ version: 2, stars, matches: 20, wins: 9, bestRank: 5 }), DAY);
      s.goals.ids = []; // match stars only
      s.cards = cardsEarned(s);
      return recordMatch(s, loss(), DAY).summary;
    };
    expect(at(3).unlocked.map((u) => u.id)).toContain("beanie");
    expect(at(3).cards).toEqual([]); // the mint step is still open
    expect(at(8).cards).toEqual(["road.firstSteps"]);
    expect(at(14).cards).toEqual(["road.depot"]);
    expect(at(39).cards).toEqual(["creature.taper"]);
    expect(at(51).cards).toEqual(["road.spire"]);
  });

  it("gives the cards of a secret when it is found, and shows them on the next result", () => {
    const s0 = createProgress();
    const s1 = foundEgg(s0, "spire.cuckoo", DAY);
    expect(s1.newCards).toEqual(["secret.spire.cuckoo"]);
    expect(s1.cards).toContain("secret.spire.cuckoo");
    expect(s0).toEqual(createProgress());
    const s2 = foundEgg(normalizeProgress(copy(s1)), "spire.clock", DAY); // saved and loaded in between
    expect(s2.newCards).toEqual(["secret.spire.cuckoo", "secret.spire.clock", "secret.spire.all"]);
    expect(s2.cardDates["secret.spire.all"]).toBe(DAY);
    expect(foundEgg(s2, "spire.clock", DAY)).toBe(s2);
    const r = recordMatch(s2, loss(), DAY);
    expect(r.summary.cards).toEqual(s2.newCards);
    expect(r.state.newCards).toEqual([]);
    expect(recordMatch(r.state, loss(), DAY).summary.cards).toEqual([]);
  });

  it("holds back the card of a creature that cannot be drawn yet", () => {
    const s = normalizeProgress({ version: 2, stars: 500, wins: 9, dailyWins: 9, heroWins: { bonkle: 1, lug: 1, fizz: 1, poff: 10 }, eggs: ["depot.chicken"] });
    const { state } = recordMatch(s, loss(), DAY);
    for (const c of ROSTER) {
      expect(state.cards.includes(`creature.${c.id}`), c.id).toBe(c.ready);
      if (!c.ready) expect(state.cards, c.id).not.toContain(`moment.glowup.${c.id}`);
    }
  });

  it("gives a full v1 save exactly the cards its kept fields prove", () => {
    const full = {
      ...copy(V1), stars: 400, matches: 220, wins: 120, bestStreak: 12, botRank: 5,
      unlocked: ["hat:beanie", "palette:mint", "map:warehouse", "hero:ninja", "hat:headband", "palette:coral", "map:spire", "hero:vector",
        "hat:tophat", "palette:sky", "hat:fez", "palette:lemon", "hat:bucket", "palette:lavender", "palette:bone", "hat:none"],
      eggs: ["tower.mug", "tower.chair", "depot.forklift", "depot.chicken", "spire.cuckoo", "spire.clock"],
    };
    const s = normalizeProgress(full);
    // Not here: flawless, glow-ups, daily duels and goals (version 1 did not count them).
    const ready = (id) => ROSTER.find((c) => c.id === id).ready;
    expect([...s.cards].sort()).toEqual([
      "creature.bonkle", "creature.lug", "creature.fizz", "creature.taper", ...["tuft", "dottle"].filter(ready).map((id) => `creature.${id}`),
      "moment.firstWin", "moment.wins10", "moment.wins50", "moment.wins100",
      "moment.rank2", "moment.rank3", "moment.rank4", "moment.rank5", "moment.rank6",
      "road.firstSteps", "road.depot", "road.capStand", "road.spire", "road.freshPaint", "road.fezNight", "road.fullBucket", "road.roadsEnd",
      "secret.tower.mug", "secret.tower.chair", "secret.tower.all", "secret.depot.forklift", "secret.depot.chicken", "secret.depot.all",
      "secret.spire.cuckoo", "secret.spire.clock", "secret.spire.all",
    ].sort());
    expect(s).toMatchObject({ newCards: [], cardDates: {} }); // not new, and the day is not known
    expect(normalizeProgress(copy(s))).toEqual(s);
  });

  it("gives a v1 save ranks only up to its present bot rank", () => {
    expect([...normalizeProgress(copy(V1)).cards].sort()).toEqual([
      "creature.bonkle", "creature.fizz", "creature.lug", "creature.taper", "moment.firstWin", "moment.rank2", "moment.rank3", "moment.rank4",
      "moment.wins10", "road.capStand", "road.depot", "road.firstSteps", "road.spire", "secret.tower.mug",
    ]);
  });

  it("shows the hints of a secret after 5 and 15 matches on its map", () => {
    const honk = cardDef("secret.depot.forklift");
    const hints = (n) => cardHints(fresh({ mapMatches: { warehouse: n, tower: 99 } }), honk);
    expect([0, 4, 5, 14, 15, 90].map((n) => hints(n).length)).toEqual([0, 0, 1, 1, 2, 2]);
    expect(hints(15)).toEqual(["LOOK ON THE GROUND FLOOR", "SHOOT ONE FORKLIFT 3 TIMES IN A ROUND"]);
    const tuft = cardDef("creature.tuft");
    expect(cardHints(fresh({ mapMatches: { warehouse: 15 } }), tuft)).toHaveLength(2);
    expect(cardHints(createProgress(), cardDef("moment.firstWin"))).toEqual([]);
    for (const c of CARDS.filter((card) => card.kind === "secret")) expect(c.hints, c.id).toHaveLength(c.id.endsWith(".all") ? 0 : 2);
  });

  it("counts matches per map: the equipped map, or the map of the Daily Duel", () => {
    let s = normalizeProgress({ version: 2, equipped: { map: "spire" }, unlocked: ["map:spire"], mapMatches: { tower: 2, spire: "x" } });
    expect(s.mapMatches).toEqual({ tower: 2 });
    s = recordMatch(s, loss(), DAY).state;
    s = recordMatch(s, win(), DAY).state;
    expect(s.mapMatches).toEqual({ tower: 2, spire: 2 });
    s = recordMatch(s, win({ daily: true, dailyDay: "2026-12-01" }), DAY).state; // that Daily Duel is on DEPOT
    expect(s.mapMatches).toEqual({ tower: 2, spire: 2, warehouse: 1 });
  });
});

// DDC 7.9: the glow-up opens at 10 wins with one creature, the Locker switch puts it on with a 0.6 s trim moment, and it
// changes nothing in play.
describe("glow-up (DDC 7.9)", () => {
  const DT = 1 / 60;
  let store;
  beforeEach(() => {
    store = new Map();
    globalThis.localStorage = { setItem: (k, v) => store.set(String(k), String(v)), getItem: (k) => store.get(String(k)) ?? null };
  });

  // The Locker without a browser: `texts()` draws one frame and returns its texts; `tap` goes through the pointer path.
  function locker(state = {}, roster = ROSTER) {
    saveProgress({ ...createProgress(), ...state });
    const s = new LockerScene(roster);
    s.onEnter({ viewWidth: 891, viewHeight: 411 });
    const gradient = { addColorStop() {} };
    let out = [];
    const sprite = new Proxy({}, { get: () => () => {} }); // the glow under PLAY is drawn once on its own canvas
    vi.stubGlobal("document", { getElementById: () => null, createElement: () => ({ getContext: () => sprite }) });
    const own = {
      createRadialGradient: () => gradient, createLinearGradient: () => gradient, measureText: (t) => ({ width: t.length * 6 }),
      getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
    };
    const ctx = new Proxy(own, { get: (o, k) => (k === "fillText" ? (t) => out.push(t) : o[k] ?? (() => {})), set: () => true });
    const texts = () => {
      out = [];
      s.render(ctx, 1, null);
      return out;
    };
    const tap = (id) => {
      texts(); // the frame sets which controls are shown
      const r = s.controls.find((c) => c.id === id).touch;
      const pointer = { id: 1, x: (r.x + r.width / 2) * s.transform.scale + s.transform.offsetX, y: (r.y + r.height / 2) * s.transform.scale + s.transform.offsetY };
      s.handlePointerDown(pointer);
      s.handlePointerUp(pointer, null);
      if (s.pending) s.firePending(null);
    };
    return { s, texts, tap };
  }

  it.each(ROSTER.map((c) => [c.id]))("opens the glow-up of %s at 10 wins with it, not at 9 and not with other wins", (id) => {
    const other = ROSTER.find((c) => c.id !== id).id;
    const at = (wins, more = {}) => ({ ...createProgress(), wins: 99, heroWins: { [other]: 50, [id]: wins }, ...more });
    expect(glowUpOpen(at(9), id)).toBe(false);
    expect(glowUpOpen(at(10), id)).toBe(true);
    // the same moment as its card (the hook): the glow-up card is earned exactly when the glow-up opens
    for (const n of [9, 10]) expect(cardsEarned(at(n)).includes(glowUpCardId(id)), `${id} ${n}`).toBe(glowUpOpen(at(n), id));
    expect(glowUpOfCard(glowUpCardId(id))).toBe(id);
    expect(glowUpCard(id).rule).toBe(`WIN 10 DUELS WITH ${ROSTER.find((c) => c.id === id).name.toUpperCase()}`);
    // the switch
    expect(switchGlowUp(at(9), id, true)).toEqual(at(9));
    const on = switchGlowUp(at(10), id, true);
    expect([on.glowUps, wearsGlowUp(on, id)]).toEqual([[id], true]);
    expect(switchGlowUp(on, id, true).glowUps).toEqual([id]);
    expect(wearsGlowUp(switchGlowUp(on, id, false), id)).toBe(false);
    // a save that lists it without the wins (an edited or older save) does not wear it
    expect(wearsGlowUp(at(9, { glowUps: [id] }), id)).toBe(false);
  });

  it("opens with the 10th win in a match with that creature, with its card", () => {
    let s = createProgress();
    for (let i = 1; i <= 10; i += 1) {
      const r = recordMatch(s, win(), DAY);
      s = r.state;
      expect(glowUpOpen(s, "bonkle"), `win ${i}`).toBe(i >= 10);
      expect(r.summary.cards.includes("moment.glowup.bonkle"), `win ${i}`).toBe(i === 10);
    }
    expect(glowUpOpen(s, "lug")).toBe(false);
    expect([glowUpOfCard("moment.wins10"), glowUpOfCard("creature.bonkle"), glowUpOfCard("nope")]).toEqual([null, null, null]);
  });

  it("puts the switch on the bottom line beside PLAY with the touch rules, on every tab and with a pager", () => {
    const fakes = Array.from({ length: 20 }, (_, i) => ({ id: `fake${i}`, name: `Fake${i}`, kin: "wick", ready: true, earn: { kind: "free" } }));
    for (const [kind, items] of [["hero", undefined], ["hat", undefined], ["palette", undefined], ["hero", fakes.map((f) => f.id)]]) {
      const b = buildLockerLayout(kind, 0, items);
      expect(b.glow).toEqual(b.pager ? { x: 550, y: 320, width: 110, height: 64 } : { x: 388, y: 320, width: 180, height: 64 });
      const rects = [b.back, b.book, b.play, ...b.tabs.map((t) => t.rect), ...b.items.map((t) => t.rect), ...(b.pager ? [b.pager.prev, b.pager.next] : [])];
      expect(b.glow.y + b.glow.height).toBeLessThanOrEqual(DESIGN_BOX.height - SPACE.insetBottom);
      for (const r of rects) {
        const gap = Math.max(r.x - (b.glow.x + b.glow.width), b.glow.x - (r.x + r.width), r.y - (b.glow.y + b.glow.height), b.glow.y - (r.y + r.height));
        expect(gap, JSON.stringify(r)).toBeGreaterThanOrEqual(HIT.touchGap);
      }
    }
  });

  it("shows the lock and the wins before 10 wins; a tap shows the look and the rule and saves nothing", () => {
    const { s, texts, tap } = locker({ heroWins: { bonkle: 9 } });
    expect(texts()).toEqual(expect.arrayContaining(["GLOW-UP", "9 / 10 WINS"]));
    expect(texts()).not.toContain("OFF");
    tap("glow");
    expect(s.peek).toBe(true);
    expect(texts()).toEqual(expect.arrayContaining(["BONKLE GLOW-UP", "WIN 10 DUELS WITH BONKLE", "9 / 10 WINS"]));
    expect(loadProgress().glowUps).toEqual([]);
    tap("glow");
    expect(s.peek).toBe(false);
    tap("item:lug");
    expect([s.peek, loadProgress().equipped.hero]).toEqual([false, "lug"]);
  });

  it.each([["hat"], ["palette"]])("ends the preview of a locked %s on a tap of the locked switch: one look, one rule", (tab) => {
    const { s, texts, tap } = locker({ heroWins: { bonkle: 7 } });
    tap(`tab:${tab}`);
    const locked = s.box.items.find((it) => it.id !== "default").id;
    tap(`item:${locked}`);
    expect(texts().some((t) => /^REACH \d+ STARS$/.test(t))).toBe(true);
    tap("glow");
    expect([s.preview, s.peek]).toEqual([null, true]);
    const frame = texts();
    expect(frame.filter((t) => /^(REACH|WIN) \d+ /.test(t))).toEqual(["WIN 10 DUELS WITH BONKLE"]);
    expect(frame).toContain("BONKLE GLOW-UP");
    expect(frame.filter((t) => t.startsWith("7 / 10"))).toHaveLength(1); // the count shows in the switch only
    expect(frame.filter((t) => t === "ON")).toHaveLength(1); // the cap or colour in use; a locked switch never says ON
  });

  it.each([[5, false], [5, true], [20, false], [20, true]])("a second tap %i ticks into a trim (reduceFlashing %s) shows no look the rig did not show, and the light goes on smoothly", (at, reduce) => {
    const def = CREATURES[0];
    const rig = buildLantern(def);
    const m = createMotion(def, { menu: true, reduce });
    const state = createRigState();
    for (let i = 0; i < 5; i += 1) m.step(state, DT);
    m.apply(rig, 1);
    const looks = [rig.state.glowUp];
    const muls = [];
    const tick = () => {
      m.step(state, DT);
      m.apply(rig, 1);
      if (looks.at(-1) !== rig.state.glowUp) looks.push(rig.state.glowUp);
      muls.push(m.out.mul);
    };
    m.trim(true); // the switch to ON
    for (let i = 0; i < at; i += 1) tick();
    m.trim(false); // and back to OFF
    for (let i = 0; i < 60; i += 1) tick();
    // before the swap the trim aims at OFF and never shows ON; after it the rig goes back once
    expect(looks).toEqual(at < 15 ? [false] : [false, true, false]);
    expect(m.trimming).toBe(false);
    for (let i = 1; i < muls.length; i += 1) expect(Math.abs(muls[i] - muls[i - 1]), `tick ${i}`).toBeLessThanOrEqual(0.06);
    rig.dispose();
  });

  it("switches it on and off at 10 wins, saved, with a trim moment each time", () => {
    const { s, texts, tap } = locker({ heroWins: { bonkle: 10 } });
    expect(texts()).toEqual(expect.arrayContaining(["GLOW-UP", "OFF"]));
    tap("glow");
    expect([loadProgress().glowUps, s.trimTo]).toEqual([["bonkle"], true]);
    expect(texts()).toContain("ON");
    expect(s.trimTo).toBe(null); // the frame handed it to the hero layer
    tap("glow");
    expect([loadProgress().glowUps, s.trimTo]).toEqual([[], false]);
    expect(texts().join()).not.toMatch(/NOT SAVED|undefined|NaN/);
  });

  it("hands the look and the trim to the hero layer with the actor: the trim once, a previewed creature plain", () => {
    const { s, texts, tap } = locker({ heroWins: { bonkle: 10 }, glowUps: ["bonkle"] });
    const entries = [];
    s.renderHeroes = (_game, _rig, list) => entries.push(...list);
    texts();
    expect(entries.at(-1)).toMatchObject({ slot: "locker-p1", heroId: "bonkle", glowUp: true, trim: undefined });
    tap("glow"); // OFF
    texts();
    expect(entries.at(-1)).toMatchObject({ glowUp: false, trim: false }); // the next frame starts the trim
    texts();
    expect(entries.at(-1)).toMatchObject({ glowUp: false, trim: undefined }); // once
    expect(entries.filter((e) => e.trim === false)).toHaveLength(1);
    tap("glow"); // ON again
    texts();
    expect(entries.filter((e) => e.trim === true)).toHaveLength(1);
    expect(entries.at(-1)).toMatchObject({ glowUp: true, trim: true });
    tap("item:fizz"); // a creature that is not earned yet: its plain look
    texts();
    expect(entries.at(-1)).toMatchObject({ heroId: "fizz", glowUp: false });
  });

  it("shows BARE as ON on the CAPS tab for an old save that wears `none`", () => {
    const { s, texts, tap } = locker({ equipped: { ...createProgress().equipped, hat: "none" } });
    tap("tab:hat");
    expect(s.page).toBe(0);
    const frame = texts();
    expect(frame.filter((t) => t === "ON")).toHaveLength(1);
    expect(s.box.items.map((it) => it.id)).not.toContain("none");
  });

  it("hides the switch while another creature is previewed", () => {
    const { s, texts, tap } = locker({ heroWins: { bonkle: 10 } });
    tap("item:fizz"); // not earned yet
    expect(texts()).not.toContain("GLOW-UP");
    expect(s.controls.find((c) => c.id === "glow").disabled).toBe(true);
    tap("tab:hat");
    expect(texts()).toContain("GLOW-UP");
  });

  it("says NOT SAVED ON THIS PHONE when the phone refuses the switch or a pick", () => {
    const { texts, tap } = locker({ heroWins: { bonkle: 10 }, unlocked: ["hat:beanie"] });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    localStorage.setItem = () => {
      throw new Error("full");
    };
    tap("glow");
    expect(texts()).toContain("NOT SAVED ON THIS PHONE");
    tap("tab:hat");
    tap("item:beanie");
    expect(texts()).toContain("NOT SAVED ON THIS PHONE");
    localStorage.setItem = (k, v) => store.set(String(k), String(v));
    tap("item:default");
    expect(texts()).not.toContain("NOT SAVED ON THIS PHONE");
    warn.mockRestore();
  });

  it.each(CREATURES.map((d) => [d.id, d]))("plays the trim moment of %s: 0.6 s, the look swaps at the low light, no flash", (_id, def) => {
    for (const reduce of [false, true]) {
      const rig = buildLantern(def);
      const m = createMotion(def, { menu: true, reduce });
      const state = createRigState();
      for (let i = 0; i < 5; i += 1) m.step(state, DT);
      m.apply(rig, 1);
      m.trim(true);
      wearGlowUp({ rig, motion: m }, true); // the Locker's call: the motion owns the look while it trims
      m.apply(rig, 1);
      expect(rig.state.glowUp).toBe(false);
      const ticks = [];
      for (let i = 0; i < 45; i += 1) {
        m.step(state, DT);
        m.apply(rig, 1);
        ticks.push({ moment: m.out.moment, mul: m.out.mul, white: m.out.white, look: rig.state.glowUp });
      }
      const trim = ticks.filter((t) => t.moment === "trim");
      const swap = ticks.findIndex((t) => t.look);
      expect(trim).toHaveLength(36); // 0.6 s at 60 ticks a second
      expect(swap).toBeGreaterThanOrEqual(13);
      expect(swap).toBeLessThanOrEqual(16);
      expect(ticks[swap].mul).toBeLessThanOrEqual(reduce ? 0.75 : 0.6); // the look swaps while the light is low
      expect(Math.min(...ticks.map((t) => t.mul))).toBeGreaterThanOrEqual(0.5); // under half the range: never a flash
      expect(ticks.every((t) => !t.white && t.mul <= 1)).toBe(true);
      expect(ticks.slice(swap).every((t) => t.look)).toBe(true);
      expect(m.trimming).toBe(false);
      if (reduce) {
        for (let i = 1; i < ticks.length; i += 1) expect(Math.abs(ticks[i].mul - ticks[i - 1].mul)).toBeLessThanOrEqual(0.05 + 1e-9);
      }
      rig.dispose();
    }
  });

  it("changes no gameplay number: the same body zone, and the same match result with it on", () => {
    for (const def of CREATURES) {
      const rig = buildLantern(def);
      const { zoneW, zoneH } = rig.stats();
      rig.setGlowUp(true);
      expect(rig.stats(), def.id).toMatchObject({ zoneW, zoneH });
      rig.dispose();
    }
    const base = { ...createProgress(), heroWins: { bonkle: 12 } };
    const plain = recordMatch(base, win(), DAY);
    const glowing = recordMatch({ ...base, glowUps: ["bonkle"] }, win(), DAY);
    expect(glowing.summary).toEqual(plain.summary);
    expect({ ...glowing.state, glowUps: [] }).toEqual(plain.state);
  });
});

describe("the last Star Road step (T-217)", () => {
  beforeEach(() => {
    const store = new Map();
    globalThis.localStorage = { setItem: (k, v) => store.set(String(k), String(v)), getItem: (k) => store.get(String(k)) ?? null };
  });
  const last = ROAD.at(-1);
  const capBox = (rig) => {
    const box = rig.anchors.cap.children[0].geometry.boundingBox ?? (rig.anchors.cap.children[0].geometry.computeBoundingBox(), rig.anchors.cap.children[0].geometry.boundingBox);
    return { w: box.max.x - box.min.x, d: box.max.z - box.min.z, h: box.max.y - box.min.y };
  };

  it("gives a cap at 240 stars that is not BARE and not NO CAP, and the road end card names it", () => {
    expect(last).toEqual({ stars: 240, kind: "hat", id: "crown" });
    expect(itemName("hat", last.id)).toBe("CROWN");
    expect(ROAD_CARDS.find((r) => r.id === "roadsEnd").items).toEqual(["palette:bone", "hat:crown"]);
    const { state, summary } = recordMatch(normalizeProgress({ version: 2, stars: 238, newCards: [] }), win(), DAY);
    expect(summary.unlocked).toContainEqual(last);
    expect(isUnlocked(state, "hat", "crown")).toBe(true);
    expect(isUnlocked(normalizeProgress({ version: 2, stars: 250, newCards: [] }), "hat", "crown")).toBe(true); // a later road step reaches an old save
    expect(state.cards).toContain("road.roadsEnd");
  });

  it.each(CREATURES.map((c) => [c.id, c]))("puts the crown on %s inside the cap limit and the phone budget", (_id, def) => {
    const rig = buildLantern(def);
    rig.setCap("crown");
    rig.setGlowUp(true);
    const { w, d, h } = capBox(rig);
    expect(rig.state.cap).toBe("crown");
    expect(Math.max(w, d, h)).toBeLessThanOrEqual(0.3 + 1e-6); // DDC 6.8
    const s = rig.stats();
    expect(s.calls).toBeLessThanOrEqual(RIG_RULES.drawCap);
    expect(s.tris).toBeLessThanOrEqual(RIG_RULES.triCap);
    rig.setCap("default");
    expect(rig.anchors.cap.children.length).toBe(0); // BARE has no cap, the crown has one
    rig.dispose();
  });

  it("loads an old save that holds hat:none and keeps it on, but lists it nowhere", () => {
    const old = { ...copy(V1), stars: 250, unlocked: ["palette:bone", "hat:none"], equipped: { hero: "pudd", hat: "none", palette: "bone", map: "tower" } };
    for (const raw of [old, { ...old, version: 2, newCards: [] }]) {
      const s = normalizeProgress(raw);
      expect(s.equipped).toMatchObject({ hat: "none", palette: "bone" });
      expect(isUnlocked(s, "hat", "none")).toBe(true);
      expect(itemName("hat", "none")).toBe("NO CAP");
      const rig = buildLantern(CREATURES[1]);
      rig.setCap(s.equipped.hat);
      expect([rig.state.cap, rig.anchors.cap.children.length]).toEqual(["none", 0]);
      rig.dispose();
    }
    expect(normalizeProgress(old).unlocked).toContain("hat:crown"); // a version 1 save at 240 stars gets the crown on load
    expect(Object.keys(HATS)).not.toContain("none");
    expect(itemsOf("hat")).toEqual(["default", "bucket", "beanie", "headband", "tophat", "fez", "crown"]);
  });

  it("draws the CAPS tab of the Locker for a new save and for an old save that wears no cap", () => {
    for (const state of [createProgress(), normalizeProgress({ ...copy(V1), stars: 250, unlocked: ["hat:none"], equipped: { hero: "pudd", hat: "none" } })]) {
      saveProgress(state);
      const s = new LockerScene();
      s.onEnter({ viewWidth: 891, viewHeight: 411 });
      s.setTab("hat");
      const out = [];
      const sprite = new Proxy({}, { get: () => () => {} });
      vi.stubGlobal("document", { getElementById: () => null, createElement: () => ({ getContext: () => sprite }) });
      const ctx = new Proxy({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), measureText: (t) => ({ width: t.length * 6 }), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) }, {
        get: (o, k) => (k === "fillText" ? (t) => out.push(t) : o[k] ?? (() => {})), set: () => true,
      });
      expect(() => s.render(ctx, 1, null)).not.toThrow();
      expect(out).toContain("CROWN");
      expect(out).not.toContain("NO CAP");
    }
  });
});

describe("challenge a friend", () => {
  const duel = { map: "spire", botHero: "fizz", botRank: 3, twist: "flares", score: [3, 1], rounds: [true, false, true, true] };

  it("round-trips a duel through its link and reads it from the page address", () => {
    const code = encodeChallenge(duel);
    expect(code).toBe("1.spire.fizz.3.flares.31.1011");
    expect(decodeChallenge(code)).toEqual(duel);
    const link = challengeLink(duel, "https://example.test/play/");
    expect(link).toBe(`https://example.test/play/#c=${code}`);
    expect(challengeFromHash(new URL(link).hash)).toEqual(duel);
    expect(decodeChallenge(encodeChallenge({ ...duel, twist: null }))?.twist).toBe(null);
  });

  it("refuses a link that is not a whole first-to-3 result", () => {
    for (const bad of [
      "", "2.spire.fizz.3.flares.31.1011", "1.moon.fizz.3.x.31.1011", "1.spire.nobody.3.x.31.1011", "1.spire.fizz.9.x.31.1011",
      "1.spire.fizz.3.party.31.1011", "1.spire.fizz.3.x.21.101", "1.spire.fizz.3.x.13.1011", "1.spire.fizz.3.x.31.1110", "1.spire.fizz.3.x.33.111000",
    ]) expect(decodeChallenge(bad), bad).toBe(null);
  });

  it("says what beats it and judges the result by the margin", () => {
    expect(goalLine(duel)).toBe("BEAT IT: WIN 3\u20130");
    expect(goalLine({ ...duel, score: [3, 0] })).toBe("MATCH IT: WIN 3\u20130");
    expect(goalLine({ ...duel, score: [3, 2] })).toBe("BEAT IT: WIN 3\u20131 OR BETTER");
    expect(goalLine({ ...duel, score: [2, 3] })).toBe("BEAT IT: WIN THE DUEL");
    expect(goalLine({ ...duel, score: [0, 3] })).toBe("BEAT IT: SCORE 1 OR WIN");
    expect(verdict(duel, 3, 0)).toBe("YOU BEAT IT");
    expect(verdict(duel, 3, 1)).toBe("YOU MATCHED IT");
    expect(verdict(duel, 3, 2)).toBe("NOT BEATEN YET");
  });

  it("shares no personal data, and the Daily card carries its duel as a link", () => {
    const text = challengeText(duel, "https://example.test/play/#c=x");
    expect(text.split("\n")).toEqual(["BLIND DUEL · CHALLENGE", "WON 3-1 · SPIRE · VS STALKER FIZZ · FLARE NIGHT", "🟥🟦🟥🟥", "Can you beat it? https://example.test/play/#c=x"]);
    const s = recordMatch(openDay(createProgress(), DAY), win({ daily: true }), DAY).state;
    const daily = dailyFor(DAY);
    const card = withDailyLink(shareText(s), daily, s.daily, "https://example.test/play/");
    expect(challengeFromHash(new URL(card.split(" ").at(-1)).hash)).toEqual({ ...dailyChallenge(daily, s.daily) });
    expect(withDailyLink(shareText(s), daily, s.daily, "")).toBe(shareText(s)); // no page (the app before the site is online): no link
  });

  it("has a link only where there is a page to open", () => {
    const location = { origin: "http://localhost:5173", pathname: "/" };
    expect(challengePage({ page: "", location })).toBe("http://localhost:5173/");
    expect(challengePage({ page: "", native: true, location })).toBe("");
    expect(challengePage({ page: "https://example.test/play/", native: true })).toBe("https://example.test/play/");
  });

  it("counts a challenge as a match on its own map that never moves the bot rank or ends the tutorial", () => {
    const s = createProgress();
    const { state, summary } = recordMatch(s, win({ challenge: true, map: "spire" }), DAY);
    expect(summary.earned).toBeGreaterThan(0);
    expect(state.botRank).toBe(s.botRank);
    expect(state.mapMatches.spire).toBe(1);
    expect(state.tutorialDone).toBe(false);
    expect(summary.dailyCounted).toBe(false);
  });
});

describe("the level ladder", () => {
  const SOME = [...Array.from({ length: 300 }, (_, i) => i + 1), 499, 500, 501, 2321, 9999, 10000, 123456, 999999];

  it("makes a whole level from any number", () => {
    for (const n of SOME) {
      const l = levelFor(n);
      const why = `level ${n}`;
      expect(l.kind === "champion", why).toBe(n % CHAPTER === 0);
      expect(getMap(l.map).id, why).toBe(l.map);
      expect(l.arms.length, why).toBeGreaterThan(0);
      expect(new Set(l.arms).size, why).toBe(l.arms.length);
      for (const id of l.arms) expect(WEAPONS[id], `${why} ${id}`).toBeTruthy();
      expect(l.rivals.length, why).toBe(KINDS[l.kind] === "TWO RIVALS" ? 2 : 1);
      for (const r of l.rivals) {
        expect(r.power, why).toBeGreaterThanOrEqual(0);
        expect(r.power, why).toBeLessThanOrEqual(POWER_MAX + 0.7);
        expect(r.hp > FIGHTER.hp, why).toBe(l.kind === "champion");
      }
      const foes = rivalCreatures(l, "bonkle");
      expect(foes, why).toHaveLength(l.rivals.length);
      expect(foes, why).not.toContain("bonkle");
      expect(placeArms(getMap(l.map), l.arms, l.spots).length, why).toBeGreaterThan(0);
      expect(`${levelNews(l)} ${levelSetup(l)}`, why).not.toMatch(/undefined|NaN|null/);
    }
  });

  it("changes something with each level, and every chapter has every kind of change", () => {
    for (const n of SOME) {
      const [a, b] = [levelFor(n), levelFor(isLevel(n + 1) ? n + 1 : n - 1)];
      expect(KINDS[a.kind], `levels ${n} and ${b.n}`).not.toBe(KINDS[b.kind]);
    }
    for (let chapter = 0; chapter < 30; chapter += 1) {
      const kinds = Array.from({ length: CHAPTER }, (_, i) => levelFor(chapter * CHAPTER + i + 1).kind);
      expect(new Set(kinds), `chapter ${chapter}`).toEqual(new Set(Object.keys(KINDS)));
    }
  });

  it("gets harder: more arms, better arms, stronger rivals, and no end to it", () => {
    const sum = (list, of) => list.reduce((s, n) => s + of(levelFor(n)), 0) / list.length;
    const chapter = (c) => Array.from({ length: CHAPTER }, (_, i) => c * CHAPTER + i + 1);
    const power = [0, 2, 5, 10, 50].map((c) => sum(chapter(c), (l) => l.rivals[0].power));
    expect([...power].sort((a, b) => a - b)).toEqual(power);
    expect(sum(chapter(9), (l) => l.arms.length)).toBeGreaterThan(sum(chapter(0), (l) => l.arms.length) + 2);
    expect(Object.values(levelFor(500).marks).every((mark) => mark >= 3)).toBe(true);
    for (const [id, w] of Object.entries(markedWeapons({ wide: 5, quiet: 5, lance: 5, twin: 5 }))) expect(w.uses, id).toBeGreaterThanOrEqual(WEAPONS[id].uses);
  });

  // The guard of the challenge links: a friend's phone makes the level from its number. If this fails, a rule changed
  // the levels that people shared: raise LEVEL_RULES in config/levels.js, then write the new numbers here.
  it("keeps the levels of LEVEL_RULES as they were shared", () => {
    const digest = SOME.map((n) => {
      const { creatures, ...l } = levelFor(n);
      const { floors, ladders, crates, lockers, lamps, spawns } = getMap(l.map);
      const rivals = [l, easedLevel(n, 2), easedLevel(n, 6)].map((e) => e.rivals.map((r) => [r.hp, ...Object.values(powerParams(r.power)).map((v) => v.toFixed(4))]));
      const weapons = Object.entries(markedWeapons(l.marks)).filter(([id]) => l.arms.includes(id));
      return JSON.stringify([{ ...l, rivals }, weapons, floors, ladders, crates, lockers, lamps, spawns, placeArms(getMap(l.map), l.arms, l.spots)]);
    }).join();
    expect([LEVEL_RULES, hashString(digest)]).toEqual([1, 2236365119]);
  });

  it("goes on after a win, keeps the best result, and makes the rivals weaker after losses", () => {
    let s = { ...createProgress(), tutorialDone: true };
    const play = (n, score) => { s = recordMatch(s, { ...(score[0] === 3 ? win() : loss()), playerScore: score[0], botScore: score[1], level: { n, rank: 0 }, map: levelFor(n).map }, DAY).state; };
    expect(playPayload(s)).toEqual({ level: 1 });
    play(1, [3, 2]);
    play(2, [1, 3]);
    play(2, [2, 3]);
    expect([s.levels, s.levelLosses, playPayload(s).level]).toEqual(["1", 2, 2]);
    expect(levelForPlayer(s, 3)).toBe(levelFor(3)); // only the next level gets easier
    const far = { ...s, levels: "3".repeat(98), levelLosses: 2 };
    expect(levelForPlayer(far, 99).rivals[0].power).toBeLessThan(levelFor(99).rivals[0].power);
    expect(levelForPlayer(far, 99)).toEqual(easedLevel(99, 2));
    for (let n = 1; n <= 30; n += 1) { // also where the rivals have no power to lose
      const [first, last] = [levelFor(n), easedLevel(n, 6)].map((l) => l.rivals[0].hp + l.rivals[0].power);
      expect(last, `level ${n}`).toBeLessThan(first);
      expect(easedLevel(n, 6).rivals[0].hp).toBeGreaterThanOrEqual(levelFor(n).rivals.length > 1 ? 1 : 3);
    }
    play(2, [3, 0]);
    play(1, [3, 1]); // a replay with a better result
    play(1, [0, 3]); // and one that takes nothing away
    expect([s.levels, s.levelLosses]).toEqual(["23", 0]);
  });

  it("repairs a broken ladder and keeps the free duel a choice", () => {
    const s = normalizeProgress({ ...createProgress(), levels: "12x33", levelLosses: "many", playMode: "party" });
    expect([s.levels, s.levelLosses, s.playMode]).toEqual(["12", 0, "levels"]);
    expect(normalizeProgress({ ...createProgress(), levels: 12 }).levels).toBe("");
    const duel = { ...createProgress(), playMode: "duel", botRank: 2 };
    expect(playPayload(duel)).toEqual({ daily: false, map: "tower", botRank: 2 });
    // Without the tutorial: level 1 for a player who came through a friend's link, a free duel for a replayed tutorial.
    expect(playPayload({ ...createProgress(), matches: 1, tutorialDone: false })).toEqual({ level: 1 });
    expect(playPayload({ ...createProgress(), matches: 9, levels: "3", tutorialDone: false })).toEqual({ daily: false, map: "tower", botRank: 0 });
  });

  it("carries a level in a challenge link: the same map, rivals and weakness for the friend", () => {
    const played = { level: 24, ease: 2, botHeroes: rivalCreatures(levelFor(24), "bonkle"), score: [3, 1], rounds: [true, false, true, true] };
    const code = encodeChallenge(played);
    expect(code).toBe(`2.1.24.2.${played.botHeroes.join("-")}.31.1011`);
    const c = challengeFromHash(new URL(challengeLink(played, "https://example.test/play/")).hash);
    expect(c).toMatchObject({ ...played, map: levelFor(24).map, twist: null });
    expect(easedLevel(c.level, c.ease)).toEqual(easedLevel(24, 2));
    expect(challengeText(c, "https://example.test/play/#c=x")).toContain(`WON 3-1 · LEVEL 24 · ${KINDS[levelFor(24).kind]}`);
    const hero = played.botHeroes[0];
    for (const bad of [
      `2.2.24.0.${hero}.31.1011`, `2.1.0.0.${hero}.31.1011`, `2.1.1000000.0.${hero}.31.1011`, `2.1.1.9.${hero}.31.1011`, "2.1.1.0.nobody.31.1011",
      `2.1.1.0.${hero}-${hero}.31.1011`, `2.1.1.0.${hero}.21.101`, `3.1.1.0.${hero}.31.1011`,
    ]) expect(decodeChallenge(bad), bad).toBe(null);
    const s = createProgress();
    expect(recordMatch(s, win({ challenge: true, level: { n: 24, rank: 3 }, map: c.map }), DAY).state).toMatchObject({ levels: "", levelLosses: 0, botRank: 0 });
  });
});
