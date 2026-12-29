import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BASIC_GOALS, BOT_RANKS, COINS, flameCoins, islandCoins, islandOf, islandPay, lossCoins, DAILY_HEROES, FREE, GOALS, PROGRESS_BACKUP_KEY, PROGRESS_STORAGE_KEY, ROAD, STARS, createProgress, dailyFor,
  dailyNumber, dayKey, equip, foundEgg, goalsFor, isFreshProgress, isUnlocked, loadProgress, normalizeProgress, openDay, progressSaved, recordMatch,
  buyUpgrade, replayTutorial, resetProgress, roadProgress, roadStep, saveProgress, seenTip, shareText, switchGlowUp, dressWorld, worldOf,
  FREE_CARDS, SEEN_VERSION, addSeen, mostCoins,
} from "../src/config/progress.js";
import {
  CARDS, CARD_PROPS, FINISHES, RANK_NAMES, ROAD_CARDS, cardDef, cardFinish, cardHints, cardProgress, cardsEarned, makeCards,
} from "../src/hero/lantern/cards.js";
import { ROSTER, kindled } from "../src/hero/roster.js";
import { glowUpCard, glowUpCardId, glowUpOfCard, glowUpOpen, wearsGlowUp } from "../src/hero/lantern/glowups.js";
import { COLOURS, DESIGNS, addThing, decodeWorld, encodeWorld, firstWorld, growsOf, growsUsed, sizeThing } from "../src/hero/dots/world.js";
import { THINGS } from "../src/hero/dots/things.js";
import { WorkshopScene, buildWorkshopLayout, itemsOf } from "../src/scenes/WorkshopScene.js";
import { FRAME } from "../src/ui/frame.js";
import { heroLookId } from "../src/scenes/versus/versusHeroLayer.js";
import { itemName } from "../src/ui/itemNames.js";
import { MEDALS, MEDAL_IDS, medalOf, medalProgress, medalsDue } from "../src/config/awards.js";
import { HEARTS_LIMIT, NO_STEPS, POWERS, STEPS_LIMIT, UPGRADES, addPowers, chargeSeconds, firstSteps, gainText, heroLevel, isFull, kitOf, powerOf, powerValue, priceAt, priceOf, speedOf, stepsMax, stepsOf } from "../src/config/powers.js";
import { armDamage } from "../src/config/armPower.js";
import { modelArm, modelSteps } from "../src/config/championGate.js";
import { DESIGN_BOX, HIT, MOTION, SPACE } from "../src/theme/tokens.js";
import { load, save } from "../src/utils/storage.js";
import { EGGS, EGG_TOTAL, eggDef, secretCount } from "../src/tower/eggs.js";
import { PLAYER2_CHARACTER_STORAGE_KEY, PLAYER_CHARACTER_STORAGE_KEY } from "../src/theme/playerRoster.js";
import { VERSUS_MATCH_MODE_STORAGE_KEY } from "../src/config/versusMatchMode.js";
import {
  challengeFromHash, challengeLink, challengePage, challengeText, dailyChallenge, decodeChallenge, encodeChallenge, goalLine, verdict, withDailyLink, withUpgrades,
} from "../src/config/challenge.js";
import { CHAPTER, KINDS, LEVEL_RULES, easedLevel, isLevel, levelFor, levelForPlayer, levelNews, levelSetup, levelTitle, nextMatch, playPayload, playStarts, rivalCreatures } from "../src/config/levels.js";
import { FIGHTER, WEAPONS, markedWeapons } from "../src/tower/towerData.js";
import { POWER_MAX, POWER_MIN, powerParams } from "../src/tower/botRanks.js";
import { getMap, placeArms } from "../src/tower/towerMaps.js";
import { hashString } from "../src/utils/seeded.js";

const DAY = "2026-12-09";
const win = (extra = {}) => ({ won: true, playerScore: 3, botScore: 1, rounds: [true, false, true, true], ...extra });
const loss = (extra = {}) => ({ won: false, playerScore: 1, botScore: 3, rounds: [false, true, false, false], ...extra });

describe("progress", () => {
  it("starts with two free heroes and the tower", () => {
    const s = createProgress();
    expect(FREE.hero).toEqual(["dot", "clunk"]);
    expect(isUnlocked(s, "hero", "dot")).toBe(true);
    expect(isUnlocked(s, "hero", "clunk")).toBe(true);
    expect(isUnlocked(s, "hero", "zip")).toBe(false);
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
    expect(seen.filter((key) => key !== "night:dot")).toEqual(ROAD.map((u) => `${u.kind}:${u.id}`));
    expect(seen.filter((key) => key === "night:dot")).toHaveLength(1); // the tenth win with DOT gives something else too
    expect(isUnlocked(s, "thing", "ufo")).toBe(true);
  });

  it("reports road progress to the next step", () => {
    expect(roadProgress(0)).toMatchObject({ from: 0, to: ROAD[0].stars, fraction: 0 });
    expect(roadProgress(ROAD[0].stars).next).toBe(ROAD[1]);
    expect(roadProgress(10_000).done).toBe(true);
  });

  it("never names a hero that cannot be drawn yet as the next step", () => {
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
    expect(equip(s, "hero", "zip").equipped.hero).toBe("dot");
    expect(equip(s, "hero", "clunk").equipped.hero).toBe("clunk");
  });

  it("repairs a broken save", () => {
    expect(normalizeProgress("junk").stars).toBe(0);
    expect(normalizeProgress({ stars: 5, equipped: { hero: "clunk" } }).equipped.map).toBe("tower");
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
    expect(isFreshProgress({ ...createProgress(), unlocked: ["thing:moon"] })).toBe(false);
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
    expect(BASIC_GOALS.map((id) => GOALS[id].label)).toEqual(["PLAY 3 MATCHES", "WIN 2 MATCHES", "PLAY THE DAILY DUEL"]);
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
    for (const place of ["hall", "workshop", "levels", "duel"]) expect(backAction(place)).toBe("menu");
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
// What `seen` held before the marks: every key but those of maps and cards, which an old save gets once.
const oldKinds = (seen) => seen.filter((key) => !/^(map|card):/.test(key));

// A save of the released game, as it wrote it after 51 matches: 31 levels beaten, no coins, no list of the marks.
// Heroes came from the Star Road then, so Nap, Ray and Gulp are open by the levels of today and not in `unlocked`.
const RELEASED = Object.freeze({
  version: 2, stars: 145, matches: 51, wins: 31, streak: 1, bestStreak: 8, botRank: 2, lossRun: 0, dayCount: 9, tutorialDone: true, bestRank: 2, flawless: 10, dailyPlays: 0, dailyWins: 0, goalsDone: 11, playMode: "levels", levels: "2213231222311333321221231121133", levelLosses: 0,
  days: ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09"],
  unlocked: ["thing:moon", "hero:zip", "palette:mint", "map:warehouse", "thing:light", "thing:mill", "hero:hoop", "design:1", "map:spire", "palette:sky", "hero:nova", "palette:coral", "design:2", "thing:rocket", "palette:lemon", "design:3"],
  equipped: {"hero": "dot", "map": "tower"}, worlds: {}, goals: {"day": "2026-12-09", "ids": ["flare", "rounds5", "play3"], "counts": {"flare": 0, "rounds5": 5, "play3": 3}, "done": ["rounds5", "play3"]}, daily: {"day": "2026-12-09", "played": false, "won": false, "score": null, "rounds": []},
  seen: [], eggs: [], seenTips: [], heroWins: {"dot": 31}, met: ["gulp", "ray", "nap", "clunk", "hoop", "nova", "zip"], mapMatches: {"tower": 9, "warehouse": 8, "spire": 5}, newCards: [], glowUps: [],
  cards: ["creature.dot", "creature.clunk", "creature.zip", "moment.firstWin", "road.firstSteps", "moment.rank2", "road.depot", "moment.flawless", "road.capStand", "creature.hoop", "moment.wins10", "moment.glowup.dot", "road.spire", "creature.nova", "road.freshPaint", "moment.rank3", "road.fezNight", "daily.goals10"],
  cardDates: {"creature.zip": "2026-12-01", "moment.firstWin": "2026-12-01", "road.firstSteps": "2026-12-01", "moment.rank2": "2026-12-02", "road.depot": "2026-12-02", "moment.flawless": "2026-12-02", "road.capStand": "2026-12-02", "creature.hoop": "2026-12-03", "moment.wins10": "2026-12-03", "moment.glowup.dot": "2026-12-03", "road.spire": "2026-12-03", "creature.nova": "2026-12-05", "road.freshPaint": "2026-12-06", "moment.rank3": "2026-12-07", "road.fezNight": "2026-12-08", "daily.goals10": "2026-12-09"},
});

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
    expect(s.unlocked.slice(0, 8)).toEqual(["thing:moon", "palette:mint", "map:warehouse", "hero:zip", "thing:mill", "palette:coral", "map:spire", "hero:hoop"]);
    expect(s.unlocked.slice(8)).toEqual(["thing:light", "palette:sky"]); // 70 stars pass these steps of the new road
    expect(oldKinds(s.seen)).toEqual(["thing:moon", "hero:zip"]);
    expect(s.equipped).toEqual({ hero: "zip", map: "spire" });
    expect(Object.keys(s.worlds)).toEqual(["zip"]); // the cap and the colour it wore are a toy and a colour of its world now
    expect(worldOf(s, "zip")).toMatchObject({ colour: "coral", design: 0, things: [{ id: "moon", size: 1 }] });
    for (const key of ["stars", "matches", "wins", "streak", "bestStreak", "botRank", "lossRun", "days", "dayCount", "goals", "daily", "tutorialDone", "eggs", "seenTips"]) {
      expect(s[key], key).toEqual(V1[key]);
    }
    expect(s).toMatchObject({ heroWins: {}, newCards: [], cardDates: {}, mapMatches: {}, dailyPlays: 0, dailyWins: 0, bestRank: 3, flawless: 0, goalsDone: 0, glowUps: [], met: [] });
    for (const id of ["dot", "clunk", "zip", "hoop"]) expect(isUnlocked(s, "hero", id), id).toBe(true);
  });

  it.each([["pudd", "dot"], ["chonk", "clunk"], ["ninja", "zip"], ["vector", "hoop"], ["original", "dot"]])("maps hero %s to %s", (old, id) => {
    const s = normalizeProgress({ unlocked: [`hero:${old}`], seen: [`hero:${old}`], equipped: { hero: old }, heroWins: { [old]: 2 }, met: [old], glowUps: [old] });
    expect(s).toMatchObject({ unlocked: [`hero:${id}`], equipped: { hero: id }, heroWins: { [id]: 2 }, met: [id], glowUps: [id] });
    expect(oldKinds(s.seen)).toEqual([`hero:${id}`]);
    expect(isUnlocked(s, "hero", old)).toBe(true);
    expect(equip(s, "hero", old).equipped.hero).toBe(id);
  });

  it("keeps an owned hero whose rule is not met", () => {
    const s = normalizeProgress({ unlocked: ["hero:vector", "palette:coral"], stars: 0 });
    expect(isUnlocked(s, "hero", "hoop")).toBe(true);
    expect(isUnlocked(s, "palette", "coral")).toBe(true);
  });

  it("gives a v1 save at once what it has earned, so a visit to the workshop marks it seen", () => {
    const s = normalizeProgress({ version: 1, stars: 45, wins: 10, unlocked: ["hat:beanie", "palette:mint", "map:warehouse"] });
    expect(s.unlocked).toEqual(["thing:moon", "palette:mint", "map:warehouse", "hero:zip", "hero:hoop", "thing:light", "thing:mill"]);
    expect(recordMatch(s, loss(), DAY).summary.unlocked).toEqual([]);
  });

  it("keeps every hero that a save from before the level rule had earned", () => {
    const old = { version: 2, newCards: [], stars: 85, wins: 9, dailyWins: 3, eggs: ["depot.chicken"], heroWins: { dot: 1, clunk: 1, zip: 1 }, equipped: { hero: "ray" } };
    const s = normalizeProgress(copy(old));
    expect(kindled(s)).toHaveLength(ROSTER.length);
    expect(s.equipped.hero).toBe("ray");
    expect(normalizeProgress(copy(s))).toEqual(s);
    // a save of today: only its levels count
    expect(kindled(normalizeProgress({ ...copy(old), coins: 0 }))).toEqual(["dot", "clunk"]);
  });

  it("gives an old save the coins of its beaten levels, once", () => {
    const s = normalizeProgress({ version: 2, newCards: [], levels: "1231111111" });
    expect(s.coins).toBe(10 * COINS.level + (1 + 2 + 3 + 7) * COINS.flame + COINS.champion + medalOf("firstWin").coins + medalOf("champion").coins);
    expect(s.medals).toEqual(["firstWin", "champion"]); // and the medals its deeds earned, with their coins, once
    expect(normalizeProgress({ ...copy(s), coins: 12 }).coins).toBe(12);
    expect(normalizeProgress({ ...copy(s), coins: -5 }).coins).toBe(0);
  });

  it("gives a save of the released game what its levels open today, without a word at the next Result", () => {
    const s = normalizeProgress(copy(RELEASED));
    // nothing of the save is lost
    for (const [key, value] of Object.entries(RELEASED)) {
      if (["unlocked", "cards", "seen"].includes(key)) expect(s[key], key).toEqual(expect.arrayContaining(value));
      else if (key === "goals" || key === "equipped") expect(s[key], key).toMatchObject(value);
      else expect(s[key], key).toEqual(value);
    }
    // it has the heroes of its levels, with their cards and no date
    for (const id of ["nap", "ray", "gulp"]) {
      expect(RELEASED.unlocked).not.toContain(`hero:${id}`);
      expect(s.unlocked).toContain(`hero:${id}`);
      expect(s.cards).toContain(`creature.${id}`);
      expect(s.cardDates).not.toHaveProperty(`creature.${id}`);
    }
    expect(new Set(s.unlocked).size).toBe(s.unlocked.length);
    expect(new Set(s.cards).size).toBe(s.cards.length);
    // the hall still shows them as new, and the bubble leads there
    for (const id of ["nap", "ray", "gulp"]) expect(s.seen).not.toContain(`hero:${id}`);
    // a lost match gave none of it, so its Result names none of it
    const { state, summary } = recordMatch(s, loss(), "2026-12-24");
    expect([summary.unlocked, summary.cards]).toEqual([[], []]);
    expect(state.unlocked).toEqual(s.unlocked);
    // loading it again changes nothing
    expect(normalizeProgress(copy(s))).toEqual(s);
  });

  it("names a hero at the Result of its own level, also for a save of the released game", () => {
    const s = normalizeProgress({ ...copy(RELEASED), levels: "2".repeat(9), unlocked: ["hero:zip", "hero:hoop"] });
    expect(s.unlocked).not.toContain("hero:nap");
    const { summary } = recordMatch(s, win({ level: { n: 10, rank: 0 }, map: "tower" }), DAY);
    expect(summary.unlocked).toContainEqual({ kind: "hero", id: "nap" });
    expect(summary.cards).toContain("creature.nap");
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
    s.heroWins = { clunk: 2, chonk: 1 };
    save(PROGRESS_STORAGE_KEY, s);
    const clean = loadProgress();
    expect(clean.unlocked).toEqual(normalizeProgress(copy(V1)).unlocked);
    expect(oldKinds(clean.seen)).toEqual(["thing:moon", "hero:zip", "hero:hoop"]);
    expect(clean.equipped.hero).toBe("clunk");
    expect(clean.heroWins).toEqual({ clunk: 3 });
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
      heroWins: ["a"], cards: "c", newCards: 3, cardDates: { a: 7, b: null, c: "x" }, mapMatches: [1], dailyPlays: {}, dailyWins: "many", flawless: -1, goalsDone: [], glowUps: 1, met: [{}, "gulp", "gulp"],
    });
    expect(s).toEqual({
      ...createProgress(), botRank: BOT_RANKS.length - 1, bestRank: BOT_RANKS.length - 1, met: ["gulp"],
      cards: [...createProgress().cards, ...[2, 3, 4, 5, 6].map((n) => `moment.rank${n}`)],
      seen: [2, 3, 4, 5, 6].map((n) => `card:moment.rank${n}`), // the cards it holds are not new (the marks)
    });
    expect(normalizeProgress({ equipped: { hero: "constructor" } }).equipped.hero).toBe("dot");
    expect(normalizeProgress({ version: 2, equipped: { hero: "ray" } }).equipped.hero).toBe("dot"); // not earned yet
    expect(normalizeProgress({ heroWins: { clunk: "two", zip: 0, hoop: 4 } }).heroWins).toEqual({ hoop: 4 });
    expect(recordMatch(s, win(), DAY).state).toMatchObject({ wins: 1, heroWins: { dot: 1 } });
    expect(kindled(normalizeProgress({ heroWins: { junk: 1, foo: 2, bar: 3 } }))).not.toContain("ray");
    localStorage.setItem("bullet-dodge-arena:progress_v1", "{broken");
    expect(loadProgress()).toEqual(createProgress());
  });
});

