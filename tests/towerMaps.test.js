import { describe, expect, it } from "vitest";
import { MAP_IDS, getMap } from "../src/tower/towerMaps.js";

// Jump: speed 12.5 up, gravity 30, run 7 -> about 5.8 units of air run on one level.
const JUMP_GAP = 5.5;

const segAt = (map, x, y) => map.floors.find((f) => Math.abs(f.y - y) < 0.01 && x >= f.x0 - 0.01 && x <= f.x1 + 0.01);

function graph(map) {
  const edges = new Map(map.floors.map((f) => [f, new Set()]));
  for (const l of map.ladders) {
    const a = segAt(map, l.x, l.y0);
    const b = segAt(map, l.x, l.y1);
    if (a && b) {
      edges.get(a).add(b);
      edges.get(b).add(a);
    }
  }
  for (const f of map.floors) {
    for (const x of [f.x0 - 0.8, f.x1 + 0.8]) {
      if (Math.abs(x) >= map.half) continue;
      const below = map.floors.filter((g) => g.y < f.y && x >= g.x0 && x <= g.x1).sort((a, b) => b.y - a.y)[0];
      if (below) edges.get(f).add(below);
    }
    for (const g of map.floors) {
      if (g !== f && g.y === f.y && (Math.abs(g.x0 - f.x1) <= JUMP_GAP || Math.abs(f.x0 - g.x1) <= JUMP_GAP)) edges.get(f).add(g);
    }
  }
  return edges;
}

function reach(edges, start) {
  const seen = new Set([start]);
  const todo = [start];
  while (todo.length) for (const n of edges.get(todo.pop())) if (!seen.has(n)) (seen.add(n), todo.push(n));
  return seen;
}

describe.each(MAP_IDS)("map %s", (id) => {
  const map = getMap(id);

  it("reaches every floor from every floor", () => {
    const edges = graph(map);
    for (const f of map.floors) expect(reach(edges, f).size).toBe(map.floors.length);
  });

  it("puts every ladder end, spawn, pickup, locker, crate and lamp on a floor", () => {
    for (const l of map.ladders) {
      expect(segAt(map, l.x, l.y0), `ladder foot ${l.x},${l.y0}`).toBeTruthy();
      expect(segAt(map, l.x, l.y1), `ladder top ${l.x},${l.y1}`).toBeTruthy();
    }
    for (const pair of map.spawns) for (const s of pair) expect(segAt(map, s.x, s.y), `spawn ${s.x},${s.y}`).toBeTruthy();
    for (const kind of ["pickups", "lockers", "crates", "lamps"]) {
      for (const p of map[kind]) expect(segAt(map, p.x, p.y), `${kind} ${p.x},${p.y}`).toBeTruthy();
    }
  });

  it("is a mirror image, so both sides are fair", () => {
    const key = (f) => `${f.y}:${f.x0}:${f.x1}`;
    const keys = new Set(map.floors.map(key));
    for (const f of map.floors) expect(keys.has(key({ y: f.y, x0: -f.x1, x1: -f.x0 }))).toBe(true);
    for (const [a, b] of map.spawns) expect(b.x).toBe(-a.x);
  });

  it("keeps everything inside the walls and under the ceiling", () => {
    for (const f of map.floors) expect(Math.max(Math.abs(f.x0), Math.abs(f.x1))).toBeLessThanOrEqual(map.half);
    for (const l of map.lamps) expect(l.y + map.floorGap).toBeLessThanOrEqual(map.top + 0.01);
  });

  it("keeps crates off ladders so climbers are never stuck", () => {
    for (const c of map.crates) {
      for (const l of map.ladders) {
        if (Math.abs(l.y0 - c.y) < 0.01) expect(Math.abs(l.x - c.x), `crate ${c.x} ladder ${l.x}`).toBeGreaterThan(1.2);
      }
    }
  });
});

import { createRecorder, frameAt } from "../src/tower/towerReplay.js";

describe("replay recorder", () => {
  it("keeps only the last seconds and finds frames by time", () => {
    const rec = createRecorder(1);
    for (let i = 0; i < 300; i += 1) rec.push({ dt: 1 / 60, fighters: [[i]], shots: [] });
    const frames = rec.frames();
    expect(rec.duration()).toBeLessThanOrEqual(1.0001);
    expect(frames.length).toBeGreaterThan(55);
    expect(frames.at(-1).fighters[0][0]).toBe(299);
    expect(frameAt(frames, 0)).toBe(0);
    expect(frameAt(frames, 10)).toBe(frames.length - 1);
  });
});

import * as THREE from "three";
import { WEAPONS } from "../src/tower/towerData.js";
import { lampZoneHit } from "../src/tower/lamps.js";
import { PRIORITY, chooseSlot, createLightPool } from "../src/tower/lightPool.js";

