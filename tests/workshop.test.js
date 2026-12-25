import { afterEach, describe, expect, it, vi } from "vitest";
import { FIGHTER, WorkshopScene, buildWorkshopLayout, itemsOf } from "../src/scenes/WorkshopScene.js";
import { createProgress, loadProgress, saveProgress, worldOf } from "../src/config/progress.js";
import { priceAt, POWERS, UPGRADES, nextToUpgrade } from "../src/config/powers.js";
import { COLOURS, DESIGNS, addThing, firstWorld } from "../src/hero/dots/world.js";
import { WIN_MS } from "../src/hero/dots/motion.js";
import { THINGS } from "../src/hero/dots/things.js";
import { deltaE2000 } from "../src/hero/lantern/rules.js";
import { COLORS } from "../src/theme/tokens.js";
import { HERO_RIG_HEIGHT_UNITS, heroLayer, heroLookId } from "../src/scenes/versus/versusHeroLayer.js";
import { menuStills } from "../src/ui/lanternCard.js";
import { powerShow } from "../src/ui/powerShow.js";
import { GRID, HIT, MOTION } from "../src/theme/tokens.js";
import { FRAME, tabRects } from "../src/ui/frame.js";
import { marks } from "../src/config/marks.js";
import { goUp } from "../src/core/nav.js";
import { Game } from "../src/core/Game.js";
import { HallScene } from "../src/scenes/HallScene.js";
import { checkTargets, contrast, gap, later, onBg, openScreen, stand, useBakedMeshes } from "./helpers/menuScreens.js";

useBakedMeshes();

const openWorkshop = (options) => openScreen(new WorkshopScene(), options);

describe("workshop layout", () => {
  it.each(["upgrades", "arms", "thing", "palette", "design"])("keeps the %s tab to the touch rules", (kind) => {
    const b = buildWorkshopLayout(kind);
    const line = kind === "thing" ? [["small", b.small], ["big", b.big], ["off", b.off]] : kind === "arms" ? [["back tile", b.back], ["buy", b.arms]] : kind === "upgrades" ? [["weapon", b.armsSmall], ["more", b.moreSmall]] : [["glow", b.glow]];
    checkTargets([["back", FRAME.back], ["home", FRAME.tool], ["coins", FRAME.coins], ["prev", b.prev], ["next", b.next], ["play", b.play], ...line, ...b.tabs.map((t) => [t.id, t.rect]), ...b.items.map((t) => [t.id, t.rect])]);
  });
});

