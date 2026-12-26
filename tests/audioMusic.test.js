import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EventBus } from "../src/core/EventBus.js";
import { AudioManager, UI_SILENT, uiClickSound, uiSound } from "../src/audio/AudioManager.js";
import { SFX, VOICE_PEAK } from "../src/audio/synthAudio.js";
import { FAMILY, getMember } from "../src/hero/dots/family/index.js";
import { creatureSfx, voiceSfx } from "../src/hero/lantern/voices.js";
import { MusicManager } from "../src/audio/MusicManager.js";
import { SCENES } from "../src/core/nav.js";

// Minimal WebAudio stand-in. Counts node creation so tests can see when a
// loop or an SFX really hits the graph.
function createFakeAudioContext() {
  const counts = { oscillators: 0, bufferSources: 0 };
  const param = (value = 0) => ({
    value,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    setTargetAtTime() {},
    cancelScheduledValues() {},
  });
  const node = (extra = {}) => ({
    connect(target) {
      return target;
    },
    disconnect() {},
    start() {},
    stop() {},
    ...extra,
  });
  const ctx = {
    counts,
    currentTime: 0,
    sampleRate: 48000,
    state: "running",
    destination: node(),
    resume: () => Promise.resolve(),
    createGain: () => node({ gain: param(1) }),
    createOscillator() {
      counts.oscillators += 1;
      return node({ type: "sine", frequency: param(440), detune: param(0) });
    },
    createBufferSource() {
      counts.bufferSources += 1;
      return node({ buffer: null });
    },
    createBiquadFilter: () => node({ type: "lowpass", frequency: param(350), Q: param(1) }),
    createDelay: () => node({ delayTime: param(0) }),
    createBuffer: (channels, length) => ({ getChannelData: () => new Float32Array(length) }),
    createWaveShaper: () => node({ curve: null, oversample: "none" }),
    createStereoPanner: () => node({ pan: param(0) }),
  };
  return ctx;
}

describe("MusicManager synth loops", () => {
  let infoSpy;

  beforeEach(() => {
    vi.useFakeTimers();
    infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
  });

  afterEach(() => {
    infoSpy.mockRestore();
    vi.useRealTimers();
  });

  it("starts bgm_menu then bgm_battle on scene switches", () => {
    const bus = new EventBus();
    const ctx = createFakeAudioContext();
    const music = new MusicManager(bus, { audioContextFactory: () => ctx });
    music.subscribe();

    bus.emit("scene:switch", { to: "menu", name: "menu" });
    expect(music.currentTrack).toBe("bgm_menu");
    const afterMenu = ctx.counts.oscillators;
    expect(afterMenu).toBeGreaterThan(0);

    // The lookahead scheduler keeps adding notes while the loop runs.
    vi.advanceTimersByTime(100);
    expect(ctx.counts.oscillators).toBeGreaterThan(afterMenu);

    bus.emit("scene:switch", { to: "versus", name: "versus" });
    expect(music.currentTrack).toBe("bgm_battle");
    expect(infoSpy.mock.calls.map((c) => c[0])).toEqual([
      "[MusicManager] playing bgm_menu",
      "[MusicManager] playing bgm_battle",
    ]);

    music.dispose();
    expect(music.currentTrack).toBe(null);
  });

  it("plays the menu music in every place of the menu tree, also straight after a Result", () => {
    const bus = new EventBus();
    const music = new MusicManager(bus, { audioContextFactory: () => createFakeAudioContext() });
    music.subscribe();
    const own = { versus: "bgm_battle", game_over: "bgm_gameover" };
    const go = (to) => {
      bus.emit("scene:switch", { to, name: to });
      return music.currentTrack;
    };
    for (const name of SCENES) {
      expect(go("game_over"), "Result").toBe(own.game_over);
      expect(go(name), `Result, then ${name}`).toBe(own[name] ?? "bgm_menu");
    }
    // from page to page the same loop goes on
    go("menu");
    infoSpy.mockClear();
    for (const name of SCENES) if (!own[name]) go(name);
    expect(infoSpy).not.toHaveBeenCalled();
    music.dispose();
  });

  it("stops the loop when disabled and restarts it when re-enabled", () => {
    const bus = new EventBus();
    const ctx = createFakeAudioContext();
    const music = new MusicManager(bus, { audioContextFactory: () => ctx });
    music.subscribe();

    bus.emit("scene:switch", { to: "versus", name: "versus" });
    expect(music.currentTrack).toBe("bgm_battle");

    music.setEnabled(false);
    expect(music.currentTrack).toBe(null);
    const idle = ctx.counts.oscillators;
    vi.advanceTimersByTime(500);
    expect(ctx.counts.oscillators).toBe(idle);

    music.setEnabled(true);
    expect(music.currentTrack).toBe("bgm_battle");
    expect(ctx.counts.oscillators).toBeGreaterThan(idle);

    music.dispose();
  });

  it("waits for unlock before starting and scales pause gain to half", () => {
    const bus = new EventBus();
    const ctx = createFakeAudioContext();
    const music = new MusicManager(bus, { audioContextFactory: () => ctx, unlocked: false });
    music.subscribe();

    // Without HTML Audio in this environment, unlock() completes synchronously
    // on the first scene switch, so the pending track starts right away.
    bus.emit("scene:switch", { to: "pause", name: "pause" });
    expect(music.currentTrack).toBe("bgm_pause");
    expect(music.trackGain.gain.value).toBe(0.5);

    music.dispose();
  });
});

