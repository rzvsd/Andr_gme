import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EventBus } from "../src/core/EventBus.js";
import { AudioManager, uiClickSound } from "../src/audio/AudioManager.js";
import { SFX, VOICE_PEAK } from "../src/audio/synthAudio.js";
import { CREATURES, getCreature } from "../src/hero/lantern/creatures.js";
import { creatureSfx, voiceSfx } from "../src/hero/lantern/voices.js";
import { MusicManager } from "../src/audio/MusicManager.js";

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
  it("has a sound for every preset of every creature: layers add to VOICE_PEAK before the boost, boosts in range", () => {
    const presets = new Set(CREATURES.flatMap((def) => MOMENTS.map((moment) => def.sounds[moment])));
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

  it("a landing never sounds like a shot, a hit or another creature's landing", () => {
    const shots = new Set(CREATURES.map((def) => def.sounds.shot));
    const hits = new Set(CREATURES.map((def) => def.sounds.hit));
    expect(shots.size).toBe(CREATURES.length);
    expect(new Set(CREATURES.map((def) => def.sounds.land)).size).toBe(CREATURES.length);
    for (const def of CREATURES) {
      expect(shots.has(def.sounds.land), `${def.id} land = a shot`).toBe(false);
      expect(hits.has(def.sounds.land), `${def.id} land = a hit`).toBe(false);
    }
    expect(getCreature("lug").sounds.land).toBe("thud");
    expect(getCreature("fizz").sounds.land).toBe("click");
  });

  it("the voice after a blow tells who was hit: no two creatures share a hit sound", () => {
    expect(new Set(CREATURES.map((def) => def.sounds.hit)).size).toBe(CREATURES.length);
  });

  it("the voice after the kill blow tells who fell: no two creatures share a knockout sound", () => {
    expect(new Set(CREATURES.map((def) => def.sounds.ko)).size).toBe(CREATURES.length);
  });

  it("a creature sounds like itself; a hit and a knockout add its voice to the shared blow; other fighters keep theirs", () => {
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
    for (const def of CREATURES) {
      const voice = def.id;
      expect(heard("bullet_fired", { voice })).toEqual([voiceSfx(def.sounds.shot)]);
      expect(heard("land", { voice })).toEqual([voiceSfx(def.sounds.land)]);
      expect(heard("versus:player_hit", { voice })).toEqual(["hit", voiceSfx(def.sounds.hit)]);
      expect(heard("versus:kill", { voice })).toEqual(["kill", voiceSfx(def.sounds.ko)]);
    }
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
      bus.emit("versus:player_hit", { voice: "bonkle" });
      audio.dispose();
    });
    vi.restoreAllMocks();
    expect(Math.min(...starts)).toBe(0);
    expect(Math.max(...starts)).toBeCloseTo(0.08, 6);
  });
});
