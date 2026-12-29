// The matches that are more than a duel (T-470, src/tower/matchGoals.js): STAR HUNT, LIGHT RACE and ROBOT RUSH.
import { beforeAll, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { EMPTY_INPUT, createTowerWorld } from "../src/tower/towerWorld.js";
import { LIGHT, STARS } from "../src/tower/matchGoals.js";
import { getHeroDef } from "../src/scenes/versus/versusHeroLayer.js";
import { FAMILY } from "../src/hero/dots/family/index.js";
import { loadMesh } from "../src/hero/dots/load.js";
import { CHAPTER, GOALS, easedLevel, levelFor, levelNews, levelTitle } from "../src/config/levels.js";
import { eventDuel } from "../src/config/eventDuel.js";
import { createProgress, seededRandom } from "../src/config/progress.js";

const stub = () => ({ domElement: {}, info: { render: { calls: 0, triangles: 0 }, programs: [] }, compile() {}, render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, forceContextLoss() {} });
beforeAll(async () => {
  vi.stubGlobal("fetch", async (url) => {
    const file = readFileSync(new URL(`../src/hero/dots/baked/${String(url).split("/").at(-1)}`, import.meta.url));
    return { ok: true, arrayBuffer: async () => file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) };
  });
  await Promise.all([...FAMILY.map((m) => m.id), "things", "arms"].map((id) => loadMesh(id, "small")));
  vi.unstubAllGlobals();
});
const DT = 1 / 60;
function play(goal) {
  const level = Array.from({ length: CHAPTER }, (_, i) => levelFor(i + 1)).find((l) => l.goal === goal);
  const events = [];
  const heroes = ["dot", "zip", "hoop"].slice(0, level.rivals.length + 1).map(getHeroDef);
  const world = createTowerWorld(heroes, (kind, data) => events.push({ kind, ...data }), { map: level.map, level, random: seededRandom(5), makeRenderer: stub });
  world.resize(844, 390, 1);
  world.resetRound(0);
  const run = (seconds) => { for (let t = 0; t < seconds; t += DT) world.step(DT, EMPTY_INPUT, true); };
  const put = (f, at) => Object.assign(f, { x: at.x, y: at.y, vx: 0, vy: 0, onGround: true, climbing: null });
  const sleep = () => world.bots.forEach((b) => Object.assign(b, { asleep: 999 }));
  const knock = (f) => { // one heart left, and a shot of the other side that meets it
    const from = f === world.p1 ? world.p2 : world.p1;
    Object.assign(f, { hp: 1, safe: 0 });
    put(from, { x: f.x - 1.5, y: f.y });
    Object.assign(from, { facing: 1, shots: 3, cool: 0, asleep: 0 });
    return from;
  };
  const kinds = () => events.map((e) => e.kind);
  return { world, events, run, put, sleep, knock, kinds, level };
}
const shoot = { ...EMPTY_INPUT, shootEdge: true };
const MEMORY_ONLY = ["build", "last", "climb", "six"];

describe("which level has a goal", () => {
  it("gives every second level of every island one, never two in a row, and all three on the first island", () => {
    for (let chapter = 0; chapter < 40; chapter += 1) {
      const goals = Array.from({ length: CHAPTER }, (_, i) => levelFor(chapter * CHAPTER + i + 1).goal);
      goals.forEach((goal, i) => expect(Boolean(goal), `island ${chapter + 1}, level ${i + 1}`).toBe(i % 2 === 1 && i < CHAPTER - 1));
      expect(new Set(goals.filter(Boolean)).size).toBeGreaterThan(1);
    }
    expect([2, 4, 6].map((n) => levelFor(n).goal)).toEqual(["stars", "light", "rush"]);
  });
  it("names the level by its goal and says what wins", () => {
    for (const [id, goal] of Object.entries(GOALS)) {
      if (MEMORY_ONLY.includes(id)) continue; // played on 101-110 only (tests/memories.test.js)
      const level = Array.from({ length: 40 }, (_, i) => levelFor(i + 1)).find((l) => l.goal === id);
      expect([levelTitle(level), levelNews(level)]).toEqual([goal.name, goal.line]);
      if (id === "rush") expect(level.rivals).toHaveLength(2);
      else expect(level.rivals).toHaveLength(1);
    }
    expect(GOALS.stars.line).toContain(String(STARS.wins));
    expect(GOALS.light.line).toContain(String(LIGHT.wins));
  });
  it("leaves the weekly event a duel", () => {
    for (const duel of [1, 2, 3]) expect(eventDuel({ ...createProgress(), levels: "222" }, "2026-12-27", duel).level.goal).toBe(null);
  });
});

