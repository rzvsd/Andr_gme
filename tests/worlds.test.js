import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { WORLDS_IN_LADDER, levelFor } from "../src/config/levels.js";
import { FAMILY } from "../src/hero/dots/family/index.js";
import { loadMesh } from "../src/hero/dots/load.js";
import { spreadBars } from "../src/scenes/versus/matchHud.js";
import { getHeroDef } from "../src/scenes/versus/versusHeroLayer.js";
import { createShake } from "../src/tower/matchFx.js";
import { getMap } from "../src/tower/towerMaps.js";
import { EMPTY_INPUT, createTowerWorld } from "../src/tower/towerWorld.js";
import { seededRandom } from "../src/utils/seeded.js";
import { distance, faultsOf } from "../src/worlds/check.js";
import { LOOKS } from "../src/worlds/look/index.js";
import { FIRST, FITS, recipeOf, worldNumber } from "../src/worlds/plan.js";
import { RULES } from "../src/worlds/rules.js";
import { SHAPES } from "../src/worlds/shapes.js";
import { hourOf } from "../src/worlds/stage.js";

const IDS = FIRST.map((_, i) => `w${i + 1}`);
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

beforeAll(async () => {
  vi.stubGlobal("fetch", async (url) => {
    const file = readFileSync(new URL(`../src/hero/dots/baked/${String(url).split("/").at(-1)}`, import.meta.url));
    return { ok: true, arrayBuffer: async () => file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) };
  });
  await Promise.all([...FAMILY.map((m) => m.id), "things", "arms"].map((id) => loadMesh(id, "small")));
  vi.unstubAllGlobals();
});

const stubRenderer = () => ({ domElement: {}, info: { render: { calls: 0, triangles: 0 }, programs: [] }, compile() {}, render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, forceContextLoss() {} });
function play(map, options = {}) {
  const events = [];
  const world = createTowerWorld([getHeroDef("dot"), getHeroDef("zip")], (kind, data) => events.push({ kind, ...data }), {
    map, botRank: 2, random: seededRandom(7), makeRenderer: stubRenderer, ...options,
  });
  world.resize(844, 390, 1);
  world.resetRound(0);
  return { world, events };
}

describe("the plan of a thousand maps", () => {
  const all = range(1, 1000).map(recipeOf);

  it("has only parts that exist, and a name for each map", () => {
    for (const r of all) {
      expect(LOOKS[r.world] && SHAPES[r.shape] && r.rules.every((rule) => RULES[rule]), r.name).toBeTruthy();
      expect(FITS[r.rules[0]]).toContain(r.shape);
      expect(r.name).toMatch(/^[A-Z]+( [A-Z]+){1,2}$/);
    }
  });

  it("never gives a map the world, the shape or a rule of the map before it", () => {
    all.slice(1).forEach((r, i) => {
      const last = all[i];
      expect(r.world === last.world || r.shape === last.shape || r.rules.some((x) => last.rules.includes(x)), `${i + 2} ${r.name}`).toBe(false);
    });
  });

  it("brings the same kind of map back after ninety maps at the earliest", () => {
    const seen = new Map();
    for (const r of all) {
      const kind = [r.world, r.shape, ...r.rules].join();
      if (seen.has(kind)) expect(r.n - seen.get(kind), r.name).toBeGreaterThan(90);
      seen.set(kind, r.n);
    }
    expect(seen.size).toBeGreaterThan(400);
  });

  it("has every world and every rule once in each set of ten", () => {
    for (let k = 0; k < 100; k += 1) {
      const set = all.slice(k * 10, k * 10 + 10);
      expect(new Set(set.map((r) => r.world)).size).toBe(10);
      expect(new Set(set.map((r) => r.rules[0])).size).toBe(10);
    }
  });

  it("finds a number without the ones before it, always the same", () => {
    expect(recipeOf(777)).toEqual(all[776]);
    expect(["w1", "w999", "w0", "w10000", "m3", "w1x"].map(worldNumber)).toEqual([1, 999, 0, 0, 0, 0]);
  });
});

describe("the maps", () => {
  it.each(range(1, 30))("map w%i can be played", (n) => {
    const map = getMap(`w${n}`);
    expect(map.id).toBe(`w${n}`);
    expect(faultsOf(map)).toEqual([]);
    if (n > 1) expect(distance(getMap(`w${n - 1}`), map)).toBeGreaterThan(0.6);
  });

  it("counts a map as near to itself and to another seed of its kind", () => {
    const map = getMap("w3");
    expect(distance(map, map)).toBe(0);
    expect(distance(map, { ...map, half: map.half + 3 })).toBeLessThan(0.1);
  });

  it("sees what is wrong with a map", () => {
    const map = getMap("w6");
    expect(faultsOf({ ...map, doors: [] })).toContain("doors does not show");
    expect(faultsOf({ ...map, doors: map.doors.map((p, i) => (i ? p : { ...p, y: p.y + 2 })) })).toContain("a door hangs in the air");
    expect(faultsOf({ ...map, floors: map.floors.map((f, i) => (i ? f : { ...f, x0: f.x0 + 1 })) })).toContain("the halves differ");
    const [[a, b]] = map.spawns;
    expect(faultsOf({ ...map, spawns: [[a, { ...b, x: a.x + 4, y: a.y }]] })).toContain("the starts see each other");
  });

  it("are the islands after TOWER, ten levels each", () => {
    expect(IDS.length).toBe(WORLDS_IN_LADDER);
    expect(range(1, 10).map((k) => levelFor(k * 10 + 1).map)).toEqual(IDS);
  });

  it.each(IDS)("on %s a robot finds and hits a player who stands still", (id) => {
    const { world, events } = play(id);
    const hit = () => events.some((e) => e.kind === "hit" && e.team === 0);
    for (let i = 0; i < 60 * 60 && !hit(); i += 1) world.step(1 / 60, EMPTY_INPUT);
    expect(hit()).toBe(true);
    world.dispose();
  }, 20000);
});

