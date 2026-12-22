import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Game } from "../src/core/Game.js";
import { EventBus } from "../src/core/EventBus.js";
import { loadSettings } from "../src/config/settings.js";
import { COLORS, EASE, MOTION } from "../src/theme/tokens.js";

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

// Result STARS panel: 4 rows at most; goal rows fold into one row so the sum matches the road.
describe("result star rows", () => {
  beforeEach(() => installDomMocks());

  it("shows up to 4 rows as they are and folds the goals of a longer list into one row", async () => {
    const { starRows } = await import("../src/scenes/GameOverScene.js");
    const goal = (label) => ({ label, stars: 2, goal: true });
    const four = [{ label: "PLAYED", stars: 1 }, goal("PLAY 3 DUELS"), goal("WIN 5 ROUNDS"), goal("FIRE A FLARE")];
    expect(starRows(four)).toEqual(four);
    const six = [{ label: "WIN", stars: 3 }, { label: "FLAWLESS", stars: 1 }, { label: "DAILY DUEL", stars: 5 }, ...four.slice(1)];
    const rows = starRows(six);
    expect(rows.map((r) => r.label)).toEqual(["WIN", "FLAWLESS", "DAILY DUEL", "3 GOALS"]);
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
    const many = [{ label: "WIN", stars: 3 }, { label: "FLAWLESS", stars: 1 }, ...both.slice(1), goal("WIN 5 ROUNDS")];
    expect(starRows(many).map((r) => r.label)).toEqual(["WIN", "FLAWLESS", "DAILY DUEL", "2 GOALS"]);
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
