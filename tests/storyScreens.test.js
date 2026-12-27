import { afterEach, describe, expect, it, vi } from "vitest";
import { FORM_WINS, cardAt, formView, introAt } from "../src/ui/storyFlow.js";
import { AFTER_WIN, INTRO_CAPTIONS, MEMORY_CARDS, afterWinLine, memoryCard } from "../src/ui/storyWords.js";
import { INTRO } from "../src/theme/storyTokens.js";
import { COLORS, HIT } from "../src/theme/tokens.js";
import { INTRO_LAYOUT, StoryIntroScene } from "../src/scenes/StoryIntroScene.js";
import { CARD_LAYOUT, StoryCardScene, speakerLook } from "../src/scenes/StoryCardScene.js";
import { FORM_LAYOUT, FormScene, formLook, setFormSource } from "../src/scenes/FormScene.js";
import { drawStoryLine } from "../src/ui/storyParts.js";
import { checkTargets, later, openScreen, useBakedMeshes } from "./helpers/menuScreens.js";

// LIGHTS OUT! story screens (T-486..T-488): the intro, the memory cards, the line after a win and the form screen.
useBakedMeshes();
const SIZES = [[844, 390], [800, 360], [891, 411]];
const touch = 56; // the 48/56/10 rule of the menu pages (DESIGN.md)

