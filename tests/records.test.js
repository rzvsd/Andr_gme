import { afterEach, describe, expect, it, vi } from "vitest";
import { LanternBookScene } from "../src/scenes/LanternBookScene.js";
import { marks } from "../src/config/marks.js";
import { BOT_RANKS, createProgress, dayKey, foundEgg, loadProgress, normalizeProgress, recordMatch } from "../src/config/progress.js";
import { BOOK_LOOK, COLORS, DESIGN_BOX, GRID, HIT, SPACE } from "../src/theme/tokens.js";
import * as robotRanks from "../src/ui/robotRanks.js";
import { DAYS, buildRecordsLayout, lastDays, recordsOf } from "../src/ui/recordsPage.js";
import { checkTargets, contrast, gap, later, openScreen, stand, useBakedMeshes } from "./helpers/menuScreens.js";

// RECORDS, the third tab of the Star Book (harness/design/lobby.md 8): every number on it is a number of the save.
useBakedMeshes();
const SIZES = [[844, 390], [800, 360], [891, 411]];
const back = (n) => { const d = new Date(); return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n)); };
const SAVES = {
  first: {},
  mid: { stars: 27, coins: 240, matches: 14, wins: 9, streak: 2, bestStreak: 4, botRank: 2, bestRank: 2, days: [back(9), back(3), back(0)], dayCount: 3, heroWins: { dot: 6, clunk: 3 }, levels: "2332", tutorialDone: true },
  rich: {
    stars: 250, coins: 940, matches: 118, wins: 80, streak: 3, bestStreak: 9, botRank: 4, bestRank: 5, flawless: 23, dailyPlays: 14, dailyWins: 11, goalsDone: 52, levels: "3231332".repeat(5),
    days: Array.from({ length: 40 }, (_, i) => back(39 - i)), dayCount: 51, heroWins: { dot: 34, clunk: 12, hoop: 10, zip: 18, nap: 6 }, eggs: ["tower.mug", "tower.chair", "depot.chicken"], tutorialDone: true,
  },
};
const open = (state, size = [844, 390], payload = { tab: "records" }) => openScreen(new LanternBookScene(), { state, payload, width: size[0], height: size[1] });

