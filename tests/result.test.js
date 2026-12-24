import { useGift } from "../src/config/gifts.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameOverScene, SHOW_START_MS, SKIP_GUARD_SECONDS, buildResultLayout, cardMoment, cardTimes, gotPanel } from "../src/scenes/GameOverScene.js";
import {
  POP_MS, REST_MS, ROWS_MAX, SLOTS_MAX, WORDS_MS, giftKey, giftsOf, gotRows, nextPrize, slotAt, slotsMs, slotsOf, starRows, wayTo, wrapMoment,
} from "../src/ui/resultParts.js";
import { BOT_RANKS, GOALS, ROAD, createProgress, isUnlocked, loadProgress, recordMatch, saveProgress, worldOf } from "../src/config/progress.js";
import { KINDS, levelFor } from "../src/config/levels.js";
import { newLeaves } from "../src/config/marks.js";
import { POWERS } from "../src/config/powers.js";
import { EMPTY_WORLD } from "../src/hero/dots/world.js";
import { ROSTER } from "../src/hero/roster.js";
import { DESIGN_BOX, GRID, HIT, MOTION, SPACE } from "../src/theme/tokens.js";
import { CARDS, cardsEarned } from "../src/hero/lantern/cards.js";
import { heroLayer, heroLookId } from "../src/scenes/versus/versusHeroLayer.js";
import { cardStills, menuStills } from "../src/ui/lanternCard.js";
import { menusEnd } from "../src/ui/placeCache.js";
import { checkTargets, later, useBakedMeshes, withMatrix } from "./helpers/menuScreens.js";

useBakedMeshes();

const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe("result layout", () => {
  const cases = [false, true].flatMap((side) => [0, 1, 2, 3].flatMap((slots) => [{ side, slots }, { side, slots, card: true }, { side, slots, card: true, guest: true }]));

  it.each(cases.map((c) => [JSON.stringify(c), c]))("keeps the touch rules and covers nothing with %s", (_name, c) => {
    const b = buildResultLayout(c);
    expect([Boolean(b.side), Boolean(b.as), b.slots.length]).toEqual([c.side, Boolean(c.guest), c.slots]);
    const named = [...Object.entries({ primary: b.primary, home: b.home, side: b.side, as: b.as, prize: b.prize }).filter(([, r]) => r), ...b.slots.map((r, i) => [`slot ${i}`, r])];
    checkTargets(named);
    for (const [name, r] of named) expect(Math.min(r.width, r.height), name).toBeGreaterThanOrEqual(HIT.touch);
    expect(b.primary).toEqual(buildResultLayout().primary); // the main key is at one place in every case
    const all = [...named, ["panel", gotPanel(ROWS_MAX).rect]];
    all.forEach(([an, a], i) => all.slice(i + 1).forEach(([bn, r]) => expect(overlap(a, r), `${an} over ${bn}`).toBe(false)));
    if (c.card) expect([b.prize.width, b.prize.y >= SPACE.insetTop]).toEqual([225, true]);
  });

  it("makes the panel as tall as its rows, clear of the main key", () => {
    const heights = Array.from({ length: ROWS_MAX }, (_, i) => gotPanel(i + 1));
    for (const { rect: r, pitch } of heights) {
      expect(pitch).toBeGreaterThanOrEqual(20); // 16 px words
      expect(r.y + r.height).toBeLessThanOrEqual(buildResultLayout().primary.y - HIT.gap);
    }
    expect(heights[0].rect.height).toBeLessThan(heights[1].rect.height); // no blank panel
  });
});

