import { afterEach, describe, expect, it, vi } from "vitest";
import { LanternBookScene, buildBookLayout } from "../src/scenes/LanternBookScene.js";
import { marks, newLeaves } from "../src/config/marks.js";
import { createProgress, loadProgress, saveProgress } from "../src/config/progress.js";
import { firstWorld } from "../src/hero/dots/world.js";
import { ROSTER } from "../src/hero/roster.js";
import { GRID, HIT, MOTION, TYPE } from "../src/theme/tokens.js";
import { CARDS, cardDef, cardsEarned } from "../src/hero/lantern/cards.js";
import { heroLayer, heroLookId } from "../src/scenes/versus/versusHeroLayer.js";
import { FRAME, buildFrame } from "../src/ui/frame.js";
import { DETAIL_CARD_W, GRID_CARD_W, cardRect, cardRig, cardStills, drawCard, isCardLit, stillKey } from "../src/ui/lanternCard.js";
import { menusEnd, placeCache } from "../src/ui/placeCache.js";
import { barParts } from "../src/ui/topBar.js";
import { FULL, checkTargets, stand, useBakedMeshes, withMatrix } from "./helpers/menuScreens.js";

useBakedMeshes();
const PITCH = GRID_CARD_W + 11; // from card to card on a shelf
const ROOM = { width: 1, height: 1 }; // the painted room behind the shelves (ui/bookWorld.js)

// A Star Book without a browser. `frame` draws one frame: its texts with their px and box, and the pictures it drew.
// `drag` moves one finger through the real pointer path, in design px; `run` steps the clock in ticks of 1/60 s.
function openBook({ state = {}, payload, width = 891, height = 411, refuse = false, roster } = {}) {
  const store = new Map();
  const full = { on: false };
  vi.stubGlobal("localStorage", {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => { if (full.on) throw new Error("full"); store.set(k, v); },
  });
  vi.spyOn(console, "warn").mockImplementation(() => {});
  saveProgress({ ...createProgress(), ...state });
  full.on = refuse;
  const went = [];
  const game = { viewWidth: width, viewHeight: height, dpr: 2, switchScene: (name, p) => (went.push([name, p]), true) };
  const s = roster ? new LanternBookScene(roster) : new LanternBookScene();
  s.onEnter(game, { payload });
  placeCache.take(s.placeKey("book", game.dpr), () => ROOM);
  const actors = [];
  s.renderHeroes = (_g, rig, list) => { actors.splice(0, actors.length, ...list.map((a) => ({ ...a, rig }))); };
  const gradient = { addColorStop() {} };
  const frame = () => {
    const texts = [];
    const images = [];
    const own = withMatrix({
      globalAlpha: 1, letterSpacing: "0px", font: "600 11px x", createRadialGradient: () => gradient, createLinearGradient: () => gradient,
      measureText: (t) => ({ width: t.length * (parseFloat(own.font.split(" ")[1]) * 0.62 + parseFloat(own.letterSpacing)) }),
      fillText: (text, x, y) => { // the place and the sizes in the design box
        const m = own.getTransform();
        const { scale, offsetX, offsetY } = s.transform;
        const k = Math.hypot(m.a, m.b) / game.dpr / scale;
        texts.push({
          text, x: ((m.a * x + m.c * y + m.e) / game.dpr - offsetX) / scale, y: ((m.b * x + m.d * y + m.f) / game.dpr - offsetY) / scale,
          px: parseFloat(own.font.split(" ")[1]) * k, align: own.textAlign, width: own.measureText(text).width * k,
        });
      },
      drawImage: (image, x, y, w, h) => { if (image !== ROOM) images.push({ image, x, y, w, h }); },
    }, game.dpr);
    s.render(new Proxy(own, { get: (o, k) => o[k] ?? (() => {}) }), 1, game);
    return { texts, words: texts.map((t) => t.text), images };
  };
  // The clock of the finger: `drag` takes `ms` for its way and then holds still for `hold`, so a slow drag does not run on.
  let clock = performance.now();
  vi.spyOn(performance, "now").mockImplementation(() => clock);
  const view = (p) => ({ id: 1, x: s.transform.offsetX + p.x * s.transform.scale, y: s.transform.offsetY + p.y * s.transform.scale });
  const drag = (from, to, steps = 4, { ms = 200, hold = 200 } = {}) => {
    s.handlePointerDown(view(from));
    for (let i = 1; i <= steps; i += 1) {
      clock += ms / steps;
      s.handlePointerMove(view({ x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps }));
    }
    if (steps) clock += hold;
    s.handlePointerUp(view(to), game);
    if (s.pending) s.firePending(game);
  };
  const tap = (id) => {
    const { touch, rect: r = touch } = s.controls.find((c) => c.id === id);
    drag({ x: r.x + r.width / 2, y: r.y + r.height / 2 }, { x: r.x + r.width / 2, y: r.y + r.height / 2 }, 0);
  };
  const run = (ms) => {
    clock += ms;
    for (let i = 0; i < Math.round((ms * 60) / 1000); i += 1) s.update(1 / 60);
  };
  const outside = () => drag({ x: 80, y: 300 }, { x: 80, y: 300 }, 0); // a tap beside the open card
  return { s, went, actors, frame, drag, tap, run, outside, full };
}
const cardTargets = (box) => box.shelves.flatMap((sh, i) => sh.cards.filter((c) => c.hit).map((c) => [`shelf ${i} card ${c.index}`, c.hit]));
const MID = { stars: 45, wins: 4, levels: "222333", heroWins: { dot: 3, zip: 1 }, bestRank: 1, dailyPlays: 2, met: ["gulp"], mapMatches: { tower: 6 } };
MID.cards = cardsEarned({ ...createProgress(), ...MID });

