import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Game } from "../src/core/Game.js";
import { TowerScene, fighterDefs } from "../src/scenes/TowerScene.js";
import { MAP_IDS, getMap } from "../src/tower/towerMaps.js";
import { ARMS, COLUMN, bounce, boltEnd, pierce, verticalHit } from "../src/tower/mapArms.js";
import { SURPRISES, WIND_UP, advanceSurprise, filterSoundFor, hudFor, readyState, replayOf, startSurprise, surpriseZones, zoneHit } from "../src/tower/mapEvents.js";
import { CLOCK_RINGS, HONK_HITS, bellRung, chairTarget, forkliftHit, isPlayerShot, secretZones, zoneTouched } from "../src/tower/eggs.js";
import { createTowerWorld } from "../src/tower/towerWorld.js";
import * as MOVE from "../src/tower/movement.js";
import { seededRandom } from "../src/config/progress.js";
import { getHeroDef, heroLookId } from "../src/scenes/versus/versusHeroLayer.js";
import { FAMILY } from "../src/hero/dots/family/index.js";
import { loadMesh } from "../src/hero/dots/load.js";
import { THINGS } from "../src/hero/dots/things.js";
import { EMPTY_WORLD, addThing, sizeThing } from "../src/hero/dots/world.js";
import { readFileSync } from "node:fs";
import { EV, createRigState, rigStateOf } from "../src/hero/lantern/rigState.js";
import { RULES } from "../src/hero/lantern/rules.js";

// Scenes read the save: an empty one, so a test without one logs nothing.
beforeEach(() => {
  if (!globalThis.localStorage) vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
});

// The baked meshes, from the disk in place of the network.
beforeAll(async () => {
  vi.stubGlobal("fetch", async (url) => {
    const file = readFileSync(new URL(`../src/hero/dots/baked/${String(url).split("/").at(-1)}`, import.meta.url));
    return { ok: true, arrayBuffer: async () => file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) };
  });
  await Promise.all([...FAMILY.map((m) => m.id), "things", "arms"].map((id) => loadMesh(id, "small")));
  vi.unstubAllGlobals();
});

// The two heroes of the seeded runs. Every fighter is a hero of the Dot family since T-340.
const DUO = [getHeroDef("dot"), getHeroDef("zip")];

// The widest same-level gap a run jump crosses, from the movement numbers (DDC 5): the air run plus the edge help at
// both ends.
const JUMP_APEX = MOVE.JUMP ** 2 / (2 * MOVE.RISE_GRAVITY);
const AIR_SECONDS = MOVE.JUMP / MOVE.RISE_GRAVITY + Math.sqrt((2 * JUMP_APEX) / MOVE.FALL_GRAVITY);
const JUMP_REACH = MOVE.RUN * AIR_SECONDS + 2 * MOVE.EDGE_HELP;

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
      if (g !== f && g.y === f.y && (Math.abs(g.x0 - f.x1) <= JUMP_REACH || Math.abs(f.x0 - g.x1) <= JUMP_REACH)) edges.get(f).add(g);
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