// The marks (config/marks.js, harness/design/lobby.md 2) read `seen`. Maps and cards are in it from SEEN_VERSION 1, the
// night lights from 2.
describe("the seen list of the marks", () => {
  // A version 2 save as a build before the marks wrote it: no seenVersion; `seen` holds what the hall and the workshop put in.
  const BEFORE = Object.freeze({
    version: 2, newCards: [], stars: 60, coins: 100, matches: 20, wins: 12, levels: "222", tutorialDone: true,
    unlocked: ["thing:moon", "palette:mint", "map:warehouse", "thing:light", "thing:mill", "map:spire", "hero:zip"],
    seen: ["thing:moon", "palette:mint", "hero:zip"],
    cards: ["creature.dot", "creature.clunk", "creature.zip", "moment.firstWin", "moment.wins10", "road.depot"],
  });

  it("starts empty for a new player, with the version of today", () => {
    expect(SEEN_VERSION).toBe(2);
    expect(createProgress()).toMatchObject({ seen: [], seenVersion: SEEN_VERSION });
    expect(normalizeProgress({})).toMatchObject({ seen: [], seenVersion: SEEN_VERSION });
    expect(normalizeProgress(null)).toMatchObject({ seen: [], seenVersion: SEEN_VERSION });
    expect(FREE_CARDS).toEqual(["creature.dot", "creature.clunk"]); // there from the start: never new, so never in the list
  });

  it("gives an old save the maps and the cards it holds, once", () => {
    const s = normalizeProgress(copy(BEFORE));
    expect(s.seenVersion).toBe(SEEN_VERSION);
    expect(s.seen).toEqual(["thing:moon", "palette:mint", "hero:zip", "map:warehouse", "map:spire", "card:creature.zip", "card:moment.firstWin", "card:moment.wins10", "card:road.depot"]);
    // what the hall and the workshop had not shown yet is still not seen
    expect(s.seen).not.toContain("thing:light");
    expect(s.seen).not.toContain("thing:mill");
    // the second load changes nothing, and a map or a card that comes later is not put in
    expect(normalizeProgress(copy(s))).toEqual(s);
    const later = normalizeProgress({ ...copy(s), unlocked: [...s.unlocked, "palette:sky"], cards: [...s.cards, "moment.flawless"] });
    expect(later.seen).toEqual(s.seen);
  });

  it("gives a save from before the night lights those it has open, once, and leaves its maps and cards as they are", () => {
    const LIT = { ...copy(BEFORE), seenVersion: 1, heroWins: { dot: 14, zip: 9, gulp: 11 }, glowUps: ["dot"] }; // Gulp is not open
    const s = normalizeProgress(copy(LIT));
    expect(s.seen).toEqual([...BEFORE.seen, "night:dot"]);
    expect(s.seenVersion).toBe(SEEN_VERSION);
    expect(s.glowUps).toEqual(["dot"]); // the switch stays as it was
    // the next lights that open are new, also after a load
    const won = recordMatch({ ...s, equipped: { ...s.equipped, hero: "zip" } }, win(), DAY).state;
    expect(normalizeProgress(copy(won)).seen).toEqual(s.seen);
    expect(isUnlocked(won, "night", "zip")).toBe(true);
    // and a save from before both lists gets both
    expect(normalizeProgress({ ...LIT, seenVersion: undefined }).seen).toEqual(expect.arrayContaining(["map:spire", "card:road.depot", "night:dot"]));
  });

  it("gives a version 1 save the same, after the cards it gets on the way", () => {
    const s = normalizeProgress(copy(V1));
    expect(s.seenVersion).toBe(SEEN_VERSION);
    expect(s.seen).toEqual(expect.arrayContaining(["map:warehouse", "map:spire"]));
    expect(s.cards.length).toBeGreaterThan(FREE_CARDS.length);
    for (const id of s.cards) expect(s.seen.includes(`card:${id}`), id).toBe(!FREE_CARDS.includes(id));
    expect(new Set(s.seen).size).toBe(s.seen.length);
  });

  it("keeps the list of a save that has the version, whatever it holds", () => {
    const s = normalizeProgress({ ...copy(BEFORE), seenVersion: SEEN_VERSION });
    expect(s.seen).toEqual(BEFORE.seen);
    // a save of a later build keeps its own version
    expect(normalizeProgress({ ...copy(BEFORE), seenVersion: 9 })).toMatchObject({ seen: BEFORE.seen, seenVersion: 9 });
    // a broken flag counts as none
    for (const junk of ["x", -2, null, {}]) expect(normalizeProgress({ ...copy(BEFORE), seenVersion: junk }), String(junk)).toMatchObject({ seenVersion: SEEN_VERSION, seen: expect.arrayContaining(["map:spire", "card:road.depot"]) });
  });

  it("does not see what a match gives", () => {
    let s = { ...openDay(createProgress(), DAY), stars: 14 };
    s.goals.ids = [];
    s = recordMatch(s, win(), DAY).state; // 17 stars: the Depot at 15; the first win
    expect(s.unlocked).toContain("map:warehouse");
    expect(s.cards).toContain("moment.firstWin");
    expect(s.seen).toEqual([]);
    expect(s.seenVersion).toBe(SEEN_VERSION);
    // through storage and back
    const store = new Map();
    globalThis.localStorage = { setItem: (k, v) => store.set(String(k), String(v)), getItem: (k) => store.get(String(k)) ?? null, removeItem: (k) => store.delete(String(k)) };
    saveProgress(s);
    expect(loadProgress().seen).toEqual([]);
  });

  it("addSeen adds keys once and gives the same state when nothing is new", () => {
    const s = Object.freeze({ ...createProgress(), seen: Object.freeze(["hero:zip"]) });
    const next = addSeen(s, ["map:spire", "card:moment.firstWin", "map:spire", "hero:zip"]);
    expect(next.seen).toEqual(["hero:zip", "map:spire", "card:moment.firstWin"]);
    expect(next).not.toBe(s);
    expect(s.seen).toEqual(["hero:zip"]);
    expect(addSeen(next, ["map:spire"])).toBe(next);
    expect(addSeen(s, [])).toBe(s);
    expect(addSeen(s, [7, null, undefined, {}])).toBe(s);
    expect(normalizeProgress(copy(next)).seen).toEqual(next.seen); // the keys of the new kinds pass a load
  });
});

