import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/edition.js", () => ({ LIGHTS_OUT: true }));

import { challengeFromHash, challengeLink, hasChallenge } from "../src/config/challenge.js";
import { eventDuel } from "../src/config/eventDuel.js";
import { formSource } from "../src/config/formSource.js";
import { bonusHearts, tierHearts } from "../src/config/heroStrength.js";
import { championNeed, championShort } from "../src/config/championGate.js";
import { armPrice } from "../src/config/armPower.js";
import { priceAt } from "../src/config/powers.js";
import { introShown, introWaits } from "../src/config/introGate.js";
import { FOUR_RULES, LINK_RULES, MEMORY_RULES, PILOT_RULES, SIX_RULES, TEN_RULES, championCount, championsAt, easedLevel, islandMap, levelFor, rivalCreatures } from "../src/config/levels.js";
import { CLASSIC_STORAGE_KEY, PROGRESS_STORAGE_KEY, carryOver, createProgress, dailyFor, loadProgress, normalizeProgress, recordMatch, resetProgress, saveProgress } from "../src/config/progress.js";
import { getMember } from "../src/hero/dots/family/index.js";
import { CHAMPION_ROSTER, LATER, ROSTER, heroOrder, kindled, ownedChampions } from "../src/hero/roster.js";
import { CARD_LEVELS, FORM4_BONUS, STORY_LEVELS, chooseForm, cleanStory, cosmicLevel, cosmicPrice, cosmicWaits, foeName, formBonus, formInUse, formOpen, formReady, formState, freshStory, heroForm, introSeen, openCosmic } from "../src/story/index.js";
import { getMap } from "../src/tower/towerMaps.js";

// LIGHTS OUT!: one ladder, one save, three heroes (Razvan, 2026-12-27; harness/design/story-contract.md).
const KEY = (k) => `bullet-dodge-arena:${k}`;
const HEROES = ["dot", "gulp", "nap", "bite", "clunk", "zip", "mochi", "ray", "nova", "hoop"]; // Bite joins at 30, then one a chapter: Clunk, Zip, Mochi, Ray, Nova, Hoop at 90

// The plan's table (branch codex, 08-FIRST-20.md): map name and match kind of levels 1-20, as they were until every level
// got a map of its own (T-499). Links sent before then still open these.
const TABLE = [
  ["TOWER", null], ["SPOOKY MANOR", "stars"], ["GEAR WORKS", null], ["GEAR WORKS", "light"], ["LAVA TEMPLE", null],
  ["LAVA TEMPLE", "rush"], ["MOON HOP", null], ["BOUNCY WOOD", "light"], ["BOUNCY WOOD", null], ["TOWER", null],
  ["ICE PEAK", null], ["ICE PEAK", "light"], ["ICE PEAK", null], ["ICE PEAK", "stars"], ["ICE PEAK", null],
  ["ICE PEAK", "light"], ["ICE PEAK", null], ["ICE PEAK", "stars"], ["ICE PEAK", null], ["ICE PEAK", null],
];

// One match on the ladder, as TowerScene records it.
const play = (p, n, { won = true, hero = "dot" } = {}) => recordMatch({ ...p, equipped: { ...p.equipped, hero } }, { won, playerScore: won ? 3 : 1, botScore: won ? 1 : 3, rounds: [true], level: { n, rank: levelFor(n).rank }, map: levelFor(n).map });
const climb = (upTo, p = createProgress(), hero = "dot") => { for (let n = p.levels.length + 1; n <= upTo; n += 1) p = play(p, n, { hero }).state; return p; };

beforeEach(() => {
  const store = new Map();
  vi.stubGlobal("localStorage", { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() });
});

