import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Game } from "../src/core/Game.js";
import { EventBus } from "../src/core/EventBus.js";
import { loadSettings, saveSettings } from "../src/config/settings.js";
import { COLORS, EASE, MOTION, designBoxTransform } from "../src/theme/tokens.js";

function installDomMocks() {
  const listeners = new Map();
  const ctxStub = new Proxy(
    {},
    {
      get(target, prop) {
        if (prop === "canvas") return undefined;
        if (typeof prop === "string") {
          return (...args) => undefined;
        }
        return undefined;
      },
      set() {
        return true;
      },
    }
  );
  ctxStub.setTransform = () => {};
  ctxStub.fillRect = () => {};

  class FakeCanvas {
    constructor() {
      this.style = {};
      this.width = 0;
      this.height = 0;
    }
    getContext() {
      return ctxStub;
    }
    getBoundingClientRect() {
      return { left: 0, top: 0 };
    }
    addEventListener() {}
    removeEventListener() {}
  }

  globalThis.HTMLCanvasElement = FakeCanvas;
  globalThis.window = {
    innerWidth: 1280,
    innerHeight: 720,
    devicePixelRatio: 1,
    addEventListener: (type, fn) => {
      listeners.set(type, fn);
    },
    removeEventListener: (type) => {
      listeners.delete(type);
    },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
  };
  return { FakeCanvas, listeners };
}

function makeScene(name, log) {
  return {
    onEnter: (game, transition) => {
      log.push(`${name}:enter:${transition?.to ?? name}`);
    },
    onExit: () => {
      log.push(`${name}:exit`);
    },
    update: () => {},
    render: () => {},
  };
}

describe("Game core lifecycle", () => {
  let mocks;

  beforeEach(() => {
    mocks = installDomMocks();
    vi.restoreAllMocks();
  });

  it("constructs on a canvas and emits game:start", () => {
    const canvas = new mocks.FakeCanvas();
    const game = new Game(canvas);
    const events = [];
    game.eventBus.on("game:start", () => events.push("start"));
    game.start();
    expect(game.running).toBe(true);
    expect(events).toEqual(["start"]);
    game.stop();
    expect(game.running).toBe(false);
  });

  it("routes Menu -> game -> pause -> game with resume payload intact", () => {
    const canvas = new mocks.FakeCanvas();
    const game = new Game(canvas);
    const log = [];
    game.registerScene("menu", makeScene("menu", log));
    game.registerScene("game", makeScene("game", log));
    game.registerScene("pause", makeScene("pause", log));

    const seen = [];
    game.eventBus.on("scene:switch", (t) => seen.push(t));

    expect(game.switchScene("menu")).toBe(true);
    expect(game.switchScene("game", { restart: true })).toBe(true);
    expect(game.switchScene("pause", { resume: true })).toBe(true);
    expect(game.switchScene("game", { resume: true })).toBe(true);

    expect(log).toEqual([
      "menu:enter:menu",
      "menu:exit",
      "game:enter:game",
      "game:exit",
      "pause:enter:pause",
      "pause:exit",
      "game:enter:game",
    ]);
    expect(seen).toHaveLength(4);
    expect(seen[3].payload).toMatchObject({ resume: true });
  });

  it("rejects unknown scenes and keeps the current one", () => {
    const canvas = new mocks.FakeCanvas();
    const game = new Game(canvas);
    game.registerScene("menu", makeScene("menu", []));
    game.switchScene("menu");
    expect(game.switchScene("nope")).toBe(false);
    expect(game.currentSceneName).toBe("menu");
  });

  it("real EventBus decouples publishers from subscribers", () => {
    const bus = new EventBus();
    const order = [];
    const off = bus.on("versus:kill", () => order.push("first"));
    bus.on("versus:kill", () => order.push("second"));
    bus.emit("versus:kill", {});
    off();
    bus.emit("versus:kill", {});
    expect(order).toEqual(["first", "second", "second"]);
  });
});

