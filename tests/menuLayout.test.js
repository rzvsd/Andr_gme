import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { MenuScene, buildMenuLayout } from "../src/scenes/MenuScene.js";
import { WorkshopScene, buildWorkshopLayout, itemsOf, rigFor } from "../src/scenes/WorkshopScene.js";
import { HallScene, buildHallLayout, hallHeroes } from "../src/scenes/HallScene.js";
import { DuelScene, buildDuelLayout } from "../src/scenes/DuelScene.js";
import { BOOK_TABS, LanternBookScene, buildBookLayout } from "../src/scenes/LanternBookScene.js";
import { CARD_START_MS, GameOverScene, buildResultLayout, cardMoment, cardTimes, nextCardLine } from "../src/scenes/GameOverScene.js";
import { LevelsScene, buildLevelsLayout, nodeAt } from "../src/scenes/LevelsScene.js";
import { createProgress, loadProgress, recordMatch, saveProgress } from "../src/config/progress.js";
import { CHAPTER, KINDS, levelFor } from "../src/config/levels.js";
import { POWERS, UPGRADES } from "../src/config/powers.js";
import { ISLAND, STOPS } from "../src/ui/islandWorld.js";
import { FAMILY } from "../src/hero/dots/family/index.js";
import { loadMesh, readyMesh } from "../src/hero/dots/load.js";
import { bendPoint, createDotMotion } from "../src/hero/dots/motion.js";
import { SIZES, THINGS } from "../src/hero/dots/things.js";
import { COLOURS, EMPTY_WORLD, addThing, encodeWorld, firstWorld, sizeThing } from "../src/hero/dots/world.js";
import { EV, createRigState } from "../src/hero/lantern/rigState.js";
import { RULES, deltaE2000, relLumHex } from "../src/hero/lantern/rules.js";
import { ROSTER } from "../src/hero/roster.js";
import { CARD_COLORS, COLORS, DESIGN_BOX, GRID, HIT, SPACE, TINTS, TYPE, colX } from "../src/theme/tokens.js";
import { CARDS, CARD_PROPS, cardDef, cardsEarned } from "../src/hero/lantern/cards.js";
import { HERO_RIG_HEIGHT_UNITS, STILL_BOX, getHeroDef, heroLayer, heroLookId } from "../src/scenes/versus/versusHeroLayer.js";
import {
  DETAIL_CARD_W, FACE_W, GLOW_LIGHT, GRID_CARD_W, StillCache, cardPath, cardRect, cardRig, cardStills, drawCard, isCardLit, stillKey,
} from "../src/ui/lanternCard.js";
import { PROPS, buildProp } from "../src/ui/cardProps.js";
import { readFileSync } from "node:fs";
import * as THREE from "three";

// The baked meshes, from the disk in place of the network.
beforeAll(async () => {
  vi.stubGlobal("fetch", async (url) => {
    const file = readFileSync(new URL(`../src/hero/dots/baked/${String(url).split("/").at(-1)}`, import.meta.url));
    return { ok: true, arrayBuffer: async () => file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) };
  });
  await Promise.all(FAMILY.map((m) => loadMesh(m.id, "small")));
  vi.unstubAllGlobals();
});
const fullWorld = THINGS.reduce((world, t) => sizeThing(addThing(world, t.id), t.id, SIZES.length), EMPTY_WORLD);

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
  return [["settings", b.settings.touch], ["stage", b.stage], ["today", b.today], ...b.doors.map((d) => [d.id, d.rect]), ["daily", b.daily], ["duel", b.duel], ["play", b.play]];
}

describe("home layout (harness/design/hero-hall.md)", () => {
  const b = buildMenuLayout();

  it("has one door for each place, side by side and equally large", () => {
    expect(b.doors.map((d) => d.id)).toEqual(["hall", "workshop", "levels"]);
    for (const { id, rect } of b.doors) {
      expect(rect.y, id).toBe(b.doors[0].rect.y);
      expect(rect.width, id).toBeCloseTo(144, 5);
      expect(rect.height, id).toBeGreaterThanOrEqual(128); // a picture, not a button
    }
    expectRect("settings touch", b.settings.touch, R(660, 20, 180, 56));
    expectRect("stage", b.stage, R(48, 96, 316, 288));
  });

  it("keeps the touch rules: 56 x 56, 10 apart, inside x 48..840 and y 20..384 (principle 6)", () => {
    const rects = homeTouch(b);
    for (const [name, r] of rects) {
      expect(Math.min(r.width, r.height), `${name} size`).toBeGreaterThanOrEqual(HIT.touch);
      expect(r.x, `${name} left`).toBeGreaterThanOrEqual(GRID.left);
      expect(r.x + r.width, `${name} right`).toBeLessThanOrEqual(GRID.right + 0.01);
      expect(r.y, `${name} top`).toBeGreaterThanOrEqual(GRID.bandTop);
      expect(r.y + r.height, `${name} bottom`).toBeLessThanOrEqual(GRID.bottom);
    }
    for (let i = 0; i < rects.length; i += 1) {
      for (let j = i + 1; j < rects.length; j += 1) {
        expect(gap(rects[i][1], rects[j][1]), `${rects[i][0]} vs ${rects[j][0]}`).toBeGreaterThanOrEqual(HIT.touchGap - 0.01);
      }
    }
    expect(gap(b.roadBox, b.today)).toBeGreaterThanOrEqual(HIT.touchGap - 0.01);
    expect(b.play.height).toBeGreaterThanOrEqual(HIT.hero);
    const inside = (outer, inner) => inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;
    expect(inside(b.stage, b.plate)).toBe(true);
    expect(inside(b.settings.touch, b.settings.visual)).toBe(true);
  });

  it("keeps every hero between the band and the feet, with a bare planet and with every toy at its largest", () => {
    const f = b.fighter;
    const rigOf = (def) => rigFor(def, f.feetY);
    for (const member of FAMILY) {
      const bare = rigOf(getHeroDef(heroLookId(member.id, EMPTY_WORLD)));
      const unit = bare / HERO_RIG_HEIGHT_UNITS; // design px per rig unit, as the kit maps it
      const top = Math.max(...menuPoints(member, 480, (t) => t % 12 === 0).map(([, y]) => y)); // 8 seconds: the moves of the menu
      expect(f.feetY - top * unit, `${member.id} moving`).toBeGreaterThanOrEqual(GRID.bandBottom - 20); // a hop may go into the band, not up to the words
      const def = getHeroDef(heroLookId(member.id, fullWorld));
      const rig = rigOf(def);
      expect(rig, `${member.id} with toys`).toBeLessThanOrEqual(bare);
      expect(rig, `${member.id} with toys`).toBeGreaterThanOrEqual(120); // still a hero, not a dot on a big stage
      expect(f.feetY - def.top * (rig / HERO_RIG_HEIGHT_UNITS), `${member.id} with toys`).toBeGreaterThanOrEqual(GRID.bandBottom - 0.01);
    }
  });
});