// What a match gave, and the order in which it is shown.
describe("the parts of the result", () => {
  const goal = (label) => ({ label, stars: 2, goal: true });
  const row = (label) => (r) => r.label === label;

  it("gives stars and coins lines of their own, and says what a toy can do now", () => {
    const s = { breakdown: [{ label: "WIN", stars: 3 }, { label: "WON 3-0", stars: 1 }, goal(GOALS.flare.label)], coins: { from: 100, to: 150 }, grows: 1, rankFrom: 0, rankTo: 1 };
    expect(gotRows(s)).toEqual([
      { label: "WIN", stars: 3 }, { label: "WON 3-0", stars: 1 }, { label: GOALS.flare.label, stars: 2 }, { label: "COINS", coins: 50 }, { label: "MAKE A TOY BIGGER", grows: 1 },
    ]);
    const plain = { ...s, breakdown: s.breakdown.slice(0, 1), grows: 0 };
    expect(gotRows(plain, { ranked: true }).at(-1)).toEqual({ label: "ROBOT RANK UP", rank: 1 });
    expect(gotRows({ ...plain, rankFrom: 2 }, { ranked: true }).at(-1)).toEqual({ label: "ROBOT RANK DOWN", rank: 1 });
    expect(gotRows(plain).some((r) => "rank" in r)).toBe(false); // only a free duel goes on with the rank
    expect(gotRows({ ...plain, coins: undefined })).toEqual([{ label: "WIN", stars: 3 }]);
    expect(gotRows(s, { kept: false }).every((r) => r.stars)).toBe(true); // nothing else is said to be won
  });

  it("keeps the coins with the longest list of stars, and all stars add up", () => {
    const s = { breakdown: [{ label: "WIN", stars: 3 }, { label: "WON 3-0", stars: 1 }, { label: "DAILY DUEL", stars: 5 }, ...["flare", "clean", "locker"].map((g) => goal(GOALS[g].label))], coins: { from: 0, to: 40 }, grows: 2, rankFrom: 0, rankTo: 1 };
    const rows = gotRows(s, { ranked: true });
    expect(rows).toHaveLength(ROWS_MAX);
    expect(rows.find(row("COINS"))).toEqual({ label: "COINS", coins: 40 });
    expect(rows.reduce((n, r) => n + (r.stars ?? 0), 0)).toBe(15);
    expect(starRows(s.breakdown).reduce((n, r) => n + r.stars, 0)).toBe(15);
  });

  it("shows every gift: the first one large, the rest in the places, and what does not fit as MORE", () => {
    const won = [{ kind: "palette", id: "sky" }, { kind: "design", id: 1 }, { kind: "thing", id: "moon" }, { kind: "map", id: "mill" }, { kind: "hero", id: "nap" }];
    expect(giftsOf(won).map((g) => g.kind)).toEqual(["hero", "map", "thing", "design", "palette"]);
    expect(giftsOf(won, "nap").map((g) => g.kind)).toEqual(["map", "thing", "design", "palette"]); // the guest has its card
    const [a, b, c, d] = giftsOf(won, "nap");
    expect(slotsOf([], [])).toEqual([]);
    expect(slotsOf([a, b], ["x", "y"])).toEqual([{ gift: a }, { gift: b }, { cards: ["x", "y"] }]);
    expect(slotsOf([a, b, c, d], ["x"])).toEqual([{ gift: a }, { gift: b }, { more: 3, first: { gift: c } }]);
    for (const n of [0, 1, 2, 3, 4]) expect(slotsOf(giftsOf(won, "nap").slice(0, n), ["x"]).length).toBeLessThanOrEqual(SLOTS_MAX);
  });

  it("puts a gift to use: on the hero in use, or as the map of the free duel", () => {
    const p = { ...createProgress(), unlocked: ["thing:moon", "palette:mint", "design:1", "map:warehouse"] };
    const world = (next) => worldOf(next, "dot");
    expect(world(useGift(p, { kind: "thing", id: "moon" })).things.map((t) => t.id)).toContain("moon");
    expect(world(useGift(p, { kind: "palette", id: "mint" })).colour).toBe("mint");
    expect(world(useGift(p, { kind: "design", id: 1 })).design).toBe(1);
    expect(useGift(p, { kind: "map", id: "warehouse" }).equipped.map).toBe("warehouse");
    expect(useGift(p, { kind: "hero", id: "zip" })).toBe(p); // the hall shows it
    expect(useGift(createProgress(), { kind: "thing", id: "moon" }).worlds).toEqual(createProgress().worlds); // not owned: nothing changes
  });

  it("leads every gift to the page where it is used, at the gift", () => {
    expect(["thing", "palette", "design", "map", "hero"].map((kind) => wayTo({ kind, id: "x" }))).toEqual([
      { scene: "workshop", payload: { tab: "thing", item: "x" } }, { scene: "workshop", payload: { tab: "palette", item: "x" } }, { scene: "workshop", payload: { tab: "design", item: "x" } },
      { scene: "duel" }, { scene: "hall", payload: { hero: "x" } },
    ]);
    expect(giftKey({ kind: "map", id: "mill" })).toEqual(["PLAY ON IT", "IN FREE DUEL"]);
    expect(giftKey({ kind: "thing", id: "moon" })).toEqual(["PUT IT ON"]);
    expect(giftKey({ kind: "hero", id: "zip" })).toEqual(["SEE ZIP"]);
  });

  it("names the next gift: of the road, then of the levels, then the next level", () => {
    const p = { ...createProgress(), stars: 59, unlocked: ROAD.filter((s) => s.stars <= 59).map((s) => `${s.kind}:${s.id}`) };
    expect(nextPrize(p)).toMatchObject({ kind: "palette", id: "sky", lines: ["6 STARS TO GO", "COLOUR · ICE"], way: { scene: "road" } });
    expect(nextPrize({ ...p, stars: 64 }).lines[0]).toBe("1 STAR TO GO");
    expect(nextPrize({ ...p, stars: 64 }).fraction).toBeGreaterThan(nextPrize(p).fraction);
    const heroes = (n) => ROSTER.filter((h) => h.earn.kind === "level" && h.earn.value <= n).map((h) => `hero:${h.id}`);
    const done = (levels, designs = []) => ({ ...p, stars: 250, levels: "3".repeat(levels), unlocked: [...ROAD.map((s) => `${s.kind}:${s.id}`), ...heroes(levels), ...designs] });
    expect(nextPrize(done(11, ["design:1"]))).toMatchObject({ kind: "hero", id: "nova", unlit: true, lines: ["BEAT LEVEL 15", "HERO · NOVA"], fraction: 11 / 15, way: { scene: "levels", payload: { level: 15 } } });
    expect(nextPrize(done(37, ["design:1", "design:2", "design:3"]))).toMatchObject({ kind: "design", id: 4, unlit: false, lines: ["BEAT LEVEL 50", "DESIGN · ZIGZAG"] });
    expect(nextPrize(done(100, [1, 2, 3, 4, 5, 6].map((id) => `design:${id}`)))).toMatchObject({ kind: "level", id: 101, lines: ["LEVEL 101", KINDS[levelFor(101).kind]], way: { payload: { level: 101 } } });
  });

  it("opens a gift: it falls, gives way, shakes, ducks and pops, all without a jump", () => {
    expect(wrapMoment(0)).toMatchObject({ fall: 1, tilt: 0, swell: 1 });
    expect(wrapMoment(MOTION.dropMs)).toMatchObject({ fall: 0, tilt: 0 });
    expect(wrapMoment(POP_MS).flat).toBeGreaterThan(0.2); // it ducks before it pops
    const parts = Object.keys(wrapMoment(0));
    for (let ms = 5; ms <= POP_MS; ms += 5) {
      const [a, b] = [wrapMoment(ms - 5), wrapMoment(ms)];
      for (const k of parts) expect(Math.abs(b[k] - a[k]), `${k} at ${ms}`).toBeLessThan(0.08);
    }
    const tilts = Array.from({ length: POP_MS }, (_, ms) => wrapMoment(ms).tilt);
    expect([Math.max(...tilts) > 0.08, Math.min(...tilts) < -0.08]).toEqual([true, true]); // to both sides
    expect([slotAt(-1, 0), slotAt(0, 1), slotAt(Infinity, 2), slotAt(slotsMs(3), 2)]).toEqual([0, 0, 1, 1]);
  });
});