describe("the levels of the story", () => {
  it("a link of before T-499 plays levels 1-20 on the maps and with the match kinds of the plan", () => {
    TABLE.forEach(([map, goal], i) => {
      const level = levelFor(i + 1, MEMORY_RULES);
      expect(getMap(level.map).name, `level ${i + 1}`).toBe(map);
      expect(level.goal ?? null, `level ${i + 1}`).toBe(goal);
    });
  });

  it("Gulp waits on 1-9, Dark Gulp at 10, Nap on 11-19, and Boo with his copy at 20", () => {
    for (let n = 1; n <= STORY_LEVELS; n += 1) {
      const { foes, rivals } = levelFor(n);
      expect(foes.length, `level ${n}`).toBe(rivals.length);
      for (const f of foes) expect(getMember(f.look)?.id).toBe(f.look); // each can be drawn
      if (!CARD_LEVELS.includes(n)) expect(foes.every((f) => f.look === (n < 10 ? "gulp1" : "nap1")), `level ${n}`).toBe(true);
    }
    expect(levelFor(10).foes).toEqual([{ look: "gulpdark", trick: "echo" }]); // a copy of Gulp, not Gulp: it does what you did
    expect(levelFor(10).foes.map(foeName)).toEqual(["DARK GULP"]);
    expect(levelFor(20).foes).toEqual([{ look: "boo" }, { look: "boo", shadow: true, trick: "decoy" }]); // the copy shows only its eyes, never hurts
    expect(levelFor(20).foes.map(foeName)).toEqual(["BOO", "???"]);
  });

  it("tells chapter 3 with Bite and Maw, chapter 4 with Clunk and Ruby", () => {
    for (let n = 21; n <= 40; n += 1) {
      const level = levelFor(n);
      const [rival, boss] = n <= 30 ? ["bite1", "mawking"] : ["clunk1", "ruby"];
      expect(level.foes.map((f) => f.look), `level ${n}`).toEqual(level.rivals.map(() => (n % 10 ? rival : boss)));
    }
    expect([levelFor(30).foes[0].trick, levelFor(40).foes[0].trick]).toEqual(["swallow", "stone"]);
    expect(rivalCreatures(levelFor(25), "dot")).toEqual(["bite"]); // an older link names him by the rig he had, Gulp's (storyTeam.test.js)
    expect(levelFor(25, PILOT_RULES).foes).toBeNull(); // an old link keeps the rivals it was sent with
  });

  it("tells chapter 5 with Zip and Crash, chapter 6 with Mochi and Thorn", () => {
    for (let n = 41; n <= 60; n += 1) {
      const level = levelFor(n);
      const [rival, boss] = n <= 50 ? ["zip1", "crash"] : ["mochi1", "thorn"];
      expect(level.foes.map((f) => f.look), `level ${n}`).toEqual(level.rivals.map(() => (n % 10 ? rival : boss)));
    }
    expect([levelFor(50).foes[0].trick, levelFor(60).foes[0].trick]).toEqual(["glitch", "eyes"]);
  });

  it("tells chapter 7 with Ray and Eclipse, chapter 8 with the six guardians and the Hollow King", () => {
    for (let n = 61; n < 70; n += 1) for (const f of levelFor(n).foes) expect(f.look, `level ${n}`).toBe("ray1");
    const guards = [71, 72, 73, 74, 75, 76, 77, 78, 79].flatMap((n) => { const l = levelFor(n); expect(l.foes, `level ${n}`).toHaveLength(l.rivals.length); return l.foes.map((f) => f.look); });
    expect([...new Set(guards)].sort()).toEqual(["boltg", "craterg", "frostg", "kragg", "viperg", "zorgg"]);
    for (const n of [73, 78]) expect(new Set(levelFor(n).foes.map((f) => f.look)).size, `level ${n}`).toBe(2); // two different ones
    expect([70, 80].map((n) => levelFor(n).foes)).toEqual([[{ look: "eclking", trick: "lie" }], [{ look: "hollow", trick: "plates" }]]);
  });

  it("keeps the levels of a link sent when six chapters were told", () => {
    for (const n of [61, 70, 73, 80]) {
      const then = levelFor(n, SIX_RULES);
      expect([then.links, then.map]).toEqual([SIX_RULES, levelFor(n, MEMORY_RULES).map]);
      expect(then.foes?.some((f) => levelFor(n).foes.some((g) => g.look === f.look)) ?? false, `level ${n}`).toBe(false);
    }
    expect(levelFor(80, SIX_RULES).rivals).not.toEqual(levelFor(80).rivals);
    expect(levelFor(55, SIX_RULES).foes).toEqual(levelFor(55).foes);
    const hearts = (level) => level.rivals.map((r) => r.hp);
    for (const n of [70, 80]) expect(hearts(easedLevel(n, 1, SIX_RULES)), `level ${n} after a loss`).toEqual(hearts(levelFor(n, SIX_RULES)));
  });

  it("keeps the levels of a link sent when four chapters were told", () => {
    for (const n of [41, 47, 50, 55, 60]) {
      const then = levelFor(n, FOUR_RULES);
      expect(then.links).toBe(FOUR_RULES);
      expect(then.map).toBe(levelFor(n, MEMORY_RULES).map); // the chapters had their maps already
      expect(then.foes?.some((f) => ["zip1", "crash", "mochi1", "thorn"].includes(f.look)) ?? false, `level ${n}`).toBe(false);
    }
    expect([levelFor(41, FOUR_RULES).goal, levelFor(41, MEMORY_RULES).goal]).toEqual([null, "light"]);
    expect(levelFor(35, FOUR_RULES).foes).toEqual(levelFor(35).foes); // told then as now
    expect(levelFor(30, FOUR_RULES).rivals).toEqual(levelFor(30).rivals);
  });

  it("after the story the ladder goes on with the same heroes: never the player's own hero, and never one that comes later", () => {
    const seen = new Set();
    for (let n = 111; n <= 230; n += 1) {
      const level = levelFor(n);
      if (n % 10 === 0) {
        const looks = championsAt(level).map((c) => c.look);
        expect(looks.length, `level ${n}`).toBe(level.rivals.length);
        for (const look of looks) expect(["gulp4", "nap4"]).toContain(look);
        looks.forEach((look) => seen.add(look));
      } else {
        for (const own of HEROES) {
          const rivals = rivalCreatures(level, own);
          expect(rivals.length).toBe(level.rivals.length);
          for (const id of rivals) { expect(HEROES).toContain(id); expect(id, `level ${n} as ${own}`).not.toBe(own); }
        }
      }
    }
    expect([...seen].sort()).toEqual(["gulp4", "nap4"]); // both take their turn
  });
});