// A screen without a browser: `words()` draws one frame and gives every text on it with its colour, `texts()` the text
// only. `tap` takes a point of the design box through the real pointer path. `went` lists the scenes it asked for.
function openScreen(scene, { state = {}, payload, width = 891, height = 411 } = {}) {
  const store = new Map();
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal("localStorage", { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) });
  saveProgress({ ...createProgress(), ...state });
  const went = [];
  const sounds = [];
  const game = { viewWidth: width, viewHeight: height, switchScene: (name, p) => { went.push([name, p]); return true; }, eventBus: { emit: (_n, e) => { if (e?.name) sounds.push(e.name); }, on: () => () => {} } };
  const gradient = { addColorStop() {} };
  const sprite = new Proxy({}, { get: (_o, k) => (/Gradient$/.test(String(k)) ? () => gradient : () => {}) });
  vi.stubGlobal("document", { getElementById: () => null, createElement: () => ({ getContext: () => sprite }), addEventListener() {}, removeEventListener() {} });
  const s = scene;
  s.onEnter(game, { payload });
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
  const point = (x, y, id = 1) => ({ id, x: s.transform.offsetX + x * s.transform.scale, y: s.transform.offsetY + y * s.transform.scale });
  const tap = (id) => {
    const c = s.controls.find((k) => k.id === id);
    const r = c.touch ?? c.rect;
    const pointer = point(r.x + r.width / 2, r.y + r.height / 2);
    s.handlePointerDown(pointer, game);
    s.handlePointerUp(pointer, game);
    if (s.pending) s.firePending(game);
  };
  return { s, words, texts, tap, went, sounds, game, point };
}
const openWorkshop = (options) => openScreen(new WorkshopScene(), options);

describe("home", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("goes through each door to its own place, and to the hall from the hero", () => {
    const { tap, went, texts } = openScreen(new MenuScene(), { state: { tutorialDone: true, coins: 35 } });
    expect(texts()).toEqual(expect.arrayContaining(["HERO HALL", "2 / 8 HEROES", "WORKSHOP", "LEVEL MAP", "LEVEL 1", "35", "DOT", POWERS.dot.name]));
    for (const id of ["door:hall", "door:workshop", "door:levels", "duel", "stage", "settings"]) tap(id);
    expect(went).toEqual([["hall", undefined], ["workshop", undefined], ["levels", undefined], ["duel", undefined], ["hall", { hero: "dot" }], ["settings", expect.anything()]].map(([n, p]) => (n === "settings" ? [n, went.at(-1)[1]] : [n, p])));
  });

  it("starts the next level with PLAY, also after a free duel", () => {
    const { tap, went } = openScreen(new MenuScene(), { state: { tutorialDone: true, playMode: "duel", levels: "22" } });
    tap("play");
    expect(went).toEqual([["versus", { level: 3 }]]);
    expect(loadProgress().playMode).toBe("levels");
  });

  it("marks a door behind which something new waits", () => {
    const news = (state) => {
      const { s } = openScreen(new MenuScene(), { state: { tutorialDone: true, ...state } });
      return [s.doors.hall.news, s.doors.workshop.news];
    };
    expect(news({})).toEqual(["", ""]);
    expect(news({ levels: "333" })[0]).toBe("NEW"); // Zip
    expect(news({ levels: "333", seen: ["hero:zip"] })[0]).toBe("");
    expect(news({ coins: 1000 })).toEqual(["", "READY"]);
    expect(news({ unlocked: ["thing:moon"] })[1]).toBe("NEW");
  });

  it("lists the goals of the day after a tap on TODAY", () => {
    const { tap, texts } = openScreen(new MenuScene(), { state: { tutorialDone: true } });
    tap("today");
    expect(texts().filter((t) => /^(Done|\d+ of \d+) · /.test(t))).toHaveLength(3);
  });
});

describe("hero hall", () => {
  afterEach(() => vi.unstubAllGlobals());
  const count = hallHeroes().length;

  it.each(Array.from({ length: 8 }, (_, i) => i))("keeps the touch rules with pod %i in front, and every pod on the screen", (i) => {
    const b = buildHallLayout(i, count);
    checkTargets([["back", b.back], ["book", b.book], ["side", b.side], ["play", b.play]]);
    b.pods.forEach((r, k) => {
      expect(Math.min(r.width, r.height), `pod ${k}`).toBeGreaterThanOrEqual(HIT.touch);
      expect(r.x, `pod ${k}`).toBeGreaterThanOrEqual(SPACE.noTapX);
      expect(r.x + r.width, `pod ${k}`).toBeLessThanOrEqual(DESIGN_BOX.width - SPACE.noTapX);
      expect(r.y, `pod ${k}`).toBeGreaterThanOrEqual(b.back.y + b.back.height);
      expect(r.y + r.height, `pod ${k}`).toBeLessThanOrEqual(b.strip.y);
      if (k) expect(r.x - (b.pods[k - 1].x + b.pods[k - 1].width)).toBeGreaterThanOrEqual(6);
    });
    const [front, ...rest] = [b.pods[i], ...b.pods.filter((_, k) => k !== i)];
    for (const r of rest) expect(area(front)).toBeGreaterThan(2 * area(r));
  });

  it("shows all eight heroes in the order in which levels open them, each with its superpower and its level", () => {
    const { s, texts, tap } = openScreen(new HallScene());
    expect(s.heroes).toEqual(["dot", "clunk", "zip", "hoop", "nap", "nova", "ray", "gulp"]);
    expect(texts()).toEqual(expect.arrayContaining(["2 / 8", "DOT", "CLUNK", "LEVEL 3", "LEVEL 6", "LEVEL 10", "LEVEL 15", "LEVEL 20", "LEVEL 30"]));
    for (const id of s.heroes) {
      tap(`pod:${id}`);
      const all = texts();
      expect(all, id).toContain(POWERS[id].name);
      expect(all, id).toContain(POWERS[id].line);
      expect(all.join(), id).not.toMatch(/undefined|NaN/);
    }
  });

  it("keeps a locked hero out of the match: it says which level opens it, and PLAY starts the next level", () => {
    const { s, texts, tap, went, sounds } = openScreen(new HallScene(), { state: { levels: "2222222", tutorialDone: true, playMode: "duel" } });
    tap("pod:gulp");
    expect(sounds).toEqual(["pod_locked"]);
    expect(loadProgress().equipped.hero).toBe("dot");
    expect(texts()).toEqual(expect.arrayContaining(["BEAT LEVEL 30", "7 / 30"]));
    expect(s.controls.some((c) => c.id === "upgrade")).toBe(false);
    tap("play");
    expect(went).toEqual([["versus", { level: 8 }]]);
  });

  it("puts an open hero in use when its pod comes forward, and goes on to its upgrades", () => {
    const { tap, went, sounds } = openScreen(new HallScene());
    tap("pod:clunk");
    expect(sounds).toEqual(["pod_open"]);
    expect(loadProgress().equipped.hero).toBe("clunk");
    tap("upgrade");
    tap("book");
    tap("back");
    expect(went).toEqual([["workshop", { tab: "upgrades" }], ["book", { back: { scene: "hall", payload: { hero: "clunk" } } }], ["menu", undefined]]);
  });

  it("opens at a hero that is new, and marks it as seen when the player leaves", () => {
    const { s, texts } = openScreen(new HallScene(), { state: { levels: "333" } });
    expect(s.hero).toBe("zip");
    expect(texts()).toContain("NEW");
    expect(loadProgress().equipped.hero).toBe("dot"); // only shown: a tap, UPGRADE or PLAY puts it in use
    s.onExit();
    expect(loadProgress().seen).toContain("hero:zip");
    expect(loadProgress().seen).not.toContain("hero:gulp");
    s.onEnter(s.game ?? { viewWidth: 891, viewHeight: 411 }, { payload: { hero: "nova" } });
    expect(s.hero).toBe("nova");
    expect(texts()).not.toContain("NEW");
  });

  it("walks along the pods with a swipe, taps nothing then, and stops at both ends", () => {
    const { s, point } = openScreen(new HallScene());
    const swipe = (from, to) => { s.handlePointerDown(point(from, 200)); s.handlePointerMove(point(to, 200)); s.handlePointerUp(point(to, 200)); };
    swipe(600, 440);
    expect(s.hero).toBe("zip");
    swipe(800, 60);
    expect(s.hero).toBe("gulp");
    swipe(60, 860);
    expect(s.hero).toBe("dot");
    expect(loadProgress().equipped.hero).toBe("dot");
  });
});