// A Result screen without a browser, after a real `recordMatch`. `run` steps the clock in ticks of 1/60 s; `words` draws one frame.
function openResult({ state = {}, match = {}, summary = {}, width = 891, height = 411, refuse = false, scenes = [], reduce = false, seen = false, payload = {} } = {}) {
  const store = new Map();
  const full = { on: false };
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
  const sprite = new Proxy({}, { get: () => () => {} }); // the glow under a primary is drawn once on its own canvas
  vi.stubGlobal("document", { getElementById: () => null, createElement: () => ({ getContext: () => sprite }) });
  vi.stubGlobal("localStorage", {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => { if (full.on) throw new Error("full"); store.set(k, v); },
  });
  vi.spyOn(console, "warn").mockImplementation(() => {});
  saveProgress({ ...createProgress(), ...state });
  const r = recordMatch(loadProgress(), { won: true, playerScore: 3, botScore: 1, rounds: [true, false, true, true], botHero: "hoop", ...match }, "2026-12-20");
  if (summary.cards) { // the save has the cards the summary names, like a real one
    r.state.cards = [...new Set([...r.state.cards, ...summary.cards])];
    r.state.unlocked.push(...summary.cards.filter((id) => id.startsWith("creature.")).map((id) => id.replace("creature", "hero").replace(".", ":")));
  }
  full.on = refuse;
  saveProgress(r.state);
  const went = [];
  const game = { viewWidth: width, viewHeight: height, dpr: 2, switchScene: (name, to) => (["menu", "versus", "levels", "duel", "hall", "workshop", "road", ...scenes].includes(name) ? (went.push([name, to]), true) : false) };
  const heard = [];
  game.eventBus = { emit: (n, e) => { if (n === "tower:sfx") heard.push(e.name); }, on: () => () => {} };
  const s = new GameOverScene();
  s.onEnter(game, { payload: { progress: { ...r.summary, ...summary }, map: "tower", botRank: 0, stats: { p1Kills: 3, p2Kills: 1 }, playerLook: "dot", daily: Boolean(match.daily), ...(seen && { seen }), ...payload } });
  if (reduce) s.reduceFlashing = true; // the settings on this branch drop the flag, so it is set here
  s.clock.tick = () => {}; // `run` moves the clock of the show, nothing else does
  const actors = [];
  s.renderHeroes = (_g, rig, list) => { actors.splice(0, actors.length, ...list.map((a) => ({ ...a, rig }))); };
  const gradient = { addColorStop() {} };
  const pictures = []; // the alpha of every drawImage of the last frame
  const words = () => {
    const out = [];
    pictures.length = 0;
    const own = withMatrix({
      globalAlpha: 1, letterSpacing: "0px", font: "600 11px x", createRadialGradient: () => gradient, createLinearGradient: () => gradient,
      measureText: (t) => ({ width: t.length * (parseInt(own.font.split(" ")[1], 10) * 0.62 + parseFloat(own.letterSpacing)) }),
      fillText: (text, x, y) => { // the place and the width in the design box
        if (!(own.globalAlpha > 0)) return;
        const m = own.getTransform();
        const { scale, offsetX, offsetY } = s.transform;
        out.push({
          text, x: ((m.a * x + m.c * y + m.e) / game.dpr - offsetX) / scale, y: ((m.b * x + m.d * y + m.f) / game.dpr - offsetY) / scale,
          align: own.textAlign, width: (own.measureText(text).width * Math.hypot(m.a, m.b)) / game.dpr / scale, alpha: own.globalAlpha,
        });
      },
      drawImage: (image) => { if (image.close) pictures.push(own.globalAlpha); }, // the stills, not the glow of a button
    }, game.dpr);
    s.render(new Proxy(own, { get: (o, k) => o[k] ?? (() => {}) }), 1, game);
    return out;
  };
  const tapAt = (r0) => {
    const { scale, offsetX, offsetY } = s.transform;
    const pointer = { id: 1, x: offsetX + (r0.x + r0.width / 2) * scale, y: offsetY + (r0.y + r0.height / 2) * scale };
    s.handlePointerDown(pointer);
    s.handlePointerUp(pointer, game);
    if (s.pending) s.firePending(game); // the kit shows the press before it acts; the tests do not wait for the clock
  };
  return {
    s, went, heard, actors, full, words, pictures, texts: () => words().map((w) => w.text), tapAt,
    tap: (id) => tapAt(((c) => c.touch ?? c.rect)(s.controls.find((c) => c.id === id))),
    run: (ms) => { s.clock.ms += ms; for (let i = 0; i < Math.round((ms * 60) / 1000); i += 1) s.update(1 / 60); },
  };
}

