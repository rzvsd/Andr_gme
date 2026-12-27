import { beforeEach, describe, expect, it, vi } from "vitest";
import { levelFor } from "../src/config/levels.js";
import { getMap } from "../src/tower/towerMaps.js";
import { PROGRESS_STORAGE_KEY } from "../src/config/progress.js";
import {
  FORM4_BONUS, FORM_WINS, STORY_STORAGE_KEY, cardSeen, chooseForm, emptyStory, formBonus, formInUse, formOpen, formState,
  heroLook, introSeen, joinsAt, loadStory, nextStoryLevel, normalizeStory, pickHero, recordStoryMatch, saveStory,
  storyDone, storyLevel, storyLevelFor, storyOpen,
} from "../src/story/index.js";
import { getMember } from "../src/hero/dots/family/index.js";

// The plan's table (Claude Doc "Plan LIGHTS OUT", codex 08-FIRST-20.md): map name and match kind of story levels 1-20.
const TABLE = [
  ["TOWER", null], ["SPOOKY MANOR", "stars"], ["GEAR WORKS", null], ["GEAR WORKS", "light"], ["LAVA TEMPLE", null],
  ["LAVA TEMPLE", "rush"], ["MOON HOP", null], ["BOUNCY WOOD", "light"], ["BOUNCY WOOD", null], ["TOWER", null],
  ["ICE PEAK", null], ["ICE PEAK", "light"], ["ICE PEAK", null], ["ICE PEAK", "stars"], ["ICE PEAK", null],
  ["ICE PEAK", "light"], ["ICE PEAK", null], ["ICE PEAK", "stars"], ["ICE PEAK", null], ["ICE PEAK", null],
];

const winAll = (s, upTo, hero = "dot") => { for (let n = 1; n <= upTo; n += 1) s = recordStoryMatch(s, n, { won: true, hero }).state; return s; };

describe("story levels (T-480, T-481)", () => {
  it("levels 1-20 are Classic's levels 1-20, as the plan's table says", () => {
    TABLE.forEach(([map, goal], i) => {
      const s = storyLevel(i + 1);
      expect(getMap(s.map).name).toBe(map);
      expect(s.goal).toBe(goal);
      expect(s.level).toBe(levelFor(i + 1));
    });
  });
  it("champions at 10 and 20 only, with Gulp f4 and Nap f4 plus a shadow", () => {
    for (let n = 1; n <= 20; n += 1) expect(storyLevel(n).champion).toBe(n === 10 || n === 20);
    expect(storyLevel(10).foes.map((f) => f.look)).toEqual(["gulp4"]);
    expect(storyLevel(20).foes).toEqual([{ look: "nap4" }, { look: "nap1", shadow: true }]);
  });
  it("Gulp f1 on 1-9, Nap f1 on 11-19, one look per rival, all drawable", () => {
    for (let n = 1; n <= 20; n += 1) {
      const s = storyLevel(n);
      expect(s.foes.length).toBe(s.level.rivals.length);
      for (const f of s.foes) expect(getMember(f.look)?.id).toBe(f.look);
      if (n < 10) expect(s.foes.every((f) => f.look === "gulp1")).toBe(true);
      if (n > 10 && n < 20) expect(s.foes.every((f) => f.look === "nap1")).toBe(true);
    }
  });
  it("only levels 1-20 exist", () => {
    expect(storyLevel(0)).toBeNull();
    expect(storyLevel(21)).toBeNull();
    expect(storyLevel(2.5)).toBeNull();
    expect(joinsAt("dot")).toBe(0);
    expect(joinsAt("gulp")).toBe(10);
    expect(joinsAt("nap")).toBe(20);
  });
});

describe("story save (T-481)", () => {
  beforeEach(() => {
    const store = new Map();
    vi.stubGlobal("localStorage", { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() });
  });
  it("a fresh story: Dot only, level 1 next, intro not seen", () => {
    const s = loadStory();
    expect(s).toEqual(emptyStory());
    expect(s.team).toEqual(["dot"]);
    expect(nextStoryLevel(s)).toBe(1);
    expect(s.introSeen).toBe(false);
  });
  it("has its own key and never touches Classic's save", () => {
    localStorage.setItem(`bullet-dodge-arena:${PROGRESS_STORAGE_KEY}`, JSON.stringify({ version: 9, keep: "me" }));
    saveStory(winAll(loadStory(), 3));
    expect(STORY_STORAGE_KEY).not.toBe(PROGRESS_STORAGE_KEY);
    expect(JSON.parse(localStorage.getItem(`bullet-dodge-arena:${PROGRESS_STORAGE_KEY}`))).toEqual({ version: 9, keep: "me" });
    expect(loadStory().won).toEqual([1, 2, 3]);
  });
  it("broken saves come back safe", () => {
    for (const raw of [null, 5, "x", [], { won: "no", team: ["zip", "gulp"], hero: "zip", heroes: { gulp: { wins: -3, form: 7 } }, losses: { 99: 2, 4: "a" } }]) {
      const s = normalizeStory(raw);
      expect(s.team[0]).toBe("dot");
      expect(s.hero).toBe("dot");
      expect(s.heroes.gulp).toEqual({ wins: 0, form: 1 });
      expect(s.losses).toEqual({});
    }
    localStorage.setItem(`bullet-dodge-arena:${STORY_STORAGE_KEY}`, "{not json");
    expect(loadStory()).toEqual(emptyStory());
  });
});