describe("free duel", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("keeps the touch rules and plays on the map that was picked, not on a locked one", () => {
    const b = buildDuelLayout();
    checkTargets([["back", b.back], ["play", b.play], ...b.maps.map((m) => [m.id, m.rect])]);
    const { tap, went, texts } = openScreen(new DuelScene(), { state: { tutorialDone: true, unlocked: ["map:warehouse"], stars: 27, botRank: 2 } });
    tap("map:spire");
    tap("map:warehouse");
    expect(texts().join()).not.toMatch(/undefined|NaN|\?/);
    tap("play");
    expect(went).toEqual([["versus", { daily: false, map: "warehouse", botRank: 2 }]]);
    expect(loadProgress()).toMatchObject({ playMode: "duel", equipped: { map: "warehouse" } });
  });
});

describe("workshop layout", () => {
  it.each(["upgrades", "thing", "palette", "design"])("keeps the %s tab to the touch rules", (kind) => {
    const b = buildWorkshopLayout(kind);
    const line = kind === "thing" ? [["small", b.small], ["big", b.big], ["off", b.off]] : kind === "upgrades" ? [] : [["glow", b.glow]];
    checkTargets([["back", b.back], ["heroes", b.heroes], ["prev", b.prev], ["next", b.next], ["play", b.play], ...line, ...b.tabs.map((t) => [t.id, t.rect]), ...b.items.map((t) => [t.id, t.rect])]);
  });
});