// The ten-chapter story plan (2026-12-27): each chapter of ten levels on the map of its world, in story order.
const CHAPTER_MAPS = [
  null, "ICE PEAK", "CAKE TOWN", "LAVA TEMPLE", "NEON ARCADE", "BOUNCY WOOD", "SPOOKY MANOR",
  ["SUNKEN SHIP", "SUNKEN SHIP", "MOON HOP", "MOON HOP", "WINDY ISLES", "WINDY ISLES", "GEAR WORKS", "GEAR WORKS", "DEPOT", "DEPOT"],
  "SPIRE", "LANTERN ROOM",
];
describe("the ten chapters of the story", () => {
  it("gives CAKE TOWN's first duels a goal, which lazy play cannot win; an old link keeps its duel", () => {
    expect([21, 22, 23, 24].map((n) => levelFor(n, MEMORY_RULES).goal)).toEqual(["light", "stars", "stars", "light"]);
    expect(levelFor(21, PILOT_RULES).goal).toBe(null); // the first level of an island is a duel
  });
  it("fights each chapter of a link of before T-499 on the map of its world, and goes on as before after the memories", () => {
    for (let chapter = 1; chapter < 10; chapter += 1) {
      for (let at = 0; at < 10; at += 1) {
        const want = [CHAPTER_MAPS[chapter]].flat();
        expect(getMap(levelFor(chapter * 10 + at + 1, MEMORY_RULES).map).name, `level ${chapter * 10 + at + 1}`).toBe(want[want.length > 1 ? at : 0]);
      }
    }
    expect(getMap(islandMap(7)).name).toBe("SUNKEN SHIP"); // the island of a tour shows its first map
    expect([111, 121, 131].map((n) => getMap(levelFor(n).map).name)).toEqual(["DEPOT", "SPIRE", "WINDY SCHOOL"]);
  });

  it("ends each chapter with one boss; only level 20 brings two, and pairs come back after 100", () => {
    for (let chapter = 0; chapter < 10; chapter += 1) {
      expect(championCount(chapter), `chapter ${chapter + 1}`).toBe(chapter === 1 ? 2 : 1);
      expect(levelFor(chapter * 10 + 10).rivals).toHaveLength(chapter === 1 ? 2 : 1);
    }
    expect(championCount(10)).toBe(1); // 101-110: one rival
    expect(championCount(11)).toBe(2);
  });
});

