import { afterEach, describe, expect, it, vi } from "vitest";
import { buildMenuLayout } from "../src/scenes/MenuScene.js";
import { LockerScene, PAINT_RING, buildLockerLayout, itemsOf } from "../src/scenes/LockerScene.js";
import { CARD_START_MS, GameOverScene, buildResultLayout, cardMoment, cardTimes, nextCardLine } from "../src/scenes/GameOverScene.js";
import { createProgress, loadProgress, recordMatch, saveProgress } from "../src/config/progress.js";
import { PALETTES } from "../src/hero/cosmetics.js";
import { buildLantern } from "../src/hero/lantern/buildLantern.js";
import { CREATURES } from "../src/hero/lantern/creatures.js";
import { createMotion } from "../src/hero/lantern/motion.js";
import { EV, createRigState } from "../src/hero/lantern/rigState.js";
import { RULES, UI_COLORS, deltaE2000, relLumHex } from "../src/hero/lantern/rules.js";
import { ROSTER } from "../src/hero/roster.js";
import { CARD_COLORS, COLORS, DESIGN_BOX, HIT, KIN, SPACE, TYPE } from "../src/theme/tokens.js";
import { CARDS, CARD_PROPS, cardDef, cardsEarned } from "../src/hero/lantern/cards.js";
import { heroLayer } from "../src/scenes/versus/versusHeroLayer.js";
import {
  DETAIL_CARD_W, FACE_W, GLOW_LIGHT, GRID_CARD_W, PROPS, StillCache, buildProp, cardPath, cardRect, cardRig, cardStills, drawCard,
} from "../src/ui/lanternCard.js";
import * as THREE from "three";

// DESIGN.md touch rules: 48 px targets, 8 px gaps, nothing tappable within 40 px of the left or right edge,
// inside the top and bottom insets.
function checkTargets(rects) {
  for (const [name, r] of rects) {
    expect(Math.min(r.width, r.height), `${name} size`).toBeGreaterThanOrEqual(HIT.min);
    expect(r.x, `${name} left`).toBeGreaterThanOrEqual(SPACE.noTapX);
    expect(r.x + r.width, `${name} right`).toBeLessThanOrEqual(DESIGN_BOX.width - SPACE.noTapX);
    expect(r.y, `${name} top`).toBeGreaterThanOrEqual(SPACE.insetTop);
    expect(r.y + r.height, `${name} bottom`).toBeLessThanOrEqual(DESIGN_BOX.height - SPACE.insetBottom);
  }
  for (let i = 0; i < rects.length; i += 1) {
    for (let j = i + 1; j < rects.length; j += 1) {
      const [an, a] = rects[i];
      const [bn, b] = rects[j];
      const gapX = Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width));
      const gapY = Math.max(b.y - (a.y + a.height), a.y - (b.y + b.height));
      expect(Math.max(gapX, gapY), `${an} vs ${bn}`).toBeGreaterThanOrEqual(HIT.gap);
    }
  }
}

describe("home layout", () => {
  it("keeps every tap target to the touch rules", () => {
    const b = buildMenuLayout();
    checkTargets([
      ["sound", b.sound], ["locker", b.locker], ["play", b.play], ["daily", b.daily],
      ...b.maps.map((m) => [m.id, m.rect]),
    ]);
  });
  it("makes PLAY the biggest button", () => {
    const b = buildMenuLayout();
    const area = (r) => r.width * r.height;
    for (const r of [b.daily, b.locker, ...b.maps.map((m) => m.rect)]) expect(area(b.play)).toBeGreaterThan(area(r));
  });
});

describe("locker layout", () => {
  it.each(["hero", "hat", "palette"])("keeps the %s tab to the touch rules", (kind) => {
    const b = buildLockerLayout(kind);
    expect(b.pager).toBe(null);
    checkTargets([["back", b.back], ["done", b.done], ...b.tabs.map((t) => [t.id, t.rect]), ...b.items.map((t) => [t.id, t.rect])]);
  });

  it("puts 30 creatures on 3 pages, each with the touch rules", () => {
    const ids = itemsOf("hero", FAKE_ROSTER);
    const seen = [];
    for (let page = 0; page < 3; page += 1) {
      const b = buildLockerLayout("hero", page, ids);
      expect(b.pages).toBe(3);
      seen.push(...b.items.map((t) => t.id));
      checkTargets([["back", b.back], ["done", b.done], ["prev", b.pager.prev], ["next", b.pager.next], ...b.tabs.map((t) => [t.id, t.rect]), ...b.items.map((t) => [t.id, t.rect])]);
    }
    expect(seen).toEqual(ids);
  });
});

const EARNS = [["free", undefined], ["firstWin", undefined], ["road", 40], ["variety", 3], ["daily", 3], ["secret", "depot"]];
const FAKE_ROSTER = Array.from({ length: 30 }, (_, i) => {
  const [kind, value] = EARNS[i % EARNS.length];
  return { id: `fake${i}`, name: `Fake${i}`, kin: "wick", ready: true, earn: { kind, value } };
});

// A Locker without a browser: `words()` draws one frame and gives every text on it with its colour, `texts()` the text only. `tap` takes a point of the
// design box through the real pointer path at the given view size.
function openLocker({ roster = ROSTER, state = {}, width = 891, height = 411 } = {}) {
  const store = new Map();
  vi.stubGlobal("localStorage", { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) });
  saveProgress({ ...createProgress(), ...state });
  const s = new LockerScene(roster);
  s.onEnter({ viewWidth: width, viewHeight: height });
  const gradient = { addColorStop() {} };
  const own = { createRadialGradient: () => gradient, createLinearGradient: () => gradient, measureText: (t) => ({ width: t.length * 6 }) };
  const words = () => {
    const out = [];
    let color;
    const set = (_o, k, v) => {
      if (k === "fillStyle") color = v;
      return true;
    };
    s.render(new Proxy(own, { get: (o, k) => (k === "fillText" ? (text) => out.push({ text, color }) : o[k] ?? (() => {})), set }), 1, null);
    return out;
  };
  const texts = () => words().map((w) => w.text);
  const tap = (id) => {
    const r = s.controls.find((c) => c.id === id).rect;
    const { scale, offsetX, offsetY } = s.transform;
    const pointer = { id: 1, x: offsetX + (r.x + r.width / 2) * scale, y: offsetY + (r.y + r.height / 2) * scale };
    s.handlePointerDown(pointer);
    s.handlePointerUp(pointer, null);
  };
  return { s, words, texts, tap };
}