describe("records", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each(Object.entries(SAVES))("shows the numbers of the save %s, and no other", (_name, state) => {
    const { words, s } = open(state);
    const p = loadProgress();
    const said = words().map((w) => w.text);
    const at = (word) => { const i = said.indexOf(word); expect(i, word).toBeGreaterThan(0); return i; };
    expect(said[at(p.wins === 1 ? "WIN" : "WINS") - 1]).toBe(String(p.wins));
    expect(said).toContain(p.matches ? `OF ${p.matches} MATCHES` : "THE CUP WAITS");
    // the number of a trophy stands before its word, with what it is out of between them
    const trophy = (word) => said.slice(0, at(word)).reverse().slice(0, 2);
    const flames = [...p.levels].reduce((n, d) => n + Number(d), 0);
    expect(trophy("BEST STREAK")).toEqual(p.streak ? [`NOW ${p.streak}`, String(p.bestStreak)] : [String(p.bestStreak), expect.anything()]);
    expect(trophy("3-0 WINS")[0]).toBe(String(p.flawless));
    expect(trophy("FLAMES")).toEqual(flames ? [`OF ${p.levels.length * 3}`, String(flames)] : ["0", "3-0 WINS"]);
    expect(trophy("DAILY WINS")).toEqual(p.dailyPlays > p.dailyWins ? [`OF ${p.dailyPlays}`, String(p.dailyWins)] : [String(p.dailyWins), "FLAMES"]);
    expect(trophy("GOALS DONE")[0]).toBe(String(p.goalsDone));
    expect(trophy("SECRETS")).toEqual(["OF 6", String(p.eggs.length)]);
    // the heroes, in the order of the hall: a number under each one that is found
    const faces = said.slice(at("WINS WITH EACH HERO") + 1, said.indexOf(p.dayCount === 1 ? "DAY PLAYED" : "DAYS PLAYED") - 1);
    expect(faces).toEqual(s.records.heroes.filter((h) => h.owned || h.wins).map((h) => String(p.heroWins[h.id] ?? 0)));
    expect(said[at("DAYS PLAYED") - 1]).toBe(String(p.dayCount));
    expect(said).toContain(`${p.days.filter((d) => lastDays().includes(d)).length} OF THE LAST 28`);
    expect(said[at("ROBOT") + 1]).toBe(BOT_RANKS[p.botRank]);
    expect(said[at("BEST") + 1]).toBe(BOT_RANKS[p.bestRank]);
    expect(said).toEqual(expect.arrayContaining([String(p.stars), String(p.coins)]));
    expect(said.join(" ")).not.toMatch(/undefined|NaN|null|\*/);
  });

  it("hands the rank now and the best one to the line of the robots", () => {
    const line = vi.spyOn(robotRanks, "rankLine");
    open(SAVES.rich).words();
    expect(line.mock.lastCall[3]).toMatchObject({ now: 4, best: 5 });
    line.mockRestore();
  });

  it("counts a match, a secret and a day the way the save does", () => {
    const today = new Date(2026, 11, 24);
    const key = dayKey(today);
    let p = createProgress();
    p = recordMatch(p, { won: true, playerScore: 3, botScore: 0, rounds: [true, true, true], level: { n: 1, rank: 0 } }, key).state;
    p = recordMatch(p, { won: false, playerScore: 1, botScore: 3, rounds: [true, false, false, false], daily: true, dailyDay: key }, key).state;
    p = foundEgg(p, "tower.mug", key);
    const r = recordsOf(p, today);
    expect(r).toMatchObject({ matches: 2, wins: 1, streak: 0, bestStreak: 1, flawless: 1, dailyPlays: 1, dailyWins: 0, dayCount: 1, flames: 3, flamesMax: 3, secrets: 1, secretsMax: 6, rank: p.botRank, bestRank: p.bestRank, since: 0 });
    expect(r.goalsDone).toBe(p.goalsDone);
    expect(r.heroes.find((h) => h.id === "dot")).toEqual({ id: "dot", owned: true, wins: 1 });
    expect(r.days.map(Number).join("")).toBe(`${"0".repeat(DAYS - 1)}1`);
    expect(recordsOf(p, new Date(2027, 0, 20)).days.indexOf(true)).toBe(0); // the oldest of the 28
    expect(recordsOf(p, new Date(2027, 0, 21)).days).not.toContain(true);
  });

  it("knows 28 different days in a row, also where the clock changes", () => {
    for (const today of [new Date(2026, 9, 26, 23, 50), new Date(2027, 2, 29, 0, 10), new Date(2027, 0, 3)]) {
      const days = lastDays(today);
      expect([days.length, new Set(days).size, days.at(-1)]).toEqual([DAYS, DAYS, dayKey(today)]);
    }
  });

  it("says from which win on it counts, for a save that is older than those counts", () => {
    // version 1 kept matches, wins, the streak, the bot rank and the days; the rest starts with version 2
    const old = normalizeProgress({ version: 1, stars: 40, matches: 30, wins: 18, bestStreak: 5, botRank: 3, days: ["2026-11-20"], dayCount: 1, eggs: ["tower.mug"] });
    const { texts } = open(old);
    const said = texts();
    expect(said).toEqual(expect.arrayContaining(["18", "OF 30 MATCHES", "5", "3-0 WINS *", "DAILY WINS *", "GOALS DONE *", "WINS WITH EACH HERO *", "* COUNTED SINCE WIN 19", "RANGER"]));
    expect(recordsOf(old)).toMatchObject({ since: 19, flawless: 0, goalsDone: 0, dailyWins: 0, rank: 3, bestRank: 3, secrets: 1 });
    const next = recordMatch(old, { won: true, playerScore: 3, botScore: 0, rounds: [true, true, true] }).state;
    expect(recordsOf(next)).toMatchObject({ since: 19, flawless: 1, wins: 19 }); // the note stays true
  });

  it("loads a save of version 2 from before this page as it was: the page needs nothing new in it", () => {
    const save = JSON.parse(JSON.stringify(normalizeProgress({ ...createProgress(), ...SAVES.rich })));
    expect(normalizeProgress(save)).toEqual(save);
    expect(Object.keys(save).sort()).toEqual(Object.keys(createProgress()).sort());
  });

  it.each(SIZES)("keeps the bar and its touch rules at %i x %i, with nothing of the page under the band or off the screen", (...size) => {
    for (const state of Object.values(SAVES)) {
      const { s, texts } = open(state, size);
      texts();
      const all = s.controls.map((c) => [c.id, c.touch]);
      expect(all.map(([id]) => id)).toEqual(["back", "tab:creatures", "tab:moments", "stars", "coins"]);
      checkTargets(all);
      for (const [id, a] of all) {
        expect(Math.min(a.width, a.height), id).toBeGreaterThanOrEqual(HIT.touch);
        for (const [other, b] of all) if (other !== id) expect(gap(a, b)).toBeGreaterThanOrEqual(HIT.touchGap);
      }
      for (const w of s.kitLog.filter((l) => l.kind === "record")) {
        expect(w.rect.y, w.text).toBeGreaterThan(GRID.bandBottom);
        expect(w.rect.y + w.rect.height, w.text).toBeLessThanOrEqual(DESIGN_BOX.height - SPACE.insetBottom);
        expect(w.realPx, w.text).toBeGreaterThanOrEqual(12);
      }
      vi.unstubAllGlobals();
    }
    const b = buildRecordsLayout();
    for (const r of [b.cup, ...b.small, b.days, b.ranks]) {
      expect(r.y).toBeGreaterThanOrEqual(GRID.bandBottom + HIT.touchGap);
      expect([r.x >= GRID.left, r.x + r.width <= GRID.right, r.y + r.height <= GRID.bottom]).toEqual([true, true, true]);
    }
  });

  // The wall gets lighter to its foot, and its light is strongest in the middle: every word that stands on it alone.
  it("keeps the words on the wall of the book at 4.5 : 1 or more, the zeros and the counts of the shelves too", () => {
    const hex = (list) => `#${list.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
    const parts = (color) => (color.startsWith("#") ? [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)).concat(1) : color.match(/[\d.]+/g).map(Number));
    const over = (under, color) => { const [r, g, b, a] = parts(color); return under.map((v, i) => v * (1 - a) + [r, g, b][i] * a); };
    const wallAt = (y) => {
      const at = (y / DESIGN_BOX.height) * (BOOK_LOOK.wall.length - 1);
      const [a, b] = [Math.floor(at), Math.ceil(at)].map((i) => parts(BOOK_LOOK.wall[i]));
      return over([0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * (at % 1)), BOOK_LOOK.light[1]); // the light where the words stand
    };
    for (const [state, tab] of [[SAVES.first, "records"], [SAVES.rich, "records"], [SAVES.first, "creatures"], [SAVES.rich, "moments"]]) {
      const { s, words } = open(state, [844, 390], { tab });
      const drawn = words();
      const b = buildRecordsLayout();
      let i = 0;
      let checked = 0;
      for (const { text, rect } of s.kitLog) {
        while (drawn[i].text !== text) i += 1; // the words of the cards are not in the log of the kit
        const { color } = drawn[i];
        i += 1;
        const y = rect.y + rect.height / 2;
        const glass = tab === "records" && [b.days, b.ranks].some((r) => y > r.y);
        if (rect.y < GRID.bandBottom || y > DESIGN_BOX.height || glass) continue;
        checked += 1;
        expect(contrast(color, hex(wallAt(y))), `${tab}: ${text}`).toBeGreaterThanOrEqual(4.5);
        if (/^0$|^\d+ \/ \d+$/.test(text)) expect(color, text).toBe(COLORS.text);
      }
      expect(checked, tab).toBeGreaterThan(tab === "records" ? 14 : 3);
      vi.unstubAllGlobals();
    }
  });

  it("slides between the three tabs and keeps the way back to each caller", () => {
    for (const [caller, word, kind] of [[undefined, "HOME", "close"], [{ scene: "hall", payload: { hero: "zip" } }, "HALL", "close"], [{ scene: "game_over", payload: { seen: true } }, "RESULT", "fade"]]) {
      const { s, tap, texts, pages, travels } = open(SAVES.mid, [844, 390], { back: caller });
      for (const id of ["records", "moments", "creatures"]) {
        tap(`tab:${id}`);
        expect(s.tab).toBe(id);
        expect(texts()).toContain(word);
      }
      expect(pages.map((p) => [p.payload.tab, p.kind, p.dir])).toEqual([["records", "slide", 1], ["moments", "slide", -1], ["creatures", "slide", -1]]);
      tap("tab:records");
      tap("back");
      expect(travels.map((t) => [t.name, t.payload, t.kind])).toEqual([[caller?.scene ?? "menu", caller?.payload, kind]]);
      vi.unstubAllGlobals();
    }
  });

  it("clears no mark of a card: RECORDS shows none", () => {
    const { s, texts } = open({ ...SAVES.mid, cards: ["moment.firstWin"] });
    const before = marks(loadProgress()).tabs.book;
    expect(before.moments).toBe(true);
    stand(texts);
    s.onExit();
    expect(marks(loadProgress()).tabs.book).toEqual(before);
  });

  it("comes up once, and a tap ends it", () => {
    const { s, texts, point, game } = open(SAVES.rich);
    expect(s.recordsAt).toBeNull();
    texts();
    const at = s.recordsAt;
    later(50);
    texts();
    expect(s.recordsAt).toBe(at);
    s.handlePointerDown(point(300, 200), game);
    expect(s.recordsAt).toBe(Number.NEGATIVE_INFINITY);
    texts();
  });
});