describe("a story for players who never open the shop", () => {
  it("its champions never wait for upgrades; those after it do", () => {
    const save = (levels, coins) => ({ levels: "2".repeat(levels), coins });
    expect(championShort(save(19, championNeed(2) * 9), 20)).toBe(false);
    expect(championShort(save(29, championNeed(3) * 9), 30)).toBe(false); // Maw, chapter 3
    expect(championShort(save(59, championNeed(6) * 9), 60)).toBe(false); // Thorn, chapter 6
    expect(championShort(save(79, championNeed(8) * 9), 80)).toBe(false); // the Hollow King, chapter 8
    expect(championShort(save(89, championNeed(9)), 90)).toBe(false); // the Keeper, chapter 9
    expect(championShort(save(99, championNeed(10)), 100)).toBe(false); // Hush: nobody is sent to the shop before the last level
    expect(championShort(save(109, championNeed(11)), 110)).toBe(false); // the last memory
    expect(championShort(save(119, championNeed(12)), 120)).toBe(true);
  });

  it("its level 19 has a heart less; at 20 Boo has two more, because his copy never hurts", () => {
    expect(levelFor(19).rivals.map((r) => r.hp)).toEqual([4]);
    expect(levelFor(20).rivals.map((r) => r.hp)).toEqual([5, 2]);
    expect(levelFor(20).foes[1].shadow).toBe(true);
  });

  it("a loss to a champion takes one of its hearts", () => {
    for (const n of [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110]) expect(easedLevel(n, 1).rivals.map((r) => r.hp)).toEqual(levelFor(n).rivals.map((r) => Math.max(2, r.hp - 1)));
    expect(easedLevel(120, 1).rivals.map((r) => r.hp)).toEqual(levelFor(120).rivals.map((r) => r.hp));
  });
});

describe("the cast", () => {
  it("has Dot from the start, then one hero with each of the levels 10 to 90, and Hush, whom nobody hears of before 110", () => {
    expect(ROSTER.map((c) => c.id).sort()).toEqual([...HEROES, "hush"].sort());
    expect(heroOrder()).toEqual(HEROES);
    expect(kindled(climb(9))).toEqual(["dot"]);
    expect(kindled(climb(10)).sort()).toEqual(["dot", "gulp"]);
    expect(kindled(climb(29)).sort()).toEqual(["dot", "gulp", "nap"]);
    expect(kindled(climb(30)).sort()).toEqual(["bite", "dot", "gulp", "nap"]);
    expect(kindled(climb(40)).sort()).toEqual(["bite", "clunk", "dot", "gulp", "nap"]);
    expect(kindled(climb(50)).sort()).toEqual(["bite", "clunk", "dot", "gulp", "nap", "zip"]);
    expect(kindled(climb(60)).sort()).toEqual(["bite", "clunk", "dot", "gulp", "mochi", "nap", "zip"]);
    expect(kindled(climb(70))).toContain("ray");
    expect(kindled(climb(79))).not.toContain("nova");
    expect(kindled(climb(89))).not.toContain("hoop");
    expect(kindled(climb(90)).sort()).toEqual([...HEROES].sort());
    const far = { ...createProgress(), levels: "3".repeat(300) };
    expect(kindled(climb(109))).not.toContain("hush");
    expect(kindled(climb(110))).toContain("hush");
    expect(heroOrder(ROSTER, climb(109)).map((c) => c.id ?? c)).not.toContain("hush");
    expect(heroOrder(ROSTER, climb(110)).map((c) => c.id ?? c)).toContain("hush");
    expect(kindled(far).sort()).toEqual([...HEROES, "hush"].sort());
    expect(ownedChampions({ ...far, unlocked: CHAMPION_ROSTER.map((c) => `hero:${c.id}`) })).toEqual([]);
    expect([...LATER]).toEqual([]);
  });

  it("is all the Daily Duel and the weekly event deal from, never the hero in use", () => {
    for (let d = 0; d < 150; d += 1) {
      const day = new Date(Date.UTC(2026, 11, 20 + d)).toISOString().slice(0, 10);
      expect(HEROES, day).toContain(dailyFor(day).botHero);
      if (d % 7) continue;
      for (const duel of [1, 2, 3]) {
        const { level } = eventDuel(climb(3), day, duel);
        for (const own of HEROES) for (const id of rivalCreatures(level, own)) { expect(HEROES).toContain(id); expect(id, `${day} as ${own}`).not.toBe(own); }
      }
    }
  });
});

