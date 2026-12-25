// The champions' powers in the real match world (src/tower/powerMoves.js CHAMPION_MOVES): each plays the move of the Dot
// family it is built on (src/hero/championPowers.js `move`), bigger or stronger, in its own tint.
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { EMPTY_INPUT, createTowerWorld } from "../src/tower/towerWorld.js";
import { FAMILY } from "../src/hero/dots/family/index.js";
import { loadMesh } from "../src/hero/dots/load.js";
import { CHAMPION_IDS } from "../src/hero/champions.js";
import { CHAMPION_POWERS } from "../src/hero/championPowers.js";
import { CHAMPION_MOVES, MOVES, moveOf } from "../src/tower/powerMoves.js";
import { getHeroDef } from "../src/scenes/versus/versusHeroLayer.js";
import { seededRandom } from "../src/config/progress.js";

const DT = 1 / 60;
const stub = () => ({ domElement: {}, info: { render: { calls: 0, triangles: 0 }, programs: [] }, compile() {}, render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, forceContextLoss() {} });

beforeAll(async () => {
  vi.stubGlobal("fetch", async (url) => {
    const file = readFileSync(new URL(`../src/hero/dots/baked/${String(url).split("/").at(-1)}`, import.meta.url));
    return { ok: true, arrayBuffer: async () => file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) };
  });
  await Promise.all([...FAMILY.map((m) => m.id), ...CHAMPION_IDS, "things", "arms"].map((id) => loadMesh(id, "small")));
  vi.unstubAllGlobals();
});

// The kit a champion brings (shaped like kitOf in config/powers.js, which reads only the family's POWERS today).
const kitFor = (hero, step = 0) => ({ hero, value: CHAMPION_POWERS[hero].gain.steps[step], chargeSeconds: 16, hearts: 0, speed: 1 });

