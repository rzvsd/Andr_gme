import { readFileSync } from "node:fs";
import { StoryScene } from "../src/scenes/StoryScene.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SCENES, SECTIONS, TRAVEL_KINDS, backLabel, backTarget, callerOf, depthOf, goTo, goUp, parentOf, sectionOf, tabOf, tabsOf, travelKind } from "../src/core/nav.js";
import { LanternBookScene } from "../src/scenes/LanternBookScene.js";
import { DuelScene } from "../src/scenes/DuelScene.js";
import { HallScene } from "../src/scenes/HallScene.js";
import { LevelsScene } from "../src/scenes/LevelsScene.js";
import { MenuScene } from "../src/scenes/MenuScene.js";
import { SettingsScene } from "../src/scenes/SettingsScene.js";
import { WorkshopScene } from "../src/scenes/WorkshopScene.js";
import { openScreen, useBakedMeshes } from "./helpers/menuScreens.js";

useBakedMeshes();

// The menu tree of harness/design/lobby.md 2 and the travel kinds of its section 5.
const PLACES = ["menu", "levels", "event", "duel", "hall", "workshop", "road", "book", "settings"]; // every scene with the frame
const RESULT = { won: true, stats: { p1Kills: 3, p2Kills: 1 } };
const FROM_RESULT = { card: "moment.firstWin", back: { scene: "game_over", payload: { ...RESULT, seen: true } } }; // GameOverScene.openBook
const FROM_HALL = { back: { scene: "hall", payload: { hero: "zip" } } }; // the BOOK key of the hall

