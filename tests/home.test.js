import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MenuScene } from "../src/scenes/MenuScene.js";
import { BUBBLE, HERO_TOP, RIG_MAX, buildLobbyLayout, dotSpot, idleTurn, lobbyRig, newDot } from "../src/ui/lobbyParts.js";
import { ROOF, menuWorld } from "../src/ui/menuWorld.js";
import { leaves, marks } from "../src/config/marks.js";
import { LINE_MAX, nextThing } from "../src/config/nextThing.js";
import { POWERS } from "../src/config/powers.js";
import { dayKey, loadProgress, saveProgress } from "../src/config/progress.js";
import { saveSettings } from "../src/config/settings.js";
import { SECTIONS } from "../src/core/nav.js";
import { FAMILY } from "../src/hero/dots/family/index.js";
import { SIZES, THINGS } from "../src/hero/dots/things.js";
import { EMPTY_WORLD, addThing, sizeThing } from "../src/hero/dots/world.js";
import { BRAND, GRID, HIT, MOTION } from "../src/theme/tokens.js";
import { HERO_RIG_HEIGHT_UNITS, getHeroDef, heroLookId } from "../src/scenes/versus/versusHeroLayer.js";
import { FULL, area, gap, menuPoints, openScreen, useBakedMeshes, withMatrix } from "./helpers/menuScreens.js";

useBakedMeshes();

const fullWorld = THINGS.reduce((world, t) => sizeThing(addThing(world, t.id), t.id, SIZES.length), EMPTY_WORLD);
const DONE = { tutorialDone: true };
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
  const out = { texts: [], images: [], gradients: 0, paths: 0 };
  const own = withMatrix({
    createRadialGradient: () => { out.gradients += 1; return gradient; },
    createLinearGradient: () => { out.gradients += 1; return gradient; },
    measureText: (text) => ({ width: text.length * 6 }),
    fillText: (text) => out.texts.push(text),
    drawImage: (image, x, y) => out.images.push({ image, x, y }),
  });
  s.render(new Proxy(own, { get: (o, k) => o[k] ?? (PATHS.includes(k) ? () => { out.paths += 1; } : () => {}), set: () => true }), 1, null);
  return out;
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
    expect(touch().map(([id]) => id)).toEqual(["play", "today", "bubble", "rail:map", "rail:heroes", "rail:road", "rail:book", "name", "hero", "stars", "coins", "settings"]);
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
    frame(s);
    expect(bubble()).toEqual(b.bubble); // two short lines: about 200 wide
    const room = b.bubble.width - BUBBLE.textX - BUBBLE.pad;
    for (const [letters, least, most] of [[30, b.bubble.width + 30 * 6 - room - 2, GRID.right - b.bubble.x - 1], [80, GRID.right - b.bubble.x, GRID.right - b.bubble.x]]) {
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
    expect(texts.length).toBeLessThanOrEqual(20); // about 16 strings; a line of two parts counts twice here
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

  it("opens a sheet with the same facts where the ROAD page is not built yet", () => {
    const sheet = (id) => {
      const { s, tap, went, texts, game } = openScreen(new MenuScene(), { state: { ...DONE, stars: 27 } });
      game.scenes = new Map([["menu", s]]);
      tap(id);
      expect(went).toEqual([]);
      return texts();
    };
    expect(sheet("stars")).toEqual(expect.arrayContaining(["STAR ROAD", "27 stars."]));
    expect(sheet("rail:road")).toContain("STAR ROAD");
    expect(sheet("today").filter((line) => /^(Done|\d+ of \d+) · /.test(line))).toHaveLength(3);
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
      [{ ...DONE, matches: 3 }, "daily", ["road", { tab: "today" }]],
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
    t += BRAND.blinkAtMs;
    expect(frame(s).texts).toEqual(["BLIND DUEL"]); // the dark, the wordmark, no control drawn
    t = 1000 + MOTION.brandMs + MOTION.shineMs + MOTION.dropMs;
    expect(frame(s).texts).toEqual(expect.arrayContaining(REST));
    expect(s.brand).toBeNull();
    s.onExit();
    s.onEnter(game, {});
    expect(s.brand).toBeNull(); // a second Home of the same start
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
    const { s, tap, game } = openScreen(new MenuScene(), { state: { ...DONE, matches: 3 } }); // the bubble: the Daily Duel, with its map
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
    expect(things()).toBe(0);
    expect(s.parts.size).toBeGreaterThanOrEqual(15); // the rail, the key, the card, the bar stay
  });

  it("counts the stars up after a match, and the hero hops once after a win", () => {
    const { s, game } = openScreen(new MenuScene(), { state: { ...DONE, stars: 10, matches: 3 } });
    s.onExit();
    const p = loadProgress();
    saveProgress({ ...p, stars: 14, wins: p.wins + 1, matches: p.matches + 1 });
    t += 5000;
    s.onEnter(game, { from: "game_over" });
    expect(s.won).toBe(true);
    expect(frame(s).texts).toContain("10");
    t += MOTION.revealMs + MOTION.slowMs + 1;
    const { texts } = frame(s);
    expect(texts).toContain("14");
    expect(texts).not.toContain("10");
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
});