describe("result on the level ladder", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const line = (n) => `LEVEL ${n} · ${KINDS[levelFor(n).kind]}`;

  it("goes on to the next level after a win", () => {
    const { run, texts, tap, went } = openResult({ state: { levels: "33", tutorialDone: true }, match: { level: { n: 3, rank: 1 } } });
    run(4000);
    expect(texts()).toEqual(expect.arrayContaining([line(3), "NEXT LEVEL", line(4)]));
    tap("rematch");
    expect(went).toEqual([["versus", { level: 4 }]]);
    expect(loadProgress().levels).toBe("332");
    expect(texts()).toEqual(expect.arrayContaining(["COINS", "+50", "NEW POWER", POWERS.zip.name, "MAP"])); // level 3 opens Zip; 30 coins and two flames
  });

  it("offers the same level after a loss", () => {
    const { run, texts, tap, went } = openResult({ state: { levels: "33" }, match: { won: false, playerScore: 1, botScore: 3, rounds: [true, false, false, false], level: { n: 3, rank: 1 } } });
    run(4000);
    expect(texts()).toEqual(expect.arrayContaining(["TRY AGAIN", line(3)]));
    tap("rematch");
    expect(went).toEqual([["versus", { level: 3 }]]);
    expect([loadProgress().levels, loadProgress().levelLosses]).toEqual(["33", 1]);
  });
});

const NEW_HERO = { summary: { cards: ["creature.zip"] } }; // a match that opened Zip
const TO_END = 4000; // longer than every show

