// What the tests of the menu screens share: the baked meshes, the touch rules, small geometry and colour helpers,
// a screen without a browser. A helper that one screen only needs stays in the test file of that screen.
import { beforeAll, expect, vi } from "vitest";
import { createProgress, dayKey, saveProgress } from "../../src/config/progress.js";
import { FAMILY } from "../../src/hero/dots/family/index.js";
import { loadMesh, readyMesh } from "../../src/hero/dots/load.js";
import { bendPoint, createDotMotion } from "../../src/hero/dots/motion.js";
import { EMPTY_WORLD } from "../../src/hero/dots/world.js";
import { createRigState } from "../../src/hero/lantern/rigState.js";
import { RULES, relLumHex } from "../../src/hero/lantern/rules.js";
import { COLORS, DESIGN_BOX, GRID, HIT, MOTION, SPACE, colX } from "../../src/theme/tokens.js";
import { cardsEarned } from "../../src/hero/lantern/cards.js";
import { readFileSync } from "node:fs";

// The baked meshes, from the disk in place of the network. A test file calls this once, at its top.
// more: ids past the family, as the forms of LIGHTS OUT! ("dot4").
export function useBakedMeshes(more = []) {
  beforeAll(async () => {
    vi.stubGlobal("fetch", async (url) => {
      const file = readFileSync(new URL(`../../src/hero/dots/baked/${String(url).split("/").at(-1)}`, import.meta.url));
      return { ok: true, arrayBuffer: async () => file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) };
    });
    await Promise.all([...FAMILY.map((m) => m.id), ...more].map((id) => loadMesh(id, "small")));
    vi.unstubAllGlobals();
  });
}

// DESIGN.md touch rules: 48 px targets, 8 px gaps, nothing tappable within 40 px of the left or right edge,
// inside the top and bottom insets.
export function checkTargets(rects) {
  for (const [name, r] of rects) {
    expect(Math.min(r.width, r.height), `${name} size`).toBeGreaterThanOrEqual(HIT.min);
    expect(r.x, `${name} left`).toBeGreaterThanOrEqual(SPACE.noTapX);
    expect(r.x + r.width, `${name} right`).toBeLessThanOrEqual(DESIGN_BOX.width - SPACE.noTapX);
    expect(r.y, `${name} top`).toBeGreaterThanOrEqual(SPACE.insetTop);
    expect(r.y + r.height, `${name} bottom`).toBeLessThanOrEqual(DESIGN_BOX.height - SPACE.insetBottom);
  }
  for (let i = 0; i < rects.length; i += 1) {
    for (let j = i + 1; j < rects.length; j += 1) {
      const [an, a] = rects[i];
      const [bn, b] = rects[j];
      const gapX = Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width));
      const gapY = Math.max(b.y - (a.y + a.height), a.y - (b.y + b.height));
      expect(Math.max(gapX, gapY), `${an} vs ${bn}`).toBeGreaterThanOrEqual(HIT.gap);
    }
  }
}

// Rects. `gap` is the clear distance between two of them; under 0 they overlap.
export const R = (x, y, width, height) => ({ x, y, width, height });
export const area = (r) => r.width * r.height;
export const gap = (a, b) => Math.max(b.x - (a.x + a.width), a.x - (b.x + b.width), b.y - (a.y + a.height), a.y - (b.y + b.height));
// The 12 columns of GRID: an x on the start or on the end of a column, a value on the 4 px grid.
export const colStarts = Array.from({ length: 12 }, (_, n) => colX(n));
export const onStart = (x) => colStarts.some((s) => Math.abs(x - s) <= 0.5);
export const onEnd = (x) => colStarts.some((s) => Math.abs(x - (s + GRID.col)) <= 0.5);
export const on4 = (v) => Math.abs(v - Math.round(v / 4) * 4) <= 0.5;

export function expectRect(name, got, want) {
  for (const k of ["x", "y", "width", "height"]) expect(Math.abs(got[k] - want[k]), `${name}.${k} ${got[k]} vs ${want[k]}`).toBeLessThanOrEqual(0.5);
}