describe("a robot in a fight", () => {
  it("does not stand like a post: it steps, and it runs off with an empty clip", () => {
    const { world } = play("tower");
    const [p1, p2] = world.fighters;
    const floor = getMap("tower").floors.find((f) => f.y === 0);
    Object.assign(p1, { x: floor.x0 + 8, y: 0, reveal: 99 });
    Object.assign(p2, { x: floor.x0 + 12, y: 0, facing: -1, shots: 0, refill: 3 });
    const xs = [];
    for (let i = 0; i < 60; i += 1) {
      Object.assign(p1, { x: floor.x0 + 8, y: 0, hp: 5, ko: 0, reveal: 99 });
      world.step(1 / 60, EMPTY_INPUT);
      xs.push(p2.x);
    }
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(1);
    world.dispose();
  });
});

describe("the toys of a map", () => {
  // From the right side a ray comes in at the left one, and it flies on from there: it does not cross the whole map at once.
  it("a ray through the joined sides meets a rival in the middle when it gets there, not before", () => {
    const { world } = play("w10");
    const [p1, p2] = world.fighters;
    const { half } = world.map;
    const hold = () => {
      Object.assign(p1, { x: half - 2, y: 0, vx: 0, vy: 0, facing: 1, hp: 5, ko: 0 });
      Object.assign(p2, { x: 0, y: 0, vx: 0, vy: 0, safe: 0, shots: 0, refill: 9 });
    };
    hold();
    Object.assign(p1, { weapon: "lance", uses: 3, shots: 3, cool: 0 });
    const before = p2.hp;
    let ticks = 0;
    world.step(1 / 60, { ...EMPTY_INPUT, shootEdge: true });
    while (p2.hp === before && ticks < 240) {
      hold();
      world.step(1 / 60, EMPTY_INPUT);
      ticks += 1;
    }
    expect(p2.hp).toBeLessThan(before);
    expect(ticks).toBeGreaterThan(((half - 1) / world.weapons.lance.speed) * 60);
    world.dispose();
  });

  it("lava throws a fighter out of a locker", () => {
    const { world } = play("w7");
    const [p1, p2] = world.fighters;
    const locker = world.lockers.find((l) => l.y === 0);
    Object.assign(p1, { x: locker.x, y: 0 });
    for (let i = 0; i < 20 && !p1.locker; i += 1) world.step(1 / 60, { ...EMPTY_INPUT, down: true });
    expect(p1.locker).toBeTruthy();
    const { calm, warn, rise } = world.map.lava;
    let out = false;
    for (let i = 0; i < (calm + warn + rise) * 60 && !out; i += 1) {
      Object.assign(p2, { x: 0, y: 15, vx: 0, vy: 0, shots: 0, refill: 9 });
      world.step(1 / 60, EMPTY_INPUT);
      out = !p1.locker;
    }
    expect(out).toBe(true);
    expect(p1.hot).toBeGreaterThan(0);
    expect(locker.occupant).toBe(null);
    world.dispose();
  });
});

describe("what a match shows", () => {
  it("turns the hour while one climbs an island, and the champion has his own", () => {
    expect(range(1, 10).map(hourOf)).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2, 3]);
    expect(hourOf(11)).toBe(0);
  });

  it("keeps the bar of the player over the player, and the others off it", () => {
    const bars = spreadBars([{ x: 100, y: 50 }, { x: 104, y: 52 }, { x: 98, y: 50 }]);
    expect(bars[0]).toEqual({ x: 100, y: 50 });
    const over = (a, b) => Math.abs(a.x - b.x) < 30 && Math.abs(a.y - b.y) < 8;
    expect(over(bars[0], bars[1]) || over(bars[0], bars[2]) || over(bars[1], bars[2])).toBe(false);
    expect(spreadBars([{ x: 0, y: 0 }, { x: 200, y: 0 }])).toEqual([{ x: 0, y: 0 }, { x: 200, y: 0 }]);
  });

  it("shakes the picture for a moment, and never for who asked for calm", () => {
    for (const calm of [false, true]) {
      const shake = createShake(calm);
      shake.add(1, 1, 0);
      shake.step(1 / 60);
      expect(Math.hypot(...shake.at(1)) > 0).toBe(!calm);
      for (let i = 0; i < 60; i += 1) shake.step(1 / 60);
      expect(Math.hypot(...shake.at(1))).toBeLessThan(0.001);
    }
  });
});
