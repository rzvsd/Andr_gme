import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EventBus } from "../src/core/EventBus.js";
import { getSettings, loadSettings, saveSettings } from "../src/config/settings.js";
import { COLORS, HIT, LOBBY, MOTION, designBoxTransform } from "../src/theme/tokens.js";
import { createProgress } from "../src/config/progress.js";
import { heroLayer } from "../src/scenes/versus/versusHeroLayer.js";
import { keyFoot, keyRadius } from "../src/ui/mainKey.js";
import { warmOne } from "../src/ui/placeCache.js";
import { ScreenBase, registerWarm, rect } from "../src/ui/uiKit.js";
import { SettingsScene } from "../src/scenes/SettingsScene.js";
import { openScreen } from "./helpers/menuScreens.js";

// A touch that answers (harness/design/lobby.md 4 and 7): the press of every kit control as a picture read from
// time, the sound its click carries, and the vibration at touch down.

// The phone: `on` says the game runs in the app, `loads` counts how often the plugin was loaded, `calls` lists its ticks.
const native = vi.hoisted(() => ({ on: false, loads: 0, calls: [] }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => native.on } }));
const pluginMock = () => {
  native.loads += 1;
  return {
    Haptics: { impact: async (o) => { native.calls.push(o.style); }, notification: async (o) => { native.calls.push(o.type); } },
    ImpactStyle: { Light: "LIGHT", Medium: "MEDIUM", Heavy: "HEAVY" },
    NotificationType: { Success: "SUCCESS" },
  };
};

const T0 = 5000; // the touch
const clock = { ms: T0 };

// A 2D context that keeps its matrix, as the kit reads it. It lists what is filled and written, in real px.
function fakeCtx(dpr = 1) {
  let m = [dpr, 0, 0, dpr, 0, 0];
  const stack = [];
  const drawn = [];
  let path = null;
  const by = (a, b, c, d, e, f) => { m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; };
  const real = (x, y, w, h) => ({ x: (m[0] * x + m[4]) / dpr, y: (m[3] * y + m[5]) / dpr, width: (m[0] * w) / dpr, height: (m[3] * h) / dpr });
  const ctx = {
    drawn,
    globalAlpha: 1,
    fillStyle: "",
    font: "",
    save: () => stack.push([m, ctx.globalAlpha]),
    restore: () => { if (stack.length) [m, ctx.globalAlpha] = stack.pop(); },
    setTransform: (...n) => { m = n; },
    translate: (x, y) => by(1, 0, 0, 1, x, y),
    scale: (x, y) => by(x, 0, 0, y, 0, 0),
    getTransform: () => ({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }),
    beginPath: () => { path = null; },
    roundRect: (x, y, w, h) => { path = real(x, y, w, h); },
    fill: () => { if (path) drawn.push({ op: "fill", ...path, fill: ctx.fillStyle, alpha: ctx.globalAlpha }); },
    stroke: () => { if (path) drawn.push({ op: "stroke", ...path }); },
    drawImage: (_image, x, y, w, h) => drawn.push({ op: "image", ...real(x, y, w, h) }),
    fillText: (text, x, y) => drawn.push({ op: "text", text, x, y, font: ctx.font }),
    measureText: (t) => ({ width: String(t).length * 7 }),
    createLinearGradient: () => ({ gradient: true, addColorStop() {} }),
  };
  return new Proxy(ctx, { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => { o[k] = v; return true; } });
}

const TILE = { id: "door:hall", touch: rect(400, 150, 144, 136) };
const PLAY = { id: "play", touch: rect(576, 284, 264, 100) };
const centre = (c, id = 1) => ({ id, x: c.touch.x + c.touch.width / 2, y: c.touch.y + c.touch.height / 2 });

// A screen of the kit with a tile and a key, a bus that lists what is sent, and a clock the test sets.
function openKit({ controls = [TILE, PLAY], dpr = 1, width = 891, height = 411 } = {}) {
  const bus = new EventBus();
  const sent = [];
  for (const name of ["ui_down", "ui_click", "tower:sfx"]) bus.on(name, (payload) => sent.push([name, payload]));
  const s = new ScreenBase();
  s.game = { eventBus: bus, dpr };
  s.onResize(width, height);
  const fired = [];
  s.controls = controls.map((c) => ({ onPress: () => fired.push(c.id), ...c }));
  const ctx = fakeCtx(dpr);
  // One frame at `ms` after the touch: every control is drawn, and each gives the matrix it was painted under.
  const frame = (ms, draw) => {
    clock.ms = T0 + ms;
    ctx.drawn.length = 0;
    s.startFrame(ctx);
    const { scale, offsetX, offsetY } = s.transform;
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    const out = {};
    if (draw) draw(ctx);
    else {
      for (const c of s.controls) {
        if (c.id === "play") {
          s.primary(ctx, c, "PLAY", { sub: "LEVEL 4" });
          out[c.id] = { drawn: [...ctx.drawn] };
        } else s.kitPress(ctx, c, (r, st) => { out[c.id] = { st, m: ctx.getTransform() }; });
      }
    }
    ctx.restore();
    return out;
  };
  const at = (ms) => { clock.ms = T0 + ms; };
  const down = (c, ms = 0, finger = 1) => { at(ms); s.handlePointerDown(centre(c, finger), s.game); };
  const up = (c, ms, finger = 1) => { at(ms); s.handlePointerUp(centre(c, finger), s.game); };
  return { s, bus, sent, fired, ctx, frame, down, up, at };
}

// The main key is two pictures, its base and then its face (src/ui/mainKey.js).
const keyFace = (drawn) => drawn.filter((d) => d.op === "image")[1];
// Height and width of a control on screen, as shares of its rest size.
const shape = (m, dpr = 1, box = 1) => ({ wide: m.a / dpr / box, high: m.d / dpr / box });

