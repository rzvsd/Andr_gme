import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MEDAL_IDS } from "../src/config/awards.js";
import { MenuScene } from "../src/scenes/MenuScene.js";
import { HallScene } from "../src/scenes/HallScene.js";
import { LevelsScene } from "../src/scenes/LevelsScene.js";
import { BUBBLE, EDGE_TOP, HERO_TOP, RIG_MAX, VisitClock, beforeMatch, buildLobbyLayout, dotSpot, goalLight, idleTurn, lobbyRig, newDot, planReward, rewardPlan, rewardShow } from "../src/ui/lobbyParts.js";
import * as glyphs from "../src/ui/powerGlyphs.js";
import { PERCHES, ROOF, WINDOWS, menuWorld } from "../src/ui/menuWorld.js";
import { leaves, marks, seeLeaves } from "../src/config/marks.js";
import { LINE_MAX, nextThing } from "../src/config/nextThing.js";
import { POWERS, UPGRADES } from "../src/config/powers.js";
import { ROAD, createProgress, dayKey, loadProgress, mostCoins, normalizeProgress, recordMatch, saveProgress } from "../src/config/progress.js";
import { saveSettings } from "../src/config/settings.js";
import { SECTIONS } from "../src/core/nav.js";
import { FAMILY } from "../src/hero/dots/family/index.js";
import { SIZES, THINGS } from "../src/hero/dots/things.js";
import { EMPTY_WORLD, addThing, sizeThing } from "../src/hero/dots/world.js";
import { BRAND, COLORS, GRID, HIT, LOBBY, MOTION } from "../src/theme/tokens.js";
import { createDotMotion } from "../src/hero/dots/motion.js";
import { createRigState, EV } from "../src/hero/lantern/rigState.js";
import { HERO_RIG_HEIGHT_UNITS, getHeroDef, heroLayer, heroLookId } from "../src/scenes/versus/versusHeroLayer.js";
import { FULL, area, gap, menuPoints, openScreen, useBakedMeshes, withMatrix } from "./helpers/menuScreens.js";

useBakedMeshes();

const fullWorld = THINGS.reduce((world, t) => sizeThing(addThing(world, t.id), t.id, SIZES.length), EMPTY_WORLD);
const DONE = { tutorialDone: true };
const CHALLENGE = Object.freeze({ score: [3, 1], botRank: 1, botHero: "clunk", map: "tower", twist: null, level: 0 }); // of a friend
const PATHS = ["beginPath", "arc", "ellipse", "lineTo", "bezierCurveTo", "quadraticCurveTo", "roundRect", "rect"];