// The three hand-made maps, and some of the made ones (mapMaker.js): the same rules.
describe.each([...MAP_IDS, "m3", "m4", "m5", "m57", "m300", "m2321", "m9999"])("map %s", (id) => {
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

import { ROW, SHOTS_MAX, SHOT_SIZE, addShot, createRecorder, readRow, writeRow } from "../src/tower/towerReplay.js";

describe("replay recorder", () => {
  const DT = 1 / 60;
  const fill = (rec, from, to) => {
    for (let i = from; i < to; i += 1) rec.push(DT).fighters[0][ROW.x] = i;
  };

  it("keeps only the last seconds, oldest frame first", () => {
    const rec = createRecorder(1);
    fill(rec, 0, 300);
    const xs = rec.frames().map((f) => f.fighters[0][ROW.x]);
    expect(rec.duration()).toBeLessThanOrEqual(1.0001);
    expect(xs.length).toBeGreaterThan(55);
    expect(xs.at(-1)).toBe(299);
    expect(xs).toEqual(xs.map((_, i) => xs[0] + i));
    rec.clear();
    expect([rec.frames().length, rec.duration()]).toEqual([0, 0]);
    fill(rec, 0, 3);
    expect(rec.frames().map((f) => f.fighters[0][ROW.x])).toEqual([0, 1, 2]);
  });

  it("push makes nothing: every frame and buffer comes from the first ones", () => {
    const rec = createRecorder(1);
    const parts = (frame) => [frame, ...frame.fighters, frame.shots];
    const made = new Set();
    for (let i = 0; i < 100; i += 1) for (const part of parts(rec.push(DT))) made.add(part);
    const size = made.size;
    for (let i = 0; i < 1000; i += 1) {
      const frame = rec.push(DT);
      for (let n = 0; n < i % 5; n += 1) addShot(frame, n, 0, 0xffffff, 1, 1);
      for (const part of parts(frame)) made.add(part);
    }
    expect(made.size).toBe(size);
    // Steps shorter than a tick: the oldest frames go, the ring does not grow.
    for (let i = 0; i < 1000; i += 1) for (const part of parts(rec.push(0.001))) made.add(part);
    expect(made.size).toBe(size);
    expect(rec.frames().length).toBeLessThanOrEqual(size / 4);
    expect(rec.duration()).toBeCloseTo(rec.frames().length * 0.001, 6);
  });

  it("a used frame starts with no shots, and a full one takes no more", () => {
    const rec = createRecorder(1);
    for (let i = 0; i < 200; i += 1) {
      const frame = rec.push(DT);
      expect(frame.shotCount).toBe(0);
      for (let n = 0; n < SHOTS_MAX + 3; n += 1) addShot(frame, n, 2, 0xabcdef, 2.5, 0.5, 70 + n);
      expect(frame.shotCount).toBe(SHOTS_MAX);
      expect([...frame.shots.subarray(SHOT_SIZE, 2 * SHOT_SIZE)]).toEqual([1, 2, 0xabcdef, 2.5, 0.5, 71]);
    }
  });

  it("a row gives the motion back all that it reads", () => {
    const f = {
      x: 1.5, y: 2.5, vx: -7, vy: 3.25, onGround: false, climbing: {}, facing: -1, ko: 0.5, locker: null,
      reveal: 0.25, team: 1, hitDir: -1, ev: EV.shot | EV.hit | EV.ko | EV.respawn,
    };
    const row = new Float32Array(Object.keys(ROW).length);
    writeRow(row, f, 0.75);
    expect(row[ROW.tilt]).toBe(0.75);
    expect(readRow(row, { ...createRigState(), team: 1 })).toEqual(rigStateOf(f, createRigState()));
    writeRow(row, { ...f, climbing: null, onGround: true, locker: {}, ko: 0, reveal: -3, hitDir: 0, ev: 0 }, 0);
    expect(readRow(row, createRigState())).toMatchObject({ climbing: false, onGround: true, locker: true, ko: false, reveal: 0, hitDir: 0, ev: 0 });
  });
});

import * as THREE from "three";
import { FIGHTER, WEAPONS } from "../src/tower/towerData.js";
import { COLORS } from "../src/theme/tokens.js";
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

describe("map weapon rules", () => {
  const crate = (id, x, y = 0, stack = 1) => ({ id, kind: "crate", x0: x - 0.55, x1: x + 0.55, y0: y, y1: y + stack * 1.1, meshes: [] });
  const fighter = (team, x, y = 0, weapon = "base") => ({ team, x, y, weapon, facing: 1 });
  // A small copy of ctx and of the towerWorld.js bullet loop (DD 5 order: move, ARMS.step, the lamp, surprise and
  // secret hooks unless the rule is "stop", fighter hit, default tests).
  function makeCtx(mapId, crates = []) {
    const log = { sparks: [], events: [], sounds: [], bullets: [], frames: 0, hooks: 0 };
    const ctx = {
      map: getMap(mapId), crates, log, now: 0,
      clock: () => ctx.now,
      spark: (x, y) => log.sparks.push({ x, y }),
      onEvent: (kind, data) => log.events.push({ kind, ...data }),
      sound: (x, y, kind) => log.sounds.push({ x, y, kind }),
      spawnBullet: (f, vx, vy, x, y) => {
        const b = { owner: f, weapon: f.weapon, x, y, vx, vy, range: WEAPONS[f.weapon].range, gone: 0,
          mesh: { scale: { set() {} }, position: { x } } };
        log.bullets.push(b);
        return b;
      },
    };
    return ctx;
  }
  function fly(ctx, b, fighters, dt = 1 / 60) {
    for (let i = 0; i < 2000; i += 1) {
      const x0 = b.x, y0 = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.gone += Math.hypot(b.vx, b.vy) * dt;
      ctx.log.frames += 1;
      const arm = ARMS[b.weapon];
      const rule = arm.step?.(ctx, b, dt, x0, y0);
      if (rule !== "stop") ctx.log.hooks += 1;
      if (rule === "stop") return { end: "stop", b };
      const target = fighters.find((g) => g !== b.owner && (arm.hits ? arm.hits(b, g) : Math.abs(b.x - g.x) < 0.55 && b.y > g.y && b.y < g.y + 1.9));
      if (target) return { end: "hit", target, b };
      if (rule === "keep") continue;
      const blocked = ctx.crates.some((c) => b.x > c.x0 && b.x < c.x1 && b.y > c.y0 && b.y < c.y1);
      if (blocked) return { end: "crate", b };
      if (b.gone > b.range || Math.abs(b.x) > ctx.map.half || b.y < -1 || b.y > ctx.map.top + 1) return { end: "range", b };
    }
    throw new Error("bullet never ended");
  }

  it("gives each map weapon its own fire and the DD bot hints", () => {
    expect(Object.keys(ARMS).sort()).toEqual(["bouncer", "plumb", "punch"]);
    for (const arm of Object.values(ARMS)) {
      expect(typeof arm.fire).toBe("function");
      expect(typeof arm.step).toBe("function");
    }
    expect(ARMS.bouncer.bot).toEqual({ mode: "aim", maxRange: 34, minRank: 0 });
    expect(ARMS.punch.bot).toEqual({ mode: "aim", maxRange: 20, minRank: 0 });
    expect(ARMS.plumb.bot).toEqual({ mode: "vertical", maxRange: 12.5, minRank: 2 });
  });

  it("bounces a BOUNCER shot once: vx flips and it is pushed out of the crate", () => {
    const c = crate(0, 10);
    const b = { x: 9.6, y: 0.8, vx: 24, vy: 0, bounces: 1 };
    expect(bounce(b, 9.2, 22, [c])).toEqual({ x: c.x0, y: 0.8 });
    expect(b.x).toBe(c.x0);
    expect(b.vx).toBe(-24);
    // Pushed out: the default crate test (strict) no longer sees it inside.
    expect(b.x > c.x0 && b.x < c.x1).toBe(false);
    // Only one bounce: the next crate or wall stops it the default way.
    b.x = 9.6;
    b.vx = 24;
    expect(bounce(b, 9.2, 22, [c])).toBe(null);
  });

  it("bounces a BOUNCER shot off the outer wall to the wall line", () => {
    const b = { x: 22.3, y: 5.3, vx: 24, vy: 0, bounces: 1 };
    bounce(b, 21.9, 22, []);
    expect(b.x).toBe(22);
    expect(b.vx).toBe(-24);
    const left = { x: -22.2, y: 5.3, vx: -24, vy: 0, bounces: 1 };
    bounce(left, -21.8, 22, []);
    expect(left.x).toBe(-22);
    expect(left.vx).toBe(24);
  });

  it("never hits the owner with a BOUNCER shot that comes back, then hits the rival behind", () => {
    const ctx = makeCtx("tower", [crate(0, 10, 0, 2)]);
    const owner = fighter(0, 7, 0, "bouncer");
    const rival = fighter(1, 3);
    expect(ARMS.bouncer.fire(ctx, owner, WEAPONS.bouncer, { x: 7.6, y: 1.2 })).toBe(true);
    const [b] = ctx.log.bullets;
    const out = fly(ctx, b, [owner, rival]);
    expect(out.end).toBe("hit");
    expect(out.target).toBe(rival);
    expect(ctx.log.events.filter((e) => e.kind === "bounce")).toHaveLength(1);
    expect(ctx.log.sparks).toHaveLength(1);
    // The owner's box test is false even when the shot sits in the middle of the owner.
    expect(ARMS.bouncer.hits({ ...b, x: owner.x, y: 1 }, owner)).toBe(false);
    expect(ARMS.bouncer.hits({ ...b, x: rival.x, y: 1 }, rival)).toBe(true);
  });

  it("lets a PUNCH shot pass one crate stack, counted per crate, and stop at the next", () => {
    const a = crate(0, 10, 0, 2);
    const next = crate(1, 14);
    const ctx = makeCtx("warehouse", [a, next]);
    const f = fighter(0, 7, 0, "punch");
    ARMS.punch.fire(ctx, f, WEAPONS.punch, { x: 7.6, y: 0.8 });
    const [b] = ctx.log.bullets;
    const out = fly(ctx, b, [f]);
    // The default crate test ends it inside the next stack, so the lamp and surprise hooks ran on every frame,
    // the last one too (a bullet in the DEPOT firework crate starts it).
    expect(out.end).toBe("crate");
    expect(ctx.log.hooks).toBe(ctx.log.frames);
    expect(b.x).toBeGreaterThan(next.x0);
    expect(b.x).toBeLessThan(next.x1);
    expect([...b.pierced]).toEqual([0]);
    expect(ctx.log.events.filter((e) => e.kind === "pierce")).toEqual([expect.objectContaining({ crate: 0 })]);
    expect(ctx.log.sounds).toHaveLength(1);
  });

  it("keeps a PUNCH shot going for every frame inside the pierced crate", () => {
    const a = crate(3, 10);
    const b = { x: 9.6, y: 0.5, vx: 18, vy: 0, pierce: 1, pierced: new Set() };
    expect(pierce(b, 9.3, [a]).rule).toBe("keep");
    for (const x of [9.9, 10.2, 10.5]) {
      const x0 = b.x;
      b.x = x;
      expect(pierce(b, x0, [a])).toEqual({ rule: "keep", crates: [] });
    }
    b.x = 11;
    expect(pierce(b, 10.7, [a]).rule).toBe(undefined);
  });

  it("ends a PUNCH crate shake at the round reset: base x and the old callback come back", () => {
    let calls = 0;
    const old = () => { calls += 1; };
    const mesh = { position: { x: 10 }, userData: {}, onBeforeRender: old };
    const a = { ...crate(5, 10), meshes: [mesh] };
    const ctx = makeCtx("warehouse", [a]);
    ctx.now = 20;
    ARMS.punch.fire(ctx, fighter(0, 7, 0, "punch"), WEAPONS.punch, { x: 9.6, y: 0.5 });
    const [b] = ctx.log.bullets;
    const x0 = b.x;
    b.x = 9.9;
    ARMS.punch.step(ctx, b, 1 / 60, x0);
    ctx.now = 20.05;
    mesh.onBeforeRender();
    expect(Math.abs(mesh.position.x - 10)).toBeLessThanOrEqual(0.06);
    // The KO and the replay, then resetRound puts the clock back to 0.
    ctx.now = 0;
    mesh.onBeforeRender();
    expect(mesh.position.x).toBe(10);
    expect(mesh.onBeforeRender).toBe(old);
    expect(mesh.userData.shake).toBe(undefined);
    expect(calls).toBe(2);
  });

  it("hits with a PLUMB bolt within 0.75 of its x and not at 1", () => {
    const owner = fighter(0, 0);
    const b = { owner, x: 0, y: 6, vx: 0, vy: 26 };
    const at = (x) => fighter(1, x, 4.5);
    expect(COLUMN).toBe(0.75);
    expect(verticalHit(b, at(0.7), 5.5)).toBe(true);
    expect(verticalHit(b, at(-0.75), 5.5)).toBe(true);
    expect(verticalHit(b, at(1), 5.5)).toBe(false);
    expect(verticalHit(b, at(-1), 5.5)).toBe(false);
    expect(verticalHit(b, owner, 5.5)).toBe(false);
    // A fast step that jumps over the whole body still hits: the test uses the path from y0.
    expect(verticalHit({ ...b, y: 7 }, at(0.2), 4)).toBe(true);
    expect(verticalHit({ ...b, y: 9 }, at(0.2), 7)).toBe(false);
  });

  it("fires two PLUMB bolts, up and down, that fly 12.5 along their path through floors and crates", () => {
    const ctx = makeCtx("spire", [crate(0, -16, 9)]);
    const f = fighter(0, -16.6, 13.5, "plumb");
    expect(ARMS.plumb.fire(ctx, f, WEAPONS.plumb, { x: -16, y: 14.7 })).toBe(true);
    const bolts = ctx.log.bullets;
    expect(bolts.map((b) => [b.vx, b.vy])).toEqual([[0, 26], [0, -26]]);
    for (const b of bolts) {
      const out = fly(ctx, b, [f]);
      expect(out.end).toBe("range");
      expect(b.gone).toBeGreaterThan(12.5);
      expect(b.gone).toBeLessThanOrEqual(12.5 + 26 / 60 + 1e-9);
      expect(Math.abs(b.y - 14.7)).toBeCloseTo(b.gone, 6);
    }
    const floorYs = new Set(ctx.map.floors.map((fl) => fl.y));
    expect(ctx.log.sparks.length).toBeGreaterThan(0);
    for (const s of ctx.log.sparks) expect(floorYs.has(s.y)).toBe(true);
  });

  it("ends a PLUMB bolt below the floor and above the top", () => {
    const top = getMap("spire").top;
    expect(boltEnd({ gone: 3, range: 12.5, y: -1.1 }, top)).toBe(true);
    expect(boltEnd({ gone: 3, range: 12.5, y: top + 1.1 }, top)).toBe(true);
    expect(boltEnd({ gone: 3, range: 12.5, y: 4 }, top)).toBe(false);
    expect(boltEnd({ gone: 12.6, range: 12.5, y: 4 }, top)).toBe(true);
  });

  it("hits a fighter on the floor below with the down bolt, not the owner", () => {
    const ctx = makeCtx("spire");
    const f = fighter(0, -16.6, 27, "plumb");
    const below = fighter(1, -15.5, 22.5);
    ARMS.plumb.fire(ctx, f, WEAPONS.plumb, { x: -16, y: 28.2 });
    const [up, down] = ctx.log.bullets;
    expect(fly(ctx, down, [f, below])).toMatchObject({ end: "hit", target: below });
    expect(fly(ctx, up, [f, below]).end).not.toBe("hit");
  });

  it("hits a fighter at point-blank range once per PLUMB shot, not with both bolts", () => {
    const ctx = makeCtx("spire");
    const f = fighter(0, -16.6, 27, "plumb");
    const near = fighter(1, -15.4, 27);
    ARMS.plumb.fire(ctx, f, WEAPONS.plumb, { x: -16, y: 28.2 });
    const [up, down] = ctx.log.bullets;
    expect(fly(ctx, up, [f, near])).toMatchObject({ end: "hit", target: near });
    expect(fly(ctx, down, [f, near]).end).not.toBe("hit");
  });
});

describe("map surprises", () => {
  const on = (id) => advanceSurprise(startSurprise(readyState(), 0, SURPRISES[id]), WIND_UP + 0.01, SURPRISES[id]);

  it("every map has a trigger on the centre line (mirror-fair)", () => {
    for (const id of MAP_IDS) {
      const zones = surpriseZones(getMap(id));
      expect(zones.length).toBeGreaterThan(0);
      for (const z of zones) expect(z.x0).toBeCloseTo(-z.x1, 6);
    }
  });

  it("trigger boxes sit where the direction doc puts them", () => {
    const tower = getMap("tower");
    const tz = surpriseZones(tower);
    const y = 2 * tower.floorGap + 1;
    expect(zoneHit(tz, -2, y, 2, y)).toBe(true);
    expect(zoneHit(tz, -2, y + tower.floorGap, 2, y + tower.floorGap)).toBe(false);
    const depot = surpriseZones(getMap("warehouse"));
    expect(depot).toHaveLength(1);
    expect(depot[0].y0).toBe(0);
    expect(depot[0].y1).toBeCloseTo(1.1, 6);
    const spire = getMap("spire");
    const sz = surpriseZones(spire);
    expect(sz).toHaveLength(2);
    expect(sz[0].y0).toBe(spire.floorGap);
    expect(sz[1].y0).toBe((spire.levels - 1) * spire.floorGap);
  });

  it("wind-up, effect, cooldown, ready; no restart while busy", () => {
    const def = SURPRISES.spire;
    const wind = startSurprise(readyState(), 0, def);
    expect(wind).toMatchObject({ phase: "wind", t: WIND_UP, team: 0 });
    expect(startSurprise(wind, 1, def)).toBe(wind);
    const lit = advanceSurprise(wind, WIND_UP + 0.01, def);
    expect(lit.phase).toBe("on");
    const cool = advanceSurprise(lit, def.on, def);
    expect(cool.phase).toBe("cool");
    const ready = advanceSurprise(cool, def.cool, def);
    expect(ready.phase).toBe("ready");
    expect(replayOf(ready)).toBeNull();
    expect(replayOf(lit)).toMatchObject({ phase: "on" });
  });

  it("the HUD line says who started it, short and plain", () => {
    for (const id of MAP_IDS) {
      for (const team of [0, 1]) {
        const { line } = hudFor(id, startSurprise(readyState(), team, SURPRISES[id]));
        expect(line.startsWith(team === 0 ? "YOU " : "ROBOT ")).toBe(true);
        expect(line).toBe(line.toUpperCase());
        expect(line.length).toBeLessThanOrEqual(22);
        expect(line).not.toMatch(/[!\u2014]/);
      }
    }
  });

  it("wet floor makes steps loud only on its level; the bell drops every other sound", () => {
    const gap = getMap("tower").floorGap;
    const wet = filterSoundFor("tower", on("tower"), { kind: "step", y: 2 * gap, loud: false }, gap);
    expect(wet.loud).toBe(true);
    const dry = { kind: "step", y: 3 * gap, loud: false };
    expect(filterSoundFor("tower", on("tower"), dry, gap)).toBe(dry);
    expect(filterSoundFor("spire", on("spire"), { kind: "shot" }, gap)).toBeNull();
    const bell = { kind: "bell" };
    expect(filterSoundFor("spire", on("spire"), bell, gap)).toBe(bell);
    const shot = { kind: "shot" };
    expect(filterSoundFor("spire", startSurprise(readyState(), 0, SURPRISES.spire), shot, gap)).toBe(shot);
  });

  it("HUD data per map while on", () => {
    expect(hudFor("spire", { phase: "on", t: 2, team: 0, lineT: 0 }).bellT).toBe(2);
    expect(hudFor("tower", on("tower")).wetLevel).toBe(2);
    expect(hudFor("warehouse", on("warehouse"))).toMatchObject({ wetLevel: null, bellT: 0 });
  });
});

describe("map secrets", () => {
  it("secret boxes come in mirror pairs; the cuckoo sits on the centre line", () => {
    for (const id of ["tower", "warehouse"]) {
      const zones = secretZones(getMap(id));
      expect(zones).toHaveLength(4);
      for (const z of zones.filter((q) => q.side === -1)) {
        const twin = zones.find((q) => q.egg === z.egg && q.side === 1);
        expect(twin.x0).toBeCloseTo(-z.x1, 6);
        expect(twin.y0).toBe(z.y0);
      }
    }
    const [cuckoo] = secretZones(getMap("spire"));
    expect(cuckoo).toMatchObject({ egg: "spire.cuckoo", side: 0 });
    expect(cuckoo.x0).toBe(-cuckoo.x1);
  });

  it("a shot finds a box only on its own level, and a rolled chair moves its box", () => {
    const spire = getMap("spire");
    const [cuckoo] = secretZones(spire);
    const y6 = 6 * spire.floorGap + 1;
    expect(zoneTouched(cuckoo, -4, y6, 4, y6)).toBe(true);
    expect(zoneTouched(cuckoo, -4, y6 - spire.floorGap, 4, y6 - spire.floorGap)).toBe(false);
    const chair = secretZones(getMap("tower")).find((z) => z.egg === "tower.chair" && z.side === 1);
    expect(zoneTouched(chair, 29, 0.5, 31, 0.5)).toBe(true);
    expect(zoneTouched(chair, 29, 0.5, 31, 0.5, 3)).toBe(false);
  });

  it("the forklift honks on the third hit and counts again", () => {
    let c = 0;
    for (let i = 1; i < HONK_HITS; i += 1) {
      const r = forkliftHit(c);
      expect(r.honk).toBe(false);
      c = r.count;
    }
    expect(forkliftHit(c)).toEqual({ count: 0, honk: true });
  });

  it("the clock gives up on the second ring only", () => {
    let rings = 0;
    const gave = [];
    for (let i = 0; i < CLOCK_RINGS + 2; i += 1) {
      const r = bellRung(rings);
      rings = r.rings;
      gave.push(r.givesUp);
    }
    expect(gave.filter(Boolean)).toHaveLength(1);
    expect(gave[CLOCK_RINGS - 1]).toBe(true);
  });

  it("a hit chair rolls along the bullet and stays inside the walls", () => {
    const half = getMap("tower").half;
    expect(chairTarget(30, 1, half)).toBeLessThanOrEqual(half - 1);
    expect(chairTarget(10, 1, half)).toBe(13);
    expect(chairTarget(10, -1, half)).toBe(7);
    expect(chairTarget(-half + 1.5, -1, half)).toBe(-half + 1);
  });

  it("only the player's bullets count", () => {
    const player = {}, bot = {};
    expect(isPlayerShot({ owner: player }, player)).toBe(true);
    expect(isPlayerShot({ owner: bot }, player)).toBe(false);
    expect(isPlayerShot(null, player)).toBe(false);
  });
});

// A renderer with the calls the world makes and no WebGL, so a whole world runs in Node (T-67, DDC 8.1 item 1).
const stubRenderer = () => ({
  domElement: {},
  info: { render: { calls: 0, triangles: 0 }, programs: [] },
  compile() {},
  render() {},
  setPixelRatio() {},
  setSize() {},
  dispose() {},
  forceContextLoss() {},
});

// 10 s at 60 Hz: run, turn, walk, climb, drop, jump and shoot.
function scriptedInput(i) {
  const t = i / 60;
  return {
    moveX: t < 2 ? 1 : t < 3.5 ? -0.5 : t < 6 ? -1 : t < 7 ? 0 : 1,
    up: t >= 6 && t < 6.6,
    down: t >= 7 && t < 7.2,
    jumpEdge: i === 70 || i === 400,
    shootEdge: i % 45 === 0,
  };
}

// One seeded world: 5 s lit and 5 s dark, then the replay of the last seconds. Returns the state log per tick and
// the point light count per tick.
function runSeeded(mapId, seed) {
  const events = [];
  const world = createTowerWorld(DUO, (kind) => events.push(kind), {
    map: mapId, botRank: 3, makeRenderer: stubRenderer, random: seededRandom(seed),
  });
  world.resize(844, 390, 1);
  world.resetRound(0);
  const log = [];
  const lights = [world.info().pointLights];
  const row = () => world.fighters.flatMap((f) => [
    f.x, f.y, f.vx, f.vy, f.facing, f.hp, f.shots, f.weapon, f.ko, f.score, f.rig.root.visible,
    f.rig.root.position.x, f.rig.root.position.y, f.rig.root.rotation.z,
  ]);
  for (let i = 0; i < 600; i += 1) {
    world.setLit(i < 300);
    world.step(1 / 60, scriptedInput(i));
    log.push([...row(), world.events.length, events.length]);
    lights.push(world.info().pointLights);
  }
  world.startReplay(0, 0);
  for (let i = 0; i < 2000 && world.replayStep(1 / 60); i += 1) log.push(row());
  world.endReplay();
  lights.push(world.info().pointLights);
  world.dispose();
  return { log, lights, events };
}

describe.each(MAP_IDS)("seeded world on %s (stub renderer)", (id) => {
  const first = runSeeded(id, 7);

  it("gives the same state log twice for the same seed and input", () => {
    expect(first.events).toContain("shot");
    expect(runSeeded(id, 7).log).toEqual(first.log);
  });

  it("keeps the scene light count at 5 point lights (selfLight and a pool of 4)", () => {
    expect(new Set(first.lights)).toEqual(new Set([5]));
  });
});

// A scripted round that reaches what the free run does not: the player hides in the first locker, steps out, and
// shoots the bot (put at 1 hp, 2 units in front) to a knockout. Short enough (under 4 s) that the replay holds it all.
function runKoScript(mapId, seed, defs = DUO) {
  const events = [];
  const world = createTowerWorld(defs, (kind) => events.push(kind), {
    map: mapId, botRank: 3, makeRenderer: stubRenderer, random: seededRandom(seed),
  });
  world.resize(844, 390, 1);
  world.resetRound(0);
  const { p1, p2, lockers } = world;
  const idle = { moveX: 0, up: false, down: false, jumpEdge: false, shootEdge: false };
  // One object per fighter, so a new field never shifts what a check reads.
  const row = () => world.fighters.map((f) => ({
    x: f.x, y: f.y, vx: f.vx, vy: f.vy, facing: f.facing, hp: f.hp, ko: f.ko, inLocker: Boolean(f.locker),
    visible: f.rig.root.visible, rigX: f.rig.root.position.x, rigY: f.rig.root.position.y, moment: f.view.motion.act,
  }));
  const log = [];
  for (let i = 0; i < 150; i += 1) {
    let input = idle;
    if (i === 0) {
      Object.assign(p1, { x: lockers[0].x, y: lockers[0].y, vx: 0, vy: 0, onGround: true, climbing: null });
      input = { ...idle, down: true };
    } else if (i === 30) {
      input = { ...idle, moveX: 1 };
    } else if (i === 40) {
      Object.assign(p2, { x: p1.x + 2 * p1.facing, y: p1.y, vx: 0, vy: 0, onGround: true, climbing: null, locker: null, hp: 1 });
      input = { ...idle, shootEdge: true };
    }
    world.setLit(false);
    world.step(1 / 60, input);
    log.push(row());
  }
  const replay = [];
  // The rows the replay hands to the bot's view (ROW).
  const p2Rows = [];
  const apply = p2.view.applyReplayRow;
  p2.view.applyReplayRow = (r, dt, first) => {
    p2Rows.push(r);
    apply(r, dt, first);
  };
  world.startReplay(0, 0);
  for (let i = 0; i < 2000 && world.replayStep(1 / 60); i += 1) {
    replay.push(world.fighters.flatMap((f) => [f.rig.root.visible, f.view.motion.act]));
  }
  world.endReplay();
  world.dispose();
  return { log, replay, p2Rows, events };
}

describe.each(MAP_IDS)("seeded knockout and locker on %s (stub renderer)", (id) => {
  const first = runKoScript(id, 7);

  it("hides the player in a locker and knocks the bot out", () => {
    expect(first.events).toContain("locker");
    expect(first.events).toContain("ko");
    expect(first.log.some(([p1]) => p1.inLocker && !p1.visible)).toBe(true); // p1 in a locker, rig hidden
    expect(first.log.some(([, p2]) => p2.ko > 0)).toBe(true); // p2 ko ticks
    expect(first.log.some(([, p2]) => p2.ko > 0 && p2.moment === "out")).toBe(true); // the knocked-out hero plays its knockout
  });

  it("replays the locker and the knockout: hidden rig, and the bot plays its knockout again as its rows say (BUG-040)", () => {
    expect(first.replay.some((r) => r[0] === false)).toBe(true);
    expect(first.p2Rows.some((r) => r[ROW.ko])).toBe(true);
    expect(first.replay.some((r) => r[3] === "out")).toBe(true);
  });

  it("gives the same log and replay twice", () => {
    const again = runKoScript(id, 7);
    expect(again.log).toEqual(first.log);
    expect(again.replay).toEqual(first.replay);
  });
});

describe("seeded world options", () => {
  it("drives the bot from options.random: another seed gives another log", () => {
    // Two seeds can give the same shortest walk, so it compares a few.
    const logs = [7, 8, 9, 10, 11].map((seed) => JSON.stringify(runSeeded("tower", seed).log));
    expect(new Set(logs).size).toBeGreaterThan(1);
  });
});

// Shared muzzle (T-69, DDC 8.1 item 2): every bullet, base or map weapon, starts x 0.75 in front of the feet and
// 1.15 above them, whatever the rig's hand does. A world whose stub renderer keeps the scene (warmUp compiles it) and
// logs each bullet and flash mesh where it enters the scene: its start point.
const MUZZLE_X = 0.75, MUZZLE_Y = 1.15;
const IDLE = Object.freeze({ moveX: 0, up: false, down: false, jumpEdge: false, shootEdge: false });
function muzzleWorld(mapId, options = {}, defs = DUO) {
  let scene = null;
  const events = [];
  const world = createTowerWorld(defs, (kind, data) => events.push({ kind, ...data }), {
    map: mapId, botRank: 3, random: seededRandom(7), ...options,
    makeRenderer: () => ({ ...stubRenderer(), compile: (s) => { scene = s; } }),
  });
  world.resize(844, 390, 1);
  world.resetRound(0);
  const starts = [];
  const flashes = [];
  const add = scene.add.bind(scene);
  scene.add = (...objects) => {
    for (const o of objects) {
      if (o.isMesh && o.position.z === 0.4) starts.push({ x: o.position.x, y: o.position.y, color: o.material.color.getHex() });
      if (o.isMesh && o.position.z === 0.6) flashes.push({ x: o.position.x, y: o.position.y });
    }
    return add(...objects);
  };
  return { world, starts, flashes, events, scene };
}
const hex = (color) => new THREE.Color(color).getHex();
const muzzleOf = (f) => ({ x: f.x + f.facing * MUZZLE_X, y: f.y + MUZZLE_Y });
const expectAt = (point, f) => {
  expect(point.x).toBeCloseTo(f.x + f.facing * MUZZLE_X, 9);
  expect(point.y).toBeCloseTo(f.y + MUZZLE_Y, 9);
};

describe.each(MAP_IDS)("shared muzzle in the seeded run on %s", (id) => {
  it("starts every base bullet of both fighters at feet + 1.15 and x + facing x 0.75", () => {
    const { world, starts } = muzzleWorld(id);
    const team = [hex(COLORS.p1), hex(COLORS.p2)];
    let checked = 0;
    for (let i = 0; i < 600; i += 1) {
      world.setLit(i < 300);
      const before = starts.length;
      // The world moves each fighter, then it fires, then the bullets fly: after the step the fighter stands where
      // it fired from.
      world.step(1 / 60, scriptedInput(i));
      for (const s of starts.slice(before)) {
        const owner = team.indexOf(s.color);
        if (owner < 0) continue; // a map or pickup weapon
        expectAt(s, world.fighters[owner]);
        checked += 1;
      }
    }
    world.dispose();
    expect(checked).toBeGreaterThan(1);
  });
});

// Standing, mid-jump and the tick the jump lands: the muzzle follows the feet, not the hand (which lags a frame).
// `at` is the tick of the shot, from a jump at tick 0 ("land" finds the landing tick in a first run, same seed).
function landingTick() {
  const { world } = muzzleWorld("tower");
  const { p1 } = world;
  for (let i = 0; i < 120; i += 1) {
    world.step(1 / 60, i === 0 ? { ...IDLE, jumpEdge: true } : IDLE);
    if (i > 0 && p1.onGround) {
      world.dispose();
      return i;
    }
  }
  throw new Error("no landing");
}
const MOMENTS = [
  ["standing", { jump: false, at: () => 5, ground: true }],
  ["mid-jump", { jump: true, at: () => 12, ground: false }],
  ["on the landing tick", { jump: true, at: landingTick, ground: true, landing: true }],
];
describe.each(MOMENTS)("shared muzzle %s", (_, moment) => {
  function shoot(weapon) {
    const at = moment.at();
    const { world, starts, events } = muzzleWorld("tower");
    const flashes = vi.spyOn(world.fx, "muzzle").mock.calls; // (x, y, the way it flies, colour)
    const { p1 } = world;
    if (weapon !== "base") Object.assign(p1, { weapon, uses: WEAPONS[weapon].uses });
    const fire = vi.spyOn(ARMS.plumb, "fire");
    let wasGround = true;
    for (let i = 0; i <= at; i += 1) {
      wasGround = p1.onGround;
      const before = starts.length;
      const flashesBefore = flashes.length;
      world.step(1 / 60, { ...IDLE, jumpEdge: moment.jump && i === 0, shootEdge: i === at });
      if (i === at) {
        expect(p1.onGround).toBe(moment.ground);
        if (moment.landing) expect(wasGround).toBe(false);
        expect(events.filter((e) => e.kind === "shot" && e.team === 0)).toHaveLength(1);
        const mine = starts.slice(before).filter((s) => s.color === hex(weapon === "base" ? COLORS.p1 : WEAPONS[weapon].color));
        const calls = fire.mock.calls.filter(([, f]) => f === p1);
        fire.mockRestore();
        world.dispose();
        return { mine, calls, p1, flash: flashes.slice(flashesBefore).filter(([, , , color]) => color === COLORS.p1).map(([x, y]) => ({ x, y })) };
      }
    }
    throw new Error("no shot");
  }

  it("a base bullet and its flash start at feet + 1.15 and x + facing x 0.75", () => {
    const { mine, p1, flash } = shoot("base");
    expect(mine).toHaveLength(1);
    expectAt(mine[0], p1);
    expect(flash).toHaveLength(1);
    expectAt(flash[0], p1);
  });

  it("ARMS.plumb.fire receives that start point, and both bolts start there", () => {
    const { mine, calls, p1 } = shoot("plumb");
    expect(calls).toHaveLength(1);
    expectAt(calls[0][3], p1);
    expect(mine).toHaveLength(2);
    for (const s of mine) expectAt(s, p1);
  });
});

// Owner rules of 2026-12-22: 3 shots, then a 3 second pause, with every weapon; 5 hits; the bot comes for the player.
describe("shots, hits and the hunting bot", () => {
  it.each(["base", "quiet"])("3 %s shots, then none until 3 seconds after the last one", (weapon) => {
    const { world, events } = muzzleWorld("tower", { random: () => 0.99 });
    Object.assign(world.p1, { weapon, uses: 99 });
    const fired = () => events.filter((e) => e.kind === "shot" && e.team === 0).length;
    const hold = (seconds) => {
      for (let i = 0; i < seconds * 60; i += 1) {
        Object.assign(world.p1, { hp: 5, ko: 0 });
        world.step(1 / 60, { ...IDLE, shootEdge: true });
      }
    };
    hold(2);
    expect(fired()).toBe(3);
    hold(2);
    expect(fired()).toBeGreaterThan(3);
    world.dispose();
  });

  it("one BOOMER shot takes one hit, and the fifth hit is the knockout", () => {
    const { world, events } = muzzleWorld("tower", { random: () => 0.99 });
    const { p1, p2 } = world;
    for (let n = 1; n <= FIGHTER.hp; n += 1) {
      Object.assign(p1, { x: 15, y: 0, vx: 0, facing: 1, weapon: "wide", uses: 2, shots: 3, cool: 0 });
      Object.assign(p2, { x: 17, y: 0, vx: 0, vy: 0, onGround: true, climbing: null, shots: 0, refill: 99 });
      world.step(1 / 60, { ...IDLE, shootEdge: true });
      for (let i = 0; i < 20; i += 1) world.step(1 / 60, IDLE);
      expect(p2.hp).toBe(FIGHTER.hp - n);
    }
    expect(events.filter((e) => e.kind === "ko")).toHaveLength(1);
    world.dispose();
  });

  it.each(MAP_IDS)("on %s a ROOKIE finds and hits a silent player in the dark", (id) => {
    const { world, events } = muzzleWorld(id, { botRank: 0 });
    for (let i = 0; i < 45 * 60 && !events.some((e) => e.kind === "hit" && e.team === 0); i += 1) world.step(1 / 60, IDLE);
    expect(events.some((e) => e.kind === "hit" && e.team === 0)).toBe(true);
    world.dispose();
  });
});

// A standing shot flies 0.05 above a single crate's box (1.1): its bullet still meets the crate, so cover stays cover.
// (BOOMER is not here: its top pellet climbs over a single crate. PUNCH goes through one stack by design.)
describe.each(MAP_IDS)("crate cover on %s", (id) => {
  it.each(["base", "quiet", "bouncer"])("every crate stack stops a standing %s shot", (weapon) => {
    for (const c of getMap(id).crates) {
      const { world, events } = muzzleWorld(id);
      const { p1, p2 } = world;
      Object.assign(p1, { x: c.x - 3, y: c.y, facing: 1, weapon, uses: WEAPONS[weapon].uses });
      Object.assign(p2, { x: c.x + 2, y: c.y });
      world.step(1 / 60, { ...IDLE, shootEdge: true });
      for (let i = 0; i < 30; i += 1) world.step(1 / 60, IDLE, false);
      world.dispose();
      expect(events.filter((e) => e.kind === "shot" && e.team === 0)).toHaveLength(1);
      expect(p2.hp).toBe(FIGHTER.hp);
    }
  });
});

// A level shot from a single crate (1.1 + 1.15) flies over a rival on the floor (1.9), so the bot must leave the crate.
describe.each(MAP_IDS)("bot on a crate top on %s", (id) => {
  const singles = getMap(id).crates.filter((c) => c.stack === 1 && c.x <= 0); // the maps are mirrored
  // dx 1 is a rival pressed against the crate: the bot lands on it and must make room first.
  it.each([0, 3, 5])("steps off and hits a still rival on the floor (rank %i)", (botRank) => {
    expect(singles.length).toBeGreaterThan(0);
    for (const c of singles) {
      for (const dx of [-2.5, -1, 1, 2.5]) {
        const { world } = muzzleWorld(id, { botRank });
        const { p1, p2 } = world;
        world.setLit(true);
        Object.assign(p1, { x: c.x + dx, y: c.y });
        Object.assign(p2, { x: c.x, y: c.y + 1.1 });
        for (let i = 0; i < 600 && p1.hp === FIGHTER.hp; i += 1) world.step(1 / 60, IDLE);
        world.dispose();
        expect(p1.hp, `crate ${c.x}, ${c.y}, rival at ${dx}`).toBeLessThan(FIGHTER.hp);
      }
    }
  });
});

// Closer than its bullet's first tick reaches, the bot must make room: it turns round at a wall and at a floor end.
describe.each(MAP_IDS)("bot at point blank on %s", (id) => {
  const map = getMap(id);
  const end = map.floors.find((f) => f.level === 1).x1; // the right end of the first level 1 floor: a drop hole
  function duel(foe, botX, weapon) {
    const { world, events } = muzzleWorld(id, { botRank: 3 });
    const { p1, p2 } = world;
    world.setLit(true);
    Object.assign(p1, foe);
    Object.assign(p2, { x: botX, y: foe.y, weapon, uses: WEAPONS[weapon].uses });
    let low = p2.y;
    for (let i = 0; i < 600 && p1.hp === FIGHTER.hp; i += 1) {
      world.step(1 / 60, IDLE);
      low = Math.min(low, p2.y);
    }
    world.dispose();
    return { hp: p1.hp, low, shots: events.filter((e) => e.kind === "shot" && e.team === 1).length };
  }

  it.each([0, 0.2, 0.4])("hits a still rival at the arena wall from %s away", (d) => {
    for (const side of [-1, 1]) {
      const x = side * (map.half - 0.6);
      expect(duel({ x, y: 0 }, x - side * d, "base").hp, `side ${side}`).toBeLessThan(FIGHTER.hp);
    }
  });

  it.each([-0.4, 0, 0.4])("stays on the floor and hits a still rival at a floor end (bot %s from it)", (d) => {
    const x = end - 0.5;
    const { hp, low } = duel({ x, y: map.floorGap }, x + d, "base");
    expect(hp).toBeLessThan(FIGHTER.hp);
    expect(low).toBe(map.floorGap);
  });

  it.each([0.65, 0.7, 0.78, 0.8])("does not waste a WHISPER shot on a rival %s away", (d) => {
    const x = end - 4;
    const { hp, shots } = duel({ x, y: map.floorGap }, x - d, "quiet");
    expect(hp).toBeLessThan(FIGHTER.hp);
    expect(shots).toBe(1);
  });

  // The rival is near a crate and the bot stands against it: the bot must walk through the rival to get room.
  it.each(["base", "quiet"])("does not freeze against a crate beside a still rival (%s)", (weapon) => {
    const beside = map.crates.filter((c) => c.x <= 0 && Math.abs(c.x) + 3 < map.half).flatMap((c) => [-1, 1].map((side) => ({ c, side })))
      .filter(({ c, side }) => [1, 3].every((d) => segAt(map, c.x + side * d, c.y)));
    expect(beside.length).toBeGreaterThan(0);
    for (const { c, side } of beside) {
      for (const d of [1, 2]) {
        const { hp } = duel({ x: c.x + side * 1.5, y: c.y }, c.x + side * d, weapon);
        expect(hp, `crate ${c.x}, ${c.y}, side ${side}, bot ${d} from it`).toBeLessThan(FIGHTER.hp);
      }
    }
  });
});

// The shot flies 0.05 above the firework crate's box, but it meets the crate, so the surprise starts (BUG-043).
describe("DEPOT firework crate", () => {
  const start = (x, facing, weapon) => {
    const { world, events } = muzzleWorld("warehouse");
    const { p1, p2 } = world;
    Object.assign(p1, { x, y: 0, facing, weapon, uses: WEAPONS[weapon].uses });
    Object.assign(p2, { x: 30, y: 13.5 });
    world.step(1 / 60, { ...IDLE, shootEdge: true });
    for (let i = 0; i < 60; i += 1) world.step(1 / 60, IDLE, false);
    world.dispose();
    return events.filter((e) => e.kind === "surprise" && e.phase === "start");
  };

  it.each(["base", "quiet", "punch", "bouncer", "wide"])("a standing %s shot starts the surprise from both sides", (weapon) => {
    for (const side of [-1, 1]) {
      for (const d of [2, 3.3, 5]) {
        expect(start(side * d, -side, weapon), `${side * d}`).toEqual([expect.objectContaining({ id: "firework", team: 0 })]);
      }
    }
  });

  it("a shot the other way does not start it", () => {
    expect(start(-3, -1, "base")).toEqual([]);
  });
});

// The bot lines up its PLUMB column with the shared muzzle (colDx = rival x - (x + facing x 0.75)).
describe("bot PLUMB column check", () => {
  // The bot (p2) on spire level 0 with PLUMB, the player on level 1 straight above, `dx` in front of the bot's feet.
  function plumbDuel(dx) {
    const { world } = muzzleWorld("spire", { botRank: 5 });
    const { p1, p2 } = world;
    world.setLit(true);
    Object.assign(p2, { x: -17, y: 0, vx: 0, vy: 0, facing: 1, onGround: true, climbing: null, weapon: "plumb", uses: 2 });
    Object.assign(p1, { x: -17 + dx, y: 4.5, vx: 0, vy: 0, onGround: true, climbing: null });
    const fire = vi.spyOn(ARMS.plumb, "fire");
    const xs = [];
    const facings = [];
    let shot = null;
    for (let i = 0; i < 240 && !shot; i += 1) {
      world.step(1 / 60, IDLE);
      xs.push(p2.x);
      facings.push(p2.facing);
      const call = fire.mock.calls.find(([, f]) => f === p2);
      if (call) shot = { muzzle: { ...call[3] }, bot: { x: p2.x, y: p2.y, facing: p2.facing }, foe: p1.x };
    }
    fire.mockRestore();
    world.dispose();
    return { shot, xs, turns: facings.filter((d, i) => i > 0 && d !== facings[i - 1]).length };
  }

  it("fires without a step when the rival stands over its muzzle column", () => {
    const { shot, xs } = plumbDuel(MUZZLE_X + 0.3);
    expect(shot).not.toBe(null);
    expect(new Set(xs)).toEqual(new Set([-17]));
    expect(shot.muzzle).toEqual(muzzleOf(shot.bot));
  });

  it("walks until the muzzle, not the feet, is under a rival 4 units away, then fires", () => {
    const { shot } = plumbDuel(4);
    expect(shot).not.toBe(null);
    expect(shot.bot.facing).toBe(1);
    expect(shot.muzzle).toEqual(muzzleOf(shot.bot));
    expect(Math.abs(shot.foe - shot.muzzle.x)).toBeLessThan(0.4);
    expect(Math.abs(shot.foe - shot.bot.x)).toBeGreaterThan(0.35);
  });

  // The muzzle is 0.75 in front, so the bot cannot hit from right below: it steps aside once, turns and fires.
  it.each([-0.3, 0, 0.3])("does not turn back and forth under a rival %s from its feet", (dx) => {
    const { shot, xs, turns } = plumbDuel(dx);
    expect(shot).not.toBe(null);
    expect(xs.length).toBeLessThan(60);
    expect(turns).toBeLessThanOrEqual(2);
    expect(Math.abs(shot.foe - shot.muzzle.x)).toBeLessThan(0.4);
  });
});

// Movement numbers (T-200, DDC 5): one pure case per row, `stepMove` against the surfaces of towerMaps.js at 60 Hz.
describe("movement numbers (stepMove)", () => {
  const DT = 1 / 60;
  const tower = MOVE.surfacesOf(getMap("tower"));
  const body = (p = {}) => ({ x: 15, y: 0, vx: 0, vy: 0, facing: 1, onGround: true, blocked: false, coyote: 0, turn: 0, ...p });
  const move = (f, moveX = 0, jumpEdge = false, surfaces = tower) => MOVE.stepMove(f, { moveX, jumpEdge }, surfaces, DT);
  const ticksUntil = (f, done, moveX) => {
    for (let n = 1; n <= 200; n += 1) {
      move(f, moveX);
      if (done(f)) return n;
    }
    throw new Error("never");
  };

  it("run 7 and quiet walk 2.6", () => {
    for (const [moveX, speed] of [[1, 7], [-1, -7], [0.5, 2.6], [-0.5, -2.6]]) {
      const f = body();
      for (let i = 0; i < 30; i += 1) move(f, moveX);
      expect(f.vx).toBe(speed);
      expect(f.facing).toBe(Math.sign(moveX));
    }
  });

  it("ground acceleration: full speed at tick 6", () => {
    expect(ticksUntil(body(), (f) => f.vx > 6.999, 1)).toBe(6);
  });

  it("ground deceleration: a run slides 0.27 (0.03 each way) with no input", () => {
    const f = body({ vx: 7 });
    ticksUntil(f, (g) => g.vx === 0, 0);
    expect(Math.abs(f.x - 15 - 0.27)).toBeLessThanOrEqual(0.03);
  });

  it("turn: full left to full right in 8 ticks or less, on the ground only", () => {
    const right = ticksUntil(body({ vx: -7 }), (f) => f.vx > 6.999, 1);
    expect(right).toBeLessThanOrEqual(8);
    expect(ticksUntil(body({ vx: 7 }), (f) => f.vx < -6.999, -1)).toBe(right);
  });

  it("a turn that is let go brakes, and the next start has the normal acceleration", () => {
    const f = body({ vx: -7 });
    move(f, 1);
    ticksUntil(f, (g) => g.vx === 0, 0);
    expect(ticksUntil(f, (g) => g.vx > 6.999, 1)).toBe(6);
  });

  it("air acceleration 45: the same speeds as before and the same arc within 0.06", () => {
    const f = body({ x: 22, y: 2, vy: 12.5, onGround: false }); // clear of crates
    let vx = 0;
    let x = f.x;
    for (let i = 1; i <= 25; i += 1) {
      const moveX = i <= 12 ? 1 : -1;
      vx += Math.sign(moveX * 7 - vx) * Math.min(Math.abs(moveX * 7 - vx), 45 * DT); // the code before T-200
      x += vx * DT;
      move(f, moveX);
      expect(f.vx).toBeCloseTo(vx, 9);
      expect(Math.abs(f.x - x)).toBeLessThan(0.06);
    }
  });

  it("jump: apex 2.55 to 2.65, then 46 ticks (1 each way) in the air on a flat floor", () => {
    const f = body();
    let { jumped, landVy } = move(f, 0, true);
    expect(jumped).toBe(true);
    let ticks = 1;
    let apex = 0;
    while (landVy === 0 && ticks < 100) {
      ({ landVy } = move(f));
      ticks += 1;
      apex = Math.max(apex, f.y);
    }
    expect(apex).toBeGreaterThanOrEqual(2.55);
    expect(apex).toBeLessThanOrEqual(2.65);
    expect(Math.abs(ticks - 46)).toBeLessThanOrEqual(1);
    expect(landVy).toBeLessThan(-12.5); // faster down than up
    expect(f).toMatchObject({ y: 0, vy: 0, onGround: true });
  });

  it("a run jump clears the 2-crate stack", () => {
    const c = getMap("tower").crates.find((k) => k.stack === 2 && k.x < 0);
    const f = body({ x: c.x - 2.6, y: c.y, vx: 7 });
    move(f, 1, true);
    for (let i = 0; i < 60 && !f.onGround; i += 1) move(f, 1);
    expect(f.x).toBeGreaterThan(c.x);
    expect(f.onGround).toBe(true);
  });

  it("max fall speed: vy reaches -22 and never goes below", () => {
    const shaft = { half: 40, crates: [], stand: [{ y: 0, x0: -40, x1: 40 }] };
    const f = body({ y: 25, onGround: false });
    let low = 0;
    for (let i = 0; i < 200 && !f.onGround; i += 1) {
      low = Math.min(low, f.vy);
      move(f, 0, false, shaft);
    }
    expect(low).toBe(-22);
    expect(f).toMatchObject({ y: 0, onGround: true });
  });

  it("edge help 0.35: stands and lands at 0.34 past an end, not at 0.36", () => {
    const x1 = -5; // the end of tower level 1
    for (const [d, held] of [[0.34, true], [0.36, false]]) {
      const standing = body({ x: x1 + d, y: 4.5 });
      move(standing);
      expect(standing.onGround).toBe(held);
      const falling = body({ x: x1 + d, y: 4.6, onGround: false });
      for (let i = 0; i < 10; i += 1) move(falling);
      expect(falling.onGround).toBe(held);
    }
  });

  // Runs off the end of tower level 1 and presses jump `k` ticks after the tick that lost the ground.
  function edgeJump(k) {
    const f = body({ x: -6, y: 4.5, vx: 7 });
    for (let i = 0; i < 30 && f.onGround; i += 1) move(f, 1);
    for (let i = 1; i < k; i += 1) move(f, 1);
    return { f, jumped: move(f, 1, true).jumped };
  }
  it("coyote time 5 ticks: a jump 4 or 5 ticks after the edge works, 6 ticks does not", () => {
    expect([1, 4, 5, 6, 7].map((k) => edgeJump(k).jumped)).toEqual([true, true, true, false, false]);
    expect(edgeJump(4).f.vy).toBeGreaterThan(11);
  });

  it("gives one jump only: no second press in the air, after a ground jump or a coyote jump", () => {
    const ground = body();
    move(ground, 0, true);
    expect(move(ground, 0, true).jumped).toBe(false);
    const { f } = edgeJump(1);
    expect(move(f, 1, true).jumped).toBe(false);
  });

  // A jump on a flat floor, with a second press `k` ticks before the tick it lands on (k = 0: on that tick).
  const LANDS = ticksUntil((() => { const f = body(); move(f, 0, true); return f; })(), (f) => f.onGround);
  function pressBeforeLanding(k) {
    const f = body();
    move(f, 0, true);
    for (let n = 1; n < LANDS; n += 1) move(f, 0, n === LANDS - k);
    return { f, ...move(f, 0, k === 0) };
  }
  it("jump buffer 6 ticks: a press 5 or 6 ticks before landing jumps on the landing tick, 7 ticks does not", () => {
    expect([0, 1, 5, 6, 7, 20].map((k) => pressBeforeLanding(k).jumped)).toEqual([true, true, true, true, false, false]);
    const { f, landVy } = pressBeforeLanding(5);
    expect(landVy).toBeLessThan(-10); // the landing is still reported: its sound plays
    expect(f).toMatchObject({ y: 0, vy: MOVE.JUMP, onGround: false });
    let apex = 0;
    expect(ticksUntil(f, () => { apex = Math.max(apex, f.y); return f.onGround; })).toBe(LANDS + 1); // it leaves the floor on the next tick
    expect(apex).toBeGreaterThan(2.55);
    expect(apex).toBeLessThan(2.65);
  });

  it("a buffered press gives one jump, and a late one is gone after the landing", () => {
    for (const k of [5, 7]) {
      const { f } = pressBeforeLanding(k);
      if (k === 5) ticksUntil(f, () => f.onGround);
      for (let i = 0; i < 20; i += 1) expect(move(f).jumped).toBe(false);
    }
  });

  it("a buffered press does not survive a respawn or a ladder (both set coyote to 0)", () => {
    const f = body({ y: 3, onGround: false });
    move(f, 0, true);
    Object.assign(f, { y: 0.3, vy: -5, coyote: 0 });
    for (let i = 0; i < 10; i += 1) expect(move(f).jumped).toBe(false);
    expect(f.onGround).toBe(true);
  });

  // Ticks until the shot leaves, for a press `k` ticks before the tick the cool-down ends (null: no shot).
  function shotAfter(k) {
    const buffer = { ticks: 0 };
    for (let n = 0; n < 30; n += 1) if (MOVE.bufferShot(buffer, n === 0, n >= k)) return n;
    return null;
  }
  it("shoot buffer 6 ticks: a press 3 ticks before the cool-down ends shoots when it ends, 7 ticks does not", () => {
    expect([0, 1, 3, 6, 7].map(shotAfter)).toEqual([0, 1, 3, 6, null]);
    const buffer = { ticks: 0 };
    MOVE.bufferShot(buffer, true, false);
    expect([true, true, true].map((done) => MOVE.bufferShot(buffer, false, done))).toEqual([true, false, false]);
  });
});

// Gap rule (DDC 5, E-08): the same-level gaps a run jump crosses. Left halves and centre gaps; the maps are mirrored.
// The lists are the gaps the code before T-200 crossed (harness/evidence/T-200/probe-before.log), as [y, from, to].
const CROSSED = {
  tower: [[4.5, -27, -22], [9, -13, -8], [13.5, -24, -19], [13.5, -3, 3], [18, -11, -6], [22.5, -16, -10]],
  warehouse: [[4.5, -30, -25], [9, -18, -13], [13.5, -26, -20]],
  spire: [[4.5, -12, -8], [13.5, -14, -9], [22.5, -11, -6], [27, -3, 3], [31.5, -10, -5]],
};
describe.each(MAP_IDS)("run jumps over the gaps of %s", (id) => {
  const map = getMap(id);
  const gaps = map.floors.flatMap((a) => {
    const next = map.floors.filter((b) => b.y === a.y && b.x0 > a.x1).sort((p, q) => p.x0 - q.x0)[0];
    return next && a.x1 < 0 ? [[a.y, a.x1, next.x0]] : [];
  });

  it("the reach from the constants crosses the same set as before", () => {
    expect(gaps.length).toBeGreaterThan(CROSSED[id].length);
    expect(gaps.filter(([, from, to]) => to - from <= JUMP_REACH)).toEqual(CROSSED[id]);
  });

  it("a run jump on the last tick of the floor crosses the same set", () => {
    const surfaces = MOVE.surfacesOf(map);
    const crosses = ([y, from, to]) => {
      const f = { x: from - 1, y, vx: 7, vy: 0, facing: 1, onGround: true, blocked: false, coyote: 0, turn: 0 };
      while (f.x < to + 1 && f.y > y - 0.5) {
        const last = f.onGround && f.x < to - 1 && f.x + 7 / 60 > from + MOVE.EDGE_HELP;
        MOVE.stepMove(f, { moveX: 1, jumpEdge: last }, surfaces, 1 / 60);
      }
      return f.y > y - 0.5;
    };
    expect(gaps.filter(crosses)).toEqual(CROSSED[id]);
  });

  // The bot hears the player across the gap and goes there: it must land on the far floor, from any start place.
  it("the bot crosses each of them, both ways", () => {
    for (const [y, from, to] of CROSSED[id]) {
      for (const side of [-1, 1]) {
        for (const back of [2, 2.06]) {
          const { world } = muzzleWorld(id);
          const { p1, p2 } = world;
          world.step(1 / 60, IDLE, false);
          p1.locker = world.lockers[0];
          Object.assign(p2, { x: side > 0 ? from - back : to + back, y, facing: side });
          const goal = side > 0 ? to + 2 : from - 2;
          world.events.push({ x: goal, y, kind: "shot", who: p1, loud: true, t: 0, fx: goal, fy: y, heard: false });
          const there = () => p2.onGround && p2.y === y && (side > 0 ? p2.x > to - 0.5 : p2.x < from + 0.5);
          for (let i = 0; i < 150 && !there() && p2.y > y - 0.6; i += 1) world.step(1 / 60, IDLE);
          expect(there(), `y ${y}, ${from} to ${to}, side ${side}, start ${back} back`).toBe(true);
          world.dispose();
        }
      }
    }
  });
});

describe("movement in the world", () => {
  // First kids test, 2026-12-28 (Razvan): only the JUMP button jumps; up climbs and opens doors, and a door wants up held.
  it("a person's up never jumps; a robot's still does", () => {
    const { world } = muzzleWorld("tower");
    const { p1 } = world;
    Object.assign(p1, { x: -6, y: 4.5, vx: 0, vy: 0 });
    for (let i = 0; i < 4; i += 1) world.step(1 / 60, IDLE);
    world.step(1 / 60, { ...IDLE, up: true, upClimbs: true });
    expect(p1.vy).toBeLessThanOrEqual(0);
    world.step(1 / 60, { ...IDLE });
    world.step(1 / 60, { ...IDLE, up: true });
    expect(p1.vy).toBeGreaterThan(0);
    world.dispose();
  });

  it("a person goes through a door only after holding up, standing, and not straight back", () => {
    const { world } = muzzleWorld("w6");
    const { p1 } = world;
    const door = world.map.doors.find((d) => d.y === 0);
    expect(Math.abs(door.to.y - door.y)).toBeGreaterThan(1); // doors go up or down, never sideways
    Object.assign(p1, { x: door.x, y: door.y, vx: 0, vy: 0 });
    for (let i = 0; i < 4; i += 1) world.step(1 / 60, IDLE);
    world.step(1 / 60, { ...IDLE, up: true, upClimbs: true, moveX: 1 }); // a thumb that slides up while running
    world.step(1 / 60, { ...IDLE, up: true, upClimbs: true, moveX: 1 });
    expect(p1.door).toBeNull();
    Object.assign(p1, { x: door.x, y: door.y, vx: 0 });
    world.step(1 / 60, IDLE);
    for (let i = 0; i < 6; i += 1) world.step(1 / 60, { ...IDLE, up: true, upClimbs: true });
    expect(p1.door).toBeNull(); // 0.1 s is not enough
    for (let i = 0; i < 40 && !p1.door; i += 1) world.step(1 / 60, { ...IDLE, up: true, upClimbs: true });
    expect(p1.door).not.toBeNull();
    for (let i = 0; i < 60; i += 1) world.step(1 / 60, { ...IDLE, up: true, upClimbs: true }); // still held after the door
    expect(p1.y).toBeCloseTo(door.to.y, 1);
    expect(p1.door).toBeNull(); // held all the way: no door straight back
    // A real thumb leans: up to 45 degrees off straight up opens the door too, and the feet wait for it.
    for (const lean of [-0.7, -0.35, 0.35, 0.7]) {
      Object.assign(p1, { x: door.x, y: door.y, vx: 0, vy: 0, door: null, onGround: true });
      world.step(1 / 60, { ...IDLE, upClimbs: true });
      for (let i = 0; i < 12 && !p1.door; i += 1) world.step(1 / 60, { ...IDLE, up: true, upClimbs: true, moveX: lean });
      expect(p1.door, `lean ${lean}`).not.toBeNull();
      while (p1.door) world.step(1 / 60, { ...IDLE, upClimbs: true });
    }
    // Let go only while going through, hold again on arrival: the door back opens.
    const LET_GO = { ...IDLE, upClimbs: true };
    world.step(1 / 60, LET_GO);
    for (let i = 0; i < 40 && !p1.door; i += 1) world.step(1 / 60, { ...IDLE, up: true, upClimbs: true });
    expect(p1.door).not.toBeNull();
    while (p1.door) world.step(1 / 60, LET_GO);
    for (let i = 0; i < 40 && !p1.door; i += 1) world.step(1 / 60, { ...IDLE, up: true, upClimbs: true });
    expect(p1.door).not.toBeNull();
    world.dispose();
  });

  it("a jump off a ladder gives no second jump in the air", () => {
    const { world, events } = muzzleWorld("tower");
    const { p1 } = world;
    const l = world.map.ladders[0];
    Object.assign(p1, { x: l.x, y: l.y0, coyote: 5 });
    for (let i = 0; i < 30; i += 1) world.step(1 / 60, { ...IDLE, up: true });
    expect(p1.climbing).toBe(l);
    world.step(1 / 60, { ...IDLE, jumpEdge: true });
    expect(p1).toMatchObject({ climbing: null, onGround: false });
    const { vy } = p1;
    world.step(1 / 60, { ...IDLE, jumpEdge: true });
    expect(p1.vy).toBeLessThan(vy);
    expect(events.filter((e) => e.kind === "jump" && e.team === 0)).toHaveLength(0);
    world.dispose();
  });

  it("the player keeps 5 ticks of coyote time at a floor end, and the jump event fires once", () => {
    const { world, events } = muzzleWorld("tower");
    const { p1 } = world;
    Object.assign(p1, { x: -6, y: 4.5, vx: 7 });
    while (p1.onGround) world.step(1 / 60, { ...IDLE, moveX: 1 });
    for (let i = 1; i < 5; i += 1) world.step(1 / 60, { ...IDLE, moveX: 1 });
    world.step(1 / 60, { ...IDLE, moveX: 1, jumpEdge: true });
    expect(p1.vy).toBeGreaterThan(11);
    expect(events.filter((e) => e.kind === "jump" && e.team === 0)).toHaveLength(1);
    world.dispose();
  });
});

// BUG-046: the bot shot into a crate without end when a still rival stood behind it.
describe.each(MAP_IDS)("bot and a still rival behind a crate on %s", (id) => {
  const map = getMap(id);
  // 1.0 from its middle: where a player who walks into the crate stops.
  it.each([["base", 1.5], ["quiet", 1.5], ["bouncer", 1.5], ["base", 1]])("goes over the crate and hits it (%s, rival %s from its middle)", (weapon, d) => {
    const spots = map.crates.filter((c) => c.x <= 0).flatMap((c) => [-1, 1].map((side) => ({ c, side })))
      .filter(({ c, side }) => segAt(map, c.x + side * d, c.y) && segAt(map, c.x - side * 3, c.y));
    expect(spots.length).toBeGreaterThan(0);
    for (const { c, side } of spots) {
      const { world } = muzzleWorld(id);
      const { p1, p2 } = world;
      world.setLit(true);
      Object.assign(p1, { x: c.x + side * d, y: c.y });
      Object.assign(p2, { x: c.x - side * 3, y: c.y, weapon, uses: WEAPONS[weapon].uses });
      for (let i = 0; i < 600 && p1.hp === FIGHTER.hp; i += 1) world.step(1 / 60, IDLE);
      world.dispose();
      expect(p1.hp, `crate ${c.x}, ${c.y}, rival side ${side}`).toBeLessThan(FIGHTER.hp);
    }
  });

  it.each([-0.8, -0.5, 0, 0.5, 0.8])("hits a still rival on a single crate top, %s from its middle", (d) => {
    for (const c of map.crates.filter((k) => k.stack === 1 && k.x <= 0)) {
      for (const weapon of ["base", "quiet"]) {
        const { world } = muzzleWorld(id);
        const { p1, p2 } = world;
        world.setLit(true);
        Object.assign(p1, { x: c.x + d, y: c.y + 1.1 });
        Object.assign(p2, { x: c.x - 2.5, y: c.y, weapon, uses: WEAPONS[weapon].uses });
        for (let i = 0; i < 600 && p1.hp === FIGHTER.hp; i += 1) world.step(1 / 60, IDLE);
        world.dispose();
        expect(p1.hp, `crate ${c.x}, ${c.y}, ${weapon}`).toBeLessThan(FIGHTER.hp);
      }
    }
  });
});

// A rival that hangs on a ladder with its body above or below the shot height is no target: the bot must not wait there.
describe.each(MAP_IDS)("bot and a rival on a ladder on %s", (id) => {
  it.each([-1.33, 1.3])("goes on when the rival hangs %s from its floor", (dy) => {
    const l = getMap(id).ladders[2];
    const { world } = muzzleWorld(id);
    const { p1, p2 } = world;
    world.setLit(true);
    const y = dy < 0 ? l.y1 : l.y0;
    Object.assign(p1, { x: l.x, y: y + dy, climbing: l, onGround: false });
    Object.assign(p2, { x: l.x + 0.1, y });
    let far = 0;
    for (let i = 0; i < 300; i += 1) {
      world.step(1 / 60, IDLE);
      far = Math.max(far, Math.hypot(p2.x - l.x, p2.y - y));
    }
    world.dispose();
    expect(far).toBeGreaterThan(2);
  });
});

// Press latch (T-201, DDC 5, E-23): the real scene and the real game loop, with frames at a fixed rate.
describe("press latch in the match scene", () => {
  const JUMP_BTN = { x: 730, y: 356 }, SHOOT_BTN = { x: 806, y: 322 }, SKIP_BTN = { x: 806, y: 60 };
  beforeEach(() => {
    vi.stubGlobal("window", { requestAnimationFrame: () => 1 });
    vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
  });
  afterEach(() => vi.unstubAllGlobals());

  function match(hz = 60) {
    const scene = new TowerScene();
    const events = [];
    const world = createTowerWorld(DUO, (kind, data) => {
      if (data.team === 0) events.push(kind);
      scene.onWorldEvent(kind, data);
    }, { map: "tower", botRank: 0, makeRenderer: stubRenderer, random: seededRandom(7) });
    world.resize(891, 411, 1);
    Object.assign(scene, {
      world, width: 891, height: 411, round: 0, elapsed: 0, lightsOnAfter: 60, stats: { rounds: [], pickupKos: 0, lockers: 0, cleanRounds: 0, flares: 0 },
    });
    scene.resetInput();
    scene.startRound();
    const game = { running: true, accumulator: 0, lastTime: 0, fixedStepMs: 1000 / 60, trackFps() {}, render() {}, update: (dt) => scene.update(dt, game) };
    const frames = (n) => {
      for (let i = 0; i < n; i += 1) Game.prototype.loop.call(game, game.lastTime + 1000 / hz);
    };
    const until = (done) => {
      for (let i = 0; i < 3000; i += 1) {
        if (done()) return;
        frames(1);
      }
      throw new Error("never");
    };
    const tap = (at, held = 0) => {
      scene.handlePointerDown({ id: 1, ...at });
      frames(held);
      scene.handlePointerUp({ id: 1, ...at });
    };
    const key = (code) => {
      scene.onKeyDown({ code, preventDefault() {} });
      scene.onKeyUp({ code });
    };
    const count = (kind) => events.filter((e) => e === kind).length;
    const play = () => until(() => scene.phase === "play");
    // The player knocks the bot out; its replay starts.
    const knockOut = () => {
      const { p1, p2 } = world;
      Object.assign(p1, { x: 15, y: 0, facing: 1 });
      Object.assign(p2, { x: 17, y: 0, vx: 0, hp: 1 });
      tap(SHOOT_BTN);
      until(() => scene.phase === "ko");
      until(() => scene.phase === "replay");
      expect(scene.lastWinner).toBe(0);
    };
    return { scene, world, frames, until, tap, key, count, play, knockOut };
  }

  // `offset` 0 and 1: at 120 Hz every second frame has no tick, so the tap falls before either kind of frame.
  it.each([[60, 0], [120, 0], [120, 1]])("a tap between two ticks gives one jump and one shot (%s Hz, frame offset %s)", (hz, offset) => {
    for (const held of [0, 1, 2, 5]) {
      const m = match(hz);
      m.play();
      m.frames(offset);
      m.tap(JUMP_BTN, held);
      m.tap(SHOOT_BTN, held);
      m.frames(hz);
      expect([m.count("jump"), m.count("shot")], `held ${held} frames`).toEqual([1, 1]);
      m.world.dispose();
    }
  });

  it("a key pressed and let go between two ticks counts too", () => {
    const m = match();
    m.play();
    m.key("Space");
    m.key("KeyF");
    m.frames(60);
    expect([m.count("jump"), m.count("shot")]).toEqual([1, 1]);
    m.world.dispose();
  });

  it("a held button gives one jump and one shot", () => {
    const m = match();
    m.play();
    m.tap(JUMP_BTN, 90);
    m.tap(SHOOT_BTN, 90);
    expect([m.count("jump"), m.count("shot")]).toEqual([1, 1]);
    m.world.dispose();
  });

  it.each([["the replay ends by itself", false], ["SKIP ends it", true]])("a tap or a key in the replay does nothing in the next round (%s)", (_, skip) => {
    const m = match();
    m.play();
    m.knockOut();
    const before = [m.count("jump"), m.count("shot")];
    const press = () => {
      m.tap(JUMP_BTN);
      m.tap(SHOOT_BTN);
      m.key("Space");
      m.key("KeyF");
    };
    press();
    if (skip) m.tap(SKIP_BTN);
    else m.until(() => (m.scene.phase === "replay" ? press() : true));
    expect(m.scene.phase).toBe("intro");
    m.play();
    m.frames(30);
    expect([m.count("jump"), m.count("shot")]).toEqual(before);
    m.world.dispose();
  });

  it("a press right before the round starts or before a pause is dropped", () => {
    const m = match();
    m.until(() => m.scene.phaseT <= 1 / 60);
    expect(m.scene.phase).toBe("intro");
    m.tap(JUMP_BTN);
    m.tap(SHOOT_BTN);
    m.frames(30);
    expect(m.scene.phase).toBe("play");
    m.tap(JUMP_BTN);
    m.scene.setPaused(true);
    m.key("Space");
    m.scene.setPaused(false);
    m.frames(30);
    expect([m.count("jump"), m.count("shot")]).toEqual([0, 0]);
    m.world.dispose();
  });

  it("a press in the air before a pause does not jump on the landing", () => {
    const m = match();
    m.play();
    const { p1 } = m.world;
    Object.assign(p1, { y: p1.y + 0.4, onGround: false, coyote: 0 });
    m.tap(JUMP_BTN);
    m.frames(1);
    expect(p1.coyote).toBeLessThan(0);
    m.scene.setPaused(true);
    m.scene.setPaused(false);
    m.frames(30);
    expect(p1.onGround).toBe(true);
    expect(m.count("jump")).toBe(0);
    m.world.dispose();
  });

  it("a press in the air at the end of a round does not jump in the next one", () => {
    const m = match();
    m.play();
    const { p1 } = m.world;
    Object.assign(p1, { y: 3, onGround: false });
    m.tap(JUMP_BTN);
    m.frames(1);
    m.world.resetRound(1);
    m.frames(30);
    expect(m.count("jump")).toBe(0);
    m.world.dispose();
  });

  it.each([[3, true], [6, true], [7, false]])("a shot pressed %s ticks before the cool-down ends leaves when it ends: %s", (k, leaves) => {
    const m = match();
    m.play();
    const { p1 } = m.world;
    m.tap(SHOOT_BTN);
    m.frames(1);
    expect(m.count("shot")).toBe(1);
    p1.cool = (k + 0.5) / 60; // the tick that ends it is tick k + 1 from here
    m.tap(SHOOT_BTN);
    m.frames(k);
    expect(m.count("shot")).toBe(1);
    m.frames(1);
    expect(m.count("shot")).toBe(leaves ? 2 : 1);
    m.frames(30);
    expect(m.count("shot")).toBe(leaves ? 2 : 1);
    m.world.dispose();
  });
});

// The rig in the match (T-203, DDC 8.1 items 3, 4, 6 and 7).
describe("hero rig in the match", () => {
  afterEach(() => vi.unstubAllGlobals());
  const DT = 1 / 60;
  const HOOP = getHeroDef("hoop"), DOT = getHeroDef("dot");
  const PAIR = [HOOP, DOT];
  const heroWorld = (options, defs = PAIR) => muzzleWorld("tower", options, defs);
  const moment = (f) => f.view.motion.act;
  // The player stands 2 units in front of a bot that cannot act, with a clear line on the ground floor.
  const faceOff = (world, hp = 3) => {
    Object.assign(world.p1, { x: 15, y: 0, vx: 0, facing: 1, shots: 3, cool: 0 });
    Object.assign(world.p2, { x: 17, y: 0, vx: 0, vy: 0, onGround: true, climbing: null, hp, shots: 0, refill: 99 });
  };
  const SHOOT = { ...IDLE, shootEdge: true };
  // Steps until the bot is hit; returns the tick.
  const shootAt = (world, done) => {
    world.step(DT, SHOOT);
    for (let i = 0; i < 30; i += 1) {
      if (done()) return i;
      world.step(DT, IDLE);
    }
    throw new Error("never hit");
  };

  describe.each(MAP_IDS)("on %s", (id) => {
    // Same seed, same input. Everything the rules and the bot read, and what is shown; not the pose of the rig.
    function play(defs, options = {}) {
      const { world, events } = muzzleWorld(id, options, defs);
      const log = [];
      const lights = new Set();
      for (let i = 0; i < 600; i += 1) {
        world.setLit(i < 200);
        // Both stand close together, so shots hit and one of them goes down.
        if (i === 60 || i === 320 || (i === 430 && world.p2.ko <= 0 && world.p1.ko <= 0)) Object.assign(world.p2, { x: world.p1.x + 2.5 * world.p1.facing, y: world.p1.y, vx: 0, hp: i === 60 ? 3 : 1 });
        if (i === 560) world.resetRound(1);
        world.step(DT, scriptedInput(i));
        log.push(world.fighters.map(({ x, y, vx, vy, facing, onGround, climbing, locker, coyote, hp, shots, cool, weapon, uses, reveal, ko, score, rig }) => ({
          x, y, vx, vy, facing, onGround, climbing, locker: Boolean(locker), coyote, hp, shots, cool, weapon, uses, reveal, ko, score, visible: rig.root.visible,
        })));
        lights.add(world.info().pointLights);
      }
      world.dispose();
      return { log, lights: [...lights], events: events.map(({ voice, ...e }) => e) };
    }
    const old = play(DUO);

    it.each([["hoop", "dot"], ["clunk", "zip"], ["ray", "gulp"]])("%s and %s give the same gameplay states as dot and zip", (a, b) => {
      const { log, lights, events } = play([getHeroDef(a), getHeroDef(b)]);
      // T-460: the robot keeps away from a rival with shots, so on SPIRE this script ends with hits but no knockout.
      expect(old.events.map((e) => e.kind)).toEqual(expect.arrayContaining(id === "spire" ? ["shot", "hit"] : ["shot", "hit", "ko"]));
      expect(log).toEqual(old.log);
      expect(events).toEqual(old.events);
      expect(lights).toEqual(old.lights);
      expect(lights).toEqual([5]);
    });

    // Night lights and worlds never change gameplay numbers (DDC 7.9, 6.8).
    it("night lights, a colour, a design and every toy at its largest give the same gameplay states", () => {
      const full = THINGS.reduce((world, t) => sizeThing(addThing(world, t.id), t.id, 3), { ...EMPTY_WORLD, colour: "coral", design: 4 });
      const { log, lights, events } = play([getHeroDef(heroLookId("dot", full)), getHeroDef(heroLookId("zip", full))], { glowUp: true });
      expect(log).toEqual(old.log);
      expect(events).toEqual(old.events);
      expect(lights).toEqual(old.lights);
    });

    it("hides in a locker, is knocked out and replays both", () => {
      const pose = ({ rigX, rigY, moment, ...state }) => state;
      const other = runKoScript(id, 7, PAIR);
      expect(other.log.map((r) => r.map(pose))).toEqual(runKoScript(id, 7).log.map((r) => r.map(pose)));
      expect(other.replay.some((r) => r[0] === false)).toBe(true);
      expect(other.p2Rows.some((r) => r[ROW.ko])).toBe(true);
    });
  });

  it("sets the hit bit and its side in the tick of the hit only, and the knockout bit with the last one", () => {
    const { world, events } = heroWorld({ random: () => 0.99 }); // the bot does not jump over the shot
    const { p1, p2 } = world;
    faceOff(world);
    world.step(DT, SHOOT);
    expect(p1.ev & EV.shot).toBe(EV.shot);
    expect(moment(p1)).toBe("shoot");
    for (let i = 0; i < 30 && p2.hp === 3; i += 1) {
      expect(p2.ev & EV.hit).toBe(0);
      world.step(DT, IDLE);
    }
    expect(p2.hp).toBe(2);
    expect(events.at(-1)).toMatchObject({ kind: "hit", team: 1, voice: "dot" });
    expect(p2.ev & EV.hit).toBe(EV.hit);
    expect(p2.ev & EV.ko).toBe(0);
    expect(p2.hitDir).toBe(1);
    expect(moment(p2)).toBe("hit");
    expect(p2.view.motion.state.flash).toBeGreaterThan(0.7); // white for a moment
    world.step(DT, IDLE);
    expect(p2.ev & EV.hit).toBe(0);
    faceOff(world, 1);
    shootAt(world, () => p2.ko > 0);
    expect(p2.ev & (EV.hit | EV.ko)).toBe(EV.hit | EV.ko);
    expect(moment(p2)).toBe("out");
    world.dispose();
  });

  it("a loud landing sets the land bit; a jump on the landing tick sets the jump bit only and keeps the sound", () => {
    for (const press of [false, true]) {
      const { world, events } = heroWorld();
      const { p1 } = world;
      Object.assign(p1, { x: 15, y: 0.1, vy: -12, onGround: false, coyote: 0 });
      world.step(DT, { ...IDLE, jumpEdge: press });
      expect(p1.ev & (EV.jump | EV.land)).toBe(press ? EV.jump : EV.land);
      expect(world.events.some((e) => e.kind === "land" && e.who === p1)).toBe(true);
      expect(events.some((e) => e.kind === "land" && e.team === 0 && e.voice === "hoop")).toBe(true);
      world.dispose();
    }
  });

  it("names the hero in the shot, jump, hit and knockout events", () => {
    const { world, events } = heroWorld({ random: () => 0.99 }); // the bot does not jump over the shot
    faceOff(world, 1);
    shootAt(world, () => world.p2.ko > 0);
    world.step(DT, { ...IDLE, jumpEdge: true });
    const voice = (kind) => events.filter((e) => e.kind === kind).map((e) => e.voice);
    expect(voice("shot")).toEqual(["hoop"]);
    expect(voice("jump")).toEqual(["hoop"]);
    expect(voice("ko")).toEqual(["dot"]); // the one that is out
    world.dispose();
  });

  it("the winner plays its win inside the knockout time and starts the next round idle", () => {
    vi.stubGlobal("window", {});
    vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
    const scene = new TowerScene();
    const world = createTowerWorld(PAIR, (kind, data) => scene.onWorldEvent(kind, data), { map: "tower", botRank: 0, makeRenderer: stubRenderer, random: seededRandom(7) });
    world.resize(891, 411, 1);
    Object.assign(scene, { world, width: 891, height: 411, round: 0, elapsed: 0, lightsOnAfter: 60, stats: { rounds: [], pickupKos: 0, lockers: 0, cleanRounds: 0, flares: 0 } });
    scene.resetInput();
    scene.startRound();
    const { p1, p2 } = world;
    const run = (done) => {
      let n = 0;
      for (; n < 3000 && !done(); n += 1) scene.update(DT, null);
      expect(n).toBeLessThan(3000);
      return n;
    };
    run(() => scene.phase === "play");
    faceOff(world, 1);
    scene.latch.shoot = true;
    run(() => scene.phase === "ko");
    run(() => moment(p1) === "win");
    expect(p2.ko).toBeGreaterThan(1.6);
    // In the time of the world, which runs slowly for a moment after a knockout.
    const down = p2.ko;
    run(() => moment(p1) !== "win");
    expect(down - p2.ko).toBeLessThanOrEqual(1.6 + 2 * DT);
    expect(scene.phase).toBe("ko");
    expect(p2.ko).toBeGreaterThan(0.001); // the loser is still down
    // A win that is still on when the round ends must not go on in the next one.
    world.setWinner(0);
    world.step(DT, IDLE);
    expect(moment(p1)).toBe("win");
    world.resetRound(1);
    for (const f of [p1, p2]) {
      expect(f.ev).toBe(EV.respawn);
      expect(moment(f)).toBe("idle");
    }
    world.step(DT, IDLE, false);
    expect(p1.ev | p2.ev).toBe(0);
    world.dispose();
  });

  it("a fighter wears the world of its look", () => {
    const world = { ...addThing(EMPTY_WORLD, "rocket"), colour: "coral", design: 2 };
    const m = heroWorld({}, [getHeroDef(heroLookId("dot", world)), getHeroDef("clunk")]);
    expect([m.world.p1.rig.state.world, m.world.p2.rig.state.world.things]).toEqual([world, []]);
    m.world.dispose();
  });

  it("the light limit of the dust finds its line in the toon shader of three.js", () => {
    const { world } = heroWorld();
    const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.toon.vertexShader, fragmentShader: THREE.ShaderLib.toon.fragmentShader };
    world.p1.view.dust.mesh.material.onBeforeCompile(shader);
    expect(shader.fragmentShader).toContain("diffuseColor.rgb * bodyCap");
    world.dispose();
  });

  // T-216: some GL drivers build a program only at its first draw; the hidden landing dust took 5 s on its first landing.
  it("the warm-up draws the hidden landing dust once before the match, then hides it again", () => {
    const shown = [];
    const world = createTowerWorld(PAIR, () => {}, {
      map: "tower", botRank: 3, random: seededRandom(7),
      makeRenderer: () => ({ ...stubRenderer(), render: (scene) => {
        const seen = new Set();
        scene.traverseVisible((n) => seen.add(n));
        shown.push(seen);
      } }),
    });
    expect(shown.length).toBeGreaterThanOrEqual(1); // before any frame of the match
    for (const f of world.fighters) {
      expect(shown[0].has(f.view.dust.mesh)).toBe(true);
      expect(f.view.dust.mesh.visible).toBe(false);
    }
    world.dispose();
  });

  it("a landing of either side goes out on the event bus with its voice", () => {
    vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
    const scene = new TowerScene();
    const sent = [];
    scene.game = { eventBus: { emit: (kind, data) => sent.push([kind, data]) } };
    const { world } = heroWorld();
    scene.world = world;
    for (const f of [world.p1, world.p2]) scene.onWorldEvent("land", { team: f.team, voice: f.def.id });
    expect(sent).toEqual([["land", { team: 0, voice: "hoop" }], ["land", { team: 1, voice: "dot" }]]);
    // the ringing SPIRE bell covers the rival's landing, not the player's own
    scene.world = { hud: () => ({ bellT: 2 }) };
    sent.length = 0;
    for (const team of [0, 1]) scene.onWorldEvent("land", { team, voice: "hoop" });
    expect(sent).toEqual([["land", { team: 0, voice: "hoop" }]]);
    world.dispose();
  });

  it("draws the steps of a rival with the tell mark of its hero, in the line of a plain ripple, and none for the own steps", () => {
    vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
    const draw = (defs, kind, from = ["p1", "p2"], count = 1) => {
      const { world } = heroWorld({}, defs);
      const scene = new TowerScene();
      Object.assign(scene, { world, width: 891, height: 411, phase: "play" });
      scene.resetInput();
      world.events.length = 0;
      for (const who of from) world.events.push({ x: 0, y: 0, kind, who: world[who], loud: false, t: 0.4 });
      const marks = [];
      let shapes = [];
      const ctx = new Proxy({}, { get: (o, k) => {
        if (k === "beginPath") return () => { shapes = []; };
        if (k === "stroke") return () => marks.push({ shapes, color: o.strokeStyle, width: o.lineWidth });
        if (["ellipse", "rect", "lineTo"].includes(k)) return () => shapes.push(k);
        return o[k] ?? (() => ({ width: 10 }));
      } });
      scene.drawHud(ctx);
      world.dispose();
      return marks.slice(0, count);
    };
    const plain = draw(DUO.map((def) => ({ ...def, member: { ...def.member, tellMark: undefined } })), "step"); // a def with no mark draws a ring
    const own = draw([getHeroDef("clunk"), getHeroDef("zip")], "step");
    expect(plain.map((m) => m.shapes)).toEqual([["ellipse"]]);
    expect(own.map((m) => [...new Set(m.shapes)])).toEqual([["lineTo"]]);
    expect(own.map(({ color, width }) => ({ color, width }))).toEqual(plain.map(({ color, width }) => ({ color, width })));
    expect(draw([getHeroDef("clunk"), getHeroDef("zip")], "shot").map((m) => m.shapes)).toEqual([["ellipse"]]);
    const ripples = (from) => draw(DUO, "shot", from, 99).filter((m) => m.shapes.includes("ellipse")).length;
    expect([ripples([]), ripples(["p1"]), ripples(["p2"])]).toEqual([0, 0, 1]);
  });

  it("lights: the own hero is dark but for its eyes until a light falls on it, the rival is not there; the outline is 2 px", () => {
    const { world } = heroWorld();
    const { p1, p2 } = world;
    const dark = () => [p1, p2].map((f) => f.rig.state.dark);
    world.setLit(true);
    world.step(DT, IDLE);
    expect([dark(), p2.rig.root.visible]).toEqual([[false, false], true]);
    world.setLit(false);
    p2.reveal = 0;
    Object.assign(p1, { x: 0, y: 0 }); // away from the lamps
    Object.assign(p2, { x: -15, y: 0 });
    world.step(DT, IDLE);
    expect(p2.rig.root.visible).toBe(true); // it leaves the eye a moment after the light does
    for (let i = 0; i < 30; i += 1) world.step(DT, IDLE);
    Object.assign(p2, { x: -15, y: 0, reveal: 0 });
    world.step(DT, IDLE);
    expect([dark(), p1.rig.root.visible, p2.rig.root.visible]).toEqual([[true, false], true, false]);
    faceOff(world);
    shootAt(world, () => p2.hp < 3);
    expect([p2.rig.root.visible, p2.rig.state.dark]).toEqual([true, false]); // a hit shows it, in its own colours
    for (const [w, h] of [[844, 390], [1782, 822]]) {
      world.resize(w, h, 1);
      world.render();
      for (const f of [p1, p2]) expect(f.rig.meshes[0].material.uniforms.uHull.value * world.view.px).toBeCloseTo(RULES.rimPx, 6);
    }
    expect([p1.rig.state.team, p2.rig.state.team]).toEqual([0, 1]);
    world.dispose();
  });

  it("passes reduceFlashing on: a hit is a quarter as white", () => {
    const { world } = heroWorld({ reduceFlashing: true });
    const { p1, p2 } = world;
    faceOff(world);
    world.setLit(false);
    world.step(DT, SHOOT);
    shootAt(world, () => p2.hp < 3);
    expect(p2.view.motion.state.flash).toBeGreaterThan(0);
    expect(p2.view.motion.state.flash).toBeLessThanOrEqual(0.25);
    world.dispose();
  });

  it("landing dust shows for a seen hero only, then goes away", () => {
    const { world } = heroWorld();
    world.setLit(false);
    const drop = (f, x) => Object.assign(f, { x, y: 0.1, vy: -12, onGround: false, climbing: null });
    for (const [f, x, seen] of [[world.p1, 15, true], [world.p2, -15, false]]) {
      drop(f, x);
      f.reveal = 0;
      world.step(DT, IDLE);
      expect(f.ev & EV.land).toBe(EV.land);
      expect(f.view.dust.mesh.visible).toBe(seen);
    }
    for (let i = 0; i < 40; i += 1) world.step(DT, IDLE);
    expect(world.p1.view.dust.mesh.visible).toBe(false);
    world.dispose();
  });

  it("holds the plain weapon, a pickup in its place, and the plain one again in the next round", () => {
    const { world } = heroWorld({ pickup: "wide" });
    const { p1, pickups } = world;
    const drawn = () => p1.rig.anchors.weapon.children.map((m) => [m.visible, m.geometry.index.count > 0]);
    expect([p1.rig.state.arm, drawn()]).toEqual(["base", [[true, true], [true, true]]]);
    Object.assign(p1, { x: pickups[0].x, y: pickups[0].y, vx: 0 });
    world.step(DT, IDLE);
    expect([p1.weapon, p1.rig.state.arm, drawn()]).toEqual(["wide", "wide", [[true, true], [true, true]]]);
    world.resetRound(0);
    expect(p1.rig.state.arm).toBe("base");
    world.dispose();
  });

  it("dispose frees what the match owns; the shared meshes let go of its renderer and are used again", () => {
    const { world, scene } = heroWorld();
    const freed = new Set();
    const own = new Set();
    const baked = new Set();
    const instanced = world.fighters.map((f) => f.view.dust.mesh);
    scene.traverse((n) => {
      for (const r of [n.geometry, n.material, instanced.includes(n) ? n : null]) {
        if (!r) continue;
        (r.userData.shared ? baked : own).add(r);
        r.addEventListener("dispose", () => freed.add(r));
      }
    });
    world.dispose();
    const empty = [...own].filter((r) => r.isBufferGeometry && !r.attributes.position); // the stand-in of a layer without a shape: never drawn
    expect(empty.length).toBeLessThanOrEqual(1);
    expect(own.size).toBeGreaterThan(20);
    expect([...own].filter((r) => !freed.has(r) && !empty.includes(r))).toEqual([]);
    expect(baked.size).toBeGreaterThan(3);
    expect([...baked].filter((r) => !freed.has(r))).toEqual([]);
    const next = heroWorld();
    const meshes = new Set();
    next.scene.traverse((n) => { if (n.geometry?.userData.shared) meshes.add(n.geometry); });
    expect([...meshes].filter((g) => baked.has(g)).length).toBeGreaterThan(3);
    next.world.dispose();
  });

  it("?fighters= picks heroes for the two sides; an unknown or missing name keeps the fighter of the menu", () => {
    const menu = [getHeroDef("gulp"), getHeroDef("ray")];
    expect(fighterDefs("?fighters=hoop,dot", menu)).toEqual(PAIR);
    expect(fighterDefs("?fps=1&fighters=clunk", menu)).toEqual([getHeroDef("clunk"), getHeroDef("ray")]);
    expect(fighterDefs("?fighters=nobody,zip", menu)).toEqual([getHeroDef("gulp"), getHeroDef("zip")]);
    expect(fighterDefs("", menu)).toEqual(menu);
    expect(fighterDefs(undefined, menu)).toEqual(menu);
  });
});

// The replay plays the moments again (T-204, DDC 8.1 item 5).
describe("replay with moments", () => {
  const DT = 1 / 60;
  const REPLAY_DT = DT * 0.85; // TowerScene passes a slowed dt
  const PAIR = [getHeroDef("hoop"), getHeroDef("dot")];
  const SHOOT = { ...IDLE, shootEdge: true };
  // What the motion shows after a tick or after a replayed frame.
  const shown = ({ view: { motion: { act, state } }, rig }) => ({
    moment: act, light: +state.light.toFixed(3), flash: +state.flash.toFixed(3), squash: +state.sq.toFixed(3), visible: rig.root.visible,
  });

  // A round of 1.6 s: the player runs, jumps, hits the bot once and knocks it out. Returns the live log per tick.
  // lead: ticks of standing still before it.
  function play(defs = PAIR, options = {}, lead = 0) {
    const game = muzzleWorld("tower", options, defs);
    const { world } = game;
    const { p1, p2 } = world;
    world.setLit(true); // both are drawn, as in the replay
    const place = (hp) => {
      Object.assign(p1, { x: 15, y: 0, vx: 0, vy: 0, facing: 1, shots: 3, cool: 0, onGround: true, climbing: null });
      Object.assign(p2, { x: 17, y: 0, vx: 0, vy: 0, facing: -1, onGround: true, climbing: null, hp, shots: 0, refill: 99 });
    };
    for (let i = 0; i < lead; i += 1) {
      place(3);
      world.step(DT, IDLE);
    }
    const log = [];
    for (let i = 0; i < 96; i += 1) {
      if (i === 0) place(3);
      if (i === 60) place(1);
      world.step(DT, i === 2 || i === 62 ? SHOOT : { ...IDLE, moveX: i > 20 && i < 40 ? -1 : 0, jumpEdge: i === 44 });
      if (p2.ko > 0 && !log.at(-1)?.bits[1].ko) world.setWinner(0);
      log.push({
        bits: world.fighters.map(({ ev, hitDir, reveal, ko, facing }) => ({ ev, hitDir, reveal: Math.max(0, reveal), ko: ko > 0, facing })),
        shown: world.fighters.map((f) => f.view.motion && shown(f)),
      });
    }
    return { ...game, log };
  }

  // Plays the replay to its end and logs each recorded frame as the two views get it.
  function replayOf(world, dt) {
    const frames = world.fighters.map((f) => {
      const list = [];
      const apply = f.view.applyReplayRow;
      f.view.applyReplayRow = (row, frameDt, first) => {
        apply(row, frameDt, first);
        list.push({ row: [...row], dt: frameDt, shown: f.view.motion && shown(f) });
      };
      return list;
    });
    world.startReplay(0, 0);
    let steps = 1;
    while (world.replayStep(dt)) steps += 1;
    return { frames, steps };
  }

  it("the rows carry the bits of their tick: shot, hit, jump, knockout, win, and the side and the light", () => {
    const { world, log } = play();
    const { frames } = replayOf(world, REPLAY_DT);
    for (const team of [0, 1]) {
      const rows = frames[team].slice(-log.length).map(({ row }) => readRow(row, createRigState()));
      expect(rows.map((r) => r.ev)).toEqual(log.map((t) => t.bits[team].ev));
      expect(rows.map((r) => r.hitDir)).toEqual(log.map((t) => t.bits[team].hitDir));
      expect(rows.map((r) => r.ko)).toEqual(log.map((t) => t.bits[team].ko));
      rows.forEach((r, i) => expect(r.reveal).toBeCloseTo(log[i].bits[team].reveal, 5));
    }
    const seen = (team) => log.reduce((all, t) => all | t.bits[team].ev, 0);
    expect(seen(0) & (EV.shot | EV.jump | EV.win)).toBe(EV.shot | EV.jump | EV.win);
    expect(seen(1) & (EV.hit | EV.ko)).toBe(EV.hit | EV.ko);
    world.dispose();
  });

  // 0.7: the speed of the match. 3: a step longer than a frame, so no bit may be lost between two draws.
  it.each([[0.7, false], [3, false], [0.7, true]])("at speed %s (reduceFlashing %s) each recorded frame shows what its tick showed, and a shot recoils once", (speed, reduceFlashing) => {
    const { world, log } = play(PAIR, { reduceFlashing });
    const { frames, steps } = replayOf(world, DT * speed);
    const live = log.map((t) => t.shown);
    for (const team of [0, 1]) {
      expect(new Set(frames[team].map((f) => f.dt.toFixed(6)))).toEqual(new Set(["0.001000", DT.toFixed(6)])); // the recorded dt
      expect(frames[team].slice(-log.length).map((f) => f.shown)).toEqual(live.map((t) => t[team]));
    }
    expect(steps / frames[0].length).toBeCloseTo(1 / speed, 1);
    // Two shots in the round: two starts of the shoot moment, not one per draw.
    const starts = frames[0].filter((f, i, all) => f.shown.moment === "shoot" && all[i - 1].shown.moment !== "shoot");
    expect(starts).toHaveLength(2);
    expect(frames[1].some((f) => f.shown.moment === "hit")).toBe(true);
    expect(frames[1].at(-1).shown.moment).toBe("out");
    expect(frames[0].at(-1).shown.moment).toBe("win");
    world.dispose();
  });

  it("draws between two recorded frames", () => {
    const { world } = play();
    const { p1 } = world;
    world.startReplay(0, 0);
    let drawn = p1.rig.root.position.x;
    let between = 0;
    while (world.replayStep(DT / 4)) {
      world.render(0);
      const { x } = p1.rig.root.position;
      if (x < drawn - 1e-4 && x > p1.x + 1e-4) between += 1; // on its way to the place of the frame
      drawn = x;
    }
    expect(between).toBeGreaterThan(30); // the run to the left: 19 frames, 3 of 4 draws between two of them
    world.dispose();
  });

  it("starts from rest: no win, knockout, light or dust of the live round is left", () => {
    // The start of the round, with its respawn bit, is older than the recording.
    const { world } = play(PAIR, {}, 240);
    const { p1, p2 } = world;
    Object.assign(p1, { y: 0.1, vy: -12, onGround: false });
    world.step(DT, IDLE);
    expect(p1.view.dust.mesh.visible).toBe(true);
    expect([p1, p2].map((f) => f.view.motion.act)).toEqual(["win", "out"]);
    world.startReplay(0, 0);
    world.replayStep(REPLAY_DT);
    for (const f of [p1, p2]) {
      expect(f.view.motion.act).toBe("idle");
      expect(f.view.motion.state).toMatchObject({ light: 0, flash: 0 });
      expect(f.view.dust.mesh.visible).toBe(false);
    }
    world.dispose();
  });

  it("dust of a replay that is skipped does not show in the next round", () => {
    const { world } = play();
    Object.assign(world.p1, { y: 0.1, vy: -12, onGround: false });
    world.step(DT, IDLE);
    expect(world.p1.view.dust.mesh.visible).toBe(true);
    world.resetRound(1);
    expect(world.p1.view.dust.mesh.visible).toBe(false);
    world.dispose();
  });

  it("a bot that wins stands still for its win: no walk and no shot during the knockout", () => {
    const { world, events } = muzzleWorld("tower", {}, PAIR);
    const { p1, p2 } = world;
    world.setLit(true);
    Object.assign(p1, { x: 15, y: 0, vx: 0, hp: 1 });
    Object.assign(p2, { x: 18, y: 0, vx: 0, vy: 0, facing: -1, onGround: true, climbing: null, shots: 3, cool: 0 });
    for (let i = 0; i < 300 && p1.ko <= 0; i += 1) world.step(DT, IDLE);
    expect(p1.ko).toBeGreaterThan(0);
    world.setWinner(1);
    for (let i = 0; i < 8; i += 1) world.step(DT, IDLE); // it brakes
    const { x } = p2;
    const shots = events.filter((e) => e.kind === "shot").length;
    while (p1.ko > 0.2) {
      world.step(DT, IDLE);
      expect([p2.x, p2.vx, p2.view.motion.act]).toEqual([x, 0, "win"]);
    }
    expect(events.filter((e) => e.kind === "shot")).toHaveLength(shots);
    world.dispose();
  });
});

// The world steps at 60 ticks per second and draws between the last two ticks (T-205, DDC 4.5).
describe("draw between ticks", () => {
  const DT = 1 / 60;
  const PAIR = [getHeroDef("hoop"), getHeroDef("dot")];
  const RUN_RIGHT = { ...IDLE, moveX: 1 };
  const SHOOT = { ...IDLE, shootEdge: true };
  const mid = (a, b, k) => a + (b - a) * k;
  beforeEach(() => {
    vi.stubGlobal("window", { requestAnimationFrame: () => 1 });
    vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
  });
  afterEach(() => vi.unstubAllGlobals());

  // A world whose stub renderer keeps the last scene and camera it was given: what the player sees.
  function drawnWorld(defs = PAIR, options = {}, onEvent = () => {}) {
    const seen = {};
    const world = createTowerWorld(defs, onEvent, {
      map: "tower", botRank: 0, random: seededRandom(7), ...options,
      makeRenderer: () => ({ ...stubRenderer(), render: (scene, camera) => Object.assign(seen, { scene, camera }) }),
    });
    world.resize(891, 411, 1);
    world.resetRound(0);
    const { p1, p2 } = world;
    // On the ground floor between two crates, in the middle of the tower: the camera follows both ways.
    const start = () => {
      Object.assign(p1, { x: -5, y: 0, vx: 0, vy: 0, facing: 1, shots: 3, cool: 0, onGround: true, climbing: null });
      Object.assign(p2, { shots: 0, refill: 99, cool: 99 });
    };
    start();
    // The shots in the scene: flat glowing balls at z 0.4.
    const shots = () => seen.scene.children.filter((o) => o.isMesh && o.visible && o.position.z === 0.4);
    const self = () => seen.scene.children.find((o) => o.isPointLight); // selfLight is the first one
    const read = (alpha) => {
      world.render(alpha);
      return {
        fighter: [p1.rig.root.position.x, p1.rig.root.position.y], camera: [seen.camera.position.x, seen.camera.position.y],
        light: [self().position.x, self().position.y], shots: shots().map((m) => [m.position.x, m.position.y]),
      };
    };
    return { world, p1, p2, seen, read, shots, start };
  }
  // The pose of a hero is kept in 32-bit numbers: a millionth of a unit.
  const near = (got, want) => got.forEach((v, i) => expect(v).toBeCloseTo(want[i], 5));

  it.each([["hoop and dot", PAIR], ["clunk and zip", [getHeroDef("clunk"), getHeroDef("zip")]]])("alpha 0, 0.5 and 1: fighter, own light, shot and camera (%s)", (_, defs) => {
    const { world, p1, read } = drawnWorld(defs);
    world.setLit(false);
    world.step(DT, { ...RUN_RIGHT, shootEdge: true });
    for (let i = 0; i < 12; i += 1) world.step(DT, { ...RUN_RIGHT, jumpEdge: i === 6 });
    const before = read(1);
    const was = [p1.x, p1.y];
    world.step(DT, RUN_RIGHT);
    const after = read(1);
    expect(before.shots).toHaveLength(1);
    expect(after.fighter[0] - before.fighter[0]).toBeCloseTo(7 * DT, 2);
    expect(after.fighter[1]).not.toBe(before.fighter[1]);
    expect(after.shots[0][0] - before.shots[0][0]).toBeCloseTo(WEAPONS.base.speed * DT, 9);
    expect(after.camera[0]).toBeGreaterThan(before.camera[0]);
    near(before.fighter, was);
    near(after.fighter, [p1.x, p1.y]);
    near(after.light, [p1.x, p1.y + 1.3]);
    for (const alpha of [0, 0.5, 1]) {
      const now = read(alpha);
      for (const what of ["fighter", "light", "camera"]) near(now[what], before[what].map((v, i) => mid(v, after[what][i], alpha)));
      near(now.shots[0], before.shots[0].map((v, i) => mid(v, after.shots[0][i], alpha)));
    }
    world.dispose();
  });

  it("drawing changes no state of the game", () => {
    const run = (draws) => {
      const { world, read } = drawnWorld();
      const log = [];
      for (let i = 0; i < 240; i += 1) {
        world.step(DT, scriptedInput(i));
        for (const alpha of draws) read(alpha);
        log.push(world.fighters.map(({ x, y, vx, vy, facing, hp, reveal }) => [x, y, vx, vy, facing, hp, reveal]));
      }
      world.dispose();
      return log;
    };
    expect(run([0, 0.5, 0.9])).toEqual(run([]));
  });

  it("a shot starts at the muzzle and a new round starts at its own place", () => {
    const { world, p1, read } = drawnWorld();
    world.step(DT, SHOOT);
    near(read(0).shots[0], [p1.x + RULES.muzzle.x, p1.y + RULES.muzzle.y]);
    for (let i = 0; i < 20; i += 1) world.step(DT, RUN_RIGHT);
    world.resetRound(1);
    const [start, end] = [read(0), read(1)];
    near(start.fighter, [p1.spawn.x, p1.spawn.y]);
    for (const what of ["fighter", "light", "camera"]) start[what].forEach((v, i) => expect(v).toBeCloseTo(end[what][i], 3));
    world.dispose();
  });

  it("toScreen uses the drawn camera: a running player keeps its place on the screen between two ticks", () => {
    const { world, p1, seen } = drawnWorld();
    for (let i = 0; i < 20; i += 1) world.step(DT, RUN_RIGHT);
    for (const alpha of [0, 0.25, 0.5, 1]) {
      world.render(alpha);
      const [x, y] = world.toScreen(seen.camera.position.x, seen.camera.position.y);
      near([x, y], [world.view.width / 2, world.view.height / 2]);
      near([p1.drawX, p1.drawY], [p1.rig.root.position.x, p1.rig.root.position.y]);
    }
    world.dispose();
  });

  it("the light of a flare in flight stays on the drawn flare", () => {
    const { world, p1, seen, read, shots } = drawnWorld();
    world.setLit(false);
    Object.assign(p1, { weapon: "flare", uses: 1 });
    world.step(DT, SHOOT);
    for (let i = 0; i < 6; i += 1) world.step(DT, IDLE);
    const xs = [0, 0.5, 1].map((alpha) => {
      read(alpha);
      const [flare] = shots();
      const light = seen.scene.children.filter((o) => o.isPointLight).find((l) => l.intensity === 14);
      near([light.position.x, light.position.y], [flare.position.x, flare.position.y]);
      return flare.position.x;
    });
    expect(xs[1]).toBeCloseTo((xs[0] + xs[2]) / 2, 9);
    expect(xs[2] - xs[0]).toBeCloseTo(WEAPONS.flare.speed * DT, 9);
    world.dispose();
  });

  it("a swinging lamp and its light draw between ticks too", () => {
    const { world, seen } = drawnWorld();
    world.setLit(false);
    const lamp = world.lamps.items[0];
    world.lamps.onBullet({ x: lamp.x, y: lamp.y + 1 }, lamp.x, lamp.y + 1);
    Object.assign(lamp, { angle: 0.2, vel: 1 });
    world.step(DT, IDLE);
    const bulb = new THREE.Vector3();
    const angles = [0, 0.5, 1].map((alpha) => {
      world.render(alpha);
      lamp.bulb.getWorldPosition(bulb);
      const light = seen.scene.children.filter((o) => o.isPointLight).find((l) => l.intensity === 26);
      near([light.position.x, light.position.y], [bulb.x, bulb.y]);
      return lamp.pivot.rotation.z;
    });
    near(angles, [0.2, (0.2 + lamp.angle) / 2, lamp.angle]);
    expect(lamp.angle).not.toBe(0.2);
    world.dispose();
  });

  // The match scene on a display schedule: the real Game.loop, the real TowerScene.render with a canvas that keeps its arcs.
  function match(hz) {
    const scene = new TowerScene();
    const game = drawnWorld(PAIR, { random: () => 0.99 }, (kind, data) => scene.onWorldEvent(kind, data)); // the bot does not jump over a shot
    const { world } = game;
    Object.assign(scene, {
      world, width: 891, height: 411, round: 0, elapsed: 0, lightsOnAfter: 60, stats: { rounds: [], pickupKos: 0, lockers: 0, cleanRounds: 0, flares: 0 },
    });
    scene.resetInput();
    scene.startRound();
    const arcs = [];
    const ctx = new Proxy({}, {
      get: (_, key) => (key === "arc" ? (x, y, r) => arcs.push({ x, y, r }) : () => ({ width: 10, addColorStop() {} })), set: () => true,
    });
    const log = [];
    const loop = {
      running: true, accumulator: 0, lastTime: 0, fixedStepMs: 1000 / 60, trackFps() {},
      handleLoopError: (error) => { throw error; },
      update: (dt) => scene.update(dt, loop),
      render(alpha) {
        arcs.length = 0;
        scene.render(ctx, alpha, loop);
        const { seen } = game;
        log.push({
          phase: scene.phase, camera: seen.camera.position.x, fighter: world.p1.rig.root.position.x, dot: arcs.find((a) => a.r === 3.6)?.x,
          rival: world.p2.rig.root.position.x, shots: game.shots().map((m) => m.position.x),
        });
      },
    };
    const frames = (n) => {
      for (let i = 0; i < n; i += 1) Game.prototype.loop.call(loop, loop.lastTime + 1000 / hz);
    };
    const until = (done) => {
      for (let i = 0; i < 5000 && !done(); i += 1) frames(1);
      expect(done()).toBe(true);
    };
    until(() => scene.phase === "play");
    game.start();
    log.length = 0;
    return { ...game, scene, frames, until, log };
  }
  const steps = (values) => values.slice(1).map((v, i) => v - values[i]);

  it.each([60, 120, 144])("at %s Hz the camera, the fighter, its map dot and the shot move in every frame, evenly", (hz) => {
    const { world, scene, frames, log } = match(hz);
    scene.keys.add("ArrowRight");
    scene.latch.shoot = true;
    frames(Math.round(hz * 0.45));
    const flying = log.filter((f) => f.shots.length).map((f) => f.shots[0]);
    expect(flying.length).toBeGreaterThan(hz * 0.4);
    const full = WEAPONS.base.speed / hz;
    for (const d of steps(flying)) expect(d).toBeCloseTo(full, 6);
    const running = log.slice(Math.ceil(hz * 0.15)); // at full speed
    for (const d of steps(running.map((f) => f.fighter))) expect(d).toBeCloseTo(7 / hz, 6);
    for (const what of ["camera", "dot"]) for (const d of steps(running.map((f) => f[what]))) expect(d).toBeGreaterThan(1e-4);
    world.dispose();
  });

  it("a pause holds the picture still at 120 Hz", () => {
    const { world, scene, frames, log } = match(120);
    scene.keys.add("ArrowRight");
    for (const before of [30, 1]) { // a pause after either kind of frame
      frames(before);
      const last = log.at(-1);
      scene.paused = true;
      log.length = 0;
      frames(7);
      expect(log.map(({ camera, fighter }) => [camera, fighter])).toEqual(log.map(() => [last.camera, last.fighter]));
      scene.paused = false;
    }
    world.dispose();
  });

  it("the picture never steps back after a pause at 144 Hz", () => {
    const { world, scene, frames, log } = match(144);
    scene.keys.add("ArrowRight");
    frames(20);
    for (let held = 1; held <= 12; held += 1) {
      scene.paused = true;
      frames(held);
      scene.paused = false;
      frames(3);
    }
    for (const d of steps(log.map((f) => f.fighter))) expect(d).toBeGreaterThanOrEqual(0);
    world.dispose();
  });

  // The player runs and shoots the bot out; the replay of that round, as the scene plays it.
  function replayed(hz) {
    const game = match(hz);
    const { world, p1, p2, scene, frames, until, log } = game;
    Object.assign(p2, { x: 4, y: 0, vx: 0, vy: 0, onGround: true, climbing: null, hp: 1 });
    scene.keys.add("ArrowRight");
    scene.latch.shoot = true;
    until(() => scene.phase === "ko");
    const rows = [];
    const apply = p1.view.applyReplayRow;
    p1.view.applyReplayRow = (row, dt, first) => {
      rows.push(row);
      apply(row, dt, first);
    };
    until(() => scene.phase === "replay");
    log.length = 0;
    until(() => scene.phase === "intro");
    return { world, rows, log: log.filter((f) => f.phase === "replay"), frames };
  }

  it.each([60, 120])("the replay at %s Hz: fighter, shot and camera move in every frame, each recorded frame plays once", (hz) => {
    const { world, rows, log } = replayed(hz);
    expect(new Set(rows).size).toBe(rows.length);
    const flying = log.filter((f) => f.shots.length).map((f) => f.shots[0]);
    expect(flying.length).toBeGreaterThan(hz * 0.2);
    const full = (WEAPONS.base.speed * 0.85) / hz; // REPLAY_SPEED
    for (const d of steps(flying)) expect(d).toBeCloseTo(full, 3);
    const from = log.findIndex((f) => f.shots.length);
    const running = log.slice(from + Math.ceil(hz * 0.25), from + Math.ceil(hz * 0.45));
    for (const d of steps(running.map((f) => f.fighter))) expect(d).toBeCloseTo((7 * 0.85) / hz, 3);
    for (const d of steps(running.map((f) => f.camera))) expect(Math.abs(d)).toBeGreaterThan(1e-4);
    world.dispose();
  });

  it("the replay at 60 Hz and at 120 Hz shows the same recorded frames", () => {
    const [a, b] = [60, 120].map((hz) => replayed(hz));
    const rows = ({ rows: list }) => list.map((r) => [...r]);
    expect(rows(a).length).toBeGreaterThan(60);
    expect(rows(b).slice(-60)).toEqual(rows(a).slice(-60));
    a.world.dispose();
    b.world.dispose();
  });

  it("two shots in the replay keep their own path when the first one ends", () => {
    const { world, read, p1 } = drawnWorld();
    world.setLit(true);
    for (let i = 0; i < 60; i += 1) {
      p1.cool = Math.min(p1.cool, 6 * DT); // a shot each 7 ticks or so
      world.step(DT, i < 20 ? SHOOT : IDLE);
    }
    world.startReplay(0, 0);
    const perDraw = (WEAPONS.base.speed * DT) / 2;
    let last = read(0).shots.map(([x]) => x);
    let most = 0;
    let ended = 0;
    while (world.replayStep(DT / 2)) {
      const now = read(0).shots.map(([x]) => x);
      most = Math.max(most, now.length);
      if (now.length < last.length) ended += 1;
      // Each shot moved on from its own last place; a new one starts at the muzzle.
      for (const x of now) if (x > p1.x + RULES.muzzle.x + perDraw + 0.01) expect(Math.min(...last.map((was) => Math.abs(x - was - perDraw)))).toBeLessThan(1e-3);
      last = now;
    }
    expect(most).toBeGreaterThan(1);
    expect(ended).toBeGreaterThan(1);
    world.dispose();
  });

  it("the first drawn frame of a replay shows its first recorded place", () => {
    const { world, p1, read } = drawnWorld();
    const { x, y } = p1.spawn;
    for (let i = 0; i < 60; i += 1) world.step(DT, RUN_RIGHT);
    world.startReplay(0, 0);
    near(read(0.5).fighter, [x, y]);
    near([p1.drawX, p1.drawY], [x, y]);
    world.dispose();
  });
});

// T-217: the player's hero wears its night lights in the match when the switch is on (DDC 7.9); the bot never does, also
// when it is the same hero. Cosmetic only: the same input and seed give the same match. T-216: the scene reads the
// save once and passes `glowUp` to the world, so the rig wears the look from the first frame and no tick reads the save.
describe("night lights in the match", () => {
  it.each(FAMILY.map((c) => [c.id]))("lights the towns on the player's %s and leaves the bot plain", (id) => {
    for (const on of [true, false]) {
      const { world } = muzzleWorld("tower", { glowUp: on }, [getHeroDef(id), getHeroDef(id)]);
      expect([world.p1.rig.state.glowUp, world.p2.rig.state.glowUp], `${id} ${on} before the first step`).toEqual([on, false]);
      world.step(1 / 60, IDLE);
      expect([world.p1.rig.state.glowUp, world.p2.rig.state.glowUp], `${id} ${on}`).toEqual([on, false]);
      expect([world.p1, world.p2].map((f) => f.rig.meshes[1].material.uniforms.uNight.value)).toEqual([Number(on), 0]);
      world.dispose();
    }
  });

  it("plays the same match with the night lights on and off", () => {
    const run = (on) => {
      const { world } = muzzleWorld("spire", { glowUp: on }, [getHeroDef("hoop"), getHeroDef("dot")]);
      const log = [];
      for (let i = 0; i < 300; i += 1) {
        world.step(1 / 60, { ...IDLE, moveX: i % 120 < 60 ? 1 : -1, jumpEdge: i % 45 === 0, shootEdge: i % 30 === 0 });
        log.push(world.fighters.flatMap((f) => [f.x, f.y, f.hp, f.shots, f.ko, f.score]));
      }
      const look = world.p1.rig.state.glowUp;
      world.dispose();
      return { log, look };
    };
    const [on, off] = [run(true), run(false)];
    expect([on.look, off.look]).toEqual([true, false]);
    expect(on.log).toEqual(off.log);
  });

  // The wiring: save -> TowerScene.onEnter -> createTowerWorld -> the player's rig. A fresh module graph with the world
  // module wrapped, so the scene's own import records the options and draws with the stub renderer.
  it("the match scene reads the saved switch once and the player's hero wears it from the first frame, with the upgrades of this match", async () => {
    const asked = [];
    vi.resetModules();
    vi.doMock("../src/tower/towerWorld.js", async (real) => {
      const m = await real();
      return { ...m, createTowerWorld: (defs, onEvent, opts) => { asked.push(opts); return m.createTowerWorld(defs, onEvent, { ...opts, makeRenderer: stubRenderer }); } };
    });
    try {
      const store = new Map();
      vi.stubGlobal("localStorage", { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) });
      vi.stubGlobal("window", { location: { search: "" }, addEventListener() {}, removeEventListener() {}, requestAnimationFrame: () => 1 });
      const { TowerScene: Scene } = await import("../src/scenes/TowerScene.js");
      const P = await import("../src/config/progress.js");
      const enter = (glowUps) => {
        const base = P.createProgress();
        P.saveProgress({ ...base, tutorialDone: true, wins: 20, heroWins: { clunk: 10 }, glowUps, equipped: { ...base.equipped, hero: "clunk" } });
        const scene = new Scene();
        scene.onEnter({ viewWidth: 891, viewHeight: 411, dpr: 1, sceneData: {} }, { payload: { map: "tower" } });
        const { p1, p2 } = scene.world;
        const seen = [p1.def.id, p1.rig.state.glowUp, p2.rig.state.glowUp, asked.at(-1).glowUp];
        scene.onExit();
        return seen;
      };
      expect(enter(["clunk"])).toEqual(["clunk", true, false, true]); // switch ON
      expect(enter([])).toEqual(["clunk", false, false, false]); // switch OFF

      // The upgrades: the bought ones on a level and in a duel, none in the Daily, those of the link in a challenge. The
      // result says which it was, so a challenge sent from there is the same match.
      const bought = { power: 3, charge: 3, hearts: 1, speed: 3 };
      const sent = { power: 1, charge: 0, hearts: 0, speed: 2 };
      const none = { power: 0, charge: 0, hearts: 0, speed: 0 };
      const duel = { map: "tower", botHero: "zip", botRank: 1, twist: null, score: [3, 1], rounds: [true, false, true, true] };
      const playWith = (payload) => {
        const base = P.createProgress();
        P.saveProgress({ ...base, tutorialDone: true, upgrades: { dot: bought } });
        const scene = new Scene();
        const went = [];
        const game = { viewWidth: 891, viewHeight: 411, dpr: 1, sceneData: {}, switchScene: (name, result) => went.push([name, result.upgrades]) };
        scene.onEnter(game, { payload });
        const { maxHp, speed } = scene.world.p1;
        const { value, chargeSeconds } = asked.at(-1).kit;
        scene.world.p1.score = 3;
        scene.finish(game);
        scene.onExit();
        return [maxHp, speed, value, chargeSeconds, ...went];
      };
      expect(playWith({ map: "tower" })).toEqual([6, 1.12, 3.2, 10, ["game_over", bought]]);
      expect(playWith({ level: 1 })).toEqual([6, 1.12, 3.2, 10, ["game_over", bought]]);
      expect(playWith({ daily: true })).toEqual([5, 1, 2, 16, ["game_over", none]]);
      expect(playWith({ challenge: duel })).toEqual([5, 1, 2, 16, ["game_over", none]]);
      expect(playWith({ challenge: { ...duel, upgrades: sent } })).toEqual([5, 1.08, 2.4, 16, ["game_over", sent]]);
    } finally {
      vi.doUnmock("../src/tower/towerWorld.js");
      vi.resetModules();
      vi.unstubAllGlobals();
    }
  });
});