const contrast = (a, b) => {
  const [hi, lo] = [relLumHex(a), relLumHex(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
// A see-through white token over the screen colour, as a hex.
const onBg = (rgba) => {
  const alpha = Number(rgba.match(/([\d.]+)\)$/)[1]);
  return `#${[1, 3, 5].map((i) => Math.round(255 * alpha + parseInt(COLORS.bg.slice(i, i + 2), 16) * (1 - alpha)).toString(16).padStart(2, "0")).join("")}`;
};

describe("locker", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("lists every creature that can be drawn, and no other", () => {
    expect(itemsOf("hero")).toEqual(CREATURES.map((c) => c.id));
    expect(itemsOf("hero", [...FAKE_ROSTER, { id: "later", ready: false }])).not.toContain("later");
  });

  it.each([[891, 411], [844, 390]])("turns the pages by tap at %i x %i and goes round", (width, height) => {
    const { s, texts, tap } = openLocker({ roster: FAKE_ROSTER, width, height });
    expect(texts()).toContain("1 / 3");
    const pages = [];
    for (let i = 0; i < 3; i += 1) {
      pages.push(s.box.items[0].id);
      tap("next");
    }
    expect(pages).toEqual(["fake0", "fake12", "fake24"]);
    expect(s.page).toBe(0);
    tap("prev");
    expect(texts()).toContain("3 / 3");
    expect(s.box.items).toHaveLength(6);
  });

  it("opens on the page of the creature in use", () => {
    const { s } = openLocker({ roster: [...FAKE_ROSTER, ...ROSTER], state: { equipped: { hero: "lug" } } });
    expect(s.box.items.map((t) => t.id)).toContain("lug");
    s.setTab("hat");
    expect([s.page, s.box.items[0].id]).toEqual([0, "default"]);
  });

  it("shows the wins with each creature and the earn rule of a locked one", () => {
    const { texts, tap } = openLocker({ state: { stars: 5, heroWins: { bonkle: 7, lug: 1 } } });
    expect(texts()).toEqual(expect.arrayContaining(["CAPS", "ON · 7 WINS", "1 WIN", "5 / 40"]));
    tap("item:fizz");
    expect(texts()).toContain("LIGHT IT UP: WIN A DUEL");
    tap("item:taper");
    expect(texts()).toContain("LIGHT IT UP: REACH 40 STARS");
    tap("tab:palette");
    tap("item:mint");
    expect(texts()).toContain("UNLOCKS AT 9 STARS · YOU HAVE 5");
    expect(texts().join()).not.toMatch(/undefined|\?|NaN/);
  });

  it("keeps the name of a locked item readable on a normal and on a tapped tile", () => {
    const { words, tap } = openLocker();
    for (const [tab, id, name] of [["hero", "fizz", "FIZZ"], ["hat", "fez", "FEZ"], ["palette", "coral", "CORAL"]]) {
      tap(`tab:${tab}`);
      for (const fill of [COLORS.surface, COLORS.surface2]) {
        const colors = words().filter((w) => w.text === name).map((w) => w.color);
        expect(colors.length).toBeGreaterThan(0);
        for (const color of colors) expect(contrast(color, onBg(fill)), `${name} on ${fill}`).toBeGreaterThanOrEqual(4.5);
        tap(`item:${id}`);
      }
    }
  });

  it("drops the preview when the page turns", () => {
    const { s, tap } = openLocker({ roster: FAKE_ROSTER });
    tap("item:fake2");
    expect(s.preview).toBe("fake2");
    tap("next");
    expect(s.preview).toBe(null);
  });

  it("marks a creature as seen when its rule is met but the save does not list it, and no creature that cannot be drawn", () => {
    const { s, texts } = openLocker({ state: { stars: 45, wins: 1, dailyWins: 3 } });
    expect(texts()).toContain("NEW");
    s.onExit();
    expect(loadProgress().seen).toEqual(expect.arrayContaining(["hero:fizz", "hero:taper"]));
    for (const c of ROSTER.filter((x) => !x.ready)) expect(loadProgress().seen, c.id).not.toContain(`hero:${c.id}`);
    s.onEnter({ viewWidth: 891, viewHeight: 411 });
    expect(texts()).not.toContain("NEW");
  });

  it("puts a cap and a paint on any creature", () => {
    const { s, tap } = openLocker({ state: { wins: 1, stars: 60, unlocked: ["hat:beanie", "palette:mint"] } });
    for (const id of ["taper", "bonkle", "lug", "fizz"]) {
      for (const step of ["tab:hero", `item:${id}`, "tab:hat", "item:beanie", "tab:palette", "item:mint"]) tap(step);
      expect(s.look()).toBe(`${id}~beanie~mint`);
    }
  });
});

// DDC 6.8. "default" is the shared shell colour there.
describe("paints", () => {
  const paints = [["default", "#f4f1e2"], ...Object.entries(PALETTES).map(([id, p]) => [id, p.body])];

  it("keeps the hexes of the direction doc", () => {
    expect(Object.fromEntries(paints)).toEqual({
      default: "#f4f1e2", mint: "#e2efe4", lavender: "#ddd2f5", lemon: "#f3ecb8", coral: "#f6d0b8", sky: "#d2e4ec", bone: "#e6e6e6",
    });
  });

  it("keeps the paints apart from each other and from the accent and team colours", () => {
    for (const [i, [a, hexA]] of paints.entries()) {
      for (const [b, hexB] of paints.slice(i + 1)) expect(deltaE2000(hexA, hexB), `${a} vs ${b}`).toBeGreaterThanOrEqual(RULES.paintDeltaE);
      for (const [ui, hexB] of Object.entries(UI_COLORS)) expect(deltaE2000(hexA, hexB), `${a} vs ${ui}`).toBeGreaterThanOrEqual(RULES.uiDeltaE);
    }
  });

  it("keeps the selection ring 3 : 1 against every paint and every own body colour", () => {
    const bodies = CREATURES.map((c) => [c.id, c.colors.body]);
    for (const [id, hex] of [...paints, ...bodies]) expect(contrast(PAINT_RING.gap, hex), id).toBeGreaterThanOrEqual(3);
    expect(contrast(PAINT_RING.gap, PAINT_RING.line)).toBeGreaterThanOrEqual(3);
  });
});

describe("result layout", () => {
  const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

  it.each([[0, false], [1, false], [1, true], [4, false], [4, true], [5, true], [9, true]])("keeps the touch rules and covers nothing with %i new cards, creature: %s", (cards, guest) => {
    const b = buildResultLayout({ cards, guest });
    const named = [["primary", b.primary], ["secondary", b.secondary], ...(guest ? [["play", b.play]] : []), ...b.faces.map((r, i) => [`face ${i}`, r])];
    checkTargets(named);
    expect(b.primary.height).toBeGreaterThanOrEqual(60);
    expect(b.primary).toEqual(buildResultLayout().primary); // REMATCH is at one place in every case
    expect(b.faces.length + (b.more?.count ?? 0)).toBe(Math.max(0, cards - 1));
    const all = [...named, ["stars", b.stars], ...Object.entries({ road: b.road, roadLine: b.roadLine, card: b.card, more: b.more?.rect }).filter(([, r]) => r)];
    all.forEach(([an, a], i) => all.slice(i + 1).forEach(([bn, r]) => expect(overlap(a, r), `${an} over ${bn}`).toBe(false)));
    if (b.card) expect([b.card.width, b.card.y >= SPACE.insetTop, b.road]).toEqual([225, true, null]);
  });
});

// A Result screen without a browser, after a real `recordMatch`. `run` steps the clock in ticks of 1/60 s; `words` draws one frame.
function openResult({ state = {}, match = {}, summary = {}, width = 891, height = 411, refuse = false, scenes = [], reduce = false, seen = false } = {}) {
  const store = new Map();
  const full = { on: false };
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal("localStorage", {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => { if (full.on) throw new Error("full"); store.set(k, v); },
  });
  vi.spyOn(console, "warn").mockImplementation(() => {});
  saveProgress({ ...createProgress(), ...state });
  const r = recordMatch(loadProgress(), { won: true, playerScore: 3, botScore: 1, rounds: [true, false, true, true], botHero: "taper", ...match }, "2026-12-20");
  if (summary.cards) { // the save has the cards the summary names, like a real one
    r.state.cards = [...new Set([...r.state.cards, ...summary.cards])];
    r.state.unlocked.push(...summary.cards.filter((id) => id.startsWith("creature.")).map((id) => id.replace("creature", "hero").replace(".", ":")));
  }
  full.on = refuse;
  saveProgress(r.state);
  const went = [];
  const game = { viewWidth: width, viewHeight: height, dpr: 2, switchScene: (name, payload) => (["menu", "versus", ...scenes].includes(name) ? (went.push([name, payload]), true) : false) };
  const s = new GameOverScene();
  s.onEnter(game, { payload: { progress: { ...r.summary, ...summary }, map: "tower", botRank: 0, stats: { p1Kills: 3, p2Kills: 1 }, playerLook: "bonkle", daily: Boolean(match.daily), ...(seen && { seen }) } });
  if (reduce) { // the settings on this branch drop the flag, so it is set here
    s.reduceFlashing = true;
    s.times = cardTimes(s.guest, true);
  }
  const actors = [];
  s.renderHeroes = (_g, rig, list) => { actors.splice(0, actors.length, ...list.map((a) => ({ ...a, rig }))); };
  const gradient = { addColorStop() {} };
  const pictures = []; // the alpha of every drawImage of the last frame
  const words = () => {
    const out = [];
    pictures.length = 0;
    const own = {
      globalAlpha: 1, letterSpacing: "0px", font: "600 11px x", createRadialGradient: () => gradient, createLinearGradient: () => gradient,
      measureText: (t) => ({ width: t.length * (parseInt(own.font.split(" ")[1], 10) * 0.62 + parseFloat(own.letterSpacing)) }),
      fillText: (text, x, y) => { if (own.globalAlpha > 0) out.push({ text, x, y, align: own.textAlign, width: own.measureText(text).width, alpha: own.globalAlpha }); },
      drawImage: () => pictures.push(own.globalAlpha),
    };
    s.render(new Proxy(own, { get: (o, k) => o[k] ?? (() => {}) }), 1, game);
    return out;
  };
  const tapAt = (r0) => {
    const { scale, offsetX, offsetY } = s.transform;
    const pointer = { id: 1, x: offsetX + (r0.x + r0.width / 2) * scale, y: offsetY + (r0.y + r0.height / 2) * scale };
    s.handlePointerDown(pointer);
    s.handlePointerUp(pointer, game);
  };
  return {
    s, went, actors, full, words, pictures, texts: () => words().map((w) => w.text), tapAt,
    tap: (id) => tapAt(s.controls.find((c) => c.id === id).rect),
    run: (ms) => { for (let i = 0; i < Math.round((ms * 60) / 1000); i += 1) s.update(1 / 60); },
  };
}

describe("result card moment", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    cardStills.clear();
  });
  // The first win ever gives Fizz, FIRST WIN and SCOUT.
  const FOUR = ["creature.fizz", "moment.firstWin", "moment.rank2", "road.firstSteps"];

  it("follows the timeline: slide 250, light 300, turn 300, settle 150, step 500, win 500", () => {
    expect([cardTimes(null, false), cardTimes("fizz", false)]).toEqual([{ shown: 1000, end: 1000 }, { shown: 1000, end: 2000 }]);
    expect(CARD_START_MS).toBe(800); // the end of the input guard
    const done = (ms) => { const m = cardMoment(ms, false); return [m.slide === 0, m.light === 1, m.turn === 1, m.turn === 1 && m.lift === 0, m.step === 1]; };
    const times = [250, 550, 850, 1000, 1500];
    times.forEach((ms, i) => {
      expect(done(ms), `${ms} ms`).toEqual(times.map((_, j) => j <= i));
      expect(done(ms - 5)[i], `${ms - 5} ms`).toBe(false);
    });
    expect([cardMoment(250, false).light, cardMoment(550, false).turn, cardMoment(1000, false).step]).toEqual([0, 0, 0]);
  });

  it("with reduceFlashing only fades in, in 400 ms, with no light-up, no turn and no way", () => {
    expect([cardTimes("fizz", true), cardTimes(null, true)]).toEqual([{ shown: 400, end: 400 }, { shown: 400, end: 400 }]);
    for (const ms of [0, 100, 200, 399, 400, 2000]) expect(cardMoment(ms, true)).toEqual({ alpha: Math.min(1, ms / 400), slide: 0, light: 1, turn: 1, lift: 0, step: 1 });
    const { actors, run, words } = openResult({ reduce: true });
    run(CARD_START_MS + 200);
    words();
    expect(actors[1].x).toBe(222);
    expect(actors[1].dim).toBeCloseTo(0.5, 1);
  });

  it.each([[891, 411], [844, 390]])("plays with 0, 1 and 4 new cards at %i x %i and keeps every text in the design box", (width, height) => {
    for (const cards of [[], FOUR.slice(1, 2), FOUR.slice(0, 1), FOUR, CARDS.filter((c) => c.ready).map((c) => c.id)]) {
      const { s, words, run } = openResult({ width, height, summary: { cards } });
      expect(s.cards).toHaveLength(cards.length);
      for (const ms of [0, 300, 300, 300, 300, 300, 300, 900]) {
        run(ms);
        for (const w of words()) {
          const x0 = w.align === "center" ? w.x - w.width / 2 : w.align === "right" ? w.x - w.width : w.x;
          expect(w.text).not.toMatch(/undefined|NaN|null|\?/);
          if (s.cardMs < 250 && s.cards.length) continue; // the card slides in from the side
          expect(x0, w.text).toBeGreaterThanOrEqual(SPACE.noTapX);
          expect(x0 + w.width, w.text).toBeLessThanOrEqual(DESIGN_BOX.width - SPACE.noTapX + 5);
        }
      }
      expect(s.controls.filter((c) => c.id.startsWith("face:"))).toHaveLength(Math.min(cards.length > 5 ? 3 : 4, Math.max(0, cards.length - 1)));
    }
  });

  it("starts the rematch at any point of the moment", () => {
    for (const ms of [850, 1100, 1300, 1700, 2100, 2600]) { // 400 ms before the moment; the first 800 ms belong to the input guard
      const { tap, run, went, texts } = openResult();
      run(ms);
      texts();
      tap("rematch");
      expect(went, `${ms} ms`).toEqual([["versus", { daily: false, map: "tower", botRank: 1 }]]);
      vi.restoreAllMocks();
    }
  });

  it("takes the new creature out of the card, then onto the stage, where it wins; a tap on the card goes to the end", () => {
    const { s, actors, run, texts, tap, went } = openResult();
    texts();
    expect(actors[1]).toMatchObject({ slot: "result-guest", heroId: "fizz", x: -400, dim: 0 }); // its rig is made out of the view
    run(CARD_START_MS + 990);
    expect(texts()).not.toContain("PLAY IT");
    expect(actors[0].win).toBe(true);
    expect(actors[1].x).toBeLessThan(0);
    const seen = [];
    for (const ms of [117, 133, 33, 100, 150]) { // about 1100, 1233, 1267, 1367, 1517 (whole frames of 1/60 s)
      run(ms);
      texts();
      seen.push({ ...actors[1] });
    }
    // out of the card at the card, never over the middle column; dark at the switch; on the stage it lights up and wins
    expect(seen.map((a) => Math.round(a.x))).toEqual([734, 734, 222, 222, 222]);
    expect(seen.map((a) => a.win)).toEqual([false, false, true, true, true]);
    seen.slice(0, 2).forEach((a) => expect(a.feetY).toBeLessThan(292));
    expect(seen[1].dim).toBeLessThan(seen[0].dim);
    expect(seen[1].dim + seen[2].dim).toBeLessThan(0.2);
    expect(seen[4].dim).toBe(1);
    tap("card");
    expect(s.cardMs).toBe(2000);
    run(150);
    expect(texts()).toContain("PLAY IT");
    expect(actors[1]).toMatchObject({ x: 222, feetY: 292, win: true, dim: 1 });
    tap("card"); // nothing more to skip
    expect(went).toEqual([]);
  });

  it("has no guest and no PLAY IT for a card that is not a creature, also not for a glow-up", () => {
    for (const id of ["moment.firstWin", "moment.glowup.fizz"]) {
      const { actors, run, texts, s } = openResult({ summary: { cards: [id] } });
      run(3000);
      expect(texts()).not.toContain("PLAY IT");
      expect([actors.length, s.times.end, s.controls.some((c) => c.id === "play")]).toEqual([1, 1000, false]);
    }
  });

  it("equips the new creature for the rematch with PLAY IT", () => {
    const { run, tap, texts, went } = openResult();
    run(1000);
    tap("play"); // not there yet
    expect(loadProgress().equipped.hero).toBe("bonkle");
    run(1000);
    tap("play");
    expect(loadProgress().equipped.hero).toBe("fizz");
    expect(texts()).toContain("ON");
    expect(texts()).not.toContain("NOT SAVED ON THIS PHONE");
    tap("rematch");
    expect(went.map(([name]) => name)).toEqual(["versus"]);
  });

  it("says NOT SAVED when the phone refuses the match, and shows nothing as won", () => {
    const { run, texts, s, actors } = openResult({ refuse: true, state: { stars: 3 } });
    run(3000);
    const t = texts();
    expect(t).toContain("NOT SAVED ON THIS PHONE");
    expect(t.join()).not.toMatch(/NEW|RANK UP/);
    expect(t).toContain("VS ROOKIE"); // the rematch reads the old save
    expect(t).toContain("3");
    expect([s.cards.length, actors.length]).toEqual([0, 1]);
    vi.restoreAllMocks();
    const kept = openResult({ state: { stars: 3 } });
    kept.run(3000);
    expect(kept.texts()).not.toContain("NOT SAVED ON THIS PHONE");
    expect(kept.texts()).toContain("NEW CAP: BEANIE"); // the card has the place of the road panel
    kept.full.on = true; // now the phone refuses PLAY IT only
    kept.tap("play");
    expect(kept.texts()).toEqual(expect.arrayContaining(["NOT SAVED ON THIS PHONE", "PLAY IT"]));
    expect(kept.s.cards.length).toBeGreaterThan(0);
  });

  it("keeps the unlock panel when an item comes without a card", () => {
    const { run, texts } = openResult({ state: { stars: 3, wins: 1, bestRank: 5, unlocked: ["hero:fizz"], cards: cardsEarned({ ...createProgress(), wins: 1, bestRank: 5 }) } });
    run(3000);
    expect(texts()).toEqual(expect.arrayContaining(["STAR ROAD", "NEW CAP", "BEANIE"]));
  });

  it("opens the book from a small card, and without a book puts that card in the big place", () => {
    const { s, run, tap, went, texts } = openResult({ summary: { cards: FOUR } });
    run(2500);
    tap("face:1");
    expect(s.cards.map((c) => c.id)).toEqual(["moment.rank2", "moment.firstWin", "creature.fizz", "road.firstSteps"]);
    expect(texts()).toEqual(expect.arrayContaining(["SCOUT", "PLAY IT"])); // the guest stays
    expect(went).toEqual([]);
    vi.restoreAllMocks();
    const book = openResult({ summary: { cards: FOUR }, scenes: ["book"] });
    book.run(2500);
    book.tap("face:1");
    expect(book.went).toHaveLength(1);
    const [name, payload] = book.went[0];
    expect([name, payload.card, payload.back.scene]).toEqual(["book", "moment.rank2", "game_over"]);
    // BACK from the book: the same result, as it ended, with no NEW and no moment again
    vi.restoreAllMocks();
    const back = openResult({ summary: { cards: FOUR }, seen: true });
    expect(back.s.cardMs).toBe(back.s.times.end);
    back.run(20);
    expect(back.texts()).toEqual(expect.arrayContaining(["PLAY IT", "FIZZ"]));
    expect(back.texts()).not.toContain("NEW");
    expect(back.actors[1]).toMatchObject({ x: 222, win: true });
  });

  it("opens the book from +N, and without a book shows the next small cards", () => {
    const { s, run, tap } = openResult({ summary: { cards: FOUR.concat(["secret.tower.mug", "daily.duels1"]) } });
    run(2500);
    const before = s.cards.map((c) => c.id);
    tap("more");
    expect(s.cards.map((c) => c.id)).toEqual([before[0], ...before.slice(4), ...before.slice(1, 4)]);
    vi.restoreAllMocks();
    const book = openResult({ summary: { cards: FOUR.concat(["secret.tower.mug", "daily.duels1"]) }, scenes: ["book"] });
    book.run(2500);
    book.tap("more");
    expect(book.went.map(([name, p]) => [name, p.card, p.back.scene])).toEqual([["book", undefined, "game_over"]]);
  });

  it("keeps the guest and its PLAY IT dark after a lost match, and names no item twice", () => {
    const { run, actors, texts } = openResult({ match: { won: false }, summary: { cards: ["creature.fizz", "road.depot"] } });
    run(CARD_START_MS + 2000);
    texts();
    expect(actors.map((a) => [a.dim, a.win])).toEqual([[0.45, false], [0.45, false]]);
    vi.restoreAllMocks();
    const depot = openResult({ state: { stars: 13, unlocked: ["hat:beanie", "palette:mint"], cards: ["road.firstSteps"] }, summary: { cards: ["road.depot"] } });
    depot.run(3000);
    expect(depot.s.cards.map((c) => c.id)).toEqual(["road.depot"]);
    expect(depot.texts().join()).not.toMatch(/NEW MAP/); // the card is the reveal
  });

  it("dims the pictures of the cards, not their text", () => {
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    vi.spyOn(heroLayer, "snapshot").mockImplementation((_d, _p, w, h) => ({ width: w, height: h, close() {} }));
    const { run, words, pictures } = openResult({ summary: { cards: ["moment.firstWin", "moment.rank2"] } });
    run(CARD_START_MS + 2000);
    const text = words().filter((w) => ["FIRST WIN", "WIN A DUEL"].includes(w.text));
    expect(text.map((w) => w.alpha)).toEqual([1, 1]);
    expect(pictures).toEqual([0.78, 0.78]); // the big card and one small card
  });

  it("makes one picture a frame before the moment starts, and none in it", () => {
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    const made = vi.spyOn(heroLayer, "snapshot").mockImplementation((_d, _p, w, h) => ({ width: w, height: h, close() {} }));
    const { s, run, texts } = openResult({ summary: { cards: FOUR } });
    for (let i = 0; i < 23; i += 1) {
      const before = made.mock.calls.length;
      texts();
      expect(made.mock.calls.length - before).toBeLessThanOrEqual(1);
      run(17);
    }
    const ready = made.mock.calls.length;
    for (let i = 0; i < 150; i += 1) { texts(); run(17); }
    expect([ready, made.mock.calls.length]).toEqual([6, 6]);
    s.onExit();
    expect(cardStills.map.size).toBe(0);
  });

  it("names the unearned card that is nearest to its end, in a line that fits", () => {
    const own = (o) => { const st = { ...createProgress(), ...o }; return { ...st, cards: cardsEarned(st) }; };
    expect(nextCardLine(own({ wins: 8 }))).toBe("WIN 2 MORE DUELS: 10 WINS");
    expect(nextCardLine(own({ wins: 9, stars: 39 }))).toBe("WIN 1 MORE DUEL: 10 WINS"); // the Star Road panel has Taper and its stars
    expect(nextCardLine(own({ wins: 1, heroWins: { bonkle: 9 } }))).toBe("WIN 1 MORE DUEL WITH BONKLE: GLOW-UP");
    expect(nextCardLine({ ...own({}), cards: CARDS.map((c) => c.id) })).toBe(null);
  });
});