describe("result card moment", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    cardStills.clear();
    menuStills.clear();
  });
  // The first win ever gives Zip, FIRST WIN and SCOUT.
  const FOUR = ["creature.zip", "moment.firstWin", "moment.rank2", "road.firstSteps"];

  it("follows the timeline: slide 250, light 300, turn 300, settle 150, step 500, win 500", () => {
    expect([cardTimes(null), cardTimes("zip")]).toEqual([{ shown: 1000, end: 1000 }, { shown: 1000, end: 2000 }]);
    expect(SHOW_START_MS).toBe(800); // the end of the input guard
    const done = (ms) => { const m = cardMoment(ms); return [m.slide === 0, m.light === 1, m.turn === 1, m.turn === 1 && m.lift === 0, m.step === 1]; };
    const times = [250, 550, 850, 1000, 1500];
    times.forEach((ms, i) => {
      expect(done(ms), `${ms} ms`).toEqual(times.map((_, j) => j <= i));
      expect(done(ms - 5)[i], `${ms - 5} ms`).toBe(false);
    });
    expect([cardMoment(250).light, cardMoment(550).turn, cardMoment(1000).step]).toEqual([0, 0, 0]);
    expect(cardMoment(Infinity)).toEqual({ slide: 0, light: 1, turn: 1, lift: 0, step: 1 }); // its end, for a page that skips the show
  });

  it("with REDUCE FLASHING stands at its end from the first frame and only fades in, in MOTION.fadeMs", () => {
    const { s, actors, run, texts } = openResult({ reduce: true, ...NEW_HERO });
    run(MOTION.fadeMs / 2);
    expect(texts()).toEqual(expect.arrayContaining(["NEW POWER", POWERS.zip.name, "AS ZIP"]));
    expect([s.running, actors[1].x, actors[1].feetY]).toEqual([false, 206, 292]);
    expect(actors[1].dim).toBeCloseTo(0.5, 1);
    run(MOTION.fadeMs);
    texts();
    expect(actors[1].dim).toBe(1);
  });

  it.each([[891, 411], [844, 390], [800, 360]])("plays with 0, 1 and 4 new cards at %i x %i and keeps every text in the design box", (width, height) => {
    for (const cards of [[], FOUR.slice(1, 2), FOUR.slice(0, 1), FOUR, CARDS.filter((c) => c.ready).map((c) => c.id)]) {
      const { s, words, run } = openResult({ width, height, summary: { cards } });
      for (const ms of [0, 300, 300, 300, 300, 300, 300, 900]) {
        run(ms);
        for (const w of words()) {
          const x0 = w.align === "center" ? w.x - w.width / 2 : w.align === "right" ? w.x - w.width : w.x;
          expect(w.text).not.toMatch(/undefined|NaN|null|\?/);
          if (s.card && s.at < SHOW_START_MS + 250) continue; // the card slides in from the side
          expect(x0, w.text).toBeGreaterThanOrEqual(SPACE.noTapX);
          expect(x0 + w.width, w.text).toBeLessThanOrEqual(DESIGN_BOX.width - SPACE.noTapX + 5);
        }
      }
      const loose = cards.length - (s.card ? 1 : 0);
      expect(s.slots.find((x) => x.cards)?.cards.length ?? 0).toBe(loose); // every new card is on the page
    }
  });

  it("starts the rematch at any point of the moment", () => {
    for (const ms of [850, 1100, 1300, 1700, 2100, 2600]) { // the first 800 ms belong to the input guard
      const { tap, run, went, texts } = openResult();
      run(ms);
      texts();
      tap("rematch");
      expect(went, `${ms} ms`).toEqual([["versus", { daily: false, map: "tower", botRank: 1 }]]);
      vi.restoreAllMocks();
    }
  });

  it("takes the new hero out of the card, then onto the stage, where it wins; a tap goes to the end", () => {
    const { s, actors, run, texts, tapAt, went, heard } = openResult(NEW_HERO);
    texts();
    expect(actors[1]).toMatchObject({ slot: "result-guest", heroId: heroLookId("zip", EMPTY_WORLD), x: -400, dim: 0, arm: null }); // its rig is made out of the view
    run(SHOW_START_MS + 990);
    expect(texts()).not.toContain("AS ZIP");
    expect(actors[0].win).toBe(true);
    expect(actors[1].x).toBeLessThan(0);
    const seen = [];
    for (const ms of [117, 133, 33, 100, 150]) { // 1107, 1240, 1273, 1373, 1523
      run(ms);
      texts();
      seen.push({ ...actors[1] });
    }
    // out of the card at the card, never over the middle column; gone at the switch; on the stage it pops up and wins
    expect(seen.map((a) => Math.round(a.x))).toEqual([728, 728, 206, 206, 206]);
    expect(seen.map((a) => a.win)).toEqual([false, false, true, true, true]);
    seen.slice(0, 2).forEach((a) => expect(a.feetY).toBeLessThan(292));
    expect(seen.map((a) => a.dim)).toEqual([1, 1, 1, 1, 1]); // never a dark shape
    expect(seen[1].size).toBeLessThan(seen[0].size);
    expect(seen[1].size).toBeLessThan(0.2);
    expect(seen[3].size).toBeGreaterThan(1); // it springs a little past its size
    expect(seen[4].size).toBe(1);
    expect(heard[0]).toBe("power_ready"); // as it steps out
    tapAt({ x: 400, y: 200, width: 0, height: 0 }); // anywhere on the page
    expect([s.running, s.at]).toEqual([false, Infinity]);
    expect(texts()).toEqual(expect.arrayContaining(["PLAY", "AS ZIP", "NEW POWER", POWERS.zip.name]));
    expect(actors[1]).toMatchObject({ x: 206, feetY: 292, win: true, dim: 1 });
    expect(went).toEqual([]);
  });

  it("leaves a light, the sign and the name of the power in the card, never an empty window", () => {
    const { run, texts, s } = openResult(NEW_HERO);
    run(SHOW_START_MS + 900);
    expect(texts()).not.toContain("NEW POWER"); // the hero is still in it
    run(TO_END);
    expect(texts()).toEqual(expect.arrayContaining(["NEW POWER", POWERS.zip.name, "ZIP"]));
    expect(s.guest).toBe("zip");
  });

  it("has no guest and no PLAY AS for a card that is not a hero, also not for the night lights", () => {
    for (const id of ["moment.firstWin", "moment.glowup.zip"]) {
      const { actors, run, texts, s } = openResult({ summary: { cards: [id] } });
      run(3000);
      expect(texts().join()).not.toMatch(/AS |NEW POWER/);
      expect([actors.length, s.card.id, s.controls.some((c) => c.id === "as")]).toEqual([1, id, false]);
    }
  });

  it("PLAY AS ZIP starts the next match with Zip, and Zip is new no more", () => {
    const { run, tap, went } = openResult(NEW_HERO);
    run(1000);
    tap("as"); // not there yet: the tap ends the show
    expect([loadProgress().equipped.hero, went]).toEqual(["dot", []]);
    expect(newLeaves(loadProgress())).toContain("hero:zip");
    run(1000);
    tap("as");
    expect(loadProgress().equipped.hero).toBe("zip");
    expect(newLeaves(loadProgress())).not.toContain("hero:zip"); // Home does not say NEW HERO for it
    expect(went).toEqual([["versus", { daily: false, map: "tower", botRank: 1 }]]);
  });

  it("says NOT SAVED when the phone refuses the match, and shows nothing as won but the stars of the match", () => {
    const { run, texts, s, actors } = openResult({ refuse: true, state: { stars: 3 } });
    run(3000);
    const t = texts();
    expect(t).toContain("NOT SAVED ON THIS PHONE");
    expect(t.join()).not.toMatch(/NEW|RANK UP|COINS|BIGGER/);
    expect(t).toEqual(expect.arrayContaining(["VS ROOKIE", "1 STAR TO GO"])); // the rematch and the next gift read the old save
    expect([s.card, s.gift, s.slots.length, actors.length]).toEqual([null, null, 0, 1]);
    vi.restoreAllMocks();
    const kept = openResult({ state: { stars: 3 }, ...NEW_HERO });
    kept.run(TO_END);
    expect(kept.texts()).not.toContain("NOT SAVED ON THIS PHONE");
    expect(kept.texts()).toEqual(expect.arrayContaining(["NEW TOY", "MOON"])); // beside the hero, under the fighter
    kept.full.on = true; // now the phone refuses PLAY AS only
    kept.tap("as");
    expect(kept.texts()).toEqual(expect.arrayContaining(["NOT SAVED ON THIS PHONE", "AS ZIP"]));
    expect(kept.went).toEqual([]); // no match starts with the wrong hero
    expect(kept.s.card).not.toBeNull();
  });

  it("opens the book from the new cards, at the first of them, and comes back to the result as it ended", () => {
    const book = openResult({ summary: { cards: FOUR }, scenes: ["book"] });
    book.run(TO_END);
    expect(book.texts()).toEqual(expect.arrayContaining(["NEW", "3 CARDS"]));
    const at = book.s.slots.findIndex((x) => x.cards);
    book.tap(`slot:${at}`);
    expect(book.went).toHaveLength(1);
    const [name, payload] = book.went[0];
    expect([name, payload.card, payload.back.scene, payload.back.payload.seen]).toEqual(["book", "moment.firstWin", "game_over", true]);
    // BACK from the book: the same result, as it ended, with no moment and no sound again
    vi.restoreAllMocks();
    const back = openResult({ summary: { cards: FOUR }, seen: true });
    expect([back.s.running, back.s.at]).toEqual([false, Infinity]);
    back.run(20);
    expect(back.texts()).toEqual(expect.arrayContaining(["AS ZIP", "ZIP", "3 CARDS"]));
    expect(back.actors[1]).toMatchObject({ x: 206, win: false }); // the win is not played again
    expect(back.heard).toEqual([]);
  });

  it("keeps the fighter and the guest a little dark after a lost match, and plays no win", () => {
    const { run, actors, texts } = openResult({ match: { won: false }, summary: { cards: ["creature.zip", "road.depot"] } });
    run(TO_END);
    texts();
    expect(actors.map((a) => [a.dim, a.win])).toEqual([[0.72, false], [0.72, false]]);
  });

  it("dims the pictures of the cards, not their text", () => {
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    vi.spyOn(heroLayer, "snapshot").mockImplementation((_d, _p, w, h) => ({ width: w, height: h, close() {} }));
    vi.spyOn(heroLayer, "toy").mockImplementation((_id, w, h) => ({ width: w, height: h, close() {} }));
    const { run, words, pictures } = openResult({ summary: { cards: ["moment.firstWin", "moment.rank2"] } });
    run(TO_END);
    words();
    words(); // the picture is there
    later(MOTION.heroInMs); // and has come up
    pictures.length = 0;
    const text = words().filter((w) => ["FIRST WIN", "WIN A DUEL", "WIN A MATCH"].includes(w.text));
    expect(text.map((w) => w.alpha)).toEqual([1, 1]);
    expect(pictures).toEqual([0.92]);
  });

  it("makes one picture a frame before the show starts, and none in it", () => {
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    const still = (w, h) => ({ width: w, height: h, close() {} });
    const looks = vi.spyOn(heroLayer, "snapshot").mockImplementation((_d, _p, w, h) => still(w, h));
    const toys = vi.spyOn(heroLayer, "toy").mockImplementation((_id, w, h) => still(w, h));
    const made = () => looks.mock.calls.length + toys.mock.calls.length;
    const { s, run, texts } = openResult({ state: { stars: 3 }, summary: { cards: FOUR } }); // Zip in its card, the moon under the fighter, the next gift in the panel
    for (let i = 0; s.clock.ms < SHOW_START_MS - 17; i += 1) {
      const before = made();
      texts();
      expect(made() - before).toBeLessThanOrEqual(1);
      run(17);
    }
    const ready = made();
    expect(ready).toBeGreaterThanOrEqual(5);
    for (let i = 0; i < 200; i += 1) { texts(); run(17); }
    expect(made()).toBe(ready);
    // The pictures stay (the book and the way back show the same cards); they go when a match starts.
    s.onExit();
    expect(cardStills.map.size + menuStills.map.size).toBe(ready);
    menusEnd();
    expect(cardStills.map.size + menuStills.map.size).toBe(0);
  });
});

