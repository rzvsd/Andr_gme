// The superpowers in the real match world (src/tower/powerMoves.js): what each one does to the hero, the rivals and the shots.
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { EMPTY_INPUT, createTowerWorld } from "../src/tower/towerWorld.js";
import { FAMILY } from "../src/hero/dots/family/index.js";
import { loadMesh } from "../src/hero/dots/load.js";
import { ROSTER } from "../src/hero/roster.js";
import { kitOf } from "../src/config/powers.js";
import { MOVES, wayTo } from "../src/tower/powerMoves.js";
import { getHeroDef } from "../src/scenes/versus/versusHeroLayer.js";
import { seededRandom } from "../src/config/progress.js";
import { FIGHTER } from "../src/tower/towerData.js";

const DT = 1 / 60;
const stub = () => ({ domElement: {}, info: { render: { calls: 0, triangles: 0 }, programs: [] }, compile() {}, render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, forceContextLoss() {} });

beforeAll(async () => {
  vi.stubGlobal("fetch", async (url) => {
    const file = readFileSync(new URL(`../src/hero/dots/baked/${String(url).split("/").at(-1)}`, import.meta.url));
    return { ok: true, arrayBuffer: async () => file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) };
  });
  await Promise.all([...FAMILY.map((m) => m.id), "things", "arms"].map((id) => loadMesh(id, "small")));
  vi.unstubAllGlobals();
});

// A round on the ground floor of TOWER: the hero at x -6 looks right, the rival stands `gap` to the right.
function duel(hero, { steps, gap = 4, map = "tower", kit } = {}) {
  const events = [];
  const world = createTowerWorld([getHeroDef(hero), getHeroDef(hero === "dot" ? "hoop" : "dot")], (kind, data) => events.push([kind, data]), {
    map, kit: kit === undefined ? kitOf({ upgrades: { [hero]: steps } }, hero) : kit, makeRenderer: stub, random: seededRandom(7),
  });
  world.resize(844, 390, 1);
  world.resetRound(0);
  world.setLit(false);
  const { p1, p2 } = world;
  Object.assign(p1, { x: -6, y: 0, facing: 1, climbing: null, onGround: true });
  Object.assign(p2, { x: -6 + gap, y: 0, facing: -1, climbing: null, onGround: true });
  p2.skill = { ...p2.skill, reaction: 99, pickupChance: 0, dodge: 0 }; // it does not shoot by itself
  const run = (seconds, input = EMPTY_INPUT) => {
    for (let t = 0; t < seconds; t += DT) world.step(DT, input);
  };
  const fill = () => {
    while (world.power.charge < 1) world.power.landed();
  };
  const press = () => {
    fill();
    world.step(DT, { ...EMPTY_INPUT, powerEdge: true });
  };
  return { world, p1, p2, events, run, fill, press };
}