const contrast = (a, b) => {
  const [hi, lo] = [relLumHex(a), relLumHex(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
// A see-through white token over the screen colour, as a hex.
const onBg = (rgba) => {
  const alpha = Number(rgba.match(/([\d.]+)\)$/)[1]);
  return `#${[1, 3, 5].map((i) => Math.round(255 * alpha + parseInt(COLORS.bg.slice(i, i + 2), 16) * (1 - alpha)).toString(16).padStart(2, "0")).join("")}`;
};

describe("workshop", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("sells the next step of an upgrade for coins, for the hero on the turntable only", () => {
    const { s, texts, tap, sounds } = openWorkshop({ state: { coins: 1000 } });
    const first = UPGRADES.map((u) => u.prices[0]);
    expect(texts()).toEqual(expect.arrayContaining(["POWER", "CHARGE", "HEARTS", "SPEED", "1000", ...first.map(String)]));
    tap("item:power");
    expect(loadProgress()).toMatchObject({ coins: 1000 - first[0], upgrades: { dot: { power: 1, charge: 0, hearts: 0, speed: 0 } } });
    expect(sounds).toEqual(["upgrade"]);
    for (let i = 0; i < 5; i += 1) tap("item:hearts"); // one step only
    expect(loadProgress().upgrades.dot.hearts).toBe(1);
    expect(texts()).toContain("FULL");
    tap("next");
    expect(s.hero).toBe("clunk");
    expect(texts()).toContain(POWERS.clunk.name);
    expect(loadProgress().upgrades.clunk?.power ?? 0).toBe(0);
    expect(texts().join()).not.toMatch(/undefined|NaN/);
  });

  it("sells nothing without the coins, and says how many are missing", () => {
    const { texts, tap, sounds } = openWorkshop({ state: { coins: 1 } });
    tap("item:speed");
    expect(loadProgress()).toMatchObject({ coins: 1 });
    expect(loadProgress().upgrades.dot?.speed ?? 0).toBe(0);
    expect(sounds).toEqual(["pod_locked"]);
    expect(texts().join()).toMatch(new RegExp(String(UPGRADES.find((u) => u.id === "speed").prices[0] - 1)));
  });

  it("turns through the open heroes only, round and round", () => {
    const { s, tap } = openWorkshop({ state: { levels: "333" } });
    const seen = [];
    for (let i = 0; i < 4; i += 1) { seen.push(s.hero); tap("next"); }
    expect(seen).toEqual(["dot", "clunk", "zip", "dot"]);
    tap("prev");
    tap("prev");
    expect(s.hero).toBe("zip");
  });

  it("shows the rule of a locked toy, colour and design", () => {
    const { texts, tap } = openWorkshop({ state: { stars: 5 } });
    tap("tab:palette");
    tap("item:mint");
    expect(texts()).toEqual(expect.arrayContaining(["REACH 9 STARS", "5 / 9"]));
    tap("tab:design");
    tap("item:1");
    expect(texts()).toEqual(expect.arrayContaining(["BEAT LEVEL 10", "0 / 10"]));
    expect(texts().join()).not.toMatch(/undefined|\?|NaN/);
  });

  it("keeps the name of a locked item readable on a normal and on a tapped tile", () => {
    const { words, tap } = openWorkshop();
    for (const [tab, id, name] of [["thing", "rocket", "ROCKET"], ["palette", "coral", "LAVA"], ["design", 3, "SWIRL"]]) {
      tap(`tab:${tab}`);
      for (const fill of [COLORS.surface, COLORS.surface2]) {
        const colors = words().filter((w) => w.text === name).map((w) => w.color);
        expect(colors.length).toBeGreaterThan(0);
        for (const color of colors) expect(contrast(color, onBg(fill)), `${name} on ${fill}`).toBeGreaterThanOrEqual(4.5);
        tap(`item:${id}`);
      }
    }
  });

  it("starts a match with PLAY as the hero in use, and goes to the hall", () => {
    const { s, texts, tap, went } = openWorkshop({ state: { equipped: { hero: "clunk" } } });
    expect(texts()).toEqual(expect.arrayContaining(["PLAY", "AS CLUNK"]));
    for (const id of ["play", "heroes", "back"]) tap(id);
    expect(went).toEqual([["versus", { level: 1 }], ["hall", undefined], ["menu", undefined]]);
    saveProgress({ ...loadProgress(), playMode: "duel" });
    s.progress = loadProgress();
    tap("play");
    expect(went.at(-1)).toEqual(["versus", { daily: false, map: "tower", botRank: 0 }]);
  });

  it("drops the preview when the tab changes, opens at the tab it is given, and marks what it showed as seen", () => {
    const { s, tap, game } = openWorkshop({ state: { unlocked: ["thing:moon", "palette:mint"] } });
    tap("tab:thing");
    tap("item:rocket");
    expect(s.preview).toBe("rocket");
    tap("tab:palette");
    expect(s.preview).toBe(null);
    s.onExit();
    expect(loadProgress().seen).toEqual(expect.arrayContaining(["thing:moon", "palette:mint"]));
    expect(loadProgress().seen.join()).not.toMatch(/hero:/); // the hall does that
    s.onEnter(game, { payload: { tab: "design" } });
    expect(s.tab).toBe("design");
    s.onEnter(game, { payload: { tab: "nope" } });
    expect(s.tab).toBe("upgrades");
  });

  it("puts a toy, a colour and a design on any hero, each hero its own", () => {
    const { s, tap } = openWorkshop({ state: { wins: 1, stars: 60, levels: "3".repeat(10), unlocked: ["thing:moon", "palette:mint", "design:1"] } });
    for (const id of ["dot", "clunk", "zip", "hoop"]) {
      expect(s.hero).toBe(id);
      for (const step of ["tab:thing", "item:moon", "tab:palette", "item:mint", "tab:design", "item:1"]) tap(step);
      expect(s.look()).toBe(heroLookId(id, { ...addThing(firstWorld(id), "moon"), colour: "mint", design: 1 }));
      if (id === "dot") for (const step of ["tab:palette", "item:default"]) tap(step);
      tap("next");
    }
    expect(loadProgress().worlds.dot).not.toBe(loadProgress().worlds.clunk); // each planet keeps its own
  });

  it("grows a toy, makes it smaller and takes it off, and says what gives more growth when it is used up", () => {
    const { s, texts, tap } = openWorkshop({ state: { equipped: { hero: "clunk", map: "tower" } } });
    const size = () => s.world.things.map((t) => [t.id, t.size]);
    tap("tab:thing");
    tap("item:tree");
    expect([size(), texts().includes("GROWN 0 / 2")]).toEqual([[["tree", 1]], true]);
    tap("big");
    tap("big");
    expect(size()).toEqual([["tree", 3]]);
    tap("item:house");
    tap("big"); // nothing left
    expect(size()).toEqual([["tree", 3], ["house", 1]]);
    expect(texts()).toEqual(expect.arrayContaining(["GROWN 2 / 2", "LEVEL 10: 1 MORE"]));
    tap("item:tree"); // chosen again
    tap("small");
    expect([size(), texts().includes("GROWN 1 / 2")]).toEqual([[["tree", 2], ["house", 1]], true]);
    tap("off");
    expect(size()).toEqual([["house", 1]]);
    expect(loadProgress().worlds.clunk).toBe(s.progress.worlds.clunk);
  });

  it("turns the hero with a finger, and moves a toy to another place when the finger starts on it", () => {
    const { s, tap, point } = openWorkshop();
    s.update(1 / 60);
    const drag = (from, to) => { s.handlePointerDown(point(...from, 7)); s.handlePointerMove(point(...to, 7)); s.handlePointerUp(point(...to, 7), null); };
    drag([90, 260], [170, 260]);
    expect(s.turn).toBeGreaterThan(0.5);
    for (let i = 0; i < 120; i += 1) s.update(1 / 60);
    expect(s.turn).toBe(0); // on UPGRADES it turns back to the player
    tap("tab:thing");
    const house = () => s.world.things.find((t) => t.id === "house");
    const before = house();
    const unit = s.rig / HERO_RIG_HEIGHT_UNITS;
    let hit = null; // a point on the house: it stands near the top of Dot
    for (let y = 84; y < 260 && !hit; y += 6) for (let x = 90; x < 290 && !hit; x += 6) {
      s.handlePointerDown(point(x, y, 7));
      if (s.drag?.toy === "house") hit = [x, y];
      s.handlePointerCancel(point(x, y, 7));
    }
    expect(hit).not.toBe(null);
    drag(hit, [hit[0] - unit * 0.5, hit[1] + unit * 0.2]);
    expect(house()).not.toEqual(before);
    expect(loadProgress().worlds.dot).toBe(s.progress.worlds.dot);
  });
});

describe("planet colours", () => {
  it("keeps the ground of the colours apart from each other, and the land apart from its ground", () => {
    const own = Object.entries(COLOURS).filter(([, c]) => c.pal);
    for (const [i, [a, A]] of own.entries()) {
      expect(deltaE2000(A.pal[0], A.pal[1]), `${a} land`).toBeGreaterThanOrEqual(12);
      for (const [b, B] of own.slice(i + 1)) expect(deltaE2000(A.pal[0], B.pal[0]), `${a} vs ${b}`).toBeGreaterThanOrEqual(12);
    }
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
  const r = recordMatch(loadProgress(), { won: true, playerScore: 3, botScore: 1, rounds: [true, false, true, true], botHero: "hoop", ...match }, "2026-12-20");
  if (summary.cards) { // the save has the cards the summary names, like a real one
    r.state.cards = [...new Set([...r.state.cards, ...summary.cards])];
    r.state.unlocked.push(...summary.cards.filter((id) => id.startsWith("creature.")).map((id) => id.replace("creature", "hero").replace(".", ":")));
  }
  full.on = refuse;
  saveProgress(r.state);
  const went = [];
  const game = { viewWidth: width, viewHeight: height, dpr: 2, switchScene: (name, payload) => (["menu", "versus", ...scenes].includes(name) ? (went.push([name, payload]), true) : false) };
  const s = new GameOverScene();
  s.onEnter(game, { payload: { progress: { ...r.summary, ...summary }, map: "tower", botRank: 0, stats: { p1Kills: 3, p2Kills: 1 }, playerLook: "dot", daily: Boolean(match.daily), ...(seen && { seen }) } });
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
    return { s, went, game, at, press, settle: () => { for (let i = 0; i < 240; i += 1) s.update(1 / 60); } };
  }
  const levelsIn = (s) => s.controls.filter((c) => c.id.startsWith("level:")).map((c) => Number(c.id.slice(6)));

  it.each([0, 5, 99, 9999])("keeps the touch rules after %i levels, and shows the ten levels of one island", (beaten) => {
    const { s } = openLevels(beaten);
    const b = buildLevelsLayout();
    const buttons = [["back", b.back], ["prev", b.pager.prev], ["next", b.pager.next], ["now", b.now], ["play", b.play]];
    const nodes = s.controls.filter((c) => c.id.startsWith("level:")).map((c) => [c.id, c.rect]);
    expect(nodes).toHaveLength(CHAPTER);
    checkTargets([...buttons, ...nodes]);
    expect(levelsIn(s)).toContain(beaten + 1); // it opens at the next level
    for (const [name, r] of nodes) { // on the island, left of the ticket
      expect(r.x, name).toBeGreaterThanOrEqual(ISLAND.x);
      expect(r.x + r.width, name).toBeLessThan(b.ticket.x);
    }
    expect(STOPS).toHaveLength(CHAPTER);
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

  it("sails to the next island with a swipe or an arrow, taps nothing then, and stops at both ends", () => {
    const { s, at, press, settle } = openLevels(30);
    const drag = (from, to) => {
      s.handlePointerDown(at(from, 150));
      s.handlePointerMove(at((from + to) / 2, 150));
      s.handlePointerMove(at(to, 150));
      s.handlePointerUp(at(to, 150), s.game);
      settle();
    };
    expect([s.picked, s.at]).toEqual([31, 3]);
    drag(200, 420);
    expect([s.at, s.picked, levelsIn(s)[0]]).toEqual([2, 21, 21]);
    drag(300, 260); // too short: the island comes back
    expect([s.at, s.picked]).toEqual([2, 21]);
    press("next");
    settle();
    expect([s.at, s.picked]).toEqual([3, 31]); // back on the island of the next level: that level
    for (let i = 0; i < 6; i += 1) drag(60, 560);
    expect([s.at, levelsIn(s)[0]]).toEqual([0, 1]);
    s.pick(1e9);
    settle();
    expect([s.picked, s.at]).toEqual([131, 13]); // a hundred levels ahead can be seen
    drag(560, 60);
    expect(s.at).toBe(13);
  });

  it("walks the hero on to the next stop after a win, and stands still when nothing changed", () => {
    const { s, game } = openLevels(4);
    const spot = (n) => { const { x, y } = nodeAt(n, 0); return { x, y: y - 9 }; };
    expect(s.heroSpot(performance.now())).toEqual(spot(5));
    s.onExit();
    saveProgress({ ...loadProgress(), levels: "22223" });
    s.onEnter(game, {});
    expect(s.heroSpot(s.walk).x).toBeCloseTo(spot(5).x, 3);
    const half = s.heroSpot(s.walk + 750);
    expect(half.x).toBeGreaterThan(spot(5).x);
    expect(half.x).toBeLessThan(spot(6).x);
    expect(s.heroSpot(s.walk + 5000)).toEqual(spot(6));
    s.onExit();
    s.onEnter(game, {});
    expect(s.walk).toBe(null);
  });

  it("puts the hero that a level opens next to its stop, until it is open", () => {
    const shown = (state) => {
      const { s, texts } = openScreen(new LevelsScene(), { state });
      const gifts = [];
      s.drawGift = (_c, n) => gifts.push(n);
      const words = texts();
      expect(words.join()).not.toMatch(/undefined|NaN/);
      return gifts;
    };
    expect(shown({})).toEqual([3, 6, 10]);
    expect(shown({ levels: "3333" })).toEqual([6, 10]);
    expect(shown({ levels: "3".repeat(10) })).toEqual([15, 20]);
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
    expect(texts()).toEqual(expect.arrayContaining(["+50", "NEW POWER:", POWERS.zip.name, "MAP"])); // level 3 opens Zip; 30 coins and two flames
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

const NEW_HERO = { summary: { cards: ["creature.zip"] } }; // a match that opened Zip

describe("result card moment", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    cardStills.clear();
  });
  // The first win ever gives Zip, FIRST WIN and SCOUT.
  const FOUR = ["creature.zip", "moment.firstWin", "moment.rank2", "road.firstSteps"];

  it("follows the timeline: slide 250, light 300, turn 300, settle 150, step 500, win 500", () => {
    expect([cardTimes(null, false), cardTimes("zip", false)]).toEqual([{ shown: 1000, end: 1000 }, { shown: 1000, end: 2000 }]);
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
    expect([cardTimes("zip", true), cardTimes(null, true)]).toEqual([{ shown: 400, end: 400 }, { shown: 400, end: 400 }]);
    for (const ms of [0, 100, 200, 399, 400, 2000]) expect(cardMoment(ms, true)).toEqual({ alpha: Math.min(1, ms / 400), slide: 0, light: 1, turn: 1, lift: 0, step: 1 });
    const { actors, run, words } = openResult({ reduce: true, ...NEW_HERO });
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

  it("takes the new hero out of the card, then onto the stage, where it wins; a tap on the card goes to the end", () => {
    const { s, actors, run, texts, tap, went } = openResult(NEW_HERO);
    texts();
    expect(actors[1]).toMatchObject({ slot: "result-guest", heroId: heroLookId("zip", EMPTY_WORLD), x: -400, dim: 0 }); // its rig is made out of the view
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

  it("has no guest and no PLAY IT for a card that is not a hero, also not for the night lights", () => {
    for (const id of ["moment.firstWin", "moment.glowup.zip"]) {
      const { actors, run, texts, s } = openResult({ summary: { cards: [id] } });
      run(3000);
      expect(texts()).not.toContain("PLAY IT");
      expect([actors.length, s.times.end, s.controls.some((c) => c.id === "play")]).toEqual([1, 1000, false]);
    }
  });

  it("equips the new hero for the rematch with PLAY IT", () => {
    const { run, tap, texts, went } = openResult(NEW_HERO);
    run(1000);
    tap("play"); // not there yet
    expect(loadProgress().equipped.hero).toBe("dot");
    run(1000);
    tap("play");
    expect(loadProgress().equipped.hero).toBe("zip");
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
    const kept = openResult({ state: { stars: 3 }, ...NEW_HERO });
    kept.run(3000);
    expect(kept.texts()).not.toContain("NOT SAVED ON THIS PHONE");
    expect(kept.texts()).toContain("NEW TOY: MOON"); // the card has the place of the road panel
    kept.full.on = true; // now the phone refuses PLAY IT only
    kept.tap("play");
    expect(kept.texts()).toEqual(expect.arrayContaining(["NOT SAVED ON THIS PHONE", "PLAY IT"]));
    expect(kept.s.cards.length).toBeGreaterThan(0);
  });

  it("keeps the unlock panel when an item comes without a card", () => {
    const { run, texts } = openResult({ state: { stars: 3, wins: 1, bestRank: 5, cards: cardsEarned({ ...createProgress(), wins: 1, bestRank: 5 }) } });
    run(3000);
    expect(texts()).toEqual(expect.arrayContaining(["STAR ROAD", "NEW TOY", "MOON"]));
  });

  it("opens the book from a small card, and without a book puts that card in the big place", () => {
    const { s, run, tap, went, texts } = openResult({ summary: { cards: FOUR } });
    run(2500);
    tap("face:1");
    expect(s.cards.map((c) => c.id)).toEqual(["moment.rank2", "moment.firstWin", "creature.zip", "road.firstSteps"]);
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
    expect(back.texts()).toEqual(expect.arrayContaining(["PLAY IT", "ZIP"]));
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
    const { run, actors, texts } = openResult({ match: { won: false }, summary: { cards: ["creature.zip", "road.depot"] } });
    run(CARD_START_MS + 2000);
    texts();
    expect(actors.map((a) => [a.dim, a.win])).toEqual([[0.45, false], [0.45, false]]);
    vi.restoreAllMocks();
    const depot = openResult({ state: { stars: 13, unlocked: ["thing:moon", "palette:mint"], cards: ["road.firstSteps"] }, summary: { cards: ["road.depot"] } });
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
    expect(nextCardLine(own({ wins: 9, stars: 39 }))).toBe("WIN 1 MORE DUEL: 10 WINS"); // the Star Road panel has Hoop and its stars
    expect(nextCardLine(own({ wins: 1, heroWins: { dot: 9 } }))).toBe("WIN 1 MORE DUEL WITH DOT: NIGHT LIGHTS");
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
  stars: 300, wins: 120, levels: "3".repeat(40), flawless: 2, dailyPlays: 40, dailyWins: 9, goalsDone: 60, bestRank: 5,
  heroWins: { hoop: 1, dot: 1234, clunk: 12, zip: 3 }, eggs: ["tower.mug", "tower.chair", "depot.forklift", "depot.chicken", "spire.cuckoo", "spire.clock"],
};
FULL.cards = cardsEarned({ ...createProgress(), ...FULL });
FULL.cardDates = Object.fromEntries(FULL.cards.map((id) => [id, "2026-12-12"]));
// Every point that is drawn of a prop, as [x, y, rim].
function propPoints(root, out = []) {
  const v = new THREE.Vector3();
  root.updateMatrixWorld(true);
  root.traverseVisible((m) => {
    if (!m.isMesh) return;
    const at = m.geometry.attributes.position;
    for (let j = 0; j < at.count; j += 1) {
      v.fromBufferAttribute(at, j).applyMatrix4(m.matrixWorld);
      out.push([v.x, v.y, 0]);
    }
  });
  return out;
}
// Points of the body of a hero in the menu, at the ticks `want` picks; ev: what happens at the first tick. Every fourth
// point of the small mesh, bent as the shader bends it.
function menuPoints(member, ticks, want, ev = 0) {
  const motion = createDotMotion(member, { menu: true });
  motion.setWorld(EMPTY_WORLD);
  const state = createRigState();
  const mesh = readyMesh(member.id, "small");
  const out = [];
  const rig = { state: { glowUp: false }, pose(pose, yaw) {
    for (let i = 0; i < mesh.pos.length / 3; i += 4) {
      const at = mesh.pos.subarray(i * 3, i * 3 + 3);
      const bone = mesh.bone[i * 4];
      const [x, y] = bendPoint(member, pose, at, Math.max(0, bone), yaw, bone < 0 ? 0 : mesh.bone[i * 4 + 1]);
      out.push([x * member.size, y * member.size, RULES.rimPx]);
    }
  } };
  for (let t = 1; t <= ticks; t += 1) {
    state.ev = t === 1 ? ev : 0;
    motion.step(state, 1 / 60);
    if (want(t)) motion.apply(rig, 1);
  }
  return out;
}
const winPoints = (member, ticks) => menuPoints(member, Math.max(...ticks), (t) => ticks.includes(t), EV.win);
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
const HINTED = { met: ["nap", "zip", "hoop"], mapMatches: { tower: 15, warehouse: 15, spire: 15 }, stars: 5, wins: 0, levels: "22" };

describe("star card", () => {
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
    expect(paint("creature.dot", {}, { width: FACE_W - 1 }).texts).toEqual([]);
  });

  it("shows the name and the kind on the front, the bio, wins and date on the detail side", () => {
    expect(paint("creature.dot", FULL).words).toEqual(["DOT", "PLANET"]);
    expect(paint("creature.dot", FULL, { turn: 1 }).words).toEqual([
      "DOT", "PLANET", "LIKES: new neighbours", "HIDES FROM: vacuum cleaners", "HABIT: counts its trees twice", "GLOW · 1234 WINS · 12 DEC",
    ]);
    expect(paint("creature.hoop", FULL, { turn: 1 }).words.at(-1)).toBe("1 WIN · 12 DEC");
    expect(paint("creature.clunk", {}, { turn: 1 }).words.at(-1)).toBe("0 WINS"); // a card from the start has no date
    expect(paint("moment.wins10", FULL, { turn: 1 }).words).toEqual(["10 WINS", "WIN 10 DUELS", "GOLD · 12 DEC"]);
  });

  it("shows an unlit card with its one rule, the count, MET and the hints it has earned", () => {
    expect(paint("creature.zip", {}, { turn: 1 }).words).toEqual(["ZIP", "COMET", "LIGHT IT UP: BEAT LEVEL 3", "0 / 3"]);
    expect(paint("creature.hoop", HINTED, { turn: 1 }).words).toEqual(["HOOP", "RING WORLD", "MET", "LIGHT IT UP: BEAT LEVEL 6", "2 / 6"]);
    expect(paint("creature.hoop", HINTED, { width: GRID_CARD_W }).words.sort()).toEqual(["2 / 6", "HOOP", "MET"]);
    const hints = (n) => paint("secret.tower.mug", { mapMatches: { tower: n } }, { turn: 1 }).words.join(" ");
    expect(hints(4)).toMatch(/^NIGHT MUG LIGHT IT UP: FIND NIGHT MUG IN TOWER$/);
    expect(hints(5)).toMatch(/LOOK ON THE TOP FLOOR$/);
    expect(hints(15)).toMatch(/SHOOT THE MUG ON THE TOP FLOOR$/);
  });

  it("is lit as soon as the hero is, also when the save does not list the card yet", () => {
    expect(paint("creature.zip", { levels: "111" }, { turn: 1 }).words).toContain("LIKES: short cuts");
  });

  it("gives a hero without a def no bio and no tint of another hero", () => {
    const planned = (id) => ({ ...cardDef(id), ready: false });
    const words = (state) => paint(planned("creature.zip"), state, { turn: 1 }).words;
    expect(words(FULL)).toEqual(["ZIP", "COMET", "LIGHT IT UP: BEAT LEVEL 3", "3 / 3"]);
    const { texts } = paint(planned("creature.hoop"), HINTED, { turn: 1 });
    expect(texts.find((t) => t.text === "MET").color).toBe(TINTS.hoop);
  });

  it("has one brass frame, and the gold edge only on a lit GOLD or GLOW card", () => {
    const frame = `${CARD_COLORS.frame} 2`;
    const edge = `${CARD_COLORS.edge} 2`;
    const strokes = (id, over, opts) => paint(id, over, opts).strokes;
    expect(strokes("creature.hoop", FULL)).toEqual([frame]);
    expect(strokes("moment.wins10", {})).toEqual([frame]);
    expect(strokes("creature.clunk", FULL)).toEqual([frame, edge]);
    expect(strokes("creature.dot", FULL)).toEqual([frame, edge]);
    expect(strokes("creature.dot", FULL, { open: true })).toEqual([...GLOW_LIGHT.widths.map(() => "light"), frame, edge]);
    expect(strokes("creature.clunk", FULL, { open: true })).toEqual([frame, edge]);
  });

  it("moves the light of an opened GLOW card slowly, and not at all with reduceFlashing", () => {
    expect(GLOW_LIGHT.periodMs).toBeGreaterThanOrEqual(3000);
    const all = (alpha) => 1 - (1 - alpha) ** GLOW_LIGHT.widths.length; // the strokes lie over each other
    expect(all(GLOW_LIGHT.high) - all(GLOW_LIGHT.low)).toBeGreaterThan(0);
    expect(all(GLOW_LIGHT.high) - all(GLOW_LIGHT.low)).toBeLessThanOrEqual(0.15);
    const light = (nowMs, reduceFlashing) => paint("creature.dot", FULL, { open: true, nowMs, reduceFlashing }).lines;
    expect(light(1000, false)).not.toEqual(light(0, false));
    expect(light(GLOW_LIGHT.periodMs, false)).toEqual(light(0, false));
    expect(light(1000, true)).toEqual(light(0, true));
    expect(paint("creature.dot", FULL, { nowMs: 1000 }).lines).toEqual([]);
  });

  it("asks the hero layer for a still in whole px, with the prop beside the hero only for that call", () => {
    const asked = [];
    const inScene = () => heroLayer.scene.children.some((o) => o.name.startsWith("prop-"));
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    vi.spyOn(heroLayer, "snapshot").mockImplementation((def, pose, w, h) => {
      asked.push([def.id, def.world.colour, pose, inScene(), Number.isInteger(w) && Number.isInteger(h)]);
      return { width: w, height: h, close() {} };
    });
    const mine = { equipped: { hero: "clunk", map: "tower" }, worlds: { clunk: encodeWorld({ ...EMPTY_WORLD, colour: "mint" }) } };
    const { images, r, rig } = paint("creature.dot", mine, { width: GRID_CARD_W });
    expect(images).toHaveLength(1);
    expect(images[0].y).toBeGreaterThanOrEqual(r.y);
    expect(rig).toMatchObject({ heroId: heroLookId("dot", firstWorld("dot")) });
    paint("creature.dot", mine, { width: GRID_CARD_W }); // from the cache
    paint("road.depot", { ...mine, cards: ["road.depot"] });
    paint("creature.zip", mine);
    paint("moment.glowup.hoop", mine);
    paint("road.freshPaint", mine); // what it gives, on the hero in use
    expect(asked).toEqual([
      ["dot", "default", "win", false, true], ["clunk", "mint", "win", true, true], ["zip", "default", "unlit", false, true], ["hoop", "default", "unlit", true, true],
      ["clunk", "sky", "unlit", false, true],
    ]);
    expect(inScene()).toBe(false);
    expect(paint("creature.dot", {}, { turn: 1, live: true }).images).toEqual([]);
    expect(paint({ ...cardDef("creature.zip"), ready: false }).images).toEqual([]); // no def yet
    expect(paint("creature.zip").rig).toBe(null);
    expect(paint("road.depot", { cards: ["road.depot"] }).rig).toBe(null);
  });

  it.each(FAMILY.map((c) => [c.id, c]))("keeps the whole live win of %s inside the glass of the opened card", (id, def) => {
    const points = winPoints(def, Array.from({ length: 75 }, (_, i) => 2 * i + 1)); // the menu win is 138 ticks
    for (const width of [225, DETAIL_CARD_W]) {
      const { r, rig, texts } = paint(`creature.${id}`, FULL, { turn: 1, width });
      expect(rig.rig).toBeGreaterThanOrEqual(90);
      expect(rig.feetY).toBeLessThan(texts[0].y - 8);
      expect(overEdge(r, { ...rig, unit: rig.rig / RULES.hitH }, points), `${width} px`).toBeLessThanOrEqual(0);
    }
  });

  it.each(FAMILY.map((c) => [c.id, c]))("keeps the still of %s inside the gold edge, alone and beside every prop", (id, def) => {
    const creature = winPoints(def, [55]); // the tick of the "win" still
    let prop = [];
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    vi.spyOn(heroLayer, "snapshot").mockImplementation((_def, _pose, width, height) => {
      const root = heroLayer.scene.children.find((o) => o.name.startsWith("prop-"));
      prop = root ? propPoints(root) : [];
      return { width, height, close() {} };
    });
    const cards = [cardDef(`creature.${id}`), ...CARD_PROPS.map((p) => CARDS.find((c) => c.prop === p && !c.creature && FULL.cards.includes(c.id)))];
    for (const card of cards) {
      for (const [width, turn] of [[48, 0], [GRID_CARD_W, 0], [225, 0], [225, 1], [DETAIL_CARD_W, 0], [DETAIL_CARD_W, 1]]) {
        cardStills.clear();
        const { r, images } = paint(card, { ...FULL, equipped: { hero: id, map: "tower" }, worlds: { [id]: encodeWorld(EMPTY_WORLD) } }, { width, turn });
        const unit = images[0].h / STILL_BOX.h;
        const half = images[0].w / 2;
        const at = { x: images[0].x + half, feetY: images[0].y + images[0].h - STILL_BOX.floor * unit, unit };
        const shown = [...creature, ...prop].filter(([x]) => Math.abs(x * unit) <= half);
        expect(overEdge(r, at, shown), `${card.id} ${width} px, side ${turn}`).toBeLessThanOrEqual(0);
      }
    }
  });

  it("has one prop per id of the card table, of the size of a hero and cheap to draw", () => {
    expect(Object.keys(PROPS).sort()).toEqual([...CARD_PROPS].sort());
    for (const id of CARD_PROPS) {
      for (const lit of [true, false]) {
        const rig = buildProp(id, lit);
        const box = new THREE.Box3().setFromObject(rig.root, true);
        const size = box.getSize(new THREE.Vector3());
        expect(box.min.y, id).toBeGreaterThanOrEqual(-0.02);
        expect(size.y, id).toBeGreaterThan(0.6);
        expect(size.y, id).toBeLessThanOrEqual(1.35);
        expect(Math.max(box.max.x, -box.min.x), id).toBeLessThanOrEqual(0.66); // the room beside the hero
        let tris = 0;
        rig.root.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ?? o.geometry.attributes.position).count / 3; });
        expect(tris, id).toBeLessThanOrEqual(6000);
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

// A Star Book without a browser. `frame` draws one frame: its texts with their px and box, and the pictures it drew.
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
const MID = { stars: 45, wins: 4, levels: "222333", heroWins: { dot: 3, zip: 1 }, bestRank: 1, dailyPlays: 2, met: ["gulp"], mapMatches: { tower: 6 } };
MID.cards = cardsEarned({ ...createProgress(), ...MID });

describe("star book", () => {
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
      for (const scrollY of [0, 37, 130, 1000]) {
        for (const sx of [0, 55, 300]) {
          const b = buildBookLayout(counts, Math.min(scrollY, Math.max(0, counts.length * 130 - 326)), counts.map(() => sx));
          checkTargets([["back", b.back], ...b.tabs.map((t) => [t.id, t.rect]), ...cardTargets(b)]);
        }
      }
      expect(cardTargets(s.box).length).toBeGreaterThanOrEqual(Math.min(7, s.shelves[0].cards.length)); // a whole first row at the start
    }
    tap("tab:creatures");
    tap("card:creature.clunk");
    const b = s.box;
    checkTargets([["back", b.back], ["use", b.use], ["open card", b.detail]]);
    expect([b.detail.height >= 300, b.detail.x + b.detail.width / 2, b.detail.y + b.detail.height / 2]).toEqual([true, 445.5, 205.5]);
    expect(frame().words.filter((w) => w.startsWith("STAR BOOK") || w === "HEROES")).toEqual([]); // not under the open card
    // the title is on the type scale, at the place of the Settings title, and it ends with its count 8 px or more before the tabs
    tap("back");
    const title = frame().texts.find((t) => t.text.startsWith("STAR BOOK"));
    const count = frame().texts.find((t) => /^\d+ \/ 50$/.test(t.text));
    expect([title.px, title.align ?? "left", title.x]).toEqual([expect.closeTo(TYPE.d2 / s.transform.scale, 0), "left", expect.closeTo(184, 0)]);
    expect(title.x).toBeGreaterThanOrEqual(b.back.x + b.back.width + 8);
    expect(count.x).toBeGreaterThan(title.x + title.width);
    expect(count.x + count.width).toBeLessThanOrEqual(b.tabs[0].rect.x - 8);
  });

  it("puts one shelf per family in the order of the roster and the other cards on shelves by kind, each card once", () => {
    const { s, frame, tap } = openBook({ state: MID });
    const kins = [...new Set(ROSTER.map((c) => c.kin))];
    expect(s.shelfLists.creatures.map((sh) => sh.name)).toEqual(kins.map((k) => k.toUpperCase()));
    expect(s.shelfLists.moments.map((sh) => sh.name)).toEqual(["MOMENTS", "ROAD", "DAILY", "SECRETS"]);
    const all = [...s.shelfLists.creatures, ...s.shelfLists.moments].flatMap((sh) => sh.cards.map((c) => c.id));
    expect(all.sort()).toEqual(CARDS.filter((c) => c.ready).map((c) => c.id).sort());
    const lit = CARDS.filter((c) => c.ready && MID.cards.includes(c.id));
    expect(lit.filter((c) => c.kind === "creature").map((c) => c.creature).sort()).toEqual(["clunk", "dot", "hoop", "zip"]);
    const words = frame().words;
    expect(words).toEqual(expect.arrayContaining(["STAR BOOK", `${lit.length} / ${all.length}`, "ROCKY", "SHINY", "3 / 8", "1 / 8", "HEROES", "MOMENTS", "BACK"]));
    tap("tab:moments");
    expect(frame().words).toEqual(expect.arrayContaining(["MOMENTS", "ROAD", "FLAWLESS", "SCOUT", "DAILY", `2 / ${10 + 2}`]));
    expect(frame().words.join(" ")).not.toMatch(/undefined|NaN|null|\?/);
    const later = new LanternBookScene(ROSTER.map((c) => (c.id === "ray" ? { ...c, ready: false } : c)));
    const ids = Object.values(later.shelfLists).flatMap((list) => list.flatMap((sh) => sh.cards.map((c) => c.id)));
    expect(ids.filter((id) => id.endsWith("ray"))).toEqual([]);
  });

  it("names each family on its shelf and the kind of a hero on its card", () => {
    const { frame, tap, run } = openBook({ state: MID });
    const { words } = frame();
    for (const name of ["ROCKY", "SHINY", "METEOR", "COMET"]) expect(words.filter((w) => w === name), name).toHaveLength(1);
    expect(words).toContain("MET"); // Gulp was met: its face still says so
    tap("card:creature.clunk");
    run(400);
    expect(frame().words).toEqual(expect.arrayContaining(["CLUNK", "METEOR"]));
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

  it("opens a card with a tap, turns it in 300 ms and draws one live hero on its detail side only", () => {
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    vi.spyOn(heroLayer, "snapshot").mockImplementation((_d, _p, w, h) => ({ width: w, height: h, close() {} }));
    const { s, frame, actors, run, tap, outside } = openBook({ state: MID });
    tap("card:creature.dot");
    frame();
    expect(actors).toEqual([expect.objectContaining({ slot: "book-card", heroId: heroLookId("dot", firstWorld("dot")), x: -400, win: false })]); // made while it turns
    run(150);
    expect(s.opened.turn).toBeCloseTo(0.5, 6);
    run(150);
    expect(s.opened.turn).toBe(1);
    const { words, images } = frame();
    expect(words).toEqual(expect.arrayContaining(["LIKES: new neighbours", "ON"])); // Dot is in use
    const rig = cardRig(new Proxy({ measureText: (t) => ({ width: t.length * 7 }) }, { get: (o, k) => o[k] ?? (() => {}) }), cardDef("creature.dot"), loadProgress(), s.box.detail);
    expect(actors).toEqual([expect.objectContaining({ heroId: rig.heroId, x: rig.x, win: true })]);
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
    fresh.tap("card:creature.hoop"); // not lit: no hero, no USE
    fresh.run(400);
    expect(fresh.frame().words).toEqual(expect.arrayContaining(["LIGHT IT UP: BEAT LEVEL 6", "0 / 6"]));
    expect([fresh.actors, fresh.s.controls.some((c) => c.id === "use")]).toEqual([[], false]);
  });

  it("puts a lit hero in use with USE, and says NOT SAVED when the phone refuses", () => {
    const { frame, tap, run } = openBook({ state: MID });
    tap("card:creature.clunk");
    run(400);
    expect(frame().words).toContain("USE");
    tap("use");
    expect(loadProgress().equipped.hero).toBe("clunk");
    expect(frame().words).toContain("ON");
    vi.unstubAllGlobals();
    const refused = openBook({ state: MID, refuse: true });
    refused.tap("card:creature.clunk");
    refused.tap("use");
    expect(refused.frame().words).toContain("NOT SAVED ON THIS PHONE");
    refused.outside();
    refused.tap("card:creature.dot"); // another card starts with no warning
    expect(refused.frame().words).not.toContain("NOT SAVED ON THIS PHONE");
  });

  it("with reduceFlashing shows the detail side at once, with no turn", () => {
    const { s, run, tap } = openBook({ state: MID });
    s.reduceFlashing = true;
    tap("card:creature.clunk");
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
    const plain = openBook({ payload: { card: "creature.hoop" } });
    expect([plain.s.tab, plain.s.opened.card.id]).toEqual(["creatures", "creature.hoop"]);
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

  it("asks the still cache for the key the book counts: one stillKey for drawCard and the book (front, detail, night lights)", () => {
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    vi.spyOn(heroLayer, "snapshot").mockImplementation((_d, _p, w, h) => ({ width: w, height: h, close() {} }));
    const state = { ...createProgress(), ...MID, heroWins: { dot: 10 } };
    const ctx = new Proxy({ measureText: (t) => ({ width: t.length * 7 }), createRadialGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => o[k] ?? (() => {}) });
    const asked = vi.spyOn(cardStills, "get");
    for (const id of ["creature.dot", "moment.glowup.dot", "moment.firstWin", "creature.gulp"]) {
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
    expect(stillKey(ctx, cardDef("moment.glowup.dot"), state, cardRect(0, 0, 88), { px: 2 })).not.toBe(stillKey(ctx, cardDef("creature.dot"), state, cardRect(0, 0, 88), { px: 2 }));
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