describe("star book", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    cardStills.clear();
  });

  it.each([[891, 411], [844, 390], [800, 360]])("keeps the bar, every shelf and the open card to the touch rules at %i x %i", (width, height) => {
    const { s, frame, tap } = openBook({ state: FULL, width, height });
    const bar = () => s.controls.filter((c) => /^(back|tab:.*|stars|coins)$/.test(c.id)).map((c) => [c.id, c.touch]);
    for (const tab of ["creatures", "moments"]) {
      if (tab !== s.tab) tap(`tab:${tab}`);
      expect(bar().map(([id]) => id)).toEqual(["back", ...["creatures", "moments", "records"].filter((id) => id !== tab).map((id) => `tab:${id}`), "stars", "coins"]);
      const counts = s.shelves.map((sh) => sh.cards.length);
      for (const scrollY of [0, 37, 152, 1000]) {
        for (const sx of [0, 55, 300]) {
          const b = buildBookLayout(counts, Math.min(scrollY, Math.max(0, counts.length * 152 - 314.4)), counts.map(() => sx));
          checkTargets([...bar(), ...cardTargets(b)]);
          for (const [id, r] of cardTargets(b)) expect(r.y, id).toBeGreaterThanOrEqual(GRID.bandBottom + HIT.touchGap);
        }
      }
      expect(cardTargets(s.box).length).toBeGreaterThanOrEqual(Math.min(6, s.shelves[0].cards.length)); // a whole first row at the start
    }
    tap("tab:creatures");
    tap("card:creature.clunk");
    const b = s.box;
    checkTargets([["back", FRAME.back], ["use", b.use], ["open card", b.detail]]);
    expect([b.detail.height >= 300, b.detail.x + b.detail.width / 2, b.detail.y + b.detail.height / 2]).toEqual([true, 445.5, 205.5]);
    // under an open card the bar takes no touch, but for BACK
    expect(s.controls.filter((c) => !c.disabled).map((c) => c.id)).toEqual(["back", "use", "open", "close"]);
    for (let i = 0; i < 30; i += 1) s.update(1 / 60);
    const words = frame().words;
    expect(words).toContain("BOOK"); // BACK leads to the shelves
    expect(words).not.toContain("HOME");
    expect(words.filter((w) => ["HEROES", "TROPHIES", "RECORDS", "300"].includes(w))).toEqual([]); // not drawn under it
    tap("back");
    expect(s.controls.some((c) => c.disabled)).toBe(false);
  });

  it("brings the open card from its place on the shelf, and lets it fade when it closes", () => {
    const { s, frame, tap, run } = openBook({ state: MID });
    tap("card:creature.clunk");
    expect([s.opened.shown, s.opened.from]).toEqual([0, s.box.shelves[0].cards.find((c) => s.shelves[0].cards[c.index].id === "creature.clunk").rect]);
    run(MOTION.sheetInMs / 2);
    expect(s.opened.shown).toBeCloseTo(0.5, 1);
    frame();
    run(MOTION.sheetInMs);
    expect(s.opened.shown).toBe(1);
    tap("back");
    expect(s.leaving.shown).toBe(1);
    expect(s.controls.some((c) => c.id === "card:creature.dot")).toBe(true); // the shelves answer at once
    frame();
    run(MOTION.sheetOutMs + 34);
    expect(s.leaving).toBeNull();
    s.reduceFlashing = true;
    tap("card:creature.clunk");
    run(17);
    expect(s.opened.shown).toBe(1);
    tap("back");
    expect(s.leaving).toBeNull();
  });

  it("puts one shelf per family in the order of the roster and the other cards on shelves by kind, each card once", () => {
    const { s, frame, tap } = openBook({ state: MID });
    const kins = [...new Set(ROSTER.map((c) => c.kin))];
    expect(s.shelfLists.creatures.map((sh) => sh.name)).toEqual(kins.map((k) => k.toUpperCase()));
    expect(s.shelfLists.moments.map((sh) => sh.name)).toEqual(["MATCHES", "ROAD", "DAILY", "SECRETS"]);
    const all = [...s.shelfLists.creatures, ...s.shelfLists.moments].flatMap((sh) => sh.cards.map((c) => c.id));
    expect(all.sort()).toEqual(CARDS.filter((c) => c.ready).map((c) => c.id).sort());
    const lit = CARDS.filter((c) => c.ready && MID.cards.includes(c.id));
    expect(lit.filter((c) => c.kind === "creature").map((c) => c.creature).sort()).toEqual(["clunk", "dot", "hoop", "zip"]);
    const words = frame().words;
    expect(words).toEqual(expect.arrayContaining(["ROCKY", "SHINY", "3 / 4", "1 / 4", "0 / 4", "HEROES", "TROPHIES", "RECORDS", "HOME", "45"]));
    tap("tab:moments");
    expect(frame().words).toEqual(expect.arrayContaining(["MATCHES", "ROAD", "WON 3-0", "SCOUT", "DAILY", `2 / ${10 + 2}`]));
    expect(frame().words.join(" ")).not.toMatch(/undefined|NaN|null|\?/);
    const later = new LanternBookScene(ROSTER.map((c) => (c.id === "ray" ? { ...c, ready: false } : c)));
    const ids = Object.values(later.shelfLists).flatMap((list) => list.flatMap((sh) => sh.cards.map((c) => c.id)));
    expect(ids.filter((id) => id.endsWith("ray"))).toEqual([]);
  });

  it("names each family on its shelf, and the kind of a hero on its open card only", () => {
    const { frame, tap, run } = openBook({ state: MID });
    const { words } = frame();
    for (const name of ["ROCKY", "SHINY"]) expect(words.filter((w) => w === name), name).toHaveLength(1);
    for (const name of ["METEOR", "COMET"]) expect(words).not.toContain(name);
    tap("card:creature.clunk");
    run(400);
    expect(frame().words).toEqual(expect.arrayContaining(["CLUNK", "METEOR"]));
  });

  it("scrolls a shelf sideways with a snap per card and the shelves up and down, and a drag opens no card", () => {
    const { s, drag, run, tap } = openBook({ state: MID });
    tap("tab:moments");
    const y = s.box.shelves[0].y + 50;
    drag({ x: 600, y }, { x: 420, y }, 18);
    expect([s.scrollX[0], s.opened]).toEqual([170, null]); // it starts under the finger
    run(1000);
    expect(s.scrollX[0]).toBe(PITCH);
    expect(s.box.shelves[0].cards.filter((c) => c.hit && c.hit.width === GRID_CARD_W).map((c) => c.index)).toEqual([1, 2, 3, 4, 5, 6]);
    drag({ x: 700, y }, { x: 100, y: y + 6 }, 10);
    run(1000);
    drag({ x: 700, y }, { x: 100, y }, 10);
    run(1000);
    const last = s.shelves[0].cards.length - 1;
    expect(s.box.shelves[0].cards.at(-1)).toMatchObject({ index: last, rect: { x: 161 + 5 * PITCH } }); // the last card at the right end
    drag({ x: 500, y: 320 }, { x: 510, y: 100 });
    expect(s.scrollY).toBeGreaterThan(0);
    drag({ x: 500, y: 300 }, { x: 500, y: 0 });
    run(1000);
    drag({ x: 500, y: 300 }, { x: 500, y: 0 });
    run(1000);
    const shelves = s.box.shelves;
    expect(shelves.at(-1).y + GRID_CARD_W * (4 / 3)).toBeCloseTo(389, 6); // the last shelf ends at the bottom inset
    expect(s.opened).toBe(null);
  });

  it("ends its cards where the pages end, shows nothing of the next one at rest, and lets a card that slides off go soft", () => {
    const { s, tap, frame } = openBook({ state: FULL });
    tap("tab:moments");
    const whole = () => s.box.shelves[0].cards.filter((c) => c.hit?.width === GRID_CARD_W);
    expect(whole()).toHaveLength(6);
    expect(whole().at(-1).rect.x + GRID_CARD_W).toBe(GRID.right);
    // a canvas for the card at the edge: `soft` holds what fills it last, the mask
    const soft = [];
    const layer = { getContext: () => withMatrix({
      measureText: () => ({ width: 1 }), createRadialGradient: () => ({ addColorStop() {} }),
      createLinearGradient: (from, _y, to) => ({ from, to, stops: [], addColorStop(at, color) { this.stops.push([at, color]); } }),
      ...Object.fromEntries(["beginPath", "moveTo", "lineTo", "arc", "closePath", "fill", "stroke", "clip", "rect", "roundRect", "clearRect", "fillText", "drawImage", "ellipse", "bezierCurveTo", "quadraticCurveTo"].map((k) => [k, () => {}])),
      fillRect() { if (this.globalCompositeOperation === "destination-in") soft.push(this.fillStyle); },
    }) };
    const drawn = () => { soft.length = 0; vi.stubGlobal("document", { createElement: () => layer }); frame(); vi.stubGlobal("document", undefined); return soft.map(({ from, to }) => [from, to]); };
    s.softLayer = layer;
    expect(drawn()).toEqual([]); // at rest every card is whole
    const y = s.box.shelves[0].y + 50;
    s.handlePointerDown(at(s, 1, 600, y));
    s.handlePointerMove(at(s, 1, 580, y));
    s.handlePointerMove(at(s, 1, 575, y));
    // 5 px out: gone at the end of the gap, and soft for 5 px of the shelf; the next card comes in on the other side
    expect(drawn()).toEqual([[150, 166], [851, 826]]);
    expect(soft[0].stops.map(([, color]) => color)).toEqual(["rgba(255, 255, 255, 0)", "#ffffff"]);
    s.handlePointerMove(at(s, 1, 520, y));
    expect(drawn()).toEqual([[150, 175], [851, 826]]); // no wider than that
    menusEnd(); // what was painted on that canvas goes, the parts of the bar too
    barParts(0);
  });

  it("keeps the arrow to a new card further down clear of the board under the cards", () => {
    const { s, tap, frame } = openBook({ state: { ...MID, cards: [...MID.cards, "secret.spire.all"], seen: MID.cards.map((c) => `card:${c}`) } });
    tap("tab:moments");
    s.scrollY = 0;
    s.layout();
    frame();
    const [{ y, dir }] = s.newsEdges();
    expect(dir).toBe(1);
    expect(s.box.shelves[1].y + (GRID_CARD_W * 4) / 3 - y).toBeGreaterThanOrEqual(8); // half the arrow and air
  });

  it("runs on after a flick, never back against it, gives way softly at its ends, and a touch catches it", () => {
    const { s, drag, run, tap } = openBook({ state: MID });
    tap("tab:moments");
    const y = s.box.shelves[0].y + 50;
    drag({ x: 600, y }, { x: 480, y }, 6, { ms: 80, hold: 0 });
    const left = s.scrollX[0];
    expect([left > 90, left < 120]).toEqual([true, true]);
    let last = left;
    for (let i = 0; i < 100; i += 1) {
      run(1000 / 60);
      expect(s.scrollX[0]).toBeGreaterThanOrEqual(last); // on, and on
      last = s.scrollX[0];
    }
    expect([last > 300, last % PITCH, s.glides.size]).toEqual([true, 0, 0]); // it rests on a whole card
    // a short quick one still goes one card on
    drag({ x: 500, y }, { x: 530, y }, 6, { ms: 60, hold: 0 });
    run(1500);
    expect(s.scrollX[0]).toBeLessThan(last);
    // the first end
    drag({ x: 200, y }, { x: 800, y }, 20);
    expect(s.scrollX[0]).toBeLessThan(-10);
    expect(s.scrollX[0]).toBeGreaterThan(-64);
    run(1500);
    expect(s.scrollX[0]).toBe(0);
    // the page the same, and a finger that comes down in the run stops it and opens nothing
    drag({ x: 500, y: 330 }, { x: 500, y: 210 }, 6, { ms: 80, hold: 0 });
    const low = s.scrollY;
    run(34);
    expect(s.scrollY).toBeGreaterThan(low);
    drag({ x: 500, y: 200 }, { x: 500, y: 200 }, 0);
    const held = s.scrollY;
    run(500);
    expect([s.scrollY, s.opened, s.glides.size]).toEqual([held, null, 0]);
    s.reduceFlashing = true;
    drag({ x: 600, y: 200 }, { x: 500, y: 200 }, 6, { ms: 80, hold: 0 });
    expect(s.glides.size).toBe(0); // at rest at once
  });

  it("moves a shelf by the arrow beside it, both ways, and a second finger takes no shelf from the first", () => {
    const { s, drag, run, tap } = openBook({ state: MID });
    tap("tab:moments");
    const clicks = [];
    s.game.eventBus = { emit: (name, p) => clicks.push(p?.source) };
    const y = s.box.shelves[0].y + 60;
    const press = (x) => { drag({ x, y }, { x, y }, 0); run(1500); };
    press(150); // no arrow there yet
    expect([s.scrollX[0], clicks]).toEqual([0, []]);
    press(870);
    expect([s.scrollX[0], clicks]).toEqual([5 * PITCH, ["shelf-arrow"]]); // five cards on: the last one that showed is the first
    press(870);
    expect([s.scrollX[0], clicks.length]).toEqual([s.maxOf(0), 2]);
    press(870);
    expect([s.scrollX[0], clicks.length]).toEqual([s.maxOf(0), 2]); // no arrow at the end
    press(150);
    press(150);
    expect([s.scrollX[0], s.opened]).toEqual([0, null]);
    const at = (id, x) => ({ id, x: s.transform.offsetX + x * s.transform.scale, y: s.transform.offsetY + y * s.transform.scale });
    s.handlePointerDown(at(1, 700));
    s.handlePointerMove(at(1, 650));
    s.handlePointerDown(at(2, 300));
    s.handlePointerMove(at(1, 500));
    expect(s.scrollX[0]).toBe(150);
    s.handlePointerUp(at(2, 300), s.game);
    expect([s.scrollX[0], s.drag.id]).toEqual([150, 1]);
  });

  const at = (s, id, x, y) => ({ id, x: s.transform.offsetX + x * s.transform.scale, y: s.transform.offsetY + y * s.transform.scale });

  it("adds two quick taps on the arrow of a shelf up", () => {
    const { s, drag, run, tap } = openBook({ state: FULL });
    tap("tab:moments");
    s.shelves[0].cards.push(...s.shelves[0].cards.slice(0, 12).map((c, i) => ({ ...c, id: `more.${i}` }))); // a long shelf
    s.layout();
    const y = s.box.shelves[0].y + 60;
    drag({ x: 870, y }, { x: 870, y }, 0);
    run(160);
    expect(s.scrollX[0]).toBeLessThan(600);
    drag({ x: 870, y }, { x: 870, y }, 0);
    run(1500);
    expect(s.scrollX[0]).toBe(Math.min(10 * PITCH, s.maxOf(0)));
    expect(s.scrollX[0]).toBeGreaterThan(600);
  });

  it("scrolls under a second finger while the first one only rests, and the first one taps nothing then", () => {
    const { s, run, tap } = openBook({ state: MID });
    tap("tab:moments");
    const y = s.box.shelves[0].y + 60;
    const card = s.controls.find((c) => c.id.startsWith("card:")).touch;
    s.handlePointerDown(at(s, 1, card.x + 20, card.y + 20));
    s.handlePointerDown(at(s, 2, 700, y));
    s.handlePointerMove(at(s, 2, 680, y));
    s.handlePointerMove(at(s, 2, 480, y));
    expect(s.scrollX[0]).toBe(200);
    s.handlePointerUp(at(s, 1, card.x + 20, card.y + 20), s.game);
    s.handlePointerUp(at(s, 2, 480, y), s.game);
    run(1000);
    expect([s.opened, s.pending]).toEqual([null, null]);
    expect(s.scrollX[0]).toBeGreaterThanOrEqual(200);
  });

  it("gives the page to the finger that moves first, also to the first of two and beside one that slipped on the bar", () => {
    const { s, run, tap } = openBook({ state: MID });
    tap("tab:moments");
    const y = s.box.shelves[0].y + 60;
    s.handlePointerDown(at(s, 1, 700, y));
    s.handlePointerDown(at(s, 2, 300, y)); // it lands a moment later and rests
    s.handlePointerMove(at(s, 1, 680, y));
    s.handlePointerMove(at(s, 1, 580, y));
    expect(s.scrollX[0]).toBe(100);
    s.handlePointerUp(at(s, 1, 580, y), s.game);
    s.handlePointerUp(at(s, 2, 300, y), s.game);
    run(1000);
    expect([s.opened, s.fingers.size]).toEqual([null, 0]);
    const from = s.scrollX[0];
    s.handlePointerDown(at(s, 3, 300, 40)); // on the top bar
    s.handlePointerMove(at(s, 3, 312, 44));
    s.handlePointerDown(at(s, 1, 500, y));
    s.handlePointerMove(at(s, 1, 520, y));
    s.handlePointerMove(at(s, 1, 560, y));
    expect(s.scrollX[0]).toBe(from - 40);
  });

  it("a finger that slipped on the bar, or beside the one that drags, taps nothing where it lifts", () => {
    const { s, tap } = openBook({ state: MID });
    tap("tab:moments");
    const [y, y2] = [0, 1].map((i) => s.box.shelves[i].y + 60);
    s.handlePointerDown(at(s, 1, 850, 60)); // the bar, over the arrow of the first shelf
    s.handlePointerMove(at(s, 1, 870, y));
    s.handlePointerUp(at(s, 1, 870, y), s.game);
    expect([s.glides.size, s.pending]).toEqual([0, null]);
    s.handlePointerDown(at(s, 1, 500, y));
    s.handlePointerMove(at(s, 1, 480, y));
    s.handlePointerDown(at(s, 2, 840, y2));
    s.handlePointerMove(at(s, 2, 870, y2));
    s.handlePointerUp(at(s, 2, 870, y2), s.game);
    expect([s.glides.size, s.pending, s.fingers.size]).toEqual([0, null, 1]);
  });

  it("does not follow the first finger back to where it started when it moves after another one swiped", () => {
    const { s, tap } = openBook({ state: MID });
    tap("tab:moments");
    const y = s.box.shelves[0].y + 60;
    s.handlePointerDown(at(s, 1, 300, y));
    s.handlePointerDown(at(s, 2, 700, y));
    s.handlePointerMove(at(s, 2, 690, y));
    s.handlePointerMove(at(s, 2, 590, y));
    s.handlePointerUp(at(s, 2, 590, y), s.game);
    s.handlePointerMove(at(s, 1, 290, y));
    s.handlePointerMove(at(s, 1, 280, y));
    expect(s.scrollX[0]).toBe(110);
  });

  it("takes the second tap of a double tap for a swipe, never for a tap on a card or an arrow", () => {
    const { s, tap } = openBook({ state: MID });
    tap("tab:moments");
    const y = s.box.shelves[0].y + 60;
    const card = s.controls.find((c) => c.id.startsWith("card:")).touch;
    for (const x of [card.x + 20, 870]) {
      s.handlePointerDown({ ...at(s, 1, x, y), echo: true });
      s.handlePointerUp({ ...at(s, 1, x, y) }, s.game);
      expect([s.opened, s.pending, s.glides.size]).toEqual([null, null, 0]);
    }
    s.handlePointerDown({ ...at(s, 1, 700, y), echo: true });
    s.handlePointerMove(at(s, 1, 680, y));
    s.handlePointerMove(at(s, 1, 580, y));
    expect(s.scrollX[0]).toBe(100);
  });

  it("stops what runs when the tab changes, and brings a shelf back to a whole card when its touch is cancelled", () => {
    const { s, drag, run, tap } = openBook({ state: MID });
    tap("tab:moments");
    const y = s.box.shelves[0].y + 60;
    drag({ x: 600, y }, { x: 480, y }, 6, { ms: 80, hold: 0 });
    run(50);
    expect(s.glides.size).toBe(1);
    s.setTab("creatures");
    run(200);
    expect([s.glides.size, s.scrollX.every((x) => x === 0), s.scrollY]).toEqual([0, true, 0]);
    s.setTab("moments");
    s.handlePointerDown(at(s, 1, 600, y));
    s.handlePointerMove(at(s, 1, 580, y));
    s.handlePointerMove(at(s, 1, 500, y));
    expect(s.scrollX[0]).toBe(80);
    s.handlePointerCancel(at(s, 1, 500, y));
    run(1500);
    expect(s.scrollX[0]).toBe(PITCH);
  });

  it("asks for the guard against a double tap when a tap opens or closes a card", () => {
    const { s, tap, outside } = openBook({ state: MID });
    s.game.guardTap = vi.fn();
    tap("card:creature.dot");
    expect(s.game.guardTap).toHaveBeenCalledTimes(1);
    tap("open"); // it turns round
    expect(s.game.guardTap).toHaveBeenCalledTimes(1);
    outside();
    expect(s.game.guardTap).toHaveBeenCalledTimes(2);
  });

  it("answers the keyboard: the arrows go from card to card and the shelves follow, Enter opens, Tab goes round", () => {
    const { s, run, tap } = openBook({ state: MID });
    tap("tab:moments");
    const key = (code, more = {}) => { s.onKeyDown({ code, ...more }); if (s.pending) s.firePending(s.game); run(700); };
    const id = (shelf, card) => `card:${s.shelves[shelf].cards[card].id}`;
    key("ArrowRight");
    expect(s.focusId).toBe(id(0, 0)); // the first one starts at the first card
    for (let i = 0; i < 8; i += 1) key("ArrowRight");
    expect([s.focusId, s.scrollX[0]]).toEqual([id(0, 8), 3 * PITCH]);
    expect(s.focusable().some((c) => c.id === s.focusId)).toBe(true);
    key("ArrowDown");
    key("ArrowDown");
    expect(s.focusId.startsWith("card:") && s.shelves[2].cards.some((c) => `card:${c.id}` === s.focusId)).toBe(true);
    expect(s.scrollY).toBeGreaterThan(0);
    const card = s.focusId;
    key("Enter");
    expect(`card:${s.opened.card.id}`).toBe(card);
    key("ArrowRight"); // nothing to go to
    expect(`card:${s.opened.card.id}`).toBe(card);
    s.goBack(s.game);
    expect([s.opened, s.focusId]).toEqual([null, card]);
    key("Tab");
    expect(s.focusId).not.toBe(card);
  });

  it("opens at the shelf of a new card, and points to one that lies under or over the screen", () => {
    const news = (id) => ({ ...MID, cards: [...MID.cards, id], seen: MID.cards.map((c) => `card:${c}`) });
    const { s, tap, frame, drag, run } = openBook({ state: news("secret.spire.all") });
    tap("tab:moments");
    const shelf = s.shelves.findIndex((sh) => sh.cards.some((c) => c.id === "secret.spire.all"));
    expect([shelf, s.scrollY, s.newsEdges()]).toEqual([3, s.maxOf("page"), []]);
    drag({ x: 500, y: 95 }, { x: 500, y: 410 }, 20);
    run(1500);
    frame();
    expect([s.scrollY, s.newsEdges()]).toEqual([0, [expect.objectContaining({ shelf: 3, dir: 1 })]]);
    const { y } = s.newsEdges()[0];
    drag({ x: 130, y }, { x: 130, y }, 0);
    run(1500);
    frame();
    expect([s.scrollY, s.newsEdges()]).toEqual([s.maxOf("page"), []]);
    // one on the first shelf: the arrow up goes before the arrow of the shelf it lies on
    vi.unstubAllGlobals();
    const first = s.shelves[0].cards.find((c) => !MID.cards.includes(c.id)).id;
    const up = openBook({ state: news(first) });
    up.tap("tab:moments");
    const over = up.s.shelves.findIndex((sh) => sh.cards.some((c) => c.id === first));
    up.s.scrollY = up.s.maxOf("page");
    up.s.scrollX = up.s.shelves.map((_, i) => up.s.maxOf(i));
    up.s.layout();
    up.frame();
    const [edge] = up.s.newsEdges();
    expect(edge).toMatchObject({ shelf: over, dir: -1 });
    const before = [...up.s.scrollX];
    up.drag({ x: 150, y: edge.y }, { x: 150, y: edge.y }, 0);
    up.run(1500);
    expect([up.s.scrollX, up.s.scrollY]).toEqual([before, over * 152]);
  });

  it("gives the hero it stored back to the hall, and keeps USE when the phone stored nothing", () => {
    const back = { scene: "hall", payload: { hero: "dot" } };
    const { s, went, tap } = openBook({ state: MID, payload: { back } });
    tap("card:creature.clunk");
    tap("use");
    tap("back");
    tap("back");
    expect([went, loadProgress().equipped.hero]).toEqual([[["hall", { hero: "clunk" }]], "clunk"]);
    expect(s.payload.back.payload.hero).toBe("clunk");
    vi.unstubAllGlobals();
    const refused = openBook({ state: MID, payload: { back }, refuse: true });
    refused.tap("card:creature.clunk");
    refused.tap("use");
    refused.run(400);
    const { words } = refused.frame();
    expect(words).toEqual(expect.arrayContaining(["USE", "NOT SAVED ON THIS PHONE"]));
    expect(words).not.toContain("ON");
    refused.tap("back");
    refused.tap("back");
    expect(refused.went).toEqual([["hall", { hero: "dot" }]]);
  });

  it("opens a card with a tap, turns it in 300 ms and draws one live hero on its detail side only", () => {
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    vi.spyOn(heroLayer, "snapshot").mockImplementation((_d, _p, w, h) => ({ width: w, height: h, close() {} }));
    const { s, frame, actors, run, tap, outside } = openBook({ state: MID });
    tap("card:creature.dot");
    frame();
    expect(actors).toEqual([expect.objectContaining({ slot: "book-card", heroId: heroLookId("dot", firstWorld("dot")), x: -400, win: false })]); // made while it turns
    run(150);
    expect(s.opened.turn).toBeCloseTo(0.5, 6);
    run(150);
    expect(s.opened.turn).toBe(1);
    const { words, images } = frame();
    expect(words).toEqual(expect.arrayContaining(["LIKES: new friends", "ON"])); // Dot is in use
    const rig = cardRig(new Proxy({ measureText: (t) => ({ width: t.length * 7 }) }, { get: (o, k) => o[k] ?? (() => {}) }), cardDef("creature.dot"), loadProgress(), s.box.detail);
    expect(actors).toEqual([expect.objectContaining({ heroId: rig.heroId, x: rig.x, win: true })]);
    expect(images.every((im) => im.w < 100)).toBe(true); // the open card shows the live creature, not a still
    tap("open");
    run(300);
    frame();
    expect([s.opened.turn, actors]).toEqual([0, []]); // on its front again: no creature off the stage
    outside();
    frame();
    expect([s.opened, actors]).toEqual([null, []]);
    vi.unstubAllGlobals();
    const fresh = openBook({ state: { stars: 12 } });
    fresh.tap("card:creature.hoop"); // not lit: no hero, no USE
    fresh.run(400);
    expect(fresh.frame().words).toEqual(expect.arrayContaining(["TO GET IT: BEAT LEVEL 6", "0 / 6"]));
    expect([fresh.actors, fresh.s.controls.some((c) => c.id === "use")]).toEqual([[], false]);
  });

  it("puts a lit hero in use with USE, and says NOT SAVED when the phone refuses", () => {
    const { frame, tap, run } = openBook({ state: MID });
    tap("card:creature.clunk");
    run(400);
    expect(frame().words).toContain("USE");
    tap("use");
    expect(loadProgress().equipped.hero).toBe("clunk");
    expect(frame().words).toContain("ON");
    vi.unstubAllGlobals();
    const refused = openBook({ state: MID, refuse: true });
    refused.tap("card:creature.clunk");
    refused.tap("use");
    refused.run(34);
    expect(refused.frame().words).toContain("NOT SAVED ON THIS PHONE");
    refused.outside();
    refused.tap("card:creature.dot"); // another card starts with no warning
    expect(refused.frame().words).not.toContain("NOT SAVED ON THIS PHONE");
  });

  it("with reduceFlashing shows the detail side at once, with no turn", () => {
    const { s, run, tap } = openBook({ state: MID });
    s.reduceFlashing = true;
    tap("card:creature.clunk");
    run(1000 / 60);
    expect(s.opened.turn).toBe(1);
    tap("open");
    run(1000 / 60);
    expect(s.opened.turn).toBe(0);
  });

  it("scrolls nothing with a drag that starts on the top bar, and that drag presses nothing", () => {
    const { s, drag, went } = openBook({ state: MID });
    const tab = s.controls.find((c) => c.id === "tab:moments").touch;
    const from = { x: tab.x + tab.width / 2, y: tab.y + tab.height / 2 };
    drag(from, { x: from.x, y: from.y + 30 });
    drag({ x: 300, y: 40 }, { x: 600, y: 40 });
    expect([s.scrollY, s.scrollX.every((x) => x === 0), s.tab, went]).toEqual([0, true, "creatures", []]);
  });

  it("opens at the card it is given, and BACK goes straight to where the book came from; any other card it closes", () => {
    const back = { scene: "game_over", payload: { seen: true } };
    const { s, went, tap } = openBook({ state: MID, payload: { card: "secret.spire.all", back } });
    expect([s.tab, s.opened.card.id]).toEqual(["moments", "secret.spire.all"]);
    const i = s.shelves.findIndex((sh) => sh.cards.some((c) => c.id === "secret.spire.all"));
    const shown = s.box.shelves[i].cards.find((c) => s.shelves[i].cards[c.index].id === "secret.spire.all");
    expect([shown.hit.width, shown.hit.height]).toEqual([shown.rect.width, expect.closeTo(shown.rect.height, 6)]); // all of it shows
    tap("back");
    expect(went).toEqual([["game_over", { seen: true }]]);
    const looked = openBook({ state: MID, payload: { card: "secret.spire.all", back } });
    looked.outside(); // the player looks on: the shelves, then a card of them
    expect([looked.s.opened, looked.frame().words.includes("RESULT")]).toEqual([null, true]);
    looked.tap("card:secret.spire.all");
    looked.run(400);
    expect(looked.frame().words).toContain("BOOK");
    expect(looked.frame().words).not.toContain("RESULT");
    looked.tap("back");
    expect([looked.s.opened, looked.went]).toEqual([null, []]);
    looked.tap("back");
    expect(looked.went).toEqual([["game_over", { seen: true }]]);
    const plain = openBook({ payload: { card: "creature.hoop" } });
    expect([plain.s.tab, plain.s.opened.card.id]).toEqual(["creatures", "creature.hoop"]);
    const none = openBook();
    expect([none.s.tab, none.s.opened]).toEqual(["creatures", null]);
    none.tap("back");
    expect(none.went).toEqual([["menu", undefined]]);
  });

  it("still goes back to Result when it is entered again with the target of a tab of the frame", () => {
    const back = { scene: "game_over", payload: { seen: true } };
    const tab = buildFrame({ scene: "book", payload: { card: "moment.firstWin", back }, active: "moments" }).controls.find((c) => c.id === "tab:creatures");
    const { s, went, tap } = openBook({ state: MID, payload: tab.target.payload });
    expect(s.opened).toBeNull(); // the card stays on the tab it was opened on
    tap("back");
    expect(went).toEqual([["game_over", { seen: true }]]);
  });

  it("draws one picture per card that shows, makes one new picture a frame, and keeps 24 different ones at most", () => {
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    const made = vi.spyOn(heroLayer, "snapshot").mockImplementation((_d, _p, w, h) => ({ width: w, height: h, close() {} }));
    for (const state of [{}, MID, FULL]) {
      cardStills.clear();
      const { s, frame, tap, run, outside } = openBook({ state });
      for (const tab of ["creatures", "moments"]) {
        if (tab !== s.tab) tap(`tab:${tab}`); // the lit tab is no control
        let images = [];
        for (let i = 0; i < 30; i += 1) {
          const before = made.mock.calls.length;
          images = frame().images;
          expect(made.mock.calls.length - before).toBeLessThanOrEqual(1);
        }
        const shown = s.box.shelves.flatMap((sh, i) => sh.cards.filter((c) => !s.shelves[i].cards[c.index].robot)).length; // a robot is painted: it needs no picture
        expect([images.length, s.quads]).toEqual([shown, shown]);
        tap(s.controls.find((c) => c.id.startsWith("card:")).id);
        run(400);
        for (let i = 0; i < 3; i += 1) images = frame().images;
        expect(images.length).toBe(shown + (s.opened.card.kind === "creature" && isCardLit(loadProgress(), s.opened.card) ? 0 : 1));
        outside();
      }
      // The pictures stay for the next visit; they go when a match starts.
      s.onExit();
      expect(cardStills.map.size).toBeGreaterThan(0);
      menusEnd();
      expect(cardStills.map.size).toBe(0);
    }
    // a page with more than 24 different pictures: the 25th card draws its glass empty
    const { s } = openBook();
    Object.assign(s, { frameKeys: new Set(), fresh: 99 });
    const given = Array.from({ length: 30 }, (_, i) => s.picture(`c${i} null true false 88x117`));
    expect(given.filter(Boolean)).toHaveLength(24);
    expect(s.picture("c3 null true false 88x117")).toBe(true); // a key drawn this frame again costs nothing
  });

  it("asks the still cache for the key the book counts: one stillKey for drawCard and the book (front, detail, night lights)", () => {
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    vi.spyOn(heroLayer, "snapshot").mockImplementation((_d, _p, w, h) => ({ width: w, height: h, close() {} }));
    const state = { ...createProgress(), ...MID, heroWins: { dot: 10 } };
    const ctx = new Proxy({ measureText: (t) => ({ width: t.length * 7 }), createRadialGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => o[k] ?? (() => {}) });
    const asked = vi.spyOn(cardStills, "get");
    for (const id of ["creature.dot", "moment.glowup.dot", "moment.firstWin", "creature.gulp"]) {
      for (const look of [{ px: 2 }, { px: 2, turn: 1 }, { px: 1, family: false }]) {
        const card = cardDef(id);
        const r = cardRect(0, 0, look.turn ? DETAIL_CARD_W : GRID_CARD_W);
        asked.mockClear();
        drawCard(ctx, card, state, r, look);
        expect(asked.mock.calls.map(([key]) => key), `${id} ${JSON.stringify(look)}`).toEqual([stillKey(ctx, card, state, r, look)]);
        asked.mockClear();
        drawCard(ctx, card, state, r, { ...look, picture: false });
        expect(asked).not.toHaveBeenCalled(); // the glass is empty; the card is the same card (its bio stays on the detail side)
      }
    }
    expect(stillKey(ctx, cardDef("moment.glowup.dot"), state, cardRect(0, 0, 88), { px: 2 })).not.toBe(stillKey(ctx, cardDef("creature.dot"), state, cardRect(0, 0, 88), { px: 2 }));
  });

  it.each([[891, 411], [844, 390], [800, 360]])("keeps every text at 12 real px or more at %i x %i, on a fresh, a mid and a full save, on both sides of an open card", (width, height) => {
    for (const state of [{}, MID, FULL]) {
      const { s, frame, tap, run, outside } = openBook({ state, width, height });
      const small = () => frame().texts.filter((t) => t.px * s.transform.scale < TYPE.floorReal - 0.01).map((t) => [t.text, t.px * s.transform.scale]);
      for (const tab of ["creatures", "moments"]) {
        if (tab !== s.tab) tap(`tab:${tab}`); // the lit tab is no control
        const ids = s.controls.filter((c) => c.id.startsWith("card:")).map((c) => c.id);
        expect(small()).toEqual([]);
        for (const id of ids.slice(0, 3)) {
          tap(id);
          run(MOTION.sheetInMs + MOTION.revealMs + 34); // in its place and turned: on its way and in the turn it is smaller
          for (const side of ["detail", "front"]) {
            expect(small(), `${id}, ${side}`).toEqual([]);
            tap("open");
            run(1000); // turned, and the spring of the press is out
          }
          outside();
        }
      }
      vi.unstubAllGlobals();
    }
  });

  it("fills the page: two whole shelves that end near the foot, the next one looks out under them, and the names stay left of the cards", () => {
    for (const [width, height] of [[891, 411], [844, 390], [800, 360]]) {
      const { s, frame, tap } = openBook({ state: FULL, width, height });
      tap("tab:moments");
      const foot = (i) => s.box.shelves[i].y + s.box.shelves[i].cards[0].rect.height;
      expect([foot(1) > 370, foot(1) <= 389, s.box.shelves[2].y < 398]).toEqual([true, true, true]);
      const names = frame().texts.filter((t) => ["MATCHES", "ROAD"].includes(t.text));
      expect(names).toHaveLength(2);
      for (const t of names) expect(t.x + t.width, t.text).toBeLessThanOrEqual(s.box.view.x);
      vi.unstubAllGlobals();
    }
  });

  it("counts the heroes as the hero hall does, and the same heroes at night on their own", () => {
    const { frame } = openBook({ state: FULL });
    const counts = frame().words.filter((w) => /^\d \/ \d$/.test(w));
    expect(counts.slice(0, 4)).toEqual(["4 / 4", "2 / 4", "4 / 4", "0 / 4"]); // 8 heroes; Dot and Clunk have 10 wins
  });

  it("puts a hero in use without undoing a match that was played in another tab", () => {
    const { tap } = openBook({ state: MID });
    tap("card:creature.clunk");
    saveProgress({ ...loadProgress(), stars: 48, wins: 5 }); // the other tab
    tap("use");
    expect(loadProgress()).toMatchObject({ stars: 48, wins: 5, equipped: { hero: "clunk" } });
  });
});