describe("AudioManager synth SFX", () => {
  let infoSpy;

  beforeEach(() => {
    infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
  });

  afterEach(() => {
    infoSpy.mockRestore();
  });

  it("plays bullet_fired only after unlock and not when disabled", () => {
    const bus = new EventBus();
    const ctx = createFakeAudioContext();
    const audio = new AudioManager(bus, { audioContextFactory: () => ctx, unlocked: false });
    audio.subscribe();

    bus.emit("bullet_fired", {});
    expect(ctx.counts.oscillators).toBe(0);

    audio.unlock();
    expect(audio.unlocked).toBe(true);
    bus.emit("bullet_fired", {});
    expect(ctx.counts.oscillators).toBeGreaterThan(0);
    expect(infoSpy).toHaveBeenCalledWith("[AudioManager] synth SFX ready");

    const played = ctx.counts.oscillators;
    audio.setEnabled(false);
    bus.emit("bullet_fired", {});
    expect(ctx.counts.oscillators).toBe(played);
    expect(audio.masterGain.gain.value).toBe(0);

    audio.setEnabled(true);
    expect(audio.masterGain.gain.value).toBe(1);
    bus.emit("versus:kill", {});
    expect(ctx.counts.oscillators).toBeGreaterThan(played);

    audio.dispose();
  });
});

describe("menu sound family (A-17)", () => {
  it("maps confirm and back sources and leaves the rest to the tick", () => {
    for (const source of ["play", "start_game", "resume", "pause_resume", "rematch"]) {
      expect(uiClickSound(source)).toBe("confirm");
    }
    for (const source of ["quit", "versus_exit", "menu"]) {
      expect(uiClickSound(source)).toBe("back");
    }
    expect(uiClickSound("sound")).toBeNull();
    expect(uiClickSound(undefined)).toBeNull();
    expect(typeof SFX.confirm).toBe("function");
    expect(typeof SFX.back).toBe("function");
  });
});

