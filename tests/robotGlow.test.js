// The duel of T-461 (second owner verdict: random tapping won): a robot glows before it fires its clip, an aimed hit
// breaks the glow, the TWIN fires two shots ahead, and a robot finds a hero who hides and waits.
import { beforeAll, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { EMPTY_INPUT, createTowerWorld } from "../src/tower/towerWorld.js";
import { getHeroDef } from "../src/scenes/versus/versusHeroLayer.js";
import { FAMILY } from "../src/hero/dots/family/index.js";
import { loadMesh } from "../src/hero/dots/load.js";
import { easedLevel } from "../src/config/levels.js";
import { seededRandom } from "../src/config/progress.js";

const stub = () => ({ domElement: {}, info: { render: { calls: 0, triangles: 0 }, programs: [] }, compile() {}, render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, forceContextLoss() {} });
beforeAll(async () => {
  vi.stubGlobal("fetch", async (url) => {
    const file = readFileSync(new URL(`../src/hero/dots/baked/${String(url).split("/").at(-1)}`, import.meta.url));
    return { ok: true, arrayBuffer: async () => file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) };
  });
  await Promise.all([...FAMILY.map((m) => m.id), "things", "arms"].map((id) => loadMesh(id, "small")));
  vi.unstubAllGlobals();
});

function duel(options = {}) {
  const events = [];
  let t = 0;
  const world = createTowerWorld([getHeroDef("dot"), getHeroDef("zip")], (kind, data) => events.push({ kind, t, ...data }), {
    map: "tower", botPower: -3, random: seededRandom(5), makeRenderer: stub, ...options,
  });
  world.resize(844, 390, 1);
  world.resetRound(0);
  const run = (seconds, input = EMPTY_INPUT) => {
    for (let i = 0; i < seconds * 60; i += 1) { world.step(1 / 60, typeof input === "function" ? input(t) : input, true); t += 1 / 60; }
  };
  return { world, events, run, now: () => t };
}

describe("the robot's glow (T-461)", () => {
  it("glows for a moment before its first shot, then fires its clip", () => {
    const { world, events, run } = duel();
    const { p1, p2 } = world;
    world.setLit(true);
    Object.assign(p1, { x: -6, y: 0, facing: 1 });
    Object.assign(p2, { x: -2, y: 0, facing: -1 });
    let glowAt = null;
    for (let i = 0; i < 600 && !events.some((e) => e.kind === "shot" && e.team === 1); i += 1) {
      run(1 / 60);
      if (glowAt === null && p2.bot.aiming) glowAt = i;
    }
    const first = events.find((e) => e.kind === "shot" && e.team === 1);
    expect(glowAt).not.toBeNull();
    expect(first.t * 60 - glowAt).toBeGreaterThanOrEqual(0.3 * 60 - 1);
    run(1.2);
    expect(events.filter((e) => e.kind === "shot" && e.team === 1).length).toBeGreaterThanOrEqual(2);
  });

  it("drops its glow when an aimed shot hits it", () => {
    const { world, run } = duel();
    const { p1, p2 } = world;
    world.setLit(true);
    Object.assign(p1, { x: -6, y: 0, facing: 1 });
    Object.assign(p2, { x: -2, y: 0, facing: -1 });
    p2.skill = { ...p2.skill, dodge: 0 }; // it takes the shot
    for (let i = 0; i < 600 && !p2.bot.aiming; i += 1) run(1 / 60);
    p1.x = p2.x + 2.5 * p2.facing; // near, in front of it: no far-shot jump either
    expect(p2.bot.aiming).toBe(true);
    const hp = p2.hp;
    p1.facing = 1;
    p1.stillT = 0; // a hero who just moved: an aimed shot
    for (let i = 0; i < 40 && p2.hp === hp; i += 1) run(1 / 60, () => ({ ...EMPTY_INPUT, shootEdge: i === 0 }));
    expect(p2.hp).toBeLessThan(hp);
    expect([p2.bot.aiming, p2.bot.burst]).toEqual([false, false]);
  });
});

describe("the TWIN (T-461)", () => {
  it("fires two shots ahead, one after the other, and none behind", () => {
    const { world, events, run } = duel({ arm: { id: "twin", damage: 1 } });
    const { p1, p2 } = world;
    world.setLit(true);
    Object.assign(p1, { x: 0, y: 0, facing: 1 });
    Object.assign(p2, { x: -12, y: 0 }); // behind
    expect(p1.weapon).toBe("twin");
    run(1 / 60, { ...EMPTY_INPUT, shootEdge: true });
    const shots = world.bullets ?? null;
    run(0.3);
    expect(events.filter((e) => e.kind === "shot" && e.team === 0).length).toBe(1);
    if (shots) expect(shots.every((b) => b.vx > 0)).toBe(true);
  });
});

describe("a hero who hides and waits (T-461)", () => {
  it("is found in the dark: no round stands still", () => {
    for (const seed of [2, 5]) {
      const { world, events, run } = duel({ map: "w10", random: seededRandom(seed * 11) });
      world.resetRound(2);
      world.setLit(false);
      run(30);
      expect(events.some((e) => e.kind === "hit" && e.team === 0), `seed ${seed}`).toBe(true);
    }
  });
});