beforeEach(() => {
  const store = new Map();
  vi.stubGlobal("localStorage", { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) });
  vi.stubGlobal("document", { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }) }) });
  loadSettings({ systemReduce: false });
  clock.ms = T0;
  vi.spyOn(performance, "now").mockImplementation(() => clock.ms);
  native.on = false;
  native.calls.length = 0;
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the press of a kit control", () => {
  it("answers in the first frame and squashes within MOTION.tapInMs: lower and wider, not smaller", () => {
    const { frame, down } = openKit();
    expect(shape(frame(-16)[TILE.id].m)).toEqual({ wide: 1, high: 1 });
    down(TILE);
    // The frame of the touch itself already shows the veil; one frame later the shape has moved too.
    expect(frame(0)[TILE.id].st.pressed).toBe(1);
    const first = frame(16)[TILE.id];
    expect(first.st.pressed).toBe(1);
    expect(shape(first.m).high).toBeLessThan(0.985);
    expect(shape(first.m).wide).toBeGreaterThan(1.005);
    // Every frame of the way down differs from the one before.
    const highs = [0, 16, 32, 48, 64, 70].map((ms) => shape(frame(ms)[TILE.id].m).high);
    for (let i = 1; i < highs.length; i += 1) expect(highs[i], `frame ${i}`).toBeLessThan(highs[i - 1]);
    const full = shape(frame(MOTION.tapInMs)[TILE.id].m);
    expect(full.high).toBeCloseTo(MOTION.tapScale, 12);
    expect(full.wide).toBeCloseTo(MOTION.tapWide, 12);
    expect(shape(frame(3000)[TILE.id].m).high).toBeCloseTo(MOTION.tapScale, 12); // held
    // The squash keeps the middle of the control in place.
    const m = frame(3000)[TILE.id].m;
    const mid = [TILE.touch.x + TILE.touch.width / 2, TILE.touch.y + TILE.touch.height / 2];
    expect(m.a * mid[0] + m.e).toBeCloseTo(mid[0], 9);
    expect(m.d * mid[1] + m.f).toBeCloseTo(mid[1], 9);
    // The control beside it does not move.
    expect(keyFace(frame(3000).play.drawn).y).toBe(PLAY.touch.y);
  });

  it("still fires the action no sooner than MOTION.pressMs after the touch, and holds the press until then", () => {
    const { s, fired, frame, down, up, at } = openKit();
    down(TILE);
    up(TILE, 34); // a quick tap
    expect(fired).toEqual([]);
    expect(s.pending?.id).toBe(TILE.id);
    at(MOTION.pressMs - 1);
    s.tickPress(1 / 60);
    expect(fired).toEqual([]);
    expect(frame(MOTION.pressMs - 1)[TILE.id].st.pressed).toBe(1); // the finger is gone, the press still shows
    expect(shape(frame(MOTION.pressMs - 1)[TILE.id].m).high).toBeCloseTo(MOTION.tapScale, 12);
    at(MOTION.pressMs);
    s.tickPress(1 / 60);
    expect(fired).toEqual([TILE.id]);
    // A long press fires at the release.
    const long = openKit();
    long.down(TILE);
    long.up(TILE, 400);
    expect(long.fired).toEqual([TILE.id]);
  });

  it("springs back in MOTION.tapOutMs: one peak near 1.02, no ringing, then exactly at rest", () => {
    const { s, frame, down, up } = openKit();
    down(TILE);
    up(TILE, 300);
    const highs = [];
    const wides = [];
    for (let ms = 0; ms <= MOTION.tapOutMs; ms += 4) {
      const now = shape(frame(300 + ms)[TILE.id].m);
      highs.push(now.high);
      wides.push(now.wide);
      if (ms === MOTION.releaseMs) expect(s.pressAt.has(TILE.id)).toBe(true); // the veil is gone, the shape still swings
    }
    expect(highs[0]).toBeCloseTo(MOTION.tapScale, 12); // from the value on screen
    const peak = Math.max(...highs);
    const peakAt = highs.indexOf(peak);
    expect(peak).toBeGreaterThan(1.018);
    expect(peak).toBeLessThan(1.024);
    expect(peakAt * 4).toBeGreaterThan(100);
    expect(peakAt * 4).toBeLessThan(140);
    highs.forEach((h, i) => {
      if (i === 0) return;
      if (i <= peakAt) expect(h, `rises at ${i * 4}`).toBeGreaterThanOrEqual(highs[i - 1]);
      else {
        expect(h, `falls at ${i * 4}`).toBeLessThanOrEqual(highs[i - 1]);
        expect(h, `never under rest at ${i * 4}`).toBeGreaterThanOrEqual(1);
      }
    });
    // While it is higher than at rest it is narrower.
    expect(wides[peakAt]).toBeLessThan(1);
    expect(wides[peakAt]).toBeGreaterThan(0.99);
    expect([wides.at(-1), highs.at(-1)]).toEqual([1, 1]);
    // At rest the state of the press is gone.
    expect(s.pressAt.has(TILE.id)).toBe(false);
  });

  it("fades the veil in MOTION.releaseMs, as before", () => {
    const { frame, down, up } = openKit();
    down(TILE);
    up(TILE, 300);
    expect(frame(300)[TILE.id].st.pressed).toBe(1);
    expect(frame(300 + MOTION.releaseMs / 2)[TILE.id].st.pressed).toBeCloseTo(0.25, 9);
    expect(frame(300 + MOTION.releaseMs)[TILE.id].st.pressed).toBe(0);
  });

  it("a new press during the release starts from the value on screen, without a jump", () => {
    for (const again of [20, 60, 120, 200]) { // coming up, past rest, at the peak, nearly at rest
      const { frame, down, up } = openKit();
      down(TILE);
      up(TILE, 300);
      const before = shape(frame(300 + again)[TILE.id].m);
      down(TILE, 300 + again);
      const same = shape(frame(300 + again)[TILE.id].m);
      expect(same.high, `at ${again}`).toBeCloseTo(before.high, 12);
      expect(same.wide, `at ${again}`).toBeCloseTo(before.wide, 12);
      const next = shape(frame(300 + again + 4)[TILE.id].m);
      expect(Math.abs(next.high - before.high), `4 ms after ${again}`).toBeLessThan(0.012);
      expect(next.high, `goes down after ${again}`).toBeLessThan(before.high);
      expect(shape(frame(300 + again + MOTION.tapInMs)[TILE.id].m).high).toBeCloseTo(MOTION.tapScale, 12);
    }
  });

  it("sliding off cancels the press: it springs back from where it was, and nothing fires", () => {
    const { s, fired, sent, frame, down, at } = openKit();
    down(TILE);
    const held = shape(frame(20)[TILE.id].m).high;
    at(20);
    s.handlePointerMove({ id: 1, x: 10, y: 10 });
    expect(shape(frame(20)[TILE.id].m).high).toBeCloseTo(held, 12);
    expect(shape(frame(24)[TILE.id].m).high).toBeGreaterThan(held);
    at(500);
    s.handlePointerUp({ id: 1, x: 10, y: 10 }, s.game);
    s.tickPress(1 / 60);
    expect(fired).toEqual([]);
    expect(sent.filter(([name]) => name === "ui_click")).toEqual([]);
    expect(shape(frame(500)[TILE.id].m)).toEqual({ wide: 1, high: 1 });
  });
});