describe("map weapons and pickups", () => {
  it("gives every pickup weapon a full row (the SNARE is placed, not fired)", () => {
    for (const id of MAP_IDS) {
      for (const p of getMap(id).pickups) {
        const w = WEAPONS[p.weapon];
        expect(w, `${id} pickup ${p.weapon}`).toBeDefined();
        expect(w.uses).toBeGreaterThan(0);
        if (p.weapon === "trap") continue;
        for (const key of ["speed", "range", "spread", "pellets", "revealMs"]) expect(Number.isFinite(w[key]), `${p.weapon}.${key}`).toBe(true);
        expect(w.pellets).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it("puts each map weapon on its own map as a mirrored pair", () => {
    for (const [id, weapon] of [["tower", "bouncer"], ["warehouse", "punch"], ["spire", "plumb"]]) {
      const xs = getMap(id).pickups.filter((p) => p.weapon === weapon).map((p) => p.x).sort((a, b) => a - b);
      expect(xs.length, `${id} ${weapon}`).toBe(2);
      expect(xs[0]).toBe(-xs[1]);
      expect(getMap(id).pickups.some((p) => p.weapon === "wide" && Math.abs(p.x) === Math.abs(xs[0]))).toBe(false);
    }
  });

  it("places one firework crate on the DEPOT centre line, on a floor and off ladders", () => {
    const map = getMap("warehouse");
    const fireworks = map.crates.filter((c) => c.kind === "firework");
    expect(fireworks).toEqual([{ x: 0, y: 0, level: 0, stack: 1, kind: "firework" }]);
    const [c] = fireworks;
    expect(segAt(map, c.x, c.y)).toBeTruthy();
    for (const l of map.ladders) if (Math.abs(l.y0 - c.y) < 0.01) expect(Math.abs(l.x - c.x)).toBeGreaterThan(1.2);
    for (const other of ["tower", "spire"]) expect(getMap(other).crates.some((k) => k.kind)).toBe(false);
  });
});

describe("lamp zone", () => {
  const lamp = { x: 10, y: 4.5 };
  const gap = 4.5;

  it("wakes on a level shot through the box", () => {
    expect(lampZoneHit(lamp, 8, 5.6, 8.4, 5.6, gap)).toBe(false);
    expect(lampZoneHit(lamp, 9.2, 5.6, 9.6, 5.6, gap)).toBe(true);
  });

  it("wakes on a vertical bolt from the floor below and not one beside it", () => {
    expect(lampZoneHit(lamp, 10.3, 3.8, 10.3, 4.3, gap)).toBe(false);
    expect(lampZoneHit(lamp, 10.3, 4.2, 10.3, 4.7, gap)).toBe(true);
    expect(lampZoneHit(lamp, 10.7, 3, 10.7, 6, gap)).toBe(false);
  });

  it("does not let a fast WHISPER step over the box", () => {
    // 36 units/s is 0.6 per step at 60 fps and more on a slow frame: both ends of the step lie outside the box.
    expect(lampZoneHit(lamp, 9.3, 5.6, 10.9, 5.6, gap)).toBe(true);
    expect(lampZoneHit(lamp, 8.5, 5.6, 11.5, 5.6, gap)).toBe(true);
  });

  it("ignores a shot on the wrong floor", () => {
    expect(lampZoneHit(lamp, 8, 5.6 + gap, 12, 5.6 + gap, gap)).toBe(false);
    expect(lampZoneHit(lamp, 8, 5.6 - gap, 12, 5.6 - gap, gap)).toBe(false);
    expect(lampZoneHit(lamp, 8, 7.5, 12, 7.5, gap)).toBe(false);
  });
});

describe("light pool", () => {
  const pointLights = (scene) => scene.children.filter((c) => c.isPointLight).length;

  it("keeps the scene light count after many claims and releases", () => {
    const scene = new THREE.Scene();
    const pool = createLightPool(THREE, scene, 4);
    expect(pointLights(scene)).toBe(4);
    const handles = [];
    for (let i = 0; i < 200; i += 1) {
      handles.push(pool.claim({ x: i, y: 0, intensity: 5, life: (i % 7) * 0.05, priority: 1 + (i % 4) }));
      if (i % 3 === 0) handles[i >> 1]?.release();
      pool.update(1 / 60);
      expect(pointLights(scene)).toBe(4);
      expect(pool.used()).toBeLessThanOrEqual(4);
    }
    pool.releaseAll();
    expect(pool.used()).toBe(0);
    expect(scene.children.every((c) => c.parent === scene && c.visible)).toBe(true);
    expect(scene.children.every((c) => c.intensity === 0)).toBe(true);
  });

  it("takes a free light first, then a lower priority, then the same priority with the least time left", () => {
    expect(chooseSlot([{ priority: 4, life: 1 }, null], 1)).toBe(1);
    expect(chooseSlot([{ priority: 3, life: 1 }, { priority: 1, life: 9 }, { priority: 2, life: 0.1 }], 3)).toBe(1);
    expect(chooseSlot([{ priority: 3, life: 2 }, { priority: 3, life: 0.5 }], 3)).toBe(1);
    expect(chooseSlot([{ priority: 4, life: 2 }, { priority: 3, life: 0.5 }], 2)).toBe(-1);
  });

  it("never lets a flash take a lamp or flare light, and a stolen handle goes dead", () => {
    const scene = new THREE.Scene();
    const pool = createLightPool(THREE, scene, 2);
    const lamp = pool.claim({ priority: PRIORITY.lamp, life: 4 });
    const flare = pool.claim({ priority: PRIORITY.flare, life: 4 });
    expect(pool.claim({ priority: PRIORITY.flash, life: 0.1 })).toBe(null);
    const second = pool.claim({ priority: PRIORITY.flare, life: 4 });
    expect(second).not.toBe(null);
    expect(lamp.alive).toBe(false);
    expect(flare.alive).toBe(true);
    lamp.release(); // a dead handle does nothing
    expect(pool.used()).toBe(2);
  });

  it("fades a light in the last part of its life and frees it at the end", () => {
    const scene = new THREE.Scene();
    const pool = createLightPool(THREE, scene, 1);
    const h = pool.claim({ intensity: 10, life: 2, fade: 1, priority: PRIORITY.lamp });
    const light = scene.children[0];
    pool.update(0.5);
    expect(light.intensity).toBeCloseTo(10);
    pool.update(1);
    expect(light.intensity).toBeCloseTo(5);
    pool.update(0.6);
    expect(light.intensity).toBe(0);
    expect(h.alive).toBe(false);
  });
});