describe("workshop", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("sells the next step of an upgrade for coins, for the hero on the turntable only", () => {
    const { s, texts, tap, sounds } = openWorkshop({ state: { coins: 1000 } });
    const first = UPGRADES.map((u) => u.prices[0]);
    expect(texts()).toEqual(expect.arrayContaining(["POWER", "CHARGE", "HEARTS", "SPEED", "1000", ...first.map(String)]));
    tap("item:power");
    expect(loadProgress()).toMatchObject({ coins: 1000 - first[0], upgrades: { dot: { power: 1, charge: 0, hearts: 0, speed: 0 } } });
    expect(sounds).toEqual(["upgrade"]);
    for (let i = 0; i < 5; i += 1) tap("item:hearts"); // as far as the coins go: 200; the next costs 800
    expect(loadProgress().upgrades.dot.hearts).toBe(1);
    expect(texts()).toContain(`${priceAt("hearts", 1) - loadProgress().coins} MORE`);
    tap("next");
    expect(s.hero).toBe("clunk");
    expect(texts()).toContain(POWERS.clunk.name);
    expect(loadProgress().upgrades.clunk?.power ?? 0).toBe(0);
    expect(texts().join()).not.toMatch(/undefined|NaN/);
  });

  it("keeps, chooses and upgrades weapons on a view of UPGRADES, for every hero", () => {
    const { s, tap, texts } = openWorkshop({ state: { levels: "333", coins: 700 } });
    tap("arms");
    expect(s.tab).toBe("arms");
    expect(texts()).toEqual(expect.arrayContaining(["BLASTER", "TWIN", "HEARTS A HIT TAKES", "1.25", "200"]));
    checkTargets(s.controls.filter((c) => !c.disabled).map((c) => [c.id, c.touch]));
    tap("item:quiet");
    expect(loadProgress().arm).toBe("quiet");
    tap("item:lance"); // not open yet
    expect(loadProgress().arm).toBe("quiet");
    tap("armBuy");
    expect(loadProgress()).toMatchObject({ coins: 500, arm: "quiet", arms: { quiet: 2 } });
    tap("armBuy");
    tap("armBuy"); // 100 left, 600 needed
    expect(loadProgress()).toMatchObject({ coins: 100, arms: { quiet: 3 } });
    expect(texts()).toContain("500 MORE");
    tap("next");
    expect([s.hero, s.tab]).toEqual(["clunk", "arms"]);
    tap("armsBack");
    expect(s.tab).toBe("upgrades");
    expect(texts()).toEqual(expect.arrayContaining(["WHISPER", "WEAPON \u00b7 LEVEL 3"]));
  });

  // The real guard of the game (Game.isEcho) on real touches. ms: from the moment the first tap has bought its step.
  it.each([[60, 1], [200, 1], [400, 2]])("a second tap on the same upgrade %i ms after the first: %i bought in all", (ms, steps) => {
    const { s, game, point } = openWorkshop({ state: { coins: 5000 } });
    for (const name of ["tapNow", "guardTap", "isEcho"]) game[name] = Game.prototype[name];
    game.currentScene = s;
    const touch = (id) => {
      const r = s.byId.get(id).touch;
      const p = point(r.x + r.width / 2, r.y + r.height / 2);
      const echo = game.isEcho(p.x, p.y, performance.now());
      if (!echo) game.lastDown = p;
      s.handlePointerDown({ ...p, echo }, game);
      s.handlePointerUp(p, game);
      later(MOTION.pressMs);
      if (s.pending) s.firePending(game);
    };
    const bought = () => loadProgress().upgrades.dot;
    later(5000);
    touch("item:power");
    expect(bought()).toMatchObject({ power: 1 });
    later(ms);
    touch("item:power");
    expect([bought().power, loadProgress().coins]).toEqual([steps, 5000 - UPGRADES[0].prices.slice(0, steps).reduce((a, b) => a + b)]);
    touch("item:speed"); // another card always answers
    expect(bought().speed).toBe(1);
  });

  // Coins do not come back, and a growth is one of few: two fingers on the key are one tap. after: from finger to finger;
  // apart: from lift to lift.
  it.each([0, 20, 60].flatMap((after) => [20, 60].flatMap((apart) => [40, 120].map((held) => [after, apart, held]))))("two fingers, %i ms apart down, %i ms apart up, held %i ms: one step of an upgrade, one growth of a toy", (after, apart, held) => {
    const { s, game, point } = openWorkshop({ state: { coins: 300, levels: "3".repeat(20) } });
    const both = (id) => {
      const r = s.byId.get(id).touch;
      const finger = (n) => point(r.x + r.width / 2 + n * 8, r.y + r.height / 2, n);
      const wait = (ms) => { for (let t = 0; t < ms; t += 10) { later(10); s.tickPress(); } };
      s.handlePointerDown(finger(1), game);
      wait(after);
      s.handlePointerDown(finger(2), game);
      wait(held);
      s.handlePointerUp(finger(1), game);
      wait(apart);
      s.handlePointerUp(finger(2), game);
      wait(400);
    };
    both("item:power");
    expect(loadProgress()).toMatchObject({ coins: 300 - UPGRADES[0].prices[0], upgrades: { dot: { power: 1 } } });
    s.setTab("thing");
    const size = () => loadProgress().worlds.dot?.length && s.placed.size;
    s.pick("house"); // it stands on the hero, and is the toy of the keys
    const before = size();
    both("big");
    expect(size()).toBe(before + 1);
  });

  it("cheers for every upgrade, also for one bought while it still cheers for the last", () => {
    const { s, texts, tap } = openWorkshop({ state: { coins: 9000 } });
    const wins = [];
    s.renderHeroes = (_g, _rig, [a]) => { wins.push(a.win); };
    texts();
    tap("item:power");
    texts();
    later(900);
    tap("item:charge");
    texts();
    later(MOTION.cheerMs + 10);
    texts();
    expect([wins[0], wins.at(-1)]).toEqual([false, false]);
    expect(new Set(wins.filter(Boolean)).size).toBe(2); // a new number each time: the hero layer starts a new cheer
    expect(s.cheers(performance.now(), WIN_MS)).toBe(true); // the smaller rig stays until its win is over
  });

  it("sells nothing without the coins, and says how many are missing", () => {
    const { texts, tap, sounds } = openWorkshop({ state: { coins: 1 } });
    tap("item:speed");
    expect(loadProgress()).toMatchObject({ coins: 1 });
    expect(loadProgress().upgrades.dot?.speed ?? 0).toBe(0);
    expect(sounds).toEqual(["pod_locked"]);
    expect(texts().join()).toMatch(new RegExp(String(UPGRADES.find((u) => u.id === "speed").prices[0] - 1)));
  });

  it("turns through the open heroes only, round and round", () => {
    const { s, tap } = openWorkshop({ state: { levels: "333" } });
    const seen = [];
    for (let i = 0; i < 4; i += 1) { seen.push(s.hero); tap("next"); }
    expect(seen).toEqual(["dot", "clunk", "zip", "dot"]);
    tap("prev");
    tap("prev");
    expect(s.hero).toBe("zip");
  });

  it("shows the rule of a locked toy, colour and design", () => {
    const { texts, tap } = openWorkshop({ state: { stars: 5 } });
    tap("tab:palette");
    tap("item:mint");
    expect(texts()).toEqual(expect.arrayContaining(["REACH 9 STARS", "5 / 9"]));
    tap("tab:design");
    tap("item:1");
    expect(texts()).toEqual(expect.arrayContaining(["BEAT LEVEL 10", "0 / 10"]));
    expect(texts().join()).not.toMatch(/undefined|\?|NaN/);
  });

  it("keeps the name of a locked item readable on a normal and on a tapped tile", () => {
    const { words, tap } = openWorkshop();
    for (const [tab, id, name] of [["thing", "rocket", "ROCKET"], ["palette", "coral", "LAVA"], ["design", 3, "SWIRL"]]) {
      tap(`tab:${tab}`);
      for (const fill of [COLORS.surface, COLORS.surface2]) {
        const colors = words().filter((w) => w.text === name).map((w) => w.color);
        expect(colors.length).toBeGreaterThan(0);
        for (const color of colors) expect(contrast(color, onBg(fill)), `${name} on ${fill}`).toBeGreaterThanOrEqual(4.5);
        tap(`item:${id}`);
      }
    }
  });

  it("starts the next level with PLAY as the hero in use, also after a free duel, and goes to the hall: BACK is one level up, and says so", () => {
    const { s, texts, tap, went } = openWorkshop({ state: { equipped: { hero: "clunk" } } });
    expect(texts()).toEqual(expect.arrayContaining(["PLAY", "LEVEL 1 · AS CLUNK", "HALL"]));
    expect(texts()).not.toContain("BACK");
    expect(texts()).not.toContain("HEROES"); // BACK says it
    for (const id of ["play", "back"]) tap(id);
    expect(went).toEqual([["versus", { level: 1 }], ["hall", undefined]]);
    saveProgress({ ...loadProgress(), playMode: "duel" });
    s.progress = loadProgress();
    tap("play");
    expect([went.at(-1), loadProgress().playMode]).toEqual([["versus", { level: 1 }], "levels"]);
  });

  it("says on PLAY that the tutorial comes again", () => {
    const { texts, tap, went } = openWorkshop({ state: { levels: "2222", tutorialDone: false } });
    expect(texts()).toContain("THE TUTORIAL AGAIN");
    tap("play");
    expect(went[0][1].level).toBeUndefined();
  });

  // The bubble of Home opens the page of a hero that can be upgraded, in use or not.
  it("opens the page of the hero its opener names, and puts it in use when something is done with it, not for a look", () => {
    const asked = (id) => ({ state: { levels: "333", tutorialDone: true, coins: 500, equipped: { hero: "dot" } }, payload: { hero: id, tab: "upgrades" } });
    const { s, texts, tap } = openWorkshop(asked("zip"));
    expect([s.hero, s.tab]).toEqual(["zip", "upgrades"]);
    expect(texts()).toEqual(expect.arrayContaining(["ZIP", POWERS.zip.name, "LEVEL 4 · AS ZIP"]));
    stand(texts);
    tap("tab:thing");
    tap("item:rocket"); // locked: only shown
    s.onExit();
    expect([loadProgress().equipped.hero, loadProgress().worlds.zip]).toEqual(["dot", createProgress().worlds.zip]);
    for (const [step, check] of [["item:power", (p) => p.upgrades.zip.power === 1 && p.upgrades.dot === undefined], ["play", (p) => p.playMode === "levels"]]) {
      vi.unstubAllGlobals();
      const page = openWorkshop(asked("zip"));
      page.tap(step);
      expect([step, loadProgress().equipped.hero, check(loadProgress())]).toEqual([step, "zip", true]);
    }
    for (const id of ["gulp", "nobody", undefined]) { // locked, unknown, none: the hero in use
      vi.unstubAllGlobals();
      expect(openWorkshop(asked(id)).s.hero).toBe("dot");
    }
  });

  it("keeps the hero of the phone when the one that was asked for is refused: the first PLAY says so, the next one goes", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { s, texts, tap, went, full } = openWorkshop({ state: { levels: "333", tutorialDone: true }, payload: { hero: "zip" } });
    full.on = true;
    tap("play");
    expect([went, s.hero]).toEqual([[], "dot"]);
    expect(texts()).toEqual(expect.arrayContaining(["NOT SAVED", "LEVEL 4 · AS DOT"]));
    tap("play");
    expect(went).toEqual([["versus", { level: 4 }]]);
    vi.restoreAllMocks();
  });

  // The same save in another tab of the browser: a match played there while this page was open.
  it("keeps a match that was played elsewhere while the page was open", () => {
    const state = { levels: "3".repeat(10), stars: 60, coins: 500, unlocked: ["thing:moon", "palette:mint", "design:1"], heroWins: { dot: 12 } };
    for (const steps of [["next"], ["prev"], ["item:power"], ["tab:thing", "item:moon"], ["tab:thing", "off"], ["tab:palette", "item:mint"], ["tab:design", "item:1"], ["tab:design", "glow"], ["play"]]) {
      const { tap } = openWorkshop({ state });
      saveProgress({ ...loadProgress(), wins: 41, matches: 77, coins: 640 });
      for (const step of steps) tap(step);
      const paid = steps[0] === "item:power" ? UPGRADES[0].prices[0] : 0;
      expect([steps, loadProgress()]).toMatchObject([steps, { wins: 41, matches: 77, coins: 640 - paid }]);
      vi.unstubAllGlobals();
    }
  });

  it("buys with the coins of this moment, not with those the page opened with", () => {
    const { tap, sounds } = openWorkshop({ state: { coins: 500 } });
    saveProgress({ ...loadProgress(), coins: 3 }); // spent elsewhere
    tap("item:power");
    expect([loadProgress().coins, loadProgress().upgrades.dot?.power ?? 0, sounds]).toEqual([3, 0, ["pod_locked"]]);
  });

  describe("a hero with every upgrade", () => {
    const all = Object.fromEntries(UPGRADES.map((u) => [u.id, u.prices.length]));

    it("leads on to the next hero that can be upgraded, for a look: the hero in use stays until something is done there", () => {
      const { s, texts, tap, went } = openWorkshop({ state: { levels: "333", tutorialDone: true, upgrades: { dot: all } } });
      expect(texts()).toEqual(expect.arrayContaining(["UPGRADE", "CLUNK"]));
      expect(texts()).toContain("LEVEL 1"); // the weapon in use stands beside it
      checkTargets(s.controls.filter((c) => !c.disabled).map((c) => [c.id, c.touch]));
      tap("more");
      expect([s.hero, s.tab, loadProgress().equipped.hero, went]).toEqual(["clunk", "upgrades", "dot", []]);
      expect(texts()).toEqual(expect.arrayContaining(["CLUNK", "WEAPON \u00b7 LEVEL 1", "LEVEL 4 · AS CLUNK"]));
      s.onExit();
      expect(loadProgress().equipped.hero).toBe("dot");
      for (const id of ["item:power", "play"]) {
        vi.unstubAllGlobals();
        const page = openWorkshop({ state: { levels: "333", tutorialDone: true, coins: 500, upgrades: { dot: all } } });
        page.tap("more");
        page.tap(id);
        expect([id, loadProgress().equipped.hero]).toEqual([id, "clunk"]);
      }
    });

    it("leads to the toys when all open heroes are full", () => {
      const { s, texts, tap, pages } = openWorkshop({ state: { levels: "3", upgrades: { dot: all, clunk: all } } });
      expect(texts()).toEqual(expect.arrayContaining(["ALL STRONG", "DRESS UP"]));
      tap("more");
      expect([s.tab, pages[0].kind]).toEqual(["thing", "slide"]);
    });

    it("says so right after the last step was bought", () => {
      const { texts, tap } = openWorkshop({ state: { coins: 500, upgrades: { dot: { ...all, speed: 2 } } } });
      expect(texts()).toContain("WEAPON \u00b7 LEVEL 1");
      tap("item:speed");
      expect(texts()).toEqual(expect.arrayContaining(["UPGRADE", "CLUNK"]));
    });
  });

  it("picks the hero to upgrade next: the first that the coins can pay, else the first with a step left", () => {
    const all = Object.fromEntries(UPGRADES.map((u) => [u.id, u.prices.length]));
    const p = (coins, upgrades) => ({ ...createProgress(), coins, upgrades });
    const started = { power: 1, charge: 1, hearts: 1, speed: 1 }; // each next step costs 140
    // Clunk and Zip start fair at 2 steps of Dot's 3 (T-420): only Zip's first heart (200) is a step these coins pay.
    expect(nextToUpgrade(p(200, { dot: all, clunk: { ...started, hearts: 1 } }), ["dot", "clunk", "zip"])).toBe("zip");
    expect(nextToUpgrade(p(60, { dot: all, clunk: started }), ["dot", "clunk", "zip"])).toBe("clunk");
    expect(nextToUpgrade(p(0, { dot: all, clunk: started }), ["dot", "clunk", "zip"])).toBe("clunk");
    expect(nextToUpgrade(p(999, { dot: all }), ["dot"])).toBe(null);
  });

  // One filled mint key on the page: PLAY. A price that can be paid has the soft mint and a line of it.
  it("draws the prices softly, with numbers that read", () => {
    const { words } = openWorkshop({ state: { coins: 1000 } });
    const prices = words().filter((w) => UPGRADES.some((u) => w.text === String(u.prices[0])));
    expect(prices.map((w) => w.color)).toEqual(prices.map(() => COLORS.text));
    vi.unstubAllGlobals();
    const poor = openWorkshop({ state: { coins: 0 } }).words().filter((w) => UPGRADES.some((u) => w.text === String(u.prices[0])));
    expect(poor.map((w) => w.color)).toEqual(poor.map(() => COLORS.mutedOn));
  });

  it("says in numbers what each upgrade gives", () => {
    const { texts } = openWorkshop();
    expect(texts()).toEqual(expect.arrayContaining(["LASTS 2 S", "2.4 S", "READY IN 16 S", "14 S", "YOU HAVE 5", "6", "FASTER", "+4%"]));
  });

  it("drops the preview when the tab changes, opens at the tab it is given, and marks what it showed as seen", () => {
    const { s, tap, game, texts } = openWorkshop({ state: { unlocked: ["thing:moon", "palette:mint"] } });
    tap("tab:thing");
    stand(texts);
    tap("item:rocket");
    expect(s.preview).toBe("rocket");
    tap("tab:palette");
    expect(s.preview).toBe(null);
    stand(texts);
    s.onExit();
    expect(loadProgress().seen).toEqual(expect.arrayContaining(["thing:moon", "palette:mint"]));
    expect(loadProgress().seen.join()).not.toMatch(/hero:/); // the hall does that
    s.onEnter(game, { payload: { tab: "design" } });
    expect(s.tab).toBe("design");
    s.onEnter(game, { payload: { tab: "nope" } });
    expect(s.tab).toBe("upgrades");
  });

  it("puts a toy, a colour and a design on any hero, each hero its own", () => {
    const { s, tap } = openWorkshop({ state: { wins: 1, stars: 60, levels: "3".repeat(10), unlocked: ["thing:moon", "palette:mint", "design:1"] } });
    for (const id of ["dot", "clunk", "zip", "hoop"]) {
      expect(s.hero).toBe(id);
      for (const step of ["tab:thing", "item:moon", "tab:palette", "item:mint", "tab:design", "item:1"]) tap(step);
      expect(s.look()).toBe(heroLookId(id, { ...addThing(firstWorld(id), "moon"), colour: "mint", design: 1 }));
      if (id === "dot") for (const step of ["tab:palette", "item:default"]) tap(step);
      tap("next");
    }
    expect(loadProgress().worlds.dot).not.toBe(loadProgress().worlds.clunk); // each planet keeps its own
  });

  it("grows a toy, makes it smaller and takes it off, and says what gives more growth when it is used up", () => {
    const { s, texts, tap } = openWorkshop({ state: { equipped: { hero: "clunk", map: "tower" } } });
    const size = () => s.world.things.map((t) => [t.id, t.size]);
    tap("tab:thing");
    tap("item:tree");
    expect([size(), texts().includes("BIGGER 0 / 2")]).toEqual([[["tree", 1]], true]);
    tap("big");
    tap("big");
    expect(size()).toEqual([["tree", 3]]);
    tap("item:house");
    tap("big"); // nothing left
    expect(size()).toEqual([["tree", 3], ["house", 1]]);
    expect(texts()).toEqual(expect.arrayContaining(["BIGGER 2 / 2", "LEVEL 10: 1 MORE"]));
    tap("item:tree"); // chosen again
    tap("small");
    expect([size(), texts().includes("BIGGER 1 / 2")]).toEqual([[["tree", 2], ["house", 1]], true]);
    tap("off");
    expect(size()).toEqual([["house", 1]]);
    expect(loadProgress().worlds.clunk).toBe(s.progress.worlds.clunk);
  });

  it("a hero without a toy is told to put one on first: no count of growth, and no key that does nothing", () => {
    const { s, texts, tap } = openWorkshop({ state: { levels: "3".repeat(10), stars: 9, worlds: { nap: "" } }, payload: { hero: "nap", tab: "thing" } });
    expect(s.world.things).toEqual([]);
    const said = texts();
    expect(said).toContain("PUT A TOY ON FIRST");
    expect(said.join()).not.toMatch(/BIGGER|TAKE OFF/);
    const keys = () => ["small", "big", "off"].map((id) => s.hitList().filter((c) => !c.disabled).some((c) => c.id === id));
    expect(keys()).toEqual([false, false, false]);
    tap("item:ufo"); // locked: the stage shows it and its rule
    expect(texts()).not.toContain("PUT A TOY ON FIRST");
    tap("item:tree");
    expect(texts()).toEqual(expect.arrayContaining(["BIGGER 0 / 3", "TAKE OFF"]));
    expect(texts()).not.toContain("PUT A TOY ON FIRST");
    expect(keys()).toEqual([true, true, true]);
    tap("off");
    expect(texts()).toContain("PUT A TOY ON FIRST");
    tap("tab:palette");
    later(MOTION.slideMs + 1);
    expect(texts()).not.toContain("PUT A TOY ON FIRST");
  });

  it("keeps the longest title and the longest rules under the stage clear of the arrows on every screen", () => {
    for (const [width, height] of [[800, 360], [844, 390], [891, 411]]) {
      const { s, texts } = openWorkshop({ state: { levels: "3".repeat(30) }, payload: { hero: "clunk", tab: "palette" }, width, height });
      const { prev, next } = s.box;
      const fits = [];
      const label = s.kitLabel;
      s.kitLabel = function log(ctx, text, x, y, o) { if (x === FIGHTER.x) fits.push([text, o.fit]); return label.call(this, ctx, text, x, y, o); };
      s.peek = true;
      texts();
      expect(fits.map(([text]) => text)).toContain("CLUNK AT NIGHT");
      for (const [text, fit] of fits) { // it stands in the middle between them
        expect(FIGHTER.x - fit / 2 - prev.x - prev.width, text).toBeGreaterThanOrEqual(8 / s.transform.scale);
        expect(next.x - FIGHTER.x - fit / 2, text).toBeGreaterThanOrEqual(8 / s.transform.scale);
      }
      vi.unstubAllGlobals();
    }
  });

  it("keeps the numbers of far upgrade steps inside their cards on every screen", () => {
    for (const [width, height] of [[800, 360], [844, 390], [891, 411]]) {
      for (const st of [3, 4, 9, 30]) {
        const { s, texts } = openWorkshop({ state: { coins: 99, upgrades: { dot: { power: st, charge: st, hearts: st, speed: st } } }, width, height });
        texts();
        const cards = s.box.items.map((it) => it.rect);
        const lines = s.kitLog.filter((e) => e.owner && cards.some((c) => c.x === e.owner.x && c.y === e.owner.y && c.width === e.owner.width));
        expect(lines.length, `${width} ${st}`).toBeGreaterThan(8);
        for (const e of lines) expect(e.rect.x + e.rect.width, `${width}x${height} step ${st}: ${e.text}`).toBeLessThanOrEqual(e.owner.x + e.owner.width - 10);
        vi.unstubAllGlobals();
      }
    }
  });

  it("turns the hero with a finger, and moves a toy to another place when the finger starts on it", () => {
    const { s, tap, point } = openWorkshop();
    s.update(1 / 60);
    const drag = (from, to) => { s.handlePointerDown(point(...from, 7)); s.handlePointerMove(point(...to, 7)); s.handlePointerUp(point(...to, 7), null); };
    drag([90, 260], [170, 260]);
    expect(s.turn).toBeGreaterThan(0.5);
    for (let i = 0; i < 120; i += 1) s.update(1 / 60);
    expect(s.turn).toBe(0); // on UPGRADES it turns back to the player
    tap("tab:thing");
    const house = () => s.world.things.find((t) => t.id === "house");
    const before = house();
    const unit = s.rig / HERO_RIG_HEIGHT_UNITS;
    let hit = null; // a point on the house: it stands near the top of Dot
    for (let y = 84; y < 260 && !hit; y += 6) for (let x = 90; x < 290 && !hit; x += 6) {
      s.handlePointerDown(point(x, y, 7));
      if (s.drag?.toy === "house") hit = [x, y];
      s.handlePointerCancel(point(x, y, 7));
    }
    expect(hit).not.toBe(null);
    drag(hit, [hit[0] - unit * 0.5, hit[1] + unit * 0.2]);
    expect(house()).not.toEqual(before);
    expect(loadProgress().worlds.dot).toBe(s.progress.worlds.dot);
  });

  it.each([
    ["when another finger goes on to the next hero", ({ tap }) => tap("next"), "clunk"],
    ["when the page is left", ({ s }) => s.onExit(), "dot"],
  ])("a toy that one finger moves stays on its hero, where it was moved to, %s", (_when, leave, hero) => {
    const o = openWorkshop({ payload: { tab: "thing" } });
    const { s, point } = o;
    s.update(1 / 60);
    const unit = s.rig / HERO_RIG_HEIGHT_UNITS;
    let hit = null;
    for (let y = 84; y < 260 && !hit; y += 6) for (let x = 90; x < 290 && !hit; x += 6) {
      s.handlePointerDown(point(x, y, 7));
      if (s.drag?.toy === "house") hit = [x, y];
      else s.handlePointerCancel(point(x, y, 7));
    }
    s.handlePointerMove(point(hit[0] - unit * 0.5, hit[1] + unit * 0.2, 7));
    const moved = s.world.things.find((t) => t.id === "house");
    expect(moved).not.toEqual(firstWorld("dot").things.find((t) => t.id === "house"));
    leave(o);
    expect([s.hero, s.drag]).toEqual([hero, null]);
    const next = JSON.stringify(s.world);
    s.handlePointerMove(point(hit[0] + unit * 0.4, hit[1], 7)); // the finger still rests on the glass
    s.handlePointerUp(point(hit[0] + unit * 0.4, hit[1], 7), null);
    expect(JSON.stringify(s.world)).toBe(next);
    expect(worldOf(loadProgress(), "dot").things.find((t) => t.id === "house")).toEqual(moved);
  });

  it("lets go of the hero when another finger opens the next one to upgrade", () => {
    const { s, tap, point } = openWorkshop({ state: { upgrades: { dot: Object.fromEntries(UPGRADES.map((u) => [u.id, u.prices.length])) } } });
    s.update(1 / 60);
    s.handlePointerDown(point(90, 260, 7));
    s.handlePointerMove(point(170, 260, 7));
    expect(s.drag?.id).toBe(7);
    tap("more");
    expect([s.hero, s.drag]).toEqual(["clunk", null]);
  });

  it("says NOT SAVED under the name of the hero, not of a toy that is saved", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { texts, tap, full } = openWorkshop({ state: { unlocked: ["thing:moon"] }, payload: { tab: "thing" } });
    expect(texts()).toEqual(expect.arrayContaining(["TREE", "BIGGER 1 / 2"]));
    full.on = true;
    tap("item:moon");
    const said = texts();
    const at = said.indexOf("NOT SAVED");
    expect(said.slice(at - 1, at + 2)).toEqual(["DOT", "NOT SAVED", "ON THIS PHONE"]);
    vi.restoreAllMocks();
  });

  // The travel to another tab takes no input, so the lift of that finger never comes.
  it("lets go of the hero when another finger opens a tab: its finger is not waited for", () => {
    const { s, tap, point } = openWorkshop();
    s.update(1 / 60);
    s.handlePointerDown(point(90, 260, 7));
    s.handlePointerMove(point(170, 260, 7));
    expect(s.drag?.id).toBe(7);
    tap("tab:palette");
    expect([s.tab, s.drag]).toEqual(["palette", null]);
    s.handlePointerDown(point(90, 260, 8)); // the next touch turns it again
    expect(s.drag?.id).toBe(8);
  });
});