// Two thumbs, or a finger that lands before the first one is done: one press.
describe("two fingers on one control", () => {
  // The second finger comes `after` ms after the first; both rest until `held`, and lift `apart` ms from each other.
  const patterns = [0, 20, 60].flatMap((after) => [30, 90, 200].flatMap((held) => [20, 60].map((apart) => [after, Math.max(held, after + 10), apart])));
  const press = ({ s, down, up, at }, c, [after, held, apart], order = [1, 2]) => {
    const steps = [[0, () => down(c, 0, 1)], [after, () => down(c, after, 2)], [held, () => up(c, held, order[0])], [held + apart, () => up(c, held + apart, order[1])]].sort((a, b) => a[0] - b[0]);
    for (let ms = 0; ms <= held + apart + 200; ms += 10) {
      at(ms);
      while (steps.length && steps[0][0] <= ms) steps.shift()[1]();
      at(ms);
      s.tickPress(1 / 60);
    }
  };

  it.each(patterns)("the second %i ms after the first, the first up at %i ms, the other %i ms later: one press, one sound, one tick", (...pattern) => {
    for (const order of [[1, 2], [2, 1]]) {
      const kit = openKit();
      press(kit, TILE, pattern, order);
      expect(kit.fired).toEqual([TILE.id]);
      expect(kit.sent.map(([name]) => name)).toEqual(["ui_down", "ui_click"]);
      expect([kit.s.kitPressed.size, kit.s.pending]).toEqual([0, null]);
      kit.down(TILE, 900);
      kit.up(TILE, 1000);
      expect(kit.fired).toEqual([TILE.id, TILE.id]); // the next tap counts
    }
  });

  it("two fingers on two controls press both, and a finger that slides off leaves nothing to the other one", () => {
    const { s, fired, down, up, at } = openKit();
    down(TILE, 0, 1);
    down(PLAY, 20, 2);
    up(TILE, 120, 1);
    up(PLAY, 140, 2);
    expect(fired).toEqual([TILE.id, PLAY.id]);
    down(TILE, 600, 3);
    down(TILE, 620, 4);
    at(640);
    s.handlePointerMove({ id: 3, x: 5, y: 5 }, s.game);
    up(TILE, 740, 4);
    expect(fired).toHaveLength(2);
  });

  it("a touch that comes when the first finger is up but its action still waits presses nothing", () => {
    const { s, fired, sent, down, up, at } = openKit();
    down(TILE, 0, 1);
    up(TILE, 20, 1);
    expect([s.pending?.id, s.kitPressed.size, fired]).toEqual([TILE.id, 0, []]); // it waits for MOTION.pressMs
    down(TILE, 40, 2);
    expect(s.kitPressed.size).toBe(0);
    up(TILE, 60, 2);
    at(MOTION.pressMs + 10);
    s.tickPress(1);
    expect(fired).toEqual([TILE.id]);
    expect(sent.map(([name]) => name)).toEqual(["ui_down", "ui_click"]);
  });

  it("a key presses as before, and BACK takes every touch: a fast way home stays fast", () => {
    const back = { id: "back", touch: rect(48, 20, 112, 56) };
    const { s, fired, sent, down, up, at } = openKit({ controls: [TILE, back] });
    down(back, 0, 1);
    down(back, 20, 2);
    up(back, 120, 1);
    up(back, 150, 2);
    expect(fired).toEqual(["back", "back"]);
    at(600);
    s.pressKey(s.controls[0], s.game);
    at(620);
    s.pressKey(s.controls[0], s.game);
    expect(sent.filter(([name]) => name === "ui_click").slice(-2).map(([, e]) => e.source)).toEqual([TILE.id, TILE.id]);
  });

  it("a finger whose lift was lost under a travel does not hold its control for ever", () => {
    const { s, fired, down, up, at } = openKit();
    down(TILE, 0, 7); // it lifts in the frame that takes no input (Game.routePointerEvent)
    at(3000);
    s.handlePointerDown({ ...centre(TILE, 8), originalEvent: { isPrimary: true } }, s.game);
    up(TILE, 3100, 8);
    expect(fired).toEqual([TILE.id]);
    expect(s.kitPressed.size).toBe(0);
  });

  it("flips a switch of SETTINGS once", async () => {
    const { s, game, point } = openScreen(new SettingsScene());
    const row = s.controls.find((c) => c.id === "sound");
    const finger = (id) => point(row.touch.x + 40, row.touch.y + 20, id);
    let on = getSettings().soundEnabled;
    for (const [after, apart] of [[0, 20], [20, 60], [60, 30]]) {
      for (const [ms, touch] of [[0, () => s.handlePointerDown(finger(1), game)], [after, () => s.handlePointerDown(finger(2), game)], [100, () => s.handlePointerUp(finger(1), game)], [apart, () => s.handlePointerUp(finger(2), game)]]) {
        clock.ms += ms;
        touch();
        s.update(ms / 1000);
      }
      expect(getSettings().soundEnabled, `${after} and ${apart} ms`).toBe(!on);
      on = !on;
      clock.ms += 500;
    }
  });
});

describe("the primary key", () => {
  const PX = 100; // many px per design px: the pictures of the key lie on whole ones
  const r = PLAY.touch;
  // The key is two pictures, its base (with its light round it) and its face, then the veil and the words. The base
  // is given without the room for its light; that room is squeezed with it.
  const parts = (drawn, box = r) => {
    const base = drawn.find((d) => d.op === "image");
    const face = keyFace(drawn);
    const room = (base.width - box.width) / 2;
    const k = base.height / (box.height + room * 2);
    return {
      base: { x: base.x + room, y: base.y + room * k, width: base.width - room * 2, foot: base.y + base.height - room * k },
      face: { x: face.x, y: face.y, width: face.width, height: face.height },
      veil: drawn.find((d) => d.op === "fill" && d.fill === COLORS.surface3),
      words: drawn.filter((d) => d.op === "text"),
    };
  };
  const near = (got, want) => { for (const [k, v] of Object.entries(want)) expect(got[k], k).toBeCloseTo(v, 1); };

  it("sinks its face MOTION.keySinkPx into its base instead of scaling; the foot of the base stays", () => {
    const { frame, down } = openKit({ dpr: PX });
    const rest = parts(frame(-16).play.drawn);
    near(rest.base, { x: r.x, y: r.y, width: r.width, foot: r.y + r.height });
    near(rest.face, { x: r.x, y: r.y, width: r.width, height: r.height - LOBBY.keyBase });
    expect(rest.veil).toBeUndefined();
    down(PLAY);
    const first = parts(frame(16).play.drawn);
    expect(first.veil.alpha).toBe(1);
    expect(first.face.y - r.y).toBeGreaterThan(1); // the first frame is already down
    const tops = [0, 16, 32, 48, 64, 70].map((ms) => parts(frame(ms).play.drawn).face.y);
    for (let i = 1; i < tops.length; i += 1) expect(tops[i], `frame ${i}`).toBeGreaterThan(tops[i - 1]);
    const held = parts(frame(MOTION.tapInMs).play.drawn);
    near(held.face, { x: r.x, y: r.y + MOTION.keySinkPx, width: r.width, height: r.height - LOBBY.keyBase }); // moved, not scaled
    near(held.base, { x: r.x, y: held.face.y, width: r.width, foot: r.y + r.height }); // its foot stands still, and no base shows over the face
    // The words and the veil go down with the face.
    expect(held.veil).toMatchObject({ y: held.face.y, height: held.face.height });
    expect(held.words.map((w) => w.text)).toEqual(["PLAY", "LEVEL 4"]);
    held.words.forEach((w, i) => {
      expect(w.y - rest.words[i].y, w.text).toBe(MOTION.keySinkPx);
      expect(w.x, w.text).toBe(rest.words[i].x);
      expect(w.font, w.text).toBe(rest.words[i].font);
    });
  });

  it("comes back up with the same spring: once a little over rest, then at rest", () => {
    const { frame, down, up } = openKit({ dpr: PX });
    down(PLAY);
    up(PLAY, 300);
    const tops = [];
    for (let ms = 0; ms <= MOTION.tapOutMs; ms += 4) tops.push(parts(frame(300 + ms).play.drawn).face.y - r.y);
    expect(tops[0]).toBeCloseTo(MOTION.keySinkPx, 9);
    const high = Math.min(...tops);
    expect(high).toBeCloseTo(-MOTION.keySinkPx * 0.419, 1); // 1.7 px over rest
    const turn = tops.indexOf(high);
    tops.forEach((y, i) => {
      if (i === 0) return;
      if (i <= turn) expect(y, `rises at ${i * 4}`).toBeLessThanOrEqual(tops[i - 1]);
      else expect(y, `settles at ${i * 4}`).toBeGreaterThanOrEqual(tops[i - 1]);
    });
    expect(tops.at(-1)).toBe(0);
    // Over rest the base keeps its place: it never leaves its rect.
    near(parts(frame(300 + turn * 4).play.drawn).base, { y: r.y, foot: r.y + r.height });
  });

  it("is the same key in a dialog, smaller: its corner and its base go down with its height", () => {
    expect([keyRadius(HIT.hero), keyFoot(HIT.hero)]).toEqual([LOBBY.radius.key, LOBBY.keyBase]);
    expect([keyRadius(r.height), keyFoot(r.height)]).toEqual([LOBBY.radius.key, LOBBY.keyBase]); // PLAY on Home and more: no larger
    expect([keyRadius(HIT.primary), keyFoot(HIT.primary)]).toEqual([16, 6]);
    const { s, ctx, frame, at } = openKit({ dpr: PX });
    s.openDialog({ title: "TODAY", lines: [], buttons: [{ id: "today:close", text: "CLOSE", kind: "primary" }], safeId: "today:close", instant: true });
    const b = s.dlg.buttons[0];
    at(0);
    s.handlePointerDown(centre(b), s.game);
    frame(MOTION.tapInMs, () => s.dialog(ctx));
    near(parts(ctx.drawn, b.touch).face, { y: b.touch.y + MOTION.keySinkPx, width: b.touch.width, height: b.touch.height - 6 });
    expect(b.radius).toBe(16); // the focus ring follows the corner
  });

  it("paints each size of the key once, for every page", () => {
    const made = vi.spyOn(document, "createElement");
    const { frame } = openKit({ dpr: 3 });
    frame(0);
    frame(16);
    openKit({ dpr: 3 }).frame(0); // another page with the same key
    expect(made).toHaveBeenCalledTimes(2);
  });
});