// harness/design/lobby.md 7: a kit control may wish its sound; the way back sounds like the way back.
describe("menu sounds by wish (T-360)", () => {
  const WISHES = ["pod_open", "back", "confirm", "click", "pod_locked"];

  it("has every voice the menu names, and BACK and HOME go back", () => {
    for (const name of WISHES) expect(typeof SFX[name], name).toBe("function");
    expect(uiClickSound("back")).toBe("back");
    expect(uiClickSound("home")).toBe("back");
    expect(uiClickSound("door:hall")).toBeNull();
  });

  it("plays the sound a control wishes, else the rule of its id, else the tick", () => {
    for (const sound of WISHES) expect(uiSound({ source: "rail:map", sound })).toBe(sound);
    expect(uiSound({ source: "play", sound: "pod_open" })).toBe("pod_open"); // the wish wins over the id
    expect(uiSound({ source: "rail:map", sound: "coin" })).toBe("coin"); // any voice of the synth
    expect(uiSound({ source: "play" })).toBe("confirm");
    expect(uiSound({ source: "back" })).toBe("back");
    expect(uiSound({ source: "tab:today" })).toBe("click");
    expect(uiSound(undefined)).toBe("click");
    expect(uiSound({ source: "tab:today" }, "jump")).toBe("jump"); // the tick of this manager
    // A wish that is no sound falls back to the rule; "none" is silence.
    for (const sound of ["nothing", "", 7, {}, "constructor", "toString"]) {
      expect(uiSound({ source: "back", sound }), String(sound)).toBe("back");
      expect(uiSound({ source: "chip", sound }), String(sound)).toBe("click");
    }
    expect(UI_SILENT).toBe("none");
    expect(uiSound({ source: "play", sound: UI_SILENT })).toBeNull();
  });

  it("sounds once per click, by the wish; a silent click leaves the sound to its scene", () => {
    const bus = new EventBus();
    const audio = new AudioManager(bus, { unlocked: true });
    const played = [];
    audio.play = (name, wait = 0) => { if (name) played.push(wait ? [name, wait] : name); };
    audio.subscribe();
    const heard = (...events) => {
      played.length = 0;
      audio.lastUiClickMs = Number.NEGATIVE_INFINITY;
      for (const [name, payload] of events) bus.emit(name, payload);
      return [...played];
    };
    expect(heard(["ui_click", { source: "rail:heroes", sound: "pod_open" }])).toEqual(["pod_open"]);
    expect(heard(["ui_click", { source: "back" }])).toEqual(["back"]);
    expect(heard(["ui_click", { source: "daily", sound: "pod_locked" }])).toEqual(["pod_locked"]);
    expect(heard(["ui_click", { source: "tab:today" }])).toEqual(["click"]);
    // PLAY and the action it starts both click in one frame: one sound, the first.
    expect(heard(["ui_click", { source: "play" }], ["ui_click", { source: "start_game" }])).toEqual(["confirm"]);
    expect(heard(["ui_click", { source: "rail:map", sound: "pod_open" }], ["ui_click", { source: "menu" }])).toEqual(["pod_open"]);
    // The scene plays its own voice in the same frame: the click is silent and takes nothing away from it.
    expect(heard(["ui_click", { source: "pod:dot", sound: "none" }], ["tower:sfx", { name: "pod_open" }])).toEqual(["pod_open"]);
    expect(heard(["ui_click", { source: "pod:gulp", sound: "none" }], ["ui_click", { source: "back" }])).toEqual(["back"]);
    expect(heard(["tower:sfx", { name: "coin", wait: 0.06 }])).toEqual([["coin", 0.06]]);
    audio.dispose();
  });

  it("a silent click still unlocks the sound: the first touch may be on such a control", () => {
    const bus = new EventBus();
    const audio = new AudioManager(bus, { unlocked: false }).subscribe();
    expect(audio.unlocked).toBe(false);
    bus.emit("ui_click", { source: "pod:dot", sound: "none" });
    expect(audio.unlocked).toBe(true);
    audio.dispose();
  });

  it("starts a named voice inside the call that asks for it, so sound and picture share a frame", () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const starts = [];
    const ctx = createFakeAudioContext();
    ctx.currentTime = 12;
    for (const make of ["createOscillator", "createBufferSource"]) {
      const real = ctx[make];
      ctx[make] = (...args) => Object.assign(real(...args), { start: (t) => starts.push(t) });
    }
    const bus = new EventBus();
    const audio = new AudioManager(bus, { audioContextFactory: () => ctx, unlocked: true }).subscribe();
    bus.emit("tower:sfx", { name: "pod_open" });
    expect(starts.length).toBeGreaterThan(0); // already scheduled when emit returns
    expect(Math.min(...starts)).toBe(12); // at the time of the audio clock now
    starts.length = 0;
    bus.emit("ui_click", { source: "rail:map", sound: "pod_open" });
    expect(Math.min(...starts)).toBe(12);
    starts.length = 0;
    bus.emit("tower:sfx", { name: "coin", wait: 0.06 });
    expect(Math.min(...starts)).toBeCloseTo(12.06, 9);
    bus.emit("tower:sfx", { name: "no_such_voice" });
    bus.emit("tower:sfx", undefined);
    audio.dispose();
    vi.restoreAllMocks();
  });
});