describe("hero counters", () => {
  it("counts wins per hero, flawless wins and the best rank", () => {
    let s = createProgress();
    s = recordMatch(s, win(), DAY).state;
    s = recordMatch(s, loss(), DAY).state;
    s = recordMatch(equip(s, "hero", "clunk"), win({ botScore: 0, rounds: [true, true, true] }), DAY).state;
    expect(s.heroWins).toEqual({ dot: 1, clunk: 1 });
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

  it("remembers each hero the player met, once", () => {
    let s = recordMatch(createProgress(), loss({ botHero: "zip" }), DAY).state;
    s = recordMatch(s, win({ botHero: "zip" }), DAY).state;
    s = recordMatch(s, win({ botHero: "vector" }), DAY).state;
    s = recordMatch(s, win(), DAY).state;
    expect(s.met).toEqual(["zip", "hoop"]);
  });

  it("equips an earned hero only when it can be drawn", () => {
    const s = normalizeProgress({ version: 2, levels: "1".repeat(30) });
    expect(kindled(s)).toHaveLength(ROSTER.length);
    for (const c of ROSTER) {
      expect(isUnlocked(s, "hero", c.id), c.id).toBe(c.ready);
      expect(equip(s, "hero", c.id).equipped.hero, c.id).toBe(c.ready ? c.id : "dot");
    }
  });

  it("shows a new hero once in the match summary: the win of its level opens it", () => {
    const at2 = { ...createProgress(), levels: "11" };
    const lost = recordMatch(at2, loss({ level: { n: 3, rank: 0 } }), DAY);
    expect(lost.summary.unlocked.map((u) => u.id)).not.toContain("zip");
    const first = recordMatch(at2, win({ level: { n: 3, rank: 0 } }), DAY);
    expect(first.summary.unlocked).toContainEqual({ kind: "hero", id: "zip" });
    expect(first.state.unlocked).toContain("hero:zip");
    expect(recordMatch(first.state, win({ level: { n: 3, rank: 0 } }), DAY).summary.unlocked.map((u) => u.id)).not.toContain("zip");
  });
});

describe("coins and upgrades", () => {
  const level = (n) => ({ level: { n, rank: 0 }, map: "tower" });
  // What the match itself paid: a new medal pays its own coins on top (awards.js).
  const got = (r) => r.summary.coins.to - r.summary.coins.from - r.summary.medals.reduce((sum, m) => sum + m.coins, 0);

  it("pays the first win of a level, its flames and the champion; an old level only its new flames", () => {
    const first = recordMatch(createProgress(), win(level(1)), DAY);
    expect(first.summary.coins).toEqual({ from: 0, to: 50 + medalOf("firstWin").coins, lines: [{ label: "LEVEL 1", coins: 30 }, { label: "2 FLAMES", coins: 20 }] });
    expect(first.summary.medals).toEqual([{ id: "firstWin", name: "FIRST WIN", coins: medalOf("firstWin").coins }]);
    expect(got(recordMatch(first.state, win(level(1)), DAY))).toBe(2 * COINS.loss);
    expect(got(recordMatch(first.state, win({ ...level(1), botScore: 0 }), DAY))).toBe(2 * COINS.loss + COINS.flame);
    const champion = recordMatch({ ...createProgress(), levels: "111111111" }, win({ ...level(10), botScore: 0 }), DAY);
    expect(got(champion)).toBe(COINS.level + 3 * COINS.flame + COINS.champion);
    expect(champion.summary.coins.lines.map((l) => l.label)).toEqual(["LEVEL 10", "3 FLAMES", "CHAMPION"]);
  });

  it("knows the most a level can pay: what the match pays for all its flames", () => {
    expect(mostCoins(1)).toBe(COINS.level + 3 * COINS.flame);
    expect(mostCoins(10)).toBe(COINS.level + 3 * COINS.flame + COINS.champion);
    for (const n of [1, 7, 10, 20, 33]) {
      const paid = recordMatch({ ...createProgress(), levels: "1".repeat(n - 1) }, win({ ...level(n), botScore: 0 }), DAY);
      expect(got(paid), `level ${n}`).toBe(mostCoins(n));
    }
  });

  it("pays duels and the counted Daily, and a lost match too", () => {
    const s = openDay(createProgress(), DAY);
    expect([win(), loss(), win({ daily: true }), loss({ daily: true }), loss(level(1))].map((r) => got(recordMatch(s, r, DAY))))
      .toEqual([COINS.duelWin, COINS.duelLoss, COINS.dailyWin, COINS.dailyLoss, COINS.loss]);
    const second = recordMatch(recordMatch(s, win({ daily: true }), DAY).state, win({ daily: true }), DAY);
    expect(got(second)).toBe(COINS.duelWin); // only one Daily a day counts
  });

  // A-380: every match pays, and a win at least twice what a loss of the same match pays.
  it("pays every kind of match, and a win always at least twice the loss of the same match", () => {
    const s = openDay(createProgress(), DAY);
    const pair = (extra, state = s) => [win(extra), loss(extra)].map((r) => got(recordMatch(state, r, DAY)));
    const kinds = {
      duel: pair({}),
      challenge: pair({ challenge: true, map: "tower" }),
      daily: pair({ daily: true }),
    };
    for (const n of [1, 9, 10, 11, 20, 55, 100, 999, 10000]) {
      const before = { ...s, levels: "1".repeat(n - 1) };
      kinds[`level ${n}`] = pair(level(n), before);
      kinds[`level ${n} again, no new flame`] = pair(level(n), { ...s, levels: "3".repeat(n) });
    }
    for (const [kind, [w, l]] of Object.entries(kinds)) {
      expect(l, kind).toBeGreaterThan(0);
      expect(w, kind).toBeGreaterThanOrEqual(2 * l);
      expect(Number.isInteger(w) && Number.isInteger(l), kind).toBe(true);
    }
  });

  it("pays more on every island, a champion's loss more than a level's, and knows what an island pays", () => {
    expect([1, 10, 11, 21, 101].map(islandOf)).toEqual([0, 0, 1, 2, 10]);
    expect([1, 11, 21, 101].map(islandPay)).toEqual([1, 1.25, 1.5, 3.5]);
    expect(lossCoins(10)).toBeGreaterThan(lossCoins(9));
    expect(lossCoins(101)).toBeGreaterThan(lossCoins(1));
    expect(mostCoins(105)).toBeGreaterThan(mostCoins(5));
    expect(flameCoins(1)).toBe(COINS.flame);
    const islands = [0, 1, 4, 9, 49, 999].map((i) => islandCoins(i));
    islands.forEach((coins, i) => i && expect(coins).toBeGreaterThan(islands[i - 1]));
    expect(islandCoins(0, { flames: 2, losses: 0 })).toBe(9 * (COINS.level + 2 * COINS.flame));
  });

  it("buys steps in order for the coins, for a hero the player has, up to the last one", () => {
    let s = { ...createProgress(), coins: 500 };
    s = buyUpgrade(s, "dot", "power");
    expect([s.coins, stepsOf(s, "dot").power, stepsOf(s, "clunk").power]).toEqual([440, 1, 0]);
    s = buyUpgrade(buyUpgrade(s, "dot", "power"), "dot", "power");
    expect([s.coins, stepsOf(s, "dot").power]).toEqual([20, 3]);
    // POWER goes on past its first steps; HEARTS has one step only
    expect(stepsOf(buyUpgrade({ ...s, coins: 9999 }, "dot", "power"), "dot").power).toBe(4);
    expect(buyUpgrade({ ...s, coins: 9999 }, "dot", "power").coins).toBe(9999 - priceAt("power", 3));
    const hearts = buyUpgrade({ ...s, coins: 9999 }, "dot", "hearts");
    expect(stepsOf(buyUpgrade(hearts, "dot", "hearts"), "dot").hearts).toBe(2); // a heart more, for HEART_PRICE x 2
    const most = { ...s, coins: 1e12, upgrades: { dot: { ...stepsOf(s, "dot"), hearts: HEARTS_LIMIT } } };
    expect(buyUpgrade(most, "dot", "hearts")).toBe(most); // full
    expect(buyUpgrade(s, "dot", "speed")).toBe(s); // too few coins
    expect(buyUpgrade({ ...s, coins: 9999 }, "gulp", "speed").coins).toBe(9999); // a locked hero
    expect(normalizeProgress(copy(s))).toEqual(s);
  });

  // A-381: the upgrades have no end. Prices rise, gains shrink, and the match never gets a number it cannot use.
  it("goes on past the first steps without end: prices rise, gains shrink, the match numbers stay finite", () => {
    expect(UPGRADES.map((u) => [u.id, stepsMax(u.id)])).toEqual([["power", STEPS_LIMIT], ["charge", STEPS_LIMIT], ["hearts", HEARTS_LIMIT], ["speed", STEPS_LIMIT]]);
    expect([1, 2, 3, 4].map((st) => priceAt("hearts", st))).toEqual([800, 1600, 2400, 3200]);
    for (let st = 1; st < HEARTS_LIMIT; st += 1) expect(priceAt("hearts", st)).toBeGreaterThan(priceAt("hearts", st - 1));
    expect(priceAt("hearts", HEARTS_LIMIT)).toBeNull();
    expect(UPGRADES.map((u) => u.prices.map((_, i) => priceAt(u.id, i)))).toEqual(UPGRADES.map((u) => u.prices)); // the first steps cost what they did
    for (const id of ["power", "charge", "speed"]) {
      for (let st = 1; st < 500; st += 1) expect(priceAt(id, st), `${id} ${st}`).toBeGreaterThan(priceAt(id, st - 1));
      expect(priceAt(id, STEPS_LIMIT)).toBeNull();
    }
    const ids = [...ROSTER.map((c) => c.id), "a_champion_of_later"];
    for (const hero of ids) {
      const gains = { power: (st) => powerValue(hero, st), charge: (st) => -chargeSeconds(st), speed: (st) => speedOf(st) };
      for (const [id, at] of Object.entries(gains)) {
        let last = Infinity;
        for (let st = firstSteps(id); st < 600; st += 1) {
          const gain = at(st + 1) - at(st);
          expect(gain, `${hero} ${id} ${st}`).toBeGreaterThanOrEqual(0);
          if (powerOf(hero).gain.unit !== "" || id !== "power") expect(gain, `${hero} ${id} ${st}`).toBeLessThanOrEqual(last + 1e-12);
          last = gain;
        }
      }
      for (const st of [0, 3, 4, 10, 100, 1000, STEPS_LIMIT, 1e9, -5, NaN]) {
        const kit = kitOf({ upgrades: { [hero]: { power: st, charge: st, hearts: st, speed: st } } }, hero);
        expect([kit.value, kit.chargeSeconds, kit.hearts, kit.speed].every(Number.isFinite), `${hero} ${st}`).toBe(true);
        expect(kit.chargeSeconds, `${hero} ${st}`).toBeGreaterThanOrEqual(6);
        expect(kit.speed, `${hero} ${st}`).toBeLessThanOrEqual(1.24);
        expect(kit.hearts, `${hero} ${st}`).toBeLessThanOrEqual(HEARTS_LIMIT);
      }
    }
    for (let st = 0; st < 200; st += 1) expect(Number.isInteger(powerValue("nova", st)), `nova ${st}`).toBe(true); // stars are whole
    // STAR BURST counts its stars: the match draws 8, so its POWER ends there, whatever a save or a link says
    expect([3, 4, 103, STEPS_LIMIT].map((st) => powerValue("nova", st))).toEqual([8, 8, 8, 8]);
    expect([priceOf({ power: 3 }, "power", "nova"), priceOf({ power: 2 }, "power", "nova"), priceOf({ power: 3 }, "power", "dot")]).toEqual([null, priceAt("power", 2), priceAt("power", 3)]);
    const nova = { ...createProgress(), coins: 99999, levels: "3".repeat(30), upgrades: { nova: { power: 3 } } };
    expect(stepsOf(buyUpgrade(nova, "nova", "power"), "nova").power).toBe(3); // full
    expect(stepsOf(buyUpgrade(nova, "nova", "charge"), "nova").charge).toBe(1); // the rest goes on
    expect(heroLevel({ power: 40, charge: 2, hearts: 1, speed: 7 })).toBe(51);
    expect(isFull({ power: 3, charge: 3, hearts: 1, speed: 3 })).toBe(true); // every first step: the way on to the next hero
  });

  it("shows a next number that differs from the one now, far up too", () => {
    for (const hero of ["dot", "zip", "ray"]) {
      for (const id of ["power", "charge", "speed"]) {
        for (let st = 0; st < 40; st += 1) expect(gainText(hero, id, st + 1), `${hero} ${id} ${st}`).not.toBe(gainText(hero, id, st));
      }
    }
    expect(["power", "charge", "hearts", "speed"].map((id) => gainText("dot", id, 0))).toEqual(["2 S", "16 S", "5", "+0%"]);
  });

  it("gives a champion a power of its own, never in place of one of the family", () => {
    expect(powerOf("champ_test").name).toBe("POWER"); // an unknown hero still has numbers
    addPowers({ champ_test: { name: "IRON ROAR", line: "THE GROUND SHAKES", gain: { label: "SHAKES", unit: " S", steps: [1, 1.5, 2, 2.5] } }, dot: { name: "NOT DOT", gain: { steps: [9, 9, 9, 9] } } });
    expect([powerOf("champ_test").name, powerOf("dot").name]).toEqual(["IRON ROAR", POWERS.dot.name]);
    expect(kitOf({ upgrades: { champ_test: { power: 5 } } }, "champ_test").value).toBeGreaterThan(2.5);
    expect(gainText("champ_test", "power", 3)).toBe("2.5 S");
    expect(priceOf(stepsOf({ upgrades: { champ_test: { power: 3 } } }, "champ_test"), "power")).toBe(priceAt("power", 3));
  });

  it("cleans the upgrades of a broken save", () => {
    const s = normalizeProgress({ version: 2, newCards: [], coins: 3, upgrades: { chonk: { power: 1 }, dot: { power: 99, speed: -2, hearts: "x", shots: 5 }, junk: { power: 1 }, zip: 7 } });
    expect(s.upgrades).toEqual({ dot: { power: 99, charge: 0, hearts: 0, speed: 0 }, junk: { power: 1, charge: 0, hearts: 0, speed: 0 } }); // POWER has no end; an unknown hero (a champion) keeps its steps
    expect(normalizeProgress({ upgrades: { dot: { power: 1e9, hearts: 5 }, "Bad id": { power: 2 }, champ_1: { speed: 12 } } }).upgrades)
      .toEqual({ dot: { power: STEPS_LIMIT, charge: 0, hearts: 5, speed: 0 }, champ_1: { power: 0, charge: 0, hearts: 0, speed: 12 } });
  });

  it("brings the bought steps into a match, or the ones it is given", () => {
    const s = { ...createProgress(), upgrades: { dot: { power: 3, charge: 3, hearts: 1, speed: 3 } } };
    const kit = kitOf(s, "dot");
    const plain = kitOf(s, "dot", { steps: NO_STEPS });
    expect(plain).toEqual(kitOf(createProgress(), "dot"));
    expect([kit.value > plain.value, kit.chargeSeconds < plain.chargeSeconds, kit.hearts - plain.hearts, kit.speed > plain.speed]).toEqual([true, true, 1, true]);
    for (const c of ROSTER) {
      const { name, line, gain } = POWERS[c.id];
      expect(name, c.id).toMatch(/^[A-Z ]{6,14}$/);
      expect(line, c.id).toMatch(/^[A-Z ,]{10,36}$/);
      expect(gain.steps).toHaveLength(4);
      for (const u of UPGRADES) for (let i = 0; i <= u.prices.length; i += 1) expect(gainText(c.id, u.id, i)).toMatch(/^[+\d]/);
    }
  });
});

describe("heroes on the road and in the Daily Duel", () => {
  it("has no hero on the road and keeps every other item at its stars", () => {
    expect(ROAD.filter((u) => u.kind === "hero")).toEqual([]);
    expect(ROAD.find((u) => u.stars === 22).kind).toBe("thing");
    expect(ROAD.find((u) => u.stars === 65).kind).toBe("palette");
    const stars = ROAD.map((u) => u.stars);
    expect(stars).toEqual([4, 9, 15, 22, 30, 52, 65, 96, 114, 134, 156, 180, 210, 240]);
    const ids = (kind) => ROAD.filter((u) => u.kind === kind).map((u) => u.id).sort();
    expect(ids("map")).toEqual(["spire", "warehouse"]);
    expect(ids("thing")).toEqual(["light", "mill", "moon", "rocket", "ufo", "volcano"]);
    expect([...FREE.thing, ...ids("thing")].sort()).toEqual(THINGS.map((t) => t.id).sort()); // each toy has one way to it
    expect(ids("palette")).toEqual(["bone", "coral", "lavender", "lemon", "mint", "sky"]);
  });

  it("finds the road step of an item, and none for a hero", () => {
    expect(roadStep({ kind: "map", id: "spire" }).stars).toBe(52);
    for (const id of ["vector", "hoop", "ninja"]) expect(roadStep({ kind: "hero", id })).toBeNull();
  });

  it("keeps the bot of every past Daily Duel at its index", () => {
    // Indexes into DAILY_HEROES for 2026-12-01 and the 39 days after it, read from the v1 code.
    const V1_INDEXES = "1221213321211030102131030002010033130300";
    const day = (i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10);
    expect([...V1_INDEXES].map((_, i) => DAILY_HEROES.indexOf(dailyFor(day(i)).botHero)).join("")).toBe(V1_INDEXES);
    expect(dailyFor("2026-12-01")).toEqual({ day: "2026-12-01", number: 1, map: "warehouse", botHero: "clunk", rank: 3, twist: "boomer" });
    expect(DAILY_HEROES).toEqual(["dot", "clunk", "zip", "hoop"]);
    for (const id of DAILY_HEROES) expect(ROSTER.map((c) => c.id)).toContain(id);
  });
});

// The pace target of DDC 7.4, played through recordMatch. One session is 10 minutes (4 matches). Each day:
// matches as "W" or "L" on the next level with a creature, "D" = a Daily Duel win, "d" = a Daily Duel loss. Each match also
// has one locker, one pickup knockout and one clean round, so the daily goals move as they do in real play.
describe("pace of new heroes and cards (DDC 7.4)", () => {
  it("gives a new hero three times on day 1 and again on day 4, an upgrade in the first session, and a new card in each of the first 5 sessions", () => {
    const DAYS = [
      [["dot", "WLWL"], ["clunk", "WLWL"], ["zip", "WLWL"], ["hoop", "WLWL"], ["dot", "WLWL"]],
      [["nap", "DWLLWL"]],
      [["hoop", "dWLWLL"]],
      [["dot", "DWL"]],
      [["clunk", "DWL"]],
      [["nova", "dWWL"]],
      [["nova", "dWL"]],
    ];
    let s = createProgress();
    const owned = () => kindled(s);
    const news = {};
    const stars = [];
    const coins = [];
    const cardsPerSession = [];
    const given = []; // every card a match result or a secret gave, in order
    const play = (day, hero, code) => {
      const daily = "Dd".includes(code);
      const level = daily ? null : { n: s.levels.length + 1, rank: 0 };
      const extra = { daily, lockers: 1, pickupKos: 1, cleanRounds: 1, ...(level && { level, map: "tower" }) };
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
        coins.push(s.coins);
      });
      stars.push(s.stars);
    });
    // The star model: about 10 in the first 10 minutes, about 45 on day 1, about 130 by day 7.
    const near = (got, want) => expect(Math.abs(got - want) / want, `${got} stars, model ${want}`).toBeLessThanOrEqual(0.2);
    near(stars[0], 10);
    near(stars[1], 45);
    near(stars[7], 130);
    expect(news).toEqual({ "day 1 session 2": ["zip"], "day 1 session 3": ["hoop"], "day 1 session 5": ["nap"], "day 4 session 1": ["nova"] });
    expect(coins[0]).toBeGreaterThanOrEqual(60); // the first upgrade
    expect(cardsPerSession).toHaveLength(11);
    cardsPerSession.slice(0, 5).forEach((n, i) => expect(n, `new cards in session ${i + 1}`).toBeGreaterThanOrEqual(1));
    expect(new Set(given).size).toBe(given.length);
    expect(["creature.dot", "creature.clunk", ...given]).toEqual(s.cards);
  });
});

