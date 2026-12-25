import { afterEach, describe, expect, it, vi } from "vitest";
import { MEDAL_IDS } from "../src/config/awards.js";
import { RoadScene, afterRoad, buildRoadLayout, giftWay, rivalHeight, roadStops, twistWords } from "../src/scenes/RoadScene.js";
import { CAMERA_MAX, END, STOPS, bubbleAt, cameraFor, drawRoad, goalsCard, paintEvening, roadY, standX, stopRect, tilesAhead, tilesFor } from "../src/ui/roadWorld.js";
import { BOT_RANKS, COINS, DAILY_HEROES, DAILY_TWISTS, GOALS, ROAD, STARS, createProgress, dailyFor, dayKey, goalsFor, itemKey, loadProgress, nextLevel, normalizeProgress, recordMatch, roadProgress, worldOf } from "../src/config/progress.js";
import { LEVEL_GIFTS } from "../src/config/gifts.js";
import { NO_STEPS, kitOf } from "../src/config/powers.js";
import { EventBus } from "../src/core/EventBus.js";
import { menusEnd, placeCache } from "../src/ui/placeCache.js";
import { nextThing } from "../src/config/nextThing.js";
import { newLeaves } from "../src/config/marks.js";
import * as menus from "../src/ui/menuWorld.js";
import * as pictures from "../src/ui/itemPicture.js";
import { KIND_NAMES, itemName } from "../src/ui/itemNames.js";
import { STILL_BOX, getHeroDef } from "../src/scenes/versus/versusHeroLayer.js";
import { WorkshopScene } from "../src/scenes/WorkshopScene.js";
import { COLORS, DESIGN_BOX, GRID, HIT, MOTION, TYPE, designBoxTransform } from "../src/theme/tokens.js";
import { FRAME } from "../src/ui/frame.js";
import { checkTargets, gap, later, menuPoints, openScreen, useBakedMeshes } from "./helpers/menuScreens.js";

// The Star Road (harness/design/lobby.md 8): the gifts along the road, their tickets, the swipe, and TODAY.
useBakedMeshes();
const SIZES = [[844, 390], [800, 360], [891, 411]];
const gifts = (stars) => ROAD.filter((g) => g.stars <= stars).map((g) => itemKey(g.kind, g.id));
const at = (stars, more = {}) => ({ stars, unlocked: gifts(stars), tutorialDone: true, matches: 9, ...more });
const SAVES = {
  first: { tutorialDone: true },
  mid: at(27, { levels: "2332", coins: 240, wins: 5 }),
  rich: at(250, { levels: "3".repeat(37), coins: 940, matches: 80, wins: 60 }),
};
const open = (state, payload, size = {}) => openScreen(new RoadScene(), { state, payload, ...size });
// A tap on a control of the open ticket.
function tapTicket(o, id) {
  o.texts();
  const r = o.s.dlg.controls.find((c) => c.id === id).touch;
  const p = o.point(r.x + r.width / 2, r.y + r.height / 2);
  o.s.handlePointerDown(p, o.game);
  o.s.handlePointerUp(p, o.game);
  if (o.s.pending) o.s.firePending(o.game);
}
// Puts a gift in the middle of the screen and opens its ticket.
function ticketOf(o, key) {
  o.texts();
  o.s.glide = null;
  o.s.at = cameraFor(STOPS.find((g) => itemKey(g.kind, g.id) === key).x);
  o.s.placeStops();
  o.tap(`stop:${key}`);
  return o.texts();
}
const daily = (day, more) => ({ day, played: true, won: true, score: [3, 1], rounds: [true, false, true, true], ...more });