describe("the intro (T-486)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("lasts forty seconds in ten beats of four, one caption per beat", () => {
    expect([INTRO.totalMs, INTRO.beatMs, INTRO.beats]).toEqual([40000, 4000, 10]);
    expect([0, 3999, 4000, 20000, 36000, 39999].map((t) => introAt(t).beat)).toEqual([0, 0, 1, 5, 9, 9]);
    expect(introAt(39999).done).toBe(false);
    expect(introAt(40000).done).toBe(true);
    expect(INTRO_CAPTIONS).toHaveLength(10);
    for (let b = 0; b < 10; b += 1) expect(introAt(b * 4000 + 2000).caption).toBe(b);
    for (const c of INTRO_CAPTIONS) expect(c.text.length).toBeLessThanOrEqual(64); // one line on a phone
  });

  it("tells the story in order: light, windows, the game, crack, bite, black, eyes, a shot in the dark, the quest, grin, the other eyes, title", () => {
    const at = (t) => introAt(t);
    expect([at(2000).lights, at(2000).lamp, at(2000).windows]).toEqual([1, true, 0]);
    expect(at(5500).windows).toBeGreaterThan(1);
    expect(at(7500).windows).toBe(6);
    expect([at(6000).game, at(10000).game, at(13000).game]).toEqual([0, 1, 0]);
    expect([at(12000).crack, at(15900).crack]).toEqual([0, 1]);
    expect(at(17500).hand).toBeGreaterThan(0.5);
    expect([at(18100).bitten, at(18300).bitten]).toEqual([false, true]);
    expect([at(18700).lights, at(19200).lights, at(19200).windows]).toEqual([1, 0, 0]);
    expect([at(22000).eyes, at(24500).eyes]).toEqual([1, 0]);
    expect([at(25000).shot, at(27000).shot]).toEqual([null, null]);
    expect(at(25900).shot.t).toBeCloseTo(0.5);
    expect(at(30500).lights).toBeCloseTo(0.3);
    expect([at(31500).windows, at(30500).memories]).toEqual([2, 1]);
    expect([at(32000).grin, at(33500).grin]).toEqual([0, 1]);
    expect([at(34000).hush, at(35500).hush]).toEqual([0, 1]);
    expect([at(35900).title, at(37500).title]).toEqual([0, 1]);
    expect([at(38000).fly, at(39800).fly]).toEqual([0, 1]);
  });

  it("flashes white once, softly, under three light changes a second, and never with REDUCE FLASHING", () => {
    const flashes = Array.from({ length: 4000 }, (_, i) => introAt(i * 10).flash);
    const lit = flashes.map((f) => f > 0);
    expect(lit.filter((on, i) => on && !lit[i - 1]).length).toBe(1);
    expect(Math.max(...flashes)).toBeLessThanOrEqual(0.6);
    expect(lit.filter(Boolean).length * 10).toBeLessThanOrEqual(300);
    for (let t = 0; t <= 40000; t += 50) {
      const s = introAt(t, { reduce: true });
      expect([s.flash, s.shake, s.fly], `at ${t}`).toEqual([0, 0, 0]);
    }
  });

  it("REDUCE FLASHING shows ten still cards that cross-fade", () => {
    const s = (t) => introAt(t, { reduce: true });
    expect([s(1000).lights, s(9000).game, s(17000).bitten, s(21000).eyes, s(29000).memories, s(33000).grin, s(37000).title]).toEqual([1, 1, true, 1, 1, 1, 1]);
    expect(s(4000).fade).toBe(0);
    expect(s(4000).prev.beat).toBe(0); // under the new card the old one stands: never black between two beats
    expect(s(36200).prev.beat).toBe(8);
    expect(s(1000).prev).toBe(null);
    expect(s(4400).fade).toBe(1);
  });

  it("paints no white frame with REDUCE FLASHING, and always paints a picture under a fading beat", () => {
    const { s } = openScreen(new StoryIntroScene());
    s.reduceFlashing = true;
    const fills = [];
    let style = null;
    const ctx = new Proxy({}, {
      get: (_o, k) => (k === "fillRect" ? () => fills.push(style) : /Gradient$/.test(String(k)) ? () => ({ addColorStop() {} }) : k === "getTransform" ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) : k === "measureText" ? () => ({ width: 10 }) : () => {}),
      set: (_o, k, v) => { if (k === "fillStyle") style = v; return true; },
    });
    for (let t = 0; t < 40000; t += 250) {
      s.startMs = performance.now() - t;
      s.render(ctx, 1, null);
    }
    expect(fills).not.toContain(COLORS.impact);
    s.reduceFlashing = false; // the same frames without it do have the one soft flash: the check can fail
    for (let t = INTRO.crunchAtMs; t < INTRO.crunchAtMs + 300; t += 50) {
      s.startMs = performance.now() - t;
      s.render(ctx, 1, null);
    }
    expect(fills).toContain(COLORS.impact);
  });

  it("SKIP and Back go on to `next`, once", () => {
    for (const [w, h] of SIZES) {
      const { s, tap, went } = openScreen(new StoryIntroScene(), { payload: { next: { scene: "versus", payload: { story: 1 } } }, width: w, height: h });
      s.render(new Proxy({}, { get: () => () => ({ addColorStop() {}, a: 1, d: 1, e: 0, f: 0, width: 0 }) }), 1, null);
      tap("skip");
      tap("skip");
      expect(went).toEqual([["versus", { story: 1 }]]);
    }
    const { s, went, texts } = openScreen(new StoryIntroScene());
    texts();
    expect(s.onBack()).toBe(true);
    expect(went).toEqual([["menu", undefined]]);
  });

  it("Enter and Space skip; the key listener goes with the screen", () => {
    const listeners = new Map();
    const { s, went } = openScreen(new StoryIntroScene(), { payload: { next: { scene: "versus" } } });
    vi.stubGlobal("window", { addEventListener: (n, f) => listeners.set(n, f), removeEventListener: (n, f) => listeners.get(n) === f && listeners.delete(n) });
    s.onExit();
    s.onEnter(s.game ?? { viewWidth: 891, viewHeight: 411, switchScene: (n, p) => went.push([n, p]), travel: (n, p) => { went.push([n, p]); return true; } }, { payload: { next: { scene: "versus" } } });
    listeners.get("keydown")({ code: "Space" });
    listeners.get("keydown")({ code: "Enter" }); // a second key does not travel twice
    expect(went.map(([n]) => n)).toEqual(["versus"]);
    s.onExit();
    expect(listeners.has("keydown")).toBe(false);
  });

  it("ends by itself at forty seconds", () => {
    const { s, went, texts } = openScreen(new StoryIntroScene(), { payload: { next: { scene: "versus" } } });
    texts();
    s.update(1 / 60);
    expect(went).toEqual([]);
    later(40100);
    s.update(1 / 60);
    expect(went.map(([n]) => n)).toEqual(["versus"]);
  });

  it("shows its captions and SKIP, every word of a beat", () => {
    const { texts } = openScreen(new StoryIntroScene());
    const words = texts();
    expect(words).toContain("SKIP");
    expect(words).toContain(INTRO_CAPTIONS[0].text);
  });

  it("keeps SKIP a real touch target inside the box", () => {
    checkTargets([["skip", INTRO_LAYOUT.skip]]);
    expect(INTRO_LAYOUT.skip.height).toBeGreaterThanOrEqual(touch);
  });
});