describe("creature voices (T-206)", () => {
  const MOMENTS = ["shot", "hit", "land", "ko"];
  // The sum of the envelope peaks of all layers of one sound (before the boost), the boosts (gain nodes with no
  // envelope) and the start times of its sources.
  const listen = (play) => {
    const peaks = [];
    const starts = [];
    const ctx = createFakeAudioContext();
    const spy = (make, wrap) => (...args) => wrap(make(...args));
    ctx.createGain = spy(ctx.createGain, (node) => {
      const set = (v) => { node.peak = Math.max(node.peak ?? 0, v); };
      Object.assign(node.gain, { setValueAtTime: set, linearRampToValueAtTime: set });
      peaks.push(node);
      return node;
    });
    for (const make of ["createOscillator", "createBufferSource"]) ctx[make] = spy(ctx[make], (node) => Object.assign(node, { start: (t) => starts.push(t) }));
    play(ctx);
    const boosts = peaks.filter((node) => node.peak === undefined).map((node) => node.gain.value);
    return { peak: peaks.reduce((sum, node) => sum + (node.peak ?? 0), 0), boosts, starts };
  };

  // The boost evens out what a filter or a short tone loses; the loudness window (3 dB) is measured in a browser
  // (harness/evidence/T-210). The range keeps a typo in a boost from making one voice far louder or silent.
  it("has a sound for every preset of every hero: layers add to VOICE_PEAK before the boost, boosts in range", () => {
    const presets = new Set(FAMILY.flatMap((def) => MOMENTS.map((moment) => def.sounds[moment])));
    for (const preset of presets) {
      const { peak, boosts, starts } = listen((ctx) => SFX[voiceSfx(preset)](ctx, ctx.destination));
      expect(peak, preset).toBeCloseTo(VOICE_PEAK, 6);
      expect(boosts.length, `${preset} boosts`).toBeGreaterThan(0);
      for (const boost of boosts) {
        expect(boost, `${preset} boost`).toBeGreaterThanOrEqual(0.5);
        expect(boost, `${preset} boost`).toBeLessThanOrEqual(5);
      }
      expect(new Set(starts), `${preset} layers start together`).toEqual(new Set([0]));
    }
  });

  it("a landing never sounds like a shot, a hit or another hero's landing", () => {
    const shots = new Set(FAMILY.map((def) => def.sounds.shot));
    const hits = new Set(FAMILY.map((def) => def.sounds.hit));
    expect(shots.size).toBe(FAMILY.length);
    expect(new Set(FAMILY.map((def) => def.sounds.land)).size).toBe(FAMILY.length);
    for (const def of FAMILY) {
      expect(shots.has(def.sounds.land), `${def.id} land = a shot`).toBe(false);
      expect(hits.has(def.sounds.land), `${def.id} land = a hit`).toBe(false);
    }
    expect(getMember("clunk").sounds.land).toBe("thud");
    expect(getMember("zip").sounds.land).toBe("click");
  });

  it("the voice after a blow tells who was hit: no two heroes share a hit sound", () => {
    expect(new Set(FAMILY.map((def) => def.sounds.hit)).size).toBe(FAMILY.length);
  });

  it("the voice after the kill blow tells who fell: no two heroes share a knockout sound", () => {
    expect(new Set(FAMILY.map((def) => def.sounds.ko)).size).toBe(FAMILY.length);
  });

  it("a hero sounds like itself; a hit and a knockout add its voice to the shared blow; other fighters keep theirs", () => {
    const bus = new EventBus();
    const audio = new AudioManager(bus, { unlocked: true });
    const played = [];
    audio.play = (name) => { if (name) played.push(name); };
    audio.subscribe();
    const heard = (event, payload) => {
      played.length = 0;
      bus.emit(event, payload);
      return [...played];
    };
    for (const def of FAMILY) {
      const voice = def.id;
      expect(heard("bullet_fired", { voice })).toEqual(["shoot", voiceSfx(def.sounds.shot)]);
      expect(heard("land", { voice })).toEqual([voiceSfx(def.sounds.land)]);
      expect(heard("versus:player_hit", { voice })).toEqual(["hit", voiceSfx(def.sounds.hit)]);
      expect(heard("versus:kill", { voice })).toEqual(["kill", voiceSfx(def.sounds.ko)]);
    }
    // A hit on the player sounds dull, a hit by the player bright; a point has its own tune.
    expect([heard("versus:player_hit", { team: 0 }), heard("versus:player_hit", { team: 1 })]).toEqual([["hurt"], ["hit"]]);
    expect([heard("versus:kill", { winner: 0 }), heard("versus:kill", { winner: 1 })]).toEqual([["kill", "point"], ["kill", "lost_point"]]);
    for (const payload of [undefined, {}, { voice: "pudd" }]) {
      expect(heard("bullet_fired", payload)).toEqual(["shoot"]);
      expect(heard("land", payload)).toEqual([]);
      expect(heard("versus:player_hit", payload)).toEqual(["hit"]);
      expect(heard("versus:kill", payload)).toEqual(["kill"]);
    }
    expect(creatureSfx("pudd", "shot")).toBe(null);
    audio.dispose();
  });

  it("the voice of a hit starts after the blow", () => {
    const bus = new EventBus();
    vi.spyOn(console, "info").mockImplementation(() => {});
    const { starts } = listen((ctx) => {
      const audio = new AudioManager(bus, { audioContextFactory: () => ctx, unlocked: true }).subscribe();
      bus.emit("versus:player_hit", { voice: "dot" });
      audio.dispose();
    });
    vi.restoreAllMocks();
    expect(Math.min(...starts)).toBe(0);
    expect(Math.max(...starts)).toBeCloseTo(0.08, 6);
  });
});
