import { afterEach, describe, expect, it, vi } from "vitest";
import { buildMenuLayout } from "../src/scenes/MenuScene.js";
import { LockerScene, PAINT_RING, buildLockerLayout, itemsOf } from "../src/scenes/LockerScene.js";
import { BOOK_TABS, LanternBookScene, buildBookLayout } from "../src/scenes/LanternBookScene.js";
import { CARD_START_MS, GameOverScene, buildResultLayout, cardMoment, cardTimes, nextCardLine } from "../src/scenes/GameOverScene.js";
import { LevelsScene, buildLevelsLayout } from "../src/scenes/LevelsScene.js";
import { createProgress, loadProgress, recordMatch, saveProgress } from "../src/config/progress.js";
import { KINDS, levelFor } from "../src/config/levels.js";
import { PALETTES } from "../src/hero/cosmetics.js";
import { buildLantern } from "../src/hero/lantern/buildLantern.js";
import { CREATURES } from "../src/hero/lantern/creatures.js";
import { createMotion } from "../src/hero/lantern/motion.js";
import { EV, createRigState } from "../src/hero/lantern/rigState.js";
import { RULES, UI_COLORS, deltaE2000, relLumHex } from "../src/hero/lantern/rules.js";
import { ROSTER } from "../src/hero/roster.js";
import { CARD_COLORS, COLORS, DESIGN_BOX, GRID, HIT, KIN, SPACE, TYPE, colX } from "../src/theme/tokens.js";
import { CARDS, CARD_PROPS, cardDef, cardsEarned } from "../src/hero/lantern/cards.js";
import { HERO_RIG_HEIGHT_UNITS, getHeroDef, heroLayer, heroLookId } from "../src/scenes/versus/versusHeroLayer.js";
import {
  DETAIL_CARD_W, FACE_W, GLOW_LIGHT, GRID_CARD_W, PROPS, StillCache, buildProp, cardPath, cardRect, cardRig, cardStills, drawCard, isCardLit, stillKey,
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

const R = (x, y, width, height) => ({ x, y, width, height });
const area = (r) => r.width * r.height;
const gap = (a, b) => Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width), b.y - (a.y + a.height), a.y - (b.y + b.height));
const colStarts = Array.from({ length: 12 }, (_, n) => colX(n));
const onStart = (x) => colStarts.some((s) => Math.abs(x - s) <= 0.5);
const onEnd = (x) => colStarts.some((s) => Math.abs(x - (s + GRID.col)) <= 0.5);
const on4 = (v) => Math.abs(v - Math.round(v / 4) * 4) <= 0.5;

function expectRect(name, got, want) {
  for (const k of ["x", "y", "width", "height"]) expect(Math.abs(got[k] - want[k]), `${name}.${k} ${got[k]} vs ${want[k]}`).toBeLessThanOrEqual(0.5);
}

// The touch rects the kit hit-tests on Home (no implicit padding).
function homeTouch(b) {
  return [["settings", b.settings.touch], ["stage", b.stage], ["levels", b.levels], ...b.maps.map((m) => [m.id, m.rect]), ["daily", b.daily], ["play", b.play]];
}

