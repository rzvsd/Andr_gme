import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EDITION } from "../src/config/edition.js";
import { MenuScene } from "../src/scenes/MenuScene.js";
import { StoryScene } from "../src/scenes/StoryScene.js";
import { StoryResultScene } from "../src/scenes/StoryResultScene.js";
import { STORY_STORAGE_KEY, emptyStory, loadStory, recordStoryMatch, saveStory } from "../src/story/index.js";
import { storyFormSource } from "../src/story/formSource.js";
import { openScreen } from "./helpers/menuScreens.js";

// The story edition (Razvan 2026-12-27: only the LIGHTS OUT heroes, Classic archived): Home leads into the story only.
const winAll = (s, upTo, hero = "dot") => { for (let n = 1; n <= upTo; n += 1) s = recordStoryMatch(s, n, { won: true, hero }).state; return s; };

describe("story edition (T-489)", () => {
  let store;
  beforeEach(() => {
    EDITION.storyOnly = true;
    store = new Map();
    vi.stubGlobal("localStorage", { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() });
  });
  afterEach(() => {
    EDITION.storyOnly = false;
    vi.unstubAllGlobals();
  });

  it("Home has no door to Classic: PLAY, MAP, HEROES, the name, the hero and Settings", () => {
    const { s } = openScreen(new MenuScene(), { state: { tutorialDone: true } });
    expect(s.controls.map((c) => c.id).sort()).toEqual(["hero", "name", "play", "rail:heroes", "rail:map", "settings"]);
    expect(s.look.lookId).toBe("dot1");
  });

  it("the first PLAY opens the intro, then PLAY goes straight to the next story level", () => {
    let { s, game, went } = openScreen(new MenuScene(), { state: { tutorialDone: true } });
    s.controls.find((c) => c.id === "play").onPress(game);
    expect(went.at(-1)[0]).toBe("story_intro");
    expect(went.at(-1)[1].next).toEqual({ scene: "versus", payload: { story: 1 } });
    expect(loadStory().introSeen).toBe(true);
    saveStory(winAll(loadStory(), 3));
    s.buildControls();
    s.controls.find((c) => c.id === "play").onPress(game);
    expect(went.at(-1)[0]).toBe("versus");
    expect(went.at(-1)[1]).toEqual({ story: 4 });
  });

  it("MAP opens the story page, HEROES the forms of the hero", () => {
    const { s, game, went } = openScreen(new MenuScene(), { state: { tutorialDone: true } });
    s.controls.find((c) => c.id === "rail:map").onPress(game);
    s.controls.find((c) => c.id === "rail:heroes").onPress(game);
    expect(went.map(([to]) => to)).toEqual(["story", "story_form"]);
    expect(went[1][1].hero).toBe("dot");
  });

  it("the story page opens only won levels and the next; Gulp is picked once he joined", () => {
    const { s, game, went } = openScreen(new StoryScene(), { state: { tutorialDone: true } });
    saveStory(winAll(emptyStory(), 10));
    s.setUp();
    expect(s.picked).toBe(11);
    expect(s.controls.find((c) => c.id === "level:12").disabled).toBe(true);
    expect(s.controls.find((c) => c.id === "level:5").disabled).toBe(false);
    s.controls.find((c) => c.id === "hero:gulp").onPress(game);
    expect(loadStory().hero).toBe("gulp");
    expect(s.controls.find((c) => c.id === "hero:nap").disabled).toBe(true);
    s.controls.find((c) => c.id === "play").onPress(game);
    expect(went.at(-1)[0]).toBe("story_intro"); // the intro was never seen
  });

  it("the result of the first win of 10 goes through the memory card, then on to 11", () => {
    const told = recordStoryMatch(winAll(emptyStory(), 9), 10, { won: true, hero: "dot" });
    const payload = { story: { n: 10, won: true, card: told.card, joined: told.joined, formOpened: told.formOpened }, stats: { p1Kills: 3, p2Kills: 1 } };
    const { s, game, went } = openScreen(new StoryResultScene(), { state: {}, payload });
    saveStory(told.state);
    s.setUp(payload);
    s.controls.find((c) => c.id === "main").onPress(game);
    expect(went.at(-1)).toEqual(["story_card", { level: 10, next: { scene: "versus", payload: { story: 11 } } }]);
    expect(told.formOpened).toBe("dot"); // 10 wins and a champion: the side key leads to FORMS
    expect(s.controls.find((c) => c.id === "side")).toBeTruthy();
  });

  it("a lost story level is tried again; the story save is its own key", () => {
    const { s, game, went } = openScreen(new StoryResultScene(), { state: {}, payload: { story: { n: 3, won: false }, stats: { p1Kills: 1, p2Kills: 3 } } });
    s.controls.find((c) => c.id === "main").onPress(game);
    expect(went.at(-1)[1]).toEqual({ story: 3 });
    expect(STORY_STORAGE_KEY).toBe("story_v1");
  });

  it("the form screen's plug keeps form 4 only by the rule", () => {
    saveStory(winAll(emptyStory(), 5));
    expect(storyFormSource.choose("dot", 4)).toBe(true);
    expect(storyFormSource.read("dot")).toMatchObject({ form: 1, open: false });
    saveStory(winAll(loadStory(), 10));
    storyFormSource.choose("dot", 4);
    expect(storyFormSource.read("dot")).toMatchObject({ form: 4, open: true });
  });
});