// The bar of every page (harness/design/lobby.md 2): BACK HALL, the four tabs, the coins and HOME; no stars here.
describe("the bar of the hero page", () => {
  afterEach(() => vi.unstubAllGlobals());
  const TABS = ["upgrades", "thing", "palette", "design"];

  it.each([[844, 390], [800, 360], [891, 411]])("holds its parts by the touch rules at %ix%i on every tab, with nothing under the band", (width, height) => {
    for (const tab of TABS) {
      const { s, texts } = openWorkshop({ state: { coins: 243, stars: 27 }, payload: { tab }, width, height });
      const all = texts();
      expect(all).toEqual(expect.arrayContaining(["HALL", "UPGRADES", "TOYS", "COLOURS", "DESIGNS"]));
      expect(all.filter((t) => t === "243"), tab).toHaveLength(1); // the coins stand once on the page
      const controls = s.controls.filter((c) => !c.disabled).map((c) => [c.id, c.touch]);
      const bar = controls.filter(([id]) => /^(back|home|coins|stars|tab:.*)$/.test(id));
      const rects = tabRects(["UPGRADES", "TOYS", "COLOURS", "DESIGNS"]);
      expect(bar).toEqual([["back", FRAME.back], ...TABS.map((t, i) => [`tab:${t}`, rects[i]]).filter(([id]) => id !== `tab:${tab}`), ...(tab === "upgrades" ? [] : [["coins", FRAME.coins]]), ["home", FRAME.tool]]);
      checkTargets(controls);
      for (const [i, [id, r]] of controls.entries()) {
        expect(Math.min(r.width, r.height), id).toBeGreaterThanOrEqual(HIT.touch);
        expect(r.x, id).toBeGreaterThanOrEqual(GRID.left);
        expect(r.x + r.width, id).toBeLessThanOrEqual(GRID.right + 0.01);
        expect(r.y + r.height, id).toBeLessThanOrEqual(GRID.bottom);
        if (i >= bar.length) expect(r.y, id).toBeGreaterThanOrEqual(GRID.bandBottom + HIT.touchGap);
        for (const [other, q] of controls.slice(i + 1)) expect(gap(r, q), `${id} and ${other}`).toBeGreaterThanOrEqual(HIT.touchGap - 1e-6);
      }
      vi.unstubAllGlobals();
    }
  });

  it("the coins slide to UPGRADES from another tab, and lead nowhere on it", () => {
    const { s, tap, pages, went } = openWorkshop({ payload: { tab: "design" } });
    tap("coins");
    expect([s.tab, went, pages.map((p) => [p.payload, p.kind, p.dir])]).toEqual(["upgrades", [], [[{ tab: "upgrades" }, "slide", -1]]]);
    expect(s.controls.some((c) => c.id === "coins")).toBe(false);
  });

  it("fades what stands beside PLAY while the tiles slide: the old out, the new in, and only the new one is touched", () => {
    const { s, tap, texts } = openWorkshop();
    texts();
    tap("tab:thing");
    expect(texts()).toEqual(expect.arrayContaining(["WEAPON \u00b7 LEVEL 1", "TAKE OFF"]));
    later(MOTION.slideMs);
    expect(texts()).not.toContain("WEAPON \u00b7 LEVEL 1");
    tap("tab:palette");
    expect(texts()).toEqual(expect.arrayContaining(["TAKE OFF", "NIGHT LIGHTS"]));
    expect(s.controls.some((c) => c.id === "off")).toBe(false);
    later(MOTION.slideMs);
    tap("tab:design");
    expect(texts().filter((t) => t === "NIGHT LIGHTS")).toHaveLength(1); // the same switch stands still
  });

  it("keeps the hero, its place and its size while the tabs change", () => {
    const { s, tap, texts } = openWorkshop({ state: { equipped: { hero: "clunk" } } });
    s.update(1 / 60);
    const stands = () => [s.hero, s.look(), s.rig, s.heroSpot()];
    const before = stands();
    for (const tab of ["thing", "palette", "design", "upgrades"]) {
      tap(`tab:${tab}`);
      texts();
      s.update(1 / 60);
      expect(stands(), tab).toEqual(before);
    }
  });

  it("Android Back walks from the hero page to the hall and Home", () => {
    const page = openWorkshop();
    page.game.currentSceneName = "workshop";
    expect(goUp(page.game)).toBe(true);
    page.s.onExit();
    vi.unstubAllGlobals();
    const hall = openScreen(new HallScene());
    hall.game.currentSceneName = "hall";
    expect(goUp(hall.game)).toBe(true);
    expect([...page.went, ...hall.went]).toEqual([["hall", undefined], ["menu", undefined]]);
  });

  it("says NEW with a dot on a tile, clears it when that tile stood, and leaves the tabs that were not shown new", () => {
    const state = { unlocked: ["thing:moon", "palette:mint", "design:1"], levels: "3".repeat(10), seen: [] };
    const { s, texts, tap, game } = openWorkshop({ state });
    const tabs = () => marks(loadProgress()).tabs.heroes;
    const dot = (key) => s.marks.alpha(key, performance.now());
    stand(texts);
    expect(tabs()).toEqual({ upgrades: false, thing: true, palette: true, design: true }); // UPGRADES has no such tile
    tap("tab:palette");
    texts();
    later(MOTION.seenMs / 2);
    tap("tab:thing"); // too soon: the colours were only passed
    expect(texts()).toContain("NEW");
    expect([dot("thing:moon"), dot("palette:mint")]).toEqual([1, 1]);
    later(MOTION.seenMs / 2);
    texts();
    expect(loadProgress().seen).toEqual([]);
    game.travelling = true;
    later(MOTION.seenMs);
    texts();
    game.travelling = false;
    texts();
    expect(loadProgress().seen).toEqual([]); // the time of a travel does not count
    later(MOTION.seenMs);
    texts();
    expect(loadProgress().seen).toContain("thing:moon"); // the page is still open
    expect(loadProgress().seen.join()).not.toMatch(/palette|design|rocket/);
    expect(tabs()).toEqual({ upgrades: false, thing: false, palette: true, design: true });
    expect(marks(s.progress).tabs.heroes).toEqual(tabs()); // the bar draws from this one
    later(MOTION.releaseMs);
    expect([dot("thing:moon"), dot("palette:mint")]).toEqual([0, 1]);
    s.onExit();
    expect(tabs().palette).toBe(true);
  });

  it.each(["palette", "design"])("says NEW with a dot on the switch of new night lights on %s until it stood, and OFF on the next visit", (tab) => {
    const state = { heroWins: { dot: 10 } };
    const { s, texts, tap, game } = openWorkshop({ state });
    const lit = () => marks(s.progress).tabs.heroes.palette;
    const dot = () => s.marks.alpha("night:dot", performance.now());
    stand(texts); // UPGRADES has no switch
    expect([lit(), dot(), loadProgress().seen]).toEqual([true, 1, []]);
    tap(`tab:${tab}`);
    expect(texts()).toEqual(expect.arrayContaining(["NIGHT LIGHTS", "NEW"]));
    expect(texts()).not.toContain("OFF");
    later(MOTION.seenMs);
    texts();
    expect([lit(), loadProgress().seen]).toEqual([false, ["night:dot"]]);
    later(MOTION.releaseMs);
    expect(dot()).toBe(0);
    s.onExit();
    s.onEnter(game, { payload: { tab } });
    expect(texts()).toContain("OFF");
    expect(texts()).not.toContain("NEW");
  });

  it("a tap on the switch of new night lights turns them on, and they are new no more", () => {
    const { s, texts, tap } = openWorkshop({ state: { heroWins: { dot: 10 } }, payload: { tab: "palette" } });
    tap("glow"); // before it stood long enough to count as seen
    expect([loadProgress().glowUps, loadProgress().seen]).toEqual([["dot"], ["night:dot"]]);
    expect(texts()).not.toContain("NEW");
    tap("glow");
    expect(texts()).toContain("OFF");
    expect(texts()).not.toContain("NEW");
    expect(s.marks.alpha("night:dot", performance.now())).toBe(0);
  });

  it("comes from Home with the switch of another hero, which is not put in use, and marks COLOURS on its page only", () => {
    const { s, texts, tap } = openWorkshop({ state: { heroWins: { clunk: 10 } }, payload: { hero: "clunk", tab: "palette" } });
    expect([s.hero, s.tab, marks(s.progress).tabs.heroes.palette]).toEqual(["clunk", "palette", true]);
    expect(texts()).toEqual(expect.arrayContaining(["NIGHT LIGHTS", "NEW"]));
    expect(loadProgress().equipped.hero).toBe("dot");
    tap("prev");
    expect([s.hero, marks(s.progress).tabs.heroes.palette, marks(s.progress).sections.heroes]).toEqual(["dot", false, true]);
  });

  it("does not store a toy that a finger is still moving when a tile is seen", () => {
    const { s, texts } = openWorkshop({ state: { unlocked: ["thing:moon"] }, payload: { tab: "thing" } });
    texts();
    const stored = loadProgress().worlds.dot;
    s.dress(addThing(s.world, "moon"), false);
    const held = s.progress.worlds.dot;
    later(MOTION.seenMs);
    texts();
    expect(loadProgress().seen).toEqual(["thing:moon"]);
    expect([loadProgress().worlds.dot, s.progress.worlds.dot]).toEqual([stored, held]);
  });
});