// The clock of the scene, and the brand moment as a test wants it: `cold()` makes the next Home the first of the app.
let t = 0;
let calmOn = false;
const cold = () => { MenuScene.brandShown = false; };
beforeEach(() => {
  t = 1000;
  vi.spyOn(performance, "now").mockImplementation(() => t);
  MenuScene.brandShown = true;
});
afterEach(() => {
  if (calmOn) saveSettings({ reduceFlashing: false });
  calmOn = false;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// One frame of a screen: every text, every picture with the place of its corner, and what the frame built on the
// screen itself (a painted part is built once, on a canvas of its own).
function frame(s) {
  const gradient = { addColorStop() {} };
  const out = { texts: [], images: [], gradients: 0, paths: 0, ellipses: 0 };
  const own = withMatrix({
    createRadialGradient: () => { out.gradients += 1; return gradient; },
    createLinearGradient: () => { out.gradients += 1; return gradient; },
    measureText: (text) => ({ width: text.length * 6 }),
    fillText: (text) => out.texts.push(text),
    drawImage: (image, x, y) => out.images.push({ image, x, y }),
  });
  s.render(new Proxy(own, { get: (o, k) => o[k] ?? (PATHS.includes(k) ? () => { out.paths += 1; if (k === "ellipse") out.ellipses += 1; } : () => {}), set: () => true }), 1, null);
  return out;
}

// A hero layer without WebGL: the real motion, stepped at 60 Hz as the real layer steps it, at any frame rate. It keeps
// what each frame showed: the act, the squash, the opacity, the height of the highest toy.
function fakeLayer() {
  const shown = [];
  let last = null;
  let clock = 0;
  vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
  vi.spyOn(heroLayer, "prepare").mockResolvedValue();
  vi.spyOn(heroLayer, "setLightPreset").mockImplementation(() => {});
  vi.spyOn(heroLayer, "snapshot").mockReturnValue(null);
  vi.spyOn(heroLayer, "toy").mockReturnValue(null);
  vi.spyOn(heroLayer, "clear").mockImplementation(() => heroLayer.actors.clear());
  vi.spyOn(heroLayer, "safeRender").mockImplementation(({ actors, nowMs, unitPx }) => {
    clock += last == null ? 1 / 60 : Math.min(0.1, (nowMs - last) / 1000);
    last = nowMs;
    const ticks = Math.floor(clock * 60 + 1e-6);
    clock -= ticks / 60;
    if (!actors.length) heroLayer.actors.clear();
    for (const e of actors) {
      const def = getHeroDef(e.heroId);
      if (!heroLayer.actors.has(e.slot)) {
        const motion = createDotMotion(def.member, { menu: true });
        motion.setWorld(def.world);
        heroLayer.actors.set(e.slot, { motion, state: createRigState(), place: { visible: true }, won: false });
      }
      const a = heroLayer.actors.get(e.slot);
      for (let i = 0; i < ticks; i += 1) {
        a.state.ev = e.win && !a.won ? EV.win : 0;
        a.won = Boolean(e.win);
        a.motion.step(a.state, 1 / 60);
      }
      if (e.poke) a.motion.poke();
      const { sq, bob, act, lookTo } = a.motion.state;
      shown.push({ t, act, sq, bob, look: [...lookTo], turn: e.turn, top: e.y - (def.top + (sq - 1) * def.member.top * def.member.size + bob * def.member.size) * unitPx });
    }
    return true;
  });
  heroLayer.actors.clear();
  return shown;
}
// Frames of a scene for `ms` at `hz`; each(s) after every frame.
function run(s, ms, hz = 60, each = () => {}) {
  for (const end = t + ms; t < end;) {
    t += 1000 / hz;
    frame(s);
    each(s);
  }
}

// The rail discs that show a dot in a frame.
function dots(s) {
  const { images } = frame(s);
  const dot = newDot(s.parts, s.px); // the painted dot of this screen size
  const at = images.filter((i) => i.image === dot.canvas);
  return s.layoutBox.rail.filter((r) => at.some((i) => Math.abs(i.x + dot.pad - dotSpot(r.disc).x) < 1 && Math.abs(i.y + dot.pad - dotSpot(r.disc).y) < 1)).map((r) => r.id);
}

describe("lobby layout (harness/design/lobby.md 3)", () => {
  const b = buildLobbyLayout();
  const touch = () => openScreen(new MenuScene(), { state: DONE }).s.controls.map((c) => [c.id, c.touch]);

  it("has a rail of the four sections, a hero, a bubble, a card, PLAY and a bar", () => {
    expect(b.rail.map((r) => [r.id, r.scene, r.word])).toEqual(SECTIONS.map((s) => [s.id, s.scene, s.word]));
    expect(touch().map(([id]) => id)).toEqual(["play", "today", "bubble", "rail:map", "rail:heroes", "rail:road", "rail:book", "story", "name", "hero", "stars", "coins", "settings"]);
    expect(b.hero).toEqual({ x: ROOF.x, feetY: ROOF.y });
    for (const r of b.rail) expect(gap(r.visual, r.touch), r.id).toBeLessThan(0); // the disc lies in its touch
  });

  it("keeps the touch rules: 56 x 56, 10 apart, inside x 48..840 and y 20..384 (principle 6)", () => {
    const rects = touch();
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
  });

  it("makes PLAY at least 1.3 times as large as any other control with a face", () => {
    // The hero is no control with a face: the area round it only takes a poke.
    for (const [name, r] of touch().filter(([id]) => id !== "play" && id !== "hero")) {
      expect(area(b.play) / area(r), name).toBeGreaterThanOrEqual(1.3);
    }
    expect(b.play.height).toBeGreaterThanOrEqual(HIT.hero);
  });

  it("lets the bubble grow to the right for a long line, clear of the card and of the bar", () => {
    const { s } = openScreen(new MenuScene(), { state: DONE });
    const bubble = () => s.controls.find((c) => c.id === "bubble").touch;
    s.thing = { ...s.thing, id: "short", lines: ["NEW TOY", "MOON"] };
    frame(s);
    expect(bubble()).toEqual(b.bubble); // two short lines
    const room = b.bubble.width - BUBBLE.textX - BUBBLE.pad;
    for (const [letters, least, most] of [[30, b.bubble.width + 30 * 6 - room - 2, GRID.right - b.bubble.x - 1], [90, GRID.right - b.bubble.x, GRID.right - b.bubble.x]]) {
      s.thing = { ...s.thing, id: `long${letters}`, lines: ["A", "W".repeat(letters)] }; // the test font: 6 px a letter, less the space after the last
      frame(s);
      const { width, ...rest } = bubble();
      expect(rest).toEqual({ x: b.bubble.x, y: b.bubble.y, height: b.bubble.height });
      expect(width, `${letters} letters`).toBeGreaterThanOrEqual(least);
      expect(width, `${letters} letters`).toBeLessThanOrEqual(most);
      for (const other of [b.today, b.stars, b.coins, b.gear, b.poke]) expect(gap(bubble(), other)).toBeGreaterThanOrEqual(HIT.touchGap);
    }
  });

  it("keeps every hero between y 24 and its feet, bare and with every toy at its largest", () => {
    for (const member of FAMILY) {
      const bare = getHeroDef(heroLookId(member.id, EMPTY_WORLD));
      const rig = lobbyRig(bare);
      const unit = rig / HERO_RIG_HEIGHT_UNITS; // design px per rig unit, as the kit maps it
      expect(rig, member.id).toBeLessThanOrEqual(RIG_MAX);
      expect(ROOF.y - bare.top * unit, `${member.id} bare`).toBeGreaterThanOrEqual(HERO_TOP - 0.01);
      const top = Math.max(...menuPoints(member, 480, (tick) => tick % 12 === 0).map(([, y]) => y)); // 8 seconds: the moves of the menu
      expect(ROOF.y - top * unit, `${member.id} moving`).toBeGreaterThanOrEqual(0); // a hop stays on the screen
      const full = getHeroDef(heroLookId(member.id, fullWorld));
      const small = lobbyRig(full);
      expect(small, `${member.id} with toys`).toBeLessThanOrEqual(rig);
      expect(small, `${member.id} with toys`).toBeGreaterThanOrEqual(120); // still a hero, not a dot on a big roof
      expect(ROOF.y - full.top * (small / HERO_RIG_HEIGHT_UNITS), `${member.id} with toys`).toBeGreaterThanOrEqual(HERO_TOP - 0.01);
    }
  });
});

describe("lobby", () => {
  it("shows what the save says, in few words", () => {
    const { s } = openScreen(new MenuScene(), { state: { ...DONE, coins: 35, stars: 27, matches: 3 } });
    const { texts } = frame(s);
    expect(texts).toEqual(expect.arrayContaining(["BLIND DUEL", "27", "35", "MAP", "HEROES", "ROAD", "BOOK", "DOT", POWERS.dot.name, "DAILY DUEL", "PLAY", "LEVEL 1", ...s.thing.lines]));
    expect(texts.length).toBeLessThanOrEqual(22); // about 18 strings (the Story door adds STORY and NEW); a line of two parts counts twice here
    for (const text of texts) expect(text, text).toBe(text.toUpperCase()); // no sentence of help
  });

  it("leads from each control to its place, with its payload", () => {
    const { tap, went, clicks } = openScreen(new MenuScene(), { state: DONE });
    for (const id of ["rail:map", "rail:heroes", "rail:road", "rail:book", "name", "today", "stars", "coins"]) tap(id);
    expect(went).toEqual([
      ["levels", undefined], ["hall", undefined], ["road", undefined], ["book", undefined], ["workshop", undefined],
      ["road", { tab: "today" }], ["road", { tab: "road" }], ["workshop", { tab: "upgrades" }],
    ]);
    expect(clicks.map((c) => c.sound)).toEqual(Array(8).fill("pod_open"));
    tap("settings");
    expect(went.at(-1)[0]).toBe("settings");
  });

  it("starts the next level with one tap on PLAY, also after a free duel, and the iris closes on the hero", () => {
    const { s, tap, went, travels } = openScreen(new MenuScene(), { state: { ...DONE, playMode: "duel", levels: "22" } });
    expect(frame(s).texts).toContain("LEVEL 3");
    tap("play");
    expect(went).toEqual([["versus", { level: 3 }]]);
    expect(travels[0].origin).toEqual(s.heroSpot());
    expect(loadProgress().playMode).toBe("levels");
  });

  it("starts the tutorial of a new save with one tap, from the first frame of the cold start", () => {
    cold();
    const { s, tap, went } = openScreen(new MenuScene());
    expect(s.brand).not.toBeNull();
    expect(frame(s).texts).not.toContain("PLAY"); // the brand moment: PLAY is not drawn yet
    tap("play");
    expect(went).toEqual([["versus", { level: 1 }]]);
  });

  it("says the one next thing in the bubble, and a tap on it leads there", () => {
    const cases = [
      [{ ...DONE, levels: "333" }, "hero", ["hall", { hero: "zip" }]],
      [{ ...DONE, unlocked: ["thing:moon"] }, "gift", null],
      [{ ...DONE, heroWins: { clunk: 10 } }, "gift", ["workshop", { hero: "clunk", tab: "palette" }]], // its night lights; DOT is in use
      [{ ...DONE, matches: 3, coins: 60 }, "upgrade", ["workshop", { tab: "upgrades" }]],
      [{ ...DONE, matches: 4 }, "road", ["road", { tab: "road" }]], // the Daily that waits stands on the TODAY card
      [{ ...DONE, stars: 70, matches: 4, unlocked: ROAD.filter((r) => r.stars <= 70).map((r) => `${r.kind}:${r.id}`), seen: ROAD.map((r) => `${r.kind}:${r.id}`) }, "ahead", ["levels", { level: 3 }]],
      [DONE, null, null],
    ];
    for (const [state, kind, target] of cases) {
      const { s, tap, went } = openScreen(new MenuScene(), { state });
      const want = nextThing(loadProgress(), dayKey());
      if (kind) expect(want.kind, JSON.stringify(state)).toBe(kind);
      expect(s.thing).toEqual(want);
      expect(frame(s).texts).toEqual(expect.arrayContaining(want.lines));
      for (const line of want.lines) expect(line.length, line).toBeLessThanOrEqual(LINE_MAX);
      tap("bubble");
      expect(went).toEqual([[want.target.scene, want.target.payload]]);
      if (target) expect(went[0]).toEqual(target);
    }
  });

  it("shows a step of POWER with the sign of the superpower of the hero in use, as its page does, and the others with their own", () => {
    const sign = vi.spyOn(glyphs, "powerGlyph");
    const all = Object.fromEntries(UPGRADES.map((u) => [u.id, u.prices.length]));
    for (const [hero, track, id] of [["dot", "power", "dot"], ["clunk", "power", "clunk"], ["dot", "speed", "speed"]]) {
      const state = { ...DONE, matches: 3, coins: 500, levels: "3", equipped: { hero }, seen: ["hero:clunk"], upgrades: { [hero]: { ...all, [track]: 0 } } };
      const { s } = openScreen(new MenuScene(), { state });
      expect(s.thing.picture).toEqual({ kind: "upgrade", id: track });
      s.parts.clear();
      sign.mockClear();
      frame(s);
      expect(sign.mock.calls.filter((c) => c[5] === COLORS.impact).map((c) => c[1])).toEqual([id]); // the white sign in the round window
    }
  });

  it("shows a dot on a disc while marks() says so, and none on an old save", () => {
    const shown = (state) => {
      const { s } = openScreen(new MenuScene(), { state: { ...DONE, ...state } });
      const want = marks(loadProgress()).sections;
      const got = dots(s);
      expect(got, JSON.stringify(Object.keys(state))).toEqual(SECTIONS.map((x) => x.id).filter((id) => want[id]));
      return got;
    };
    expect(shown({})).toEqual([]);
    expect(shown({ levels: "333" })).toEqual(["heroes"]); // Zip opened
    expect(shown({ levels: "333", seen: ["hero:zip"] })).toEqual([]);
    expect(shown({ unlocked: ["thing:moon"] })).toEqual(["heroes"]);
    expect(shown({ heroWins: { clunk: 10 } })).toEqual(["heroes"]); // night lights
    expect(shown({ heroWins: { clunk: 10 }, seenVersion: 1 })).toEqual([]); // a save from before them
    // A save from before the marks holds maps and cards it never "saw": they count as seen, once.
    openScreen(new MenuScene(), { state: { ...DONE, ...FULL } });
    const seen = leaves(loadProgress()).filter((key) => !/^(map|card):/.test(key));
    expect(shown({ ...FULL, seen }).sort()).toEqual(["book", "map"]);
    expect(shown({ ...FULL, seen, seenVersion: 0 })).toEqual([]);
  });

  it("answers a poke with the voice of the hero and never leaves, and plays the quirk on the third poke", () => {
    const { s, tap, went, sounds, clicks } = openScreen(new MenuScene(), { state: DONE });
    const voice = s.look.member.sounds;
    tap("hero");
    expect(s.pokeNow).toBe(true);
    t += 300;
    tap("hero");
    t += 300;
    tap("hero");
    expect(sounds.filter((n) => n.startsWith("voice_"))).toEqual([`voice_${voice.land}`, `voice_${voice.land}`, `voice_${voice.hit}`]);
    expect(s.quirkNow).toBe(true);
    expect(clicks.map((c) => c.sound)).toEqual(["none", "none", "none"]);
    expect(went).toEqual([]);
    // Three slow pokes are three pokes.
    s.quirkNow = false;
    for (let i = 0; i < 3; i += 1) { t += MOTION.pokeRunMs; tap("hero"); }
    expect(s.quirkNow).toBe(false);
  });
});

describe("lobby arrivals (harness/design/lobby.md 4)", () => {
  const REST = ["BLIND DUEL", "MAP", "HEROES", "ROAD", "BOOK", "DOT", "DAILY DUEL", "PLAY", "LEVEL 1"];

  it("plays the brand moment once per start: the eyes and the wordmark, then the lobby", () => {
    cold();
    const { s, game } = openScreen(new MenuScene(), { state: DONE });
    t += 80; // the first frame comes late: the clock starts with it
    expect(frame(s).texts).toEqual([]);
    expect(s.brand.elapsed(t)).toBe(0);
    t += BRAND.blinkAtMs;
    expect(frame(s).texts).toEqual(["BLIND DUEL"]); // the dark, the wordmark, no control drawn
    run(s, MOTION.brandMs + MOTION.shineMs + MOTION.dropMs);
    expect(frame(s).texts).toEqual(expect.arrayContaining(REST));
    expect(s.brand).toBeNull();
    s.onExit();
    s.onEnter(game, {});
    expect(s.brand).toBeNull(); // a second Home of the same start
  });

  // The first draw of a hero whose shader is new stops the picture (HeroLayer): that falls into the dark.
  it("keeps the lights off until the hero can be drawn, and then plays every part of the opening", () => {
    cold();
    fakeLayer();
    const built = vi.spyOn(MenuScene.prototype, "heroBuilt").mockReturnValue(false);
    const { s } = openScreen(new MenuScene(), { state: DONE });
    run(s, 900);
    expect(s.brand.at("lights", t)).toBe(0);
    expect(frame(s).texts).toEqual(["BLIND DUEL"]);
    expect(heroLayer.prepare).not.toHaveBeenCalled(); // the shaders of the others wait for the end
    built.mockReturnValue(true);
    const seen = [];
    run(s, MOTION.lightsMs, 60, () => seen.push(s.brand.at("lights", t)));
    expect(seen[1]).toBeLessThan(0.5); // no jump
    expect(seen.at(-1)).toBeGreaterThan(0.9);
    run(s, MOTION.brandMs + MOTION.shineMs);
    expect([s.brand, s.landed]).toEqual([null, true]);
    expect(heroLayer.prepare).toHaveBeenCalledTimes(1);
    built.mockRestore();
  });

  it("goes on without a hero that takes longer than BRAND.waitMs: it lands later, on a lit roof", () => {
    cold();
    fakeLayer();
    const built = vi.spyOn(MenuScene.prototype, "heroBuilt").mockReturnValue(false);
    const { s } = openScreen(new MenuScene(), { state: DONE });
    run(s, BRAND.lightsAtMs + BRAND.waitMs + MOTION.brandMs + MOTION.shineMs);
    expect(frame(s).texts).toEqual(expect.arrayContaining(REST));
    expect(s.landed).toBe(false);
    built.mockReturnValue(true);
    run(s, MOTION.tapInMs + MOTION.dropMs + 50);
    expect([s.brand, s.landed]).toEqual([null, true]);
    built.mockRestore();
  });

  it("goes on after a stop of the picture where it was", () => {
    cold();
    fakeLayer();
    const { s } = openScreen(new MenuScene(), { state: DONE });
    run(s, BRAND.heroAtMs + 40);
    const before = s.brand.elapsed(t);
    const landIn = s.landAtMs - t;
    t += 900;
    frame(s);
    expect(s.brand.elapsed(t) - before).toBeCloseTo(MOTION.pressMs, 3);
    expect(s.landAtMs - t).toBeCloseTo(landIn - MOTION.pressMs, 3);
  });

  it("ends the brand moment on any tap, and the tap counts", () => {
    cold();
    const { s, point, game } = openScreen(new MenuScene(), { state: DONE });
    t += 40;
    s.handlePointerDown(point(450, 250), game); // on no control
    expect(frame(s).texts).toEqual(expect.arrayContaining(REST));
    cold();
    const second = openScreen(new MenuScene(), { state: DONE });
    t += 40;
    second.tap("rail:book");
    expect(second.went).toEqual([["book", undefined]]);
    expect(frame(second.s).texts).toEqual(expect.arrayContaining(REST));
  });

  it("shows the end state in the first frame with REDUCE FLASHING, and runs no director", () => {
    vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
    saveSettings({ reduceFlashing: true });
    calmOn = true;
    cold();
    const { s } = openScreen(new MenuScene(), { state: DONE });
    saveSettings({ reduceFlashing: true }); // the save of this screen
    expect(s.brand).toBeNull();
    expect(frame(s).texts).toEqual(expect.arrayContaining(REST));
    expect(idleTurn(MOTION.idleTurnMs + 1, { calm: true })).toBeNull();
  });

  it("replays nothing when it is reached from a place", () => {
    cold();
    const { s, game } = openScreen(new MenuScene(), { state: DONE });
    s.onExit();
    cold();
    s.onEnter(game, { from: "hall" });
    expect([s.brand, s.enterAtMs, s.step]).toEqual([null, null, null]);
    expect(frame(s).texts).toEqual(expect.arrayContaining(REST));
  });

  it("keeps its painted pictures for the way back from a place, and gives those of things back for a match", () => {
    const { s, tap, game } = openScreen(new MenuScene(), { state: { ...DONE, matches: 3, unlocked: ["map:warehouse"] } }); // the bubble: a new map
    const things = () => [...s.parts.keys()].filter((key) => /^(thing|gift):/.test(key)).length;
    frame(s);
    const painted = s.parts.size;
    expect(things()).toBeGreaterThanOrEqual(1);
    tap("rail:map");
    s.onExit();
    expect(s.parts.size).toBe(painted);
    s.onEnter(game, { from: "levels" });
    frame(s);
    expect(s.parts.size).toBe(painted); // nothing was painted again
    tap("play");
    s.onExit();
    expect(things()).toBeLessThanOrEqual(2); // the thing of the bubble and the next gift: the show after the match needs them
    expect(s.parts.size).toBeGreaterThanOrEqual(15); // the rail, the key, the card, the bar stay
  });

  it("counts the stars up after a match, and the hero hops once after a win", () => {
    const { s, game } = openScreen(new MenuScene(), { state: { ...DONE, stars: 10, matches: 3 } });
    s.onExit();
    const p = loadProgress();
    saveProgress({ ...p, stars: 14, wins: p.wins + 1, streak: 1, matches: p.matches + 1 });
    t += 5000;
    s.onEnter(game, { from: "game_over" });
    expect(s.won).toBe(true);
    expect(frame(s).texts).toContain("10");
    run(s, MOTION.showMs + 20);
    const { texts } = frame(s);
    expect(texts).toContain("14");
    expect(texts).not.toContain("10");
  });

  // After a match: from one save to the next, on a lobby that was there before the match.
  function after(before, change, o = {}) {
    const open = openScreen(new MenuScene(), { state: { ...DONE, matches: 3, ...before } });
    if (o.calm) { saveSettings({ reduceFlashing: true }); calmOn = true; }
    open.s.onExit();
    saveProgress(change(loadProgress()));
    t += 5000;
    open.s.onEnter(open.game, { from: "game_over" });
    return open;
  }

  // The daily gift (config/dailyGift.js) waits, and the player taps it while the hero still cheers for the match.
  it.each([200, 500, 900, 1500])("lets the hero end its cheer when the daily gift is taken %d ms after a won match", (ms) => {
    fakeLayer();
    const open = after({ coins: 40, gift: { day: null, taken: 0 } }, (p) => ({ ...p, matches: 4, wins: p.wins + 1, streak: 1, stars: 3, coins: 80 }));
    run(open.s, ms);
    open.tap("bubble");
    expect(loadProgress().coins).toBe(110);
    run(open.s, 4000);
    const { state } = heroLayer.actors.get([...heroLayer.actors.keys()][0]).motion;
    expect([Boolean(state.won), open.s.won, open.s.step]).toEqual([false, false, null]);
    expect(frame(open.s).texts).toContain("110");
  });

  it("shows the final counts and lit goals at once on a tap during the count, and the tap counts", () => {
    const done = (p) => ({ ...p, stars: 39, coins: 90, goals: { ...p.goals, done: [p.goals.ids[0]] } });
    const { s, tap, went } = after({ stars: 27, coins: 40 }, done);
    frame(s);
    t += MOTION.revealMs + 60;
    expect(frame(s).texts).not.toContain("39");
    tap("rail:book");
    const { texts } = frame(s);
    expect(texts).toEqual(expect.arrayContaining(["39", "90"]));
    expect([s.step, s.enterAtMs, s.heroFade]).toEqual([null, null, 1]);
    expect(went).toEqual([["book", undefined]]);
  });

  it("starts the count with the first drawn frame, however late it comes", () => {
    const { s } = after({ stars: 10 }, (p) => ({ ...p, stars: 14 }));
    t += 900;
    expect(frame(s).texts).toContain("10");
    expect(s.enterAtMs).toBe(t);
    expect([s.step !== null, s.visit.ms]).toEqual([true, 0]);
  });

  it("shows the end state at once after a match with REDUCE FLASHING", () => {
    const { s } = after({ stars: 27, coins: 240 }, (p) => ({ ...p, stars: 30, coins: 255 }), { calm: true });
    expect(frame(s).texts).toEqual(expect.arrayContaining(["30", "255"]));
  });

  it("does not hop after a win that was followed by a lost rematch", () => {
    const match = (won) => ({ won, playerScore: won ? 3 : 1, botScore: won ? 1 : 3, rounds: won ? [true, false, true, true] : [true, false, false, false], botHero: "clunk" });
    const play = (...wins) => (p) => wins.reduce((q, won) => recordMatch(q, match(won), dayKey()).state, p);
    expect(after({}, play(true, false)).s.won).toBe(false);
    expect(after({}, play(false, true)).s.won).toBe(true);
    expect(after({}, play(false)).s.won).toBe(false);
  });

  // The words of the lobby at every frame of 16 ms from the first one until `ms` later: [ms, texts].
  function show({ s }, ms) {
    const out = [];
    const from = t;
    for (; t - from <= ms; t += 16) out.push([t - from, frame(s).texts]);
    return out;
  }
  // The star count and the coin count: the first two words of only digits (the third is the level of the power).
  const counts = (texts) => texts.filter((w) => /^\d+$/.test(w)).slice(0, 2).map(Number);

  it.each([1, 4, 12, 40])("pays %i stars: each flies to the count, which goes up with it, inside the show", (won) => {
    for (const stars of [0, 3, 27, 100, 236]) {
      const from = { stars, coins: 25 };
      const to = { stars: stars + won, coins: 95 };
      const plan = rewardPlan(from, to, 3);
      expect(plan.stars).toHaveLength(Math.min(won, LOBBY.fly.stars));
      expect(plan.stars[0].atMs).toBe(MOTION.revealMs);
      expect(plan.stars.at(-1).count).toBe(to.stars);
      expect(plan.endMs).toBeLessThanOrEqual(MOTION.showMs);
      let last = rewardShow(plan, 0);
      expect([last.stars, last.coins, last.over]).toEqual([from.stars, from.coins, false]);
      for (let ms = 0; ms <= plan.endMs; ms += 5) {
        const now = rewardShow(plan, ms);
        expect(now.stars).toBe(plan.stars.filter((f) => f.endMs <= ms).at(-1)?.count ?? from.stars);
        expect(now.coins).toBeGreaterThanOrEqual(last.coins);
        expect(now.coins).toBeLessThanOrEqual(to.coins);
        expect(now.road.fraction).toBeGreaterThanOrEqual(0);
        expect(now.road.fraction).toBeLessThanOrEqual(1);
        if (now.road.next?.id === last.road.next?.id) expect(now.road.fraction).toBeGreaterThanOrEqual(last.road.fraction);
        last = now;
      }
      const end = rewardShow(plan, plan.endMs);
      expect([end.stars, end.coins, end.starBump, end.coinBump, end.ring, end.over]).toEqual([to.stars, to.coins, 1, 1, 1, true]);
    }
  });

  it("pays coins alone: they fly at once, no star does, and the count runs up", () => {
    const plan = rewardPlan({ stars: 10, coins: 40 }, { stars: 10, coins: 75 });
    expect([plan.stars.length, plan.coins.length, plan.coins[0].atMs]).toEqual([0, 4, MOTION.revealMs]);
    expect(plan.endMs).toBeLessThanOrEqual(MOTION.showMs);
    const mid = rewardShow(plan, plan.coins[0].endMs + 100);
    expect(mid.stars).toBe(10);
    expect(mid.coins).toBeGreaterThan(40);
    expect(mid.coins).toBeLessThan(75);
    const open = after({ stars: 10, coins: 40 }, (p) => ({ ...p, coins: 75 }));
    const seen = show(open, MOTION.showMs);
    expect(counts(seen[0][1])).toEqual([10, 40]);
    expect(counts(seen.at(-1)[1])).toEqual([10, 75]);
  });

  it("fills the bar at a gift, pops its ring, then gives the place to the next one", () => {
    const plan = rewardPlan({ stars: 27, coins: 240 }, { stars: 31, coins: 255 });
    const at = (ms) => rewardShow(plan, ms);
    expect(plan.giftMs).toBeGreaterThan(plan.stars[2].endMs); // the third star reaches the 30 of the gift
    expect([at(plan.giftMs).road.next.id, at(plan.giftMs).road.fraction, at(plan.giftMs).next]).toEqual(["mill", 1, 0]);
    expect(at(plan.giftMs + MOTION.popMs / 2).ring).toBeCloseTo(MOTION.giftPop, 5);
    expect(at(plan.swapMs).next).toBe(0);
    expect(at(plan.swapMs + MOTION.baseMs / 2).next).toBeCloseTo(0.5, 5);
    expect(at(plan.swapMs + MOTION.baseMs).next).toBe(1);
    expect(rewardPlan({ stars: 10, coins: 5 }, { stars: 13, coins: 5 }).giftMs).toBeNull();
    // The last gift: no step comes after it.
    const last = rewardPlan({ stars: 238, coins: 0 }, { stars: 241, coins: 0 });
    expect(rewardShow(last, last.giftMs).road.next.id).toBe("ufo");
  });

  it("shows only numbers between the old save and the new one, and ends at the true ones after 1.6 s", () => {
    for (const won of [1, 4, 12]) {
      const open = after({ stars: 27, coins: 25 }, (p) => ({ ...p, stars: 27 + won, coins: 80 }));
      const seen = show(open, MOTION.showMs);
      let last = [27, 25];
      for (const [ms, texts] of seen) {
        const now = counts(texts);
        expect(now, `${won} stars, ${ms} ms`).toHaveLength(2);
        now.forEach((n, i) => expect(n).toBeGreaterThanOrEqual(last[i]));
        expect(now[0]).toBeLessThanOrEqual(27 + won);
        expect(now[1]).toBeLessThanOrEqual(80);
        last = now;
      }
      expect(last).toEqual([27 + won, 80]);
      expect(open.s.step).toBeNull();
    }
  });

  it("turns the bubble to the new gift when the road reaches it, and never names it before", () => {
    const today = dayKey();
    const quiet = { stars: 27, coins: 25, matches: 10, daily: { day: today, played: true, won: true, score: [3, 1], rounds: [true, false, true, true] } };
    const open = after(quiet, (p) => ({ ...p, seen: leaves(p), stars: 31 }));
    expect(open.s.thing.lines).toEqual(["NEW TOY", "WINDMILL"]);
    const { giftMs } = open.s.step.plan;
    const seen = show(open, MOTION.showMs);
    const line = (from, to) => new Set(seen.filter(([ms]) => ms >= from && ms < to).flatMap(([, texts]) => texts.filter((w) => /TO GO$|^NEW TOY$/.test(w))));
    expect([...line(0, giftMs)]).toEqual(["3 STARS TO GO", "2 STARS TO GO", "1 STAR TO GO"]);
    expect([...line(giftMs + MOTION.sheetOutMs + 40, 9999)]).toEqual(["NEW TOY"]);
    expect(open.sounds).toContain("power_ready");
  });

  // The bubble rests after every third match, but not for what that match gave.
  it("names what the last match gave after a third match too, whichever way leads to Home, until the next match", () => {
    const today = dayKey();
    const match = (level) => saveProgress(recordMatch(loadProgress(), { won: Boolean(level), playerScore: level ? 3 : 1, botScore: level ? 1 : 3, rounds: [true, false, true, true], botHero: "clunk", map: "tower", ...(level && { level: { n: level, rank: 0 } }) }, today).state);
    const base = { ...DONE, medals: [...MEDAL_IDS], matches: 8, stars: 1, levels: "22", unlocked: ["thing:moon"], daily: { day: today, played: true, won: true, score: [3, 1], rounds: [] }, goals: { day: today, ids: [], counts: {}, done: [] } };
    for (const [from, matches] of [["game_over", 8], ["levels", 8], ["book", 8], ["levels", 7]]) { // 7: two matches before this visit
      const { s, game } = openScreen(new MenuScene(), { state: { ...base, matches } });
      expect(s.thing.id).toBe("thing:moon"); // it is there from before
      s.onExit();
      match(3); // it opens Zip
      if (matches === 7) match(null);
      expect(loadProgress().matches).toBe(9);
      s.onEnter(game, { from });
      expect([from, s.thing.id, s.thing.lines]).toEqual([from, "hero:zip", ["NEW HERO", "ZIP"]]);
      s.onExit();
      s.onEnter(game, { from: "settings" }); // still the same match, and nobody looked
      expect(s.thing.id).toBe("hero:zip");
      s.onExit();
      saveProgress(seeLeaves(loadProgress(), ["hero:zip"]));
      s.onEnter(game, { from: "hall" });
      expect(s.thing.kind).toBe("card"); // the match gave cards too; the moon is older and rests
      s.onExit();
      for (let i = 0; i < 3; i += 1) match(null);
      s.onEnter(game, { from: "versus" }); // after a third match again: the cards are older now
      expect(s.thing.kind).not.toBe("card");
      s.onExit();
      vi.unstubAllGlobals();
    }
  });

  it("says until it turns what it said before the match, also when that was a gift of the match before", () => {
    const today = dayKey();
    const quiet = { stars: 31, levels: "222", matches: 8, seen: [], daily: { day: today, played: true, won: true, score: [3, 1], rounds: [] }, goals: { day: today, ids: [], counts: {}, done: [] } };
    const open = after({ ...quiet, matches: 7, stars: 28 }, (p) => ({ ...p, stars: 31, matches: 8 }));
    const given = open.s.given;
    expect(given).toContain("thing:mill");
    open.s.onExit();
    saveProgress({ ...loadProgress(), stars: 32, matches: 9 }); // the ninth match: the bubble rests, but not from what the eighth gave
    t += 5000;
    open.s.onEnter(open.game, { from: "game_over" });
    expect(open.s.step.thing.id).toBe("thing:mill");
    expect(open.s.thing.id).not.toBe("thing:mill");
  });

  it("a gift that was put on at the Result is not a line of the bubble any more, not even while the stars still come in", () => {
    const today = dayKey();
    const quiet = { stars: 27, coins: 25, matches: 10, daily: { day: today, played: true, won: true, score: [3, 1], rounds: [true, false, true, true] } };
    const open = after(quiet, (p) => { const won = { ...p, stars: 31, matches: 11 }; return { ...won, seen: leaves(normalizeProgress(won)) }; });
    const now = open.s.thing.lines[0];
    expect(now).not.toMatch(/^NEW/);
    const said = new Set(show(open, MOTION.showMs).flatMap(([, texts]) => texts.filter((w) => /TO GO$|^NEW TOY$|WINDMILL/.test(w))));
    expect([...said]).toEqual([now]);
  });

  // The same for what comes from wins and from levels, and when the next line counts stars too. won: what was put to use.
  it.each([
    ["the night lights", { stars: 214, levels: "3".repeat(12), wins: 9, heroWins: { dot: 9 } }, { wins: 10, heroWins: { dot: 10 }, stars: 217 }, "night:dot", /^NIGHT LIGHTS$|^1 WIN TO GO$/],
    ["a hero", { stars: 214, levels: "33", wins: 2 }, { levels: "333", stars: 217, wins: 3 }, "hero:zip", /ZIP|^1 LEVEL TO GO$/],
    ["a design", { stars: 250, levels: "3".repeat(49), wins: 30 }, { levels: "3".repeat(50), stars: 253, wins: 31 }, "design:4", /ZIGZAG|^1 LEVEL TO GO$/],
    ["a toy, and the next line counts stars too", { stars: 28, levels: "3".repeat(20), wins: 20 }, { stars: 31, wins: 21 }, "thing:mill", /WINDMILL|^[12] STARS? TO GO$/],
  ])("%s that was put to use at the Result is no line either", (_name, before, change, key, old) => {
    const today = dayKey();
    const base = { coins: 0, matches: 10, gift: { day: today, taken: 1 }, daily: { day: today, played: true, won: true, score: [3, 1], rounds: [] }, goals: { day: today, ids: [], counts: {}, done: [] } };
    const settle = (p) => { const now = normalizeProgress(p); return { ...now, seen: leaves(now) }; };
    const open = openScreen(new MenuScene(), { state: settle({ ...createProgress(), ...DONE, ...base, ...before }) });
    expect(open.s.thing.lines.some((line) => old.test(line))).toBe(true); // it was the next thing
    open.s.onExit();
    saveProgress(settle({ ...loadProgress(), ...change, matches: 11 }));
    expect(loadProgress().seen).toContain(key);
    t += 5000;
    open.s.onEnter(open.game, { from: "game_over" });
    const { lines } = open.s.thing;
    const seen = show(open, MOTION.showMs).flatMap(([, texts]) => texts);
    expect(seen.filter((w) => old.test(w))).toEqual([]);
    expect(seen).toEqual(expect.arrayContaining(lines));
  });

  it("a gift that was put to use gives its line to another gift of the same match", () => {
    const today = dayKey();
    const quiet = { stars: 27, coins: 0, matches: 11, daily: { day: today, played: true, won: true, score: [3, 1], rounds: [] }, goals: { day: today, ids: [], counts: {}, done: [] } };
    // The twelfth match: the bubble rests, but not from the design that came with the windmill.
    const open = after(quiet, (p) => { const now = normalizeProgress({ ...p, stars: 31, matches: 12, unlocked: [...p.unlocked, "design:1"] }); return { ...now, seen: leaves(now).filter((k) => k !== "design:1") }; });
    expect(open.s.step.thing).toMatchObject({ id: "design:1", lines: ["NEW DESIGN", "STRIPES"] });
  });

  it("ends on a tap at any moment of the show: all is at its end value, and no star flies on", () => {
    for (const ms of [20, 500, 900, 1300]) {
      const open = after({ stars: 27, coins: 25 }, (p) => ({ ...p, stars: 31, coins: 40 }));
      frame(open.s);
      t += ms;
      frame(open.s);
      open.tap("rail:map");
      expect(counts(frame(open.s).texts), `${ms} ms`).toEqual([31, 40]);
      expect(open.s.step).toBeNull();
      expect(open.went).toEqual([["levels", undefined]]);
    }
  });

  it("waits for a picture that stops: no star is lost, the counts go on from there, and the hop and the goal lights with them", () => {
    const shown = fakeLayer();
    const open = after({ stars: 27, coins: 25 }, (p) => ({ ...p, stars: 31, coins: 40, wins: p.wins + 1, streak: 1, goals: { ...p.goals, done: [p.goals.ids[0]] } }));
    const { s } = open;
    expect([s.won, s.step.goals.length]).toEqual([true, 1]);
    const goalMs = s.step.plan.goalMs[0];
    const lights = []; // [ms of the show, is the light of the goal on]
    const drawToday = s.drawToday.bind(s);
    s.drawToday = (ctx, p, ms, k) => {
      const on = goalLight(s.parts, s.px, true).canvas;
      let lit = false;
      drawToday(new Proxy(ctx, { get: (o, key) => (key === "drawImage" ? (image) => { lit ||= image === on; } : o[key]), set: () => true }), p, ms, k);
      lights.push([s.visit.ms, lit]);
    };
    frame(s);
    t += 900; // right after the first frame
    expect(counts(frame(s).texts)).toEqual([27, 25]);
    expect(s.visit.ms).toBe(MOTION.pressMs);
    const seen = show(open, MOTION.showMs);
    expect([...new Set(seen.map(([, texts]) => counts(texts)[0]))]).toEqual([27, 28, 29, 30, 31]);
    expect(counts(seen.at(-1)[1])).toEqual([31, 40]);
    expect(s.step).toBeNull();
    for (const [ms, lit] of lights) expect(lit, `goal light at ${ms} ms`).toBe(ms > goalMs);
    // Both jumps of the win are there: a hop that had lost the stop would leave the second one out.
    const up = shown.map((x) => x.act === "win" && x.bob > 0.02);
    expect(up.filter((on, i) => on && !up[i - 1])).toHaveLength(2);
  });

  it("does not paint the still of the hero for a moment when a sheet closes", () => {
    fakeLayer();
    for (const start of [cold, () => {}]) {
      start();
      const { s } = openScreen(new MenuScene(), { state: DONE });
      let at = null; // how strong the still or the shape of the hero is, in the last frame
      const pen = new Proxy({ globalAlpha: 1 }, { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => { if (k === "globalAlpha") at = v; return true; } });
      const waiting = s.drawWaiting.bind(s);
      s.drawWaiting = (ctx, now, brand) => {
        at = null;
        waiting(pen, now, brand);
      };
      s.openDialog({ title: "A SHEET", lines: [], buttons: [{ id: "x", text: "CLOSE", kind: "primary" }], safeId: "x" });
      s.wake();
      run(s, 1500);
      s.closeDialog();
      const seen = [];
      run(s, 600, 60, () => { if (!s.activeDialog()) seen.push(at); });
      expect(seen.length).toBeGreaterThan(10);
      expect(seen.every((a) => a === null), String(seen)).toBe(true);
      expect(s.heroFade).toBe(1);
    }
  });

  it("shows the hero full from the first frame after a match with REDUCE FLASHING, as a still or a shape until its rig is there", () => {
    for (const [quiet, warm, stand, fade] of [[true, false, [1], 1], [true, true, [], 1], [false, false, [], 0]]) { // else both come up from the dark
      const { s, game } = openScreen(new MenuScene(), { state: { ...DONE, matches: 3 } });
      s.onExit();
      heroLayer.kept.set("dot", { ready: true, warm });
      saveSettings({ reduceFlashing: quiet });
      calmOn = quiet;
      fakeLayer();
      s.onEnter(game, { from: "game_over" });
      const shades = [];
      const pen = new Proxy({ globalAlpha: 1 }, { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => { if (k === "globalAlpha") shades.push(v); return true; } });
      const waiting = s.drawWaiting.bind(s);
      s.drawWaiting = (ctx, now, brand) => waiting(pen, now, brand);
      frame(s);
      heroLayer.kept.delete("dot");
      expect([shades, s.heroFade]).toEqual([stand, fade]);
    }
  });

  it("draws no eyes of the dark while a friend's challenge stands over a cold start, nor when it closes", () => {
    fakeLayer();
    vi.spyOn(menuWorld, "draw").mockImplementation(() => {});
    const { s, game } = openScreen(new MenuScene(), { state: DONE });
    s.onExit();
    cold();
    heroLayer.actors.clear();
    s.onEnter(game, {});
    t += 400;
    frame(s);
    t += 200;
    expect(frame(s).ellipses).toBe(2); // without a sheet: the two eyes
    s.onExit();
    cold();
    heroLayer.actors.clear();
    game.challenge = CHALLENGE;
    s.onEnter(game, {});
    const eyes = [];
    const look = (ms) => { for (const end = t + ms; t < end; t += 16) eyes.push(frame(s).ellipses); };
    look(800);
    expect(s.activeDialog()).toBeTruthy();
    s.closeDialog();
    look(800);
    expect([s.activeDialog() ?? null, s.heroFade]).toEqual([null, 1]);
    expect(new Set(eyes)).toEqual(new Set([0]));
  });

  it("measures the win from the save before the match, however late the lobby reads it, and pays it once", () => {
    const { s, game } = openScreen(new MenuScene(), { state: { ...DONE, matches: 3, stars: 10, coins: 25 } });
    let hear;
    game.eventBus = { ...game.eventBus, on: (name, fn) => { if (name === "scene:switch") hear = fn; } };
    s.onEnter(game, { from: "hall" });
    s.onExit();
    saveProgress({ ...loadProgress(), coins: 5 }); // 20 coins spent in the workshop, then a match from there
    hear({ from: "workshop", to: "versus" });
    saveProgress({ ...loadProgress(), stars: 13, coins: 20 });
    hear({ from: "versus", to: "game_over" });
    hear({ from: "game_over", to: "versus" }); // a rematch: both are paid together
    saveProgress({ ...loadProgress(), stars: 14, coins: 25 });
    s.onEnter(game, { from: "game_over" });
    expect([s.step.plan.from, s.step.plan.to]).toEqual([{ stars: 10, coins: 5 }, { stars: 14, coins: 25 }]);
    t += 700; // it leaves in the middle
    s.onExit();
    s.onEnter(game, { from: "road" });
    expect(s.step).toBeNull();
    expect(counts(frame(s).texts)).toEqual([14, 25]);
    s.onExit();
    s.onEnter(game, { from: "game_over" }); // nothing more was won
    expect(s.step).toBeNull();
  });

  it("pays a match also when Home is reached by a way round (the Result, the book, Home), once and never twice", () => {
    const { s, game } = openScreen(new MenuScene(), { state: { ...DONE, matches: 3, stars: 10, coins: 25 } });
    let hear;
    game.eventBus = { ...game.eventBus, on: (name, fn) => { if (name === "scene:switch") hear = fn; } };
    const path = (...names) => names.slice(1).forEach((to, i) => hear({ from: names[i], to }));
    s.onEnter(game, { from: "hall" });
    s.onExit();
    path("menu", "versus", "game_over", "book", "menu");
    saveProgress({ ...loadProgress(), stars: 13, coins: 60, wins: 1, streak: 1 });
    s.onEnter(game, { from: "book" });
    expect([s.step.plan.from, s.step.plan.to]).toEqual([{ stars: 10, coins: 25 }, { stars: 13, coins: 60 }]);
    expect([s.enterAtMs, s.won]).toEqual([null, false]); // no fade over the travel, and the hop belongs to the match
    expect(counts(frame(s).texts)).toEqual([10, 25]);
    run(s, MOTION.showMs + 20);
    expect([s.step, counts(frame(s).texts)]).toEqual([null, [13, 60]]);
    s.onExit();
    s.onEnter(game, { from: "book" });
    expect([s.step, counts(frame(s).texts)]).toEqual([null, [13, 60]]);
    // a second match from the page on the way: both are paid, from the first one on
    s.onExit();
    path("menu", "versus", "game_over", "road");
    saveProgress({ ...loadProgress(), stars: 14 });
    path("road", "versus", "game_over", "hall", "menu");
    saveProgress({ ...loadProgress(), stars: 17, coins: 5 }); // and 55 coins spent in the hall
    s.onEnter(game, { from: "hall" });
    expect([s.step.plan.from.stars, s.step.plan.to.stars]).toEqual([13, 17]);
    expect(counts(frame(s).texts)).toEqual([13, 5]); // what is spent is gone at once
    s.onExit();
  });

  it("shows a match that is not paid yet at its end state with REDUCE FLASHING, and does not keep it for later", () => {
    const { s, game } = openScreen(new MenuScene(), { state: { ...DONE, matches: 3, stars: 10, coins: 25 } });
    let hear;
    game.eventBus = { ...game.eventBus, on: (name, fn) => { if (name === "scene:switch") hear = fn; } };
    s.onEnter(game, { from: "hall" });
    s.onExit();
    hear({ from: "menu", to: "versus" });
    saveProgress({ ...loadProgress(), stars: 13, coins: 60 });
    saveSettings({ reduceFlashing: true });
    calmOn = true;
    s.onEnter(game, { from: "book" });
    expect([s.step, counts(frame(s).texts)]).toEqual([null, [13, 60]]);
    s.onExit();
    saveSettings({ reduceFlashing: false });
    s.onEnter(game, { from: "book" });
    expect(s.step).toBeNull();
  });

  // What the level map needs to pay a level: the same memory, plan, clock and flights as Home.
  it("gives a win to the page that takes it first, with a show that ends at the save, and Home does not pay it again", () => {
    const { s, game } = openScreen(new MenuScene(), { state: { ...DONE, matches: 3, stars: 27, coins: 240 } });
    let hear;
    game.eventBus = { ...game.eventBus, on: (name, fn) => { if (name === "scene:switch") hear = fn; } };
    s.onEnter(game, { from: "hall" });
    s.onExit();
    hear({ from: "menu", to: "versus" });
    saveProgress({ ...loadProgress(), stars: 31, coins: 255 });
    const run = planReward(beforeMatch.take(), loadProgress(), dayKey()); // the map, entered from the Result
    const clock = new VisitClock();
    const cues = [];
    const seen = [];
    const pen = new Proxy({}, { get: () => () => {}, set: () => true });
    for (let now = 5000, over = false; !over; now += 16) {
      const ms = clock.tick(now);
      const bar = run.show(ms);
      run.draw(pen, ms, { parts: new Map(), px: 1, from: { x: 300, y: 200 }, starAt: { x: 530, y: 48 }, coinAt: { x: 720, y: 48 }, cue: (name) => cues.push(name) });
      seen.push([bar.stars, bar.coins]);
      over = bar.over;
    }
    expect([seen[0], seen.at(-1)]).toEqual([[27, 240], [31, 255]]);
    expect(seen.length * 16).toBeLessThanOrEqual(MOTION.showMs + 16);
    expect(cues.filter((c) => c === "coin")).toHaveLength(1);
    expect(cues.filter((c) => c === "power_ready")).toHaveLength(1);
    expect(cues.filter((c) => c === "click").length).toBeGreaterThanOrEqual(3);
    s.onEnter(game, { from: "levels" });
    expect([s.step, counts(frame(s).texts)]).toEqual([null, [31, 255]]);
    expect(planReward(beforeMatch.take(), loadProgress(), dayKey())).toBeNull();
  });

  it("never shows the hero with the eyes of the dark still open, and drops it on the wordmark", () => {
    cold();
    const shown = fakeLayer();
    const { s } = openScreen(new MenuScene(), { state: DONE });
    // The only ellipses with the colour of the hero that the scene itself draws are the eyes in the dark.
    let eyes = 0;
    const seen = [];
    vi.spyOn(menuWorld, "draw").mockImplementation(() => {});
    for (let i = 0; i < 75; i += 1) {
      eyes = frame(s).paths; // beginPath and ellipse of the two eyes
      seen.push([eyes > 0, s.heroFade]);
      t += 16;
    }
    expect(seen.some(([open]) => open)).toBe(true);
    expect(seen.some(([, fade]) => fade === 1)).toBe(true);
    // PLAY's shine is a path too; it runs after the hero stands.
    for (const [open, fade] of seen.slice(0, 48)) expect(open && fade > 0).toBe(false);
    expect(Math.min(...shown.map((x) => x.top))).toBeGreaterThan(-4); // it does not come from outside the screen
  });

  it("opens a friend's challenge over the finished lobby on a cold start: LATER drops it, PLAY starts it as it is", () => {
    const challenge = { ...CHALLENGE, upgrades: { power: 2, charge: 0, hearts: 1, speed: 0 } };
    for (const [id, want] of [["challenge:later", []], ["challenge:play", ["versus", "fade"]]]) {
      cold();
      const { s, game, went, travels, point } = openScreen(new MenuScene(), { state: DONE });
      s.onExit();
      cold();
      game.challenge = challenge;
      s.onEnter(game, {});
      expect(game.challenge).toBeNull();
      const prepare = vi.spyOn(heroLayer, "prepare").mockResolvedValue();
      prepare.mockClear();
      frame(s);
      expect(prepare.mock.calls.map(([ids]) => [ids[0], new Set(ids).size, ids.length])).toEqual([["clunk", 8, 8]]); // the rival first
      expect(frame(s).texts).toEqual(expect.arrayContaining(["A FRIEND'S CHALLENGE", "PLAY", "LATER"]));
      const r = s.hitList().find((c) => c.id === id).touch;
      s.handlePointerDown(point(r.x + r.width / 2, r.y + r.height / 2), game);
      s.handlePointerUp(point(r.x + r.width / 2, r.y + r.height / 2), game);
      if (s.pending) s.firePending(game);
      frame(s);
      expect(prepare).toHaveBeenCalledTimes(1);
      expect(went.length ? [went[0][0], travels[0].kind] : []).toEqual(want);
      if (went.length) expect(went[0][1]).toEqual({ challenge });
    }
  });
});

describe("lobby at rest", () => {
  it("gives one actor a turn at a time, PLAY shines every few turns, and all is quiet after a minute", () => {
    const at = (ms, o) => idleTurn(ms, o)?.actor ?? null;
    expect(at(MOTION.idleTurnMs - 1)).toBeNull(); // nothing moves right after a touch
    const turns = Array.from({ length: 12 }, (_, i) => at((i + 1) * MOTION.idleTurnMs + 1));
    expect(turns[0]).toBe("shine");
    expect(turns.filter((a) => a === "shine").length).toBeGreaterThanOrEqual(2);
    expect(new Set(turns)).toEqual(new Set(["shine", "look:bubble", "quirk", "look:play", "breath"]));
    for (let i = 1; i < turns.length; i += 1) expect(turns[i] === "shine" && turns[i - 1] === "shine", `turn ${i}`).toBe(false);
    expect(at(MOTION.idleTurnMs + MOTION.shineMs + 1)).toBeNull(); // a turn ends: nothing loops
    expect(at(MOTION.idleQuietMs)).toBeNull();
    expect(at(MOTION.idleQuietMs * 3)).toBeNull();
    const alone = Array.from({ length: 12 }, (_, i) => at((i + 1) * MOTION.idleTurnMs + 1, { bubble: false }));
    expect(alone).not.toContain("look:bubble");
    expect(alone).not.toContain("breath");
  });

  it("holds the director back while a finger is down, and counts again from the touch", () => {
    const { s, point, game } = openScreen(new MenuScene(), { state: DONE });
    t += MOTION.idleTurnMs * 3;
    s.handlePointerDown(point(450, 250), game);
    expect(s.restAtMs).toBe(t);
    expect(idleTurn(t - s.restAtMs)).toBeNull();
  });

  it("builds no gradient and no path of its parts in a frame at rest", () => {
    const { s } = openScreen(new MenuScene(), { state: { ...DONE, levels: "333", matches: 3 } });
    frame(s); // paints the parts and the world
    t += 100;
    expect(frame(s).gradients).toBe(0); // the world too: what stands still in it is a picture
    vi.spyOn(menuWorld, "draw").mockImplementation(() => {}); // without the world: its lights that move are paths
    t += 100;
    const rest = frame(s);
    expect(rest.images.length).toBeGreaterThanOrEqual(20); // the parts are pictures
    expect([rest.gradients, rest.paths]).toEqual([0, 0]);
  });

  it("counts the rest from the release of a long hold, not from the touch", () => {
    // On a card, and the finger slides off it: nothing is pressed, so only the hold itself can have moved the clock.
    const { s, point, game, went } = openScreen(new MenuScene(), { state: DONE });
    const { x, y } = s.byId.get("today").touch;
    frame(s);
    s.handlePointerDown(point(x + 20, y + 20), game);
    run(s, MOTION.idleTurnMs + 400);
    s.handlePointerMove(point(300, 20));
    s.handlePointerUp(point(300, 20), game);
    expect(went).toEqual([]);
    frame(s);
    expect(idleTurn(t - s.restAtMs)).toBeNull();
    expect(t - s.restAtMs).toBeLessThan(50);
  });

  it("shows the family on the roofs: eyes for a locked hero, and one window for each beaten level", () => {
    const { s } = openScreen(new MenuScene(), { state: { ...DONE, levels: "333" } });
    expect(s.friends).toHaveLength(FAMILY.length - 1);
    expect(s.friends.map((f) => f.hero)).not.toContain("dot");
    expect(s.friends.filter((f) => f.open).map((f) => f.hero)).toContain("zip");
    expect(s.beaten).toBe(3);
    // Every map has room for all the windows, and a place for each friend, at the three check sizes.
    for (const [width, height] of [[844, 390], [800, 360], [891, 411]]) {
      for (const map of ["tower", "warehouse", "spire"]) {
        const b = openScreen(new MenuScene(), { state: { ...DONE, levels: "3".repeat(70), equipped: { ...createProgress().equipped, map } }, width, height });
        menuWorld.layers.clear();
        frame(b.s);
        const [set] = [...menuWorld.layers.values()];
        expect([map, set.cells.length, set.lit]).toEqual([map, WINDOWS, WINDOWS]);
      }
    }
    menuWorld.layers.clear();
  });

  // Home with a picture of Zip on its roof, made on an earlier visit.
  const withZip = (o = {}) => {
    const open = openScreen(new MenuScene(), { state: { ...DONE, levels: "333", matches: 4 } });
    const { s, game } = open;
    frame(s);
    s.onExit();
    const canvas = { name: "zip" };
    s.parts.set(`friend:${s.friends.find((f) => f.hero === "zip").look}@${s.px}`, { canvas, pad: 0, w: 1, h: 1 });
    if (o.won) saveProgress({ ...loadProgress(), wins: 1, streak: 1 });
    if (o.calm) { saveSettings({ reduceFlashing: true }); calmOn = true; }
    s.onEnter(game, { from: o.from ?? "hall" });
    return { s, y: () => frame(s).images.find((i) => i.image === canvas)?.y };
  };

  it("shows a friend it has met at once on the way back, with no fade", () => {
    const { s, y } = withZip();
    expect(s.friends.find((f) => f.hero === "zip")).toMatchObject({ alpha: 1 });
    expect(y()).toEqual(expect.any(Number)); // in the first frame
  });

  it("lets the friends hop twice with the hero after a won match, and not after a lost one or with REDUCE FLASHING", () => {
    const hops = (o) => {
      const { s, y } = withZip({ from: "game_over", ...o });
      const at = [];
      for (let i = 0; i < 110; i += 1) { t += 16; at.push(y()); }
      const rest = Math.max(...at);
      const up = at.map((v) => rest - v > 6); // higher than the hop it does now and then
      expect(s.cheer).toBe(Boolean(o.won));
      return up.filter((on, i) => on && !up[i - 1]).length;
    };
    expect(hops({ won: true })).toBe(2);
    expect(hops({})).toBe(0);
    expect(hops({ won: true, calm: true })).toBe(0);
  });

  it("keeps one painted light, that of the hero in use", () => {
    const { s, game } = openScreen(new MenuScene(), { state: { ...DONE, levels: "3".repeat(30) } });
    const lights = () => [...s.parts.keys()].filter((key) => key.startsWith("aura:"));
    for (const hero of ["dot", "clunk", "zip", "dot"]) {
      s.onExit();
      const p = loadProgress();
      saveProgress({ ...p, equipped: { ...p.equipped, hero } });
      s.onEnter(game, { from: "workshop" });
      frame(s);
      expect(lights(), hero).toHaveLength(1);
      expect(lights()[0]).toContain(s.look.tint);
    }
  });

  it("gives each friend its own place: whole on the screen, apart, and clear of every control and of the hero's name", () => {
    const box = ([x, y]) => ({ x: x - 14, y: y - 28, width: 28, height: 28 }); // the body of a friend on its roof
    expect(PERCHES).toHaveLength(FAMILY.length - 1);
    for (const [width, height] of [[844, 390], [800, 360], [891, 411]]) {
      const { s } = openScreen(new MenuScene(), { state: DONE, width, height });
      const { scale, offsetX } = s.transform;
      PERCHES.forEach((perch, i) => {
        const b = box(perch);
        expect(b.x * scale + offsetX, `${i} left ${width}`).toBeGreaterThanOrEqual(0);
        expect((b.x + b.width) * scale + offsetX, `${i} right ${width}`).toBeLessThanOrEqual(width);
        for (const other of PERCHES.slice(i + 1)) expect(gap(b, box(other))).toBeGreaterThan(8);
        for (const c of s.controls.filter((k) => k.id !== "hero" && k.id !== "bubble")) {
          const r = c.touch ?? c.rect;
          const over = Math.min(b.x + b.width, r.x + r.width) - Math.max(b.x, r.x);
          const deep = Math.min(b.y + b.height, r.y + r.height) - Math.max(b.y, r.y);
          expect(Math.min(over, deep), `${i} under ${c.id} ${width}`).toBeLessThanOrEqual(4);
        }
      });
    }
  });
});

describe("the hero of the lobby acts (a real motion, no WebGL)", () => {
  const ACTS = ["bounce", "spin", "yawn", "shades", "stomp", "gulp"];
  const at = (s, point, game, up) => s[up ? "handlePointerUp" : "handlePointerDown"](point(300, 200), game);

  it("gives way within two frames of a touch, stays pressed under the finger, and follows it with its eyes", () => {
    const shown = fakeLayer();
    const { s, point, game } = openScreen(new MenuScene(), { state: DONE });
    run(s, 1000);
    const rest = shown.at(-1).sq;
    at(s, point, game);
    run(s, 34);
    expect(shown.at(-1).sq).toBeLessThan(rest - 0.05);
    run(s, 1500);
    expect(shown.at(-1).sq).toBeLessThan(0.97); // it rests under the finger
    s.handlePointerMove(point(400, 110));
    run(s, 34);
    const right = shown.at(-1).look;
    s.handlePointerMove(point(190, 290));
    run(s, 34);
    const left = shown.at(-1).look;
    expect(right[0] - left[0]).toBeGreaterThan(0.5);
    expect(right[1]).toBeGreaterThan(left[1]);
    at(s, point, game, true);
    run(s, 1500);
    expect(shown.at(-1).sq).toBeGreaterThan(0.97);
  });

  it("plays the quirk of the third poke and of the director at 60, 90 and 120 Hz", () => {
    for (const hz of [60, 90, 120]) {
      const shown = fakeLayer();
      const { s, tap } = openScreen(new MenuScene(), { state: DONE });
      run(s, 300, hz);
      for (let i = 0; i < 3; i += 1) { tap("hero"); run(s, 200, hz); }
      expect(ACTS, `third poke at ${hz} Hz`).toContain(shown.at(-1).act);
      run(s, 3000, hz);
      expect(s.quirkNow).toBe(false);
      const from = shown.length;
      run(s, MOTION.idleTurnMs * 8, hz);
      const acts = shown.slice(from).map((x) => x.act);
      const starts = acts.filter((a, i) => ACTS.includes(a) && acts[i - 1] === "idle").length;
      expect(starts, `director at ${hz} Hz`).toBeGreaterThanOrEqual(1);
      expect(starts, `director at ${hz} Hz`).toBeLessThanOrEqual(2); // its own habit is held back
      vi.restoreAllMocks();
      vi.spyOn(performance, "now").mockImplementation(() => t);
    }
  });

  it("looks clearly at the bubble and at PLAY, with a small turn of its body, and turns back", () => {
    const shown = fakeLayer();
    const { s } = openScreen(new MenuScene(), { state: DONE });
    frame(s);
    const rest = shown.at(-1).turn;
    run(s, MOTION.idleTurnMs * 8);
    const looks = shown.filter((x) => Math.abs(x.turn - rest - MOTION.glanceTurn) < 1e-6).map((x) => x.look.join());
    expect(new Set(looks).size).toBe(2);
    for (const look of new Set(looks)) expect(Math.hypot(...look.split(",").map((v, i) => v - [0.16, 0.03][i]))).toBeGreaterThan(0.4);
    expect(shown.at(-1).turn).toBeCloseTo(rest, 6);
  });

  it("keeps every hero on the screen when it wins, is poked and plays its habit, with its own world and with every toy", () => {
    for (const member of FAMILY) {
      for (const world of [null, fullWorld]) {
        const shown = fakeLayer();
        const base = createProgress();
        const state = { ...DONE, matches: 3, levels: "3".repeat(60), equipped: { ...base.equipped, hero: member.id }, ...(world ? { worlds: { [member.id]: heroLookId("x", world).split("~")[1] } } : {}) };
        const { s, game, tap } = openScreen(new MenuScene(), { state });
        expect(s.look.hero).toBe(member.id);
        s.onExit();
        saveProgress({ ...loadProgress(), wins: 9, streak: 1 });
        s.onEnter(game, { from: "game_over" });
        run(s, 2200);
        const win = shown.filter((x) => x.act === "win");
        expect(win.length, member.id).toBeGreaterThan(80);
        expect(s.won, member.id).toBe(false);
        for (let i = 0; i < 3; i += 1) { tap("hero"); run(s, 250); }
        run(s, 2600);
        const top = Math.min(...shown.map((x) => x.top)) / s.transform.scale;
        expect(top, `${member.id}${world ? " with toys" : ""}`).toBeGreaterThanOrEqual(EDGE_TOP);
        vi.restoreAllMocks();
        vi.spyOn(performance, "now").mockImplementation(() => t);
      }
    }
  });

  it("leaves while a sheet is up and comes back after it", () => {
    const shown = fakeLayer();
    const { s, game } = openScreen(new MenuScene(), { state: { ...DONE, matches: 3 } });
    run(s, 200);
    s.offerChallenge(Object.assign(game, { challenge: CHALLENGE }));
    const before = shown.length;
    run(s, 200);
    expect(shown.length).toBe(before); // no hero over the sheet
    s.closeDialog();
    run(s, MOTION.fadeMs + 20);
    expect(s.heroFade).toBeLessThan(1);
    run(s, MOTION.fadeMs + 20);
    expect([s.heroFade, shown.length > before]).toEqual([1, true]);
  });
});

describe("lobby words, keys and the day", () => {
  // Midnight passes between the first frame and `later`.
  const midnight = (state, later, challenge) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(new Date(2026, 11, 20, 23, 59));
      const o = openScreen(new MenuScene(), { state: { ...DONE, matches: 3, ...state } });
      if (challenge) o.s.offerChallenge(Object.assign(o.game, { challenge }));
      frame(o.s);
      const { number } = o.s.daily;
      vi.setSystemTime(new Date(2026, 11, 21, 0, 1));
      later(o.s, number);
    } finally {
      vi.useRealTimers();
    }
  };

  it("changes the day over midnight when the app comes back: a new Daily and new goals", () => {
    midnight({}, (s, number) => {
      document.visibilityState = "visible";
      s.onVisible();
      expect(s.daily.number).toBe(number + 1);
      expect(s.progress.goals.day).toBe(dayKey());
      expect(loadProgress().goals.day).toBe(dayKey());
    });
  });

  it("changes the day over midnight while it only stands there: it looks at the date once a minute", () => {
    const played = { daily: { day: "2026-12-20", played: true, won: false, score: [1, 3], rounds: [true, false, false, false] } };
    midnight(played, (s, number) => {
      expect(frame(s).texts).toEqual(expect.arrayContaining(["DAILY PLAYED", "NEW TOMORROW"]));
      const look = vi.spyOn(s, "lookAtDay");
      run(s, 59000, 10);
      expect([look.mock.calls.length, s.daily.number]).toEqual([0, number]);
      run(s, 2000, 10);
      expect([look.mock.calls.length, s.daily.number]).toEqual([1, number + 1]);
      const { texts } = frame(s);
      expect(texts).toContain("DAILY DUEL");
      expect(texts).not.toContain("DAILY PLAYED");
      expect(s.progress.daily.played).toBe(false);
      run(s, 61000, 10);
      expect(look.mock.calls.length).toBe(2);
    });
  });

  it("keeps the sheet of a friend's challenge over midnight", () => {
    midnight({}, (s, number) => {
      document.visibilityState = "visible";
      s.onVisible();
      expect(s.daily.number).toBe(number + 1);
      expect(s.activeDialog()).toBeTruthy();
      expect(frame(s).texts).toContain("A FRIEND'S CHALLENGE");
    }, CHALLENGE);
  });

  it("says on the TODAY card what happened today: a win with its score, a lost one with when it goes on", () => {
    const card = (daily) => frame(openScreen(new MenuScene(), { state: { ...DONE, matches: 3, daily: { day: dayKey(), rounds: [], ...daily } } }).s).texts;
    expect(card({ played: true, won: true, score: [3, 1] })).toEqual(expect.arrayContaining(["DAILY DUEL", "WON 3\u20131"]));
    const lost = card({ played: true, won: false, score: [1, 3] });
    expect(lost).toEqual(expect.arrayContaining(["DAILY PLAYED", "NEW TOMORROW"]));
    expect(lost.join(" ")).not.toMatch(/LOST|1\u20133/);
  });

  it("names on PLAY what it starts: the next level, or the tutorial when it was asked for again", () => {
    const key = (state) => {
      const o = openScreen(new MenuScene(), { state });
      const { texts } = frame(o.s);
      o.tap("play");
      return [texts, o.went[0][1]];
    };
    const [level, plays] = key({ ...DONE, levels: "222" });
    expect(level).toEqual(expect.arrayContaining(["PLAY", "LEVEL 4", `UP TO +${mostCoins(4)}`]));
    expect(plays).toMatchObject({ level: 4 });
    const [again, tutorial] = key({ tutorialDone: false, matches: 12, levels: "222" });
    expect(again).toEqual(expect.arrayContaining(["PLAY", "TUTORIAL"]));
    expect(again.join(" ")).not.toMatch(/LEVEL \d|UP TO/);
    expect(tutorial?.level).toBeUndefined();
  });

  it("says in the sheet of a challenge that it is the same match, with which upgrades, and what beats it", () => {
    const sheet = (challenge) => {
      const { s, game } = openScreen(new MenuScene(), { state: DONE });
      s.offerChallenge(Object.assign(game, { challenge }));
      return s.dlg.spec.lines.map((l) => l.text);
    };
    expect(sheet(CHALLENGE)).toEqual(["They won 3\u20131 on Tower.", "Robot: Scout Clunk.", "Same match, with no upgrades.", "Beat it: win 3\u20130."]);
    expect(sheet({ ...CHALLENGE, upgrades: { power: 1, charge: 0, hearts: 0, speed: 0 } })[2]).toBe("Same match, same upgrades for you.");
    const level = sheet({ ...CHALLENGE, score: [1, 3], level: 30, botHeroes: ["zip", "nova"], botHero: "zip" });
    expect(level.slice(0, 2)).toEqual(["They lost 1\u20133 on level 30.", "Tower, against Zip and Nova."]);
    for (const line of [...sheet(CHALLENGE), ...level]) expect(line).not.toMatch(/\bbots?\b/i);
  });

  it("starts the match with Enter, and with Tab the focused control", () => {
    const key = (code) => ({ code, preventDefault() {} });
    const a = openScreen(new MenuScene(), { state: DONE });
    a.s.onKeyDown(key("Enter"));
    expect(a.went).toEqual([["versus", { level: 1 }]]);
    const b = openScreen(new MenuScene(), { state: DONE });
    b.s.onKeyDown(key("Tab"));
    b.s.onKeyDown(key("Tab"));
    expect(b.s.focusId).toBe("today");
    b.s.onKeyDown(key("Enter"));
    if (b.s.pending) b.s.firePending(b.game);
    expect(b.went).toEqual([["road", { tab: "today" }]]);
  });

  it("leads to every page of the menu in two taps", () => {
    const reached = new Map([["menu", 0]]);
    // Every control of a page that leads somewhere, pressed on a page of its own.
    const from = (make, taps) => {
      const first = openScreen(make(), { state: { ...DONE, matches: 3 } });
      frame(first.s);
      for (const { id } of first.s.controls) {
        const o = openScreen(make(), { state: { ...DONE, matches: 3 } });
        frame(o.s);
        o.s.controls.find((c) => c.id === id)?.onPress?.(o.game);
        for (const [scene] of o.went) if (!reached.has(scene)) reached.set(scene, taps);
      }
    };
    from(() => new MenuScene(), 1);
    from(() => new LevelsScene(), 2);
    from(() => new HallScene(), 2);
    for (const scene of ["versus", "levels", "duel", "hall", "workshop", "road", "book", "settings"]) expect(reached.get(scene), scene).toBeLessThanOrEqual(2);
  });

  it("closes a place into the control that leads to it", () => {
    const { s } = openScreen(new MenuScene(), { state: DONE });
    const disc = (id) => s.layoutBox.rail.find((r) => r.id === id).visual;
    expect(["levels", "duel", "hall", "workshop", "road", "book"].map((from) => s.originOf(from))).toEqual(["map", "map", "heroes", "heroes", "road", "book"].map(disc));
    expect(s.originOf("settings")).toBe(s.layoutBox.gear);
    expect(s.originOf("versus")).toBeNull();
  });
});