describe("the gifts of the road", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("are the fourteen of ROAD, in their order, each further along the road", () => {
    expect(STOPS.map(({ stars, kind, id }) => ({ stars, kind, id }))).toEqual(ROAD.map(({ stars, kind, id }) => ({ stars, kind, id })));
    expect(STOPS).toHaveLength(14);
    STOPS.forEach((g, i) => expect(g.x).toBeGreaterThan(i ? STOPS[i - 1].x + 100 : 0));
  });

  it.each([
    ["first", [], "thing:moon", 4], ["mid", ["thing:moon", "palette:mint", "map:warehouse", "thing:light"], "thing:mill", 3], ["rich", gifts(999), undefined, 0],
  ])("say for the save '%s' what is won, what is next and what is far", (name, won, next, left) => {
    const p = { ...createProgress(), ...SAVES[name] };
    const all = roadStops(p);
    expect(all.filter((s) => s.look === "won").map((s) => s.key)).toEqual(won);
    expect(all.filter((s) => s.look === "next").map((s) => s.key)).toEqual(next ? [next] : []);
    expect(all.filter((s) => s.look === "far")).toHaveLength(14 - won.length - (next ? 1 : 0));
    if (next) expect(all.find((s) => s.look === "next").left).toBe(left);
    const { texts } = open(SAVES[name]);
    const said = texts();
    expect(said.filter((t) => ["TOY", "COLOUR", "DUEL MAP"].includes(t))).toHaveLength({ first: 5, mid: 6, rich: 4 }[name]); // the kind of those on the screen, and of the next one at the foot
    if (next) expect(said).toEqual(expect.arrayContaining(["NEXT ON THE ROAD", `${left} TO GO`, `${left} STARS TO GO`, KIND_NAMES[next.split(":")[0]], itemName(...next.split(":"))]));
    else expect(said).toEqual(expect.arrayContaining(["ROAD", "DONE"]));
  });

  it("the numbers of the next gift are those of roadProgress for every count of stars", () => {
    for (let stars = 0; stars < 240; stars += 1) {
      const p = { ...createProgress(), ...at(stars) };
      const { next, fraction } = roadProgress(stars);
      const s = roadStops(p).find((g) => g.look === "next");
      expect([s.key, s.left]).toEqual([itemKey(next.kind, next.id), next.stars - stars]);
      expect(s.left).toBeGreaterThan(0);
      expect(fraction >= 0 && fraction < 1).toBe(true);
    }
  });

  it("an older save that holds a gift past its stars: it is won, and the road leads to the next one that is not", () => {
    const save = at(70, { unlocked: [...gifts(70), "palette:coral"] });
    const p = { ...createProgress(), ...save };
    const all = roadStops(p);
    expect(all.find((s) => s.key === "palette:coral").look).toBe("won");
    expect(all.filter((s) => s.look === "next").map((s) => [s.key, s.left])).toEqual([["thing:rocket", 44]]);
    expect(roadProgress(p.stars, p).fraction).toBeCloseTo(5 / 49);
    const o = open(save);
    expect(o.texts()).toEqual(expect.arrayContaining(["44 STARS TO GO", itemName("thing", "rocket")]));
    const every = { ...p, unlocked: gifts(999) }; // it holds them all: the road is done
    expect(roadProgress(every.stars, every).done).toBe(true);
    expect(afterRoad(every)).toMatchObject({ level: 3, kind: "hero" });
    for (const save2 of Object.values(SAVES)) expect(roadProgress(save2.stars ?? 0, { ...createProgress(), ...save2 })).toEqual(roadProgress(save2.stars ?? 0));
  });

  it("the hero stands between the last gift that was reached and the next one, further on with every star", () => {
    let last = 0;
    for (let stars = 0; stars <= 260; stars += 1) {
      const x = standX(stars);
      const i = ROAD.findIndex((g) => g.stars > stars);
      expect(x).toBeGreaterThanOrEqual(last);
      if (i > 0) expect(x - STOPS[i - 1].x).toBeGreaterThan(50);
      expect((i < 0 ? END : STOPS[i]).x - x).toBeGreaterThan(75); // clear of the ring
      last = x;
    }
    const { s } = open(SAVES.mid);
    expect(s.at).toBeCloseTo(cameraFor(standX(27)));
    expect(standX(27) - s.at).toBeCloseTo(DESIGN_BOX.width / 2);
  });

  it.each([
    [4, { level: 6, kind: "hero", id: "hoop" }], [13, { level: 15, kind: "hero", id: "nova" }], // the next hero
    [37, { level: 50, kind: "design", id: 4 }], [70, { level: 100, kind: "design", id: 6 }], // then the next design of a champion
    [100, { level: 101, kind: "level" }], // and when all are won the next level
  ])("a done road leads on to the levels: after %i of them", (beaten, ahead) => {
    const p = normalizeProgress({ ...createProgress(), ...SAVES.rich, levels: "3".repeat(beaten) }); // with the gifts of its levels
    expect(afterRoad(p)).toEqual(ahead);
    const o = open(p);
    const said = o.texts();
    expect(said.join()).not.toMatch(/A WIN GIVES|undefined/); // stars open nothing any more
    if (ahead.kind === "level") expect(said).toEqual(expect.arrayContaining(["THE ROAD IS DONE", "NEXT: LEVEL 101"]));
    else expect(said).toEqual(expect.arrayContaining(["NEXT FROM THE LEVELS", `BEAT LEVEL ${ahead.level}`, KIND_NAMES[ahead.kind], itemName(ahead.kind, ahead.id), `AT LEVEL ${ahead.level}`, `LEVEL ${beaten + 1}`]));
    expect([...o.s.parts.keys()].some((key) => key.startsWith("shade:"))).toBe(ahead.kind === "level"); // the dark behind its number
    o.tap("goal"); // to the ticket of the level that gives it
    expect(o.went).toEqual([["levels", { level: ahead.level }]]);
  });

  it("the hero at the end of a done road stands there in its own colours, not as a black shape", () => {
    const drawn = vi.spyOn(pictures, "drawItem").mockReturnValue(true);
    open({ ...SAVES.rich, levels: "3".repeat(13) }).texts();
    const nova = drawn.mock.calls.map(([, how]) => how).filter((how) => how.kind === "hero" && how.id === "nova");
    drawn.mockRestore();
    expect(nova.length).toBeGreaterThan(0);
  });

  it("a road that still leads on names no level, and a hero of the bubble is the hero of the done road", () => {
    expect(afterRoad({ ...createProgress(), ...SAVES.mid })).toBeNull();
    const p = { ...createProgress(), ...SAVES.rich, levels: "3".repeat(13), coins: 0, matches: 0 };
    const home = nextThing({ ...p, seen: [...p.unlocked, ...LEVEL_GIFTS.map((g) => itemKey(g.kind, g.id))] }, dayKey());
    expect(home.picture).toEqual({ kind: "hero", id: afterRoad(p).id });
  });
});

