import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  BASIC_GOALS, BOT_RANKS, GOALS, PROGRESS_STORAGE_KEY, ROAD, STARS, createProgress, dailyFor, dailyNumber, dayKey, equip,
  goalsFor, isFreshProgress, isUnlocked, loadProgress, normalizeProgress, openDay, recordMatch, replayTutorial,
  progressSaved, resetProgress, roadProgress, saveProgress, shareText,
} from "../src/config/progress.js";
import { PLAYER2_CHARACTER_STORAGE_KEY, PLAYER_CHARACTER_STORAGE_KEY } from "../src/theme/playerRoster.js";
import { VERSUS_MATCH_MODE_STORAGE_KEY } from "../src/config/versusMatchMode.js";

const DAY = "2026-12-09";
const win = (extra = {}) => ({ won: true, playerScore: 3, botScore: 1, rounds: [true, false, true, true], ...extra });
const loss = (extra = {}) => ({ won: false, playerScore: 1, botScore: 3, rounds: [false, true, false, false], ...extra });

describe("progress", () => {
  it("starts with two free heroes and the tower", () => {
    const s = createProgress();
    expect(isUnlocked(s, "hero", "pudd")).toBe(true);
    expect(isUnlocked(s, "hero", "chonk")).toBe(true);
    expect(isUnlocked(s, "hero", "ninja")).toBe(false);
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
    expect(seen).toEqual(ROAD.map((u) => `${u.kind}:${u.id}`));
    expect(isUnlocked(s, "hero", "vector")).toBe(true);
  });

  it("ends the road on a real item; No hat is free from the start", () => {
    expect(ROAD.at(-1)).toMatchObject({ kind: "palette", id: "bone" });
    expect(ROAD.some((u) => u.id === "none")).toBe(false);
    expect(isUnlocked(createProgress(), "hat", "none")).toBe(true);
  });

  it("reports road progress to the next step", () => {
    expect(roadProgress(0)).toMatchObject({ from: 0, to: ROAD[0].stars, fraction: 0 });
    expect(roadProgress(ROAD[0].stars).next).toBe(ROAD[1]);
    expect(roadProgress(10_000).done).toBe(true);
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
    expect(equip(s, "hero", "ninja").equipped.hero).toBe("pudd");
    expect(equip(s, "hero", "chonk").equipped.hero).toBe("chonk");
  });

  it("repairs a broken save", () => {
    expect(normalizeProgress("junk").stars).toBe(0);
    expect(normalizeProgress({ stars: 5, equipped: { hero: "chonk" } }).equipped.map).toBe("tower");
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
    expect(BASIC_GOALS.map((id) => GOALS[id].label)).toEqual(["PLAY 3 DUELS", "WIN 2 DUELS", "WIN 5 ROUNDS"]);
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
  });
});