// A gift that is no hero: wrapped, opened, and put to use.
describe("the gift of a match", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const noCards = (o) => ({ ...o, bestRank: 5, cards: [...new Set([...cardsEarned({ ...createProgress(), ...o, bestRank: 5, wins: (o.wins ?? 0) + 1, matches: (o.matches ?? 0) + 1 })])] });
  const MOON = { state: noCards({ stars: 3, wins: 1 }), summary: { cards: [] } };

  it("opens by itself after the guard, and says what it is", () => {
    const { s, run, texts, heard } = openResult(MOON);
    expect([s.gift, s.card]).toEqual([{ kind: "thing", id: "moon" }, null]);
    run(SHOW_START_MS + POP_MS - 20);
    expect(texts()).not.toContain("MOON"); // still wrapped
    expect(heard).toEqual(["voice_puff"]);
    run(WORDS_MS - POP_MS + 20 + MOTION.fadeMs);
    expect(texts()).toEqual(expect.arrayContaining(["NEW TOY", "MOON", "PUT IT ON"]));
    expect(heard).toEqual(["voice_puff", "pop", "power_ready"]);
  });

  it("is over in about 2.5 seconds, also with every place in use", () => {
    expect(openResult(MOON).s.endMs).toBeLessThanOrEqual(2500);
    expect(SHOW_START_MS + Math.max(REST_MS, WORDS_MS + slotsMs(SLOTS_MAX))).toBeLessThanOrEqual(2500);
    expect(openResult(NEW_HERO).s.endMs).toBe(SHOW_START_MS + cardTimes("zip").end); // the moment of a hero has a second more
  });

  it("PUT IT ON dresses the hero in use and opens its page at the gift", () => {
    const { run, tap, went, s } = openResult(MOON);
    run(1000);
    tap("prize"); // it is still wrapped: the tap ends the show and opens nothing
    expect([s.running, went]).toEqual([false, []]);
    run((SKIP_GUARD_SECONDS - 0.1) * 1000);
    tap("prize"); // the second tap of a double tap
    expect(went).toEqual([]);
    run(200);
    tap("prize");
    expect(went).toEqual([["workshop", { tab: "thing", item: "moon" }]]);
    expect(worldOf(loadProgress(), "dot").things.map((t) => t.id)).toContain("moon");
    expect(newLeaves(loadProgress())).not.toContain("thing:moon");
  });

  it("a new map becomes the map of the free duel", () => {
    const { run, tap, went, texts } = openResult({ state: noCards({ stars: 13, wins: 4, unlocked: ["thing:moon", "palette:mint"] }), summary: { cards: [] } });
    run(TO_END);
    expect(texts()).toEqual(expect.arrayContaining(["NEW DUEL MAP", "DEPOT", "PLAY ON IT", "IN FREE DUEL"]));
    tap("prize");
    expect([went, loadProgress().equipped.map]).toEqual([[["duel", undefined]], "warehouse"]);
  });

  it("shows every gift of the review case: 63 stars, 9 levels beaten, level 10 won", () => {
    const at63 = ROAD.filter((r) => r.stars <= 63).map((r) => `${r.kind}:${r.id}`);
    const state = noCards({ stars: 63, wins: 20, matches: 30, botRank: 3, tutorialDone: true, levels: "323133233", unlocked: [...at63, "hero:zip", "hero:hoop"] });
    const { s, run, texts, tap, went } = openResult({ state, match: { level: { n: 10, rank: 2 }, playerScore: 3, botScore: 0, rounds: [true, true, true] } });
    run(TO_END);
    expect(s.guest).toBe("nap");
    const t = texts();
    expect(t).toEqual(expect.arrayContaining(["NAP", "AS NAP", POWERS.nap.name, "DESIGN", "STRIPES", "COLOUR", "ICE"]));
    const at = (kind) => `slot:${s.slots.findIndex((x) => x.gift?.kind === kind)}`;
    tap(at("design"));
    tap(at("palette"));
    expect(went).toEqual([["workshop", { tab: "design", item: 1 }], ["workshop", { tab: "palette", item: "sky" }]]);
  });

  it("says how many more there are, and opens the first of them", () => {
    const unlocked = [["map", "warehouse"], ["thing", "moon"], ["design", 1], ["palette", "mint"], ["palette", "sky"]].map(([kind, id]) => ({ kind, id }));
    const { run, texts, tap, went } = openResult({ summary: { cards: ["moment.firstWin"], unlocked } });
    run(TO_END);
    expect(texts()).toEqual(expect.arrayContaining(["DEPOT", "MOON", "STRIPES", "+3", "MORE"]));
    tap("slot:2");
    expect(went).toEqual([["workshop", { tab: "palette", item: "mint" }]]);
  });

  it("without a gift shows the next one and how far it is; a tap leads to it", () => {
    const { s, run, texts, tap, went } = openResult({ state: noCards({ stars: 56, wins: 20, matches: 30, botRank: 5, unlocked: ROAD.filter((r) => r.stars <= 56).map((r) => `${r.kind}:${r.id}`) }), summary: { cards: [] } });
    run(TO_END);
    expect([s.card, s.gift]).toEqual([null, null]);
    expect(texts()).toEqual(expect.arrayContaining(["NEXT GIFT", "6 STARS TO GO", "COLOUR · ICE", "WIN", "+3", "COINS"]));
    tap("prize");
    expect(went).toEqual([["road", { tab: "road" }]]);
  });

  it("with the road done shows the next hero and leads to its level", () => {
    const { run, texts, tap, went } = openResult({ state: noCards({ stars: 250, wins: 20, matches: 30, levels: "3".repeat(11), unlocked: [...ROAD.map((r) => `${r.kind}:${r.id}`), "hero:zip", "hero:hoop", "hero:nap", "design:1"] }), summary: { cards: [] } });
    run(TO_END);
    expect(texts()).toEqual(expect.arrayContaining(["STAR ROAD DONE", "BEAT LEVEL 15", "HERO · NOVA"]));
    tap("prize");
    expect(went).toEqual([["levels", { level: 15 }]]);
  });
});