describe("the ticket of a gift", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ["thing:moon", "YOURS", "PUT IT ON", ["workshop", { tab: "thing", item: "moon", notSaved: false }]],
    ["thing:mill", "AT 30", "TRY IT ON", ["workshop", { tab: "thing", item: "mill" }]],
    ["palette:mint", "YOURS", "PUT IT ON", ["workshop", { tab: "palette", item: "mint", notSaved: false }]],
    ["palette:bone", "AT 210", "TRY IT ON", ["workshop", { tab: "palette", item: "bone" }]],
    ["map:spire", "AT 52", "SEE THE MAPS", ["duel", undefined]],
  ])("%s: %s, %s", (key, state, text, went) => {
    const o = open(SAVES.mid);
    const said = ticketOf(o, key);
    expect(said).toEqual(expect.arrayContaining([itemName(...key.split(":")), state, text]));
    tapTicket(o, "ticket:go");
    expect(o.went).toEqual([went]);
  });

  it("PUT IT ON puts the gift on the hero in use, and its ticket says SEE IT then; TRY IT ON changes nothing", () => {
    const o = open(SAVES.mid);
    const world = () => worldOf(loadProgress(), "dot");
    ticketOf(o, "thing:mill");
    tapTicket(o, "ticket:go");
    expect(world().things.map((t) => t.id)).toEqual(["house", "tree"]);
    for (const key of ["thing:moon", "palette:mint"]) {
      o.s.onEnter(o.game, { from: "menu" });
      ticketOf(o, key);
      tapTicket(o, "ticket:go");
    }
    expect([world().things.map((t) => t.id), world().colour]).toEqual([["house", "tree", "moon"], "mint"]);
    const before = world();
    for (const key of ["thing:moon", "palette:mint"]) {
      o.s.onEnter(o.game, { from: "menu" });
      expect(ticketOf(o, key)).toContain("SEE IT");
      tapTicket(o, "ticket:go");
    }
    expect([world(), o.went.at(-1)]).toEqual([before, ["workshop", { tab: "palette", item: "mint" }]]);
  });

  it("PUT IT ON on a phone that refuses the save: the hero page opens and says NOT SAVED", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const o = open(SAVES.mid);
    ticketOf(o, "thing:moon");
    o.full.on = true;
    tapTicket(o, "ticket:go");
    const [scene, payload] = o.went.at(-1);
    expect([scene, payload]).toEqual(["workshop", { tab: "thing", item: "moon", notSaved: true }]);
    expect(worldOf(loadProgress(), "dot").things.map((t) => t.id)).not.toContain("moon");
    vi.unstubAllGlobals();
    for (const refused of [true, false]) {
      const page = openScreen(new WorkshopScene(), { state: SAVES.mid, payload: { ...payload, notSaved: refused } });
      expect(page.texts().filter((t) => ["NOT SAVED", "ON THIS PHONE"].includes(t))).toEqual(refused ? ["NOT SAVED", "ON THIS PHONE"] : []);
      vi.unstubAllGlobals();
    }
    vi.restoreAllMocks();
  });

  it("a gift that is put to use on its ticket is new no more", () => {
    for (const [key, played] of [["thing:moon", false], ["map:warehouse", true]]) {
      const o = open({ ...SAVES.mid, seen: [] });
      expect(newLeaves(loadProgress())).toContain(key);
      ticketOf(o, key);
      tapTicket(o, "ticket:go");
      expect([key, o.went.at(-1)[0] === "versus", newLeaves(loadProgress()).includes(key)]).toEqual([key, played, false]);
      expect(newLeaves(loadProgress())).toContain("palette:mint"); // the others stay new
      vi.unstubAllGlobals();
    }
  });

  it("every name stays on its ticket", () => {
    const { ticket } = buildRoadLayout();
    for (const g of ROAD) {
      const o = open(SAVES.rich);
      const wide = (text, size) => String(text).length * size * 0.88; // as wide as Chakra Petch draws its widest word
      o.s.measureLabel = (_ctx, text, { size = TYPE.t2 } = {}) => wide(text, size);
      const label = o.s.kitLabel;
      const ends = [];
      o.s.kitLabel = function log(ctx, text, x, y, more = {}) {
        if (more.kind === "ticket") ends.push(x + wide(text, more.size ?? TYPE.t2));
        return label.call(this, ctx, text, x, y, more);
      };
      ticketOf(o, itemKey(g.kind, g.id));
      expect(ends.length).toBeGreaterThan(1);
      for (const end of ends) expect(end, g.id).toBeLessThan(ticket.x + ticket.width);
      vi.unstubAllGlobals();
    }
  });

  it("a map that is won is played on at once, as a free duel on it", () => {
    const o = open(SAVES.mid);
    expect(ticketOf(o, "map:warehouse")).toEqual(expect.arrayContaining(["YOURS", "PLAY ON IT"]));
    tapTicket(o, "ticket:go");
    expect(o.went[0][0]).toBe("versus");
    expect(o.travels[0].kind).toBe("iris");
    expect(loadProgress().equipped.map).toBe("warehouse");
    expect(loadProgress().playMode).toBe("duel");
  });

  it("a device that refuses to save still starts the free duel on that map", () => {
    const o = open(SAVES.mid);
    ticketOf(o, "map:warehouse");
    localStorage.setItem = () => { throw new Error("full"); };
    const quiet = vi.spyOn(console, "warn").mockImplementation(() => {});
    tapTicket(o, "ticket:go");
    quiet.mockRestore();
    expect(o.went).toHaveLength(1);
    const [scene, payload] = o.went[0];
    expect(scene).toBe("versus");
    expect(payload?.level).toBeUndefined();
    expect(JSON.stringify(payload)).toContain("warehouse");
  });

  it("every gift of ROAD leads somewhere the menu knows", () => {
    for (const g of ROAD) {
      for (const won of [true, false]) {
        const way = giftWay(g, won);
        expect(way.play === true || way.scene === "duel" || (way.scene === "workshop" && way.payload.tab === g.kind && way.payload.item === g.id), `${g.kind}:${g.id}`).toBe(true);
      }
    }
  });

  it("closes with its cross and with Back of the phone, and the road is still there", () => {
    const o = open(SAVES.mid);
    ticketOf(o, "thing:moon");
    tapTicket(o, "ticket:close");
    later(MOTION.fadeMs + 1);
    expect(o.texts()).not.toContain("PUT IT ON");
    ticketOf(o, "thing:moon");
    expect(o.s.onBack()).toBe(true);
    later(MOTION.fadeMs + 1);
    o.texts();
    expect(o.s.onBack()).toBe(false);
    expect(o.went).toEqual([]);
  });

  it("keeps the touch rules", () => {
    const o = open(SAVES.mid);
    ticketOf(o, "thing:mill");
    const keys = o.s.dlg.controls.filter((c) => c.id.startsWith("ticket:")).map((c) => [c.id, c.touch]);
    expect(keys).toHaveLength(2);
    checkTargets(keys);
    const { ticket } = buildRoadLayout();
    for (const [, r] of keys) {
      expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(HIT.touch);
      expect(r.x >= ticket.x && r.y >= ticket.y && r.x + r.width <= ticket.x + ticket.width && r.y + r.height <= ticket.y + ticket.height).toBe(true);
    }
    expect(gap(keys[0][1], keys[1][1])).toBeGreaterThanOrEqual(HIT.touchGap);
  });
});