// Draws a card (an id or a card row) on a recording context: every text with its font, every stroke colour with its line width, the gradient
// stops and the pictures.
function paint(id, over = {}, { width = DETAIL_CARD_W, ...opts } = {}) {
  const state = { ...createProgress(), ...over };
  const log = { texts: [], strokes: [], stops: [], lines: [], images: [] };
  const gradient = { addColorStop: (at, color) => log.stops.push(color) };
  const own = {
    createRadialGradient: () => gradient,
    createLinearGradient: (...at) => { log.lines.push(at); return gradient; },
    // 0.62 em a letter is about the width of the caps of both fonts
    measureText: (t) => ({ width: t.length * (parseInt(own.font.split(" ")[1], 10) * 0.62 + parseFloat(own.letterSpacing)) }),
    fillText: (text, x, y) => log.texts.push({ text, y, color: own.fillStyle, px: parseInt(own.font.split(" ")[1], 10), width: own.measureText(text).width }),
    stroke: () => log.strokes.push(own.strokeStyle === gradient ? "light" : `${own.strokeStyle} ${own.lineWidth}`),
    drawImage: (image, x, y, w, h) => log.images.push({ image, x, y, w, h }),
  };
  const ctx = new Proxy(own, { get: (o, k) => o[k] ?? (() => {}) });
  const r = cardRect(100, 20, width);
  const card = typeof id === "string" ? cardDef(id) : id;
  drawCard(ctx, card, state, r, { px: 2, ...opts });
  return { ...log, r, words: log.texts.map((t) => t.text), rig: cardRig(ctx, card, state, r) };
}
const FULL = {
  stars: 300, wins: 120, flawless: 2, dailyPlays: 40, dailyWins: 9, goalsDone: 60, bestRank: 5,
  heroWins: { taper: 1, bonkle: 1234, lug: 12, fizz: 3 }, eggs: ["tower.mug", "tower.chair", "depot.forklift", "depot.chicken", "spire.cuckoo", "spire.clock"],
};
FULL.cards = cardsEarned({ ...createProgress(), ...FULL });
FULL.cardDates = Object.fromEntries(FULL.cards.map((id) => [id, "2026-12-12"]));
// Every point that is drawn of a creature or a prop, as [x, y, rim]: the 2 px rim is added to the points of a rim.
function drawnPoints(root, out = []) {
  const v = new THREE.Vector3();
  const one = new THREE.Matrix4();
  root.updateMatrixWorld(true);
  root.traverseVisible((m) => {
    if (!m.isMesh) return;
    const at = m.geometry.attributes.position;
    for (let i = 0; i < (m.isInstancedMesh ? m.count : 1); i += 1) {
      if (m.isInstancedMesh) m.getMatrixAt(i, one);
      else one.identity();
      one.premultiply(m.matrixWorld);
      for (let j = 0; j < at.count; j += 1) {
        v.fromBufferAttribute(at, j).applyMatrix4(one);
        out.push([v.x, v.y, m.userData.role === "rim" ? RULES.rimPx : 0]);
      }
    }
  });
  return out;
}
// The points of the win of a creature at some ticks.
function winPoints(def, ticks) {
  const rig = buildLantern(def);
  const motion = createMotion(def, { menu: true });
  const state = createRigState();
  const out = [];
  for (let t = 1; t <= Math.max(...ticks); t += 1) {
    state.ev = t === 1 ? EV.win : 0;
    motion.step(state, 1 / 60);
    if (!ticks.includes(t)) continue;
    motion.apply(rig, 1);
    drawnPoints(rig.root, out);
  }
  rig.dispose();
  return out;
}
// How far the points go over the inside of the gold edge of card `r`, in px; 0 or less is inside.
function overEdge(r, { x, feetY, unit }, points) {
  let most = -Infinity;
  for (const [px, py, rim] of points) {
    const dx = x + px * unit - (r.x + r.width / 2);
    const dy = Math.min(0, feetY - py * unit - (r.y + r.width / 2)); // under the arch only the sides count
    const under = feetY - py * unit + rim - (r.y + r.height - 5);
    most = Math.max(most, Math.hypot(dx, dy) + rim - (r.width / 2 - 5), under);
  }
  return most;
}
const HINTED = { met: ["tuft", "fizz", "taper"], mapMatches: { tower: 15, warehouse: 15, spire: 15 }, stars: 5, wins: 0 };