describe("what a win of the story gives", () => {
  it("Gulp and his memory card at 10, Nap and his at 20, each once", () => {
    const at10 = play(climb(9), 10);
    expect(at10.summary.story).toMatchObject({ card: 10 });
    expect(at10.summary.unlocked).toContainEqual({ kind: "hero", id: "gulp" });
    const again = play(at10.state, 10, { hero: "gulp" });
    expect(again.summary.story.card).toBeNull();
    expect(again.state.story.wins).toEqual({ dot: 10, gulp: 1 }); // a level won again still counts for the hero
    const at20 = play(climb(19, again.state), 20);
    expect(at20.summary.story).toMatchObject({ card: 20 });
    expect(at20.summary.unlocked).toContainEqual({ kind: "hero", id: "nap" });
    expect(at20.state.story.cards).toEqual([10, 20]);
  });

  it("still pays stars and coins, and a loss gives no clue, no win of a form and no card", () => {
    const won = play(createProgress(), 1), lost = play(climb(9), 10, { won: false });
    expect(won.state.coins).toBeGreaterThan(0);
    expect(won.state.stars).toBeGreaterThan(0);
    expect(lost.summary.story).toEqual({ card: null, formReady: null, relic: null, talk: null });
    expect(lost.state.story.wins).toEqual({ dot: 9 });
    expect(lost.state.coins).toBeGreaterThan(climb(9).coins);
  });

  it("a match off the ladder (a free duel, a challenge) tells no story", () => {
    const { state, summary } = recordMatch(climb(9), { won: true, playerScore: 3, botScore: 0, rounds: [true], botHero: "gulp" });
    expect(summary.story).toBeNull();
    expect(state.story.wins).toEqual({ dot: 9 });
  });
});

describe("form 4", () => {
  it("is ready one chapter after the hero joined: Dot and Gulp after 20, then one hero a chapter", () => {
    expect(["dot", "gulp", "nap", "bite", "clunk"].map((h) => [cosmicLevel(h), cosmicPrice(h)])).toEqual([[20, 300], [20, 300], [30, 360], [40, 420], [50, 480]]);
    const { state, summary } = play(climb(19), 20);
    expect(summary.story.formReady).toBe("dot"); // the hero of the match first
    expect([formReady(state, "dot"), formReady(state, "gulp"), formReady(state, "nap"), formOpen(state, "dot")]).toEqual([true, true, false, false]);
    expect(play(climb(20), 21).summary.story.formReady).toBeNull();
    expect(formState({ ...state, coins: 310 }, "gulp")).toEqual({ hero: "gulp", form: 1, open: false, ready: true, level: 20, price: 300, light: 310 });
  });

  it("is opened by the player, for Light, and stays the player's choice both ways", () => {
    const p = { ...climb(20), coins: 299 };
    expect(openCosmic(p, "dot")).toBe(p); // one Light short
    expect(cosmicWaits(p)).toBeNull();
    const rich = { ...p, coins: 350 };
    expect(cosmicWaits(rich)).toBe("dot");
    const cosmic = openCosmic(rich, "dot");
    expect([cosmic.coins, heroForm(cosmic, "dot"), rich.coins]).toEqual([50, "dot4", 350]);
    expect(openCosmic(cosmic, "dot")).toBe(cosmic); // paid once
    expect(formBonus(cosmic, "dot")).toEqual(FORM4_BONUS);
    expect(bonusHearts(cosmic, "dot") - bonusHearts(rich, "dot")).toBe(FORM4_BONUS.hearts);
    const baby = chooseForm(cosmic, "dot", 1);
    expect([formInUse(baby, "dot"), formInUse(chooseForm(baby, "dot", 4), "dot")]).toEqual([1, 4]);
  });

  it("stays free for a player who had it before it cost Light", () => {
    const old = (wins, levels) => normalizeProgress({ version: 2, levels: "2".repeat(levels), story: { intro: true, wins: { dot: wins }, forms: { dot: 4 } } });
    expect(formInUse(old(8, 12), "dot")).toBe(4);
    expect(formOpen(old(7, 12), "dot")).toBe(false);
    expect(formOpen(old(8, 9), "dot")).toBe(false);
    // A save of this build is asked, not counted: eight wins open nothing by themselves any more.
    expect(formOpen(normalizeProgress(JSON.parse(JSON.stringify(climb(25)))), "dot")).toBe(false);
  });

  it("is the only thing that sets the hearts of the three apart", () => {
    const p = climb(20);
    expect(["dot", "gulp", "nap"].map(tierHearts)).toEqual([0, 0, 0]);
    expect(new Set(["dot", "gulp", "nap"].map((h) => bonusHearts(p, h))).size).toBe(1);
  });

  it("stays shut for a hero that has not joined or not won enough, also in a save that says 4", () => {
    const p = climb(5);
    expect(chooseForm(p, "dot", 4)).toBe(p);
    expect(chooseForm(p, "nap", 4)).toBe(p);
    expect(formInUse({ ...p, story: { ...p.story, forms: { dot: 4 } } }, "dot")).toBe(1);
  });

  it("is read and kept through the save by the form screen", () => {
    saveProgress({ ...climb(20), coins: 320 });
    expect(formSource.read("dot")).toMatchObject({ form: 1, open: false, ready: true });
    expect(formSource.open("dot")).toBe(true);
    expect(loadProgress().coins).toBe(20);
    expect(formSource.read("dot").form).toBe(4);
    expect(loadProgress().story.forms).toEqual({ dot: 4 });
  });
});