describe("story progress and unlocks (T-481)", () => {
  it("levels open one by one; a loss eases the level until it is won", () => {
    let s = emptyStory();
    expect(storyOpen(s, 1)).toBe(true);
    expect(storyOpen(s, 2)).toBe(false);
    expect(recordStoryMatch(s, 2, { won: true, hero: "dot" }).state).toBe(s); // not open yet: nothing
    s = recordStoryMatch(s, 1, { won: false, hero: "dot" }).state;
    expect(s.losses[1]).toBe(1);
    expect(storyLevelFor(s, 1).level.ease).toBe(1);
    s = recordStoryMatch(s, 1, { won: true, hero: "dot" }).state;
    expect(s.losses[1]).toBeUndefined();
    expect(nextStoryLevel(s)).toBe(2);
    expect(storyOpen(s, 1)).toBe(true);
  });
  it("Gulp joins at the first win of 10 with a card, Nap at 20; never twice", () => {
    let s = winAll(emptyStory(), 9);
    expect(s.team).toEqual(["dot"]);
    const at10 = recordStoryMatch(s, 10, { won: true, hero: "dot" });
    expect(at10).toMatchObject({ first: true, joined: "gulp", card: 10 });
    s = cardSeen(at10.state, 10);
    const again = recordStoryMatch(s, 10, { won: true, hero: "gulp" });
    expect(again).toMatchObject({ first: false, joined: null, card: null });
    expect(again.state.heroes.gulp.wins).toBe(1); // a replay still counts for the hero
    s = winAll(again.state, 19);
    const at20 = recordStoryMatch(s, 20, { won: true, hero: "gulp" });
    expect(at20).toMatchObject({ joined: "nap", card: 20 });
    expect(at20.state.team).toEqual(["dot", "gulp", "nap"]);
    expect(storyDone(at20.state)).toBe(true);
    expect(nextStoryLevel(at20.state)).toBe(20);
  });
  it("a card not yet marked seen shows again on the next win of its level", () => {
    const s = recordStoryMatch(winAll(emptyStory(), 9), 10, { won: true, hero: "dot" }).state;
    expect(recordStoryMatch(s, 10, { won: true, hero: "dot" }).card).toBe(10);
  });
  it("wins of a hero not in the team do not count; picking needs the team", () => {
    let s = winAll(emptyStory(), 3, "nap");
    expect(s.heroes.nap.wins).toBe(0);
    expect(pickHero(s, "gulp")).toBe(s);
    s = winAll(s, 10);
    expect(pickHero(s, "gulp").hero).toBe("gulp");
  });
  it("intro seen once", () => {
    const s = introSeen(emptyStory());
    expect(s.introSeen).toBe(true);
    expect(introSeen(s)).toBe(s);
  });
});

describe("form 4 rule (T-482)", () => {
  it(`opens after ${FORM_WINS} story wins with the hero AND a beaten champion`, () => {
    let s = winAll(emptyStory(), 8);
    expect(s.heroes.dot.wins).toBe(8);
    expect(formOpen(s, "dot")).toBe(false); // no champion yet
    const r = recordStoryMatch(winAll(s, 9), 10, { won: true, hero: "dot" });
    expect(r.formOpened).toBe("dot");
    expect(formOpen(r.state, "dot")).toBe(true);
    expect(formOpen(r.state, "gulp")).toBe(false); // Gulp has 0 wins
  });
  it("the player chooses; it never changes alone; back to form 1 any time", () => {
    let s = recordStoryMatch(winAll(emptyStory(), 9), 10, { won: true, hero: "dot" }).state;
    expect(formInUse(s, "dot")).toBe(1);
    expect(heroLook(s, "dot")).toBe("dot1");
    s = chooseForm(s, "dot", 4);
    expect(formInUse(s, "dot")).toBe(4);
    expect(heroLook(s, "dot")).toBe("dot4");
    expect(formBonus(s, "dot")).toEqual(FORM4_BONUS);
    expect(FORM4_BONUS.hearts).toBe(1);
    s = chooseForm(s, "dot", 1);
    expect(formInUse(s, "dot")).toBe(1);
    expect(formBonus(s, "dot")).toBeNull();
  });
  it("form 4 is refused while shut, and a save that says 4 without the right fights in 1", () => {
    const s = winAll(emptyStory(), 5);
    expect(chooseForm(s, "dot", 4)).toBe(s);
    const forged = normalizeStory({ ...s, heroes: { dot: { wins: 5, form: 4 } } });
    expect(formInUse(forged, "dot")).toBe(1);
    expect(heroLook(forged, "dot")).toBe("dot1");
  });
  it("formState is what the form screen reads", () => {
    const s = recordStoryMatch(winAll(emptyStory(), 9), 10, { won: true, hero: "dot" }).state;
    expect(formState(s, "gulp")).toEqual({ hero: "gulp", form: 1, wins: 0, winsNeeded: FORM_WINS, championBeaten: true, open: false });
    expect(formState(s, "dot")).toMatchObject({ wins: 10, open: true });
  });
});