describe("superpowers", () => {
  it("gives every hero of the roster one power, and a world without a kit none", () => {
    expect(Object.keys(MOVES).sort()).toEqual([...ROSTER.map((c) => c.id), "bite", "mochi", "hush"].sort()); // Bite, Mochi and Hush are new in LIGHTS OUT!
    const { world } = duel("dot", { kit: null });
    expect(world.power).toBeNull();
    expect([world.p1.maxHp, world.p1.speed]).toEqual([FIGHTER.hp, 1]);
    world.dispose();
  });

  it.each(ROSTER.map((c) => [c.id]))("%s: works only with a full ring, once, and is over by itself", (id) => {
    const { world, events, run, fill, press } = duel(id);
    expect(world.power.charge).toBeLessThan(1);
    world.step(DT, { ...EMPTY_INPUT, powerEdge: true });
    expect(world.power.running).toBe(false);
    fill();
    press();
    expect([world.power.running, world.power.charge]).toEqual([true, 0]);
    world.step(DT, { ...EMPTY_INPUT, powerEdge: true });
    expect(events.filter(([kind]) => kind === "power")).toEqual([["power", { team: 0, hero: id, name: `power_${id}` }]]);
    run(5);
    expect(world.power.running).toBe(false);
    expect(world.power.replayState()).toBeNull(); // no drawn part stays
    world.resetRound(1);
    expect([world.p1.safe, world.p2.asleep, world.p2.blind, world.isLit()]).toEqual([0, 0, 0, false]);
    world.dispose();
  });

  // Upgrades have no end (A-381): far steps, from a save or a friend's link, still play in the match.
  it.each(ROSTER.map((c) => [c.id]))("%s: plays its power with far upgrade steps", (id) => {
    for (const st of [4, 40, 9999]) {
      const { world, run, press } = duel(id, { steps: { power: st, charge: st, hearts: 95, speed: st } });
      press();
      expect(world.power.running, `${id} ${st}`).toBe(true);
      expect(() => run(6)).not.toThrow();
      expect(world.power.running).toBe(false);
      world.dispose();
    }
  });

  it("fills the ring with time and faster with hits, and says once that it is ready", () => {
    const { world, events, run } = duel("dot", { gap: 14 });
    const from = world.power.charge;
    run(2);
    expect(world.power.charge - from).toBeCloseTo(2 / 16, 1);
    const before = world.power.charge;
    world.power.landed();
    expect(world.power.charge).toBeGreaterThan(before + 0.05);
    world.p2.ko = 0;
    world.p1.safe = 99; // T-460: the robot locks on to a hero who stands, and this one stands; the ring needs the round on
    run(16);
    expect(world.power.charge).toBe(1);
    expect(events.filter(([kind]) => kind === "power_ready")).toHaveLength(1);
    world.dispose();
  });

  it.each([["clunk", 3, 0.7], ["zip", 4, 0.5], ["hoop", 4, 0.4], ["nova", 4, 0.8]])("%s hits a rival %s m away once with the first pass", (id, gap, seconds) => {
    const { world, p1, p2, press, run } = duel(id, { gap });
    press();
    run(seconds);
    expect(p2.hp).toBe(p2.maxHp - 1);
    expect(p1.hp).toBe(p1.maxHp);
    world.dispose();
  });

  it.each([["clunk", 9], ["zip", 12], ["hoop", 13]])("%s does not reach a rival %s m away", (id, gap) => {
    const { world, p2, press, run } = duel(id, { gap });
    p2.asleep = 9;
    press();
    run(2);
    expect(p2.hp).toBe(p2.maxHp);
    world.dispose();
  });

  it("Dot's shield stops every shot, Gulp's hole eats them and gives a shot back", () => {
    for (const id of ["dot", "gulp"]) {
      const { world, p1, p2, press, run } = duel(id, { gap: 9 });
      press();
      p1.shots = 1;
      p2.asleep = 0;
      p2.skill = { ...p2.skill, reaction: 0, shootEvery: 0.2, hesitate: 0, range: 20, sight: 20 };
      world.setLit(true);
      run(1.5);
      expect(p1.hp, id).toBe(p1.maxHp);
      if (id === "gulp") expect(p1.shots).toBeGreaterThan(1);
      world.dispose();
    }
  });

  it("Nap puts close rivals to sleep; a hit wakes them; far ones stay awake", () => {
    const near = duel("nap");
    near.press();
    const x = near.p2.x;
    near.run(1);
    expect(near.p2.asleep).toBeGreaterThan(0);
    expect(near.p2.x).toBeCloseTo(x, 1);
    near.p1.shots = 3;
    near.world.step(DT, { ...EMPTY_INPUT, shootEdge: true });
    near.run(0.6);
    expect([near.p2.hp, near.p2.asleep]).toEqual([near.p2.maxHp - 1, 0]);
    near.world.dispose();
    const far = duel("nap", { gap: 9 });
    far.press();
    expect(far.p2.asleep).toBe(0);
    far.world.dispose();
  });

  it("Ray lights the arena for its seconds and rivals cannot shoot in them", () => {
    const { world, p1, p2, press, run } = duel("ray", { gap: 6 });
    p2.skill = { ...p2.skill, reaction: 0, shootEvery: 0.2, hesitate: 0, range: 20, sight: 20 };
    press();
    expect(world.isLit()).toBe(true);
    run(2.3);
    expect(p1.hp).toBe(p1.maxHp);
    run(0.4);
    expect(world.isLit()).toBe(false);
    world.setLit(true); // the lights of the scene stay on when the sun goes
    run(0.1);
    expect(world.isLit()).toBe(true);
    world.dispose();
  });

  it("Gulp pulls a rival to the hole, out of its locker too", () => {
    const { world, p2, press, run } = duel("gulp", { gap: 8 });
    p2.asleep = 9;
    press();
    run(1.5);
    expect(p2.x).toBeCloseTo(-3, 1); // from x 2 to the hole, 3 m before the place where the hero stood
    world.dispose();
  });

  it("Bite's teeth bite the first rival once, stop where the power ends, and eat shots on their way", () => {
    // Classic draws no Bite; the power is asked for by its hero.
    const kit = { hero: "bite", value: 7, chargeSeconds: 16, hearts: 0, speed: 1 };
    const near = duel("dot", { gap: 5, kit });
    near.press();
    near.run(1.2);
    expect(near.p2.hp).toBe(near.p2.maxHp - 1);
    expect(near.world.power.running).toBe(false);
    near.world.dispose();
    const far = duel("dot", { gap: 11, kit });
    far.p2.asleep = 9;
    far.press();
    far.run(1.5);
    expect(far.p2.hp).toBe(far.p2.maxHp);
    far.world.dispose();
    const { stops } = MOVES.bite;
    const m = { k: MOVES.bite.k, x: 0, y: 1, chew: 0, f: { shots: 1, maxShots: 3 } };
    expect(stops(m, { x: 0.5, y: 1 }, 2, 1)).toBe(true);
    expect(m.f.shots).toBe(2);
    expect(stops({ ...m, chew: 0.2 }, { x: 0.5, y: 1 }, 2, 1)).toBe(false); // shut, they eat nothing
  });

  it("Hush is gone but for his smile: no shot finds him, rivals cannot shoot, and the light that brings him back hurts who is near", () => {
    const kit = { hero: "hush", value: 2, chargeSeconds: 16, hearts: 0, speed: 1 };
    const { world, p1, p2, press, run } = duel("dot", { gap: 2, kit });
    press();
    run(0.5);
    expect([p1.rig.root.visible, p1.safe > 0, p2.blind > 0, p2.hp]).toEqual([false, true, true, p2.maxHp]);
    Object.assign(p2, { x: p1.x + 2, y: p1.y, asleep: 9 });
    run(1.7);
    expect(p2.hp).toBe(p2.maxHp - 1);
    run(0.5);
    expect([p1.rig.root.visible, world.power.running]).toEqual([true, false]);
    world.dispose();
  });

  it("Mochi's caps stand on the floor around her, light up, and pop under a rival who is near", () => {
    const kit = { hero: "mochi", value: 3, chargeSeconds: 16, hearts: 0, speed: 1 };
    const near = duel("dot", { gap: 4, kit });
    near.p2.asleep = 9;
    near.press();
    near.run(0.5);
    expect(near.p2.hp).toBe(near.p2.maxHp - 1);
    expect(near.world.power.running).toBe(true); // the other caps still stand
    near.run(6);
    expect(near.world.power.running).toBe(false);
    near.world.dispose();
    const far = duel("dot", { gap: 11, kit });
    far.p2.asleep = 9;
    far.press();
    far.run(1);
    expect([far.p2.hp, far.world.power.running]).toEqual([far.p2.maxHp, true]);
    far.world.dispose();
  });

  it("brings the upgrades: one more heart, more speed, a longer power, a faster ring", () => {
    const plain = duel("dot");
    const full = duel("dot", { steps: { power: 3, charge: 3, hearts: 1, speed: 3 } });
    expect(full.p1.maxHp - plain.p1.maxHp).toBe(1);
    expect(full.p2.maxHp).toBe(plain.p2.maxHp);
    const from = [plain, full].map(({ world }) => world.power.charge);
    for (const d of [plain, full]) d.run(1, { ...EMPTY_INPUT, moveX: 1 });
    expect(full.p1.x).toBeGreaterThan(plain.p1.x + 0.3);
    expect(full.world.power.charge - from[1]).toBeGreaterThan(plain.world.power.charge - from[0]);
    for (const d of [plain, full]) d.world.dispose();
  });

  it("never takes a shot away from the player's own side", () => {
    const { world, p1, p2, press, run } = duel("dot", { gap: 5 });
    p2.asleep = 9;
    press();
    p1.shots = 3;
    world.step(DT, { ...EMPTY_INPUT, shootEdge: true });
    run(0.6);
    expect(p2.hp).toBe(p2.maxHp - 1);
    world.dispose();
  });

  it("measures the way of a shot past a point", () => {
    expect(wayTo(0, 0, 10, 0, 5, 2)).toBeCloseTo(2);
    expect(wayTo(0, 0, 10, 0, 13, 4)).toBeCloseTo(5);
    expect(wayTo(3, 3, 3, 3, 3, 5)).toBeCloseTo(2);
  });
});