// The contrast of two hex colours, 1 to 21.
export const contrast = (a, b) => {
  const [hi, lo] = [relLumHex(a), relLumHex(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
// A see-through white token over the screen colour, as a hex.
export const onBg = (rgba) => {
  const alpha = Number(rgba.match(/([\d.]+)\)$/)[1]);
  return `#${[1, 3, 5].map((i) => Math.round(255 * alpha + parseInt(COLORS.bg.slice(i, i + 2), 16) * (1 - alpha)).toString(16).padStart(2, "0")).join("")}`;
};

// The kit places its text by the matrix of the context, so a fake context has to keep one. Starts at the phone's dpr, as Game does.
export function withMatrix(own, dpr = 1) {
  let m = [dpr, 0, 0, dpr, 0, 0];
  const stack = [];
  const by = (a, b, c, d, e, f) => { m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; };
  return Object.assign(own, {
    save: () => stack.push([m, own.globalAlpha]),
    restore: () => { if (stack.length) [m, own.globalAlpha] = stack.pop(); },
    setTransform: (...n) => { m = n; },
    translate: (x, y) => by(1, 0, 0, 1, x, y),
    scale: (x, y) => by(x, 0, 0, y, 0, 0),
    rotate: (r) => by(Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0),
    getTransform: () => ({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }),
  });
}

// A screen without a browser: `words()` draws one frame and gives every text on it with its colour, `texts()` the text
// only. `tap` takes a point of the design box through the real pointer path. `went` lists the scenes it asked for,
// `travels` the same with how it asked to travel there (kind, origin: Game.travel).
export function openScreen(scene, { state = {}, payload, width = 891, height = 411 } = {}) {
  if (!vi.isMockFunction(performance.now)) performance.now = testNow; // a test may have a clock of its own (vi.spyOn)
  const store = new Map();
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
  const full = { on: false }; // true: the phone has no room, and every save is refused
  vi.stubGlobal("localStorage", { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => { if (full.on) throw new Error("full"); store.set(k, v); } });
  saveProgress({ ...createProgress(), gift: { day: dayKey(), taken: 1 }, ...state }); // the gift of today is taken, so the bubble of Home says the next thing
  const went = [];
  const travels = [];
  const pages = []; // the slides to another page of the same scene: { payload, region, spare, dir }
  const sounds = [];
  const clicks = []; // the ui_click of every tap: { source, sound }
  const game = {
    viewWidth: width, viewHeight: height,
    switchScene: (name, p) => { went.push([name, p]); return true; },
    travel: (name, p, o) => { if (o?.change) { pages.push({ payload: p, ...o }); o.change(); return true; } went.push([name, p]); travels.push({ name, payload: p, ...o }); return true; },
    eventBus: { emit: (n, e) => { if (n === "ui_click") clicks.push(e); else if (e?.name) sounds.push(e.name); }, on: () => () => {} },
  };
  const gradient = { addColorStop() {} };
  const sprite = new Proxy({}, { get: (_o, k) => (/Gradient$/.test(String(k)) ? () => gradient : () => {}) });
  vi.stubGlobal("document", { getElementById: () => null, createElement: () => ({ getContext: () => sprite }), addEventListener() {}, removeEventListener() {} });
  const s = scene;
  s.onEnter(game, { payload });
  const own = withMatrix({ createRadialGradient: () => gradient, createLinearGradient: () => gradient, measureText: (t) => ({ width: t.length * 6 }) });
  const words = () => {
    clockMs += FRAME_MS;
    const out = [];
    let color;
    const set = (_o, k, v) => {
      if (k === "fillStyle") color = v;
      return true;
    };
    s.render(new Proxy(own, { get: (o, k) => (k === "fillText" ? (text) => out.push({ text, color }) : o[k] ?? (() => {})), set }), 1, null);
    return out;
  };
  const texts = () => words().map((w) => w.text);
  const point = (x, y, id = 1) => ({ id, x: s.transform.offsetX + x * s.transform.scale, y: s.transform.offsetY + y * s.transform.scale });
  const tap = (id) => {
    const c = s.controls.find((k) => k.id === id);
    const r = c.touch ?? c.rect;
    const pointer = point(r.x + r.width / 2, r.y + r.height / 2);
    s.handlePointerDown(pointer, game);
    s.handlePointerUp(pointer, game);
    if (s.pending) s.firePending(game);
  };
  return { s, words, texts, tap, went, travels, pages, sounds, clicks, game, point, full };
}

// The clock the scenes read, from the first openScreen() or later() of a test file on. Only the test moves it, with
// later() and by one frame for each it draws, so a slow computer changes nothing.
const FRAME_MS = 16;
let clockMs = 100_000;
const testNow = () => clockMs;
export function later(ms) {
  clockMs += ms;
  performance.now = testNow;
}
// A page that stands long enough to count as seen (src/ui/tileMarks.js); `draw` draws one frame.
export function stand(draw, ms = MOTION.seenMs) {
  draw();
  later(ms);
  draw();
}

// Points of the body of a hero in the menu, at the ticks `want` picks; ev: what happens at the first tick. Every fourth
// point of the small mesh, bent as the shader bends it.
export function menuPoints(member, ticks, want, ev = 0) {
  const motion = createDotMotion(member, { menu: true });
  motion.setWorld(EMPTY_WORLD);
  const state = createRigState();
  const mesh = readyMesh(member.id, "small");
  const out = [];
  const rig = { state: { glowUp: false }, pose(pose, yaw) {
    for (let i = 0; i < mesh.pos.length / 3; i += 4) {
      const at = mesh.pos.subarray(i * 3, i * 3 + 3);
      const bone = mesh.bone[i * 4];
      const [x, y] = bendPoint(member, pose, at, Math.max(0, bone), yaw, bone < 0 ? 0 : mesh.bone[i * 4 + 1]);
      out.push([x * member.size, y * member.size, RULES.rimPx]);
    }
  } };
  for (let t = 1; t <= ticks; t += 1) {
    state.ev = t === 1 ? ev : 0;
    motion.step(state, 1 / 60);
    if (want(t)) motion.apply(rig, 1);
  }
  return out;
}

// A save that is far along, with the cards it earns and a date for each.
export const FULL = {
  stars: 300, wins: 120, levels: "3".repeat(40), flawless: 2, dailyPlays: 40, dailyWins: 9, goalsDone: 60, bestRank: 5,
  heroWins: { hoop: 1, dot: 1234, clunk: 12, zip: 3 }, eggs: ["tower.mug", "tower.chair", "depot.forklift", "depot.chicken", "spire.cuckoo", "spire.clock"],
};
FULL.cards = cardsEarned({ ...createProgress(), ...FULL });
FULL.cardDates = Object.fromEntries(FULL.cards.map((id) => [id, "2026-12-12"]));