describe("the bar, the tabs and the keys", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("opens on the tab it is asked for; the tabs slide between the two, and BACK leads Home", () => {
    expect(open(SAVES.mid).s.tab).toBe("road");
    vi.unstubAllGlobals();
    expect(open(SAVES.mid, { tab: "today" }).s.tab).toBe("today");
    vi.unstubAllGlobals();
    const o = open(SAVES.mid);
    expect(o.texts()).toEqual(expect.arrayContaining(["HOME", "STAR ROAD", "TODAY", "27", "240"]));
    o.tap("tab:today");
    expect(o.texts()).toContain("PLAY DAILY");
    o.tap("tab:road");
    expect(o.pages.map((p) => p.dir)).toEqual([1, -1]);
    o.tap("back");
    expect(o.travels.map((t) => [t.name, t.kind])).toEqual([["menu", "close"]]);
  });

  it.each([["copied", "COPIED"], ["failed", "NOT SENT"], ["closed", "SHARE"], ["shared", "SHARE"]])("SHARE of the daily that was %s says %s, then SHARE again", (result, word) => {
    const today = dayKey();
    const { s, texts } = open({ ...SAVES.mid, daily: daily(today) }, { tab: "today" });
    expect(texts()).toContain("SHARE");
    s.markShared("share", result);
    expect(texts().filter((w) => ["SHARE", "COPIED", "NOT SENT"].includes(w))).toEqual([word]);
    later(MOTION.holdMs + 1);
    expect(texts().filter((w) => ["SHARE", "COPIED", "NOT SENT"].includes(w))).toEqual(["SHARE"]);
  });

  it("PLAY starts the next level, as on Home, in an iris round the hero", () => {
    const o = open(SAVES.mid);
    o.texts();
    o.tap("play");
    expect([o.went[0][0], o.travels[0].kind]).toEqual(["versus", "iris"]);
    expect(loadProgress().playMode).toBe("levels");
    expect(o.travels[0].origin.x).toBeGreaterThan(300);
    expect(o.travels[0].origin.x).toBeLessThan(600);
  });

  it("PLAY says what a win gives while stars open something, then which level it starts, and that the tutorial comes again", () => {
    const win = `A WIN GIVES ${STARS.win} STARS`;
    for (const [save, word] of [[SAVES.first, win], [SAVES.mid, win], [SAVES.rich, "LEVEL 38"], [{ ...SAVES.mid, tutorialDone: false }, "THE TUTORIAL AGAIN"], [{ ...SAVES.rich, tutorialDone: false }, "THE TUTORIAL AGAIN"]]) {
      const said = open(save).texts();
      expect([win, `LEVEL ${nextLevel({ ...createProgress(), ...save })}`, "THE TUTORIAL AGAIN"].filter((t) => said.includes(t))).toEqual([word]);
      vi.unstubAllGlobals();
    }
  });

  it.each(SIZES)("keeps the touch rules at %ix%i on both tabs, wherever the road stands", (width, height) => {
    for (const tab of ["road", "today"]) {
      for (const save of Object.values(SAVES)) {
        const { s, texts } = open(save, { tab }, { width, height });
        texts();
        for (let x = 0; x <= CAMERA_MAX; x += tab === "road" ? 61 : CAMERA_MAX) {
          s.at = x;
          s.placeStops();
          const all = s.controls.map((c) => [c.id, c.touch]);
          checkTargets(all);
          for (const [i, [id, r]] of all.entries()) {
            expect(Math.min(r.width, r.height), id).toBeGreaterThanOrEqual(HIT.touch);
            expect(r.x, id).toBeGreaterThanOrEqual(GRID.left);
            expect(r.x + r.width, id).toBeLessThanOrEqual(GRID.right + 0.01);
            expect(r.y + r.height, id).toBeLessThanOrEqual(GRID.bottom);
            for (const [other, q] of all.slice(i + 1)) expect(gap(r, q), `${id} and ${other}`).toBeGreaterThanOrEqual(HIT.touchGap);
          }
        }
        vi.unstubAllGlobals();
      }
    }
  });

  it("a gift sits on the screen whole: over the words at the foot and under the bar", () => {
    const b = buildRoadLayout();
    for (const stop of STOPS) {
      for (const next of [true, false]) {
        const r = stopRect(stop, next);
        expect(r.y).toBeGreaterThanOrEqual(GRID.bandBottom + HIT.touchGap);
        expect(r.y + r.height).toBeLessThanOrEqual(b.goal.y - HIT.touchGap);
        const { y, r: round } = bubbleAt(stop, next);
        expect(y + round).toBeLessThan(roadY(stop.x));
      }
    }
  });
});