// Scene fade (DESIGN-DIRECTION.md 4): switchScene stays synchronous; after it, the frames of the new scene get a
// black overlay that fades 1 -> 0 over MOTION.fadeMs (outQuad) and the fighter canvas fades in with it.
// REDUCE FLASHING on: a cut, read at the moment of use.
describe("scene fade", () => {
  let mocks;
  let hero;
  let clock;

  // A 2D context that records every fill with the alpha and colour it was drawn with.
  function recordingCanvas(fills) {
    const stack = [];
    const ctx = {
      globalAlpha: 1,
      fillStyle: "",
      save() {
        stack.push({ globalAlpha: this.globalAlpha, fillStyle: this.fillStyle });
      },
      restore() {
        Object.assign(this, stack.pop());
      },
      setTransform() {},
      fillRect() {
        fills.push({ alpha: this.globalAlpha, color: this.fillStyle });
      },
    };
    return class extends mocks.FakeCanvas {
      getContext() {
        return ctx;
      }
    };
  }

  function startGame(fills, log = []) {
    const Canvas = recordingCanvas(fills);
    const game = new Game(new Canvas());
    game.registerScene("menu", { ...makeScene("menu", log), render: () => log.push("menu:render") });
    game.registerScene("settings", { ...makeScene("settings", log), render: () => log.push("settings:render") });
    return game;
  }

  // Fills of one frame after its clear-colour fill (the test scenes fill nothing): the overlay.
  const overlay = (fills) => fills.slice(1);

  beforeEach(() => {
    mocks = installDomMocks();
    vi.restoreAllMocks();
    const store = new Map();
    globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
    loadSettings({ systemReduce: false });
    hero = { style: {} };
    globalThis.document = { getElementById: (id) => (id === "hero-canvas" ? hero : null) };
    clock = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => clock);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete globalThis.document;
    delete globalThis.localStorage;
  });

  it("keeps switchScene synchronous and fades the new scene in from black", () => {
    const fills = [];
    const log = [];
    const game = startGame(fills, log);
    game.switchScene("menu");
    expect(game.switchScene("settings")).toBe(true);
    // Exit and enter ran before switchScene returned; nothing waits for the fade.
    expect(log).toEqual(["menu:enter:menu", "menu:exit", "settings:enter:settings"]);
    expect(game.currentSceneName).toBe("settings");

    game.render(0);
    expect(log.at(-1)).toBe("settings:render");
    expect(overlay(fills)).toEqual([{ alpha: 1, color: COLORS.bg }]);
    expect(hero.style.opacity).toBe("0");

    fills.length = 0;
    clock += MOTION.fadeMs / 2;
    game.render(0);
    const mid = 1 - EASE.outQuad(0.5);
    expect(overlay(fills)).toEqual([{ alpha: mid, color: COLORS.bg }]);
    expect(Number(hero.style.opacity)).toBeCloseTo(1 - mid, 3);

    fills.length = 0;
    clock += MOTION.fadeMs / 2;
    game.render(0);
    expect(overlay(fills)).toEqual([]);
    expect(hero.style.opacity).toBe("");
    expect(game.fadeStartMs).toBe(null);
  });

  it("starts the fade clock on the new scene's first frame, not at the switch", () => {
    const fills = [];
    const game = startGame(fills);
    game.switchScene("menu");
    clock += 300; // a slow first frame, longer than the whole fade
    game.render(0);
    expect(overlay(fills)).toEqual([{ alpha: 1, color: COLORS.bg }]);
    expect(hero.style.opacity).toBe("0");

    fills.length = 0;
    clock += MOTION.fadeMs;
    game.render(0);
    expect(overlay(fills)).toEqual([]);
    expect(hero.style.opacity).toBe("");
  });

  it("keys the fade on the frame time, not on the clock after the scene drew", () => {
    const fills = [];
    const game = startGame(fills);
    game.switchScene("menu");
    const frame = clock;
    clock += 40; // the scene's first draw was slow
    game.render(0, frame);
    expect(overlay(fills)).toEqual([{ alpha: 1, color: COLORS.bg }]);
    fills.length = 0;
    game.render(0, frame + MOTION.fadeMs);
    expect(overlay(fills)).toEqual([]);
    expect(hero.style.opacity).toBe("");
  });

  it("cuts without an overlay when REDUCE FLASHING is on, even when it is switched on mid-fade", () => {
    const fills = [];
    const game = startGame(fills);
    game.switchScene("menu");
    game.render(0);
    expect(overlay(fills)).toHaveLength(1);

    // The system asks for reduced motion (stored null follows it): the next frame is a cut.
    loadSettings({ systemReduce: true });
    fills.length = 0;
    clock += 10;
    game.render(0);
    expect(overlay(fills)).toEqual([]);
    expect(hero.style.opacity).toBe("");

    fills.length = 0;
    game.switchScene("settings");
    game.render(0);
    expect(overlay(fills)).toEqual([]);
    expect(hero.style.opacity).toBe("");
  });

  it("multiplies the fighter canvas opacity by the scene's own fade (the Home reveal), in every mode", () => {
    const fills = [];
    const game = startGame(fills);
    game.switchScene("menu");
    game.render(0);
    clock += MOTION.fadeMs; // the scene fade is over
    game.render(0);
    expect(hero.style.opacity).toBe("");
    game.currentScene.heroFade = 0.25;
    game.render(0);
    expect(hero.style.opacity).toBe("0.25");
    loadSettings({ systemReduce: true }); // REDUCE FLASHING cuts the scene fade, not the scene's own fade
    game.render(0);
    expect(hero.style.opacity).toBe("0.25");
    game.currentScene.heroFade = 1;
    game.render(0);
    expect(hero.style.opacity).toBe("");
  });

  it("writes the fighter canvas opacity only when it changes", () => {
    const game = startGame([]);
    let writes = 0;
    hero = { style: { set opacity(v) { writes += 1; } } };
    game.render(0); // no switch yet: nothing to fade, no write
    expect(writes).toBe(0);
    game.switchScene("menu");
    game.render(0);
    game.render(0); // same instant, same value
    expect(writes).toBe(1);
  });
});

// Result (DESIGN-DIRECTION.md 4 haptics table): a match won buzzes once with notification Success.
describe("result haptics", () => {
  beforeEach(() => {
    installDomMocks();
    const store = new Map();
    globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  });

  afterEach(() => {
    vi.doUnmock("../src/platform/haptics.js");
    vi.resetModules();
    delete globalThis.localStorage;
  });

  it.each([[true, 1], [false, 0]])("won %s -> win() called %i time(s)", async (won, calls) => {
    vi.resetModules();
    const win = vi.fn();
    vi.doMock("../src/platform/haptics.js", () => ({ win }));
    const { GameOverScene } = await import("../src/scenes/GameOverScene.js");
    const scene = new GameOverScene();
    const game = { viewWidth: 844, viewHeight: 390, dpr: 1, switchScene: vi.fn(), eventBus: { emit: vi.fn() } };
    const progress = { won, breakdown: [], starsFrom: 0, starsTo: 1, rankFrom: 0, rankTo: 0, unlocked: [] };
    scene.onEnter(game, { payload: { daily: false, map: "tower", botRank: 0, stats: {}, progress } });
    expect(win).toHaveBeenCalledTimes(calls);
    scene.onExit();
  });
});

