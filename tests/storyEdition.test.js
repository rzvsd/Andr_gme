import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/edition.js", () => ({ LIGHTS_OUT: true }));

import { decodeChallenge, encodeChallenge } from "../src/config/challenge.js";
import { wayTo } from "../src/config/gifts.js";
import { formSource } from "../src/config/formSource.js";
import { levelFor, levelRank, rivalCreatures } from "../src/config/levels.js";
import { createProgress, loadProgress, recordMatch, saveProgress } from "../src/config/progress.js";
import { SCENES } from "../src/core/nav.js";
import { nearestPrize } from "../src/config/nextThing.js";
import { EMPTY_WORLD, encodeWorld } from "../src/hero/dots/world.js";
import { LATER } from "../src/hero/roster.js";
import { DuelScene } from "../src/scenes/DuelScene.js";
import { FormScene, setFormSource } from "../src/scenes/FormScene.js";
import { GameOverScene } from "../src/scenes/GameOverScene.js";
import { HallScene } from "../src/scenes/HallScene.js";
import { LanternBookScene } from "../src/scenes/LanternBookScene.js";
import { LevelsScene } from "../src/scenes/LevelsScene.js";
import { MenuScene } from "../src/scenes/MenuScene.js";
import { RoadScene } from "../src/scenes/RoadScene.js";
import { SettingsScene, resetDialogSpec } from "../src/scenes/SettingsScene.js";
import * as WORDS from "../src/ui/words.js";
import { StoryScene } from "../src/scenes/StoryScene.js";
import { lookOf, lookWith } from "../src/scenes/versus/versusHeroLayer.js";
import { WorkshopScene } from "../src/scenes/WorkshopScene.js";
import { afterWinLine } from "../src/ui/storyWords.js";
import { HALL, STORY } from "../src/ui/words.js";
import { checkTargets, later, openScreen, useBakedMeshes } from "./helpers/menuScreens.js";

// LIGHTS OUT! on the screens (Razvan, 2026-12-27): everything of the game stands on Home as before, tied to the story and
// its three heroes. The rules behind it: tests/storyLogic.test.js.
useBakedMeshes(["dot1", "dot4", "gulp1", "gulp4", "nap1", "nap4"]);
setFormSource(formSource);

const play = (p, n) => recordMatch(p, { won: true, playerScore: 3, botScore: 1, rounds: [true], level: { n, rank: levelFor(n).rank }, map: levelFor(n).map });
const climb = (upTo) => { let p = { ...createProgress(), tutorialDone: true }; for (let n = 1; n <= upTo; n += 1) p = play(p, n).state; return { ...p, story: { ...p.story, intro: true } }; };
const press = ({ s, game }, id) => s.controls.find((c) => c.id === id).onPress(game);
const ids = (s) => s.controls.map((c) => c.id);

afterEach(() => vi.unstubAllGlobals());

describe("Home", () => {
  it("has every way of the game, and starts the next level with PLAY", () => {
    const home = openScreen(new MenuScene(), { state: climb(4) });
    for (const id of ["play", "rail:map", "rail:heroes", "rail:road", "rail:book", "settings", "today", "coins", "stars", "bubble", "hero"]) expect(ids(home.s), id).toContain(id);
    press(home, "play");
    expect(home.went.at(-1)).toEqual(["versus", { level: 5 }]);
    press(home, "rail:book");
    expect(home.went.at(-1)[0]).toBe("story");
  });

  it("shows a new player the film first, then plays level 1", () => {
    const home = openScreen(new MenuScene(), { state: { tutorialDone: true } });
    press(home, "play");
    expect(home.went.at(-1)).toEqual(["story_intro", { next: { scene: "versus", payload: { level: 1 } } }]);
    press(home, "play"); // it has been on the screen
    expect(home.went.at(-1)).toEqual(["versus", { level: 1 }]);
  });

  it("tells a player with a link of the game before that it is too old, and leads on", () => {
    const { s, texts, went, game } = openScreen(new MenuScene(), { state: climb(2) });
    game.challenge = { unreadable: true }; // as main.js reads the address
    s.offerChallenge(game);
    later(1000);
    const said = texts().join(" ");
    expect(said).toContain("THIS LINK IS TOO OLD");
    expect(said).not.toMatch(/undefined|NaN/);
    s.hitList().find((c) => c.id === "link:play").onPress(game);
    expect(went).toEqual([["versus", { level: 3 }]]);
  });
});