describe("cards of the Star Book (DDC 7.7)", () => {
  const ids = (kind) => CARDS.filter((c) => c.kind === kind).map((c) => c.id);
  const fresh = (extra) => ({ ...createProgress(), ...extra });

  it("has the cards of the table, each with one rule, a finish and a picture", () => {
    expect(ids("creature")).toEqual(ROSTER.map((c) => `creature.${c.id}`));
    expect(ids("moment")).toEqual([
      "moment.firstWin", "moment.flawless", "moment.wins10", "moment.wins50", "moment.wins100",
      "moment.rank2", "moment.rank3", "moment.rank4", "moment.rank5", "moment.rank6", ...ROSTER.map((c) => `moment.glowup.${c.id}`),
      "moment.shelf.rocky", "moment.shelf.shiny",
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
      if (c.kind === "creature") expect([c.finish, c.prop, c.look]).toEqual([null, null, null]);
      else {
        expect(FINISHES.includes(c.finish), c.id).toBe(true);
        expect([CARD_PROPS.includes(c.prop), Boolean(c.look), Boolean(c.robot)].filter(Boolean), c.id).toHaveLength(1); // a prop, the player's hero with new toys on it, or a robot
      }
      for (const id of c.look?.things ?? []) expect(THINGS.map((t) => t.id), c.id).toContain(id);
    }
    expect(cardDef("moment.junk")).toBeNull();
  });

  it("keeps the road cards and rank names equal to the road and the bot ranks", () => {
    expect(RANK_NAMES).toEqual(BOT_RANKS);
    const steps = ROAD;
    expect(ROAD_CARDS.flatMap((r) => r.items)).toEqual(steps.map((r) => `${r.kind}:${r.id}`));
    for (const card of ROAD_CARDS) {
      expect(card.stars, card.id).toBe(Math.max(...card.items.map((key) => steps.find((r) => `${r.kind}:${r.id}` === key).stars)));
    }
  });

  // [card, a state one short of the rule, a state that meets it]
  const RULES = [
    ...[["zip", 3], ["hoop", 6], ["nap", 10], ["nova", 15], ["ray", 20], ["gulp", 30]].map(([id, n]) => [`creature.${id}`, { levels: "2".repeat(n - 1) }, { levels: "2".repeat(n) }]),
    ["moment.firstWin", { wins: 0 }, { wins: 1 }],
    ["moment.flawless", { flawless: 0 }, { flawless: 1 }],
    ...[10, 50, 100].map((n) => [`moment.wins${n}`, { wins: n - 1 }, { wins: n }]),
    ...[2, 3, 4, 5, 6].map((n) => [`moment.rank${n}`, { bestRank: n - 2 }, { bestRank: n - 1 }]),
    ...ROSTER.map((c) => [`moment.glowup.${c.id}`, { heroWins: { [c.id]: 9 } }, { heroWins: { [c.id]: 10 } }]),
    ...["rocky", "shiny"].map((kin) => {
      const [last, ...others] = ROSTER.filter((c) => c.kin === kin && c.earn.kind !== "free").map((c) => `hero:${c.id}`);
      return [`moment.shelf.${kin}`, { unlocked: others }, { unlocked: [last, ...others] }];
    }),
    ...ROAD_CARDS.map((r) => [`road.${r.id}`, { stars: r.stars - 1 }, { stars: r.stars }]),
    ...[1, 7, 30].map((n) => [`daily.duels${n}`, { dailyPlays: n - 1 }, { dailyPlays: n }]),
    ...[10, 50].map((n) => [`daily.goals${n}`, { goalsDone: n - 1 }, { goalsDone: n }]),
    ...Object.values(EGGS).flat().map((e) => [`secret.${e.id}`, { eggs: [] }, { eggs: [e.id] }]),
    ...Object.values(EGGS).map(([a, b]) => [`secret.${a.id.split(".")[0]}.all`, { eggs: [a.id] }, { eggs: [a.id, b.id] }]),
  ];

  it("has a rule case for every card", () => {
    expect([...RULES.map(([id]) => id), "creature.dot", "creature.clunk"].sort()).toEqual(CARDS.map((c) => c.id).sort());
    expect(cardsEarned(createProgress())).toEqual(["creature.dot", "creature.clunk"]);
    expect(createProgress().cards).toEqual(["creature.dot", "creature.clunk"]); // owned from the start, so never new
  });

  it.each(RULES)("earns %s by its rule and not before", (id, short, met) => {
    const card = cardDef(id);
    expect(cardsEarned(fresh(short))).not.toContain(id);
    expect(cardProgress(fresh(short), card).count).toBeLessThan(card.target);
    expect(cardsEarned(fresh(met)).filter((c) => c === id)).toEqual([id]);
    expect(cardProgress(fresh(met), card)).toEqual({ count: card.target, target: card.target });
  });

  it("gives the same cards for the same state, and changes nothing in it", () => {
    const s = fresh({ wins: 55, stars: 120, bestRank: 4, eggs: ["spire.clock", "spire.cuckoo"], heroWins: { clunk: 12 } });
    const before = copy(s);
    expect(cardsEarned(s)).toEqual(cardsEarned(copy(s)));
    expect(s).toEqual(before);
    const result = win({ daily: true, botHero: "zip" });
    expect(recordMatch(s, result, DAY)).toEqual(recordMatch(s, result, DAY));
    expect(s).toEqual(before);
  });

  it("lets the hero card follow kindled() and nothing else", () => {
    const states = [{}, { wins: 1 }, { levels: "111111" }, { unlocked: ["hero:hoop"] }, { levels: "3".repeat(30), eggs: ["depot.chicken"] }];
    for (const extra of states) {
      const s = fresh(extra);
      expect(cardsEarned(s).filter((id) => id.startsWith("creature."))).toEqual(kindled(s).map((id) => `creature.${id}`));
    }
  });

  it("gives each card its finish; a hero card turns gold at 10 wins and glows at 50", () => {
    const of = (finish) => CARDS.filter((c) => c.finish === finish).map((c) => c.id);
    expect(of("glow")).toEqual(["moment.wins100", "moment.rank6", "moment.shelf.rocky", "moment.shelf.shiny", "daily.duels30"]);
    expect(of("gold")).toEqual([
      "moment.wins10", "moment.wins50", "moment.rank4", "moment.rank5", ...ROSTER.map((c) => `moment.glowup.${c.id}`),
      "daily.duels7", "daily.goals50", "secret.tower.all", "secret.depot.all", "secret.spire.all",
    ]);
    const clunk = cardDef("creature.clunk");
    const finish = (n, id = "clunk") => cardFinish(fresh({ wins: 500, heroWins: { [id]: n } }), clunk);
    expect([0, 9, 10, 49, 50, 400].map((n) => finish(n))).toEqual(["plain", "plain", "gold", "gold", "glow", "glow"]);
    expect(finish(80, "zip")).toBe("plain"); // only wins with this hero count
    expect(cardFinish(fresh({ heroWins: { clunk: 80 } }), cardDef("moment.firstWin"))).toBe("plain");
  });

  it("has a full family card (glow) only for a family of two or more", () => {
    const table = makeCards(ROSTER.map((c) => ({ ...c, kin: ["clunk", "hoop"].includes(c.id) ? "pair" : c.id })));
    const shelf = table.filter((c) => c.id.startsWith("moment.shelf."));
    expect(shelf.map((c) => [c.id, c.finish, c.target])).toEqual([["moment.shelf.pair", "glow", 2]]);
    expect(cardsEarned(fresh({ levels: "11111" }), table)).not.toContain("moment.shelf.pair");
    expect(cardsEarned(fresh({ levels: "111111" }), table)).toContain("moment.shelf.pair");
  });

  it("returns the new cards of a match once, with their date", () => {
    const first = recordMatch(createProgress(), win({ botScore: 0, rounds: [true, true, true] }), DAY);
    expect(first.summary.cards).toEqual(["moment.firstWin", "moment.flawless", "moment.rank2"]);
    expect(first.state.cards).toEqual(["creature.dot", "creature.clunk", ...first.summary.cards]);
    expect(first.state.cardDates).toEqual(Object.fromEntries(first.summary.cards.map((id) => [id, DAY])));
    expect(first.state.newCards).toEqual([]);
    const second = recordMatch(first.state, win({ botScore: 0, rounds: [true, true, true] }), "2026-12-10");
    for (const id of second.summary.cards) expect(first.state.cards).not.toContain(id);
    expect(second.summary.cards).toContain("moment.rank3");
    expect(second.state.cardDates["moment.firstWin"]).toBe(DAY);
  });

  it("gives a road card with its last step", () => {
    const at = (stars) => {
      const s = openDay(normalizeProgress({ version: 2, stars, matches: 20, wins: 9, bestRank: 5 }), DAY);
      s.goals.ids = []; // match stars only
      s.cards = cardsEarned(s);
      return recordMatch(s, loss(), DAY).summary;
    };
    expect(at(3).unlocked.map((u) => u.id)).toContain("moon");
    expect(at(3).cards).toEqual([]); // the mint step is still open
    expect(at(8).cards).toEqual(["road.firstSteps"]);
    expect(at(14).cards).toEqual(["road.depot"]);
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

  it("holds back the card of a hero that cannot be drawn yet", () => {
    const s = normalizeProgress({ version: 2, levels: "1".repeat(30), heroWins: { gulp: 10 } });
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
      "creature.dot", "creature.clunk", "creature.zip", "creature.hoop", ...["nap", "nova"].filter(ready).map((id) => `creature.${id}`), "moment.shelf.rocky",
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
      "creature.clunk", "creature.dot", "creature.hoop", "creature.zip", "moment.firstWin", "moment.rank2", "moment.rank3", "moment.rank4",
      "moment.wins10", "road.capStand", "road.depot", "road.firstSteps", "road.spire", "secret.tower.mug",
    ]);
  });

  it("shows the hints of a secret after 5 and 15 matches on its map", () => {
    const honk = cardDef("secret.depot.forklift");
    const hints = (n) => cardHints(fresh({ mapMatches: { warehouse: n, tower: 99 } }), honk);
    expect([0, 4, 5, 14, 15, 90].map((n) => hints(n).length)).toEqual([0, 0, 1, 1, 2, 2]);
    expect(hints(15)).toEqual(["LOOK ON THE GROUND FLOOR", "SHOOT ONE TRUCK 3 TIMES IN A ROUND"]);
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

// DDC 7.9: the night lights open at 10 wins with one hero, the switch in the workshop puts it on with a 0.6 s trim moment, and it
// changes nothing in play.
describe("night lights (DDC 7.9)", () => {
  let store;
  beforeEach(() => {
    store = new Map();
    globalThis.localStorage = { setItem: (k, v) => store.set(String(k), String(v)), getItem: (k) => store.get(String(k)) ?? null };
  });

  // The workshop without a browser, on COLOURS: `texts()` draws one frame and returns its texts; `tap` goes through the pointer path.
  function workshop(state = {}, roster = ROSTER) {
    saveProgress({ ...createProgress(), ...state });
    const s = new WorkshopScene(roster);
    s.onEnter({ viewWidth: 891, viewHeight: 411 }, { payload: { tab: "palette" } });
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

  it.each(ROSTER.map((c) => [c.id]))("opens the night lights of %s at 10 wins with it, not at 9 and not with other wins", (id) => {
    const other = ROSTER.find((c) => c.id !== id).id;
    const at = (wins, more = {}) => ({ ...createProgress(), wins: 99, heroWins: { [other]: 50, [id]: wins }, ...more });
    expect(glowUpOpen(at(9), id)).toBe(false);
    expect(glowUpOpen(at(10), id)).toBe(true);
    // the same moment as its card (the hook): their card is earned exactly when they open
    for (const n of [9, 10]) expect(cardsEarned(at(n)).includes(glowUpCardId(id)), `${id} ${n}`).toBe(glowUpOpen(at(n), id));
    expect(glowUpOfCard(glowUpCardId(id))).toBe(id);
    expect(glowUpCard(id).rule).toBe(`WIN 10 MATCHES WITH ${ROSTER.find((c) => c.id === id).name.toUpperCase()}`);
    // the switch
    expect(switchGlowUp(at(9), id, true)).toEqual(at(9));
    const on = switchGlowUp(at(10), id, true);
    expect([on.glowUps, wearsGlowUp(on, id)]).toEqual([[id], true]);
    expect(switchGlowUp(on, id, true).glowUps).toEqual([id]);
    expect(wearsGlowUp(switchGlowUp(on, id, false), id)).toBe(false);
    // a save that lists it without the wins (an edited or older save) does not wear it
    expect(wearsGlowUp(at(9, { glowUps: [id] }), id)).toBe(false);
  });

  it("opens with the 10th win in a match with that hero, with its card", () => {
    let s = createProgress();
    for (let i = 1; i <= 10; i += 1) {
      const r = recordMatch(s, win(), DAY);
      s = r.state;
      expect(glowUpOpen(s, "dot"), `win ${i}`).toBe(i >= 10);
      expect(r.summary.cards.includes("moment.glowup.dot"), `win ${i}`).toBe(i === 10);
    }
    expect(glowUpOpen(s, "clunk")).toBe(false);
    expect([glowUpOfCard("moment.wins10"), glowUpOfCard("creature.dot"), glowUpOfCard("nope")]).toEqual([null, null, null]);
  });

  // The lights are a gift of the match that opens them: Result and Home read it from here.
  it("names the night lights last among the gifts of the match that opens them, once, and never stores them", () => {
    const at = (extra) => ({ ...openDay(createProgress(), DAY), tutorialDone: true, matches: 20, ...extra });
    const gifts = (p, result = win()) => recordMatch(p, result, DAY).summary.unlocked.map((u) => `${u.kind}:${u.id}`);
    const near = at({ stars: 14, levels: "22", heroWins: { dot: 9 } });
    // the third level opens ZIP, the stars bring the DEPOT, and it is the tenth win with DOT
    const r = recordMatch(near, win({ level: { n: 3, rank: 0 } }), DAY);
    expect(r.summary.unlocked).toMatchObject([{ kind: "map", id: "warehouse" }, { kind: "hero", id: "zip" }, { kind: "night", id: "dot" }]);
    expect(r.state.unlocked.join()).not.toContain("night");
    expect(isUnlocked(r.state, "night", "dot")).toBe(true);
    expect(r.state.glowUps).toEqual([]); // a tap turns them on
    expect(r.state.seen).toEqual([]);
    // not again, not for a loss, not for wins with another hero, not before the tenth
    expect(gifts(r.state).join()).not.toContain("night");
    expect(gifts(near, loss()).join()).not.toContain("night");
    expect(gifts({ ...near, equipped: { ...near.equipped, hero: "clunk" } }).join()).not.toContain("night");
    expect(gifts(at({ heroWins: { dot: 8 } })).join()).not.toContain("night");
  });

  it("counts them as owned only for a hero that is open", () => {
    const p = { ...createProgress(), heroWins: { dot: 10, clunk: 9, gulp: 10 } };
    expect(["dot", "clunk", "gulp"].map((id) => isUnlocked(p, "night", id))).toEqual([true, false, false]);
    expect(isUnlocked({ ...p, unlocked: ["hero:gulp"] }, "night", "gulp")).toBe(true);
  });

  it("puts the switch, or the three buttons of a toy, on the bottom line beside PLAY with the touch rules", () => {
    for (const kind of ["upgrades", "thing", "palette", "design"]) {
      const b = buildWorkshopLayout(kind);
      expect(b.items.map((it) => it.id)).toEqual(itemsOf(kind));
      const line = kind === "thing" ? [b.small, b.big, b.off] : kind === "upgrades" ? [] : [b.glow];
      const rects = [FRAME.back, FRAME.tool, b.prev, b.next, b.play, ...line, ...b.tabs.map((t) => t.rect), ...b.items.map((t) => t.rect)];
      for (const r of rects) {
        expect(r.x + r.width, `${kind} ${JSON.stringify(r)}`).toBeLessThanOrEqual(DESIGN_BOX.width - SPACE.insetX);
        expect(r.y + r.height, `${kind} ${JSON.stringify(r)}`).toBeLessThanOrEqual(DESIGN_BOX.height - SPACE.insetBottom);
        expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(HIT.touch);
      }
      for (const [i, r] of rects.entries()) for (const o of rects.slice(i + 1)) {
        const gap = Math.max(r.x - (o.x + o.width), o.x - (r.x + r.width), r.y - (o.y + o.height), o.y - (r.y + r.height));
        expect(gap, `${kind} ${JSON.stringify([r, o])}`).toBeGreaterThanOrEqual(HIT.touchGap - 1e-6);
      }
    }
  });

  it("shows the lock and the wins before 10 wins; a tap shows the look and the rule and saves nothing", () => {
    const { s, texts, tap } = workshop({ heroWins: { dot: 9 } });
    expect(texts()).toEqual(expect.arrayContaining(["NIGHT LIGHTS", "9 / 10 WINS"]));
    expect(texts()).not.toContain("OFF");
    tap("glow");
    expect(s.peek).toBe(true);
    expect(texts()).toEqual(expect.arrayContaining(["DOT AT NIGHT", "WIN 10 MATCHES WITH DOT", "9 / 10 WINS"]));
    expect(loadProgress().glowUps).toEqual([]);
    tap("glow");
    expect(s.peek).toBe(false);
    tap("glow");
    tap("next");
    expect([s.peek, loadProgress().equipped.hero]).toEqual([false, "clunk"]);
  });

  it.each([["palette"], ["design"]])("ends the preview of a locked %s on a tap of the locked switch: one look, one rule", (tab) => {
    const { s, texts, tap } = workshop({ heroWins: { dot: 7 } });
    if (s.tab !== tab) tap(`tab:${tab}`); // the lit tab is no control
    tap(`item:${s.box.items[1].id}`); // the first one after OWN is locked
    expect(texts().some((t) => /^(GET \d+ STARS|BEAT LEVEL \d+)$/.test(t))).toBe(true);
    tap("glow");
    expect([s.preview, s.peek]).toEqual([null, true]);
    const frame = texts();
    expect(frame.filter((t) => /^(GET|BEAT|WIN) /.test(t))).toEqual(["WIN 10 MATCHES WITH DOT"]);
    expect(frame).toContain("DOT AT NIGHT");
    expect(frame.filter((t) => t.startsWith("7 / 10"))).toHaveLength(1); // the count shows in the switch only
    expect(frame.filter((t) => t === "ON")).toHaveLength(1); // the colour or design in use; a locked switch never says ON
  });

  it("switches it on and off at 10 wins, saved, with a trim moment each time", () => {
    const { s, texts, tap } = workshop({ heroWins: { dot: 10 }, seen: ["night:dot"] });
    expect(texts()).toEqual(expect.arrayContaining(["NIGHT LIGHTS", "OFF"]));
    tap("glow");
    expect([loadProgress().glowUps, s.trimTo]).toEqual([["dot"], true]);
    expect(texts()).toContain("ON");
    expect(s.trimTo).toBe(null); // the frame handed it to the hero layer
    tap("glow");
    expect([loadProgress().glowUps, s.trimTo]).toEqual([[], false]);
    expect(texts().join()).not.toMatch(/NOT SAVED|undefined|NaN/);
  });

  it("hands the look and the trim to the hero layer with the actor: the trim once, a previewed hero plain", () => {
    const { s, texts, tap } = workshop({ heroWins: { dot: 10 }, glowUps: ["dot"] });
    const entries = [];
    s.renderHeroes = (_game, _rig, list) => entries.push(...list);
    texts();
    expect(entries.at(-1)).toMatchObject({ slot: "workshop", heroId: heroLookId("dot", firstWorld("dot")), glowUp: true, trim: undefined });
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
    tap("next"); // another hero has its own switch
    texts();
    expect(entries.at(-1).glowUp).toBe(false);
    expect(entries.at(-1).heroId.split("~")[0]).toBe("clunk");
  });

  it("shows the switch on COLOURS and DESIGNS only", () => {
    const { s, texts, tap } = workshop({ heroWins: { dot: 10 } });
    for (const [tab, shown] of [["upgrades", false], ["palette", true], ["thing", false], ["design", true]]) {
      tap(`tab:${tab}`);
      expect([tab, texts().includes("NIGHT LIGHTS"), s.controls.some((c) => c.id === "glow")]).toEqual([tab, shown, shown]);
    }
  });

  it("says NOT SAVED ON THIS PHONE when the phone refuses the switch or a pick", () => {
    const { texts, tap } = workshop({ heroWins: { dot: 10 } });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    localStorage.setItem = () => {
      throw new Error("full");
    };
    const said = () => texts().filter((t) => ["NOT SAVED", "ON THIS PHONE"].includes(t)); // two lines, between the arrows
    tap("glow");
    expect(said()).toEqual(["NOT SAVED", "ON THIS PHONE"]);
    tap("tab:thing");
    tap("item:shroom");
    expect(said()).toEqual(["NOT SAVED", "ON THIS PHONE"]);
    localStorage.setItem = (k, v) => store.set(String(k), String(v));
    tap("off");
    expect(texts()).not.toContain("NOT SAVED ON THIS PHONE");
    warn.mockRestore();
  });

  it("keeps the hero the phone has when the next one is not stored: PLAY names the one the match starts with", () => {
    const { s, texts, tap } = workshop({ heroWins: { dot: 10 } });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    localStorage.setItem = () => { throw new Error("full"); };
    tap("next");
    expect(s.hero).toBe("dot");
    expect(texts()).toEqual(expect.arrayContaining(["NOT SAVED", "LEVEL 1 · AS DOT"]));
    localStorage.setItem = (k, v) => store.set(String(k), String(v));
    tap("next");
    expect(s.hero).toBe("clunk");
    expect(texts()).toContain("LEVEL 1 · AS CLUNK");
    expect(texts()).not.toContain("NOT SAVED");
    warn.mockRestore();
  });

  it("keeps coins, steps, colour, toys and lights as the phone has them when it refuses to save, and cheers for nothing", () => {
    const { s, tap } = workshop({ heroWins: { dot: 10 }, coins: 500, unlocked: ["palette:mint", "thing:moon"] });
    vi.spyOn(console, "warn").mockImplementation(() => {});
    tap("tab:thing");
    tap("item:shroom");
    const { setItem } = localStorage;
    const kept = JSON.stringify(loadProgress());
    const same = (what) => expect(JSON.stringify(s.progress), what).toBe(kept);
    const sounds = [];
    s.sound = (name) => sounds.push(name);
    localStorage.setItem = () => { throw new Error("full"); };
    tap("off");
    same("the toy stays on");
    expect([s.toy, s.placed?.id]).toEqual(["shroom", "shroom"]);
    tap("item:moon");
    same("no new toy");
    expect(s.toy).toBe("shroom"); // the buttons stay with the toy that is there
    const from = JSON.stringify(s.world);
    s.dress({ ...s.world, things: [] }, false); // a finger moves it
    expect(JSON.stringify(s.world)).not.toBe(from);
    s.drag = { toy: "shroom", moved: true };
    s.dropDrag();
    same("a toy goes back when it is let go");
    tap("tab:palette");
    tap("item:mint");
    same("the colour");
    tap("glow");
    same("the lights");
    expect(s.trimTo).toBeNull();
    tap("tab:upgrades");
    tap("item:hearts");
    same("the coins and the steps");
    expect([s.bought, s.notSaved, sounds]).toEqual([null, true, ["pod_locked"]]);
    localStorage.setItem = setItem;
    tap("item:hearts");
    expect([Boolean(s.bought), s.notSaved, sounds.at(-1), s.progress.coins < 500, loadProgress().coins]).toEqual([true, false, "upgrade", true, s.progress.coins]);
  });

  it("stands a little smaller while it cheers, so the bar stays clear, and grows back", () => {
    const { s, tap } = workshop({ coins: 500 });
    let clock = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => clock);
    const run = (ms) => { for (let t = 0; t < ms; t += 16) { clock += 16; s.update(0.016); } };
    tap("tab:upgrades");
    run(1000);
    const { rig } = s;
    tap("item:speed");
    run(500);
    expect(s.rig).toBeLessThan(rig * 0.96);
    run(MOTION.cheerMs + 1000);
    expect(s.rig).toBeCloseTo(rig, 1);
  });

  it("paints no toy buttons while the tab of a locked toy fades out", () => {
    const { s, tap } = workshop({});
    s.game.travel = (_name, _payload, o) => { o.change(); return true; };
    const painted = [];
    s.drawToyButtons = (_ctx, _controls, toy) => painted.push(toy?.id ?? null);
    tap("tab:thing");
    tap("item:shroom");
    const locked = s.box.items.find((it) => !isUnlocked(s.progress, "thing", it.id)).id;
    tap("tab:palette");
    painted.length = 0;
    tap("tab:upgrades"); // draws the first frame of the fade from COLOURS
    expect(painted.every((id) => id === "shroom")).toBe(true);
    tap("tab:thing");
    tap(`item:${locked}`);
    painted.length = 0;
    tap("tab:palette");
    s.left.atMs = performance.now();
    s.render(new Proxy({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), measureText: (t) => ({ width: t.length * 6 }), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) }, { get: (o, k) => o[k] ?? (() => {}), set: () => true }), 1, null);
    expect(painted.every((id) => id === null)).toBe(true);
    expect(painted.length).toBeGreaterThan(0);
  });

  it("offers no buttons of another toy while a locked one stands on the stage", () => {
    const { s, texts, tap } = workshop({});
    tap("tab:thing");
    tap("item:shroom");
    expect(texts()).toContain("TAKE OFF");
    const locked = s.box.items.find((it) => !isUnlocked(s.progress, "thing", it.id)).id;
    tap(`item:${locked}`);
    expect(texts()).not.toContain("TAKE OFF");
    const before = JSON.stringify(loadProgress().worlds);
    for (const id of ["small", "big", "off"]) tap(id);
    expect(JSON.stringify(loadProgress().worlds)).toBe(before);
    tap("item:shroom");
    expect(texts()).toContain("TAKE OFF");
  });

  it("changes no gameplay number: the same match result with them on", () => {
    const base = { ...createProgress(), heroWins: { dot: 12 } };
    const plain = recordMatch(base, win(), DAY);
    const glowing = recordMatch({ ...base, glowUps: ["dot"] }, win(), DAY);
    expect(glowing.summary).toEqual(plain.summary);
    expect({ ...glowing.state, glowUps: [] }).toEqual(plain.state);
  });
});

// The world that a player builds on a hero: hero/dots/world.js has its rules, the save keeps its code.
describe("the world of a hero", () => {
  const full = (extra = {}) => normalizeProgress({ version: 2, stars: 240, levels: "3".repeat(100), bestRank: 5, newCards: [], ...extra });

  it("gives Dot a house and a tree at the start, and the other heroes their own bare planet", () => {
    const s = createProgress();
    expect(s.worlds).toEqual({});
    expect(worldOf(s, "dot").things.map((t) => t.id)).toEqual(["house", "tree"]);
    for (const { id } of ROSTER.slice(1)) expect(worldOf(s, id)).toMatchObject({ colour: "default", design: 0, things: [] });
  });

  it("round-trips a world through its code, and reads nothing from a code that is none", () => {
    let world = { ...firstWorld("clunk"), colour: "bone", design: 6 };
    for (const [i, t] of THINGS.entries()) world = sizeThing(addThing(world, t.id), t.id, (i % 3) + 1);
    const code = encodeWorld(world);
    expect(code).toMatch(/^[\w-]{29}$/);
    expect(decodeWorld(code)).toEqual(world);
    for (const bad of [null, undefined, "", "A", "AAB", "zA", "Az", "AA###", `${code}AAA`, `AA${code.slice(2, 5).repeat(2)}`]) expect(decodeWorld(bad), String(bad)).toBeNull();
  });

  it("keeps a world only when all of it is earned and it is not grown too far", () => {
    const s = createProgress();
    const bare = firstWorld("clunk");
    const tree = addThing(bare, "tree");
    expect(worldOf(dressWorld(s, "clunk", tree), "clunk")).toEqual(tree);
    expect(dressWorld(s, "clunk", addThing(bare, "rocket"))).toBe(s);
    expect(dressWorld(s, "clunk", { ...bare, colour: "mint" })).toBe(s);
    expect(dressWorld(s, "clunk", { ...bare, design: 1 })).toBe(s);
    const grown = (size, more) => sizeThing(addThing(sizeThing(tree, "tree", 3), "house"), "house", size, more);
    expect([growsOf(s), growsUsed(grown(1)), growsUsed(grown(2))]).toEqual([2, 2, 3]);
    expect(dressWorld(s, "clunk", grown(1))).not.toBe(s);
    expect(dressWorld(s, "clunk", grown(2))).toBe(s);
  });

  it("lets the toys grow with each bot rank and each champion of the ladder", () => {
    const s = createProgress();
    expect(growsOf({ ...s, bestRank: 3 })).toBe(5);
    expect(growsOf({ ...s, levels: "3".repeat(29) })).toBe(4);
    expect(growsOf(full())).toBe(2 + 10 + 5);
    expect(growsOf({ ...full(), levels: "3".repeat(1000) })).toBe(THINGS.length * 2);
  });

  it("gives the designs with the champions, once, also to a save from before them", () => {
    const at = (n) => normalizeProgress({ version: 2, levels: "3".repeat(n), newCards: [] }).unlocked.filter((k) => k.startsWith("design:"));
    expect([0, 9, 10, 20, 49, 50, 100].map((n) => at(n).length)).toEqual([0, 0, 1, 2, 3, 4, 6]);
    expect(itemsOf("design")).toEqual(DESIGNS.map((_, i) => i));
    for (const [i, d] of DESIGNS.entries()) expect(isUnlocked(full(), "design", i), d.name).toBe(true);
  });

  it("drops a broken world from a save and keeps the others", () => {
    const code = encodeWorld(addThing(firstWorld("clunk"), "shroom"));
    const s = normalizeProgress({ version: 2, newCards: [], worlds: { lug: code, dot: "??", nobody: code, zip: 4 } });
    expect(s.worlds).toEqual({ clunk: code });
    expect(worldOf(s, "dot")).toEqual(firstWorld("dot"));
  });
});

describe("the last Star Road step (T-217)", () => {
  beforeEach(() => {
    const store = new Map();
    globalThis.localStorage = { setItem: (k, v) => store.set(String(k), String(v)), getItem: (k) => store.get(String(k)) ?? null };
  });
  const last = ROAD.at(-1);

  it("gives the UFO at 240 stars, and the road end card names it", () => {
    expect(last).toEqual({ stars: 240, kind: "thing", id: "ufo" });
    expect(itemName("thing", last.id)).toBe("UFO");
    expect(ROAD_CARDS.find((r) => r.id === "roadsEnd").items).toEqual(["palette:bone", "thing:ufo"]);
    const { state, summary } = recordMatch(normalizeProgress({ version: 2, stars: 238, newCards: [] }), win(), DAY);
    expect(summary.unlocked).toContainEqual(last);
    expect(isUnlocked(state, "thing", "ufo")).toBe(true);
    expect(isUnlocked(normalizeProgress({ version: 2, stars: 250, newCards: [] }), "thing", "ufo")).toBe(true); // a later road step reaches an old save
    expect(state.cards).toContain("road.roadsEnd");
  });

  it("turns the caps of an old save into toys, and drops NO CAP", () => {
    const old = { ...copy(V1), stars: 0, unlocked: ["palette:bone", "hat:none", "hat:fez", "hat:crown"], equipped: { hero: "pudd", hat: "none", palette: "bone", map: "tower" } };
    for (const raw of [old, { ...old, version: 2, newCards: [] }]) {
      const s = normalizeProgress(raw);
      expect(s.unlocked.filter((k) => !k.startsWith("hero:"))).toEqual(["palette:bone", "thing:rocket", "thing:ufo"]);
      expect(worldOf(s, "dot")).toMatchObject({ colour: "bone", things: firstWorld("dot").things });
    }
    expect(itemsOf("thing")).toEqual(THINGS.map((t) => t.id));
    expect(itemsOf("palette")).toEqual(Object.keys(COLOURS));
  });

  it("draws every tab of the workshop for a new save and for an old one", () => {
    for (const state of [createProgress(), normalizeProgress({ ...copy(V1), stars: 250, equipped: { hero: "pudd", hat: "crown" } })]) {
      saveProgress(state);
      const s = new WorkshopScene();
      s.onEnter({ viewWidth: 891, viewHeight: 411 });
      const sprite = new Proxy({}, { get: () => () => {} });
      vi.stubGlobal("document", { getElementById: () => null, createElement: () => ({ getContext: () => sprite }) });
      for (const [tab, name] of [["upgrades", "HEARTS"], ["thing", "UFO"], ["palette", "GALAXY"], ["design", "ZIGZAG"]]) {
        s.setTab(tab);
        const out = [];
        const ctx = new Proxy({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), measureText: (t) => ({ width: t.length * 6 }), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) }, {
          get: (o, k) => (k === "fillText" ? (t) => out.push(t) : o[k] ?? (() => {})), set: () => true,
        });
        expect(() => s.render(ctx, 1, null)).not.toThrow();
        expect(out).toContain(name);
        expect(out.join()).not.toMatch(/undefined|NaN/);
      }
    }
  });
});

describe("challenge a friend", () => {
  const duel = { map: "spire", botHero: "zip", botRank: 3, twist: "flares", score: [3, 1], rounds: [true, false, true, true] };

  it("round-trips a duel through its link and reads it from the page address", () => {
    const code = encodeChallenge(duel);
    expect(code).toBe("1.spire.zip.3.flares.31.1011");
    expect(decodeChallenge(code)).toEqual(duel);
    const link = challengeLink(duel, "https://example.test/play/");
    expect(link).toBe(`https://example.test/play/#c=${code}`);
    expect(challengeFromHash(new URL(link).hash)).toEqual(duel);
    expect(decodeChallenge(encodeChallenge({ ...duel, twist: null }))?.twist).toBe(null);
  });

  it("still opens a link from the time before the Dot family, with the hero in the same place", () => {
    for (const old of ["1.spire.fizz.3.flares.31.1011", "1.spire.ninja.3.flares.31.1011"]) expect(decodeChallenge(old), old).toEqual(decodeChallenge("1.spire.zip.3.flares.31.1011"));
  });

  it("refuses a link that is not a whole first-to-3 result", () => {
    for (const bad of [
      "", "2.spire.zip.3.flares.31.1011", "1.moon.zip.3.x.31.1011", "1.spire.nobody.3.x.31.1011", "1.spire.zip.9.x.31.1011",
      "1.spire.zip.3.party.31.1011", "1.spire.zip.3.x.21.101", "1.spire.zip.3.x.13.1011", "1.spire.zip.3.x.31.1110", "1.spire.zip.3.x.33.111000",
    ]) expect(decodeChallenge(bad), bad).toBe(null);
  });

  // The friend plays with the upgrades that made the score, so both have the same match.
  it("carries the upgrades of the hero at the end of a link, only when it has some", () => {
    const upgrades = { power: 2, charge: 0, hearts: 1, speed: 3 };
    const level = { level: 24, ease: 2, botHeroes: rivalCreatures(levelFor(24), "dot"), score: [3, 1], rounds: [true, false, true, true] };
    for (const c of [duel, level]) {
      const code = encodeChallenge(c);
      expect(encodeChallenge({ ...c, ...withUpgrades(NO_STEPS) })).toBe(code);
      expect(decodeChallenge(code)).not.toHaveProperty("upgrades");
      const upgraded = encodeChallenge({ ...c, ...withUpgrades(upgrades) });
      expect(upgraded).toBe(`${code}.2013`);
      expect(decodeChallenge(upgraded)).toEqual({ ...decodeChallenge(code), upgrades });
      expect(decodeChallenge(`${code}.0000`)).toEqual(decodeChallenge(code));
      for (const bad of ["", "201", "20131", "0-0-96-0", "2x13", "2 13", "-100", "2013.1", "2-0-1-3", "10000-0-0-0", "01-0-0-0", "1-2-3", "1-2-3-4-5", "12--1-3", "12-0-96-3"]) expect(decodeChallenge(`${code}.${bad}`), bad).toBe(null);
      // upgrades have no end: steps past 9 travel with "-" between them, and come back the same
      const far = { power: 12, charge: 3, hearts: 1, speed: 10 };
      expect(encodeChallenge({ ...c, ...withUpgrades(far) })).toBe(`${code}.12-3-1-10`);
      expect(decodeChallenge(`${code}.12-3-1-10`)).toEqual({ ...decodeChallenge(code), upgrades: far });
      expect(decodeChallenge(`${code}.4000`).upgrades).toEqual({ power: 4, charge: 0, hearts: 0, speed: 0 });
    }
  });

  it("says what beats it and judges the result by the margin", () => {
    expect(goalLine(duel)).toBe("BEAT IT: WIN 3\u20130");
    expect(goalLine({ ...duel, score: [3, 0] })).toBe("WIN 3\u20130 TOO");
    expect(goalLine({ ...duel, score: [3, 2] })).toBe("BEAT IT: WIN 3\u20131 OR BETTER");
    expect(goalLine({ ...duel, score: [2, 3] })).toBe("BEAT IT: WIN THE MATCH");
    expect(goalLine({ ...duel, score: [0, 3] })).toBe("BEAT IT: SCORE 1 OR WIN");
    expect(verdict(duel, 3, 0)).toBe("YOU BEAT IT");
    expect(verdict(duel, 3, 1)).toBe("JUST AS GOOD");
    expect(verdict(duel, 3, 2)).toBe("NOT BEATEN YET");
  });

  it("shares no personal data, and the Daily card carries its duel as a link", () => {
    const text = challengeText(duel, "https://example.test/play/#c=x");
    expect(text.split("\n")).toEqual(["LIGHTS OUT! · CHALLENGE", "WON 3-1 · SPIRE · VS RANGER ZIP · FLARE NIGHT", "🟥🟦🟥🟥", "Can you beat it? https://example.test/play/#c=x"]);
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
      expect(l.rivals.length, why).toBe(KINDS[l.kind] === "TWO ROBOTS" ? 2 : l.champion ? l.champion.count : 1);
      for (const r of l.rivals) {
        expect(r.power, why).toBeGreaterThanOrEqual(POWER_MIN);
        expect(r.power, why).toBeLessThanOrEqual(POWER_MAX);
        // A robot never has more hearts than the hero the economy expects there (T-420: they grow slower).
        if (!l.champion) expect(r.hp, why).toBeLessThanOrEqual((FIGHTER.hp + kitOf(null, "dot", { steps: modelSteps(l.chapter + 1, false) }).hearts) * armDamage(modelArm(l.chapter + 1, false))); // in hits of its weapon (T-421)
      }
      // A champion has more hearts than the player: one alone, or the two together.
      if (l.champion) expect(l.rivals.reduce((sum, r) => sum + r.hp, 0), why).toBeGreaterThan(FIGHTER.hp);
      const foes = rivalCreatures(l, "dot");
      expect(foes, why).toHaveLength(l.rivals.length);
      expect(foes, why).not.toContain("dot");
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
    // T-399 changed the champions of rules 3 before any build with rules 3 was public (harness/evidence/T-399/tuning.md).
    // T-460 (rules 6): the first island became a tour of maps, robots of 4 hearts, the first champion eases a heart.
    // 2026-12-28 (first kids test): the house of the door maps has fewer rooms and its doors go only up and down. Links
    // still open their level, on the simpler house; the rules stay, so no shared link turns "too old".
    expect([LEVEL_RULES, hashString(digest)]).toEqual([7, 2946445377]);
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
      const [first, last] = [levelFor(n), easedLevel(n, 6)].map((l) => l.rivals[0].hp + l.rivals[0].power + l.rush); // a RUSH sends fewer (T-470)
      expect(last, `level ${n}`).toBeLessThan(first);
      expect(easedLevel(n, 6).rivals[0].hp).toBeGreaterThanOrEqual(1);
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

  // PLAY of Home, of the road, of the hall, of the hero page and of Result.
  it("PLAY of the menu starts the next level, or the tutorial that was asked for again, and says which", () => {
    const store = new Map();
    globalThis.localStorage = { setItem: (k, v) => store.set(String(k), String(v)), getItem: (k) => store.get(String(k)) ?? null, removeItem: (k) => store.delete(String(k)) };
    for (const [more, word, payload] of [
      [{ levels: "33", tutorialDone: true, playMode: "duel" }, "LEVEL 3", { level: 3 }], // also after a free duel
      [{ levels: "", tutorialDone: false }, "LEVEL 1", { level: 1 }],
      [{ levels: "33", tutorialDone: false }, "TUTORIAL", { daily: false, map: "tower", botRank: 0 }],
    ]) {
      saveProgress({ ...createProgress(), ...more });
      expect(playStarts(loadProgress())).toEqual({ level: payload.level ?? null, word });
      expect(nextMatch()).toEqual(payload);
      expect(loadProgress().playMode).toBe("levels");
    }
  });

  it("carries a level in a challenge link: the same map, rivals and weakness for the friend", () => {
    const played = { level: 24, ease: 2, botHeroes: rivalCreatures(levelFor(24), "dot"), score: [3, 1], rounds: [true, false, true, true] };
    const code = encodeChallenge(played);
    expect(code).toBe(`2.7.24.2.${played.botHeroes.join("-")}.31.1011`);
    const c = challengeFromHash(new URL(challengeLink(played, "https://example.test/play/")).hash);
    expect(c).toMatchObject({ ...played, map: levelFor(24).map, twist: null });
    expect(easedLevel(c.level, c.ease)).toEqual(easedLevel(24, 2));
    expect(challengeText(c, "https://example.test/play/#c=x")).toContain(`WON 3-1 · LEVEL 24 · ${levelTitle(levelFor(24))}`);
    const hero = played.botHeroes[0];
    for (const bad of [
      `2.1.24.0.${hero}.31.1011`, `2.2.24.0.${hero}.31.1011`, `2.3.0.0.${hero}.31.1011`, `2.3.1000000.0.${hero}.31.1011`, `2.3.1.9.${hero}.31.1011`, "2.3.1.0.nobody.31.1011",
      `2.3.1.0.${hero}-${hero}.31.1011`, `2.3.1.0.${hero}.21.101`, `3.1.1.0.${hero}.31.1011`,
    ]) expect(decodeChallenge(bad), bad).toBe(null);
    const s = createProgress();
    expect(recordMatch(s, win({ challenge: true, level: { n: 24, rank: 3 }, map: c.map }), DAY).state).toMatchObject({ levels: "", levelLosses: 0, botRank: 0 });
  });
});

import { handleBack } from "../src/platform/back.js";
// Android Back and Escape on a menu page: the page's own way back (with its travel), else one level up the menu tree.
describe("android back goes up the menu tree", () => {
  const game = (at, scene = {}, payload) => {
    const calls = [];
    return { calls, currentSceneName: at, currentScene: scene, currentPayload: payload, travel: (...a) => { calls.push(["travel", ...a]); return true; }, switchScene: (...a) => { calls.push(["switch", ...a]); return true; } };
  };

  it("lets a scene take Back first: an open dialog or card closes, and nothing else happens", () => {
    const g = game("hall", { onBack: () => true, goBack: () => { throw new Error("not asked"); } });
    handleBack(g);
    expect(g.calls).toEqual([]);
  });

  it("uses the page's own way back, as its BACK key does", () => {
    const asked = [];
    const g = game("workshop", { onBack: () => false, goBack: (with_) => { asked.push(with_); return true; } });
    handleBack(g);
    expect([asked, g.calls]).toEqual([[g], []]);
  });

  it("goes one level up the tree from a scene without a way back of its own", () => {
    for (const [at, payload, to, toPayload, kind] of [
      ["hall", undefined, "menu", undefined, "close"],
      ["workshop", undefined, "hall", undefined, "carry"],
      ["book", { back: { scene: "hall", payload: { hero: "zip" } } }, "hall", { hero: "zip" }, "close"],
      ["game_over", undefined, "menu", undefined, "fade"],
    ]) {
      const g = game(at, {}, payload);
      handleBack(g);
      expect(g.calls, at).toEqual([["travel", to, toPayload, { kind }]]);
    }
  });

  it("goes Home from a scene the tree does not know, pauses a match, and leaves the lobby alone", () => {
    const lost = game("lab");
    handleBack(lost);
    expect(lost.calls).toEqual([["switch", "menu"]]);
    const paused = [];
    const match = game("versus", { paused: false, setPaused: (v) => paused.push(v) });
    handleBack(match);
    expect([paused, match.calls]).toEqual([[true], []]);
    const home = game("menu", { goBack: () => { throw new Error("not asked"); } });
    handleBack(home);
    expect(home.calls).toEqual([]);
  });
});
