import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/edition.js", () => ({ LIGHTS_OUT: true }));

import { MEMORY_RULES, islandMap, levelFor } from "../src/config/levels.js";
import { getHeroDef } from "../src/scenes/versus/versusHeroLayer.js";
import { loadMesh } from "../src/hero/dots/load.js";
import { getMap } from "../src/tower/towerMaps.js";
import { EMPTY_INPUT, createTowerWorld } from "../src/tower/towerWorld.js";
import { STORY_MAP_LEVELS, storyMapId, storyRecipe } from "../src/worlds/chapters.js";
import { distance, faultsOf } from "../src/worlds/check.js";
import { LOOKS } from "../src/worlds/look/index.js";
import { LIPS, lipOf } from "../src/worlds/stage.js";

// T-499: a map of its own for every level (Razvan, 2026-12-29: "41 and 42 are the same? All lvl in a chapter look alike?").
const chapter = (c) => Array.from({ length: 10 }, (_, at) => c * 10 + at + 1);
const BUILT = STORY_MAP_LEVELS.filter((n) => n <= 100);

describe("a map for every level", () => {
  it("never shows the same map twice in a chapter, and hardly ever in the story", () => {
    for (let c = 1; c < 10; c += 1) expect(new Set(chapter(c).map((n) => levelFor(n).map)).size, `chapter ${c + 1}`).toBe(10);
    for (let n = 1; n < 110; n += 1) if (n !== 1) expect(levelFor(n).map, `levels ${n - 1} and ${n}`).not.toBe(levelFor(n - 1).map);
  });

  it("keeps the world of the chapter, with ten shapes and another trick than the level before", () => {
    for (let c = 1; c < 10; c += 1) {
      const recipes = chapter(c).map(storyMapId).filter(Boolean).map(storyRecipe);
      expect(new Set(recipes.map((r) => r.shape)).size, `shapes of chapter ${c + 1}`).toBe(recipes.length);
      if (c !== 7) expect(new Set(recipes.map((r) => r.world)).size, `worlds of chapter ${c + 1}`).toBe(1); // 8 is a piece of every world
      recipes.slice(1).forEach((r, i) => { if (r.n === recipes[i].n + 1) expect(r.rules, `level ${r.n}`).not.toEqual(recipes[i].rules); });
    }
  });

  it("never names two maps alike, with a name that fits its card", () => {
    const names = STORY_MAP_LEVELS.map((n) => storyRecipe(`s${n}`).name);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(name.length, name).toBeLessThanOrEqual(15);
  });

  it("builds maps without a fault, clearly unlike the one before", () => {
    for (const n of STORY_MAP_LEVELS) {
      const map = getMap(`s${n}`);
      expect(faultsOf(map), `level ${n}`).toEqual([]);
      expect(LOOKS[map.look], `level ${n}`).toBeTruthy();
      if (STORY_MAP_LEVELS.includes(n - 1)) expect(distance(getMap(`s${n - 1}`), map), `levels ${n - 1} and ${n}`).toBeGreaterThan(0.2);
    }
  }, 120000);

  it("gives the maps of a chapter ten colours of light, never the orange of the ends", () => {
    expect(new Set(LIPS).size).toBe(10);
    expect(new Set(chapter(4).map((n) => lipOf(`s${n}`))).size).toBe(10);
    expect(lipOf("w10")).toBe(LIPS[0]); // a map of before keeps its light
  });

  it("never has one goal twice in a row", () => {
    for (let n = 2; n <= 100; n += 1) { const goal = levelFor(n).goal; if (goal) expect(goal, `level ${n}`).not.toBe(levelFor(n - 1).goal); }
  });

  it("leaves a link of before the level it was made for", () => {
    for (const n of BUILT) expect(levelFor(n, MEMORY_RULES).map, `level ${n}`).not.toBe(storyMapId(n));
    const then = Array.from({ length: 110 }, (_, i) => { const { links: _links, creatures: _creatures, ...level } = levelFor(i + 1, MEMORY_RULES); return level; });
    expect(createHash("sha1").update(JSON.stringify(then)).digest("hex")).toBe("1f13899ca86587c6359909c7801436f79038c282");
    expect(islandMap(4)).toBe("w10"); // the picture of the island is its known map
  });
});

describe("a rival that copies the player", () => {
  const stub = () => ({ domElement: {}, info: { render: { calls: 0, triangles: 0 }, programs: [] }, compile() {}, render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, forceContextLoss() {} });
  beforeAll(async () => {
    vi.stubGlobal("fetch", async (url) => {
      const file = readFileSync(new URL(`../src/hero/dots/baked/${String(url).split("/").at(-1)}`, import.meta.url));
      return { ok: true, arrayBuffer: async () => file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) };
    });
    await Promise.all(["things", "arms", "dot1", "gulpdark"].map((id) => loadMesh(id, "small")));
  });
  afterAll(() => vi.unstubAllGlobals());

  it("does not jump off its ladder when the player hops", () => {
    const level = levelFor(91), DT = 1 / 60;
    const world = createTowerWorld([getHeroDef("dot"), getHeroDef("dot")], () => {}, { map: level.map, level, makeRenderer: stub, random: () => 0.5, haunt: level.foes.map((f) => ({ shadow: Boolean(f.shadow), trick: f.trick ?? null })) });
    world.resize(844, 390, 1);
    world.resetRound(0);
    const [ladder] = world.map.ladders.filter((l) => l.y1 - l.y0 > 6);
    const { p1, p2 } = world;
    const drops = [];
    Object.assign(p2, { x: ladder.x, y: ladder.y0 + 1, vx: 0, vy: 0, climbing: ladder });
    for (let i = 0; i < 90 && p2.y < ladder.y1 - 0.5; i += 1) {
      Object.assign(p1, { hp: 5, x: ladder.x + 12 }); // far enough for no shot
      Object.assign(p2.bot, { climbDir: 1, aiming: false, burst: false });
      world.step(DT, { ...EMPTY_INPUT, jumpEdge: i % 20 === 0 }, true);
      if (!p2.climbing) drops.push(p2.y);
    }
    expect(drops).toEqual([]);
    expect(p2.y).toBeGreaterThan(ladder.y0 + 3); // and it did climb
    world.dispose();
  });
});