describe("the save", () => {
  it("cleans a broken story and drops what it does not know", () => {
    for (const raw of [null, 5, "x", [], { intro: "yes", cards: [3, "10"], wins: { nobody: 4, gulp: -2, dot: "a" }, forms: { dot: 7, nobody: 4 } }]) expect(cleanStory(raw)).toEqual(freshStory());
    expect(normalizeProgress({ version: 2, story: { intro: true, cards: [20, 10], wins: { dot: 3.7 }, forms: { nap: 4 } } }).story).toEqual({ intro: true, cards: [10, 20], wins: { dot: 3 }, forms: { nap: 4 }, cosmic: [] });
  });

  // A player of the game before: a new ladder, everything that still has a use, and the old save as it was.
  const OLD = { version: 2, stars: 160, coins: 3000, matches: 200, tutorialDone: true, levels: "3".repeat(23), equipped: { hero: "zip", map: "spire" }, unlocked: ["hero:zip", "hero:gulp", "thing:moon"], upgrades: { zip: { hearts: 2 }, dot: { hearts: 1 } }, arms: { twin: 2 }, arm: "twin", heroWins: { zip: 40, dot: 5 }, cards: { "creature.zip": "2026-12-01", "moment.firstWin": "2026-12-01" } };

  it("is made once from the save of the game before, and never touches that one", () => {
    const text = JSON.stringify(OLD);
    localStorage.setItem(KEY(CLASSIC_STORAGE_KEY), text);
    const p = loadProgress();
    expect(PROGRESS_STORAGE_KEY).not.toBe(CLASSIC_STORAGE_KEY);
    expect(p.levels).toBe(""); // the story starts at level 1
    expect(kindled(p)).toEqual(["dot"]);
    expect(p.equipped).toMatchObject({ hero: "dot", map: "spire" });
    expect(p.stars).toBe(160);
    // Upgrades and weapon levels start anew, and what they cost comes back.
    expect(p.upgrades).toEqual({});
    expect(p.arms).toEqual({});
    const without = carryOver({ ...OLD, upgrades: {}, arms: {} }).coins;
    expect(without).toBeGreaterThanOrEqual(3000);
    expect(p.coins).toBe(without + 2 * priceAt("hearts", 0) + priceAt("hearts", 1) + armPrice(1));
    expect(p.unlocked).toContain("thing:moon");
    expect(p.tutorialDone).toBe(true);
    saveProgress(climb(3, p));
    resetProgress();
    expect(localStorage.getItem(KEY(CLASSIC_STORAGE_KEY))).toBe(text);
    expect(loadProgress()).toMatchObject({ levels: "", stars: 0, coins: 0 }); // START OVER does not bring the old one back
  });

  it("a new player starts with nothing carried over", () => {
    expect(loadProgress()).toEqual(createProgress());
    expect(carryOver("{broken")).toEqual(createProgress());
  });
});