// The rows of the stars on Result: 4 at most; goal rows fold into one row so the sum matches the road.
describe("result star rows", () => {
  beforeEach(() => installDomMocks());

  it("shows up to 4 rows as they are and folds the goals of a longer list into one row", async () => {
    const { starRows } = await import("../src/ui/resultParts.js");
    const goal = (label) => ({ label, stars: 2, goal: true });
    const four = [{ label: "PLAYED", stars: 1 }, goal("PLAY 3 MATCHES"), goal("WIN 5 ROUNDS"), goal("FIRE A FLARE")];
    expect(starRows(four)).toEqual(four);
    const six = [{ label: "WIN", stars: 3 }, { label: "WON 3-0", stars: 1 }, { label: "DAILY DUEL", stars: 5 }, ...four.slice(1)];
    const rows = starRows(six);
    expect(rows.map((r) => r.label)).toEqual(["WIN", "WON 3-0", "DAILY DUEL", "3 GOALS"]);
    const sum = (list) => list.reduce((n, r) => n + r.stars, 0);
    expect(sum(rows)).toBe(sum(six));
    expect(sum(rows)).toBe(15);
    // The Daily goal adds its stars to the DAILY DUEL row, so the Daily does not seem to pay twice.
    const daily = [{ label: "PLAYED", stars: 1 }, { label: "DAILY DUEL", stars: 2 }, goal("PLAY THE DAILY DUEL")];
    expect(starRows(daily)).toEqual([{ label: "PLAYED", stars: 1 }, { label: "DAILY DUEL", stars: 4 }]);
    // Any other goal keeps its own row when it fits: the player sees which goal paid.
    const flare = [{ label: "PLAYED", stars: 1 }, { label: "DAILY DUEL", stars: 2 }, goal("FIRE A FLARE")];
    expect(starRows(flare)).toEqual(flare);
    const both = [...daily, goal("FIRE A FLARE")];
    expect(starRows(both)).toEqual([{ label: "PLAYED", stars: 1 }, { label: "DAILY DUEL", stars: 4 }, goal("FIRE A FLARE")]);
    expect(sum(starRows(both))).toBe(sum(both));
    // With the Daily goal merged, the rest still fold only when they overflow.
    const many = [{ label: "WIN", stars: 3 }, { label: "WON 3-0", stars: 1 }, ...both.slice(1), goal("WIN 5 ROUNDS")];
    expect(starRows(many).map((r) => r.label)).toEqual(["WIN", "WON 3-0", "DAILY DUEL", "2 GOALS"]);
    expect(sum(starRows(many))).toBe(sum(many));
  });
});

// Keyboard on Result and Settings: a held key that repeats does nothing; Result waits out its input guard.
describe("result and settings keys", () => {
  let game;
  const key = (code, extra = {}) => ({ code, repeat: false, shiftKey: false, preventDefault: () => {}, ...extra });

  beforeEach(() => {
    installDomMocks();
    const store = new Map();
    globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
    game = { viewWidth: 844, viewHeight: 390, dpr: 1, switchScene: vi.fn(), eventBus: { emit: vi.fn() } };
  });

  afterEach(() => {
    delete globalThis.localStorage;
  });

  it("Result: keys and Back wait for the guard; Enter with no focus presses REMATCH; a repeat does nothing", async () => {
    const { RESULT_INPUT_GUARD_SECONDS } = await import("../src/config/constants.js");
    const { GameOverScene } = await import("../src/scenes/GameOverScene.js");
    const scene = new GameOverScene();
    const progress = { won: false, breakdown: [], starsFrom: 0, starsTo: 1, rankFrom: 0, rankTo: 0, unlocked: [] };
    scene.onEnter(game, { payload: { daily: false, map: "tower", botRank: 0, stats: {}, progress } });

    scene.onKeyDown(key("Enter"));
    scene.onKeyDown(key("Escape"));
    expect(scene.pending).toBe(null);
    expect(game.switchScene).not.toHaveBeenCalled();
    expect(scene.onBack()).toBe(true);

    scene.update(RESULT_INPUT_GUARD_SECONDS + 0.01);
    expect(scene.onBack()).toBe(false);
    scene.onKeyDown(key("Enter", { repeat: true }));
    expect(scene.pending).toBe(null);
    scene.onKeyDown(key("Enter"));
    expect(scene.focusId).toBe("rematch");
    expect(scene.pending?.id).toBe("rematch");

    scene.onKeyDown(key("Escape"));
    expect(game.switchScene).toHaveBeenCalledWith("menu");
    scene.onExit();
  });

  it("Settings: Tab and the arrows move focus, Enter presses it, a repeat does nothing", async () => {
    const { SettingsScene } = await import("../src/scenes/SettingsScene.js");
    const scene = new SettingsScene();
    scene.onEnter(game);

    scene.onKeyDown(key("Tab", { repeat: true }));
    expect(scene.focusId).toBe(null);
    scene.onKeyDown(key("Tab"));
    expect(scene.focusId).toBe("back");
    scene.onKeyDown(key("ArrowDown"));
    const next = scene.focusId;
    expect(next).not.toBe("back");
    scene.onKeyDown(key("Tab", { shiftKey: true }));
    expect(scene.focusId).toBe("back");

    scene.onKeyDown(key("Enter", { repeat: true }));
    expect(scene.pending).toBe(null);
    scene.onKeyDown(key("Enter"));
    expect(scene.pending?.id).toBe("back");
    scene.onExit();
  });
});