describe("a locked control and REDUCE FLASHING", () => {
  it("a locked control gets the veil and its shake, no squash and no action", () => {
    const locked = { ...TILE, locked: true };
    const { fired, frame, down, up } = openKit({ controls: [locked] });
    down(locked);
    const held = frame(MOTION.tapInMs)[TILE.id];
    expect(held.st.pressed).toBe(1);
    expect(shape(held.m)).toEqual({ wide: 1, high: 1 });
    up(locked, 200);
    const xs = [10, 30, 60, 100, 140].map((ms) => frame(200 + ms)[TILE.id].m.e);
    expect(Math.max(...xs.map(Math.abs))).toBeGreaterThan(1); // it shakes sideways
    for (const ms of [10, 60, 140]) expect(shape(frame(200 + ms)[TILE.id].m)).toEqual({ wide: 1, high: 1 });
    expect(frame(200 + MOTION.fadeMs)[TILE.id].m.e).toBe(0);
    expect(fired).toEqual([]);
  });

  it("with REDUCE FLASHING a press is the veil only: no scale, no sink, no spring, no shake", () => {
    saveSettings({ reduceFlashing: true });
    const locked = { id: "daily", touch: rect(48, 150, 140, 88), locked: true };
    const { frame, down, up } = openKit({ controls: [TILE, PLAY, locked] });
    const rest = frame(-16);
    down(TILE, 0, 1);
    down(PLAY, 0, 2);
    for (const ms of [0, 16, 48, MOTION.tapInMs, 250]) {
      const f = frame(ms);
      expect(f[TILE.id].st.pressed, `veil at ${ms}`).toBe(1);
      expect(f[TILE.id].m, `tile at ${ms}`).toEqual(rest[TILE.id].m);
      const key = f.play.drawn.filter((d) => d.op !== "fill" || d.fill !== COLORS.surface3);
      expect(key, `key at ${ms}`).toEqual(rest.play.drawn);
      expect(f.play.drawn.find((d) => d.fill === COLORS.surface3), `key veil at ${ms}`).toMatchObject({ ...PLAY.touch, height: PLAY.touch.height - LOBBY.keyBase, alpha: 1 }); // on its face
    }
    up(TILE, 300, 1);
    up(PLAY, 300, 2);
    for (let ms = 0; ms <= MOTION.tapOutMs; ms += 10) {
      const f = frame(300 + ms);
      expect(f[TILE.id].m, `tile ${ms} after the release`).toEqual(rest[TILE.id].m);
      expect(keyFace(f.play.drawn).y, `key ${ms} after the release`).toBe(PLAY.touch.y);
      // The veil fades as before: MOTION.releaseMs, ease out.
      if (ms === MOTION.releaseMs / 2) expect(f[TILE.id].st.pressed).toBeCloseTo(0.25, 9);
      if (ms >= MOTION.releaseMs) expect(f[TILE.id].st.pressed).toBe(0);
    }
    // A locked tap flashes its stroke in place of the shake.
    down(locked, 1000);
    up(locked, 1100);
    const f = frame(1140).daily;
    expect(f.m).toEqual(rest.daily.m);
    expect(f.st.lockFlash).toBe(true);
  });
});

describe("text under a press", () => {
  const label = (s, ctx, c) => s.secondary(ctx, c, "HERO HALL", { sub: "2 / 8 HEROES" });

  it.each([[1, 891, 411], [2, 891, 411], [1, 844, 390], [2, 844, 390], [2, 800, 360]])("keeps its size and sits on whole backing px at dpr %i, %i x %i", (dpr, width, height) => {
    const { s, ctx, frame, down, up } = openKit({ dpr, width, height });
    const words = (ms) => { frame(ms, () => label(s, ctx, s.controls[0])); return ctx.drawn.filter((d) => d.op === "text"); };
    const rest = words(-16);
    expect(rest.map((w) => w.text)).toEqual(["HERO HALL", "2 / 8 HEROES"]);
    down(TILE);
    up(TILE, 300);
    let moved = 0;
    for (const ms of [8, 16, 32, 48, 70, 200, 310, 340, 380, 420, 480, 560]) { // down, held, and the whole swing back
      const now = words(ms);
      now.forEach((w, i) => {
        expect(w.font, `${w.text} at ${ms}`).toBe(rest[i].font); // no letter changes size
        expect(Number.isInteger(Math.round(w.x * dpr * 1e6) / 1e6), `${w.text} x at ${ms}: ${w.x}`).toBe(true);
        expect(Number.isInteger(Math.round(w.y * dpr * 1e6) / 1e6), `${w.text} y at ${ms}: ${w.y}`).toBe(true);
        expect(w.x, `${w.text} x at ${ms}`).toBe(rest[i].x); // centred: the squash does not push it sideways
        if (w.y !== rest[i].y) moved += 1;
      });
      // The two lines stay in their order and close together.
      expect(now[1].y - now[0].y, `lines at ${ms}`).toBeGreaterThan(14 * s.transform.scale);
    }
    if (dpr === 2) expect(moved).toBeGreaterThan(0); // the lines do follow the squash, by whole backing px
    expect(words(300 + MOTION.tapOutMs)).toEqual(rest);
  });

  it("measures a label in the px of its control, so a row of text and glyphs still fits under the squash", () => {
    const { s, ctx, frame, down } = openKit();
    const measure = (ms) => { let w; frame(ms, () => s.kitPress(ctx, s.controls[0], () => { w = s.measureLabel(ctx, "LEVEL 12"); })); return w; };
    const rest = measure(-16);
    down(TILE);
    // The letters keep their real width; the control is 1.02 times as wide, so in its own px the label is narrower.
    expect(measure(MOTION.tapInMs) * MOTION.tapWide).toBeCloseTo(rest, 9);
  });

  it("brings the letters of a word closer together, only as far as its room asks and never so far that they touch", () => {
    const { s, ctx, frame } = openKit();
    ctx.measureText = (t) => ({ width: t.length * (7 + parseFloat(ctx.letterSpacing)) });
    const write = (fit) => { let w; frame(0, () => { w = s.kitLabel(ctx, "LIGHTHOUSE", 100, 100, { fit }); }); return w; };
    const free = write(Infinity);
    expect(write(free + 1)).toBe(free);
    for (const room of [free - 3, 70, 67]) expect(write(room), `room ${room}`).toBeCloseTo(room, 6);
    expect(write(20)).toBeGreaterThan(64); // it runs over: a check of the page finds that
  });

  it("keeps a row to the room of its text, and writes a row of text and glyphs under the word of the main key", () => {
    const { s, ctx, frame } = openKit();
    ctx.measureText = (t) => ({ width: t.length * (7 + parseFloat(ctx.letterSpacing)) });
    const row = (fit) => { let w; frame(0, () => { w = s.kitLine(ctx, [{ text: "LIGHTHOUSE", fit }], 100, 100); }); return [w, s.kitLog[0].rect.width]; };
    const [free] = row(undefined);
    expect(row(free + 1)[0]).toBe(free);
    for (const w of row(70)) expect(w).toBeCloseTo(70, 6);
    const coin = vi.fn();
    frame(0, () => s.primary(ctx, s.controls[1], "PLAY", { sub: [{ text: "A WIN GIVES 8" }, { glyph: coin, r: 7 }] }));
    expect(ctx.drawn.filter((d) => d.op === "text").map((d) => d.text)).toEqual(["PLAY", "A WIN GIVES 8"]);
    const words = s.kitLog.find((e) => e.text === "A WIN GIVES 8");
    const [, x, , r, color] = coin.mock.calls[0];
    expect([words.kind, r, color]).toEqual(["sub", 7, COLORS.accentInk]);
    const { touch } = PLAY; // the row stands in the middle of the key, the glyph after its words
    expect((words.rect.x + x + r) / 2).toBeCloseTo(touch.x + touch.width / 2, 0);
    expect(x - r).toBeGreaterThan(words.rect.x + words.rect.width);
  });

  it("still scales the text of a part that is drawn scaled as a whole", () => {
    const { s, ctx, frame } = openKit();
    const size = (k) => {
      frame(0, () => { ctx.save(); ctx.scale(k, k); s.kitLabel(ctx, "PLAY", 100, 100, { size: 32, role: "display" }); ctx.restore(); });
      return ctx.drawn.find((d) => d.op === "text").font;
    };
    expect(size(1)).toMatch(/ 32px /);
    expect(size(0.5)).toMatch(/ 16px /);
    expect(size(0.9)).toMatch(/ 29px /);
  });
});

