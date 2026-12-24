// Motion helpers for the menus (harness/design/lobby.md 4 to 6). Pure: no DOM and no clock of its own. Every function
// takes `now` in ms, so a move is a function of time read in render, and a test steps it by hand.
// Times, distances and curves come from MOTION and EASE in src/theme/tokens.js; a scene passes tokens, never numbers.

import { EASE, MOTION, bezier } from "../theme/tokens.js";

// The cubic-bezier solver lives beside EASE (EASE.decel and EASE.accel are made with it).
export { bezier };

const clamp01 = (t) => Math.min(1, Math.max(0, t));
const linear = (t) => t;

// Progress of a move that starts at `start` and lasts `ms`: 0 before it, 1 after it, `ease` between. A move without
// a length is over from its start on.
export function tween(now, start, ms, ease = linear) {
  if (!(ms > 0)) return now >= start ? ease(1) : ease(0);
  return ease(clamp01((now - start) / ms));
}

// Start delay of part i of a row of parts that begin `gapMs` apart.
export function stagger(i, gapMs) {
  return Math.max(0, Number(i) || 0) * gapMs;
}

// A point on a curve from `from` to `to` that rises `lift` px over the straight line at its middle (up on screen:
// y gets smaller). t 0 is `from`, t 1 is `to`.
export function arc(from, to, lift, t) {
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t - lift * 4 * t * (1 - t),
  };
}

// Named cues on one clock. cues: { name: { atMs, ms, ease } }, with atMs the start after the start of the timeline
// and ms the length. The clock starts with start(now), or with the first frame that reads it. snap() ends every cue
// at once: any tap ends an entrance.
export class Timeline {
  constructor(cues = {}, { startMs = null } = {}) {
    this.cues = new Map();
    this.startMs = startMs;
    this.snapped = false;
    for (const [name, cue] of Object.entries(cues)) this.cue(name, cue);
  }

  cue(name, { atMs = 0, ms = 0, ease = linear } = {}) {
    this.cues.set(name, { atMs: Math.max(0, atMs), ms: Math.max(0, ms), ease });
    return this;
  }

  start(now) {
    this.startMs = now;
    this.snapped = false;
    return this;
  }

  // The clock stood still for `ms`: what comes later comes that much later.
  hold(ms) {
    if (this.startMs != null) this.startMs += Math.max(0, ms);
    return this;
  }

  snap() {
    this.snapped = true;
    return this;
  }

  // The end of the last cue, in ms after the start.
  get length() {
    let end = 0;
    for (const c of this.cues.values()) end = Math.max(end, c.atMs + c.ms);
    return end;
  }

  // Ms since the start; the first read starts the clock.
  elapsed(now) {
    if (this.startMs == null) this.startMs = now;
    return now - this.startMs;
  }

  // Progress of a cue through its ease: 0 before it starts, 1 when it is over (a curve such as EASE.settle passes 1
  // on its way). A name that is no cue is over.
  at(name, now) {
    const c = this.cues.get(name);
    const t = this.elapsed(now);
    if (!c) return 1;
    if (this.snapped) return c.ease(1);
    return tween(t, c.atMs, c.ms, c.ease);
  }

  // The cue has begun.
  began(name, now) {
    const c = this.cues.get(name);
    return this.snapped || !c || this.elapsed(now) >= c.atMs;
  }

  // Every cue is over.
  done(now) {
    return this.snapped || this.elapsed(now) >= this.length;
  }
}

// Things that fly from a point to a point, each with its own start time. Nothing is stepped: read(now) gives where
// each one is, and landed(now) gives each flight once when it is down, so a count rises once per star.
export class Flights {
  constructor() {
    this.list = [];
  }

  // One flight. atMs: its start. lift: see arc(). data: anything the scene wants back with it.
  add({ from, to, atMs, ms = MOTION.flyMs, lift = 0, ease = linear, data = null }) {
    const length = Math.max(0, ms);
    const f = { from: { x: from.x, y: from.y }, to: { x: to.x, y: to.y }, atMs, ms: length, endMs: atMs + length, lift, ease, data, index: this.list.length, down: false, told: false };
    this.list.push(f);
    return f;
  }

  // `count` flights on one way, `gapMs` apart, the first at atMs. data(i) gives each its own data.
  launch(count, { gapMs = MOTION.flyGapMs, atMs, data, ...way }) {
    const made = [];
    for (let i = 0; i < count; i += 1) made.push(this.add({ ...way, atMs: atMs + stagger(i, gapMs), data: typeof data === "function" ? data(i) : data ?? null }));
    return made;
  }

  // The flights in the air: [{ x, y, t, index, data }], t = 0..1 of the way.
  read(now) {
    const out = [];
    for (const f of this.list) {
      if (f.down || now < f.atMs || now >= f.endMs) continue;
      const t = tween(now, f.atMs, f.ms, f.ease);
      out.push({ ...arc(f.from, f.to, f.lift, t), t, index: f.index, data: f.data });
    }
    return out;
  }

  // The flights that came down since the last call, in the order of their landing. Each is given once.
  landed(now) {
    const down = this.list.filter((f) => !f.told && (f.down || now >= f.endMs)).sort((a, b) => a.endMs - b.endMs || a.index - b.index);
    for (const f of down) f.told = f.down = true;
    return down.map((f) => ({ x: f.to.x, y: f.to.y, index: f.index, data: f.data }));
  }

  // Every flight is down now: the next landed() gives all that were still on their way (any tap ends the show, and
  // every star still counts).
  snap() {
    for (const f of this.list) f.down = true;
    return this;
  }

  // Flights that landed() has not given yet.
  get waiting() {
    return this.list.filter((f) => !f.told).length;
  }

  // Nothing waits and nothing flies.
  done(now) {
    return this.list.every((f) => f.down || now >= f.endMs);
  }

  clear() {
    this.list = [];
    return this;
  }
}

// The shape of a press, read from time: 0 at rest, 1 held down, a little under 0 while the release swings past
// rest. state: { downMs, upMs (null while held; it may lie ahead, the press is held until then), from (the value on
// screen at downMs, so a new press during a release starts there, without a jump) }.
// Down: MOTION.tapInMs to 1. Release: MOTION.tapOutMs back to 0 through EASE.spring, from the value it had: one swing
// past rest, no ringing.
export function press(state, now) {
  if (!state) return 0;
  const from = Number(state.from) || 0;
  const down = (at) => from + (1 - from) * tween(at, state.downMs, MOTION.tapInMs, EASE.outQuad);
  if (state.upMs == null || now < state.upMs) return down(now);
  return down(state.upMs) * (1 - tween(now, state.upMs, MOTION.tapOutMs, EASE.spring));
}

// The release of a press is over: its state can go.
export function pressOver(state, now) {
  return !state || (state.upMs != null && now >= state.upMs + MOTION.tapOutMs);
}