// The pictures of the tiles, without WebGL: every still is there at once, and counted by what it shows.
describe("the tiles of the hero page are ready before their tab opens", () => {
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); menuStills.clear(); });
  let shut = false; // no picture can be made (a shader is still built)
  function open(options) {
    shut = false;
    menuStills.clear();
    const still = (width, height) => (shut ? null : { width, height, close() {} });
    vi.spyOn(heroLayer, "snapshot").mockImplementation((_def, _pose, w, h) => still(w, h));
    vi.spyOn(heroLayer, "toy").mockImplementation((_id, w, h) => still(w, h));
    const page = openWorkshop(options);
    // The page at rest, frame by frame. How many tiles of a tab would open dark:
    const rest = (ms) => { for (let t = 0; t < ms; t += 50) { later(34); page.texts(); } };
    const dark = (kind) => {
      const { made } = menuStills;
      const missing = itemsOf(kind).filter((id) => { shut = true; const there = page.s.still({ drawImage() {} }, kind, id, { x: 0, bottom: 0 }); shut = false; return !there; });
      expect(menuStills.made).toBe(made);
      return missing.length;
    };
    return { ...page, rest, dark };
  }
  const ALL = 700 + 300 * (THINGS.length + Object.keys(COLOURS).length + DESIGNS.length) + 500; // one picture in 300 ms

  it("one after the other while the page rests, none during a travel or under a finger", () => {
    const { s, rest, dark, game, point } = open();
    game.travelling = true;
    rest(2000);
    expect(dark("thing")).toBe(itemsOf("thing").length);
    game.travelling = false;
    s.update(1 / 60);
    s.handlePointerDown(point(90, 260, 7));
    rest(2000);
    expect(dark("thing")).toBe(itemsOf("thing").length);
    s.handlePointerUp(point(90, 260, 7), game);
    const { made } = menuStills;
    rest(1000);
    expect(menuStills.made - made).toBeGreaterThanOrEqual(3);
    expect(menuStills.made - made).toBeLessThanOrEqual(5);
    rest(ALL);
    expect(["thing", "palette", "design"].map(dark)).toEqual([0, 0, 0]);
    const done = menuStills.made;
    rest(3000);
    expect(menuStills.made).toBe(done);
  });

  it("again after each change to the hero: a toy, a colour, a design, the night lights, the next hero", () => {
    const { s, rest, dark, tap } = open({ state: { levels: "3".repeat(20), stars: 300, heroWins: { dot: 12 } } });
    rest(ALL);
    const change = (tab, step, others) => {
      if (s.tab !== tab) tap(`tab:${tab}`);
      rest(ALL);
      menuStills.clear(); // so a look that was there before counts as well
      tap(step);
      rest(ALL);
      expect(others.map(dark), step).toEqual(others.map(() => 0));
    };
    change("thing", "item:rocket", ["palette", "design"]);
    change("thing", "big", ["palette", "design"]);
    change("thing", "off", ["palette", "design"]);
    change("palette", "item:mint", ["design"]);
    change("design", "item:1", ["palette"]);
    change("design", "glow", ["palette"]);
    change("upgrades", "next", ["palette", "design"]);
  });

  it("asks again when no picture could be made at the first try", () => {
    const { rest, dark } = open();
    shut = true;
    rest(3000);
    shut = false;
    rest(ALL);
    expect(["thing", "palette", "design"].map(dark)).toEqual([0, 0, 0]);
  });

  it("holds the tiles of all heroes beside the row of the hall", () => {
    const perHero = Object.keys(COLOURS).length + DESIGNS.length;
    expect(menuStills.limit.count).toBeGreaterThanOrEqual(perHero * 8 + THINGS.length + 16);
  });
});

