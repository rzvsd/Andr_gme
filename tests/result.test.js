import { afterEach, describe, expect, it, vi } from "vitest";
import { CARD_START_MS, GameOverScene, buildResultLayout, cardMoment, cardTimes, nextCardLine } from "../src/scenes/GameOverScene.js";
import { createProgress, loadProgress, recordMatch, saveProgress } from "../src/config/progress.js";
import { KINDS, levelFor } from "../src/config/levels.js";
import { POWERS } from "../src/config/powers.js";
import { EMPTY_WORLD } from "../src/hero/dots/world.js";
import { DESIGN_BOX, MOTION, SPACE } from "../src/theme/tokens.js";
import { CARDS, cardsEarned } from "../src/hero/lantern/cards.js";
import { heroLayer, heroLookId } from "../src/scenes/versus/versusHeroLayer.js";
import { cardStills } from "../src/ui/lanternCard.js";
import { menusEnd } from "../src/ui/placeCache.js";
import { checkTargets, later, useBakedMeshes, withMatrix } from "./helpers/menuScreens.js";

useBakedMeshes();

describe("result layout", () => {
  const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

  it.each([[0, false, false], [1, false, false], [1, true, false], [4, false, false], [4, true, false], [5, true, false], [9, true, false], [0, false, true], [4, false, true], [1, true, true]])("keeps the touch rules and covers nothing with %i new cards, creature: %s, challenge: %s", (cards, guest, challenge) => {
    const b = buildResultLayout({ cards, guest, challenge });
    expect(Boolean(b.challenge)).toBe(challenge);
    if (guest && challenge) expect(b.play).toEqual(buildResultLayout({ cards, guest }).play); // PLAY IT keeps its place beside MENU
    const named = [["primary", b.primary], ["secondary", b.secondary], ...(guest ? [["play", b.play]] : []), ...(b.challenge ? [["challenge", b.challenge]] : []), ...b.faces.map((r, i) => [`face ${i}`, r])];
    checkTargets(named);
    expect(b.primary.height).toBeGreaterThanOrEqual(60);
    expect(b.primary).toEqual(buildResultLayout().primary); // REMATCH is at one place in every case
    expect(b.faces.length + (b.more?.count ?? 0)).toBe(Math.max(0, cards - 1));
    const all = [...named, ["stars", b.stars], ...Object.entries({ road: b.road, roadLine: b.roadLine, card: b.card, more: b.more?.rect }).filter(([, r]) => r)];
    all.forEach(([an, a], i) => all.slice(i + 1).forEach(([bn, r]) => expect(overlap(a, r), `${an} over ${bn}`).toBe(false)));
    if (b.card) expect([b.card.width, b.card.y >= SPACE.insetTop, b.road]).toEqual([225, true, null]);
  });
});