describe("the memory cards and the line after a win (T-487)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("has a line for each of the twenty levels and none outside the pilot", () => {
    expect(AFTER_WIN).toHaveLength(20);
    expect(afterWinLine(1)).toBe("The clock stopped at the crunch.");
    expect(afterWinLine(20)).toBe("The lens was already cracked.");
    expect([afterWinLine(0), afterWinLine(21), afterWinLine("x")]).toEqual(["", "", ""]);
    for (const line of AFTER_WIN) {
      expect(line.length).toBeLessThanOrEqual(40); // one short line on a phone
      expect(line).toMatch(/^[A-Za-z0-9 .,'?!]+$/); // English, plain letters only
    }
  });

  it("opens a card at levels 10 and 20 only: Gulp joins at 10, Nap at 20", () => {
    expect(Object.keys(MEMORY_CARDS)).toEqual(["10", "20"]);
    expect(memoryCard(10).hero).toBe("gulp");
    expect(memoryCard(20).hero).toBe("nap");
    expect(memoryCard(20).story).toMatch(/crack/i);
    expect(memoryCard(5)).toBe(null);
  });

  it("lets the card rise, plays its memory, then the line and the ribbon; all at once with REDUCE FLASHING", () => {
    expect(cardAt(0)).toEqual({ rise: 0, replay: 0, quote: 0, join: 0 });
    const end = cardAt(5000);
    expect(end).toEqual({ rise: 1, replay: 1, quote: 1, join: 1 });
    expect(cardAt(1000).quote).toBeLessThan(1);
    expect(cardAt(1000).join).toBe(0);
    expect(cardAt(0, { reduce: true })).toEqual(end);
  });

  it("shows the title, the story, the hero's line and the ribbon; CONTINUE goes to `next`", () => {
    for (const level of [10, 20]) {
      const card = memoryCard(level);
      const { tap, went, texts } = openScreen(new StoryCardScene(), { payload: { level, next: { scene: "levels" } } });
      texts();
      later(3000);
      const words = texts();
      for (const w of [card.title, card.story, card.joins, `"${card.quote}"`, "CONTINUE"]) expect(words, `${level}: ${w}`).toContain(w);
      tap("continue");
      expect(went.map(([n]) => n)).toEqual(["levels"]);
    }
  });

  it("speaks with form 1 of the LIGHTS OUT looks", () => {
    expect(speakerLook(memoryCard(10))).toBe("gulp1");
    expect(speakerLook(memoryCard(20))).toBe("nap1");
    expect(speakerLook(memoryCard(20), "nap4")).toBe("nap4");
    expect(speakerLook(memoryCard(20), "nobody")).toBe("nap1");
  });

  it("fades its hero in with the hero canvas, never with the rig dim", () => {
    const { s, texts } = openScreen(new StoryCardScene(), { payload: { level: 20 } });
    texts();
    expect(s.heroFade).toBeLessThan(0.1);
    later(3000);
    texts();
    expect(s.heroFade).toBe(1);
    s.onExit();
    expect(s.heroFade).toBe(1);
  });

  it("Enter presses CONTINUE", () => {
    const listeners = new Map();
    const { s, went } = openScreen(new StoryCardScene(), { payload: { level: 10, next: { scene: "levels" } } });
    const game = { viewWidth: 891, viewHeight: 411, switchScene: (n, p) => went.push([n, p]), travel: (n, p) => { went.push([n, p]); return true; }, eventBus: { emit() {} } };
    s.onExit();
    vi.stubGlobal("window", { addEventListener: (n, f) => listeners.set(n, f), removeEventListener: (n, f) => listeners.get(n) === f && listeners.delete(n) });
    s.onEnter(game, { payload: { level: 10, next: { scene: "levels" } } });
    listeners.get("keydown")({ code: "Enter" });
    later(200);
    s.update(1 / 60);
    expect(went.map(([n]) => n)).toEqual(["levels"]);
    s.onExit();
    expect(listeners.has("keydown")).toBe(false);
  });

  it("Back does what CONTINUE does: the story never stops on a card", () => {
    const { s, went } = openScreen(new StoryCardScene(), { payload: { level: 10, next: { scene: "levels" } } });
    expect(s.onBack()).toBe(true);
    expect(went.map(([n]) => n)).toEqual(["levels"]);
  });

  it("keeps CONTINUE a real touch target", () => {
    checkTargets([["continue", CARD_LAYOUT.play]]);
    expect(CARD_LAYOUT.play.height).toBeGreaterThanOrEqual(touch);
  });

  it("draws the line after a win only after the score has shown, and at once with REDUCE FLASHING", () => {
    const said = [];
    const scene = { kitLabel: (_c, text) => said.push(text) };
    const ctx = new Proxy({ globalAlpha: 1 }, { get: (o, k) => (k in o ? o[k] : k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
    const r = { x: 0, y: 0, width: 300, height: 32 };
    drawStoryLine(scene, ctx, r, "A crumb floats away.", { ms: 100 });
    expect(said).toEqual([]);
    drawStoryLine(scene, ctx, r, "A crumb floats away.", { ms: 1000 });
    drawStoryLine(scene, ctx, r, "A crumb floats away.", { ms: 0, reduce: true });
    drawStoryLine(scene, ctx, r, "", { ms: 1000 });
    expect(said).toEqual(["A crumb floats away.", "A crumb floats away."]);
  });
});

describe("the form screen (T-488)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    setFormSource(null);
  });

  it("opens form 4 only after 8 story wins AND a beaten champion", () => {
    expect(FORM_WINS).toBe(8);
    expect(formView({ wins: 8, championBeaten: false }).open4).toBe(false);
    expect(formView({ wins: 7, championBeaten: true }).open4).toBe(false);
    expect(formView({ wins: 8, championBeaten: true }).open4).toBe(true);
    expect(formView({ wins: 2, championBeaten: false, open: true }).open4).toBe(true); // the story logic has the last word
  });

  it("never shows a locked form in use, and the main key leads to the story until form 4 opens", () => {
    const locked = formView({ hero: "nap", form: 4, wins: 5 });
    expect(locked.form).toBe(1);
    expect(locked.key).toEqual({ word: "WIN 3 MORE", act: "play", form: 4 });
    expect(formView({ wins: 9 }).key.word).toBe("BEAT A CHAMPION");
    expect(formView({ wins: 9, championBeaten: true }).key).toEqual({ word: "USE COSMIC", act: "use", form: 4 });
    expect(formView({ wins: 9, championBeaten: true, form: 4 }).key).toEqual({ word: "USE BABY", act: "use", form: 1 });
    expect(formView({ hero: "dot" }).forms.map((f) => f.look)).toEqual(["dot1", "dot4"]);
  });

  it("draws the two forms with the LIGHTS OUT looks, or the family hero where none exists", () => {
    expect(formLook("gulp", 4)).toBe("gulp4");
    expect(formLook("zip", 4)).toBe("zip");
  });

  it("a tap on the open form puts it in use through the story logic, and the hero cheers", () => {
    const chosen = [];
    let form = 1;
    setFormSource({ read: () => ({ form, wins: 8, championBeaten: true }), choose: (hero, f) => { chosen.push([hero, f]); form = f; return true; } });
    const { s, tap, sounds, texts } = openScreen(new FormScene(), { payload: { hero: "gulp" } });
    expect(texts()).toEqual(expect.arrayContaining(["FORMS", "BABY", "COSMIC", "IN USE", "USE COSMIC"]));
    tap("form:4");
    expect(chosen).toEqual([["gulp", 4]]);
    expect(s.view.form).toBe(4);
    expect(sounds).toContain("upgrade");
    tap("form:4"); // already in use: nothing
    expect(chosen).toHaveLength(1);
    tap("key"); // USE BABY
    expect(chosen).toEqual([["gulp", 4], ["gulp", 1]]);
  });

  it("says NOT SAVED when the phone refuses, and keeps the form the phone has", () => {
    setFormSource({ read: () => ({ form: 1, wins: 8, championBeaten: true }), choose: () => false });
    const { s, tap, texts } = openScreen(new FormScene(), { payload: { hero: "nap" } });
    tap("form:4");
    expect(s.view.form).toBe(1);
    expect(texts()).toContain("NOT SAVED");
  });

  it("believes only what it reads back: a choice the logic says yes to but does not keep is NOT SAVED, and no cheer", () => {
    setFormSource({ read: () => ({ form: 1, wins: 8, championBeaten: true }), choose: () => true });
    const { s, tap, sounds, texts } = openScreen(new FormScene(), { payload: { hero: "gulp" } });
    tap("form:4");
    expect(s.view.form).toBe(1);
    expect(sounds).not.toContain("upgrade");
    expect(texts()).toContain("NOT SAVED");
  });

  it("opens on the payload's state, and says NOT SAVED, when the story logic throws", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    setFormSource({ read: () => { throw new Error("broken save"); }, choose: () => { throw new Error("broken save"); } });
    const { s, tap, texts } = openScreen(new FormScene(), { payload: { hero: "gulp", state: { wins: 8, championBeaten: true } } });
    expect(s.view.open4).toBe(true);
    expect(texts()).toContain("NOT SAVED");
    tap("form:4");
    expect(s.view.form).toBe(1);
  });

  it("a locked form shakes, shows both counters, and the main key goes to the story", () => {
    const { s, tap, went, texts } = openScreen(new FormScene(), { payload: { hero: "gulp", state: { wins: 5 }, play: { scene: "levels" } } });
    expect(texts()).toEqual(expect.arrayContaining(["STORY WINS 5 / 8", "BEAT A CHAMPION", "WIN 3 MORE"]));
    tap("form:4");
    expect(s.view.form).toBe(1);
    expect(s.shakes.has("form:4")).toBe(true);
    tap("key");
    expect(went.map(([n]) => n)).toEqual(["levels"]);
  });

  it("BACK and Android Back go where the screen was opened from", () => {
    const { s, tap, went } = openScreen(new FormScene(), { payload: { hero: "gulp", back: { scene: "workshop", payload: { hero: "gulp" }, word: "HERO" } } });
    tap("back");
    expect(s.onBack()).toBe(true);
    expect(went).toEqual([["workshop", { hero: "gulp" }], ["workshop", { hero: "gulp" }]]);
  });

  it("keeps the 48/56/10 rule on every touch rect", () => {
    const rects = [["back", FORM_LAYOUT.back], ["baby", FORM_LAYOUT.stages[0]], ["cosmic", FORM_LAYOUT.stages[1]], ["key", FORM_LAYOUT.play]];
    checkTargets(rects);
    for (const [name, r] of rects) {
      expect(Math.min(r.width, r.height), name).toBeGreaterThanOrEqual(touch);
      expect(r.x, name).toBeGreaterThanOrEqual(48);
      expect(r.x + r.width, name).toBeLessThanOrEqual(840);
    }
    for (let i = 0; i < rects.length; i += 1) for (let j = i + 1; j < rects.length; j += 1) {
      const [a, b] = [rects[i][1], rects[j][1]];
      const g = Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width), b.y - (a.y + a.height), a.y - (b.y + b.height));
      expect(g, `${rects[i][0]} vs ${rects[j][0]}`).toBeGreaterThanOrEqual(HIT.touchGap);
    }
  });
});
