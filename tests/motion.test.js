import { describe, expect, it } from "vitest";
import { EASE, MOTION } from "../src/theme/tokens.js";
import { Flights, Timeline, arc, bezier, press, pressOver, stagger, tween } from "../src/ui/motion.js";

// Motion helpers of the menus (harness/design/lobby.md 6): pure, every function takes `now`.

describe("tween", () => {
  it("goes from 0 to 1 over its length and is clamped outside it", () => {
    expect(tween(90, 100, 200)).toBe(0);
    expect(tween(100, 100, 200)).toBe(0);
    expect(tween(150, 100, 200)).toBe(0.25);
    expect(tween(300, 100, 200)).toBe(1);
    expect(tween(9999, 100, 200)).toBe(1);
    expect(tween(150, 100, 200, EASE.outQuad)).toBe(EASE.outQuad(0.25));
    // A curve that passes 1 on its way does so through tween too; the ends stay exact.
    expect(tween(100 + 0.46 * 200, 100, 200, EASE.spring)).toBeGreaterThan(1.4);
    expect(tween(300, 100, 200, EASE.spring)).toBe(1);
  });

  it("a move without a length is over from its start on", () => {
    expect(tween(99, 100, 0)).toBe(0);
    expect(tween(100, 100, 0)).toBe(1);
    expect(tween(100, 100, -5)).toBe(1);
    expect(tween(100, 100, NaN)).toBe(1);
  });
});

describe("bezier", () => {
  // The same curve by its parameter s, as CSS defines it: P(s) = 3(1-s)^2 s P1 + 3(1-s) s^2 P2 + s^3.
  const point = (x1, y1, x2, y2, s) => {
    const axis = (p1, p2) => 3 * (1 - s) ** 2 * s * p1 + 3 * (1 - s) * s ** 2 * p2 + s ** 3;
    return [axis(x1, x2), axis(y1, y2)];
  };
  const CURVES = [
    [0.25, 0.1, 0.25, 1], // CSS ease
    [0.42, 0, 1, 1], // ease-in
    [0, 0, 0.58, 1], // ease-out
    [0.42, 0, 0.58, 1], // ease-in-out
    [0.05, 0.7, 0.1, 1], // EASE.decel
    [0.3, 0, 0.8, 0.15], // EASE.accel
    [0.9, 0.1, 0.1, 0.9], // steep in the middle
  ];

  it("passes through the points of the curve", () => {
    for (const c of CURVES) {
      const ease = bezier(...c);
      for (let i = 1; i < 40; i += 1) {
        const [x, y] = point(...c, i / 40);
        expect(ease(x), `${c} at s ${i / 40}`).toBeCloseTo(y, 5);
      }
    }
  });

  it("matches the known values of the CSS curves", () => {
    expect(bezier(0.25, 0.1, 0.25, 1)(0.5)).toBeCloseTo(0.8024, 4);
    expect(bezier(0.42, 0, 1, 1)(0.5)).toBeCloseTo(0.3154, 4);
    expect(bezier(0, 0, 0.58, 1)(0.5)).toBeCloseTo(0.6846, 4);
    expect(bezier(0.42, 0, 0.58, 1)(0.5)).toBeCloseTo(0.5, 6);
    expect(bezier(0.42, 0, 0.58, 1)(0.25)).toBeCloseTo(0.1292, 4);
    // A straight line is the identity; a curve and its mirror add up to 1.
    for (const t of [0.1, 0.37, 0.5, 0.92]) {
      expect(bezier(0.3, 0.3, 0.6, 0.6)(t)).toBeCloseTo(t, 6);
      expect(bezier(0.42, 0, 1, 1)(t) + bezier(0, 0, 0.58, 1)(1 - t)).toBeCloseTo(1, 6);
    }
  });

  it("is exact at 0 and 1, clamped outside, and never falls", () => {
    for (const c of CURVES) {
      const ease = bezier(...c);
      expect(ease(0)).toBe(0);
      expect(ease(1)).toBe(1);
      expect(ease(-3)).toBe(0);
      expect(ease(7)).toBe(1);
      const values = Array.from({ length: 2001 }, (_, i) => ease(i / 2000));
      expect(values.findIndex((v, i) => i > 0 && v < values[i - 1] - 1e-9), `${c} falls`).toBe(-1);
      expect(Math.min(...values), `${c}`).toBe(0);
      expect(Math.max(...values), `${c}`).toBe(1);
    }
  });

  it("holds x1 and x2 in 0..1, so there is one value for every t; y may leave 0..1 (an overshoot)", () => {
    expect(bezier(-2, 0.2, 3, 0.8)(0.5)).toBe(bezier(0, 0.2, 1, 0.8)(0.5));
    const over = bezier(0.34, 1.56, 0.64, 1); // a back-out curve
    const peak = Math.max(...Array.from({ length: 101 }, (_, i) => over(i / 100)));
    expect(peak).toBeGreaterThan(1.05);
    expect(over(1)).toBe(1);
  });
});