// A Result screen without a browser, after a real `recordMatch`. `run` steps the clock in ticks of 1/60 s; `words` draws one frame.
function openResult({ state = {}, match = {}, summary = {}, width = 891, height = 411, refuse = false, scenes = [], reduce = false, seen = false } = {}) {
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
  const game = { viewWidth: width, viewHeight: height, dpr: 2, switchScene: (name, payload) => (["menu", "versus", ...scenes].includes(name) ? (went.push([name, payload]), true) : false) };
  const s = new GameOverScene();
  s.onEnter(game, { payload: { progress: { ...r.summary, ...summary }, map: "tower", botRank: 0, stats: { p1Kills: 3, p2Kills: 1 }, playerLook: "dot", daily: Boolean(match.daily), ...(seen && { seen }) } });
  if (reduce) { // the settings on this branch drop the flag, so it is set here
    s.reduceFlashing = true;
    s.times = cardTimes(s.guest, true);
  }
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
    s, went, actors, full, words, pictures, texts: () => words().map((w) => w.text), tapAt,
    tap: (id) => tapAt(((c) => c.touch ?? c.rect)(s.controls.find((c) => c.id === id))),
    run: (ms) => { s.enterAtMs -= ms; for (let i = 0; i < Math.round((ms * 60) / 1000); i += 1) s.update(1 / 60); },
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
    expect(texts()).toEqual(expect.arrayContaining(["LEVEL 3", "NEXT LEVEL", line(4)])); // short: the new card needs the room
    tap("rematch");
    expect(went).toEqual([["versus", { level: 4 }]]);
    expect(loadProgress().levels).toBe("332");
    expect(texts()).toEqual(expect.arrayContaining(["+50", "NEW POWER:", POWERS.zip.name, "MAP"])); // level 3 opens Zip; 30 coins and two flames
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

describe("result card moment", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    cardStills.clear();
  });
  // The first win ever gives Zip, FIRST WIN and SCOUT.
  const FOUR = ["creature.zip", "moment.firstWin", "moment.rank2", "road.firstSteps"];

  it("follows the timeline: slide 250, light 300, turn 300, settle 150, step 500, win 500", () => {
    expect([cardTimes(null, false), cardTimes("zip", false)]).toEqual([{ shown: 1000, end: 1000 }, { shown: 1000, end: 2000 }]);
    expect(CARD_START_MS).toBe(800); // the end of the input guard
    const done = (ms) => { const m = cardMoment(ms, false); return [m.slide === 0, m.light === 1, m.turn === 1, m.turn === 1 && m.lift === 0, m.step === 1]; };
    const times = [250, 550, 850, 1000, 1500];
    times.forEach((ms, i) => {
      expect(done(ms), `${ms} ms`).toEqual(times.map((_, j) => j <= i));
      expect(done(ms - 5)[i], `${ms - 5} ms`).toBe(false);
    });
    expect([cardMoment(250, false).light, cardMoment(550, false).turn, cardMoment(1000, false).step]).toEqual([0, 0, 0]);
  });

  it("with reduceFlashing only fades in, in 400 ms, with no light-up, no turn and no way", () => {
    expect([cardTimes("zip", true), cardTimes(null, true)]).toEqual([{ shown: 400, end: 400 }, { shown: 400, end: 400 }]);
    for (const ms of [0, 100, 200, 399, 400, 2000]) expect(cardMoment(ms, true)).toEqual({ alpha: Math.min(1, ms / 400), slide: 0, light: 1, turn: 1, lift: 0, step: 1 });
    const { actors, run, words } = openResult({ reduce: true, ...NEW_HERO });
    run(CARD_START_MS + 200);
    words();
    expect(actors[1].x).toBe(222);
    expect(actors[1].dim).toBeCloseTo(0.5, 1);
  });

  it.each([[891, 411], [844, 390]])("plays with 0, 1 and 4 new cards at %i x %i and keeps every text in the design box", (width, height) => {
    for (const cards of [[], FOUR.slice(1, 2), FOUR.slice(0, 1), FOUR, CARDS.filter((c) => c.ready).map((c) => c.id)]) {
      const { s, words, run } = openResult({ width, height, summary: { cards } });
      expect(s.cards).toHaveLength(cards.length);
      for (const ms of [0, 300, 300, 300, 300, 300, 300, 900]) {
        run(ms);
        for (const w of words()) {
          const x0 = w.align === "center" ? w.x - w.width / 2 : w.align === "right" ? w.x - w.width : w.x;
          expect(w.text).not.toMatch(/undefined|NaN|null|\?/);
          if (s.cardMs < 250 && s.cards.length) continue; // the card slides in from the side
          expect(x0, w.text).toBeGreaterThanOrEqual(SPACE.noTapX);
          expect(x0 + w.width, w.text).toBeLessThanOrEqual(DESIGN_BOX.width - SPACE.noTapX + 5);
        }
      }
      expect(s.controls.filter((c) => c.id.startsWith("face:"))).toHaveLength(Math.min(cards.length > 5 ? 3 : 4, Math.max(0, cards.length - 1)));
    }
  });

  it("starts the rematch at any point of the moment", () => {
    for (const ms of [850, 1100, 1300, 1700, 2100, 2600]) { // 400 ms before the moment; the first 800 ms belong to the input guard
      const { tap, run, went, texts } = openResult();
      run(ms);
      texts();
      tap("rematch");
      expect(went, `${ms} ms`).toEqual([["versus", { daily: false, map: "tower", botRank: 1 }]]);
      vi.restoreAllMocks();
    }
  });

  it("takes the new hero out of the card, then onto the stage, where it wins; a tap on the card goes to the end", () => {
    const { s, actors, run, texts, tap, went } = openResult(NEW_HERO);
    texts();
    expect(actors[1]).toMatchObject({ slot: "result-guest", heroId: heroLookId("zip", EMPTY_WORLD), x: -400, dim: 0 }); // its rig is made out of the view
    run(CARD_START_MS + 990);
    expect(texts()).not.toContain("PLAY IT");
    expect(actors[0].win).toBe(true);
    expect(actors[1].x).toBeLessThan(0);
    const seen = [];
    for (const ms of [117, 133, 33, 100, 150]) { // about 1100, 1233, 1267, 1367, 1517 (whole frames of 1/60 s)
      run(ms);
      texts();
      seen.push({ ...actors[1] });
    }
    // out of the card at the card, never over the middle column; dark at the switch; on the stage it lights up and wins
    expect(seen.map((a) => Math.round(a.x))).toEqual([734, 734, 222, 222, 222]);
    expect(seen.map((a) => a.win)).toEqual([false, false, true, true, true]);
    seen.slice(0, 2).forEach((a) => expect(a.feetY).toBeLessThan(292));
    expect(seen[1].dim).toBeLessThan(seen[0].dim);
    expect(seen[1].dim + seen[2].dim).toBeLessThan(0.2);
    expect(seen[4].dim).toBe(1);
    tap("card");
    expect(s.cardMs).toBe(2000);
    run(150);
    expect(texts()).toContain("PLAY IT");
    expect(actors[1]).toMatchObject({ x: 222, feetY: 292, win: true, dim: 1 });
    tap("card"); // nothing more to skip
    expect(went).toEqual([]);
  });

  it("has no guest and no PLAY IT for a card that is not a hero, also not for the night lights", () => {
    for (const id of ["moment.firstWin", "moment.glowup.zip"]) {
      const { actors, run, texts, s } = openResult({ summary: { cards: [id] } });
      run(3000);
      expect(texts()).not.toContain("PLAY IT");
      expect([actors.length, s.times.end, s.controls.some((c) => c.id === "play")]).toEqual([1, 1000, false]);
    }
  });

  it("equips the new hero for the rematch with PLAY IT", () => {
    const { run, tap, texts, went } = openResult(NEW_HERO);
    run(1000);
    tap("play"); // not there yet
    expect(loadProgress().equipped.hero).toBe("dot");
    run(1000);
    tap("play");
    expect(loadProgress().equipped.hero).toBe("zip");
    expect(texts()).toContain("ON");
    expect(texts()).not.toContain("NOT SAVED ON THIS PHONE");
    tap("rematch");
    expect(went.map(([name]) => name)).toEqual(["versus"]);
  });

  it("says NOT SAVED when the phone refuses the match, and shows nothing as won", () => {
    const { run, texts, s, actors } = openResult({ refuse: true, state: { stars: 3 } });
    run(3000);
    const t = texts();
    expect(t).toContain("NOT SAVED ON THIS PHONE");
    expect(t.join()).not.toMatch(/NEW|RANK UP/);
    expect(t).toContain("VS ROOKIE"); // the rematch reads the old save
    expect(t).toContain("3");
    expect([s.cards.length, actors.length]).toEqual([0, 1]);
    vi.restoreAllMocks();
    const kept = openResult({ state: { stars: 3 }, ...NEW_HERO });
    kept.run(3000);
    expect(kept.texts()).not.toContain("NOT SAVED ON THIS PHONE");
    expect(kept.texts()).toContain("NEW TOY: MOON"); // the card has the place of the road panel
    kept.full.on = true; // now the phone refuses PLAY IT only
    kept.tap("play");
    expect(kept.texts()).toEqual(expect.arrayContaining(["NOT SAVED ON THIS PHONE", "PLAY IT"]));
    expect(kept.s.cards.length).toBeGreaterThan(0);
  });

  it("keeps the unlock panel when an item comes without a card", () => {
    const { run, texts } = openResult({ state: { stars: 3, wins: 1, bestRank: 5, cards: cardsEarned({ ...createProgress(), wins: 1, bestRank: 5 }) } });
    run(3000);
    expect(texts()).toEqual(expect.arrayContaining(["STAR ROAD", "NEW TOY", "MOON"]));
  });

  it("opens the book from a small card, and without a book puts that card in the big place", () => {
    const { s, run, tap, went, texts } = openResult({ summary: { cards: FOUR } });
    run(2500);
    tap("face:1");
    expect(s.cards.map((c) => c.id)).toEqual(["moment.rank2", "moment.firstWin", "creature.zip", "road.firstSteps"]);
    expect(texts()).toEqual(expect.arrayContaining(["SCOUT", "PLAY IT"])); // the guest stays
    expect(went).toEqual([]);
    vi.restoreAllMocks();
    const book = openResult({ summary: { cards: FOUR }, scenes: ["book"] });
    book.run(2500);
    book.tap("face:1");
    expect(book.went).toHaveLength(1);
    const [name, payload] = book.went[0];
    expect([name, payload.card, payload.back.scene]).toEqual(["book", "moment.rank2", "game_over"]);
    // BACK from the book: the same result, as it ended, with no NEW and no moment again
    vi.restoreAllMocks();
    const back = openResult({ summary: { cards: FOUR }, seen: true });
    expect(back.s.cardMs).toBe(back.s.times.end);
    back.run(20);
    expect(back.texts()).toEqual(expect.arrayContaining(["PLAY IT", "ZIP"]));
    expect(back.texts()).not.toContain("NEW");
    expect(back.actors[1]).toMatchObject({ x: 222, win: false }); // back from the book: the win is not played again
  });

  it("opens the book from +N, and without a book shows the next small cards", () => {
    const { s, run, tap } = openResult({ summary: { cards: FOUR.concat(["secret.tower.mug", "daily.duels1"]) } });
    run(2500);
    const before = s.cards.map((c) => c.id);
    tap("more");
    expect(s.cards.map((c) => c.id)).toEqual([before[0], ...before.slice(4), ...before.slice(1, 4)]);
    vi.restoreAllMocks();
    const book = openResult({ summary: { cards: FOUR.concat(["secret.tower.mug", "daily.duels1"]) }, scenes: ["book"] });
    book.run(2500);
    book.tap("more");
    expect(book.went.map(([name, p]) => [name, p.card, p.back.scene])).toEqual([["book", undefined, "game_over"]]);
  });

  it("keeps the guest and its PLAY IT dark after a lost match, and names no item twice", () => {
    const { run, actors, texts } = openResult({ match: { won: false }, summary: { cards: ["creature.zip", "road.depot"] } });
    run(CARD_START_MS + 2000);
    texts();
    expect(actors.map((a) => [a.dim, a.win])).toEqual([[0.45, false], [0.45, false]]);
    vi.restoreAllMocks();
    const depot = openResult({ state: { stars: 13, unlocked: ["thing:moon", "palette:mint"], cards: ["road.firstSteps"] }, summary: { cards: ["road.depot"] } });
    depot.run(3000);
    expect(depot.s.cards.map((c) => c.id)).toEqual(["road.depot"]);
    expect(depot.texts().join()).not.toMatch(/NEW MAP/); // the card is the reveal
  });

  it("dims the pictures of the cards, not their text", () => {
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    vi.spyOn(heroLayer, "snapshot").mockImplementation((_d, _p, w, h) => ({ width: w, height: h, close() {} }));
    const { run, words, pictures } = openResult({ summary: { cards: ["moment.firstWin", "moment.flawless"] } });
    run(CARD_START_MS + 2000);
    words();
    words(); // the picture is there
    later(MOTION.heroInMs); // and has come up
    pictures.length = 0;
    const text = words().filter((w) => ["FIRST WIN", "WIN A MATCH"].includes(w.text));
    expect(text.map((w) => w.alpha)).toEqual([1, 1]);
    expect(pictures).toEqual([0.78, 0.78]); // the big card and one small card
  });

  it("makes one picture a frame before the moment starts, and none in it", () => {
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    const made = vi.spyOn(heroLayer, "snapshot").mockImplementation((_d, _p, w, h) => ({ width: w, height: h, close() {} }));
    const { s, run, texts } = openResult({ summary: { cards: FOUR } });
    for (let i = 0; i < 23; i += 1) {
      const before = made.mock.calls.length;
      texts();
      expect(made.mock.calls.length - before).toBeLessThanOrEqual(1);
      run(17);
    }
    const ready = made.mock.calls.length;
    for (let i = 0; i < 150; i += 1) { texts(); run(17); }
    expect([ready, made.mock.calls.length]).toEqual([5, 5]); // the robot of SCOUT is painted
    // The pictures stay (the book and the way back show the same cards); they go when a match starts.
    s.onExit();
    expect(cardStills.map.size).toBe(5);
    menusEnd();
    expect(cardStills.map.size).toBe(0);
  });

  it("names the unearned card that is nearest to its end, in a line that fits", () => {
    const own = (o) => { const st = { ...createProgress(), ...o }; return { ...st, cards: cardsEarned(st) }; };
    expect(nextCardLine(own({ wins: 8 }))).toBe("WIN 2 MORE MATCHES: 10 WINS");
    expect(nextCardLine(own({ wins: 9, stars: 39 }))).toBe("WIN 1 MORE MATCH: 10 WINS"); // the Star Road panel has Hoop and its stars
    expect(nextCardLine(own({ wins: 1, heroWins: { dot: 9 } }))).toBe("WIN 1 MORE MATCH WITH DOT: NIGHT LIGHTS");
    expect(nextCardLine({ ...own({}), cards: CARDS.map((c) => c.id) })).toBe(null);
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
    book.run(2500);
    book.tap("face:1");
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