describe("the film before level 1", () => {
  it("waits once, only for a player who has won nothing", () => {
    saveProgress(createProgress());
    expect(introWaits("versus", { level: 1 })).toBe(true);
    expect(introWaits("versus", { level: 2 })).toBe(false);
    expect(introWaits("versus", undefined)).toBe(false);
    expect(introWaits("hall", { level: 1 })).toBe(false);
    introShown();
    expect(introWaits("versus", { level: 1 })).toBe(false);
    saveProgress(climb(1));
    expect(introWaits("versus", { level: 1 })).toBe(false);
    const seen = introSeen(createProgress());
    expect(introSeen(seen)).toBe(seen);
  });
});

describe("challenge links", () => {
  const hash = (c) => { const url = challengeLink(c, "https://game.test/"); return url.slice(url.indexOf("#")); };
  const DUEL = { map: "tower", botHero: "gulp", botRank: 1, twist: null, score: [3, 1], rounds: [true, false, true, true] };
  const { rivals } = levelFor(114);
  const LEVEL = { ...DUEL, level: 114, ease: 0, botHeroes: rivals.map(() => "nap") };

  it("carry the three heroes, in a free duel and on a level", () => {
    expect(challengeFromHash(hash(DUEL))).toMatchObject({ map: "tower", botHero: "gulp", score: [3, 1] });
    expect(challengeFromHash(hash(LEVEL))).toMatchObject({ level: 114, botHero: "nap", map: levelFor(114).map });
  });

  it("name on a level of the story only the rivals the story sets there", () => {
    const at = (n, botHeroes) => challengeFromHash(hash({ ...DUEL, level: n, ease: 0, botHeroes }));
    expect(at(7, ["gulp"])).toMatchObject({ level: 7, botHeroes: ["gulp"] });
    expect(at(20, ["nap", "nap"])).toMatchObject({ level: 20, botHeroes: ["nap", "nap"] });
    expect(at(7, ["nap"])).toBeNull();
  });

  it("sent before the ten chapters still open the duel they were sent with, and an answer keeps it", () => {
    // Level 40 of the first LIGHTS OUT! was two champions on BOUNCY WOOD; in the chapters it is one boss on LAVA TEMPLE.
    const then = levelFor(40, PILOT_RULES);
    expect([getMap(then.map).name, then.rivals.length, then.links]).toEqual(["BOUNCY WOOD", 2, PILOT_RULES]);
    expect([getMap(levelFor(40).map).name, levelFor(40).rivals.length, levelFor(40).links]).toEqual(["LAVA TEMPLE", 1, undefined]);
    const link = hash({ ...LEVEL, level: 40, botHeroes: ["gulp", "nap"] }).replace(`2.${LINK_RULES}.`, `2.${PILOT_RULES}.`);
    const c = challengeFromHash(link);
    expect(c).toMatchObject({ level: 40, links: PILOT_RULES, map: then.map, botHeroes: ["gulp", "nap"] });
    expect(hash(c)).toBe(link); // the answer is the same duel
    expect(challengeFromHash(hash({ ...LEVEL, level: 40, botHeroes: ["gulp", "nap"] }))).toBeNull(); // today 40 has one rival
  });

  it("to Hush, sent before he was a hero of his own, still open", () => {
    const link = hash({ ...LEVEL, level: 100, botHeroes: ["gulp"] }).replace(`2.${LINK_RULES}.`, `2.${TEN_RULES}.`);
    expect(challengeFromHash(link)).toMatchObject({ level: 100, links: TEN_RULES, botHeroes: ["hush"] });
  });

  it("of the game before are known as links that cannot be opened: another cast, another ladder", () => {
    const old = [hash({ ...DUEL, botHero: "gulp" }).replace("gulp", "juno"), hash(LEVEL).replace(`2.${LINK_RULES}.`, "2.7.")]; // 7: the ladder of Classic
    for (const h of old) {
      expect(hasChallenge(h), h).toBe(true);
      expect(challengeFromHash(h), h).toBeNull();
    }
    expect(hasChallenge("")).toBe(false);
    expect(hasChallenge("#other=1")).toBe(false);
  });
});