describe("walking the road", () => {
  afterEach(() => vi.unstubAllGlobals());
  const finger = (o, from, to, ms = 60) => {
    o.s.handlePointerDown(o.point(from, 200), o.game);
    for (let i = 1; i <= 4; i += 1) {
      later(ms / 4);
      o.s.handlePointerMove(o.point(from + ((to - from) * i) / 4, 200), o.game);
    }
  };

  it("follows the finger, runs on after it and comes to rest", () => {
    const o = open(SAVES.mid);
    o.texts();
    const from = o.s.at;
    finger(o, 700, 400);
    const held = o.s.at;
    expect(held).toBeGreaterThan(from + 200);
    o.s.handlePointerUp(o.point(400, 200), o.game);
    later(100);
    o.texts();
    expect(o.s.at).toBeGreaterThan(held);
    later(3000);
    o.texts();
    const rest = o.s.at;
    expect(o.s.glide).toBeNull();
    later(500);
    o.texts();
    expect(o.s.at).toBe(rest);
    expect(o.clicks).toEqual([]); // a swipe is no tap
    expect(o.s.activeDialog()).toBeFalsy();
  });

  it("gives way a little past its ends and comes back to them", () => {
    for (const [save, dx, end] of [[SAVES.first, 600, 0], [SAVES.rich, -600, CAMERA_MAX]]) {
      const o = open(save);
      o.texts();
      finger(o, dx > 0 ? 100 : 800, dx > 0 ? 100 + dx : 800 + dx, 400);
      const over = Math.abs(o.s.at - end);
      expect(over).toBeGreaterThan(10);
      expect(over).toBeLessThan(64);
      o.s.handlePointerUp(o.point(450, 200), o.game);
      later(3000);
      o.texts();
      expect(o.s.at).toBe(end);
      vi.unstubAllGlobals();
    }
  });

  it("follows a second finger while the first one only rests, and the first one taps nothing then", () => {
    const o = open(SAVES.mid);
    o.texts();
    const c = o.s.controls.find((k) => k.id === "stop:thing:mill").touch;
    const thumb = { ...o.point(c.x + 40, c.y + 40), id: 7 };
    o.s.handlePointerDown(thumb, o.game);
    const from = o.s.at;
    finger(o, 700, 500);
    expect(o.s.at).toBeGreaterThan(from + 100);
    o.s.handlePointerUp(thumb, o.game);
    o.s.handlePointerUp(o.point(500, 200), o.game);
    expect([Boolean(o.s.pending), Boolean(o.s.dlg)]).toEqual([false, false]);
  });

  it("follows the first finger also when another one lands beside it", () => {
    const o = open(SAVES.mid);
    o.texts();
    const from = o.s.at;
    o.s.handlePointerDown(o.point(700, 200), o.game);
    o.s.handlePointerDown({ ...o.point(300, 200), id: 7 }, o.game);
    later(30);
    o.s.handlePointerMove(o.point(680, 200), o.game);
    o.s.handlePointerMove(o.point(500, 200), o.game);
    expect(o.s.at).toBe(from + 180);
  });

  it("stands still behind an open ticket, also under a thumb that rested on it before", () => {
    const o = open(SAVES.mid);
    o.texts();
    o.s.handlePointerDown({ ...o.point(440, 290), id: 7 }, o.game);
    o.tap("stop:thing:mill");
    const from = o.s.at;
    expect(Boolean(o.s.activeDialog())).toBe(true);
    o.s.handlePointerMove({ ...o.point(400, 290), id: 7 }, o.game);
    o.s.handlePointerMove({ ...o.point(240, 290), id: 7 }, o.game);
    expect(o.s.at).toBe(from);
  });

  it("the second tap of a double tap opens no gift", () => {
    const o = open(SAVES.mid);
    o.texts();
    const c = o.s.controls.find((k) => k.id === "stop:thing:mill").touch;
    o.s.handlePointerDown({ ...o.point(c.x + 40, c.y + 40), echo: true }, o.game);
    o.s.handlePointerUp(o.point(c.x + 40, c.y + 40), o.game);
    expect([Boolean(o.s.pending), Boolean(o.s.dlg)]).toEqual([false, false]);
  });

  it("a finger that hardly moves is a tap on the gift", () => {
    const o = open(SAVES.mid);
    o.texts();
    const c = o.s.controls.find((k) => k.id === "stop:thing:mill").touch;
    const p = o.point(c.x + 40, c.y + 40);
    o.s.handlePointerDown(p, o.game);
    o.s.handlePointerMove({ ...p, x: p.x + 5 }, o.game);
    o.s.handlePointerUp({ ...p, x: p.x + 5 }, o.game);
    if (o.s.pending) o.s.firePending(o.game);
    expect(o.s.dlg.ticket.stop.id).toBe("mill");
  });

  it("a tap on a gift cut by the edge of the screen brings it to the middle, and the next tap opens it", () => {
    const o = open(SAVES.mid);
    o.texts();
    const mint = STOPS.find((g) => g.id === "mint");
    o.s.at = mint.x - 40; // half of it stands left of the touch area
    o.s.placeStops();
    expect(o.s.byId.has("stop:palette:mint")).toBe(false);
    const p = o.point(50, mint.y - 60);
    o.s.handlePointerDown(p, o.game);
    o.s.handlePointerUp(p, o.game);
    expect(o.s.dlg).toBeFalsy();
    later(3000);
    o.texts();
    expect(o.s.at).toBeCloseTo(cameraFor(mint.x));
    o.tap("stop:palette:mint");
    expect(o.s.dlg.ticket.stop.id).toBe("mint");
  });

  it("the line at the foot leads back to the hero and then into the ticket of the next gift", () => {
    const o = open(SAVES.mid);
    o.texts();
    o.s.at = 0;
    o.s.placeStops();
    o.tap("goal");
    later(3000);
    o.texts();
    expect(o.s.at).toBeCloseTo(cameraFor(standX(27)));
    o.tap("goal");
    expect(o.s.dlg.ticket.stop.id).toBe("mill");
  });
});

describe("the lights of the road", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("come on once per visit, in no more than 600 ms, and a touch ends them", () => {
    expect(MOTION.roadLightsMs).toBeLessThanOrEqual(600);
    const o = open(SAVES.mid);
    o.texts();
    const now = performance.now();
    expect(o.s.lights(now).x).toBeLessThan(standX(27));
    expect(o.s.lights(now).ring).toBe(0);
    later(MOTION.roadLightsMs + 5);
    o.texts();
    expect(o.s.lights(performance.now())).toEqual({ x: standX(27), ring: 1, hop: 1 });
    vi.unstubAllGlobals();
    const touched = open(SAVES.mid);
    touched.texts();
    touched.s.handlePointerDown(touched.point(20, 300), touched.game);
    expect(touched.s.lights(performance.now()).ring).toBe(1);
  });

  it("wait until the place stands", () => {
    const o = open(SAVES.mid);
    o.game.travelling = true;
    o.texts();
    later(2000);
    expect(o.s.lights(performance.now()).ring).toBe(0);
    o.game.travelling = false;
    o.texts();
    expect(o.s.lightsMs).not.toBeNull();
  });

  it("nothing is replayed for who comes by the stars of the page a ticket led to, and the road stands as it was left", () => {
    const o = open(SAVES.mid);
    ticketOf(o, "map:spire");
    const left = o.s.at;
    tapTicket(o, "ticket:go");
    o.s.onExit();
    o.s.onEnter(o.game, { from: "duel", payload: { tab: "road" } });
    expect(o.s.at).toBe(left);
    expect(o.s.lights(performance.now()).ring).toBe(1);
    o.s.onExit();
    o.s.onEnter(o.game, { from: "menu", payload: undefined }); // a new visit
    expect(o.s.at).toBeCloseTo(cameraFor(standX(27)));
    expect(o.s.lightsOn).toBe(false);
  });

  it("REDUCE FLASHING shows the end states at once: the lights, the glide, nothing that breathes", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const o = open({ ...SAVES.mid });
    o.s.reduceFlashing = true;
    o.s.setUp(undefined);
    expect(o.s.lights(performance.now())).toEqual({ x: standX(27), ring: 1, hop: 1 });
    o.s.at = 0;
    o.s.runTo(500);
    expect([o.s.at, o.s.glide]).toEqual([500, null]);
    o.texts();
    expect(o.s.ms).toBe(0);
  });
});