describe("STAR HUNT", () => {
  it("is won by the first to three stars, and the knockout is not needed", () => {
    const { world, run, put, sleep, events } = play("stars");
    sleep();
    for (let i = 0; i < STARS.wins; i += 1) {
      const mark = world.goal.mark();
      expect(mark, `star ${i + 1}`).toBeTruthy();
      put(world.p1, mark);
      run(0.1);
      expect(world.goal.hud().got).toEqual([i + 1, 0]);
      if (i < STARS.wins - 1) run(STARS.next + 0.1);
    }
    expect(events.filter((e) => e.kind === "ko")).toEqual([expect.objectContaining({ winner: 0, goal: "stars" })]);
    run(2);
    expect(events.filter((e) => e.kind === "round_end")).toHaveLength(1);
    expect([world.p1.score, world.p2.score]).toEqual([1, 0]);
  });
  it("gives a star for a knockout, and who is down comes back with all its hearts", () => {
    const { world, run, sleep, knock, kinds } = play("stars");
    sleep();
    knock(world.p2);
    world.step(DT, shoot, true);
    run(0.3);
    expect(kinds()).toContain("fell");
    expect(kinds()).not.toContain("ko");
    expect(world.goal.hud().got[0]).toBe(1);
    run(3);
    expect(world.p2.ko).toBe(0);
    expect(world.p2.hp).toBe(world.p2.maxHp);
  });
  it("is a race: the robot goes for the stars", () => {
    const { world } = play("stars");
    for (let t = 0; t < 60 && world.goal.hud().got[1] === 0; t += DT) world.step(DT, EMPTY_INPUT, true);
    expect(world.goal.hud().got[1]).toBeGreaterThan(0);
  });
  it("starts every round with no stars", () => {
    const { world, run, put, sleep } = play("stars");
    sleep();
    put(world.p1, world.goal.mark());
    run(0.1);
    world.resetRound(1);
    expect(world.goal.hud().got).toEqual([0, 0]);
    expect(world.goal.mark()).toBeTruthy();
  });
});