describe("what moves on the hero page", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("bumps the coins once when some are spent, and stands still before and after", () => {
    const { s, tap } = openWorkshop({ state: { coins: 1000 } });
    const bump = () => s.coinsShow(performance.now())?.coinBump ?? 1;
    expect(bump()).toBe(1);
    tap("item:power");
    later(MOTION.bumpMs / 2);
    expect(bump()).toBeGreaterThan(1.1);
    later(MOTION.bumpMs);
    expect(bump()).toBe(1);
    s.reduceFlashing = true;
    tap("item:speed");
    later(MOTION.bumpMs / 2);
    expect(bump()).toBe(1);
  });

  // The lines under the stage: the strength each text was drawn with, by its y. Null: not drawn.
  const drawn = new Map();
  let drawing = null; // the context of this frame: a line that goes is painted again by the frame after it
  const strength = (s, now) => {
    drawn.clear();
    const ctx = drawing = { globalAlpha: 1, save() { this.kept = this.globalAlpha; }, restore() { this.globalAlpha = this.kept; } };
    s.startLines();
    return { line: (y, text) => s.stageLine(ctx, y, text, now, () => drawn.set(text, drawing.globalAlpha)), end: () => { s.endLines(ctx, now); return (text) => drawn.get(text) ?? null; } };
  };
  const frameOf = (s, now, lines) => {
    const f = strength(s, now);
    for (const [y, text] of lines) f.line(y, text);
    return f.end();
  };

  it("fades a line in with the slide when the tab words it differently or did not have it, and out when it goes", () => {
    const { s } = openWorkshop();
    const UP = [[346, "DOT"], [366, "SHIELD"], [382, "1 / 13"]];
    const TOYS = [[346, "DOT"], [366, "BIGGER 1 / 2"]];
    let at = frameOf(s, 1000, UP);
    expect(UP.map(([, t]) => at(t))).toEqual([1, 1, 1]); // the page opens with its lines
    s.tab = "thing";
    at = frameOf(s, 2000, TOYS);
    expect([at("DOT"), at("BIGGER 1 / 2"), at("1 / 13"), at("SHIELD")]).toEqual([1, 0, 1, null]);
    at = frameOf(s, 2000 + MOTION.slideMs / 4, TOYS);
    expect(at("BIGGER 1 / 2")).toBeGreaterThan(0.2);
    expect(at("1 / 13")).toBeLessThan(0.8);
    expect(at("1 / 13")).toBeGreaterThan(0);
    at = frameOf(s, 2000 + MOTION.slideMs, TOYS);
    expect([at("BIGGER 1 / 2"), at("1 / 13")]).toEqual([1, null]);
    s.tab = "upgrades";
    at = frameOf(s, 3000, UP); // the same words as before the visit to the other tab
    expect(UP.map(([, t]) => at(t))).toEqual([1, 0, 0]);
    at = frameOf(s, 3000 + MOTION.slideMs, UP);
    expect(at("1 / 13")).toBe(1);
    at = frameOf(s, 4000, [[346, "ROCKET"], [366, "REACH 9 STARS"]]); // a tap on the same tab: at once
    expect([at("ROCKET"), at("REACH 9 STARS"), at("1 / 13")]).toEqual([1, 1, null]);
  });

  it("lets the stars of NOVA go out before they reach the bar", () => {
    const top = GRID.bandBottom;
    const seen = [];
    let edge = [];
    const ctx = { save() {}, restore() {}, closePath() {}, beginPath() { edge = []; }, lineTo(_x, y) { edge.push(y); }, fill() { seen.push([Math.min(...edge), Number(this.fillStyle.match(/([\d.]+)\)$/)[1])]); } };
    for (let ms = 0; ms < 3200; ms += 40) powerShow(ctx, "nova", 186, 188, 105, "#ff66aa", ms, false, top);
    expect(seen.length).toBeGreaterThan(500);
    for (const [y, alpha] of seen) if (y < top - 2) expect(alpha).toBe(0);
    expect(seen.some(([y, alpha]) => y > top + 40 && alpha > 0.5)).toBe(true);
  });
});