describe("stagger and arc", () => {
  it("starts part i that many gaps later", () => {
    expect([0, 1, 2, 3].map((i) => stagger(i, MOTION.staggerMs))).toEqual([0, 40, 80, 120]);
    expect(stagger(-2, MOTION.staggerMs)).toBe(0);
  });

  it("flies on a curve that is exact at both ends and highest in the middle", () => {
    const from = { x: 300, y: 250 };
    const to = { x: 600, y: 48 };
    expect(arc(from, to, 80, 0)).toEqual(from);
    expect(arc(from, to, 80, 1)).toEqual(to);
    expect(arc(from, to, 80, 0.5)).toEqual({ x: 450, y: 149 - 80 }); // the middle of the line, lifted (up is a smaller y)
    expect(arc(from, to, 0, 0.25)).toEqual({ x: 375, y: 199.5 }); // no lift: the straight line
    // Along the way the lift over the line grows to the middle and falls again, and x runs evenly.
    const over = (t) => from.y + (to.y - from.y) * t - arc(from, to, 80, t).y;
    expect(over(0.25)).toBeCloseTo(60, 9);
    expect(over(0.75)).toBeCloseTo(60, 9);
    expect(arc(from, to, 80, 0.1).x).toBeCloseTo(330, 9);
  });
});

describe("Timeline", () => {
  const cues = () => new Timeline({
    eyes: { atMs: 0, ms: 200 },
    wordmark: { atMs: 120, ms: 300, ease: EASE.outQuad },
    play: { atMs: 600, ms: MOTION.popMs, ease: EASE.settle },
  });

  it("reads every cue from one clock", () => {
    const tl = cues().start(1000);
    expect(tl.at("eyes", 1000)).toBe(0);
    expect(tl.at("eyes", 1100)).toBe(0.5);
    expect(tl.at("eyes", 1200)).toBe(1);
    expect(tl.at("wordmark", 1100)).toBe(0); // not begun
    expect(tl.began("wordmark", 1100)).toBe(false);
    expect(tl.began("wordmark", 1120)).toBe(true);
    expect(tl.at("wordmark", 1270)).toBe(EASE.outQuad(0.5));
    expect(tl.at("wordmark", 5000)).toBe(1);
    // A curve that goes past 1 does so on its way and ends on 1.
    expect(tl.at("play", 1600 + MOTION.popMs * 0.6)).toBeGreaterThan(1);
    expect(tl.at("play", 1600 + MOTION.popMs)).toBe(1);
    expect(tl.length).toBe(600 + MOTION.popMs);
    expect(tl.done(1600 + MOTION.popMs - 1)).toBe(false);
    expect(tl.done(1600 + MOTION.popMs)).toBe(true);
  });

  it("starts at the first frame that reads it, when nobody started it", () => {
    const tl = cues();
    expect(tl.startMs).toBe(null);
    expect(tl.at("eyes", 4321)).toBe(0); // the first drawn frame
    expect(tl.startMs).toBe(4321);
    expect(tl.at("eyes", 4421)).toBe(0.5);
    const other = cues();
    expect(other.done(50)).toBe(false);
    expect(other.startMs).toBe(50);
  });

  it("ends everything at once on snap (any tap ends it), and starts again on start", () => {
    const tl = cues().start(0);
    expect(tl.at("wordmark", 10)).toBe(0);
    tl.snap();
    for (const name of ["eyes", "wordmark", "play"]) {
      expect(tl.at(name, 10), name).toBe(1);
      expect(tl.began(name, 10), name).toBe(true);
    }
    expect(tl.done(10)).toBe(true);
    tl.start(2000);
    expect(tl.at("eyes", 2100)).toBe(0.5);
    expect(tl.done(2100)).toBe(false);
  });

  it("takes cues one by one, staggered; a name that is no cue is over", () => {
    const tl = new Timeline();
    for (let i = 0; i < 4; i += 1) tl.cue(`rail:${i}`, { atMs: stagger(i, MOTION.staggerMs), ms: MOTION.popMs });
    tl.start(0);
    expect([0, 1, 2, 3].map((i) => tl.began(`rail:${i}`, 85))).toEqual([true, true, true, false]);
    expect(tl.at("rail:1", 40 + MOTION.popMs / 2)).toBe(0.5);
    expect(tl.length).toBe(120 + MOTION.popMs);
    expect(tl.at("nothing", 0)).toBe(1);
    expect(tl.began("nothing", 0)).toBe(true);
    expect(new Timeline().done(0)).toBe(true);
  });
});