describe("LIGHT RACE", () => {
  it("counts the seconds alone in the light, for nobody while both stand in it, and shows who is there", () => {
    const { world, run, put, sleep } = play("light");
    sleep();
    const mark = world.goal.mark();
    put(world.p1, mark);
    run(2);
    expect(world.goal.hud().got[0]).toBeGreaterThan(1.7);
    expect(world.p1.lit).toBe(true);
    put(world.p2, { x: mark.x + 2, y: mark.y });
    put(world.p1, mark);
    const [before] = world.goal.hud().got;
    run(0.3);
    expect(world.goal.hud().got[0]).toBeCloseTo(before, 1);
    expect(world.goal.hud().got[1]).toBe(0);
  });
  it("moves on", () => {
    const { world, run, sleep, events } = play("light");
    sleep();
    run(LIGHT.stays + 0.2);
    expect(events.some((e) => e.kind === "goal" && e.what === "moved")).toBe(true);
  });
  it("stays late in a round, so that a round has an end", () => {
    const { world, run, put, sleep, events } = play("light");
    sleep();
    const away = () => world.p1.x > 0 ? { x: -20, y: 0 } : { x: 20, y: 0 };
    const moved = () => events.filter((e) => e.kind === "goal" && e.what === "moved").length;
    for (let t = 0; t < LIGHT.late + 1; t += 1) { put(world.p1, away()); run(1); }
    const before = moved(), at = { ...world.goal.mark() };
    expect(before).toBeGreaterThan(3);
    for (let t = 0; t < LIGHT.stays * 2; t += 1) { put(world.p1, away()); run(1); }
    expect(moved()).toBe(before);
    expect(world.goal.mark()).toMatchObject({ x: at.x, y: at.y });
  });
  it("does not leave a robot going round in a corner while the light is elsewhere", () => {
    // Level 28 on MOON HOP: from this ledge the way over the mushroom threw it back, each time, for the whole round.
    const level = levelFor(28);
    expect([level.goal, level.map]).toEqual(["light", "w2"]);
    const world = createTowerWorld(["dot", "zip"].map(getHeroDef), () => {}, { map: level.map, level, random: seededRandom(5), makeRenderer: stub });
    world.resize(844, 390, 1);
    world.resetRound(0);
    const { p1, p2 } = world;
    Object.assign(p1, { x: -13.5, y: 16.8 });
    Object.assign(p2, { x: -27.6, y: 6.5, vx: 0, vy: 0, onGround: true, climbing: null });
    let left = null;
    for (let t = 0; t < 50 && left === null; t += DT) {
      Object.assign(p1, { x: -13.5, y: 16.8, hp: 5 });
      world.step(DT, EMPTY_INPUT, true);
      if (p2.x > -18) left = t;
    }
    expect(left).not.toBeNull();
  });
});

describe("ROBOT RUSH", () => {
  it("sends fewer robots after losses, and never tougher ones", () => {
    for (let n = 1; n <= 300; n += 1) {
      const level = levelFor(n);
      if (level.goal !== "rush") continue;
      for (const ease of [1, 2, 4, 6]) {
        const eased = easedLevel(n, ease);
        expect(eased.rush, `level ${n}`).toBeLessThan(level.rush);
        expect(eased.rush).toBeGreaterThan(1);
        eased.rivals.forEach((r, i) => expect(r.hp).toBeLessThanOrEqual(level.rivals[i].hp));
      }
    }
  });
  it("goes on while the last robot is still on its way in", () => {
    const { world, run, sleep, knock, kinds, level } = play("rush");
    // All but one are beaten, both that are left stand outside: one comes back, falls, and the other is still coming.
    const beat = (b) => { sleep(); knock(b); world.step(DT, shoot, true); run(0.1); };
    const [a, b] = world.bots;
    for (let i = 0; i < level.rush - 3; i += 1) { beat(a); sleep(); run(1.5); }
    beat(b);
    for (let t = 0; t < 1.5 && a.ko > 0; t += DT) run(DT);
    b.ko = 5; // b takes longer to come back
    beat(a);
    expect(world.goal.hud().left).toBe(1);
    expect(kinds()).not.toContain("ko");
    b.ko = 0.01;
    run(0.5);
    beat(b);
    expect(kinds()).toContain("ko");
  });
  it("sends the next robot in until all are beaten", () => {
    const { world, run, sleep, knock, events, level } = play("rush");
    const size = level.rush;
    for (let i = 0; i < size; i += 1) {
      sleep();
      const up = world.bots.find((b) => b.ko <= 0);
      expect(up, `robot ${i + 1}`).toBeTruthy();
      knock(up);
      world.step(DT, shoot, true);
      run(0.2);
      expect(world.goal.hud().left).toBe(size - i - 1);
      if (i < size - 1) { sleep(); run(1.5); }
    }
    expect(events.filter((e) => e.kind === "ko")).toEqual([expect.objectContaining({ winner: 0 })]);
  });
});