// Every match has a page that says what to do next, in words a child knows.
describe("the keys and the words", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const LOST = { won: false, playerScore: 1, botScore: 3, rounds: [false, true, false, false] };
  const DUEL = { botKey: "hoop~A", rounds: [true, false, true, true] };

  it("after a won Daily SHARE is the main key, and PLAY goes on with the next level", () => {
    const { s, run, texts, tap, went } = openResult({ state: { tutorialDone: true, levels: "33", playMode: "duel" }, match: { daily: true }, summary: { cards: [] } });
    run(TO_END);
    expect(texts()).toEqual(expect.arrayContaining(["SHARE", "SHOW A FRIEND", "PLAY", "LEVEL 3", "HOME"]));
    expect([s.controls[0].id, s.hapticOf(s.controls[0])]).toEqual(["share", null]);
    tap("play");
    expect([went, loadProgress().playMode]).toEqual([[["versus", { level: 3 }]], "levels"]);
  });

  it("after a lost Daily PLAY is the main key, and SHARE the small one", () => {
    const { s, run, texts, tap, went } = openResult({ state: { tutorialDone: true, levels: "33", playMode: "duel" }, match: { daily: true, ...LOST }, summary: { cards: [] } });
    run(TO_END);
    expect(texts()).toEqual(expect.arrayContaining(["ROBOT WINS", "PLAY", "LEVEL 3", "SHARE", "HOME"]));
    expect([s.controls[0].id, s.hapticOf(s.controls[0]), s.hapticOf(s.byId.get("share"))]).toEqual(["play", "medium", null]);
    tap("play");
    expect([went, loadProgress().playMode]).toEqual([[["versus", { level: 3 }]], "levels"]);
  });

  it("with a new hero after a won Daily, PLAY AS stands in the place of PLAY", () => {
    const { run, texts, tap, went } = openResult({ state: { tutorialDone: true, levels: "33" }, match: { daily: true }, ...NEW_HERO });
    run(TO_END);
    expect(texts()).toEqual(expect.arrayContaining(["SHARE", "PLAY", "AS ZIP", "HOME"]));
    tap("as");
    expect(went).toEqual([["versus", { level: 3 }]]);
  });

  const PAGES = [
    ["a win", {}], ["a loss", { match: LOST }], ["two robots", { match: LOST, payload: { botKeys: ["hoop~A", "clunk~A"] } }], ["a new hero", NEW_HERO],
    ["a level", { state: { levels: "33", tutorialDone: true }, match: { level: { n: 3, rank: 1 } } }], ["a daily", { match: { daily: true } }], ["a lost daily", { match: { daily: true, ...LOST } }],
    ["a challenge", { payload: { ...DUEL, challenge: { map: "tower", botHero: "hoop", botRank: 0, twist: null, score: [3, 2], rounds: [true, false, true, false, true] } } }],
    ["the end of all gifts", { state: { stars: 250, unlocked: ROAD.map((r) => `${r.kind}:${r.id}`), levels: "3".repeat(120) } }],
  ];
  it.each(PAGES.flatMap(([name, o]) => [[891, 411], [844, 390], [800, 360]].map(([w, h]) => [name, w, h, o])))("%s at %i x %i: known words, 12 px and more, a title in its column", (_name, width, height, o) => {
    const { s, run, words } = openResult({ ...o, width, height });
    run(TO_END);
    const all = words();
    expect(all.map((w) => w.text).join(" ")).not.toMatch(/\b(BOTS?|MENU|WORKSHOP|DUELS|PLAY IT)\b|!/);
    expect(s.kitLog.length).toBeGreaterThan(5);
    for (const w of s.kitLog) expect(w.realPx, w.text).toBeGreaterThanOrEqual(12);
    const title = all.find((w) => /^(YOU WIN|ROBOTS? WINS?)$/.test(w.text));
    expect(title.x + title.width).toBeLessThanOrEqual(s.box.prize.x - HIT.gap); // the card never cuts it
    expect(title.x).toBeGreaterThanOrEqual(GRID.left);
  });

  it("lights one light for every round, as on TODAY, and the head names the robot", () => {
    const { run, texts } = openResult({ payload: { botKeys: ["hoop~A"], rounds: [true, false, true, true] } });
    run(TO_END);
    expect(texts()).toEqual(expect.arrayContaining(["YOU WIN", "3 \u2013 1", `TOWER · VS ${BOT_RANKS[0]}`]));
    const none = openResult({ payload: { rounds: undefined, stats: undefined } }); // an old payload
    none.run(TO_END);
    expect(none.texts()).toContain("0 \u2013 0");
  });
});