describe("the hall", () => {
  it("lets Dot, Gulp and Nap be played, and shows those that come later as dark pods with no level", () => {
    const { s } = openScreen(new HallScene(), { state: climb(3), payload: { hero: "clunk" } });
    expect(s.heroes).toEqual(["dot", "mochi", "gulp", "bite", "nap", "clunk", "zip", "ray", "nova", "hoop"]); // by family: Sprouts, Voids, Dreamers, Embers, Bolts, Royals
    expect(ids(s)).toContain("play");
    for (const id of ["upgrade", "forms"]) expect(ids(s)).not.toContain(id);
  });

  it.each(LATER)("says that %s comes later, and never puts it in use", (hero) => {
    const { s, texts, game, went } = openScreen(new HallScene(), { state: climb(23), payload: { hero } });
    later(2000);
    const said = texts().join(" ");
    expect(said).toContain(HALL.comesLater);
    expect(said).not.toMatch(/LEVEL \d+ OPENS|undefined|NaN/);
    s.controls.find((c) => c.id === `pod:${hero}`).onPress(game);
    s.controls.find((c) => c.id === "play").onPress(game);
    expect(loadProgress().equipped.hero).toBe("dot");
    expect(went.at(-1)).toEqual(["versus", { level: 24 }]);
  });

  it("has FORMS and UPGRADE side by side for an open hero, by the touch rules", () => {
    const hall = openScreen(new HallScene(), { state: climb(10), payload: { hero: "gulp" } });
    const pair = ["forms", "upgrade", "play"].map((id) => [id, hall.s.controls.find((c) => c.id === id).touch]);
    checkTargets(pair);
    press(hall, "forms");
    expect(hall.went.at(-1)).toEqual(["story_form", expect.objectContaining({ hero: "gulp" })]);
    expect(loadProgress().equipped.hero).toBe("gulp");
  });
});