describe("aim help and the DODGED word (T-464, fifth owner)", () => {
  const press = { ...EMPTY_INPUT, shootEdge: true };
  it("a player who has just stopped turns to a robot on its floor when it shoots", () => {
    const { world, events, run } = duel();
    const { p1, p2 } = world;
    world.setLit(true);
    Object.assign(p1, { x: -6, y: 0, facing: -1 });
    Object.assign(p2, { x: -2, y: 0, facing: -1, asleep: 5 });
    run(1 / 60, press);
    expect(p1.facing).toBe(1);
    expect(events.some((e) => e.kind === "shot" && e.team === 0)).toBe(true);
  });

  it("a spray and a run keep the way the player faces", () => {
    const { world, run } = duel();
    const { p1, p2 } = world;
    world.setLit(true);
    Object.assign(p2, { x: -2, y: 0, facing: -1, asleep: 5 });
    Object.assign(p1, { x: -6, y: 0, facing: 1 });
    run(1 / 60, press);
    p1.facing = -1;
    p1.cool = 0;
    run(1 / 60, press); // a moment after the last shot: a spray
    expect(p1.facing).toBe(-1);
    Object.assign(p1, { x: -6, y: 0, facing: -1, lastShot: -9, cool: 0 });
    run(1 / 60, { ...press, moveX: -1 });
    expect(p1.facing).toBe(-1);
  });

  it("a robot that jumps a spray tells the scene", () => {
    const { world, events, run } = duel();
    const { p1, p2 } = world;
    world.setLit(true);
    Object.assign(p1, { x: -8, y: 0, facing: 1 });
    Object.assign(p2, { x: -2, y: 0, facing: -1 });
    p2.skill = { ...p2.skill, dodge: 1 };
    let t = 0;
    run(3, () => { t += 1; return t % 12 === 0 ? press : EMPTY_INPUT; }); // five shots a second
    expect(events.some((e) => e.kind === "dodged")).toBe(true);
  });
});

describe("standing and tapping (T-466, seventh owner)", () => {
  it("mostly loses level 1, also after one lost match: the robot stays back and jumps the shots", () => {
    const level = easedLevel(1, 1);
    expect(level.rivals[0].hp).toBe(4); // T-469: its clip is short already, so its hearts stay after one loss
    let wins = 0, rounds = 0;
    for (let seed = 1; seed <= 16; seed += 1) {
      const { world, events, run } = duel({ map: level.map, level, random: seededRandom(seed * 8) });
      world.resetRound(seed % 4);
      // An uneven thumb: on a fixed beat one tick of phase decided the round.
      const thumb = seededRandom(seed * 13);
      let wait = 0;
      const tap = () => {
        const press = (wait -= 1 / 60) <= 0;
        if (press) wait = 0.17 + thumb() * 0.18;
        return { ...EMPTY_INPUT, shootEdge: press };
      };
      for (let s = 0; s < 60 && !events.some((e) => e.kind === "ko"); s += 1) run(1, tap);
      const ko = events.find((e) => e.kind === "ko");
      if (ko) rounds += 1;
      if (ko?.winner === 0) wins += 1;
      world.dispose();
    }
    expect(rounds).toBe(16);
    expect(wins).toBeLessThanOrEqual(7); // under half of the rounds, so seldom three of five
  });
});

describe("the eighth owner's trick (T-467)", () => {
  // SHOOT and JUMP tapped unevenly on one spot.
  const trick = (seed) => {
    const thumb = seededRandom(seed * 13);
    let shoot = 0, jump = 0;
    return () => {
      const input = { ...EMPTY_INPUT, shootEdge: (shoot -= 1 / 60) <= 0, jumpEdge: (jump -= 1 / 60) <= 0 };
      if (input.shootEdge) shoot = 0.17 + thumb() * 0.18;
      if (input.jumpEdge) jump = 0.5 + thumb() * 0.5;
      return input;
    };
  };

  it("jumping and tapping on one spot mostly loses level 1", () => {
    const level = easedLevel(1);
    let wins = 0;
    for (let seed = 1; seed <= 16; seed += 1) {
      const { world, events, run } = duel({ map: level.map, level, random: seededRandom(seed * 8) });
      world.resetRound(seed % 4);
      const tap = trick(seed);
      for (let s = 0; s < 60 && !events.some((e) => e.kind === "ko"); s += 1) run(1, tap);
      if (events.find((e) => e.kind === "ko")?.winner === 0) wins += 1;
      world.dispose();
    }
    expect(wins).toBeLessThanOrEqual(7); // won 26 of 49 rounds before T-467; under half, so seldom three of five (4 of 24 matches, T-469)
  });

  it("a robot in the forest gets past the big mushroom to the hero", () => {
    const level = { ...easedLevel(8), goal: null }; // as a duel: in a LIGHT RACE it goes for the light
    for (const seed of [3, 7, 21]) {
      const { world, events, run } = duel({ map: level.map, level, random: seededRandom(seed) });
      world.resetRound(2); // the hero left, the robot right, the mushroom between them
      world.setLit(false);
      run(45, trick(seed));
      expect(events.some((e) => e.kind === "shot" && e.team === 1)).toBe(true);
      world.dispose();
    }
  });
});