// Travel between menu places (harness/design/lobby.md 5, src/core/travel.js): Game queues it, copies the picture at
// the end of the frame, switches in the same task, and moves the copy away over the frames of the new scene.
describe("travel", () => {
  let mocks;
  let hero;
  let clock;
  let draws; // what the curtain canvas was asked to draw

  const RAIL = { x: 40, y: 96, r: 18 };

  function installDocument({ curtain = true } = {}) {
    draws = [];
    const stage = { insertBefore(el) { el.parentNode = stage; } };
    hero = { style: {}, width: 1280, height: 720, parentNode: stage, nextSibling: null, name: "hero" };
    const ctx = {
      globalAlpha: 1, globalCompositeOperation: "source-over", fillStyle: "",
      setTransform() {}, clearRect: () => draws.push(["clear"]), beginPath() {}, rect() {},
      drawImage(image) { draws.push(["copy", image.name ?? "game", this.globalCompositeOperation]); },
      arc: (x, y, r) => draws.push(["arc", x, y, r]),
      fill(rule) { draws.push(["fill", rule ?? "nonzero", this.globalCompositeOperation]); },
    };
    globalThis.document = {
      getElementById: (id) => (id === "hero-canvas" ? hero : null),
      ...(curtain ? { createElement: (tag) => ({ tag, style: {}, width: 0, height: 0, appendChild() {}, getContext: () => ctx }) } : {}),
    };
  }

  function startGame(log = [], extra = {}) {
    const game = new Game(new mocks.FakeCanvas());
    for (const name of ["menu", "hall", "workshop", "settings", "versus", "game_over", "book"]) {
      // every test scene draws a hero, as a page of the kit does (ScreenBase.renderHeroes)
      game.registerScene(name, { ...makeScene(name, log), render: (ctx, alpha, g) => { log.push(`${name}:render`); g.heroDrawn = true; }, ...(extra[name] ?? {}) });
    }
    game.canvas.parentNode = hero.parentNode;
    game.handleResize(); // 1280 x 720 at dpr 1
    return game;
  }

  // One frame: the clock moves on by ms and the game draws.
  const frame = (game, ms = 1000 / 60) => {
    clock += ms;
    game.render(0, clock);
  };
  const radii = () => draws.filter(([name]) => name === "arc").map(([, , , r]) => r);

  beforeEach(() => {
    mocks = installDomMocks();
    vi.restoreAllMocks();
    const store = new Map();
    globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
    loadSettings({ systemReduce: false });
    installDocument();
    clock = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => clock);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete globalThis.document;
    delete globalThis.localStorage;
  });

  it("waits for the end of the frame, then copies the picture and switches in one task, with no black", () => {
    const log = [];
    const game = startGame(log);
    game.switchScene("menu", { first: true });
    frame(game, 400); // the fade of the first scene is over
    frame(game, 400);
    log.length = 0;
    expect(game.travel("hall", { hero: "zip" }, { kind: "open", origin: RAIL })).toBe(true);
    expect([game.currentSceneName, game.travelling, log]).toEqual(["menu", true, []]); // nothing yet
    frame(game);
    // the old scene drew its last frame, the copy was taken, then exit and enter ran: all inside this render
    expect(log).toEqual(["menu:render", "menu:exit", "hall:enter:hall"]);
    expect(draws.filter(([name]) => name === "copy")).toEqual([["copy", "game", "source-over"], ["copy", "hero", "source-over"]]);
    expect([game.currentSceneName, game.currentPayload, game.travelling]).toEqual(["hall", { hero: "zip" }, true]);
    expect(game.fadeStartMs).toBeNull(); // no fade from black after a travel
    expect(hero.style.opacity ?? "").not.toBe("0");
  });

  it("hands the scenes what they need: the travel, and what the old scene was opened with", () => {
    const seen = [];
    const game = startGame([], { hall: { onEnter: (g, t) => seen.push(["enter", t]), onExit: (g, t) => seen.push(["exit", t]) } });
    game.switchScene("menu", { first: true });
    game.travel("hall", { hero: "zip" }, { kind: "open", origin: RAIL });
    frame(game);
    expect(seen).toEqual([["enter", { from: "menu", to: "hall", payload: { hero: "zip" }, fromPayload: { first: true }, travel: { kind: "open", origin: RAIL, ms: MOTION.travelMs } }]]);
    game.switchScene("menu");
    expect(seen[1][1]).toMatchObject({ from: "hall", to: "menu", fromPayload: { hero: "zip" }, travel: undefined });
  });

  it("answers false for a scene it does not have, and is the plain switch before the first scene", () => {
    const log = [];
    const game = startGame(log);
    expect(game.travel("nowhere", undefined, { kind: "open", origin: RAIL })).toBe(false);
    expect(game.travelling).toBe(false);
    expect(game.travel("menu", undefined, { kind: "open", origin: RAIL })).toBe(true);
    expect([game.currentSceneName, game.travelling]).toEqual(["menu", false]);
  });

  it("takes its kind from the menu tree when the caller names none", () => {
    const game = startGame();
    game.switchScene("menu");
    game.travel("settings"); // a place under the lobby: open; with no origin it is the cross-fade from the copy
    frame(game);
    expect([game.currentSceneName, game.travelStats.kind]).toEqual(["settings", "calm"]);
    game.switchScene("menu");
    expect(game.travel("versus")).toBe(true); // PLAY: the iris
    expect([game.currentSceneName, Boolean(game.iris)]).toEqual(["menu", true]);
  });

  it("draws the first frame of the new scene under the whole copy and starts the move one frame in", () => {
    const game = startGame();
    game.switchScene("menu");
    game.travel("hall", undefined, { kind: "open", origin: RAIL });
    frame(game); // the copy and the switch
    frame(game, 250); // a slow first frame of the hall: hidden
    expect(radii()).toEqual([]);
    expect(game.travelStats.firstFrameMs).toBe(0); // the work inside that frame (the clock of the test stood still)
    frame(game, 40); // the move starts here, one frame in at most
    const far = Math.hypot(1280 - RAIL.x, 720 - RAIL.y);
    const one = RAIL.r + (far - RAIL.r) * EASE.outQuad((1000 / 60) / MOTION.travelMs);
    expect(radii()).toHaveLength(1);
    expect(radii()[0] * 1).toBeCloseTo(one, 3); // device px at dpr 1
    expect(game.travelStats.holdMs).toBeCloseTo(290, 3);
  });

  it("opens the circle wider every frame and ends after its time, with the curtain put away", () => {
    const game = startGame();
    game.switchScene("menu");
    game.travel("hall", undefined, { kind: "open", origin: RAIL });
    frame(game);
    frame(game);
    for (let i = 0; i < 40 && game.travelling; i += 1) frame(game);
    const r = radii();
    expect(r.length).toBeGreaterThanOrEqual(16);
    expect(r.length).toBeLessThanOrEqual(18);
    for (let i = 1; i < r.length; i += 1) expect(r[i]).toBeGreaterThan(r[i - 1]);
    expect(draws.filter(([name]) => name === "fill").every(([, rule, op]) => rule === "nonzero" && op === "destination-out")).toBe(true);
    expect([game.travelling, game.curtain.shown, game.travelStats.done, game.travelStats.frames]).toEqual([false, false, true, r.length + 1]);
  });

  it("waits for a frame that comes late: the move goes on from where it was and never jumps", () => {
    const game = startGame();
    game.switchScene("menu");
    game.travel("hall", undefined, { kind: "open", origin: RAIL });
    frame(game);
    frame(game);
    frame(game);
    frame(game);
    frame(game, 300); // the picture stopped for 300 ms
    const r = radii();
    const far = Math.hypot(1280 - RAIL.x, 720 - RAIL.y);
    const at = (frames) => RAIL.r + (far - RAIL.r) * EASE.outQuad((frames * 1000) / 60 / MOTION.travelMs);
    expect(r).toHaveLength(3);
    expect(r[1]).toBeCloseTo(at(2), 3);
    expect(r[2]).toBeCloseTo(at(4), 3); // two frames on, not eighteen
    expect(game.travelling).toBe(true);
    expect(game.travelStats.waitedMs).toBeCloseTo(300 - 2000 / 60, 3);
    expect(game.travelStats.worstMs).toBeCloseTo(300, 3);
  });

  it("closes into the control the place was opened from, and forgets it for another way back", () => {
    const game = startGame([], { menu: { originOf: () => ({ x: 600, y: 300, width: 40, height: 40 }) } });
    game.switchScene("menu");
    game.travel("hall", undefined, { kind: "open", origin: RAIL });
    for (let i = 0; i < 30; i += 1) frame(game);
    draws.length = 0;
    game.travel("menu", undefined, { kind: "close" });
    frame(game);
    frame(game);
    frame(game);
    const arcs = draws.filter(([name]) => name === "arc");
    expect(arcs[0].slice(1, 3)).toEqual([RAIL.x, RAIL.y]); // the opener, not what originOf says
    expect(draws.filter(([name]) => name === "fill")[0]).toEqual(["fill", "evenodd", "destination-out"]);
    for (let i = 0; i < 30; i += 1) frame(game);
    const r = radii();
    for (let i = 1; i < r.length; i += 1) expect(r[i]).toBeLessThan(r[i - 1]);
    expect(game.travelling).toBe(false);
  });

  it("asks the new scene where its control is when no opener is on record, and cross-fades without one", () => {
    const asked = [];
    const game = startGame([], { menu: { originOf: (from, fromPayload) => { asked.push([from, fromPayload]); return from === "hall" ? { x: 100, y: 200, width: 60, height: 40 } : null; } } });
    game.switchScene("hall", { hero: "zip" }); // a deep link: nothing opened it
    game.travel("menu", undefined, { kind: "close" });
    frame(game);
    frame(game);
    frame(game);
    expect(asked).toEqual([["hall", { hero: "zip" }]]);
    // the design rect in CSS px of a 1280 x 720 view: scale 1280 / 891, the box is centred
    const t = { scale: Math.min(1280 / 891, 720 / 411) };
    const offsetX = (1280 - 891 * t.scale) / 2;
    const offsetY = (720 - 411 * t.scale) / 2;
    const arc = draws.find(([name]) => name === "arc");
    expect(arc[1]).toBeCloseTo(offsetX + 130 * t.scale, 3);
    expect(arc[2]).toBeCloseTo(offsetY + 220 * t.scale, 3);
    expect(game.travelStats.kind).toBe("close");

    game.switchScene("settings");
    draws.length = 0;
    game.travel("menu", undefined, { kind: "close" });
    frame(game);
    frame(game);
    frame(game);
    expect(asked.at(-1)[0]).toBe("settings");
    expect([game.travelStats.kind, radii()]).toEqual(["calm", []]);
    expect(Number(game.curtain.holder.style.opacity)).toBeLessThan(1);
  });

  it("with REDUCE FLASHING it goes from Result to a menu page and back with the cross-fade; a match stays a cut", () => {
    const game = startGame();
    game.switchScene("versus");
    const go = (name, o) => {
      const before = game.travelStats;
      game.travel(name, undefined, o);
      frame(game);
      const kind = game.travelStats === before ? "cut" : game.travelStats.kind;
      for (let i = 0; i < 14; i += 1) frame(game);
      expect([game.currentSceneName, game.travelling]).toEqual([name, false]);
      return kind;
    };
    const steps = [["game_over"], ["menu", { kind: "fade" }], ["game_over"], ["book", { kind: "fade" }], ["game_over", { kind: "fade" }], ["versus", { kind: "fade" }]];
    expect(steps.map((step) => go(...step))).toEqual(["cut", "cut", "cut", "cut", "cut", "cut"]); // the fade from black
    saveSettings({ reduceFlashing: true });
    expect(steps.map((step) => go(...step))).toEqual(["cut", "calm", "calm", "calm", "calm", "cut"]);
  });

  it("is a cross-fade from the copy with REDUCE FLASHING, and ends at once when it is switched on on the way", () => {
    const game = startGame();
    game.switchScene("menu");
    saveSettings({ reduceFlashing: true });
    game.travel("hall", undefined, { kind: "open", origin: RAIL });
    frame(game);
    expect([game.currentSceneName, game.travelStats.kind]).toEqual(["hall", "calm"]);
    frame(game);
    frame(game);
    expect(radii()).toEqual([]);
    const alpha = Number(game.curtain.holder.style.opacity);
    expect(alpha).toBeGreaterThan(0);
    expect(alpha).toBeLessThan(1);
    for (let i = 0; i < 12; i += 1) frame(game);
    expect(game.travelling).toBe(false);

    saveSettings({ reduceFlashing: false });
    game.travel("settings", undefined, { kind: "open", origin: RAIL });
    frame(game);
    frame(game);
    frame(game);
    expect([game.travelling, game.travelStats.kind]).toEqual([true, "open"]);
    saveSettings({ reduceFlashing: true });
    frame(game);
    expect([game.travelling, game.curtain.shown]).toEqual([false, false]);
  });

  it("is the plain switch, at once, for a fade, without a curtain, and with travelMode off", () => {
    const log = [];
    let game = startGame(log);
    game.switchScene("menu");
    expect(game.travel("versus", undefined, { kind: "fade" })).toBe(true);
    expect([game.currentSceneName, game.travelling, game.fadeStartMs === null]).toEqual(["versus", false, false]);

    game.switchScene("menu");
    game.travelMode = "off";
    game.travel("hall", undefined, { kind: "open", origin: RAIL });
    expect([game.currentSceneName, game.travelling]).toEqual(["hall", false]);

    installDocument({ curtain: false }); // a document that cannot make the curtain
    game = startGame(log);
    game.switchScene("menu");
    game.travel("hall", undefined, { kind: "open", origin: RAIL });
    expect([game.currentSceneName, game.travelling, game.curtain.ok]).toEqual(["hall", false, false]);
  });

  it("makes the curtain at the first travel that copies, never for a fade", () => {
    const game = startGame();
    game.switchScene("menu");
    game.travel("versus", undefined, { kind: "fade" });
    expect(game.curtain).toBeUndefined();
    game.switchScene("menu");
    game.travel("hall", undefined, { kind: "open", origin: RAIL });
    expect(game.curtain.ok).toBe(true);
  });

  it("leaves the hero canvas out of the copy when no hero was drawn, and with travelMode nohero", () => {
    let drawsHero = false;
    const game = startGame([], { menu: { render: (ctx, alpha, g) => { g.heroDrawn = drawsHero; } } });
    game.switchScene("menu");
    frame(game, 400);
    frame(game, 400);
    const copies = () => draws.filter(([name]) => name === "copy").map(([, what]) => what);
    game.travel("hall", undefined, { kind: "open", origin: RAIL });
    frame(game);
    expect(copies()).toEqual(["game"]);
    game.switchScene("menu");
    draws.length = 0;
    drawsHero = true;
    game.travelMode = "nohero";
    game.travel("hall", undefined, { kind: "open", origin: RAIL });
    frame(game);
    expect(copies()).toEqual(["game"]);
  });

  it("takes no touch in the frame it waits for its copy and during an iris, and gives touch back after the switch", () => {
    const downs = [];
    const scene = { handlePointerDown: () => { downs.push("down"); return true; } };
    const game = startGame([], { menu: scene, hall: scene });
    const event = { clientX: 600, clientY: 300, pointerId: 1, preventDefault() {} };
    game.switchScene("menu");
    game.handlePointerDown(event);
    game.travel("hall", undefined, { kind: "open", origin: RAIL });
    game.handlePointerDown(event); // queued: dropped
    frame(game);
    game.handlePointerDown({ ...event, clientX: 300 }); // the hall owns it, while the circle still opens
    expect([downs.length, game.travelling]).toEqual([2, true]);
    game.travel("versus", undefined, { kind: "iris", origin: RAIL });
    game.handlePointerDown(event);
    frame(game);
    game.handlePointerDown(event);
    expect(downs.length).toBe(2);
  });

  describe("taps that come in twos and threes", () => {
    const T = designBoxTransform(1280, 720);
    const KEY = { x: (560 - T.offsetX) / T.scale, y: (280 - T.offsetY) / T.scale, width: 100 / T.scale, height: 40 / T.scale }; // 560..660, 280..320 in CSS px
    let downs;
    // A tap at 600, 300 on a control that opens `to` from `from`; act(game) in place of it. Then `tap` is a touch of its own.
    const open = (to, { from = "menu", back = false, plain = false, key = false, act } = {}) => {
      downs = [];
      const place = (name) => ({ handlePointerDown: ({ x, echo }) => { downs.push(`${name} ${x}${echo ? " echo" : ""}`); return true; }, isBackAt: () => back });
      const game = startGame([], Object.fromEntries(["menu", "hall", "workshop", "versus"].map((name) => [name, place(name)])));
      const tap = (x, y = 300, timeStamp) => game.handlePointerDown({ clientX: x, clientY: y, pointerId: 1, timeStamp, preventDefault() {} });
      const wait = (ms) => { for (let t = 0; t < ms; t += 1000 / 60) frame(game); };
      game.switchScene(from);
      tap(600);
      if (!key) game.currentScene.fired = { id: "key", touch: KEY }; // the kit says so while the action of a control runs
      const scene = game.currentScene;
      if (act) act(game);
      else if (plain) game.switchScene(to);
      else game.travel(to, undefined, { kind: "open", origin: RAIL });
      scene.fired = null;
      frame(game);
      downs = [];
      return { game, tap, wait };
    };

    it("marks the second one near the first, on the control that opened the place or a thumb's slip beside it", () => {
      const o = open("hall");
      o.tap(604);
      o.tap(604, 328); // 8 design px
      expect(downs).toEqual(["hall 604 echo", "hall 604 echo"]);
      o.tap(604, 336); // near, but on what lies under that control
      o.tap(400);
      expect(downs.slice(2)).toEqual(["hall 604", "hall 400"]);
      o.wait(500);
      o.tap(604);
      expect(downs.at(-1)).toBe("hall 604"); // half a second later it is a tap of its own
    });

    it("marks the third and the fourth too, until a moment went by without one", () => {
      const o = open("hall");
      for (let i = 0; i < 4; i += 1) {
        o.wait(250);
        o.tap(602);
      }
      expect(downs).toEqual(Array(4).fill("hall 602 echo"));
      o.wait(400);
      o.tap(602);
      expect(downs.at(-1)).toBe("hall 602");
    });

    it("goes by the time a finger came down, not by when a slow frame let it be read", () => {
      let o = open("hall");
      const at = performance.now();
      o.wait(900); // one long frame: the tap of 200 ms after the first waits all the while
      o.tap(604, 300, at + 200);
      expect(downs).toEqual(["hall 604 echo"]);
      o.tap(604, 300, at + 600); // 400 ms after that one
      expect(downs.at(-1)).toBe("hall 604");
      for (const stamp of [0, undefined, at + 1e9]) { // a clock of another kind counts for nothing
        o = open("hall");
        o.wait(900);
        o.tap(604, 300, stamp);
        expect(downs).toEqual(["hall 604"]);
      }
    });

    it("never marks one on BACK, one in a match, or one after a key or Android Back", () => {
      let o = open("hall", { back: true });
      o.tap(604);
      expect(downs).toEqual(["hall 604"]);
      o = open("versus", { plain: true });
      o.tap(604);
      expect(downs).toEqual(["versus 604"]);
      o = open("hall", { key: true });
      o.tap(604);
      expect(downs).toEqual(["hall 604"]);
      o = open("hall");
      o.game.switchScene("menu"); // Android Back at once
      o.tap(604);
      expect(downs).toEqual(["menu 604"]);
    });

    it("guards the way out of a match, and a card that opens on the same page", () => {
      let o = open("menu", { from: "versus", plain: true });
      o.tap(604);
      expect(downs).toEqual(["menu 604 echo"]); // PLAY may lie under QUIT TO HOME
      o = open(null, { act: (game) => game.guardTap() });
      o.tap(604);
      o.wait(400);
      o.tap(604);
      expect(downs).toEqual(["menu 604 echo", "menu 604"]);
    });
  });

  it("keeps the first of two travels asked for in one frame", () => {
    const game = startGame();
    game.switchScene("menu");
    expect(game.travel("hall", undefined, { kind: "open", origin: RAIL })).toBe(true);
    expect(game.travel("settings", undefined, { kind: "open", origin: RAIL })).toBe(true);
    frame(game);
    expect(game.currentSceneName).toBe("hall");
  });

  it("starts a fast BACK from the picture on screen: the copy goes under what is left, and the circle turns where it was", () => {
    const game = startGame();
    game.switchScene("menu");
    game.travel("hall", undefined, { kind: "open", origin: RAIL });
    for (let i = 0; i < 8; i += 1) frame(game);
    const before = radii().at(-1);
    draws.length = 0;
    game.travel("menu", undefined, { kind: "close" });
    frame(game);
    expect(draws.filter(([name]) => name === "copy").map(([, what, op]) => [what, op])).toEqual([["hero", "destination-over"], ["game", "destination-over"]]);
    expect(draws.some(([name]) => name === "clear")).toBe(false);
    frame(game);
    frame(game);
    const after = radii();
    expect(after[0]).toBeLessThan(before);
    expect(after[0]).toBeGreaterThan(before * 0.8); // from the radius it had, not from the far corner
    for (let i = 0; i < 30; i += 1) frame(game);
    expect([game.currentSceneName, game.travelling]).toEqual(["menu", false]);
  });

  it("closes the iris for its time while the old scene goes on, then switches plainly and the match fades in", () => {
    const log = [];
    const game = startGame(log);
    game.switchScene("menu");
    frame(game, 400);
    frame(game, 400);
    log.length = 0;
    expect(game.travel("versus", { level: 4 }, { kind: "iris", origin: { x: 250, y: 190 }, lit: true })).toBe(true);
    const mul = [];
    for (let ms = 0; ms < MOTION.irisMs - 1; ms += 1000 / 60) {
      frame(game);
      mul.push(game.heroMul);
      expect([game.currentSceneName, game.travelling]).toEqual(["menu", true]);
    }
    expect(log.every((line) => line === "menu:render")).toBe(true);
    expect(mul[0]).toBe(1);
    expect(mul.at(-1)).toBeLessThan(1); // the lit hero goes dark over the last part
    for (let i = 1; i < mul.length; i += 1) expect(mul[i]).toBeLessThanOrEqual(mul[i - 1]);
    frame(game);
    frame(game);
    expect([game.currentSceneName, game.currentPayload, game.travelling, game.heroMul]).toEqual(["versus", { level: 4 }, false, 1]);
    expect(game.fadeStartMs).not.toBeNull(); // the match's own fade from black
  });

  it("paints the dark of an iris on the curtain, over the heroes, when no hero stays lit", () => {
    const game = startGame();
    game.switchScene("menu");
    game.travel("versus", undefined, { kind: "iris", origin: { x: 700, y: 600 } });
    frame(game);
    frame(game);
    expect(game.curtain.shown).toBe(true);
    expect(draws.filter(([name]) => name === "fill").at(-1)).toEqual(["fill", "evenodd", "source-over"]);
    expect(draws.find(([name]) => name === "arc").slice(1, 3)).toEqual([700, 600]);
    expect(game.heroMul).toBe(1);
    for (let i = 0; i < 20; i += 1) frame(game);
    expect([game.currentSceneName, game.curtain.shown]).toEqual(["versus", false]);
  });

  it("paints the dark of an iris on the curtain too while another travel still runs (MAP, then PLAY at once)", () => {
    for (const kind of ["open", "close", "slide"]) {
      installDocument();
      const game = startGame();
      game.switchScene("menu");
      if (kind === "close") {
        game.travel("hall", undefined, { kind: "open", origin: RAIL });
        for (let i = 0; i < 40; i += 1) frame(game);
      }
      game.travel(kind === "close" ? "menu" : "hall", undefined, { kind, origin: kind === "close" ? undefined : RAIL });
      for (let i = 0; i < 6; i += 1) frame(game);
      expect(game.run?.kind, "the first travel is not over").toBe(kind);
      draws.length = 0;
      expect(game.travel("versus", undefined, { kind: "iris", origin: { x: 640, y: 360 } }), kind).toBe(true);
      frame(game);
      frame(game);
      // the dark lies over the canvas of the heroes, so no hero stands in the black
      expect([game.iris?.over, game.run, game.curtain.shown, game.heroMul], kind).toEqual([true, null, true, 1]);
      expect(draws.filter(([name]) => name === "fill").at(-1), kind).toEqual(["fill", "evenodd", "source-over"]);
      expect(draws.find(([name]) => name === "arc").slice(1, 3), kind).toEqual([640, 360]);
      // what is left of the copy of an open stays under the dark; it is not wiped away in one frame
      expect(draws.some(([name]) => name === "clear"), kind).toBe(kind !== "open");
      for (let i = 0; i < 25; i += 1) frame(game);
      expect([game.currentSceneName, game.travelling, game.curtain.shown], kind).toEqual(["versus", false, false]);
      game.endTravel();
    }
  });

  it("cross-fades into the match when REDUCE FLASHING is on, and gives the memory of the copy back", () => {
    const game = startGame();
    game.switchScene("menu");
    saveSettings({ reduceFlashing: true });
    expect(game.travel("versus", undefined, { kind: "iris", origin: RAIL })).toBe(true);
    frame(game);
    expect([game.currentSceneName, game.run?.kind, game.curtain.shown]).toEqual(["versus", "calm", true]);
    for (let i = 0; i < 20; i += 1) frame(game);
    expect([game.travelling, game.curtain.shown, game.curtain.canvas.width]).toEqual([false, false, 1]);
  });

  // The end of a close: the hero of the place lands when the edge passes it, the control it closed into pops.
  const landing = (events, calmly = false) => {
    const lobby = { heroSpot: () => ({ x: 640, y: 360 }), heroLands: () => events.push(["lands", clock]), closedInto: (at) => events.push(["pops", clock, at.x]), handlePointerDown: () => true };
    const game = startGame([], { menu: lobby });
    game.switchScene("menu");
    game.travel("hall", undefined, { kind: "open", origin: RAIL });
    for (let i = 0; i < 40; i += 1) frame(game);
    expect(events).toEqual([]);
    if (calmly) saveSettings({ reduceFlashing: true });
    game.travel("menu", undefined, { kind: "close" });
    return game;
  };

  it("lands the hero and pops the control at the end of a close, once each", () => {
    const events = [];
    const game = landing(events);
    for (let i = 0; i < 60; i += 1) frame(game);
    expect(events.map(([what]) => what)).toEqual(["lands", "pops"]);
    expect(events[0][1]).toBeLessThan(events[1][1]);
    expect(events[1][2]).toBe(RAIL.x);
  });

  it("does neither with REDUCE FLASHING, nor after the player touched the screen on the way", () => {
    const events = [];
    const quiet = landing(events, true);
    for (let i = 0; i < 60; i += 1) frame(quiet);
    saveSettings({ reduceFlashing: false });
    const game = landing(events);
    frame(game);
    game.handlePointerDown({ clientX: 600, clientY: 300, pointerId: 1, preventDefault() {} });
    for (let i = 0; i < 60; i += 1) frame(game);
    expect([game.currentSceneName, events]).toEqual(["menu", []]);
  });

  it("holds the whole copy over a place that was never drawn until frames come on time, 300 ms at most", () => {
    const start = (drawn) => {
      const game = startGame([], { hall: { drawn } });
      game.switchScene("menu");
      game.travel("hall", undefined, { kind: "open", origin: RAIL });
      frame(game);
      draws.length = 0;
      return game;
    };
    const moves = (game, gaps) => gaps.map((ms) => { frame(game, ms); return radii().length > 0; });
    const F = 1000 / 60;
    expect(moves(start(true), [F, F, F])).toEqual([false, true, true]);
    expect(moves(start(false), [F, F, 200, F, F, F, F])).toEqual([false, false, false, false, false, false, true]);
    const slow = start(false); // a phone that never comes on time: the move starts all the same
    expect(moves(slow, [F, 100, 100, 100, 100]).at(-1)).toBe(true);
    // a tab does not wait, a calm one neither: the lit word of the bar would be ahead of its page
    for (const reduceFlashing of [false, true]) {
      saveSettings({ reduceFlashing });
      const tab = startGame([], { workshop: { drawn: false } });
      tab.switchScene("menu");
      tab.travel("workshop", undefined, { kind: "slide", region: { x: 0, y: 80, width: 1280, height: 600 } });
      frame(tab);
      expect([tab.run.kind, tab.run.cold]).toEqual([reduceFlashing ? "calm" : "slide", 0]);
    }
  });

  it("ends a travel when the scene is switched plainly, and gives the memory of the copy back", () => {
    const game = startGame();
    game.switchScene("menu");
    game.travel("hall", undefined, { kind: "open", origin: RAIL });
    frame(game);
    frame(game);
    game.switchScene("versus");
    expect([game.travelling, game.curtain.shown, game.curtain.canvas.width]).toEqual([false, false, 1]);
    game.switchScene("menu");
    game.travel("hall", undefined, { kind: "open", origin: RAIL }); // queued, then switched away
    game.switchScene("settings");
    frame(game);
    expect([game.currentSceneName, game.travelling]).toEqual(["settings", false]);
  });

  it("does not live through a new size of the screen: a waiting one goes plainly, the openers are forgotten", () => {
    const game = startGame([], { menu: { originOf: () => null } });
    game.switchScene("menu");
    game.travel("hall", undefined, { kind: "open", origin: RAIL });
    for (let i = 0; i < 4; i += 1) frame(game);
    game.handleResize();
    expect([game.travelling, game.curtain.shown, game.origins.size]).toEqual([false, false, 0]);
    game.travel("menu", undefined, { kind: "close" }); // the opener is gone: the lobby is asked, and has none
    frame(game);
    expect(game.travelStats.kind).toBe("calm");
    for (let i = 0; i < 12; i += 1) frame(game);
    game.travel("settings", undefined, { kind: "open", origin: RAIL });
    game.handleResize();
    expect([game.currentSceneName, game.travelling]).toEqual(["settings", false]);
  });

  it("goes on when the new scene throws in its onEnter: it is reported, and the loop lives", () => {
    const errors = [];
    vi.spyOn(console, "error").mockImplementation(() => {});
    const game = startGame([], { hall: { onEnter: () => { throw new Error("broken place"); } } });
    game.eventBus.on("scene:error", (e) => errors.push(e.scene));
    game.switchScene("menu");
    game.travel("hall", undefined, { kind: "open", origin: RAIL });
    expect(() => frame(game)).not.toThrow();
    expect([errors, game.travelling]).toEqual([["hall"], false]);
  });

  it("changes a page in place for a slide: no scene is left or entered, and the copy slides away", () => {
    const log = [];
    const game = startGame(log);
    game.switchScene("menu", { tab: "a" });
    log.length = 0;
    let changed = 0;
    game.travel("menu", { tab: "b" }, { kind: "slide", dir: -1, region: { x: 300, y: 80, width: 500, height: 290 }, change: () => { changed += 1; } });
    frame(game);
    expect([changed, game.currentPayload, log.filter((l) => !l.endsWith(":render"))]).toEqual([1, { tab: "b" }, []]);
    expect(game.curtain.holder.style).toMatchObject({ left: "300px", top: "80px", width: "500px", height: "290px" });
    frame(game);
    frame(game);
    frame(game);
    expect(game.curtain.canvas.style.transform).toMatch(/^translate\(-\d+(\.\d+)?px, 0px\)$/);
    for (let i = 0; i < 20; i += 1) frame(game);
    expect(game.travelling).toBe(false);
  });

  it("does a little work ahead when the lobby rests, never while a place travels, and drops a job that throws", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const game = startGame();
    game.switchScene("menu");
    const ran = [];
    game.idleJobs.add((now) => { ran.push(["a", now]); return false; });
    game.idleJobs.add((now) => { ran.push(["b", now]); return true; });
    game.idleJobs.add(() => { ran.push(["c"]); return true; });
    expect(game.idleWork(5)).toBe(true);
    expect(ran).toEqual([["a", 5], ["b", 5]]); // one piece of work a call
    game.travel("hall", undefined, { kind: "open", origin: RAIL });
    expect(game.idleWork(6)).toBe(false);
    expect(ran).toHaveLength(2);
    for (let i = 0; i < 30; i += 1) frame(game);
    const bad = () => { throw new Error("no"); };
    game.idleJobs.clear();
    game.idleJobs.add(bad);
    expect(game.idleWork(7)).toBe(false);
    expect(game.idleJobs.has(bad)).toBe(false);
  });
});