describe("the menu tree", () => {
  it("knows the eleven scenes of the brief, and every scene the game registers", () => {
    expect(SCENES).toEqual(["menu", "levels", "event", "duel", "hall", "workshop", "road", "book", "settings", "game_over", "versus", "story", "story_form", "story_result", "story_intro", "story_card"]);
    const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
    const registered = [...main.matchAll(/registerScene\("(\w+)"/g)].map((m) => m[1]);
    expect(registered.length).toBeGreaterThanOrEqual(9);
    for (const name of registered) expect(SCENES, name).toContain(name);
  });

  it("puts the sections and Settings under the lobby and the hero page under the hall", () => {
    for (const name of ["levels", "event", "duel", "hall", "road", "book", "settings"]) expect(parentOf(name), name).toBe("menu");
    expect(parentOf("workshop")).toBe("hall");
    expect(parentOf("game_over")).toBe("menu");
    expect(parentOf("menu")).toBeNull(); // the roof: Android Back leaves the app
    expect(parentOf("versus")).toBeNull(); // Back pauses a match
    expect(parentOf("nowhere")).toBeNull();
  });

  it("keeps the caller of the book: Result, or the hall", () => {
    expect(parentOf("book", FROM_RESULT)).toBe("game_over");
    expect(backTarget("book", FROM_RESULT)).toEqual({ scene: "game_over", payload: { ...RESULT, seen: true } });
    expect(backLabel("book", FROM_RESULT)).toBe("RESULT");
    expect(backTarget("book", FROM_HALL)).toEqual({ scene: "hall", payload: { hero: "zip" } });
    expect(backLabel("book", FROM_HALL)).toBe("HALL");
    // opened from the rail or the bubble: no caller, so the lobby
    expect(backTarget("book", { card: "moment.firstWin" })).toEqual({ scene: "menu", payload: undefined });
    expect(backTarget("book", undefined)).toEqual({ scene: "menu", payload: undefined });
  });

  it("keeps the caller of Settings in the same way", () => {
    expect(parentOf("settings")).toBe("menu");
    expect(parentOf("settings", { back: { scene: "hall" } })).toBe("hall");
    expect(backTarget("settings", { back: { scene: "levels", payload: { level: 7 } } })).toEqual({ scene: "levels", payload: { level: 7 } });
  });

  it("takes no caller that cannot be gone back to, and none for any other scene", () => {
    for (const back of [{ scene: "versus" }, { scene: "book" }, { scene: "nowhere" }, {}, "hall", null]) expect(parentOf("book", { back }), JSON.stringify(back)).toBe("menu");
    expect(parentOf("settings", { back: { scene: "settings" } })).toBe("menu");
    for (const name of ["levels", "duel", "hall", "road", "game_over"]) expect(parentOf(name, { back: { scene: "book" } }), name).toBe("menu");
    expect(parentOf("workshop", { back: { scene: "menu" } })).toBe("hall");
  });

  it("gives the caller as the payload holds it, for a page to hand on when it changes its tab", () => {
    expect(callerOf("book", FROM_RESULT)).toBe(FROM_RESULT.back);
    expect(callerOf("book", FROM_HALL)).toBe(FROM_HALL.back);
    expect(callerOf("settings", FROM_HALL)).toBe(FROM_HALL.back);
    for (const payload of [undefined, null, {}, { card: "moment.firstWin" }, { back: { scene: "versus" } }, { back: { scene: "book" } }, { back: "hall" }]) {
      expect(callerOf("book", payload), JSON.stringify(payload)).toBeNull();
    }
    for (const name of ["menu", "levels", "duel", "hall", "workshop", "road", "game_over", "versus"]) expect(callerOf(name, FROM_HALL), name).toBeNull();
  });

  it("counts the depth: lobby 0, section 1, page 2", () => {
    expect(depthOf("menu")).toBe(0);
    for (const name of ["levels", "duel", "hall", "road", "book", "settings"]) expect(depthOf(name), name).toBe(1);
    expect(depthOf("workshop")).toBe(2);
    for (const name of PLACES) if (parentOf(name)) expect(depthOf(name), name).toBe(depthOf(parentOf(name)) + 1);
  });

  it("is never more than two BACKs from the lobby", () => {
    for (const name of SCENES.filter((s) => s !== "menu" && s !== "versus")) {
      let at = name;
      let steps = 0;
      while (at !== "menu") {
        at = parentOf(at);
        steps += 1;
        expect(steps, name).toBeLessThanOrEqual(2);
      }
    }
  });

  it("names BACK after the place it leads to", () => {
    for (const name of ["levels", "duel", "hall", "road", "book", "settings", "game_over"]) expect(backLabel(name), name).toBe("HOME");
    expect(backLabel("workshop")).toBe("HALL");
    expect(backLabel("menu")).toBe("");
    expect(backLabel("versus")).toBe("");
    // a word for every place BACK can lead to
    for (const scene of SCENES.filter((s) => s !== "versus")) expect(backLabel("settings", { back: { scene } }), scene).toMatch(scene === "settings" ? /^HOME$/ : /^[A-Z]{3,8}$/);
  });
});

describe("the rail", () => {
  it("has four sections in the order of the rail", () => {
    expect(SECTIONS.map((s) => [s.id, s.scene, s.word])).toEqual([["map", "levels", "MAP"], ["heroes", "hall", "HEROES"], ["road", "road", "ROAD"], ["book", "book", "BOOK"]]);
    for (const s of SECTIONS) {
      expect(parentOf(s.scene), s.id).toBe("menu"); // one tap from the lobby
      expect(sectionOf(s.scene), s.id).toBe(s.id);
    }
  });

  it("knows the section of every place", () => {
    expect(PLACES.map((name) => [name, sectionOf(name)])).toEqual([
      ["menu", null], ["levels", "map"], ["event", "map"], ["duel", "map"], ["hall", "heroes"], ["workshop", "heroes"], ["road", "road"], ["book", "book"], ["settings", null],
    ]);
    expect(sectionOf("versus")).toBeNull();
    expect(sectionOf("game_over")).toBeNull();
  });

  it("gives the tabs of each section", () => {
    expect(tabsOf("map")).toEqual([{ id: "islands", word: "ISLANDS", scene: "levels", payload: undefined }, { id: "event", word: "EVENT", scene: "event", payload: undefined }, { id: "duel", word: "FREE DUEL", scene: "duel", payload: undefined }]);
    expect(tabsOf("road")).toEqual([{ id: "road", word: "STAR ROAD", scene: "road", payload: { tab: "road" } }, { id: "today", word: "TODAY", scene: "road", payload: { tab: "today" } }]);
    expect(tabsOf("heroes")).toEqual([]);
    expect(tabsOf("nowhere")).toEqual([]);
    expect(tabsOf(null)).toEqual([]);
    for (const s of SECTIONS) {
      expect(tabsOf(s.id).length, s.id).toBeLessThanOrEqual(4); // the frame holds four
      for (const t of tabsOf(s.id)) expect(sectionOf(t.scene), t.id).toBe(s.id);
      if (tabsOf(s.id).length) expect(tabsOf(s.id)[0].scene, s.id).toBe(s.scene); // the disc opens the first tab
    }
  });

  it("has the tabs of the book as the book has them today", () => {
    expect(tabsOf("book").map((t) => [t.id, t.word])).toEqual([["creatures", "HEROES"], ["moments", "TROPHIES"], ["records", "RECORDS"]]);
    expect(tabsOf("book").map((t) => t.id)).toEqual(Object.keys(new LanternBookScene().shelfLists)); // a list of shelves for each
    for (const t of tabsOf("book")) expect(t).toMatchObject({ scene: "book", payload: { tab: t.id } });
  });

  it("says which tab a place stands on", () => {
    expect(tabOf("levels")).toBe("islands");
    expect(tabOf("levels", { level: 12 })).toBe("islands");
    expect(tabOf("event")).toBe("event");
    expect(tabOf("duel")).toBe("duel");
    expect(tabOf("road")).toBe("road");
    expect(tabOf("road", { tab: "today" })).toBe("today");
    expect(tabOf("road", { tab: "nothing" })).toBe("road");
    expect(tabOf("book", { tab: "moments" })).toBe("moments");
    expect(tabOf("book", { card: "moment.firstWin" })).toBe("creatures");
    for (const name of ["menu", "hall", "workshop", "settings", "versus", "game_over"]) expect(tabOf(name), name).toBeNull();
  });
});

// Every way the game can go from one scene to another: the go() and switchScene calls of the scenes, the back router
// (platform/back.js) and the ways of the brief (rail, name, TODAY card, bubble, the frame's stars, coins, gear and HOME, the gift tickets).
// [from, to, payload of `to`, payload `from` was opened with, kind]
const WAYS = [
  // the lobby
  ["menu", "levels", undefined, undefined, "open"], // rail MAP
  ["menu", "event", undefined, undefined, "open"], // the door EVENT
  ["menu", "hall", { hero: "zip" }, undefined, "open"], // rail HEROES, bubble NEW HERO
  ["menu", "road", { tab: "road" }, undefined, "open"], // rail ROAD, the stars
  ["menu", "road", { tab: "today" }, undefined, "open"], // TODAY card, bubble
  ["menu", "book", undefined, undefined, "open"], // rail BOOK
  ["menu", "book", { card: "moment.firstWin", tab: "moments" }, undefined, "open"], // bubble NEW CARD
  ["menu", "duel", undefined, undefined, "open"], // bubble NEW MAP
  ["menu", "settings", undefined, undefined, "open"], // gear
  ["menu", "workshop", { tab: "upgrades" }, undefined, "carry"], // name, coins, bubble
  ["menu", "versus", { level: 4 }, undefined, "iris"], // PLAY
  ["menu", "versus", { challenge: {} }, undefined, "iris"], // a friend's challenge
  // the story (T-489)
  ["menu", "story", undefined, undefined, "open"], // rail MAP of the story edition, the Story door
  ["menu", "story_form", { hero: "dot" }, undefined, "open"], // rail HEROES and the name in the story edition
  ["menu", "story_intro", { next: { scene: "versus" } }, undefined, "open"], // the first PLAY of the story
  ["versus", "story_result", { story: { n: 1 } }, undefined, "fade"], // a story match ends
  ["settings", "story_intro", { next: { scene: "settings" } }, undefined, "open"], // REPLAY TUTORIAL in the story edition: the intro
  // the map
  ["levels", "menu", undefined, undefined, "close"],
  ["levels", "duel", undefined, undefined, "slide"],
  ["duel", "levels", undefined, undefined, "slide"],
  ["levels", "event", undefined, undefined, "slide"],
  ["event", "duel", undefined, undefined, "slide"],
  ["event", "menu", undefined, undefined, "close"],
  ["event", "versus", { event: { duel: 1 } }, undefined, "iris"],
  ["duel", "menu", undefined, undefined, "close"],
  ["levels", "versus", { level: 4 }, undefined, "iris"], // PLAY closes on the key
  ["duel", "versus", { daily: false, map: "tower", botRank: 1 }, undefined, "iris"],
  // the heroes
  ["hall", "menu", undefined, { hero: "zip" }, "close"],
  ["hall", "workshop", { tab: "upgrades" }, undefined, "carry"], // UPGRADE, coins
  ["workshop", "hall", undefined, { tab: "upgrades" }, "carry"], // BACK
  ["workshop", "menu", undefined, { tab: "thing" }, "carry"], // HOME
  ["workshop", "workshop", { tab: "upgrades" }, { tab: "thing" }, "slide"], // coins on the hero page
  ["hall", "book", FROM_HALL, undefined, "open"],
  ["book", "hall", { hero: "zip" }, FROM_HALL, "close"],
  ["hall", "versus", { level: 4 }, undefined, "iris"],
  ["workshop", "versus", { level: 4 }, undefined, "iris"],
  // the road
  ["road", "menu", undefined, { tab: "today" }, "close"],
  ["road", "road", { tab: "today" }, { tab: "road" }, "slide"],
  ["road", "road", { tab: "road" }, { tab: "today" }, "slide"],
  ["road", "workshop", { tab: "thing" }, { tab: "road" }, "open"], // a ticket: SEE IN WORKSHOP
  ["road", "duel", undefined, { tab: "road" }, "open"], // a ticket: PLAY HERE
  ["road", "versus", { daily: true }, { tab: "today" }, "iris"], // PLAY DAILY
  // the book
  ["book", "menu", undefined, undefined, "close"],
  ["book", "book", { tab: "moments" }, { tab: "creatures" }, "slide"],
  ["book", "game_over", { ...RESULT, seen: true }, FROM_RESULT, "fade"],
  // the stars and the coins of the frame, from the other pages
  ["levels", "road", { tab: "road" }, undefined, "open"],
  ["duel", "road", { tab: "road" }, undefined, "open"],
  ["hall", "road", { tab: "road" }, undefined, "open"],
  ["workshop", "road", { tab: "road" }, { tab: "upgrades" }, "open"],
  ["book", "road", { tab: "road" }, undefined, "open"],
  ["settings", "road", { tab: "road" }, undefined, "open"],
  ["levels", "workshop", { tab: "upgrades" }, undefined, "open"],
  ["duel", "workshop", { tab: "upgrades" }, undefined, "open"],
  ["road", "workshop", { tab: "upgrades" }, { tab: "today" }, "open"],
  ["book", "workshop", { tab: "upgrades" }, undefined, "open"],
  ["settings", "workshop", { tab: "upgrades" }, undefined, "open"],
  // Settings
  ["settings", "menu", undefined, undefined, "close"], // BACK, and after a reset
  ["settings", "versus", undefined, undefined, "fade"], // REPLAY TUTORIAL
  // the match and its result
  ["versus", "game_over", RESULT, { level: 4 }, "fade"],
  ["versus", "menu", { from: "versus" }, { level: 4 }, "fade"], // QUIT TO HOME
  ["game_over", "versus", { level: 5 }, RESULT, "fade"], // NEXT, REMATCH
  ["game_over", "menu", undefined, RESULT, "fade"],
  ["game_over", "levels", undefined, RESULT, "fade"], // after a level
  ["game_over", "event", undefined, RESULT, "fade"], // after a duel of the event
  ["game_over", "book", FROM_RESULT, RESULT, "fade"],
  ["game_over", "workshop", { tab: "thing" }, RESULT, "fade"], // BIGGER TOY, WEAR IT
];

describe("travel", () => {
  it.each(WAYS)("%s to %s", (from, to, payload, fromPayload, kind) => {
    expect(travelKind(from, to, payload, fromPayload)).toBe(kind);
  });

  it("covers every switch the scenes make today", () => {
    // from a scene file to the scenes it names in go(game, "...") or switchScene("..."); BACK and the back router go
    // where the tree and a payload say (goBack)
    const files = { menu: "MenuScene", event: "EventScene", duel: "DuelScene", hall: "HallScene", workshop: "WorkshopScene", levels: "LevelsScene", settings: "SettingsScene", game_over: "GameOverScene", versus: "TowerScene" };
    for (const [from, file] of Object.entries(files)) {
      const src = readFileSync(new URL(`../src/scenes/${file}.js`, import.meta.url), "utf8");
      const named = [...src.matchAll(/(?:switchScene\??\.?\(\s*|\bgo\(\s*[\w.?]+\s*,\s*)"(\w+)"/g)].map((m) => m[1]);
      expect(named.length, `${file} names a scene`).toBeGreaterThanOrEqual(1); // the pattern still finds the calls
      for (const to of named) expect(WAYS.some(([a, b]) => a === from && b === to), `${from} to ${to}`).toBe(true);
    }
  });

  it("no page of the kit switches past the travel: its scenes go through go() and goBack()", () => {
    for (const file of ["EventScene", "DuelScene", "HallScene", "WorkshopScene", "LevelsScene", "SettingsScene", "GameOverScene", "LanternBookScene"]) {
      const src = readFileSync(new URL(`../src/scenes/${file}.js`, import.meta.url), "utf8");
      expect(src, file).not.toMatch(/switchScene/);
      expect(src, file).toMatch(/sceneName = "\w+";/);
    }
  });

  it("gives one of the six kinds for any two scenes", () => {
    expect(TRAVEL_KINDS).toEqual(["open", "close", "slide", "carry", "iris", "fade"]);
    for (const from of SCENES) for (const to of SCENES) expect(TRAVEL_KINDS, `${from} to ${to}`).toContain(travelKind(from, to));
  });

  it("fades with a match or a result on either side, but for a PLAY key of a menu place", () => {
    const play = ["menu", "levels", "event", "duel", "hall", "workshop", "road", "story"]; // Settings replays the tutorial with the fade
    for (const other of SCENES) {
      for (const match of ["versus", "game_over"]) {
        expect(travelKind(match, other), `${match} to ${other}`).toBe("fade");
        expect(travelKind(other, match), `${other} to ${match}`).toBe(match === "versus" && play.includes(other) ? "iris" : "fade");
      }
    }
  });

  it("never fades between two menu places", () => {
    for (const from of PLACES) for (const to of PLACES) if (from !== to) expect(travelKind(from, to), `${from} to ${to}`).not.toBe("fade");
  });

  it("carries the hero between the lobby or the hall and the hero page, both ways", () => {
    for (const spot of ["menu", "hall"]) {
      expect(travelKind(spot, "workshop")).toBe("carry");
      expect(travelKind("workshop", spot)).toBe("carry");
    }
    for (const other of ["levels", "event", "duel", "road", "book", "settings"]) expect(travelKind(other, "workshop"), other).toBe("open");
  });

  it("opens to a deeper place and closes to the parent", () => {
    for (const from of PLACES) {
      for (const to of PLACES) {
        const kind = travelKind(from, to);
        if (depthOf(to) > depthOf(from)) expect(["open", "carry"], `${from} to ${to}`).toContain(kind);
        if (to === parentOf(from)) expect(["close", "carry"], `${from} to ${to}`).toContain(kind);
      }
    }
  });

  it("slides only between tabs", () => {
    const slides = PLACES.flatMap((from) => PLACES.filter((to) => travelKind(from, to) === "slide").map((to) => `${from} ${to}`));
    expect(slides).toEqual(["levels levels", "levels event", "levels duel", "event levels", "event event", "event duel", "duel levels", "duel event", "duel duel", "workshop workshop", "road road", "book book"]);
  });

  it("fades from nowhere and to a scene it does not know", () => {
    expect(travelKind(null, "menu", { restart: true })).toBe("fade"); // the first scene of the app
    expect(travelKind(undefined, "menu")).toBe("fade");
    expect(travelKind("menu", "nowhere")).toBe("fade");
    expect(travelKind("menu", "menu")).toBe("fade");
  });
});

describe("going there", () => {
  // A game that travels, and one that only switches (an old build, a test double).
  const travelling = (at, payload, answer = true) => {
    const calls = [];
    return { calls, currentSceneName: at, currentPayload: payload, travel: (...a) => { calls.push(["travel", ...a]); return answer; }, switchScene: (...a) => { calls.push(["switch", ...a]); return answer; } };
  };
  const switching = (at, payload, answer = true) => {
    const calls = [];
    return { calls, currentSceneName: at, currentPayload: payload, switchScene: (...a) => { calls.push(a); return answer; } };
  };

  it("travels when the game can, with the payload and what the caller says about the way", () => {
    const game = travelling("menu");
    expect(goTo(game, "hall", { hero: "zip" }, { kind: "open", origin: { x: 1, y: 2, r: 3 } })).toBe(true);
    expect(goTo(game, "settings")).toBe(true);
    expect(game.calls).toEqual([["travel", "hall", { hero: "zip" }, { kind: "open", origin: { x: 1, y: 2, r: 3 } }], ["travel", "settings", undefined, undefined]]);
  });

  it("is the plain switch with the same arity where the game has no travel", () => {
    const game = switching("settings");
    expect(goTo(game, "versus")).toBe(true);
    expect(goTo(game, "menu", { from: "settings" }, { kind: "close" })).toBe(true);
    expect(game.calls).toEqual([["versus"], ["menu", { from: "settings" }]]); // one argument stays one argument
  });

  it("answers as the game answers, and false without a game", () => {
    expect(goTo(travelling("menu", undefined, false), "nowhere")).toBe(false);
    expect(goTo(switching("menu", undefined, false), "nowhere")).toBe(false);
    expect(goTo(switching("menu", undefined, undefined), "hall")).toBe(true); // a switch that answers nothing went
    expect(goTo(null, "hall")).toBe(false);
    expect(goTo({}, "hall")).toBe(false);
  });

  it("goes one level up the tree with the kind of that way", () => {
    for (const [at, payload, to, toPayload, kind] of [
      ["hall", { hero: "zip" }, "menu", undefined, "close"],
      ["workshop", { tab: "thing" }, "hall", undefined, "carry"],
      ["levels", undefined, "menu", undefined, "close"],
      ["book", FROM_HALL, "hall", { hero: "zip" }, "close"],
      ["book", FROM_RESULT, "game_over", { ...RESULT, seen: true }, "fade"],
      ["settings", undefined, "menu", undefined, "close"],
      ["game_over", RESULT, "menu", undefined, "fade"],
    ]) {
      const game = travelling(at, payload);
      expect(goUp(game), at).toBe(true);
      expect(game.calls, at).toEqual([["travel", to, toPayload, { kind }]]);
    }
  });

  it("has no way up from the lobby, from a match and from nowhere", () => {
    for (const at of ["menu", "versus", null, "nowhere"]) {
      const game = travelling(at);
      expect(goUp(game), String(at)).toBe(false);
      expect(game.calls).toEqual([]);
    }
    expect(goUp(null)).toBe(false);
  });
});

// Every place has a door that is always there. The bubble leads to one thing at a time, so it is no door; the Result
// comes after a match, and the road page is not built yet: only its door counts.
describe("every place can be reached from the lobby", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("by the controls of the pages, without the bubble", () => {
    const pages = { menu: MenuScene, levels: LevelsScene, duel: DuelScene, hall: HallScene, workshop: WorkshopScene, book: LanternBookScene, settings: SettingsScene, story: StoryScene };
    const state = { tutorialDone: true, levels: "222" };
    const reached = new Set(["menu"]);
    for (const name of reached) { // grows on the way
      if (!pages[name]) continue;
      const open = () => openScreen(new pages[name](), { state });
      const ids = open().s.controls.filter((c) => c.id !== "bubble" && !c.disabled && c.onPress).map((c) => c.id);
      for (const id of ids) {
        const { s, game, went } = open();
        s.controls.find((c) => c.id === id)?.onPress(game);
        for (const [to] of went) reached.add(to);
      }
    }
    // The Result and the story's result and memory card come after a match.
    expect([...reached].sort()).toEqual(SCENES.filter((n) => !["game_over", "story_result", "story_card"].includes(n)).sort());
  });
});
