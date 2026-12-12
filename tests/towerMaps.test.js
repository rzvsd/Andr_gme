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