describe("the ticket of a gift leads to its tile", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("lights the tile of a gift that is the player's for a moment, from when the page stands", () => {
    const { s, texts, tap, game } = openWorkshop({ state: { unlocked: ["thing:moon"] }, payload: { tab: "thing", item: "moon" } });
    const lit = () => { texts(); return s.pointLight("moon", performance.now()); };
    game.travelling = true;
    later(5000);
    expect(lit()).toBe(1);
    game.travelling = false;
    expect(lit()).toBe(1);
    expect(s.pointLight("tree", performance.now())).toBe(0);
    later(2000);
    expect(lit()).toBe(0);
    expect(s.preview).toBe(null);
    s.onEnter(game, { payload: { tab: "thing", item: "moon" } });
    expect(lit()).toBe(1);
    tap("item:tree"); // the player goes on
    expect(lit()).toBe(0);
  });

  it("shows a locked gift on the stage with its rule, takes a toy that stands there, and forgets the gift with the tab", () => {
    const { s, texts, tap, game, pages } = openWorkshop({ state: { stars: 5 }, payload: { tab: "thing", item: "rocket" } });
    expect(s.preview).toBe("rocket");
    expect(texts().join()).toMatch(/REACH \d+ STARS/);
    tap("tab:palette");
    expect(s.preview).toBe(null);
    expect(pages[0].payload).toEqual({ tab: "palette" });
    s.onEnter(game, { payload: { tab: "thing", item: "tree" } });
    expect(s.toy).toBe("tree");
    for (const item of ["nope", undefined, "mint"]) {
      s.onEnter(game, { payload: { tab: "thing", item } });
      expect([s.preview, s.pointed]).toEqual([null, null]);
    }
  });
});