describe("Flights", () => {
  const from = { x: 300, y: 250 };
  const to = { x: 600, y: 48 };

  it("gives each star its place from the time alone", () => {
    const f = new Flights();
    f.add({ from, to, atMs: 1000, ms: 400, lift: 80, data: "a" });
    expect(f.read(999)).toEqual([]); // not begun
    expect(f.read(1000)).toEqual([{ ...from, t: 0, index: 0, data: "a" }]);
    expect(f.read(1200)).toEqual([{ ...arc(from, to, 80, 0.5), t: 0.5, index: 0, data: "a" }]);
    expect(f.read(1200)).toEqual(f.read(1200)); // reading moves nothing
    expect(f.read(1400)).toEqual([]); // down
    expect(f.done(1399)).toBe(false);
    expect(f.done(1400)).toBe(true);
  });

  it("launches a row of flights a gap apart, with the token times by default", () => {
    const f = new Flights();
    const made = f.launch(6, { from, to, atMs: 0, lift: 60, data: (i) => ({ star: i }) });
    expect(made.map((m) => m.atMs)).toEqual([0, 60, 120, 180, 240, 300]);
    expect(made.every((m) => m.ms === MOTION.flyMs)).toBe(true);
    expect(f.read(130).map((p) => p.index)).toEqual([0, 1, 2]);
    expect(f.read(130)[2].data).toEqual({ star: 2 });
    // The last of six lands inside the reward show.
    expect(f.done(5 * MOTION.flyGapMs + MOTION.flyMs)).toBe(true);
    expect(5 * MOTION.flyGapMs + MOTION.flyMs).toBeLessThan(MOTION.showMs);
  });

  it("reports each landing once, in the order of landing", () => {
    const f = new Flights();
    f.launch(3, { from, to, atMs: 0, ms: 100, gapMs: 50, data: (i) => i });
    expect(f.landed(99)).toEqual([]);
    expect(f.landed(100)).toEqual([{ ...to, index: 0, data: 0 }]);
    expect(f.landed(100)).toEqual([]); // once
    expect(f.landed(120)).toEqual([]);
    expect(f.waiting).toBe(2);
    expect(f.landed(500).map((l) => l.data)).toEqual([1, 2]); // a long frame: both, in order
    expect(f.landed(9999)).toEqual([]);
    expect(f.waiting).toBe(0);
  });

  it("lands everything at once on snap: every star still counts, once", () => {
    const f = new Flights();
    f.launch(4, { from, to, atMs: 0, ms: 100, gapMs: 50, data: (i) => i });
    expect(f.landed(100).map((l) => l.data)).toEqual([0]);
    f.snap();
    expect(f.read(110)).toEqual([]); // nothing is left in the air
    expect(f.done(110)).toBe(true);
    expect(f.landed(110).map((l) => l.data)).toEqual([1, 2, 3]);
    expect(f.landed(110)).toEqual([]);
    f.clear();
    expect(f.waiting).toBe(0);
    expect(f.done(0)).toBe(true);
  });
});