describe("the sound a click carries", () => {
  const clicks = (sent) => sent.filter(([name]) => name === "ui_click").map(([, payload]) => payload);

  it("sends the sound the control wishes, on the release; without a wish only its id", () => {
    const door = { ...TILE, sound: "pod_open" };
    const chip = { id: "chip:mint", touch: rect(48, 150, 140, 88) };
    const own = { id: "pod:dot", touch: rect(48, 250, 140, 88), sound: "none" };
    const { sent, down, up } = openKit({ controls: [door, chip, own] });
    down(door);
    expect(clicks(sent)).toEqual([]); // sound on release
    up(door, 120);
    down(chip, 400);
    up(chip, 520);
    down(own, 800);
    up(own, 920);
    expect(clicks(sent)).toEqual([{ source: "door:hall", sound: "pod_open" }, { source: "chip:mint" }, { source: "pod:dot", sound: "none" }]);
  });

  it("a locked control sounds locked, whatever it wishes when it is open", () => {
    const locked = { ...TILE, locked: true, sound: "pod_open" };
    const { sent, fired, down, up } = openKit({ controls: [locked] });
    down(locked);
    up(locked, 120);
    expect(clicks(sent)).toEqual([{ source: "door:hall", sound: "pod_locked" }]);
    expect(fired).toEqual([]);
  });

  it("closing a sheet sounds like the way back: its close button and the scrim; a button with an action keeps its own", () => {
    const { s, sent, at } = openKit();
    const tap = (c, ms) => { at(ms); s.handlePointerDown(centre(c), s.game); at(ms + 120); s.handlePointerUp(centre(c), s.game); };
    const open = () => s.openDialog({
      title: "DAILY", lines: [], instant: true, safeId: "card:close",
      buttons: [{ id: "card:share", text: "SHARE", kind: "secondary", keepOpen: true, onPress: () => {} }, { id: "card:close", text: "CLOSE", kind: "primary" }],
    });
    open();
    tap(s.dlg.buttons[0], 0);
    tap(s.dlg.buttons[1], 400);
    at(2000);
    expect(s.activeDialog()).toBe(null);
    open();
    tap({ touch: rect(10, 10, 20, 20) }, 2400); // the scrim
    expect(clicks(sent)).toEqual([{ source: "card:share" }, { source: "card:close", sound: "back" }, { source: "dialog:scrim", sound: "back" }]);
    // A button with an action of its own may wish a sound.
    at(5000);
    s.activeDialog();
    s.openDialog({ title: "A FRIEND", lines: [], instant: true, buttons: [{ id: "later", text: "LATER" }, { id: "go", text: "PLAY", kind: "primary", sound: "confirm", onPress: () => {} }] });
    expect(s.dlg.buttons.map((b) => b.sound)).toEqual(["back", "confirm"]);
  });

  it("a scene asks for a named voice through sound(), in the same call", () => {
    const { s, sent } = openKit();
    s.sound("pod_open");
    s.sound("coin", 0.06);
    expect(sent).toEqual([["tower:sfx", { name: "pod_open" }], ["tower:sfx", { name: "coin", wait: 0.06 }]]);
  });
});

describe("ui_down, for the vibration", () => {
  const downs = (sent) => sent.filter(([name]) => name === "ui_down").map(([, payload]) => payload);

  it("goes out at touch down, before any click: medium for the primary key, light for a locked tap, nothing else", () => {
    const locked = { id: "daily", touch: rect(48, 150, 140, 88), locked: true };
    const { sent, frame, down, up } = openKit({ controls: [TILE, PLAY, locked] });
    frame(-16); // the key has been drawn as the primary
    down(PLAY);
    expect(sent).toEqual([["ui_down", { source: "play", haptic: "medium" }]]);
    up(PLAY, 120);
    down(TILE, 400);
    down(locked, 800);
    expect(downs(sent)).toEqual([{ source: "play", haptic: "medium" }, { source: "door:hall", haptic: null }, { source: "daily", haptic: "light" }]);
  });

  it("knows the key by its kind before the first frame, and takes the wish of a control", () => {
    const { sent, down } = openKit({ controls: [{ ...PLAY, kind: "primary" }, { ...TILE, haptic: "light" }, { id: "gift", touch: rect(48, 150, 140, 88), kind: "primary", haptic: "none" }] });
    down(PLAY);
    down(TILE, 100);
    down({ touch: rect(48, 150, 140, 88) }, 200);
    expect(downs(sent).map((d) => d.haptic)).toEqual(["medium", "light", null]);
  });

  it("a press from the keyboard sends it too, and a touch on nothing does not", () => {
    const { s, sent, at } = openKit();
    s.moveFocus(1);
    s.pressFocused(s.game);
    expect(sent.map(([name]) => name)).toEqual(["ui_down", "ui_click"]);
    at(500);
    s.handlePointerDown({ id: 3, x: 5, y: 5 }, s.game);
    expect(downs(sent)).toHaveLength(1);
  });
});