describe("planet colours", () => {
  it("keeps the ground of the colours apart from each other, and the land apart from its ground", () => {
    const own = Object.entries(COLOURS).filter(([, c]) => c.pal);
    for (const [i, [a, A]] of own.entries()) {
      expect(deltaE2000(A.pal[0], A.pal[1]), `${a} land`).toBeGreaterThanOrEqual(12);
      for (const [b, B] of own.slice(i + 1)) expect(deltaE2000(A.pal[0], B.pal[0]), `${a} vs ${b}`).toBeGreaterThanOrEqual(12);
    }
  });
});

// Travel (harness/design/lobby.md 5): BACK leads one level up, to the hall, HOME to the lobby; PLAY closes the iris on its key.
describe("the workshop travels", () => {
  it("carries the hero back to the hall from BACK and to the lobby from HOME, and closes the iris on PLAY", () => {
    for (const [width, height] of [[891, 411], [800, 360]]) {
      const { s, tap, travels, clicks } = openWorkshop({ state: { equipped: { hero: "clunk" } }, width, height });
      for (const id of ["back", "home", "play"]) tap(id);
      expect(travels.map((t) => [t.name, t.payload, t.kind])).toEqual([["hall", undefined, "carry"], ["menu", undefined, "carry"], ["versus", { level: 1 }, "iris"]]);
      expect(travels[2]).toMatchObject({ origin: s.heroSpot(), lit: true }); // on the hero, not on the key
      expect(s.toDesign(s.heroSpot()).x).toBeCloseTo(FIGHTER.x, 3);
      expect(clicks.map((c) => [c.source, c.sound])).toEqual([["back", "back"], ["home", "back"], ["play", undefined]]); // both ways back sound as the way back
      expect(s.sceneName).toBe("workshop");
      vi.unstubAllGlobals();
    }
  });

  it("slides the tiles to another tab, to the side of the tab, and keeps the way back; the hero and PLAY stand still", () => {
    const back = { scene: "hall" };
    const { s, tap, pages, went } = openWorkshop({ payload: { tab: "upgrades", back } });
    tap("tab:palette");
    tap("tab:thing");
    expect(s.controls.some((c) => c.id === "tab:thing")).toBe(false); // the lit one is no control
    expect(pages.map((p) => [p.payload, p.kind, p.dir])).toEqual([[{ tab: "palette", back }, "slide", 1], [{ tab: "thing", back }, "slide", -1]]);
    expect([s.tab, s.payload, went]).toEqual(["thing", { tab: "thing", back }, []]);
    const { region } = pages[0];
    const k = s.transform;
    const box = (r) => [k.offsetX + r.x * k.scale, k.offsetY + r.y * k.scale];
    for (const it of s.box.items) {
      const [x, y] = box(it.rect);
      expect(x >= region.x && y >= region.y && x + it.rect.width * k.scale <= region.x + region.width).toBe(true);
    }
    expect(region.x).toBeGreaterThan(box({ x: FIGHTER.x, y: 0 })[0] + 100 * k.scale);
    const [, py] = box(s.box.play);
    expect(region.y + region.height).toBeLessThan(py); // nothing slides over PLAY
  });

  it("one tap on an upgrade makes one sound: the upgrade, or the locked voice when the coins are short", () => {
    const rich = openWorkshop({ state: { coins: 999 }, payload: { tab: "upgrades" } });
    rich.tap("item:power");
    expect([rich.clicks.map((c) => c.sound), rich.sounds]).toEqual([["none"], ["upgrade"]]);
    vi.unstubAllGlobals();
    const poor = openWorkshop({ state: { coins: 0 }, payload: { tab: "upgrades" } });
    poor.tap("item:power");
    expect([poor.clicks.map((c) => c.sound), poor.sounds]).toEqual([["none"], ["pod_locked"]]);
  });

  it("keeps the stills of its tiles for the next visit", () => {
    const { s } = openWorkshop();
    expect(s.stills).toBe(menuStills);
    const cleared = vi.spyOn(menuStills, "clear");
    s.onExit();
    expect(cleared).not.toHaveBeenCalled();
  });
});