describe("the page STORY of the book", () => {
  it.each([[891, 411], [844, 390], [800, 360]])("keeps the touch rules at %i x %i, with every word in place", (width, height) => {
    for (const n of [0, 7, 23, 45, 60]) {
      const { s, texts } = openScreen(new StoryScene(), { state: climb(n), width, height });
      later(2000);
      checkTargets(s.controls.map((c) => [c.id, c.touch]));
      expect(texts().join(" "), `after ${n}`).not.toMatch(/undefined|NaN|\[object/);
    }
  });

  it("shows the clue of a won level, plays it again, and keeps the levels ahead shut", () => {
    const story = openScreen(new StoryScene(), { state: climb(7) });
    expect(story.s.picked).toBe(8);
    press(story, "clue:12");
    expect(story.s.picked).toBe(8);
    press(story, "clue:3");
    expect(story.texts().join(" ")).toContain(STORY.again);
    press(story, "play");
    expect(story.went.at(-1)).toEqual(["versus", { level: 3 }]);
  });

  it("opens a found memory card again, and comes back to its place and to the caller of the book", () => {
    const back = { scene: "hall", payload: { hero: "gulp" } };
    const story = openScreen(new StoryScene(), { state: climb(12), payload: { back } });
    press(story, "clue:10");
    // its chapter's film first, then the card, as when it was won
    expect(story.went.at(-1)).toEqual(["story_end_film", { chapter: 1, next: { scene: "story_card", payload: { level: 10, next: { scene: "story", payload: { level: 10, back } } } } }]);
    press(story, "tab:moments");
    expect(story.went.at(-1)).toEqual(["book", expect.objectContaining({ tab: "moments", back })]);
    press(story, "back");
    expect(story.went.at(-1)).toEqual(["hall", { hero: "gulp" }]);
  });

  it("goes on up the ladder with PLAY once the story is read", () => {
    const story = openScreen(new StoryScene(), { state: climb(113) });
    expect(story.s.picked).toBeNull();
    press(story, "play");
    expect(story.went.at(-1)).toEqual(["versus", { level: 114 }]);
  });
});

// A save keeps the world on a hero as a code (progress.worlds). An old player may have dressed Gulp long before the story.
describe("a hero the player has dressed", () => {
  const code = encodeWorld({ ...EMPTY_WORLD, colour: "mint" });
  const dressed = (n) => { const p = climb(n); return { ...p, worlds: { ...p.worlds, gulp: code, dot: code } }; };

  it("wears its world in each of its forms, and a hero who joins wears his story look", () => {
    const p = dressed(8);
    expect(lookWith(p, "form", "gulp4")).toBe(`gulp4~${code}`);
    expect(lookWith(p, "form", "gulp1")).toBe(lookOf(p, "gulp"));
    expect(lookWith(p, "form", "nap4")).toBe("nap4"); // nobody dressed Nap
    // On one fixed day: each day has its own goals, their stars bring a gift of the Star Road nearer than the champion on some.
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 27, 12) });
    try {
      const { picture } = nearestPrize(dressed(37)).thing; // Clunk, who joins at 40, is near
      expect([picture, lookWith(p, picture.kind, picture.id)]).toEqual([{ kind: "hero", id: "clunk" }, "clunk1"]); // in his Ember look
    } finally { vi.useRealTimers(); }
  });

  it("stands on Home, on the result and beside the next champion without a stop", () => {
    for (const n of [0, 9, 10, 20, 37]) {
      const home = openScreen(new MenuScene(), { state: dressed(n) });
      later(1500);
      expect(home.texts().join(" "), `after level ${n}`).not.toMatch(/undefined|NaN/);
    }
    const { state, summary } = play(dressed(19), 20); // Dot's Cosmic form can be opened
    const r = openScreen(new GameOverScene(), { state, payload: { progress: summary, map: levelFor(10).map, botRank: 0, stats: { p1Kills: 3, p2Kills: 1 }, playerLook: "dot1", level: levelFor(10) } });
    later(4000);
    expect(r.texts().join(" ")).not.toMatch(/undefined|NaN/);
  });
});

describe("the result", () => {
  const result = (n) => {
    const before = climb(n - 1);
    const { state, summary } = play(before, n);
    const r = openScreen(new GameOverScene(), { state, payload: { progress: summary, map: levelFor(n).map, botRank: 0, stats: { p1Kills: 3, p2Kills: 1 }, playerLook: "dot1", level: levelFor(n) } });
    r.s.done = true;
    return { ...r, said: r.texts() };
  };

  it("tells the clue of a won level of the story, and none after it", () => {
    expect(result(3).said).toContain(afterWinLine(3));
    expect(result(23).said).toContain(afterWinLine(23)); // chapter 3
    expect(result(43).said).toContain(afterWinLine(43)); // chapter 5
    expect(result(63).said).toContain(afterWinLine(63)); // chapter 7
    expect(afterWinLine(113)).toBe("");
    expect(result(113).s.clue).toBe("");
  });

  it("makes a challenge link that a friend can open, on a level of the story and after it", () => {
    for (const n of [7, 10, 20, 23, 30]) {
      const level = levelFor(n);
      const botKeys = rivalCreatures(level, "dot");
      const { s } = openScreen(new GameOverScene(), { state: climb(1), payload: { progress: null, map: level.map, botRank: levelRank(level), botKey: botKeys[0], botKeys, rounds: [true, true, true], stats: { p1Kills: 3, p2Kills: 0 }, playerLook: "dot1", level } });
      expect(decodeChallenge(encodeChallenge(s.challengeOut)), `level ${n}`).toMatchObject({ level: n, botHeroes: botKeys, score: [3, 0] });
    }
  });

  it("gives a Cosmic form that is ready, and the relic of a boss, as gifts that lead to their pages", () => {
    const r = result(20);
    const all = [r.s.gift, ...r.s.slots].filter(Boolean);
    expect(JSON.stringify(all)).toContain('"dot4"');
    expect(JSON.stringify(all)).toContain('"jar"');
    expect(wayTo({ kind: "relic", id: "jar" })).toEqual({ scene: "workshop", payload: { tab: "relics" } });
    expect(r.said.join(" ")).not.toMatch(/undefined|NaN/);
  });
});

