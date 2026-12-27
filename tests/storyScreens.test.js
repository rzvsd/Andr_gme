import { afterEach, describe, expect, it, vi } from "vitest";
import { FORM_WINS, cardAt, formView, introAt } from "../src/ui/storyFlow.js";
import { AFTER_WIN, INTRO_CAPTIONS, MEMORY_CARDS, afterWinLine, memoryCard } from "../src/ui/storyWords.js";
import { INTRO } from "../src/theme/storyTokens.js";
import { HIT } from "../src/theme/tokens.js";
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

  it("lasts twelve seconds in four beats of three, one caption per beat", () => {
    expect(INTRO.totalMs).toBe(12000);
    expect([0, 2999, 3000, 6000, 9000, 11999].map((t) => introAt(t).beat)).toEqual([0, 0, 1, 2, 3, 3]);
    expect(introAt(11999).done).toBe(false);
    expect(introAt(12000).done).toBe(true);
    expect(INTRO_CAPTIONS).toHaveLength(4);
    for (let b = 0; b < 4; b += 1) expect(introAt(b * 3000 + 1500).caption).toBe(b);
  });

  it("tells the story in order: crack, hand, bite, black, eyes, grin, then the grin flies to SHOOT", () => {
    expect(introAt(1000).crack).toBe(0);
    expect(introAt(3000).crack).toBeGreaterThan(0);
    expect(introAt(4000).hand).toBeGreaterThan(0.5);
    expect(introAt(4500).bitten).toBe(false);
    expect(introAt(4700).bitten).toBe(true);
    expect(introAt(5000).lights).toBe(1);
    expect(introAt(5600).lights).toBe(0);
    expect(introAt(7000).eyes).toBe(1);
    expect(introAt(9500).eyes).toBe(0);
    expect(introAt(8900).grin).toBe(0);
    expect(introAt(10000).grin).toBe(1);
    expect(introAt(10700).fly).toBe(0);
    expect(introAt(11800).fly).toBe(1);
  });

  it("flashes white once, softly, under three light changes a second, and never with REDUCE FLASHING", () => {
    const flashes = Array.from({ length: 1200 }, (_, i) => introAt(i * 10).flash);
    const lit = flashes.map((f) => f > 0);
    const starts = lit.filter((on, i) => on && !lit[i - 1]).length;
    expect(starts).toBe(1);
    expect(Math.max(...flashes)).toBeLessThanOrEqual(0.6);
    expect(lit.filter(Boolean).length * 10).toBeLessThanOrEqual(300);
    for (let t = 0; t <= 12000; t += 50) {
      const s = introAt(t, { reduce: true });
      expect([s.flash, s.shake, s.fly], `at ${t}`).toEqual([0, 0, 0]);
    }
  });

  it("REDUCE FLASHING shows four still cards that cross-fade", () => {
    const s = (t) => introAt(t, { reduce: true });
    expect([s(1000).lights, s(4000).bitten, s(7000).eyes, s(10000).grin]).toEqual([1, true, 1, 1]);
    expect(s(3000).fade).toBe(0);
    expect(s(3400).fade).toBe(1);
  });

  it("SKIP, Back, Enter and the end all go on to `next`, once", () => {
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

  it("ends by itself at twelve seconds", () => {
    const { s, went, texts } = openScreen(new StoryIntroScene(), { payload: { next: { scene: "versus" } } });
    texts();
    s.update(1 / 60);
    expect(went).toEqual([]);
    later(12100);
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