describe("TODAY", () => {
  afterEach(() => vi.unstubAllGlobals());
  const day = dayKey();
  const d = dailyFor(day);

  it("before the first duel: the Daily is shut and says so, and the key plays a level", () => {
    const o = open(SAVES.first, { tab: "today" });
    const said = o.texts();
    expect(said).toEqual(expect.arrayContaining(["OPENS AFTER 1 MATCH", "PLAY", `DAILY DUEL #${d.number}`]));
    expect(said).not.toContain("PLAY DAILY");
    o.tap("play");
    expect(o.went[0][0]).toBe("versus");
    expect(o.went[0][1]?.daily).toBeFalsy();
  });

  it("the key that plays a level says which one, or that it is the tutorial again, before the first duel and after the Daily", () => {
    for (const save of [{}, { ...SAVES.mid, daily: daily(day) }, { ...SAVES.mid, daily: daily(day, { won: false }) }]) {
      const o = open({ ...save, tutorialDone: true }, { tab: "today" });
      const level = nextLevel(loadProgress());
      expect(o.texts()).toEqual(expect.arrayContaining(["PLAY", `LEVEL ${level}`]));
      o.tap("play");
      expect([o.went, loadProgress().playMode]).toEqual([[["versus", { level }]], "levels"]);
      vi.unstubAllGlobals();
      const again = open({ levels: "2", ...save, tutorialDone: false }, { tab: "today" }); // REPLAY TUTORIAL
      expect(again.texts()).toEqual(expect.arrayContaining(["PLAY", "THE TUTORIAL AGAIN"]));
      vi.unstubAllGlobals();
    }
  });

  it("to play: its map, its rival, and PLAY DAILY starts it as Home did", () => {
    const o = open(SAVES.mid, { tab: "today" });
    expect(o.texts()).toEqual(expect.arrayContaining([`MAP · ${itemName("map", d.map)}`, "PLAY DAILY", "A WIN GIVES 8", "40"]));
    expect(o.texts().some((t) => t.startsWith(`VS ${itemName("hero", d.botHero)}`))).toBe(true);
    o.tap("daily");
    expect(o.went).toEqual([["versus", { daily: true }]]);
    expect(o.travels[0].kind).toBe("iris");
  });

  // What a 3-1 win of the Daily itself adds to a save (recordMatch): the goals of the day are done before.
  const dailyWin = (save) => {
    const ids = goalsFor(day);
    const counts = Object.fromEntries(ids.map((id) => [id, GOALS[id].target]));
    const p = normalizeProgress({ ...createProgress(), ...save, medals: [...MEDAL_IDS], goals: { day, ids, counts, done: ids } }); // every medal: only the Daily pays
    const { state } = recordMatch(p, { won: true, playerScore: 3, botScore: 1, rounds: [true, false, true, true], botHero: d.botHero, daily: true }, day);
    return { coins: state.coins - p.coins, stars: state.stars - p.stars };
  };

  it("promises what a won Daily pays: its stars and coins, and the coins alone when the road is done and stars open nothing", () => {
    expect([dailyWin(SAVES.mid), dailyWin(SAVES.rich).coins]).toEqual([{ stars: 8, coins: COINS.dailyWin }, COINS.dailyWin]);
    const said = open(SAVES.rich, { tab: "today" }).texts();
    expect(said).toEqual(expect.arrayContaining(["PLAY DAILY", `A WIN GIVES ${COINS.dailyWin} COINS`]));
    expect(said).not.toContain("A WIN GIVES 8");
  });

  it("asks for the picture behind the rival without the marks and hands of a clock, which would stick out of its head and the words", () => {
    for (const map of ["spire", "warehouse", "tower"]) {
      const asked = vi.spyOn(menus, "mapPicture").mockReturnValue(null);
      const o = open(SAVES.mid, { tab: "today" });
      o.s.daily = { ...o.s.daily, map };
      placeCache.clear();
      o.s.parts.clear();
      o.texts();
      expect(asked.mock.calls.map((c) => [c[0], c[4]])).toEqual([[map, { dial: false }]]);
      asked.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it("says its two rules before it is played, and they are true", () => {
    const rules = ["ONE TRY A DAY", "UPGRADES ARE OFF"];
    const said = open(SAVES.mid, { tab: "today" }).texts();
    expect(said).toEqual(expect.arrayContaining(rules));
    vi.unstubAllGlobals();
    for (const save of [SAVES.first, { ...SAVES.mid, daily: daily(day) }]) { // shut or played: nothing to warn about
      const other = open(save, { tab: "today" }).texts();
      expect(other.filter((t) => rules.includes(t))).toEqual([]);
      vi.unstubAllGlobals();
    }
    const duel = { won: true, playerScore: 3, botScore: 0, rounds: [true, true, true], botHero: d.botHero, daily: true };
    const once = recordMatch({ ...createProgress(), ...SAVES.mid }, duel, day);
    expect([once.summary.dailyCounted, recordMatch(once.state, duel, day).summary.dailyCounted]).toEqual([true, false]);
    const full = { ...createProgress(), upgrades: { dot: { power: 3, charge: 3, hearts: 1, speed: 3 } } };
    expect(kitOf(full, "dot", { steps: NO_STEPS })).toEqual(kitOf(createProgress(), "dot")); // the superpower is there, as it is at the start
    expect(kitOf(full, "dot")).not.toEqual(kitOf(createProgress(), "dot"));
  });

  // The letters are at most this wide, in parts of their size, with their spacing (measured in the game: 0.84 for the widest word).
  const WIDE = { [TYPE.d1]: 0.92, [TYPE.t1]: 0.92, [TYPE.t2]: 0.92 };
  it("no word of the Daily reaches its rival, for every twist, rival and rank", () => {
    const { rival } = buildRoadLayout();
    const said = [];
    for (const played of [false, true]) {
      for (const hero of DAILY_HEROES) {
        const def = getHeroDef(hero);
        const unit = rivalHeight(def) / STILL_BOX.h;
        const reach = Math.max(...menuPoints(def.member, 60, (t) => t % 10 === 0).map(([x]) => x)) * unit;
        expect(reach).toBeGreaterThan(40);
        for (const twist of Object.keys(DAILY_TWISTS)) {
          const o = open({ ...SAVES.mid, daily: played ? daily(day) : undefined }, { tab: "today" });
          o.s.daily = { ...o.s.daily, twist, botHero: hero, rank: BOT_RANKS.indexOf("RANGER") };
          const label = o.s.kitLabel;
          o.s.kitLabel = function log(ctx, text, x, y, more = {}) {
            if (more.kind === "daily" && y < o.s.box.dailyKey.y) said.push({ text, end: x + String(text).length * (more.size ?? TYPE.t2) * WIDE[more.size ?? TYPE.t2], free: rival.x - reach });
            return label.call(this, ctx, text, x, y, more);
          };
          o.texts();
          vi.unstubAllGlobals();
        }
      }
    }
    for (const { label } of Object.values(DAILY_TWISTS)) for (const word of twistWords(label)) expect(said.some((w) => w.text === word)).toBe(true);
    for (const w of said) expect(w.end, w.text).toBeLessThan(w.free);
  });

  it.each([["WON 3\u20131", {}, COLORS.accent], ["LOST 1\u20133", { won: false, score: [1, 3], rounds: [false, true, false, false] }, COLORS.text]])("played: %s, SHARE, PLAY, new tomorrow", (text, more, color) => {
    const o = open({ ...SAVES.mid, daily: daily(day, more) }, { tab: "today" });
    const said = o.words();
    expect(said.find((w) => w.text === text)?.color).toBe(color);
    expect(said.map((w) => w.text)).toEqual(expect.arrayContaining(["SHARE", "PLAY", "NEW TOMORROW"]));
    expect(o.s.controls.some((c) => c.id === "daily")).toBe(false);
    const { box } = o.s;
    const key = (id) => o.s.controls.find((c) => c.id === id);
    const [main, side] = more.won === false ? ["play", "share"] : ["share", "play"]; // as on its Result
    expect([key(main).kind, key(main).touch, key(side).kind, key(side).touch]).toEqual(["primary", box.dailyKey, undefined, box.dailySide]);
    expect([key("play").haptic, key("share").haptic]).toEqual(["medium", "none"]);
    checkTargets(o.s.controls.map((c) => [c.id, c.touch]));
    expect(gap(key(main).touch, key(side).touch)).toBeGreaterThanOrEqual(HIT.touchGap);
    expect(gap(key(side).touch, box.goals)).toBeGreaterThanOrEqual(HIT.touchGap);
  });

  it("the goals are the three of the day with the counts of the save", () => {
    const ids = goalsFor(day);
    const counts = { [ids[0]]: GOALS[ids[0]].target, [ids[1]]: GOALS[ids[1]].target - 1, [ids[2]]: 0 };
    const o = open({ ...SAVES.mid, goals: { day, ids, counts, done: [ids[0]] } }, { tab: "today" });
    const said = o.texts();
    expect(said).toEqual(expect.arrayContaining(ids.map((id) => GOALS[id].label)));
    expect(said).toEqual(expect.arrayContaining(["DONE", `${GOALS[ids[1]].target - 1} OF ${GOALS[ids[1]].target}`, `0 OF ${GOALS[ids[2]].target}`, "+2"]));
    expect(o.s.goalsNow.map((g) => g.fraction)).toEqual([1, (GOALS[ids[1]].target - 1) / GOALS[ids[1]].target, 0]);
  });

  it("all goals done: it says so, with the stars they gave, in one line that has room for both", () => {
    const ids = goalsFor(day);
    const counts = Object.fromEntries(ids.map((id) => [id, GOALS[id].target]));
    const o = open({ ...SAVES.mid, goals: { day, ids, counts, done: ids } }, { tab: "today" });
    expect(o.texts()).toEqual(expect.arrayContaining(["ALL GOALS DONE", `+${STARS.goal * 3}`]));
    const words = "ALL GOALS DONE".length * TYPE.t1 * WIDE[TYPE.t1] + "+6".length * TYPE.t2 * WIDE[TYPE.t2] + 6 + 12; // the star between them
    expect(words).toBeLessThan(o.s.box.goals.width - 32 - 16);
  });

  it("with the road done the goals promise no stars, which open nothing then: they count, as RECORDS does", () => {
    const ids = goalsFor(day);
    const rich = { ...SAVES.rich, goalsDone: 38 };
    const said = open(rich, { tab: "today" }).texts();
    expect(said).toEqual(expect.arrayContaining(["GOALS", "38 DONE SO FAR"]));
    vi.unstubAllGlobals();
    const counts = Object.fromEntries(ids.map((id) => [id, GOALS[id].target]));
    const done = open({ ...rich, goals: { day, ids, counts, done: ids } }, { tab: "today" }).texts();
    expect(done).toContain("ALL GOALS DONE");
    for (const t of [...said, ...done]) expect(t).not.toMatch(/^\+|EACH/);
    const words = ("GOALS".length * TYPE.t1 + "9999 DONE SO FAR".length * TYPE.t2) * WIDE[TYPE.t2];
    expect(words).toBeLessThan(300 - 32 - 16);
  });

  it("looks at the date about once a minute, not under a finger or an open ticket: after midnight the new day stands there", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(new Date(2026, 11, 20, 23, 58, 30));
      const before = dayKey();
      const o = open({ ...SAVES.mid, daily: daily(before) }, { tab: "today" });
      expect(o.texts()).toContain("NEW TOMORROW");
      vi.setSystemTime(new Date(2026, 11, 21, 0, 0, 5));
      later(30000);
      expect(o.texts()).toContain("NEW TOMORROW"); // not a look in every frame
      o.s.handlePointerDown(o.point(200, 200, 5), o.game); // on no key: it holds nothing
      later(31000);
      const key = o.s.byId.get("share").touch;
      o.s.handlePointerDown(o.point(key.x + 9, key.y + 9), o.game);
      expect(o.texts()).toContain("SHARE"); // it does not go away under the finger
      o.s.handlePointerCancel(o.point(key.x + 9, key.y + 9), o.game);
      const said = o.texts();
      const now = dailyFor(dayKey());
      expect(dayKey()).not.toBe(before);
      expect(said).toEqual(expect.arrayContaining(["PLAY DAILY", `DAILY DUEL #${now.number}`, ...goalsFor(dayKey()).map((id) => GOALS[id].label)]));
      expect(said).not.toContain("NEW TOMORROW");
      expect(loadProgress().goals.day).toBe(dayKey());
      // On the road the look waits for an open ticket.
      vi.setSystemTime(new Date(2026, 11, 22, 0, 0, 5));
      o.tap("tab:road");
      o.s.today = "2026-12-21";
      ticketOf(o, "thing:moon");
      later(61000);
      o.texts();
      expect([Boolean(o.s.activeDialog()), o.s.today]).toEqual([true, "2026-12-21"]);
      o.s.onBack();
      later(MOTION.fadeMs + 61000);
      o.texts();
      expect(o.s.today).toBe(dayKey());
    } finally {
      vi.useRealTimers();
    }
  });

  it("over midnight the key shows the new day first", () => {
    const o = open(SAVES.mid, { tab: "today" });
    o.s.today = "2026-01-01"; // the page was opened then
    o.tap("daily");
    expect(o.went).toEqual([]);
    expect(o.s.today).toBe(day);
  });
});

// A dot of light behind a word of the top bar reads as a part of a letter.
describe("the stars of the sky", () => {
  afterEach(() => vi.unstubAllGlobals());
  const dots = []; // { x, y, r } of every small round light, in design px
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({ globalAlpha: 1 }, { get: (o, k) => o[k] ?? (/Gradient$/.test(String(k)) ? () => gradient : k === "ellipse" || k === "arc" ? (x, y, r) => { if (r < 2) dots.push({ x, y, r }); } : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  const words = [FRAME.back, { x: FRAME.tabsX, y: 20, width: 250, height: 56 }, FRAME.stars, FRAME.coins, FRAME.tool];
  const behind = ({ x, y, r }) => y + r > 32 && y - r < 62 && words.some((w) => x + r > w.x && x - r < w.x + w.width);

  it.each(SIZES)("none is behind the words of the bar at %ix%i, on the road and on Home, and the sky keeps its others", (width, height) => {
    const { scale, offsetX, offsetY } = designBoxTransform(width, height);
    const v = { left: -offsetX / scale, right: (width - offsetX) / scale, top: -offsetY / scale, bottom: (height - offsetY) / scale };
    dots.length = 0;
    paintEvening(ctx, { ...v, width: v.right - v.left, height: v.bottom - v.top });
    expect(dots.length).toBeGreaterThan(120);
    expect(dots.filter(behind)).toEqual([]);
    vi.stubGlobal("document", { createElement: () => ({ getContext: () => ctx }) });
    dots.length = 0;
    menus.menuWorld.layers.clear();
    menus.menuWorld.draw(ctx, { width, height, transform: { scale, offsetX, offsetY }, map: "tower", now: 0, quiet: true });
    menus.menuWorld.layers.clear();
    expect(dots.length).toBeGreaterThan(50);
    expect(dots.filter(behind)).toEqual([]);
  });
});

describe("what the road keeps", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("gives its sprites back when a match starts, and keeps one card of the goals", () => {
    const o = open(SAVES.mid, { tab: "today" });
    o.texts();
    expect(o.s.parts.size).toBeGreaterThan(0);
    const card = (fraction) => goalsCard(o.s.parts, 1, 300, 296, [{ id: "play3", fraction, done: false }]);
    expect(card(0.5)).toBe(card(0.5));
    card(0.7);
    expect([...o.s.parts.keys()].filter((k) => k.startsWith("goals:"))).toHaveLength(1);
    menusEnd();
    expect(o.s.parts.size).toBe(0);
  });

  it("the lit road ends in a fade: its strips lie side by side and get weaker", () => {
    vi.stubGlobal("document", { createElement: () => ({ getContext: () => new Proxy({}, { get: (_o, k) => (/Gradient$/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}) }) }) });
    placeCache.clear();
    for (const litTo of [standX(27), 460, 455, 470]) { // also over the seam of two tiles (x 460)
      const strips = [];
      let alpha = 1;
      const ctx = {
        get globalAlpha() { return alpha; }, set globalAlpha(v) { alpha = v; }, save() {}, restore() { alpha = 1; },
        getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
        drawImage: (_i, ...n) => { if (n.length === 8) strips.push({ x: n[4], end: n[4] + n[6], alpha }); },
      };
      drawRoad(ctx, { dpr: 1, scale: 1, camera: 0, litTo, left: 0, right: 891 });
      strips.forEach((s, i) => {
        if (!i) return;
        expect(s.x).toBeCloseTo(strips[i - 1].end);
        expect(s.alpha).toBeLessThanOrEqual(strips[i - 1].alpha);
      });
      expect(strips[0].alpha).toBe(1);
      expect(strips.at(-1).alpha).toBeLessThan(0.1);
      expect(Math.abs(strips.at(-1).end - litTo - 12)).toBeLessThanOrEqual(1);
    }
    placeCache.clear();
  });
});

describe("the way back to the road", () => {
  afterEach(() => vi.unstubAllGlobals());

  // The road with an event bus that works, scrolled to the gift at 145 stars, whose ticket led to its place.
  function led() {
    const o = open(SAVES.mid);
    const bus = new EventBus();
    o.game.eventBus = bus;
    ticketOf(o, "thing:moon");
    o.s.at = 1200;
    tapTicket(o, "ticket:go");
    expect(o.went[0][0]).toBe("workshop");
    const move = (from, to) => { bus.emit("scene:switch", { from, to }); if (to === "road") o.s.onEnter(o.game, { from }); };
    return { ...o, move };
  }

  it("finds the road where it was when the player comes straight back", () => {
    const { s, move } = led();
    move("road", "workshop");
    move("workshop", "road");
    expect(s.at).toBe(1200);
  });

  it("opens at the hero again when the player went on somewhere else first", () => {
    const { s, move } = led();
    move("road", "workshop");
    move("workshop", "menu");
    move("menu", "workshop");
    move("workshop", "road");
    expect(s.at).toBeCloseTo(cameraFor(standX(27)), 0);
  });
});

describe("the road made ahead", () => {
  it("makes the tiles round the hero first, no lit tile past it and no dark one that never shows", () => {
    const litTo = standX(130);
    const t = tilesFor(2, 1);
    const all = tilesAhead(2, 1, cameraFor(litTo), litTo);
    expect(all.map((e) => e.far)).toEqual([...all.map((e) => e.far)].sort((a, b) => a - b));
    expect(all.filter((e) => e.far === 0).length).toBeGreaterThanOrEqual(4);
    expect(new Set(all.map((e) => e.key)).size).toBe(all.length);
    expect(all.length).toBeLessThan(t.count * 2);
    const last = Number(all.filter((e) => e.key.includes(":lit:")).map((e) => e.key.match(/:(\d+)@/)[1]).sort((a, b) => a - b).at(-1));
    expect(-60 + last * t.step).toBeLessThan(litTo);
  });

  it("a tile further on never pushes another place out of the cache", () => {
    const all = tilesAhead(2, 1, 0, 0);
    const far = all.at(-1);
    expect(far.far).toBeGreaterThan(0);
    const was = placeCache.bytes;
    placeCache.bytes = placeCache.limit;
    expect(far.build()).toBeNull();
    placeCache.bytes = was;
  });
});