// Travel (harness/design/lobby.md 5): a result has no place in the menu tree, so every way out of it is the fade.
describe("the result leaves with the fade", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const withTravel = (open) => {
    const travels = [];
    open.s.game.travel = (name, payload, o) => { travels.push([name, o?.kind, o?.origin]); return true; };
    return travels;
  };

  it("fades into the rematch, to the level map of the ladder and to the lobby, with no origin", () => {
    const ladder = openResult({ state: { levels: "33", tutorialDone: true }, match: { level: { n: 3, rank: 1 } } });
    const a = withTravel(ladder);
    ladder.run(4000);
    ladder.tap("rematch");
    ladder.tap("menu");
    expect(a).toEqual([["versus", "fade", undefined], ["levels", "fade", undefined]]);
    const duel = openResult();
    const b = withTravel(duel);
    duel.run(4000);
    duel.tap("menu");
    expect(b).toEqual([["menu", "fade", undefined]]);
    expect(duel.s.sceneName).toBe("game_over");
  });

  it("fades into the book from a card", () => {
    const book = openResult({ summary: { cards: ["creature.zip", "moment.firstWin", "moment.rank2", "road.firstSteps"] }, scenes: ["book"] });
    const travels = withTravel(book);
    book.run(4000);
    book.tap(`slot:${book.s.slots.findIndex((x) => x.cards)}`);
    expect(travels).toEqual([["book", "fade", undefined]]);
  });

  it("SHARE starts no match, so it does not tick as the key of a match does", () => {
    const { s } = openResult({ match: { daily: true } });
    const share = s.controls.find((c) => c.id === "share");
    expect(share && s.hapticOf(share)).toBeNull();
    const again = openResult();
    expect(again.s.hapticOf(again.s.controls.find((c) => c.id === "rematch"))).toBe("medium");
  });
});