describe("a lost level", () => {
  const lose = (coins) => {
    const level = levelFor(19), before = { ...climb(18), coins };
    const { state, summary } = recordMatch(before, { won: false, playerScore: 1, botScore: 3, rounds: [true, false, false, false], level: { n: 19, rank: level.rank }, map: level.map });
    const botKeys = rivalCreatures(level, "dot");
    return openScreen(new GameOverScene(), { state: { ...state, coins }, payload: { progress: summary, map: level.map, botRank: levelRank(level), botKey: botKeys[0], botKeys, rounds: [true, false, false, false], stats: { p1Kills: 1, p2Kills: 3 }, playerLook: "dot1", level } });
  };

  it("shows the way to an upgrade the coins can pay, beside TRY AGAIN", () => {
    const r = lose(900);
    expect(ids(r.s)).toEqual(expect.arrayContaining(["rematch", "upgrade", "menu"]));
    expect(ids(r.s)).not.toContain("challenge");
    press(r, "upgrade");
    expect(r.went.at(-1)).toEqual(["workshop", { tab: "upgrades" }]);
  });

  it("keeps CHALLENGE there while there is nothing to buy", () => {
    expect(ids(lose(5).s)).not.toContain("upgrade");
  });
});

describe("the menu tree", () => {
  it("reaches every place from Home by the keys of the pages", () => {
    const pages = { menu: MenuScene, levels: LevelsScene, duel: DuelScene, hall: HallScene, workshop: WorkshopScene, book: LanternBookScene, road: RoadScene, settings: SettingsScene, story: StoryScene, story_form: FormScene };
    const state = climb(11);
    const reached = new Set(["menu"]);
    for (const name of reached) { // grows on the way
      if (!pages[name]) continue;
      const open = () => openScreen(new pages[name](), { state: { ...state } });
      for (const id of ids(open().s)) {
        const page = open();
        const c = page.s.controls.find((k) => k.id === id);
        if (!c || c.disabled || !c.onPress || id === "bubble") continue;
        c.onPress(page.game);
        for (const [to, payload] of page.went) {
          reached.add(to);
          if (to === "story_end_film") reached.add(payload.next.scene); // a film goes on by itself to its card
        }
      }
    }
    // the result and the talk after level 59 come from a match
    expect([...reached].sort()).toEqual(SCENES.filter((n) => !["game_over", "story_talk", "story_finale", "story_smile", "story_key"].includes(n)).sort());
  });
});

describe("Light in place of coins (the story plan, Getting stronger)", () => {
  it("never says coins on a screen, and keeps the numbers and the save as they were", () => {
    const said = [];
    const read = (v) => {
      if (typeof v === "string") said.push(v);
      else if (typeof v === "function") said.push(String(v(2, 3, 4)));
      else if (v && typeof v === "object") Object.values(v).forEach(read);
    };
    for (const group of [WORDS.EVENT, WORDS.NEXT, WORDS.HALL, WORDS.RESULT, WORDS.HERO_PAGE, WORDS.LEVELS]) for (const [k, v] of Object.entries(group)) if (!["friendScore", "score"].includes(k)) read(v);
    expect(said.filter((t) => /coin/i.test(t))).toEqual([]);
    expect(WORDS.NEXT.coins(30)).toBe("+30 LIGHT");
    expect(resetDialogSpec({ ...createProgress(), coins: 12 }, () => {}).lines[0].text).toContain("12 Light");
    expect(createProgress().coins).toBe(0);
  });
});

describe("the ticket on the map", () => {
  it.each([[61, ["ray1"]], [71, ["viperg"]], [73, ["viperg", "frostg"]], [80, ["hollow"]]])("level %i shows who waits there in its own look", (level, looks) => {
    const { s, texts } = openScreen(new LevelsScene(), { state: { levels: "3".repeat(level - 1), tutorialDone: true, playMode: "levels" }, payload: { level } });
    let actors = [];
    s.renderHeroes = (_game, _rig, list) => { actors = list; };
    texts();
    expect(actors.filter((a) => a.slot !== "levels-me").map((a) => a.heroId)).toEqual(looks);
  });
});
