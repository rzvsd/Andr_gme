// The lessons of the ten owner reviews hold on every map, also on maps that are not in the ladder yet (T-469,
// harness/design/map-rules.md). The slow part, whole matches on every level, is scripts/check-lessons.mjs.
import { beforeAll, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { EMPTY_INPUT, createTowerWorld } from "../src/tower/towerWorld.js";
import { getHeroDef } from "../src/scenes/versus/versusHeroLayer.js";
import { FAMILY } from "../src/hero/dots/family/index.js";
import { loadMesh } from "../src/hero/dots/load.js";
import { easedLevel, levelFor } from "../src/config/levels.js";
import { armForWorld } from "../src/config/armoury.js";
import { seededRandom } from "../src/config/progress.js";
import { LANCE_LOAD } from "../src/tower/levelArms.js";

const stub = () => ({ domElement: {}, info: { render: { calls: 0, triangles: 0 }, programs: [] }, compile() {}, render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, forceContextLoss() {} });
beforeAll(async () => {
  vi.stubGlobal("fetch", async (url) => {
    const file = readFileSync(new URL(`../src/hero/dots/baked/${String(url).split("/").at(-1)}`, import.meta.url));
    return { ok: true, arrayBuffer: async () => file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) };
  });
  await Promise.all([...FAMILY.map((m) => m.id), "things", "arms"].map((id) => loadMesh(id, "small")));
  vi.unstubAllGlobals();
});
const make = (options, [w, h] = [844, 390]) => {
  const events = [];
  const world = createTowerWorld([getHeroDef("dot"), getHeroDef("zip")], (kind, data) => events.push({ kind, ...data }), { random: seededRandom(5), makeRenderer: stub, ...options });
  world.resize(w, h, 1);
  world.resetRound(0);
  return { world, events };
};
const LADDER = [...new Set(Array.from({ length: 160 }, (_, i) => levelFor(i + 1).map))];
const TO_COME = Array.from({ length: 30 }, (_, i) => `w${11 + i * 7}`);

describe("the hero is never behind the score, the minimap or the clock", () => {
  // The clock ends 90 px under the top of the 844x390 design; the hero is 1.9 units high, with its hearts above it.
  it.each([...LADDER, ...TO_COME])("on %s", (map) => {
    for (const size of [[844, 390], [740, 360]]) {
      const { world } = make({ map, level: easedLevel(31, 0) }, size);
      const { p1 } = world;
      const clock = 90 * (world.view.px / 19.89); // the HUD and the world have one scale (19.89 px a unit on 844x390)
      const tops = [...world.map.floors].sort((a, b) => b.y - a.y).slice(0, 4);
      let highest = Infinity;
      for (const floor of tops) {
        Object.assign(p1, { x: (floor.x0 + floor.x1) / 2, y: floor.y, vx: 0, vy: 0, onGround: true, climbing: null });
        for (let i = 0; i < 90; i += 1) {
          world.step(1 / 60, { ...EMPTY_INPUT, jumpEdge: i === 20, up: i > 30 && Boolean(world.map.swim) }, true);
          world.render(1);
          if (p1.ko <= 0 && i > 0) highest = Math.min(highest, world.toScreen(p1.x, p1.y + 2.4)[1]);
        }
      }
      world.dispose();
      expect(highest).toBeGreaterThanOrEqual(clock);
    }
  });
});

describe("no weapon wins by itself", () => {
  const shoot = { ...EMPTY_INPUT, shootEdge: true };
  const armed = (id) => {
    const { world } = make({ map: "tower", level: easedLevel(71, 0), arm: armForWorld({ id, level: 1 }) });
    Object.assign(world.p1, { x: -6, y: 0, facing: 1 });
    Object.assign(world.p2, { x: 8, y: 0, asleep: 99 });
    return world;
  };
  it("a LANCE loads before it flies", () => {
    const world = armed("lance");
    world.step(1 / 60, shoot, true);
    const hp = world.p2.hp;
    for (let t = 0; t < LANCE_LOAD - 0.05; t += 1 / 60) world.step(1 / 60, EMPTY_INPUT, true);
    expect(world.p2.hp).toBe(hp);
  });
  it("a FIREFLY follows a rival in the light, not one in the dark", () => {
    const up = (lit) => {
      const world = armed("firefly");
      world.setLit(lit);
      Object.assign(world.p2, { x: 3, y: 4, onGround: true, reveal: 0 });
      const hp = world.p2.hp;
      world.step(1 / 60, shoot, true);
      for (let i = 0; i < 150; i += 1) {
        Object.assign(world.p2, { x: 3, y: 4, vx: 0, vy: 0, asleep: 9 });
        world.step(1 / 60, EMPTY_INPUT, true);
      }
      return hp - world.p2.hp;
    };
    expect(up(true)).toBeGreaterThan(0);
    expect(up(false)).toBe(0);
  });
});

describe("the start and the climb", () => {
  it("the first robot fires two shots, every later one three", () => {
    expect(make({ map: "tower", level: easedLevel(1, 0) }).world.p2.maxShots).toBe(2);
    expect(make({ map: "w6", level: easedLevel(2, 0) }).world.p2.maxShots).toBe(3);
  });
  it("robots get sharper from island to island up to the cap", () => {
    const first = Array.from({ length: 11 }, (_, k) => levelFor(k * 10 + 1).rivals[0].power);
    for (let k = 1; k < first.length; k += 1) expect(first[k]).toBeGreaterThan(first[k - 1]);
    expect(first[10]).toBeGreaterThan(2); // level 101: a RANGER, not a ROOKIE
  });
  it("an aimed hit shortens the reload", () => {
    const { world, events } = make({ map: "tower", level: easedLevel(1, 0) });
    world.setLit(true);
    Object.assign(world.p1, { x: -6, y: 0, facing: 1 });
    Object.assign(world.p2, { x: -2, y: 0, asleep: 9 });
    world.step(1 / 60, { ...EMPTY_INPUT, shootEdge: true }, true);
    for (let i = 0; i < 20; i += 1) world.step(1 / 60, EMPTY_INPUT, true);
    expect(events.some((e) => e.kind === "quick")).toBe(true);
    expect(world.p1.refill).toBeLessThan(2.2);
  });
});

describe("the last part of the last fight", () => {
  it("takes five hits with any blaster, so Glim says each of his lines", () => {
    for (const damage of [1, 2, 6]) {
      const { world, events } = make({ map: "tower", level: easedLevel(1, 0), haunt: [{ trick: "hush" }], arm: { ...armForWorld({ id: "quiet", level: 1 }), id: "quiet", damage } });
      world.p1.score = 2;
      world.resetRound(2);
      const hush = world.p2;
      let hits = 0;
      for (let i = 0; i < 60 * 40 && hush.ko <= 0; i += 1) {
        Object.assign(world.p1, { x: -6, y: 0, vy: 0, facing: 1, hp: 5, safe: 9 });
        Object.assign(hush, { x: -2, y: 0, vx: 0, vy: 0, asleep: 9 });
        const hp = hush.hp;
        // It counts for one who moves, not for one who camps (T-469).
        world.step(1 / 60, { ...EMPTY_INPUT, moveX: i % 20 < 10 ? 1 : -1, shootEdge: i % 30 === 0 }, true);
        if (hush.hp < hp) hits += 1;
      }
      expect([damage, hits, events.filter((e) => e.kind === "aim").length]).toEqual([damage, 5, 4]);
    }
  });
});