describe("vibration (platform/haptics.js)", () => {
  // The module keeps the time of its last tick and the loaded plugin, so every test takes a fresh one.
  const fresh = async () => {
    vi.resetModules();
    vi.doMock("@capacitor/haptics", pluginMock);
    const settings = await import("../src/config/settings.js");
    settings.loadSettings({ systemReduce: false });
    return { haptics: await import("../src/platform/haptics.js"), settings };
  };
  // A tick goes through the load of the plugin and an async bridge: wait for both, however busy the machine is.
  const settle = async () => {
    for (let i = 0; i < 3; i += 1) {
      await vi.dynamicImportSettled();
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  };

  it("ticks medium and light for a press, nothing for other values, at most once per 50 ms", async () => {
    native.on = true;
    const { haptics } = await fresh();
    expect(haptics.tick("medium", 1000)).toBe(true);
    expect(haptics.tick("light", 1030)).toBe(false); // too soon
    expect(haptics.tick("medium", 1049)).toBe(false);
    expect(haptics.tick("light", 1050)).toBe(true);
    for (const none of [null, undefined, "", "none", "heavy", "toString", 3]) expect(haptics.tick(none, 5000), String(none)).toBe(false);
    expect(haptics.tick("light", 5000)).toBe(true); // a press without a tick does not use up the gap
    await settle();
    expect(native.calls).toEqual(["MEDIUM", "LIGHT", "LIGHT"]);
  });

  it("listens to ui_down on the bus: the key ticks medium, a locked tap light, another press not at all", async () => {
    native.on = true;
    const { haptics } = await fresh();
    const bus = new EventBus();
    const off = haptics.subscribe(bus);
    let ms = 0;
    performance.now.mockImplementation(() => (ms += 100));
    bus.emit("ui_down", { source: "play", haptic: "medium" });
    bus.emit("ui_down", { source: "door:hall", haptic: null });
    bus.emit("ui_down", { source: "daily", haptic: "light" });
    bus.emit("ui_down", undefined);
    await settle();
    expect(native.calls).toEqual(["MEDIUM", "LIGHT"]);
    off();
    bus.emit("ui_down", { source: "play", haptic: "medium" });
    await settle();
    expect(native.calls).toEqual(["MEDIUM", "LIGHT"]);
  });

  it("loads the plugin on the first touch of any kind, ahead of the first tick", async () => {
    native.on = true;
    const { haptics } = await fresh();
    const listeners = [];
    vi.stubGlobal("window", { addEventListener: (type, fn, options) => listeners.push({ type, fn, options }), removeEventListener: (type, fn) => listeners.push({ removed: type, fn }) });
    const loads = native.loads;
    const off = haptics.subscribe(new EventBus());
    expect(listeners).toHaveLength(1);
    expect(listeners[0]).toMatchObject({ type: "pointerdown", options: { once: true, capture: true } });
    expect(native.loads).toBe(loads); // not before a touch
    listeners[0].fn({ type: "pointerdown" });
    await settle();
    expect(native.loads).toBe(loads + 1);
    expect(native.calls).toEqual([]); // loading is not a tick
    off();
    expect(listeners[1]).toMatchObject({ removed: "pointerdown", fn: listeners[0].fn });
  });

  it("stays silent when VIBRATION is off", async () => {
    native.on = true;
    const { haptics, settings } = await fresh();
    settings.saveSettings({ vibration: false });
    expect(haptics.tick("medium", 1000)).toBe(true);
    await settle();
    expect(native.calls).toEqual([]);
  });

  it("does nothing in a browser and never throws", async () => {
    native.on = false;
    const { haptics } = await fresh();
    const loads = native.loads;
    const bus = new EventBus();
    expect(() => haptics.subscribe(bus)).not.toThrow(); // no window here
    expect(() => haptics.warm()).not.toThrow();
    expect(() => bus.emit("ui_down", { source: "play", haptic: "medium" })).not.toThrow();
    expect(() => bus.emit("ui_down", { source: "play", haptic: {} })).not.toThrow();
    expect(() => haptics.tick("medium", 9000)).not.toThrow();
    await settle();
    expect(native.calls).toEqual([]);
    expect(native.loads).toBe(loads); // the plugin is not even loaded
  });

  it("a bridge that fails does not reach the game", async () => {
    native.on = true;
    const { haptics } = await fresh();
    const plugin = await import("@capacitor/haptics");
    vi.spyOn(plugin.Haptics, "impact").mockRejectedValue(new Error("no vibrator"));
    const failed = vi.fn();
    process.once("unhandledRejection", failed);
    expect(haptics.tick("medium", 1000)).toBe(true);
    await settle();
    await settle();
    process.off("unhandledRejection", failed);
    expect(failed).not.toHaveBeenCalled();
  });
});

// Going to another place (harness/design/lobby.md 5): the kit asks the game to travel, from the control that was
// pressed, and keeps what the place was opened with.
describe("going to another place", () => {
  const DISC = { id: "rail:heroes", touch: rect(48, 160, 64, 68), visual: rect(57, 171, 46, 46) };
  // A kit screen named as a place of the menu tree, on a game that lists its travels.
  function openPlace({ sceneName = "menu", payload, controls = [DISC, PLAY], width = 891, height = 411, travel = true, answer = true, heroSpot } = {}) {
    const kit = openKit({ controls, width, height });
    const { s } = kit;
    const went = [];
    Object.assign(s.game, { viewWidth: width, viewHeight: height, switchScene: (...a) => { went.push(["switch", ...a]); return answer; } });
    if (travel) s.game.travel = (...a) => { went.push(["travel", ...a]); return answer; };
    s.sceneName = sceneName;
    s.payload = payload;
    if (heroSpot) s.heroSpot = heroSpot;
    const press = (c, action) => {
      s.controls.find((k) => k.id === c.id).onPress = action;
      kit.down(c);
      kit.up(c, MOTION.pressMs + 5);
    };
    return { ...kit, went, press };
  }

  it("pops the control a close ended in, once and back to its size, and not over a finger or with REDUCE FLASHING", () => {
    const { s } = openPlace();
    const css = () => { const { scale, offsetX, offsetY } = s.transform; return { x: offsetX + 80 * scale, y: offsetY + 194 * scale }; };
    const at = performance.now();
    s.closedInto(css());
    expect([...s.pops.keys()]).toEqual(["rail:heroes"]);
    const start = s.pops.get("rail:heroes");
    expect(start).toBeGreaterThanOrEqual(at);
    const size = (t) => s.popScale("rail:heroes", DISC.visual, start + MOTION.popMs * t);
    expect(size(0)).toBeCloseTo(1, 5);
    expect(size(0.3)).toBeGreaterThan(1.1);
    expect(size(0.3)).toBeLessThanOrEqual(MOTION.bumpScale);
    expect([size(1), s.pops.size, size(0.3)]).toEqual([1, 0, 1]);
    s.closedInto({ x: 1, y: 1 }); // no control there
    s.closedInto(null);
    expect(s.pops.size).toBe(0);
    saveSettings({ reduceFlashing: true });
    s.closedInto(css());
    s.heroLands();
    expect([s.pops.size, Boolean(s.pokeNow)]).toEqual([0, false]);
    saveSettings({ reduceFlashing: false });
    s.heroLands();
    expect(s.pokeNow).toBe(true);
  });

  it("knows the pressed control only while its action runs, also when the action throws", () => {
    const { s, press } = openPlace();
    vi.spyOn(console, "error").mockImplementation(() => {});
    let during = null;
    expect(s.fired).toBeNull();
    press(DISC, () => { during = s.fired; });
    expect(during).toEqual({ id: "rail:heroes", rect: DISC.visual, touch: DISC.touch }); // where it shows, and where it is hit
    expect(s.fired).toBeNull();
    press(PLAY, () => { throw new Error("broken action"); });
    expect(s.fired).toBeNull();
  });

  it("asks for the guard against a double tap when a tap opens or closes a dialog, not when Android Back closes it", () => {
    const { s, press } = openPlace();
    s.game.guardTap = vi.fn();
    const spec = { title: "X", buttons: [{ id: "ok", text: "OK", kind: "primary" }], safeId: "ok" };
    press(DISC, () => s.openDialog(spec));
    expect(s.game.guardTap).toHaveBeenCalledTimes(1);
    s.dialogBack();
    expect(s.game.guardTap).toHaveBeenCalledTimes(1);
    s.dlg = null;
    s.openDialog(spec); // it opens by itself
    expect(s.game.guardTap).toHaveBeenCalledTimes(1);
    s.fired = { id: "dialog:scrim", touch: DISC.touch };
    s.dlg.safe();
    expect(s.game.guardTap).toHaveBeenCalledTimes(2);
  });

  it("presses nothing with the second tap of a double tap, on a control and on a button of a dialog", () => {
    const { s, sent, fired, down, up } = openKit();
    s.handlePointerDown({ ...centre(TILE), echo: true }, s.game);
    up(TILE, 60);
    expect([s.kitPressed.size, s.pressAt.size, s.pending, fired.length, sent.length]).toEqual([0, 0, null, 0, 0]);
    down(TILE, 400);
    expect(s.kitPressed.size).toBe(1); // a tap of its own does
    up(TILE, 460);
    const act = vi.fn();
    s.pending = null;
    s.openDialog({ title: "X", buttons: [{ id: "ok", text: "OK", kind: "primary", onPress: act }], safeId: "ok" });
    const ok = s.hitList().find((c) => c.id === "ok");
    s.handlePointerDown({ ...centre(ok), echo: true }, s.game);
    s.handlePointerUp(centre(ok), s.game);
    if (s.pending) s.firePending(s.game);
    expect(act).not.toHaveBeenCalled();
  });

  it("opens a place from the middle of the pressed control, in CSS px on any screen", () => {
    for (const [width, height] of [[891, 411], [800, 360], [844, 390]]) {
      const { s, went, press } = openPlace({ width, height });
      press(DISC, (g) => s.go(g, "hall", { hero: "zip" }));
      const { scale, offsetX, offsetY } = designBoxTransform(width, height);
      expect(went).toEqual([["travel", "hall", { hero: "zip" }, { kind: "open", origin: { x: offsetX + 80 * scale, y: offsetY + 194 * scale, r: 23 * scale }, lit: undefined }]]);
    }
  });

  it("takes the kind from the menu tree: open down, close up with no origin of its own, carry to the hero page", () => {
    const { s, went, press } = openPlace({ sceneName: "hall" });
    press(DISC, (g) => s.go(g, "workshop", { tab: "upgrades" }));
    press(DISC, (g) => s.go(g, "menu"), 400);
    expect(went.map(([, name, , o]) => [name, o.kind, Boolean(o.origin)])).toEqual([["workshop", "carry", true], ["menu", "close", false]]);
  });

  it("goes back one level up the tree, or to the place that opened this one", () => {
    for (const [sceneName, payload, to, toPayload, kind] of [
      ["hall", undefined, "menu", undefined, "close"],
      ["workshop", { tab: "thing" }, "hall", undefined, "carry"],
      ["book", { back: { scene: "hall", payload: { hero: "zip" } } }, "hall", { hero: "zip" }, "close"],
      ["settings", undefined, "menu", undefined, "close"],
    ]) {
      const { s, went } = openPlace({ sceneName, payload });
      expect(s.goBack(s.game), sceneName).toBe(true);
      expect(went, sceneName).toEqual([["travel", to, toPayload, { kind, origin: undefined, lit: undefined }]]);
    }
    const { s, went } = openPlace({ sceneName: "menu" });
    expect([s.goBack(s.game), went]).toEqual([false, []]);
  });

  it("closes the iris on the pressed key and keeps the key down until the match is there", () => {
    const { s, went, press, frame } = openPlace({ sceneName: "hall" });
    frame(-16);
    press(PLAY, (g) => s.go(g, "versus", { level: 4 }));
    expect(went).toEqual([["travel", "versus", { level: 4 }, { kind: "iris", origin: { x: 708, y: 334, r: 50 }, lit: false }]]);
    expect(s.pressAt.get("play").upMs).toBeNull(); // still down
  });

  it("closes the iris on the hero where the place has one, and the hero stays lit", () => {
    const { s, went, press } = openPlace({ heroSpot: () => ({ x: 250, y: 190 }) });
    press(PLAY, (g) => s.go(g, "versus"));
    expect(went[0][3]).toEqual({ kind: "iris", origin: { x: 250, y: 190 }, lit: true });
    press(PLAY, (g) => s.go(g, "versus", undefined, { origin: { x: 1, y: 2 } }), 500);
    expect(went[1][3]).toEqual({ kind: "iris", origin: { x: 1, y: 2 }, lit: true });
  });

  it("lets the key up again when the game did not go, and answers false", () => {
    const { s, press } = openPlace({ sceneName: "hall", answer: false });
    let went = null;
    press(PLAY, (g) => { went = s.go(g, "versus"); });
    expect(went).toBe(false);
    expect(s.pressAt.get("play").upMs).not.toBeNull();
  });

  it("is the plain switch, with the same arity, on a game without travel", () => {
    const { s, went } = openPlace({ sceneName: "settings", travel: false });
    expect(s.go(s.game, "versus")).toBe(true);
    expect(s.go(s.game, "menu", { from: "settings" })).toBe(true);
    expect(s.goBack(s.game)).toBe(true);
    expect(went).toEqual([["switch", "versus"], ["switch", "menu", { from: "settings" }], ["switch", "menu"]]);
  });

  it("shows another page of the same place with a slide inside a rect, or at once without travel", () => {
    const { s, went } = openPlace({ sceneName: "workshop", width: 800, height: 360 });
    let shown = 0;
    expect(s.goPage(s.game, { tab: "thing" }, () => { shown += 1; }, { region: rect(300, 80, 500, 290), dir: -1 })).toBe(true);
    const [, name, payload, o] = went[0];
    const { scale, offsetX, offsetY } = designBoxTransform(800, 360);
    expect([name, payload, o.kind, o.dir]).toEqual(["workshop", { tab: "thing" }, "slide", -1]);
    expect(o.region).toEqual({ x: offsetX + 300 * scale, y: offsetY + 80 * scale, width: 500 * scale, height: 290 * scale });
    expect(shown).toBe(0); // the game runs the change when it has its copy
    o.change();
    expect([shown, s.payload]).toEqual([1, { tab: "thing" }]);
    const plain = openPlace({ sceneName: "workshop", travel: false });
    expect(plain.s.goPage(plain.s.game, { tab: "design" }, () => { shown += 1; })).toBe(true);
    expect([shown, plain.s.payload, plain.went]).toEqual([2, { tab: "design" }, []]);
  });

  it("keeps what it was opened with and how it arrived, and takes its name from the first transition", () => {
    const s = new ScreenBase();
    const game = { eventBus: new EventBus(), viewWidth: 891, viewHeight: 411, dpr: 1 };
    s.enterBase(game, { from: "menu", to: "hall", payload: { hero: "zip" }, travel: { kind: "open", origin: { x: 1, y: 2 }, ms: 300 } });
    expect([s.sceneName, s.payload, s.arrival]).toEqual(["hall", { hero: "zip" }, { kind: "open", origin: { x: 1, y: 2 }, ms: 300 }]);
    s.enterBase(game, { from: "versus", to: "other" });
    expect([s.sceneName, s.payload, s.arrival]).toEqual(["hall", undefined, null]);
    s.exitBase();
  });

  it("writes on BACK where it leads, as the menu tree says", () => {
    const word = (sceneName, payload, said) => {
      const { s, ctx, frame } = openPlace({ sceneName, payload });
      s.progress = { stars: 0, coins: 0 };
      s.controls = s.frameControls({ back: said });
      frame(0, () => s.drawFrame(ctx, { backOnly: true }));
      return ctx.drawn.filter((d) => d.op === "text").map((d) => d.text).join(" ");
    };
    expect(word("hall")).toBe("HOME");
    expect(word("workshop")).toBe("HALL");
    expect(word("book", { back: { scene: "hall", payload: { hero: "zip" } } })).toBe("HALL");
    expect(word("book", {}, "BOOK")).toBe("BOOK"); // an open card: it stays in the book
    expect(word("menu")).not.toContain("HOME"); // no way back
  });
});

describe("what a scene keeps", () => {
  it("keeps its cache when it is entered again at the same size, and gives it back at another size", () => {
    const s = new ScreenBase();
    const game = { eventBus: new EventBus(), viewWidth: 891, viewHeight: 411, dpr: 2 };
    s.enterBase(game, {});
    let built = 0;
    const build = () => { built += 1; return { picture: built }; };
    s.cached("panel", build);
    s.exitBase();
    s.enterBase(game, {});
    expect([s.cached("panel", build).picture, built, s.cacheSize]).toEqual([1, 1, 1]);
    s.onResize(891, 411, game);
    expect(s.cacheSize).toBe(1);
    s.onResize(844, 390, game);
    expect(s.cacheSize).toBe(0);
    s.onResize(844, 390, { ...game, dpr: 1 }); // the same px, another density
    s.cached("panel", build);
    s.onResize(844, 390, { ...game, dpr: 1 });
    expect([built, s.cacheSize]).toEqual([2, 1]);
    s.exitBase();
  });

  it("holds 64 things at most: the oldest goes first", () => {
    const s = new ScreenBase();
    s.onResize(891, 411);
    for (let i = 0; i < 70; i += 1) s.cached(`k${i}`, () => ({ i }));
    expect(s.cacheSize).toBe(64);
    let again = 0;
    s.cached("k0", () => { again += 1; return {}; });
    s.cached("k69", () => { again += 1; return {}; });
    expect(again).toBe(1); // k0 was dropped, k69 is there
  });

  it("lists what is painted ahead only when the size of the screen is known", () => {
    const views = [];
    registerWarm((view) => { views.push(view); return []; });
    const s = new ScreenBase();
    const game = { eventBus: new EventBus(), idleJobs: new Set(), dpr: 2 };
    s.enterBase(game, {}); // entered before the first resize: a picture for a screen of 1 px would be made
    expect([views.length, game.idleJobs.size]).toEqual([0, 0]);
    Object.assign(game, { viewWidth: 844, viewHeight: 390 });
    s.onResize(844, 390, game);
    expect(views).toEqual([{ width: 844, height: 390, dpr: 2, scale: designBoxTransform(844, 390).scale }]);
    expect(game.idleJobs.has(warmOne)).toBe(true);
    s.exitBase();
  });

  it("says that heroes are drawn this frame, so a travel copies them too", () => {
    const { s } = openKit();
    const game = { ...s.game, heroDrawn: false };
    vi.spyOn(heroLayer, "safeRender").mockImplementation(() => {});
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    s.renderHeroes(game, 100, []);
    expect(game.heroDrawn).toBe(false);
    const wishes = { win: true, hop: 0.3, turn: 0.5, poke: true, arm: null, dim: 0.5, glowUp: true, trim: false };
    s.renderHeroes(game, 100, [{ slot: "hall", heroId: "dot", x: 100, feetY: 300, facing: 1, ...wishes }]);
    expect(game.heroDrawn).toBe(true);
    expect(heroLayer.safeRender.mock.lastCall[0].actors[0]).toMatchObject(wishes); // each wish of the page arrives
  });
});

describe("the vibration of a dialog", () => {
  const downs = (sent) => sent.filter(([name]) => name === "ui_down").map(([, payload]) => payload.haptic);

  it("a button of a dialog starts no match, so it does not tick, whatever its kind; a wish for medium is kept", () => {
    const { s, sent, at } = openKit();
    s.openDialog({ title: "TODAY", lines: [], buttons: [{ id: "today:later", text: "LATER", kind: "secondary" }, { id: "today:close", text: "CLOSE", kind: "primary" }], safeId: "today:close", instant: true });
    s.dlg.buttons.forEach((b, i) => { at(i * 300); s.handlePointerDown(centre(b, i + 1), s.game); });
    expect(downs(sent)).toEqual([null, null]);
    s.dlg = null;
    s.openDialog({ title: "A FRIEND ASKS", lines: [], buttons: [{ id: "ask:later", text: "LATER", kind: "secondary" }, { id: "ask:play", text: "PLAY", kind: "primary", haptic: "medium" }], safeId: "ask:later", instant: true });
    at(900);
    s.handlePointerDown(centre(s.dlg.buttons[1], 5), s.game);
    expect(downs(sent)).toEqual([null, null, "medium"]);
  });

  it("the key of the screen under a closed dialog ticks again", () => {
    const { s, sent, frame, down } = openKit();
    frame(-16);
    s.openDialog({ title: "TODAY", lines: [], buttons: [{ id: "today:close", text: "CLOSE", kind: "primary" }], safeId: "today:close", instant: true });
    s.closeDialog?.();
    s.dlg = null;
    down(PLAY, 600);
    expect(downs(sent)).toEqual(["medium"]);
  });
});

// The top bar of a page (ScreenBase.frameControls and drawFrame): what it leads to is in tests/frame.test.js.
describe("the press of the bar", () => {
  const page = () => {
    const kit = openKit({ controls: [] });
    kit.s.sceneName = "levels";
    kit.s.controls = kit.s.frameControls();
    const draw = (ms) => {
      kit.frame(ms, (ctx) => kit.s.drawFrame(ctx, { progress: { ...createProgress(), stars: 27, coins: 240 } }));
      return kit.ctx.drawn.filter((d) => d.op === "fill" && d.fill === COLORS.surface3);
    };
    return { ...kit, draw, get: (id) => kit.s.controls.find((c) => c.id === id) };
  };

  it("answers on every part with the veil and a squash, inside the band and clear of its neighbours", () => {
    for (const id of ["back", "tab:duel", "stars", "coins"]) {
      const { draw, down, get, sent, s } = page();
      expect(draw(-16), id).toEqual([]);
      const c = get(id);
      down(c);
      const [rest] = draw(0);
      expect(rest.alpha, id).toBe(1);
      expect(rest.y).toBeGreaterThanOrEqual(20);
      expect(rest.y + rest.height).toBeLessThanOrEqual(76);
      expect(rest.x, id).toBeGreaterThanOrEqual(c.touch.x - 10); // BACK: its veil starts a little left of its arrow
      expect(rest.x + rest.width, id).toBeLessThanOrEqual(c.touch.x + c.touch.width);
      const [held] = draw(MOTION.tapInMs);
      expect(held.height / rest.height, id).toBeCloseTo(MOTION.tapScale, 6);
      expect(held.width / rest.width, id).toBeCloseTo(MOTION.tapWide, 6);
      expect(sent[0], id).toEqual(["ui_down", { source: id, haptic: null }]);
      expect(s.kitPressed.size).toBe(1);
      vi.spyOn(performance, "now").mockImplementation(() => clock.ms);
    }
  });

  it("shows no veil on the lit tab: it is no control", () => {
    const { draw, s, at } = page();
    at(0);
    s.handlePointerDown({ id: 1, x: 232, y: 48 }, s.game);
    expect([draw(16), s.kitPressed.size]).toEqual([[], 0]);
  });
});
