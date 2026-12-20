import { afterEach, describe, expect, it, vi } from "vitest";
import { buildMenuLayout } from "../src/scenes/MenuScene.js";
import { LockerScene, PAINT_RING, buildLockerLayout, itemsOf } from "../src/scenes/LockerScene.js";
import { buildResultLayout } from "../src/scenes/GameOverScene.js";
import { createProgress, loadProgress, saveProgress } from "../src/config/progress.js";
import { PALETTES } from "../src/hero/cosmetics.js";
import { CREATURES } from "../src/hero/lantern/creatures.js";
import { RULES, UI_COLORS, deltaE2000, relLumHex } from "../src/hero/lantern/rules.js";
import { ROSTER } from "../src/hero/roster.js";
import { COLORS, DESIGN_BOX, HIT, SPACE } from "../src/theme/tokens.js";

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
  it("keeps both buttons to the touch rules", () => {
    const b = buildResultLayout(false);
    checkTargets([["primary", b.primary], ["secondary", b.secondary]]);
    expect(b.primary.height).toBeGreaterThanOrEqual(60);
  });
});