describe("home layout (DESIGN-DIRECTION.md 5.1, option 2)", () => {
  const b = buildMenuLayout();

  it("matches every rect of table 5.1 within 0.5 px", () => {
    expectRect("settings touch", b.settings.touch, R(660, 20, 180, 56));
    expectRect("settings visual", b.settings.visual, R(660, 24, 180, 48));
    expectRect("stage", b.stage, R(48, 96, 316, 288));
    expectRect("plate", b.plate, R(116, 328, 180, 56));
    expect(b.maps.map((m) => m.id)).toEqual(["tower", "warehouse", "spire"]);
    // The level ladder is the main way to play, so its chip is twice as wide as a map chip.
    expectRect("levels", b.levels, R(388, 228, 170, 56));
    [568, 662, 756].forEach((x, i) => expectRect(`chip ${i}`, b.maps[i].rect, R(x, 228, 84, 56)));
    expectRect("daily", b.daily, R(388, 296, 180, 88));
    expectRect("play", b.play, R(592, 296, 248, 88));
    expect(b.wordmark).toEqual({ x: 48, y: 40 });
    expect(b.day).toEqual({ x: 48, y: 66 });
    // 5.1 says rig 226; 180 keeps the whole tallest look under the band (next test).
    expect(b.fighter).toEqual({ x: 206, feetY: 316, rig: 180 });
    // the glass panel of harness/design/menu-world.md: the road ends at the picture of the prize, 16 px inside the panel
    expectRect("info", b.info, R(388, 84, 452, 134));
    expect(b.road).toEqual({ x: 404, y: 104, width: 372 });
    expect(b.prize).toEqual({ x: 802, y: 110, r: 22 });
    expect(b.today).toEqual({ x: 404, y: 146, width: 420 });
    expect(b.goals).toEqual({ checkX: 411, labelX: 426, rightX: 824, ys: [166, 184, 202] });
  });

  it("keeps the touch rules: 56 x 56, 10 apart, inside x 48..840 and y 20..384 (principle 6)", () => {
    const rects = homeTouch(b);
    for (const [name, r] of rects) {
      expect(Math.min(r.width, r.height), `${name} size`).toBeGreaterThanOrEqual(HIT.touch);
      expect(r.x, `${name} left`).toBeGreaterThanOrEqual(GRID.left);
      expect(r.x + r.width, `${name} right`).toBeLessThanOrEqual(GRID.right);
      expect(r.y, `${name} top`).toBeGreaterThanOrEqual(GRID.bandTop);
      expect(r.y + r.height, `${name} bottom`).toBeLessThanOrEqual(GRID.bottom);
    }
    for (let i = 0; i < rects.length; i += 1) {
      for (let j = i + 1; j < rects.length; j += 1) {
        expect(gap(rects[i][1], rects[j][1]), `${rects[i][0]} vs ${rects[j][0]}`).toBeGreaterThanOrEqual(HIT.touchGap);
      }
    }
    expect(b.play.height).toBeGreaterThanOrEqual(HIT.hero);
  });

  it("puts every box on the grid (principle 7)", () => {
    // Boxes on column lines: the stage, SETTINGS, Daily and PLAY. The chips are exception (a), the plate and the
    // SETTINGS visual are exception (b) (children placed by their parent).
    for (const [name, r] of [["settings", b.settings.touch], ["stage", b.stage], ["daily", b.daily], ["play", b.play]]) {
      expect(onStart(r.x), `${name} starts on a column`).toBe(true);
      expect(onEnd(r.x + r.width), `${name} ends on a column`).toBe(true);
    }
    const chips = [b.levels, ...b.maps.map((m) => m.rect)];
    expect(onStart(chips[0].x)).toBe(true);
    expect(onEnd(chips.at(-1).x + chips.at(-1).width)).toBe(true);
    chips.slice(1).forEach((r, i) => {
      expect(r.x - (chips[i].x + chips[i].width)).toBeCloseTo(HIT.touchGap, 5);
      expect(r.width).toBeCloseTo(chips[1].width, 5);
      expect(r.y).toBe(chips[0].y);
    });
    const inside = (outer, inner) => inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;
    expect(inside(b.stage, b.plate)).toBe(true);
    expect(inside(b.settings.touch, b.settings.visual)).toBe(true);
    for (const [name, r] of [...homeTouch(b), ["plate", b.plate], ["settings visual", b.settings.visual]]) {
      expect(on4(r.y) && on4(r.y + r.height), `${name} edges on 4`).toBe(true);
      const inBand = r.y >= GRID.bandTop && r.y + r.height <= GRID.bandBottom;
      const inContent = r.y >= GRID.top && r.y + r.height <= GRID.bottom;
      expect(inBand || inContent, `${name} in the band or the content area`).toBe(true);
    }
    // Stacked boxes are GRID.row apart: chips over Daily and PLAY.
    expect(b.daily.y - (chips[0].y + chips[0].height)).toBe(GRID.row);
    expect(b.play.y).toBe(b.daily.y);
  });

  it("keeps every look a player can wear between the band and the feet (cone from y 76, never behind the wordmark)", () => {
    const f = b.fighter;
    const px = f.rig / HERO_RIG_HEIGHT_UNITS; // design px per rig unit, as the kit maps it
    for (const def of CREATURES) {
      for (const hat of ["default", "tophat"]) {
        const rig = buildLantern(def);
        rig.setCap(hat);
        const motion = createMotion(def, { menu: true });
        const state = createRigState();
        let top = 0;
        for (let i = 0; i < 480; i += 1) { // 8 seconds: every idle move of the menu
          motion.step(state, 1 / 60);
          if (i % 12) continue;
          motion.apply(rig, 1);
          rig.root.updateMatrixWorld(true);
          rig.root.traverseVisible((o) => { if (o.isMesh) top = Math.max(top, new THREE.Box3().setFromObject(o, true).max.y); });
        }
        rig.dispose();
        expect(f.feetY - top * px, `${def.id} ${hat} top`).toBeGreaterThanOrEqual(GRID.bandBottom);
      }
    }
  });

  it("makes PLAY at least 1.3 times every other drawn box (principle 2)", () => {
    for (const [name, r] of [["daily", b.daily], ["plate", b.plate], ["settings", b.settings.touch], ["levels", b.levels], ...b.maps.map((m) => [m.id, m.rect])]) {
      expect(area(b.play), name).toBeGreaterThanOrEqual(1.3 * area(r));
    }
  });
});