// A round on the ground floor of TOWER: the champion at x -6 looks right, a Dot rival stands `gap` to the right.
function duel(hero, { gap = 4, step = 0 } = {}) {
  const events = [];
  const world = createTowerWorld([getHeroDef(hero), getHeroDef("dot")], (kind, data) => events.push([kind, data]), {
    map: "tower", kit: kitFor(hero, step), makeRenderer: stub, random: seededRandom(7),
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
  const press = () => {
    while (world.power.charge < 1) world.power.landed();
    world.step(DT, { ...EMPTY_INPUT, powerEdge: true });
  };
  const shooter = () => {
    p2.asleep = 0;
    p2.skill = { ...p2.skill, reaction: 0, shootEvery: 0.2, hesitate: 0, range: 20, sight: 20 };
    world.setLit(true);
  };
  return { world, p1, p2, events, run, press, shooter };
}

const finite = (v) => (typeof v === "number" ? Number.isFinite(v) : Object.values(v ?? {}).every(finite));

describe("champion powers", () => {
  it("gives every champion a move built on its base move, a tint and finite numbers", () => {
    expect(Object.keys(CHAMPION_MOVES).sort()).toEqual([...CHAMPION_IDS].sort());
    for (const id of CHAMPION_IDS) {
      const move = moveOf(id);
      expect(move, id).toBe(CHAMPION_MOVES[id]);
      expect(move.base, id).toBe(CHAMPION_POWERS[id].move);
      expect(Object.keys(move.k).sort(), id).toEqual(Object.keys(MOVES[move.base].k).sort());
      expect(finite(move.k), id).toBe(true);
      expect(CHAMPION_POWERS[id].tint, id).toMatch(/^#[0-9a-f]{6}$/i);
      expect(CHAMPION_POWERS[id].gain.steps.every(Number.isFinite), id).toBe(true);
    }
    expect(moveOf("krag-3")).toBe(CHAMPION_MOVES.krag);
    expect(moveOf("nobody")).toBeNull();
  });

  it("makes each champion bigger or stronger than its base move, and leaves the family's moves as they were", () => {
    const more = (id, key) => expect(CHAMPION_MOVES[id].k[key], `${id}.${key}`).toBeGreaterThan(MOVES[CHAMPION_MOVES[id].base].k[key]);
    for (const [id, key] of [["krag", "level"], ["bolt", "speed"], ["eclipse", "size"], ["crater", "speed"], ["frost", "r"], ["viper", "r"], ["maw", "pull"], ["zorg", "r"]]) more(id, key);
    expect(Object.keys(CHAMPION_MOVES.bolt.props)).toHaveLength(10); // room for its most bolts
    expect(MOVES.dot.k.r).toBe(1.55);
    expect(MOVES.nap.k.r).toBe(7);
  });

  it.each(CHAMPION_IDS.map((id) => [id]))("%s: works with a full ring, once, is over by itself and leaves nothing", (id) => {
    const { world, events, run, press } = duel(id, { step: 3 });
    world.step(DT, { ...EMPTY_INPUT, powerEdge: true });
    expect(world.power.running).toBe(false);
    press();
    expect([world.power.running, world.power.charge]).toEqual([true, 0]);
    expect(Number.isFinite(world.power.left)).toBe(true);
    const sound = `power_${CHAMPION_POWERS[id].move}`;
    expect(events.filter(([kind]) => kind === "power")).toEqual([["power", { team: 0, hero: id, name: sound }]]);
    run(6);
    expect(world.power.running).toBe(false);
    expect(world.power.replayState()).toBeNull();
    expect([world.p1.x, world.p1.y, world.p2.x, world.p2.y].every(Number.isFinite)).toBe(true);
    world.resetRound(1);
    expect([world.p1.safe, world.p2.asleep, world.p2.blind]).toEqual([0, 0, 0]);
    world.dispose();
  });

  it("draws every part of a champion in its own tint", () => {
    for (const id of CHAMPION_IDS) {
      const { world } = duel(id);
      const tinted = world.power.materials.filter((mat) => `#${mat.color.getHexString()}` === CHAMPION_POWERS[id].tint.toLowerCase());
      expect(tinted.length, id).toBeGreaterThan(0);
      world.dispose();
    }
  });

  it("counts the seconds of the champions whose power lasts on the button ring", () => {
    for (const id of ["zorg", "eclipse", "maw"]) {
      const { world, press, run } = duel(id, { gap: 12 });
      world.p2.asleep = 9;
      press();
      run(1);
      const value = CHAMPION_POWERS[id].gain.steps[0];
      expect(world.power.left, id).toBeCloseTo(1 - (1 + 2 * DT) / value, 1);
      world.dispose();
    }
  });

  it.each([["krag", 3, 0.7], ["crater", 4, 0.5], ["viper", 4, 0.4], ["bolt", 4, 0.8]])("%s hits a rival %s m away once", (id, gap, seconds) => {
    const { world, p1, p2, press, run } = duel(id, { gap });
    press();
    run(seconds);
    expect(p2.hp).toBe(p2.maxHp - 1);
    expect(p1.hp).toBe(p1.maxHp);
    world.dispose();
  });

  it.each([["krag", 7], ["krag", 9]])("%s does not reach a still rival %s m away at its first step", (id, gap) => {
    const { world, p2, press, run } = duel(id, { gap });
    p2.asleep = 9;
    press();
    run(2);
    expect(p2.hp).toBe(p2.maxHp);
    world.dispose();
  });

  it("Krag's upgraded slam reaches a still rival 7 m away", () => {
    const { world, p2, press, run } = duel("krag", { gap: 7, step: 3 });
    p2.asleep = 9;
    press();
    run(1);
    expect(p2.hp).toBe(p2.maxHp - 1);
    world.dispose();
  });

  it("Zorg's field stops every shot, Maw's mouth eats them and gives a shot back", () => {
    for (const id of ["zorg", "maw"]) {
      const { world, p1, press, run, shooter } = duel(id, { gap: 9 });
      press();
      p1.shots = 1;
      shooter();
      run(1.5);
      expect(p1.hp, id).toBe(p1.maxHp);
      if (id === "maw") expect(p1.shots).toBeGreaterThan(1);
      world.dispose();
    }
  });

  it("Frost freezes rivals further away than Nap's sleep reaches", () => {
    const { world, p2, press, run } = duel("frost", { gap: 8.5 });
    const x = p2.x;
    press();
    run(1);
    expect(p2.asleep).toBeGreaterThan(0);
    expect(p2.x).toBeCloseTo(x, 1);
    world.dispose();
  });

  it("Eclipse blacks out the rivals: they cannot shoot for its seconds", () => {
    const { world, p1, p2, press, run, shooter } = duel("eclipse", { gap: 6 });
    shooter();
    press();
    expect(p2.blind).toBeGreaterThan(0);
    run(2.5);
    expect(p1.hp).toBe(p1.maxHp);
    world.dispose();
  });

  it("Maw pulls a rival to its mouth from further than Gulp", () => {
    const { world, p2, press, run } = duel("maw", { gap: 10 });
    p2.asleep = 9;
    press();
    run(2);
    expect(p2.x).toBeCloseTo(-3, 1); // from x 4 to the mouth, 3 m before the place where the champion stood
    world.dispose();
  });
});