// Travel and the menu tree (harness/design/lobby.md 5): the book opens at the tab it is given, and BACK goes where
// the tree says, with the word of that place on it.
describe("the book in the menu tree", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const withTravel = (open) => {
    const travels = [];
    open.s.game.travel = (name, payload, o) => { travels.push([name, payload, o?.kind]); return true; };
    return travels;
  };

  it("opens at the tab of its payload, and at HEROES for a tab it does not have", () => {
    expect(openBook({ payload: { tab: "moments" } }).s.tab).toBe("moments");
    expect(openBook({ payload: { tab: "nowhere" } }).s.tab).toBe("creatures");
    expect(openBook().s.tab).toBe("creatures");
    expect(openBook({ payload: { card: "creature.dot", tab: "moments" } }).s.tab).toBe("creatures"); // the card wins
  });

  it("closes to the lobby, to the hall that opened it, and fades back to a result", () => {
    const home = openBook();
    const a = withTravel(home);
    home.tap("back");
    expect([a, home.frame().words.includes("HOME")]).toEqual([[["menu", undefined, "close"]], true]);
    const hall = openBook({ payload: { back: { scene: "hall", payload: { hero: "zip" } } } });
    const b = withTravel(hall);
    expect(hall.frame().words).toContain("HALL");
    hall.tap("back");
    expect(b).toEqual([["hall", { hero: "zip" }, "close"]]);
    const result = openBook({ payload: { card: "moment.firstWin", back: { scene: "game_over", payload: { won: true, seen: true } } }, state: FULL });
    const c = withTravel(result);
    result.run(400);
    expect(result.frame().words).toContain("RESULT");
    result.s.goBack(result.s.game); // the card came from there: no page in between
    expect(c).toEqual([["game_over", { won: true, seen: true }, "fade"]]);
    expect(result.s.sceneName).toBe("book");
  });

  // New cards: a dot on each, and it goes when that card itself was on the screen.
  const news = () => newLeaves(loadProgress()).filter((key) => key.startsWith("card:")).map((key) => key.slice(5));
  const shows = (s) => s.box.shelves.flatMap((shelf, i) => shelf.cards.filter((c) => c.hit).map((c) => s.shelves[i].cards[c.index].id));

  it("clears the mark of the cards that stood on the screen, and of no other", () => {
    const { s, tap, frame, drag, run } = openBook({ state: { ...FULL, seen: [] } });
    const all = news();
    const on = (tab) => all.filter((id) => s.shelfLists[tab].some((shelf) => shelf.cards.some((c) => c.id === id)));
    frame();
    tap("tab:moments");
    expect(news()).toEqual(all); // HEROES was only passed
    const first = shows(s).filter((id) => all.includes(id));
    expect(first.length).toBeLessThan(on("moments").length); // else this test proves nothing
    stand(frame);
    expect(news()).toEqual(all.filter((id) => !first.includes(id)));
    expect(marks(loadProgress()).tabs.book).toMatchObject({ creatures: true, moments: true });
    // the end of the first shelf comes in: its cards too, when it stands still
    const y = s.box.shelves[0].y + 40;
    drag({ x: 700, y }, { x: 200, y });
    frame();
    run(1000);
    const second = shows(s).filter((id) => all.includes(id) && !first.includes(id));
    expect(second.length).toBeGreaterThan(0);
    stand(frame);
    expect(news()).toEqual(all.filter((id) => !first.includes(id) && !second.includes(id)));
    s.onExit();
    expect(news()).toEqual(all.filter((id) => !first.includes(id) && !second.includes(id))); // leaving clears nothing more
  });

  it("clears nothing while a finger scrolls, while a shelf runs on, during a travel, or under an open card but that card", () => {
    const { s, frame, tap } = openBook({ state: { ...FULL, seen: [] }, payload: { tab: "moments" } });
    const all = news();
    s.game.travelling = true;
    stand(frame);
    s.game.travelling = false;
    s.drag = { id: 1, moved: true };
    stand(frame);
    s.drag = null;
    s.glides.set(0, { from: 0, to: 100, tau: 100, atMs: 0 });
    stand(frame);
    s.glides.clear();
    expect(news()).toEqual(all);
    const [id] = shows(s).filter((x) => all.includes(x));
    tap(`card:${id}`);
    stand(frame);
    expect(news()).toEqual(all.filter((x) => x !== id));
  });

  it("points with a dot to a new card that lies beyond the end of a shelf", () => {
    const only = openBook({ state: { ...FULL, seen: [] } }).s.shelfLists.moments[0].cards.at(-1).id;
    const { s, frame } = openBook({ state: { ...FULL, seen: FULL.cards.filter((id) => id !== only).map((id) => `card:${id}`) }, payload: { tab: "moments" } });
    const at = [];
    vi.spyOn(s.marks, "draw").mockImplementation((_ctx, _px, key, x, y, now) => { if (s.marks.alpha(key, now) > 0) at.push([key, x > 840]); });
    frame();
    expect(news()).toEqual([only]);
    expect(at).toEqual([[`card:${only}`, true]]);
  });

  it("slides the shelves to another tab and keeps the way back to the caller", () => {
    const back = { scene: "game_over", payload: { won: true } };
    const { s, tap } = openBook({ state: MID, payload: { tab: "creatures", back } });
    const pages = [];
    s.game.travel = (name, payload, o) => { pages.push([name, payload.tab, o.kind, o.dir]); expect(s.tab).not.toBe(payload.tab); o.change(); return true; };
    tap("tab:moments");
    tap("tab:creatures");
    expect(pages).toEqual([["book", "moments", "slide", 1], ["book", "creatures", "slide", -1]]);
    expect(s.payload.back).toBe(back);
    expect(s.tab).toBe("creatures");
  });
});