describe("lantern card", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    cardStills.clear();
  });

  it.each([48, GRID_CARD_W, 225, DETAIL_CARD_W])("is a 3 : 4 lantern window with a round top and a flat base at %i px", (width) => {
    const r = cardRect(10, 20, width);
    expect(r.width / r.height).toBeCloseTo(3 / 4, 6);
    const calls = [];
    cardPath(new Proxy({}, { get: (_o, k) => (...a) => calls.push([k, ...a]) }), r);
    const bottom = 20 + r.height;
    expect(calls).toEqual([
      ["beginPath"], ["moveTo", 10, bottom], ["lineTo", 10, 20 + width / 2],
      ["arc", 10 + width / 2, 20 + width / 2, width / 2, Math.PI, 0], ["lineTo", 10 + width, bottom], ["closePath"],
    ]);
  });

  it("keeps every text of every card at 11 px or more and inside the card, on both sides", () => {
    for (const over of [{}, HINTED, FULL]) {
      for (const { id } of CARDS) {
        for (const opts of [{ width: GRID_CARD_W }, { width: 225 }, { width: 225, turn: 1 }, { turn: 1 }]) {
          const { texts, words, r } = paint(id, over, opts);
          expect(texts.length, id).toBeGreaterThan(0);
          for (const t of texts) {
            expect(t.px, `${id}: ${t.text}`).toBeGreaterThanOrEqual(TYPE.min);
            expect(t.width, `${id}: ${t.text}`).toBeLessThanOrEqual(r.width - 8);
            expect(t.y, `${id}: ${t.text}`).toBeGreaterThan(r.y + r.width / 4);
            expect(t.y + t.px / 2, `${id}: ${t.text}`).toBeLessThan(r.y + r.height - 5);
          }
          for (let i = 1; i < texts.length; i += 1) expect(texts[i].y - texts[i - 1].y, `${id}: ${texts[i].text}`).toBeGreaterThanOrEqual(11);
          expect(words.join(" "), id).not.toMatch(/undefined|NaN|null|\?/);
        }
      }
    }
    expect(paint("creature.bonkle", {}, { width: FACE_W - 1 }).texts).toEqual([]);
  });

  it("shows the name and the family on the front, the bio, wins and date on the detail side", () => {
    expect(paint("creature.bonkle", FULL).words).toEqual(["BONKLE", "FILAMENT"]);
    expect(paint("creature.bonkle", FULL, { turn: 1 }).words).toEqual([
      "BONKLE", "FILAMENT FAMILY", "LIKES: thunderstorms", "HIDES FROM: dusters", "HABIT: hums when it thinks", "GLOW · 1234 WINS · 12 DEC",
    ]);
    expect(paint("creature.taper", FULL, { turn: 1 }).words.at(-1)).toBe("1 WIN · 12 DEC");
    expect(paint("creature.lug", {}, { turn: 1 }).words.at(-1)).toBe("0 WINS"); // a card from the start has no date
    expect(paint("moment.wins10", FULL, { turn: 1 }).words).toEqual(["10 WINS", "WIN 10 DUELS", "GOLD · 12 DEC"]);
  });

  it("shows an unlit card with its one rule, the count, MET and the hints it has earned", () => {
    expect(paint("creature.fizz", {}, { turn: 1 }).words).toEqual(["FIZZ", "STRIKE FAMILY", "LIGHT IT UP: WIN A DUEL"]);
    expect(paint("creature.taper", HINTED, { turn: 1 }).words).toEqual(["TAPER", "WICK FAMILY", "MET", "LIGHT IT UP: REACH 40 STARS", "5 / 40"]);
    expect(paint("creature.taper", HINTED, { width: GRID_CARD_W }).words.sort()).toEqual(["5 / 40", "MET", "TAPER"]);
    const hints = (n) => paint("secret.tower.mug", { mapMatches: { tower: n } }, { turn: 1 }).words.join(" ");
    expect(hints(4)).toMatch(/^NIGHT MUG LIGHT IT UP: FIND NIGHT MUG IN TOWER$/);
    expect(hints(5)).toMatch(/LOOK ON THE TOP FLOOR$/);
    expect(hints(15)).toMatch(/SHOOT THE MUG ON THE TOP FLOOR$/);
  });

  it("is lit as soon as the creature is, also when the save does not list the card yet", () => {
    expect(paint("creature.fizz", { wins: 1 }, { turn: 1 }).words).toContain("LIKES: birthday cakes");
  });

  it("gives a creature without a def no bio and no tint of another creature", () => {
    const planned = (id) => ({ ...cardDef(id), ready: false });
    const words = (state) => paint(planned("creature.fizz"), state, { turn: 1 }).words;
    expect(words(FULL)).toEqual(["FIZZ", "STRIKE FAMILY", "LIGHT IT UP: WIN A DUEL"]);
    const { texts } = paint(planned("creature.taper"), HINTED, { turn: 1 });
    expect(texts.find((t) => t.text === "MET").color).toBe(KIN.wick);
  });

  it("has one brass frame, and the gold edge only on a lit GOLD or GLOW card", () => {
    const frame = `${CARD_COLORS.frame} 2`;
    const edge = `${CARD_COLORS.edge} 2`;
    const strokes = (id, over, opts) => paint(id, over, opts).strokes;
    expect(strokes("creature.taper", FULL)).toEqual([frame]);
    expect(strokes("moment.wins10", {})).toEqual([frame]);
    expect(strokes("creature.lug", FULL)).toEqual([frame, edge]);
    expect(strokes("creature.bonkle", FULL)).toEqual([frame, edge]);
    expect(strokes("creature.bonkle", FULL, { open: true })).toEqual([...GLOW_LIGHT.widths.map(() => "light"), frame, edge]);
    expect(strokes("creature.lug", FULL, { open: true })).toEqual([frame, edge]);
  });

  it("moves the light of an opened GLOW card slowly, and not at all with reduceFlashing", () => {
    expect(GLOW_LIGHT.periodMs).toBeGreaterThanOrEqual(3000);
    const all = (alpha) => 1 - (1 - alpha) ** GLOW_LIGHT.widths.length; // the strokes lie over each other
    expect(all(GLOW_LIGHT.high) - all(GLOW_LIGHT.low)).toBeGreaterThan(0);
    expect(all(GLOW_LIGHT.high) - all(GLOW_LIGHT.low)).toBeLessThanOrEqual(0.15);
    const light = (nowMs, reduceFlashing) => paint("creature.bonkle", FULL, { open: true, nowMs, reduceFlashing }).lines;
    expect(light(1000, false)).not.toEqual(light(0, false));
    expect(light(GLOW_LIGHT.periodMs, false)).toEqual(light(0, false));
    expect(light(1000, true)).toEqual(light(0, true));
    expect(paint("creature.bonkle", FULL, { nowMs: 1000 }).lines).toEqual([]);
  });

  it("asks the hero layer for a still in whole px, with the prop beside the creature only for that call", () => {
    const asked = [];
    const inScene = () => heroLayer.scene.children.some((o) => o.name.startsWith("prop-"));
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    vi.spyOn(heroLayer, "snapshot").mockImplementation((def, pose, w, h) => {
      asked.push([def.id, def.cosmetics?.hat, pose, inScene(), Number.isInteger(w) && Number.isInteger(h)]);
      return { width: w, height: h, close() {} };
    });
    const equipped = { hero: "lug", hat: "fez", palette: "mint", map: "tower" };
    const { images, r, rig } = paint("creature.bonkle", { equipped }, { width: GRID_CARD_W });
    expect(images).toHaveLength(1);
    expect(images[0].y).toBeGreaterThanOrEqual(r.y);
    expect(rig).toMatchObject({ heroId: "bonkle" });
    paint("creature.bonkle", { equipped }, { width: GRID_CARD_W }); // from the cache
    paint("road.depot", { equipped, cards: ["road.depot"] });
    paint("creature.fizz", { equipped });
    paint("moment.glowup.taper", { equipped });
    expect(asked).toEqual([
      ["bonkle", undefined, "win", false, true], ["lug", "fez", "win", true, true], ["fizz", undefined, "unlit", false, true], ["taper", undefined, "unlit", true, true],
    ]);
    expect(inScene()).toBe(false);
    expect(paint("creature.bonkle", {}, { turn: 1, live: true }).images).toEqual([]);
    expect(paint({ ...cardDef("creature.fizz"), ready: false }).images).toEqual([]); // no def yet
    expect(paint("creature.fizz").rig).toBe(null);
    expect(paint("road.depot", { cards: ["road.depot"] }).rig).toBe(null);
  });

  it.each(CREATURES.map((c) => [c.id, c]))("keeps the whole live win of %s inside the glass of the opened card", (id, def) => {
    const points = winPoints(def, Array.from({ length: 75 }, (_, i) => 2 * i + 1)); // the menu win is 144 ticks
    for (const width of [225, DETAIL_CARD_W]) {
      const { r, rig, texts } = paint(`creature.${id}`, FULL, { turn: 1, width });
      expect(rig.rig).toBeGreaterThanOrEqual(90);
      expect(rig.feetY).toBeLessThan(texts[0].y - 8);
      expect(overEdge(r, { ...rig, unit: rig.rig / RULES.hitH }, points), `${width} px`).toBeLessThanOrEqual(0);
    }
  });

  it.each(CREATURES.map((c) => [c.id, c]))("keeps the still of %s inside the gold edge, alone and beside every prop", (id, def) => {
    const creature = winPoints(def, [42]); // the tick of the "win" still
    let prop = [];
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    vi.spyOn(heroLayer, "snapshot").mockImplementation((_def, _pose, width, height) => {
      const root = heroLayer.scene.children.find((o) => o.name.startsWith("prop-"));
      prop = root ? drawnPoints(root) : [];
      return { width, height, close() {} };
    });
    const cards = [cardDef(`creature.${id}`), ...CARD_PROPS.map((p) => CARDS.find((c) => c.prop === p && !c.creature && FULL.cards.includes(c.id)))];
    for (const card of cards) {
      for (const [width, turn] of [[48, 0], [GRID_CARD_W, 0], [225, 0], [225, 1], [DETAIL_CARD_W, 0], [DETAIL_CARD_W, 1]]) {
        cardStills.clear();
        const { r, images } = paint(card, { ...FULL, equipped: { hero: id, hat: "default", palette: "default", map: "tower" } }, { width, turn });
        const unit = images[0].h / 2.8; // a still is 2.8 units high with 0.1 under the feet
        const half = images[0].w / 2;
        const at = { x: images[0].x + half, feetY: images[0].y + images[0].h - 0.1 * unit, unit };
        const shown = [...creature, ...prop].filter(([x]) => Math.abs(x * unit) <= half);
        expect(overEdge(r, at, shown), `${card.id} ${width} px, side ${turn}`).toBeLessThanOrEqual(0);
      }
    }
  });

  it("has one prop per id of the card table, of creature size and cheap to draw", () => {
    expect(Object.keys(PROPS).sort()).toEqual([...CARD_PROPS].sort());
    for (const id of CARD_PROPS) {
      for (const lit of [true, false]) {
        const rig = buildProp(id, lit);
        const box = new THREE.Box3().setFromObject(rig.root, true);
        const size = box.getSize(new THREE.Vector3());
        expect(box.min.y, id).toBeGreaterThanOrEqual(-0.02);
        expect(size.y, id).toBeGreaterThan(0.6);
        expect(size.y, id).toBeLessThanOrEqual(1.35);
        expect(Math.max(box.max.x, -box.min.x), id).toBeLessThanOrEqual(0.66); // the still ends 0.7 from its middle
        expect(rig.stats().tris, id).toBeLessThanOrEqual(6000);
        expect(rig.stats().calls, id).toBeLessThanOrEqual(3);
        rig.dispose();
      }
    }
  });

  it("keeps 24 stills and 24 MB at most, drops the oldest and closes it, and takes an error once", () => {
    const closed = [];
    const still = (key, width, height) => () => ({ width, height, close: () => closed.push(key) });
    const few = new StillCache();
    for (let i = 0; i < 24; i += 1) few.get(i, still(i, 10, 10));
    few.get(0, () => { throw new Error("made again"); });
    few.get(24, still(24, 10, 10));
    expect([closed, few.map.size, few.bytes]).toEqual([[1], 24, 24 * 400]);
    expect(few.get("none", () => null)).toBe(null);
    expect(few.map.size).toBe(24);

    const big = new StillCache();
    for (let i = 0; i < 40; i += 1) {
      big.get(i, still(i, 1024, 512)); // 2 MB each
      expect(big.bytes).toBeLessThanOrEqual(24 * 1024 * 1024);
    }
    expect(big.map.size).toBe(12);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = vi.fn(() => { throw new Error("no picture"); });
    expect([big.get("a", broken), big.get("a", broken)]).toEqual([null, null]); // the game loop goes on
    expect([broken.mock.calls.length, log.mock.calls.length, big.get(39, broken).width]).toEqual([1, 1, 1024]);
    big.clear();
    expect([big.map.size, big.bytes]).toEqual([0, 0]);
    expect(closed).toHaveLength(41);
  });
});