describe("press", () => {
  const height = (p) => 1 - (1 - MOTION.tapScale) * p;
  const held = (downMs = 0, from = 0) => ({ downMs, upMs: null, from });

  it("is 0 without a press", () => {
    expect(press(undefined, 0)).toBe(0);
    expect(press(null, 50)).toBe(0);
    expect(pressOver(undefined, 0)).toBe(true);
  });

  it("goes down within MOTION.tapInMs, and the first frame already shows it", () => {
    const st = held(1000);
    expect(press(st, 1000)).toBe(0);
    expect(press(st, 1016)).toBeGreaterThan(0.3); // one frame at 60 a second
    expect(press(st, 1008)).toBeGreaterThan(0.15); // one frame at 120 a second
    expect(press(st, 1000 + MOTION.tapInMs)).toBe(1);
    expect(press(st, 60000)).toBe(1); // held
    expect(pressOver(st, 60000)).toBe(false);
    let last = 0;
    for (let ms = 1; ms <= MOTION.tapInMs; ms += 1) {
      const v = press(st, 1000 + ms);
      expect(v, `at ${ms}`).toBeGreaterThan(last);
      last = v;
    }
    // The shape is there before the action may fire.
    expect(MOTION.tapInMs).toBeLessThan(MOTION.pressMs);
  });

  it("comes back through the spring: one peak near 1.02 of the height, no ringing, at rest after MOTION.tapOutMs", () => {
    const st = { downMs: 0, upMs: 500, from: 0 };
    expect(press(st, 499)).toBe(1);
    expect(press(st, 500)).toBe(1); // the release starts from the value on screen
    let low = { v: 1, ms: 0 };
    const values = [];
    for (let ms = 0; ms <= MOTION.tapOutMs; ms += 1) {
      const v = press(st, 500 + ms);
      values.push(v);
      if (v < low.v) low = { v, ms };
    }
    expect(height(low.v)).toBeCloseTo(1.021, 3);
    expect(low.ms).toBeGreaterThan(100);
    expect(low.ms).toBeLessThan(140);
    // Down to the turn, then up to rest: it crosses rest once and never comes back over it.
    values.forEach((v, ms) => {
      if (ms === 0) return;
      if (ms <= low.ms) expect(v, `falls at ${ms}`).toBeLessThanOrEqual(values[ms - 1]);
      else {
        expect(v, `rises at ${ms}`).toBeGreaterThanOrEqual(values[ms - 1]);
        expect(v, `stays past rest at ${ms}`).toBeLessThanOrEqual(0);
      }
    });
    expect(press(st, 500 + MOTION.tapOutMs)).toBe(0);
    expect(press(st, 99999)).toBe(0);
    expect(pressOver(st, 500 + MOTION.tapOutMs - 1)).toBe(false);
    expect(pressOver(st, 500 + MOTION.tapOutMs)).toBe(true);
  });

  it("holds until a release that lies ahead (the press stays until its action fires)", () => {
    const st = { downMs: 0, upMs: MOTION.pressMs, from: 0 };
    expect(press(st, 34)).toBe(press(held(0), 34));
    expect(press(st, MOTION.tapInMs)).toBe(1);
    expect(press(st, MOTION.pressMs)).toBe(1);
    expect(press(st, MOTION.pressMs + 20)).toBeLessThan(1);
  });

  it("a release before the press is down comes back from where it was", () => {
    const st = { downMs: 0, upMs: 20, from: 0 };
    const at = press(held(0), 20);
    expect(at).toBeLessThan(1);
    expect(press(st, 20)).toBe(at);
    expect(press(st, 21)).toBeLessThan(at);
    const low = Math.min(...Array.from({ length: MOTION.tapOutMs }, (_, ms) => press(st, 20 + ms)));
    expect(low).toBeCloseTo(-at * 0.419, 2); // the swing is as large as the press was
  });

  it("a new press during a release starts from the value on screen, without a jump", () => {
    const first = { downMs: 0, upMs: 200, from: 0 };
    for (const ms of [210, 260, 320, 400]) { // falling, near the turn, coming back, nearly at rest
      const shown = press(first, ms);
      const next = held(ms, shown);
      expect(press(next, ms), `at ${ms}`).toBe(shown);
      expect(Math.abs(press(next, ms + 1) - shown), `one ms after ${ms}`).toBeLessThan(0.06);
      expect(press(next, ms + MOTION.tapInMs), `down after ${ms}`).toBeCloseTo(1, 12);
    }
  });
});
