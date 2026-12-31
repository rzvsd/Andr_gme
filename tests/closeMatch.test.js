import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nearMiss, tensionOf } from "../src/config/closeMatch.js";
import { HEARTBEAT, createLoopC } from "../src/audio/synthAudio.js";
import { MusicManager } from "../src/audio/MusicManager.js";
import { glimOnResult } from "../src/story/glim.js";
import { GLIM_LINES } from "../src/ui/glimWords.js";
import { RESULT } from "../src/ui/words.js";

const bot = (hp, maxHp = 4, more = {}) => ({ hp, maxHp, ...more });
const stars = (mine) => ({ id: "stars", wins: 3, got: [mine, 3] });
const light = (mine) => ({ id: "light", wins: 8, got: [mine, 8] });

describe("a lost match that was nearly won", () => {
  it("says what was missing, and only when it was little", () => {
    expect(nearMiss({ score: 2, bots: [bot(1)] })).toEqual({ kind: "hit", left: 1, match: true });
    expect(nearMiss({ score: 1, bots: [bot(0.5)] })).toEqual({ kind: "hit", left: 1, match: false });
    expect(nearMiss({ score: 2, bots: [bot(0.5), bot(0.5)] })).toEqual({ kind: "hearts", left: 2, match: true });
    expect(nearMiss({ score: 2, bots: [bot(1.5)] })).toEqual({ kind: "hearts", left: 2, match: true });
    expect(nearMiss({ score: 2, bots: [bot(3, 9)] })).toBe(null);
    expect(nearMiss({ score: 2, bots: [bot(2, 3)] })).toBe(null); // hardly touched
    expect(nearMiss({ score: 0, bots: [bot(4)] })).toBe(null);
  });

  it("counts both rivals, but not the copy of Boo", () => {
    expect(nearMiss({ score: 2, bots: [bot(0), bot(1)] })?.kind).toBe("hit");
    expect(nearMiss({ score: 2, bots: [bot(1), bot(3)] })).toBe(null);
    expect(nearMiss({ score: 2, bots: [bot(1, 6), bot(5, 5, { trick: "decoy" })] })?.kind).toBe("hit");
  });

  it("goes by the goal of the match, not by hearts", () => {
    expect(nearMiss({ score: 2, bots: [bot(1)], goal: stars(1) })).toBe(null);
    expect(nearMiss({ score: 2, bots: [bot(4)], goal: stars(2) })?.kind).toBe("star");
    expect(nearMiss({ score: 2, bots: [bot(4)], goal: light(6.4) })).toEqual({ kind: "light", left: 2, match: true });
    expect(nearMiss({ score: 2, bots: [bot(1)], goal: light(4) })).toBe(null);
    expect(nearMiss({ score: 0, bots: [bot(1)], goal: { id: "rush", left: 1 } })?.kind).toBe("rival");
    expect(nearMiss({ score: 2, bots: [bot(1)], goal: { id: "six", wins: 6, got: [5, 0] } })).toBe(null);
  });

  it("has words that name the round when the match was not decided by it", () => {
    expect(RESULT.near({ kind: "hit", left: 1, match: true })).toBe("So close! One more hit to win.");
    expect(RESULT.near({ kind: "light", left: 2, match: false })).toBe("So close! 2 more seconds to win that round.");
  });

  it("lets Glim say Almost only then", () => {
    for (let n = 1; n <= 110; n += 1) expect(glimOnResult({ n, won: false }).line).not.toMatch(/almost/i);
    expect(glimOnResult({ n: 3, won: false, near: true })).toEqual({ mood: "sad", line: GLIM_LINES.almost });
  });
});

describe("the heartbeat near the end", () => {
  const at = (scores, hearts, goal) => tensionOf({ scores, hearts, goal });
  it("goes faster when a point can end the match, and faster still one step before", () => {
    expect(at([1, 1], [1, 1])).toBe(0);
    expect(at([2, 0], [5, 4])).toBe(1);
    expect(at([2, 0], [5, 1])).toBe(2);
    expect(at([2, 0], [1, 4])).toBe(1); // the rival cannot win the match yet
    expect(at([0, 2], [1, 4])).toBe(2);
    expect(at([2, 0], [5, 1], stars(1))).toBe(1);
    expect(at([2, 0], [5, 4], stars(2))).toBe(2);
    expect(at([0, 2], [5, 4], { id: "light", wins: 8, got: [0, 6] })).toBe(2);
    expect(at([2, 0], [5, 3], { id: "rush", left: 1 })).toBe(2);
  });

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("is heard in the loop, and holds over a pause", () => {
    const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
    const starts = [];
    const node = () => ({ connect: (to) => to, disconnect() {}, stop() {}, start(t) { if (t !== undefined) starts.push(t); }, gain: param(), frequency: param(), detune: param(), Q: param(), pan: param() });
    const ctx = { currentTime: 0, sampleRate: 100, destination: node(), createGain: node, createOscillator: node, createBiquadFilter: node, createStereoPanner: node, createBufferSource: node, createBuffer: (_c, n) => ({ getChannelData: () => new Float32Array(n) }) };
    const beats = (level) => {
      starts.length = 0;
      ctx.currentTime = 0;
      const loop = createLoopC(ctx, node());
      loop.setTension(level);
      loop.start();
      for (let i = 0; i < 480; i += 1) { ctx.currentTime += 0.025; vi.advanceTimersByTime(25); }
      loop.stop();
      return starts.length;
    };
    expect(beats(2)).toBeGreaterThan(beats(0) * 1.4);
    expect([...HEARTBEAT]).toEqual([...HEARTBEAT].sort((a, b) => b - a));

    const music = new MusicManager(null, { unlocked: true, audioContextFactory: () => ctx });
    vi.spyOn(console, "info").mockImplementation(() => {});
    music.play("bgm_battle");
    music.setTension(2);
    music.play("bgm_pause");
    music.play("bgm_battle");
    expect(music.tension).toBe(2);
    music.dispose();
  });
});