describe("locker layout", () => {
  it.each(["hero", "hat", "palette"])("keeps the %s tab to the touch rules", (kind) => {
    const b = buildLockerLayout(kind);
    expect(b.pager).toBe(null);
    checkTargets([["back", b.back], ["play", b.play], ["book", b.book], ["glow", b.glow], ...b.tabs.map((t) => [t.id, t.rect]), ...b.items.map((t) => [t.id, t.rect])]);
  });

  it("puts 30 creatures on 4 pages, each with the touch rules", () => {
    const ids = itemsOf("hero", FAKE_ROSTER);
    const seen = [];
    for (let page = 0; page < 4; page += 1) {
      const b = buildLockerLayout("hero", page, ids);
      expect(b.pages).toBe(4);
      seen.push(...b.items.map((t) => t.id));
      checkTargets([["back", b.back], ["play", b.play], ["glow", b.glow], ["prev", b.pager.prev], ["next", b.pager.next], ...b.tabs.map((t) => [t.id, t.rect]), ...b.items.map((t) => [t.id, t.rect])]);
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
  const sprite = new Proxy({}, { get: () => () => {} });
  vi.stubGlobal("document", { getElementById: () => null, createElement: () => ({ getContext: () => sprite }) });
  const own = withMatrix({ createRadialGradient: () => gradient, createLinearGradient: () => gradient, measureText: (t) => ({ width: t.length * 6 }) });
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
    const r = s.controls.find((c) => c.id === id).touch;
    const { scale, offsetX, offsetY } = s.transform;
    const pointer = { id: 1, x: offsetX + (r.x + r.width / 2) * scale, y: offsetY + (r.y + r.height / 2) * scale };
    s.handlePointerDown(pointer);
    s.handlePointerUp(pointer, null);
    if (s.pending) s.firePending(null);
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
    expect(texts()).toContain("1 / 4");
    const pages = [];
    for (let i = 0; i < 4; i += 1) {
      pages.push(s.box.items[0].id);
      tap("next");
    }
    expect(pages).toEqual(["fake0", "fake8", "fake16", "fake24"]);
    expect(s.page).toBe(0);
    tap("prev");
    expect(texts()).toContain("4 / 4");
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
    expect(texts()).toEqual(expect.arrayContaining(["CAPS", "ON", "7 WINS", "1 WIN", "5 / 40"]));
    tap("item:fizz");
    expect(texts()).toContain("WIN A DUEL");
    tap("item:taper");
    expect(texts()).toContain("REACH 40 STARS");
    tap("tab:palette");
    tap("item:mint");
    expect(texts()).toEqual(expect.arrayContaining(["REACH 9 STARS", "5 / 9"]));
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

  it("starts a match with PLAY as the creature in use, also while a locked one is shown", () => {
    const { s, texts, tap } = openLocker({ state: { equipped: { hero: "lug" } } });
    const went = [];
    s.game.switchScene = (name, payload) => went.push([name, payload]);
    tap("item:taper");
    expect(texts()).toEqual(expect.arrayContaining(["TAPER", "PLAY", "AS LUG"]));
    tap("play");
    tap("back");
    expect(went).toEqual([["versus", { level: 1 }], ["menu", undefined]]);
    saveProgress({ ...loadProgress(), playMode: "duel" });
    s.progress = loadProgress();
    tap("play");
    expect(went.at(-1)).toEqual(["versus", { daily: false, map: "tower", botRank: 0 }]);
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

  it("opens the Lantern Book from the button next to BACK, away from the tabs and clear of the glow-up switch", () => {
    const { s, texts, tap } = openLocker();
    const went = [];
    s.game.switchScene = (name, payload) => went.push([name, payload]);
    expect(texts()).toContain("LANTERN BOOK");
    const { back, book, glow, tabs } = s.box;
    expect([book.x, book.y, book.height]).toEqual([back.x + back.width + 12, back.y, HIT.touch]);
    expect(tabs[0].rect.x - (book.x + book.width)).toBeGreaterThanOrEqual(GRID.gutter); // a clear gap: it does not read as a fourth tab
    expect(book.y + book.height <= glow.y || book.x + book.width <= glow.x).toBe(true);
    tap("book");
    expect(went).toEqual([["book", { back: { scene: "locker", payload: { tab: "hero", page: 0 } } }]]);
    // BACK from the book opens the Locker on the tab and page it was left on
    tap("tab:hat");
    if (s.box.pager) tap("next");
    const left = [s.tab, s.page];
    tap("book");
    s.onEnter(s.game, { payload: went.at(-1)[1].back.payload });
    expect([s.tab, s.page]).toEqual(left);
    s.onEnter(s.game, { payload: { tab: "nope", page: 99 } });
    expect([s.tab, s.page]).toEqual(["hero", 0]);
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

  it.each([[0, false, false], [1, false, false], [1, true, false], [4, false, false], [4, true, false], [5, true, false], [9, true, false], [0, false, true], [4, false, true], [1, true, true]])("keeps the touch rules and covers nothing with %i new cards, creature: %s, challenge: %s", (cards, guest, challenge) => {
    const b = buildResultLayout({ cards, guest, challenge });
    expect(Boolean(b.challenge)).toBe(challenge);
    if (guest && challenge) expect(b.play).toEqual(buildResultLayout({ cards, guest }).play); // PLAY IT keeps its place beside MENU
    const named = [["primary", b.primary], ["secondary", b.secondary], ...(guest ? [["play", b.play]] : []), ...(b.challenge ? [["challenge", b.challenge]] : []), ...b.faces.map((r, i) => [`face ${i}`, r])];
    checkTargets(named);
    expect(b.primary.height).toBeGreaterThanOrEqual(60);
    expect(b.primary).toEqual(buildResultLayout().primary); // REMATCH is at one place in every case
    expect(b.faces.length + (b.more?.count ?? 0)).toBe(Math.max(0, cards - 1));
    const all = [...named, ["stars", b.stars], ...Object.entries({ road: b.road, roadLine: b.roadLine, card: b.card, more: b.more?.rect }).filter(([, r]) => r)];
    all.forEach(([an, a], i) => all.slice(i + 1).forEach(([bn, r]) => expect(overlap(a, r), `${an} over ${bn}`).toBe(false)));
    if (b.card) expect([b.card.width, b.card.y >= SPACE.insetTop, b.road]).toEqual([225, true, null]);
  });
});

// The kit places its text by the matrix of the context, so a fake context has to keep one. Starts at the phone's dpr, as Game does.
function withMatrix(own, dpr = 1) {
  let m = [dpr, 0, 0, dpr, 0, 0];
  const stack = [];
  const by = (a, b, c, d, e, f) => { m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; };
  return Object.assign(own, {
    save: () => stack.push([m, own.globalAlpha]),
    restore: () => { if (stack.length) [m, own.globalAlpha] = stack.pop(); },
    setTransform: (...n) => { m = n; },
    translate: (x, y) => by(1, 0, 0, 1, x, y),
    scale: (x, y) => by(x, 0, 0, y, 0, 0),
    rotate: (r) => by(Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0),
    getTransform: () => ({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }),
  });
}

// A Result screen without a browser, after a real `recordMatch`. `run` steps the clock in ticks of 1/60 s; `words` draws one frame.
function openResult({ state = {}, match = {}, summary = {}, width = 891, height = 411, refuse = false, scenes = [], reduce = false, seen = false } = {}) {
  const store = new Map();
  const full = { on: false };
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
  const sprite = new Proxy({}, { get: () => () => {} }); // the glow under a primary is drawn once on its own canvas
  vi.stubGlobal("document", { getElementById: () => null, createElement: () => ({ getContext: () => sprite }) });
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
    const own = withMatrix({
      globalAlpha: 1, letterSpacing: "0px", font: "600 11px x", createRadialGradient: () => gradient, createLinearGradient: () => gradient,
      measureText: (t) => ({ width: t.length * (parseInt(own.font.split(" ")[1], 10) * 0.62 + parseFloat(own.letterSpacing)) }),
      fillText: (text, x, y) => { // the place and the width in the design box
        if (!(own.globalAlpha > 0)) return;
        const m = own.getTransform();
        const { scale, offsetX, offsetY } = s.transform;
        out.push({
          text, x: ((m.a * x + m.c * y + m.e) / game.dpr - offsetX) / scale, y: ((m.b * x + m.d * y + m.f) / game.dpr - offsetY) / scale,
          align: own.textAlign, width: (own.measureText(text).width * Math.hypot(m.a, m.b)) / game.dpr / scale, alpha: own.globalAlpha,
        });
      },
      drawImage: (image) => { if (image.close) pictures.push(own.globalAlpha); }, // the stills, not the glow of a button
    }, game.dpr);
    s.render(new Proxy(own, { get: (o, k) => o[k] ?? (() => {}) }), 1, game);
    return out;
  };
  const tapAt = (r0) => {
    const { scale, offsetX, offsetY } = s.transform;
    const pointer = { id: 1, x: offsetX + (r0.x + r0.width / 2) * scale, y: offsetY + (r0.y + r0.height / 2) * scale };
    s.handlePointerDown(pointer);
    s.handlePointerUp(pointer, game);
    if (s.pending) s.firePending(game); // the kit shows the press before it acts; the tests do not wait for the clock
  };
  return {
    s, went, actors, full, words, pictures, texts: () => words().map((w) => w.text), tapAt,
    tap: (id) => tapAt(((c) => c.touch ?? c.rect)(s.controls.find((c) => c.id === id))),
    run: (ms) => { s.enterAtMs -= ms; for (let i = 0; i < Math.round((ms * 60) / 1000); i += 1) s.update(1 / 60); },
  };
}

describe("level ladder screen", () => {
  afterEach(() => vi.unstubAllGlobals());

  // The LEVELS screen without a browser, for a player with `beaten` levels.
  function openLevels(beaten, payload) {
    const store = new Map();
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    vi.stubGlobal("localStorage", { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) });
    saveProgress({ ...createProgress(), levels: "2".repeat(beaten), playMode: "duel" });
    const went = [];
    const game = { viewWidth: 891, viewHeight: 411, switchScene: (name, p) => went.push([name, p]) };
    const s = new LevelsScene();
    s.onEnter(game, { payload });
    const at = (x, y) => ({ id: 1, x: s.transform.offsetX + x * s.transform.scale, y: s.transform.offsetY + y * s.transform.scale });
    const press = (id) => {
      const c = s.controls.find((k) => k.id === id);
      const r = c.touch ?? c.rect;
      const p = at(r.x + r.width / 2, r.y + r.height / 2);
      s.handlePointerDown(p, game);
      s.handlePointerUp(p, game);
      if (s.pending) s.firePending(game);
    };
    return { s, went, at, press, settle: () => { for (let i = 0; i < 240; i += 1) s.update(1 / 60); } };
  }
  const levelsIn = (s) => s.controls.filter((c) => c.id.startsWith("level:")).map((c) => Number(c.id.slice(6)));

  it.each([0, 5, 99, 9999])("keeps the touch rules after %i levels, and makes only the lanterns in view", (beaten) => {
    const { s } = openLevels(beaten);
    const b = buildLevelsLayout();
    const buttons = [["back", b.back], ["prev", b.pager.prev], ["next", b.pager.next], ["now", b.now], ["play", b.play]];
    checkTargets(buttons);
    const nodes = s.controls.filter((c) => c.id.startsWith("level:")).map((c) => [c.id, c.rect]);
    expect(nodes.length).toBeGreaterThan(3);
    expect(nodes.length).toBeLessThan(13);
    for (const [name, r] of nodes) expect(Math.min(r.width, r.height), name).toBeGreaterThanOrEqual(HIT.touch);
    const all = [...buttons, ...nodes];
    for (let i = 0; i < all.length; i += 1) for (let j = i + 1; j < all.length; j += 1) expect(gap(all[i][1], all[j][1]), `${all[i][0]} vs ${all[j][0]}`).toBeGreaterThanOrEqual(HIT.gap);
    expect(levelsIn(s)).toContain(beaten + 1); // it opens at the next level
  });

  it("plays the next level and the ones before it, not the ones after it", () => {
    const { s, went, press, settle } = openLevels(12);
    press("play");
    expect(went).toEqual([["versus", { level: 13 }]]);
    expect(loadProgress().playMode).toBe("levels");
    press("level:15");
    settle();
    expect([s.picked, s.open]).toEqual([15, false]);
    press("play");
    s.play(s.game);
    expect(went).toHaveLength(1);
    press("now");
    settle();
    press("level:12");
    press("play");
    expect(went.at(-1)).toEqual(["versus", { level: 12 }]);
  });

  it("scrolls with a drag, taps nothing then, and stops at both ends", () => {
    const { s, at, settle } = openLevels(30);
    const start = s.scroll;
    const drag = (from, to) => {
      s.handlePointerDown(at(from, 150));
      s.handlePointerMove(at((from + to) / 2, 150));
      s.handlePointerMove(at(to, 150));
      s.handlePointerUp(at(to, 150), s.game);
      settle();
    };
    drag(300, 600);
    expect(s.scroll).toBeLessThan(start - 250);
    expect(s.picked).toBe(31);
    for (let i = 0; i < 20; i += 1) drag(60, 800);
    expect(s.scroll).toBe(0);
    expect(levelsIn(s)[0]).toBe(1);
    s.pick(1e9);
    settle();
    expect(s.picked).toBe(131); // a hundred levels ahead can be seen
  });
});

describe("result on the level ladder", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const line = (n) => `LEVEL ${n} · ${KINDS[levelFor(n).kind]}`;

  it("goes on to the next level after a win", () => {
    const { run, texts, tap, went } = openResult({ state: { levels: "33", tutorialDone: true }, match: { level: { n: 3, rank: 1 } } });
    run(4000);
    expect(texts()).toEqual(expect.arrayContaining(["LEVEL 3", "NEXT LEVEL", line(4)])); // short: the new card needs the room
    tap("rematch");
    expect(went).toEqual([["versus", { level: 4 }]]);
    expect(loadProgress().levels).toBe("332");
  });

  it("offers the same level after a loss", () => {
    const { run, texts, tap, went } = openResult({ state: { levels: "33" }, match: { won: false, playerScore: 1, botScore: 3, rounds: [true, false, false, false], level: { n: 3, rank: 1 } } });
    run(4000);
    expect(texts()).toEqual(expect.arrayContaining(["TRY AGAIN", line(3)]));
    tap("rematch");
    expect(went).toEqual([["versus", { level: 3 }]]);
    expect([loadProgress().levels, loadProgress().levelLosses]).toEqual(["33", 1]);
  });
});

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
    expect(back.actors[1]).toMatchObject({ x: 222, win: false }); // back from the book: the win is not played again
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

// A Lantern Book without a browser. `frame` draws one frame: its texts with their px and box, and the pictures it drew.
// `drag` moves one finger through the real pointer path, in design px; `run` steps the clock in ticks of 1/60 s.
function openBook({ state = {}, payload, width = 891, height = 411, refuse = false, roster } = {}) {
  const store = new Map();
  const full = { on: false };
  vi.stubGlobal("localStorage", {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => { if (full.on) throw new Error("full"); store.set(k, v); },
  });
  vi.spyOn(console, "warn").mockImplementation(() => {});
  saveProgress({ ...createProgress(), ...state });
  full.on = refuse;
  const went = [];
  const game = { viewWidth: width, viewHeight: height, dpr: 2, switchScene: (name, p) => (went.push([name, p]), true) };
  const s = roster ? new LanternBookScene(roster) : new LanternBookScene();
  s.onEnter(game, { payload });
  const actors = [];
  s.renderHeroes = (_g, rig, list) => { actors.splice(0, actors.length, ...list.map((a) => ({ ...a, rig }))); };
  const gradient = { addColorStop() {} };
  const frame = () => {
    const texts = [];
    const images = [];
    const own = withMatrix({
      globalAlpha: 1, letterSpacing: "0px", font: "600 11px x", createRadialGradient: () => gradient, createLinearGradient: () => gradient,
      measureText: (t) => ({ width: t.length * (parseFloat(own.font.split(" ")[1]) * 0.62 + parseFloat(own.letterSpacing)) }),
      fillText: (text, x, y) => { // the place and the sizes in the design box
        const m = own.getTransform();
        const { scale, offsetX, offsetY } = s.transform;
        const k = Math.hypot(m.a, m.b) / game.dpr / scale;
        texts.push({
          text, x: ((m.a * x + m.c * y + m.e) / game.dpr - offsetX) / scale, y: ((m.b * x + m.d * y + m.f) / game.dpr - offsetY) / scale,
          px: parseFloat(own.font.split(" ")[1]) * k, align: own.textAlign, width: own.measureText(text).width * k,
        });
      },
      drawImage: (image, x, y, w, h) => images.push({ image, x, y, w, h }),
    }, game.dpr);
    s.render(new Proxy(own, { get: (o, k) => o[k] ?? (() => {}) }), 1, game);
    return { texts, words: texts.map((t) => t.text), images };
  };
  const view = (p) => ({ id: 1, x: s.transform.offsetX + p.x * s.transform.scale, y: s.transform.offsetY + p.y * s.transform.scale });
  const drag = (from, to, steps = 4) => {
    s.handlePointerDown(view(from));
    for (let i = 1; i <= steps; i += 1) s.handlePointerMove(view({ x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps }));
    s.handlePointerUp(view(to), game);
    if (s.pending) s.firePending(game);
  };
  const tap = (id) => {
    const { touch, rect: r = touch } = s.controls.find((c) => c.id === id);
    drag({ x: r.x + r.width / 2, y: r.y + r.height / 2 }, { x: r.x + r.width / 2, y: r.y + r.height / 2 }, 0);
  };
  const run = (ms) => { for (let i = 0; i < Math.round((ms * 60) / 1000); i += 1) s.update(1 / 60); };
  const outside = () => drag({ x: 80, y: 300 }, { x: 80, y: 300 }, 0); // a tap beside the open card
  return { s, went, actors, frame, drag, tap, run, outside, full };
}
const cardTargets = (box) => box.shelves.flatMap((sh, i) => sh.cards.filter((c) => c.hit).map((c) => [`shelf ${i} card ${c.index}`, c.hit]));
const MID = { stars: 45, wins: 4, heroWins: { bonkle: 3, fizz: 1 }, bestRank: 1, dailyPlays: 2, met: ["poff"], mapMatches: { tower: 6 } };
MID.cards = cardsEarned({ ...createProgress(), ...MID });

describe("lantern book", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    cardStills.clear();
  });

  it.each([[891, 411], [844, 390]])("keeps the top bar, every shelf and the open card to the touch rules at %i x %i", (width, height) => {
    const { s, frame, tap } = openBook({ state: FULL, width, height });
    for (const [tab] of BOOK_TABS) {
      tap(`tab:${tab}`);
      const counts = s.shelves.map((sh) => sh.cards.length);
      const pair = tab === "creatures";
      const rows = pair ? Math.ceil(counts.length / 2) : counts.length;
      // with 5 cards on each creature shelf too, as the roster grows (launch 12: Oil gets Rattle)
      for (const many of pair ? [counts, counts.map(() => 5)] : [counts]) {
        for (const scrollY of [0, 37, 130, 1000]) {
          for (const sx of [0, 55, 300]) {
            const b = buildBookLayout(many, Math.min(scrollY, Math.max(0, rows * 130 - 326)), many.map(() => sx), { pair });
            checkTargets([["back", b.back], ...b.tabs.map((t) => [t.id, t.rect]), ...cardTargets(b)]);
          }
        }
      }
      expect(cardTargets(s.box).length).toBeGreaterThanOrEqual(Math.min(pair ? 2 : 7, s.shelves[0].cards.length)); // a whole first row at the start
    }
    tap("tab:creatures");
    tap("card:creature.lug");
    const b = s.box;
    checkTargets([["back", b.back], ["use", b.use], ["open card", b.detail]]);
    expect([b.detail.height >= 300, b.detail.x + b.detail.width / 2, b.detail.y + b.detail.height / 2]).toEqual([true, 445.5, 205.5]);
    expect(frame().words.filter((w) => w.startsWith("LANTERN BOOK") || w === "CREATURES")).toEqual([]); // not under the open card
    // the title is on the type scale, at the place of the Settings title, and it ends with its count 8 px or more before the tabs
    tap("back");
    const title = frame().texts.find((t) => t.text.startsWith("LANTERN BOOK"));
    const count = frame().texts.find((t) => /^\d+ \/ 48$/.test(t.text));
    expect([title.px, title.align ?? "left", title.x]).toEqual([expect.closeTo(TYPE.d2 / s.transform.scale, 0), "left", expect.closeTo(184, 0)]);
    expect(title.x).toBeGreaterThanOrEqual(b.back.x + b.back.width + 8);
    expect(count.x).toBeGreaterThan(title.x + title.width);
    expect(count.x + count.width).toBeLessThanOrEqual(b.tabs[0].rect.x - 8);
  });

  it("puts one shelf per family in the order of the direction doc and the other cards on shelves by kind, each card once", () => {
    const { s, frame, tap } = openBook({ state: MID });
    const kins = Object.keys(KIN).filter((kin) => ROSTER.some((c) => c.kin === kin));
    expect(s.shelfLists.creatures.map((sh) => sh.name)).toEqual(kins.map((k) => k.toUpperCase()));
    expect(s.shelfLists.moments.map((sh) => sh.name)).toEqual(["MOMENTS", "ROAD", "DAILY", "SECRETS"]);
    const all = [...s.shelfLists.creatures, ...s.shelfLists.moments].flatMap((sh) => sh.cards.map((c) => c.id));
    expect(all.sort()).toEqual(CARDS.filter((c) => c.ready).map((c) => c.id).sort());
    const lit = CARDS.filter((c) => c.ready && MID.cards.includes(c.id));
    expect(lit.filter((c) => c.kind === "creature").map((c) => c.creature).sort()).toEqual(["bonkle", "fizz", "lug", "taper"]);
    const words = frame().words;
    expect(words).toEqual(expect.arrayContaining(["LANTERN BOOK", `${lit.length} / ${all.length}`, "WICK", "FILAMENT", "1 / 1", "CREATURES", "MOMENTS", "BACK"]));
    tap("tab:moments");
    expect(frame().words).toEqual(expect.arrayContaining(["MOMENTS", "ROAD", "FLAWLESS", "SCOUT", "DAILY", "2 / 18"]));
    expect(frame().words.join(" ")).not.toMatch(/undefined|NaN|null|\?/);
    const later = new LanternBookScene(ROSTER.map((c) => (c.id === "glint" ? { ...c, ready: false } : c)));
    const ids = Object.values(later.shelfLists).flatMap((list) => list.flatMap((sh) => sh.cards.map((c) => c.id)));
    expect(ids.filter((id) => id.endsWith("glint"))).toEqual([]);
  });

  it("puts two families a row on CREATURES, each shelf names its family, and the faces there leave the FAMILY word out", () => {
    const { s, frame, tap, run, drag } = openBook({ state: MID });
    const shelves = s.box.shelves;
    expect(shelves.map((sh) => [sh.x, sh.y])).toEqual(s.shelves.map((_, i) => [40 + (i % 2) * 423, 88 + Math.floor(i / 2) * 130]));
    // one label column on both tabs and both halves: the cards start at the same x on CREATURES and MOMENTS
    const moments = buildBookLayout([9], 0, [0]).shelves[0];
    // with 4 cards a shelf both chevrons show: the left half's right chevron (view end + 7, 4 px each way) ends 24 px or
    // more before the right half's label column
    const full = buildBookLayout(shelves.map(() => 4), 0, shelves.map(() => 50), { pair: true }).shelves;
    for (const [i, sh] of full.entries()) {
      expect([sh.view.x - sh.x, sh.left, sh.right]).toEqual([moments.view.x - moments.x, true, true]);
      expect(sh.view.x + sh.view.width).toBeLessThanOrEqual(moments.view.x + moments.view.width); // the right half ends where MOMENTS ends
      if (i % 2 === 0 && full[i + 1]) expect(full[i + 1].x - (sh.view.x + sh.view.width + 7 + 4)).toBeGreaterThanOrEqual(24);
    }
    run(0);
    const { texts, words } = frame();
    const families = s.shelves.filter((sh, i) => shelves[i].y < 390).map((sh) => sh.name);
    expect(families.length).toBeGreaterThanOrEqual(4); // two rows show at once
    for (const name of families) expect(words.filter((w) => w === name), name).toHaveLength(1); // the shelf label only
    expect(words.filter((w) => w.endsWith(" FAMILY"))).toEqual([]);
    drag({ x: 500, y: 320 }, { x: 500, y: 0 }); // down to the last rows
    expect(frame().words).toContain("MET"); // Poff was met: its face still says so
    drag({ x: 500, y: 100 }, { x: 500, y: 400 });
    // a face sits right of its own label column, and no label runs into the cards of its row
    for (const t of texts.filter((x) => families.includes(x.text))) {
      const sh = shelves[s.shelves.findIndex((x) => x.name === t.text)];
      expect(t.x + t.width).toBeLessThanOrEqual(sh.view.x - 8);
    }
    tap("card:creature.lug");
    expect(frame().words).toContain("OIL"); // the open card keeps it
    run(400);
    expect(frame().words).toContain("OIL FAMILY");
  });

  it("scrolls the shelf of the half a sideways drag starts on, with a snap per card, 2 whole cards a half", () => {
    const filament = Array.from({ length: 4 }, (_, i) => ({ id: `lamp${i}`, name: `Lamp${i}`, kin: "filament", ready: true, earn: { kind: "free" } }));
    const { s, drag, run } = openBook({ roster: [...ROSTER, ...filament] });
    const [wick, coil] = s.box.shelves; // row 1: WICK on the left half, FILAMENT (5 cards) on the right
    expect([wick.right, coil.right, coil.cards.filter((c) => c.hit?.width === GRID_CARD_W).length]).toEqual([false, true, 2]);
    const y = coil.y + 50;
    drag({ x: 800, y }, { x: 640, y });
    run(500);
    expect([s.scrollX[0], s.scrollX[1]]).toEqual([0, 200]); // 160 px snaps to 2 cards
    drag({ x: 800, y }, { x: 500, y });
    run(500);
    expect(s.scrollX[1]).toBe(300); // the end: the last of 5 cards is the second whole card
    drag({ x: 300, y }, { x: 100, y });
    expect(s.scrollX[0]).toBe(0); // the left shelf has nothing to scroll
    expect(s.opened).toBe(null);
  });

  it("scrolls a shelf sideways with a snap per card and the shelves up and down, and a drag opens no card", () => {
    const { s, drag, run, tap } = openBook({ state: MID });
    tap("tab:moments");
    const y = s.box.shelves[0].y + 50;
    drag({ x: 600, y }, { x: 420, y });
    expect([s.scrollX[0], s.opened]).toEqual([180, null]);
    run(500);
    expect(s.scrollX[0]).toBe(200);
    expect(s.box.shelves[0].cards.filter((c) => c.hit && c.hit.width === GRID_CARD_W).map((c) => c.index)).toEqual([2, 3, 4, 5, 6, 7, 8]);
    drag({ x: 700, y }, { x: 100, y: y + 6 }, 10);
    drag({ x: 700, y }, { x: 100, y }, 10);
    run(500);
    const last = s.shelves[0].cards.length - 1;
    expect(s.box.shelves[0].cards.at(-1)).toMatchObject({ index: last, rect: { x: 160 + 6 * 100 } }); // the last card at the right end
    drag({ x: 500, y: 320 }, { x: 510, y: 100 });
    expect(s.scrollY).toBeGreaterThan(0);
    drag({ x: 500, y: 100 }, { x: 500, y: 0 });
    drag({ x: 500, y: 300 }, { x: 500, y: 0 });
    const shelves = s.box.shelves;
    expect(shelves.at(-1).y + GRID_CARD_W * (4 / 3)).toBeCloseTo(389, 6); // the last shelf ends at the bottom inset
    expect(s.opened).toBe(null);
  });

  it("opens a card with a tap, turns it in 300 ms and draws one live creature on its detail side only", () => {
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    vi.spyOn(heroLayer, "snapshot").mockImplementation((_d, _p, w, h) => ({ width: w, height: h, close() {} }));
    const { s, frame, actors, run, tap, outside } = openBook({ state: MID });
    tap("card:creature.bonkle");
    frame();
    expect(actors).toEqual([expect.objectContaining({ slot: "book-card", heroId: "bonkle", x: -400, win: false })]); // made while it turns
    run(150);
    expect(s.opened.turn).toBeCloseTo(0.5, 6);
    run(150);
    expect(s.opened.turn).toBe(1);
    const { words, images } = frame();
    expect(words).toEqual(expect.arrayContaining(["LIKES: thunderstorms", "ON"])); // Bonkle is in use
    const rig = cardRig(new Proxy({ measureText: (t) => ({ width: t.length * 7 }) }, { get: (o, k) => o[k] ?? (() => {}) }), cardDef("creature.bonkle"), loadProgress(), s.box.detail);
    expect(actors).toEqual([expect.objectContaining({ heroId: "bonkle", x: rig.x, win: true })]);
    expect(images.every((im) => im.w < 100)).toBe(true); // the open card shows the live creature, not a still
    tap("open");
    run(300);
    frame();
    expect([s.opened.turn, actors]).toEqual([0, []]); // on its front again: no creature off the stage
    outside();
    frame();
    expect([s.opened, actors]).toEqual([null, []]);
    vi.unstubAllGlobals();
    const fresh = openBook({ state: { stars: 12 } });
    fresh.tap("card:creature.taper"); // not lit: no creature, no USE
    fresh.run(400);
    expect(fresh.frame().words).toEqual(expect.arrayContaining(["LIGHT IT UP: REACH 40 STARS", "12 / 40"]));
    expect([fresh.actors, fresh.s.controls.some((c) => c.id === "use")]).toEqual([[], false]);
  });

  it("puts a lit creature in use with USE, and says NOT SAVED when the phone refuses", () => {
    const { frame, tap, run } = openBook({ state: MID });
    tap("card:creature.lug");
    run(400);
    expect(frame().words).toContain("USE");
    tap("use");
    expect(loadProgress().equipped.hero).toBe("lug");
    expect(frame().words).toContain("ON");
    vi.unstubAllGlobals();
    const refused = openBook({ state: MID, refuse: true });
    refused.tap("card:creature.lug");
    refused.tap("use");
    expect(refused.frame().words).toContain("NOT SAVED ON THIS PHONE");
    refused.outside();
    refused.tap("card:creature.bonkle"); // another card starts with no warning
    expect(refused.frame().words).not.toContain("NOT SAVED ON THIS PHONE");
  });

  it("with reduceFlashing shows the detail side at once, with no turn", () => {
    const { s, run, tap } = openBook({ state: MID });
    s.reduceFlashing = true;
    tap("card:creature.lug");
    run(1000 / 60);
    expect(s.opened.turn).toBe(1);
    tap("open");
    run(1000 / 60);
    expect(s.opened.turn).toBe(0);
  });

  it("scrolls nothing with a drag that starts on the top bar, and that drag presses nothing", () => {
    const { s, drag, went } = openBook({ state: MID });
    const tab = s.controls.find((c) => c.id === "tab:moments").touch;
    const from = { x: tab.x + tab.width / 2, y: tab.y + tab.height / 2 };
    drag(from, { x: from.x, y: from.y + 30 });
    drag({ x: 300, y: 40 }, { x: 600, y: 40 });
    expect([s.scrollY, s.scrollX.every((x) => x === 0), s.tab, went]).toEqual([0, true, "creatures", []]);
  });

  it("opens at the card it is given, and BACK closes the card, then goes back where the book came from", () => {
    const back = { scene: "game_over", payload: { seen: true } };
    const { s, went, tap } = openBook({ state: MID, payload: { card: "secret.spire.all", back } });
    expect([s.tab, s.opened.card.id]).toEqual(["moments", "secret.spire.all"]);
    const i = s.shelves.findIndex((sh) => sh.cards.some((c) => c.id === "secret.spire.all"));
    const shown = s.box.shelves[i].cards.find((c) => s.shelves[i].cards[c.index].id === "secret.spire.all");
    expect([shown.hit.width, shown.hit.height]).toEqual([shown.rect.width, expect.closeTo(shown.rect.height, 6)]); // all of it shows
    tap("back");
    expect([s.opened, went]).toEqual([null, []]);
    tap("back");
    expect(went).toEqual([["game_over", { seen: true }]]);
    const plain = openBook({ payload: { card: "creature.taper" } });
    expect([plain.s.tab, plain.s.opened.card.id]).toEqual(["creatures", "creature.taper"]);
    const none = openBook();
    expect([none.s.tab, none.s.opened]).toEqual(["creatures", null]);
    none.tap("back");
    expect(none.went).toEqual([["menu", undefined]]);
  });

  it("draws one picture per card that shows, makes one new picture a frame, and keeps 24 different ones at most", () => {
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    const made = vi.spyOn(heroLayer, "snapshot").mockImplementation((_d, _p, w, h) => ({ width: w, height: h, close() {} }));
    for (const state of [{}, MID, FULL]) {
      cardStills.clear();
      const { s, frame, tap, run, outside } = openBook({ state });
      for (const [tab] of BOOK_TABS) {
        tap(`tab:${tab}`);
        let images = [];
        for (let i = 0; i < 30; i += 1) {
          const before = made.mock.calls.length;
          images = frame().images;
          expect(made.mock.calls.length - before).toBeLessThanOrEqual(1);
        }
        const shown = s.box.shelves.reduce((n, sh) => n + sh.cards.length, 0);
        expect([images.length, s.quads]).toEqual([shown, shown]);
        tap(s.controls.find((c) => c.id.startsWith("card:")).id);
        run(400);
        for (let i = 0; i < 3; i += 1) images = frame().images;
        expect(images.length).toBe(shown + (s.opened.card.kind === "creature" && isCardLit(loadProgress(), s.opened.card) ? 0 : 1));
        outside();
      }
      s.onExit();
      expect(cardStills.map.size).toBe(0);
    }
    // a page with more than 24 different pictures: the 25th card draws its glass empty
    const { s } = openBook();
    Object.assign(s, { frameKeys: new Set(), fresh: 99 });
    const given = Array.from({ length: 30 }, (_, i) => s.picture(`c${i} null true false 88x117`));
    expect(given.filter(Boolean)).toHaveLength(24);
    expect(s.picture("c3 null true false 88x117")).toBe(true); // a key drawn this frame again costs nothing
  });

  it("asks the still cache for the key the book counts: one stillKey for drawCard and the book (front, detail, glow-up)", () => {
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    vi.spyOn(heroLayer, "snapshot").mockImplementation((_d, _p, w, h) => ({ width: w, height: h, close() {} }));
    const state = { ...createProgress(), ...MID, heroWins: { bonkle: 10 } };
    const ctx = new Proxy({ measureText: (t) => ({ width: t.length * 7 }), createRadialGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => o[k] ?? (() => {}) });
    const asked = vi.spyOn(cardStills, "get");
    for (const id of ["creature.bonkle", "moment.glowup.bonkle", "moment.firstWin", "creature.poff"]) {
      for (const look of [{ px: 2 }, { px: 2, turn: 1 }, { px: 1, family: false }]) {
        const card = cardDef(id);
        const r = cardRect(0, 0, look.turn ? DETAIL_CARD_W : GRID_CARD_W);
        asked.mockClear();
        drawCard(ctx, card, state, r, look);
        expect(asked.mock.calls.map(([key]) => key), `${id} ${JSON.stringify(look)}`).toEqual([stillKey(ctx, card, state, r, look)]);
        asked.mockClear();
        drawCard(ctx, card, state, r, { ...look, picture: false });
        expect(asked).not.toHaveBeenCalled(); // the glass is empty; the card is the same card (its bio stays on the detail side)
      }
    }
    expect(stillKey(ctx, cardDef("moment.glowup.bonkle"), state, cardRect(0, 0, 88), { px: 2 })).not.toBe(stillKey(ctx, cardDef("creature.bonkle"), state, cardRect(0, 0, 88), { px: 2 }));
  });

  it("keeps every text at 11 px or more on a fresh, a mid and a full save, on both sides of an open card", () => {
    for (const state of [{}, MID, FULL]) {
      const { s, frame, tap, run, outside } = openBook({ state });
      for (const [tab] of BOOK_TABS) {
        tap(`tab:${tab}`);
        const ids = s.controls.filter((c) => c.id.startsWith("card:")).map((c) => c.id);
        for (const t of frame().texts) expect(t.px, t.text).toBeGreaterThanOrEqual(TYPE.min);
        for (const id of ids.slice(0, 3)) {
          tap(id);
          for (const ms of [0, 400]) {
            run(ms);
            for (const t of frame().texts) expect(t.px, `${id}: ${t.text}`).toBeGreaterThanOrEqual(TYPE.min);
          }
          outside();
        }
      }
      vi.unstubAllGlobals();
    }
  });
});
