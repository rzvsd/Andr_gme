// LIGHTS OUT! Levels 101 to 110, Hush's memories (T-497): story/memories.js, tower/memoryGoals.js, the first smile, the key,
// Hush as a hero and the return of Glim.
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { EMPTY_INPUT, createTowerWorld } from "../src/tower/towerWorld.js";
import { BUILD, CLIMB, LAST, SIX } from "../src/tower/memoryGoals.js";
import { getHeroDef } from "../src/scenes/versus/versusHeroLayer.js";
import { loadMesh } from "../src/hero/dots/load.js";
import { LO_LOOKS } from "../src/hero/dots/lightsout/index.js";
import { meshOf } from "../src/hero/dots/load.js";
import { FAMILY } from "../src/hero/dots/family/index.js";
import { FIRST_MEMORY, KEY_LEVEL, LAST_MEMORY, SMILE_LEVEL, memoryOf } from "../src/story/memories.js";
import { MEMORY_RULES, levelFor, levelTitle } from "../src/config/levels.js";
import { createProgress, seededRandom } from "../src/config/progress.js";
import { specialScene } from "../src/config/introGate.js";
import { getMap } from "../src/tower/towerMaps.js";
import { MEMORY_LINES, afterWinLine } from "../src/ui/storyWords.js";
import { SMILE_LAYOUT, smileAt } from "../src/scenes/StorySmileScene.js";
import { StoryKeyScene, TURNS } from "../src/scenes/StoryKeyScene.js";
import { SMILE_TIME, KEY_TIME } from "../src/theme/storyTokens.js";
import { glimOnHome } from "../src/story/glim.js";
import { openScreen } from "./helpers/menuScreens.js";

vi.mock("../src/config/edition.js", () => ({ LIGHTS_OUT: true }));

const stub = () => ({ domElement: {}, info: { render: { calls: 0, triangles: 0 }, programs: [] }, compile() {}, render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, forceContextLoss() {} });
const DT = 1 / 60;
const climb = (n) => ({ ...createProgress(), tutorialDone: true, levels: "2".repeat(n) });
const memories = Array.from({ length: LAST_MEMORY - FIRST_MEMORY + 1 }, (_, i) => FIRST_MEMORY + i);

beforeAll(async () => {
  vi.stubGlobal("fetch", async (url) => {
    const file = readFileSync(new URL(`../src/hero/dots/baked/${String(url).split("/").at(-1)}`, import.meta.url));
    return { ok: true, arrayBuffer: async () => file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) };
  });
  const need = new Set(["things", "arms", ...memories.flatMap((n) => memoryOf(n).foes.map((f) => meshOf(LO_LOOKS.find((l) => l.id === f.look)))), "dot1"]);
  await Promise.all([...need, ...FAMILY.map((m) => m.id)].map((id) => loadMesh(id, "small")));
  vi.unstubAllGlobals();
});

function play(n) {
  const level = levelFor(n), events = [];
  const world = createTowerWorld(["dot1", ...level.foes.map((f) => f.look)].map(getHeroDef), (kind, data) => events.push({ kind, ...data }), { map: level.map, level, foes: level.foes, random: seededRandom(5), makeRenderer: stub });
  world.resize(844, 390, 1);
  world.resetRound(0);
  const run = (seconds) => { for (let t = 0; t < seconds; t += DT) world.step(DT, EMPTY_INPUT, true); };
  const put = (f, at) => Object.assign(f, { x: at.x, y: at.y, vx: 0, vy: 0, onGround: true, climbing: null });
  const sleep = () => world.bots.forEach((b) => Object.assign(b, { asleep: 999 }));
  return { world, events, run, put, sleep, level };
}

describe("the ten memories", () => {
  it("each have a name, a map, a line before and a line after, and nobody of today in them", () => {
    expect(new Set(memories.map((n) => levelTitle(levelFor(n)))).size).toBe(10);
    for (const n of memories) {
      const level = levelFor(n);
      expect(level.memory, `level ${n}`).toBeTruthy();
      expect(getMap(level.map).id).toBe(level.map);
      expect(afterWinLine(n).length, `level ${n}`).toBeGreaterThan(0);
      if (n !== SMILE_LEVEL) expect(MEMORY_LINES[n], `level ${n}`).toBeTruthy();
      expect(level.foes.length).toBe(level.rivals.length);
      for (const f of level.foes) expect(f.faded || f.look === "hushdark", `level ${n}: ${f.look}`).toBe(true);
    }
    expect([memoryOf(100), memoryOf(111)]).toEqual([null, null]);
    expect(memories.filter((n) => memoryOf(n).lit)).toEqual([101]); // the only match in full light
  });

  it("leave an old challenge link the level it was made for", () => {
    for (const n of memories) for (let rules = 9; rules < MEMORY_RULES; rules += 1) expect(levelFor(n, rules).memory ?? null, `level ${n}, rules ${rules}`).toBeNull();
  });

  it("open level 108 as a scene of its own, the others as a match", () => {
    expect(specialScene("versus", { level: SMILE_LEVEL })).toBe("story_smile");
    for (const n of memories.filter((m) => m !== SMILE_LEVEL)) expect(specialScene("versus", { level: n }) ?? null).toBeNull();
  });
});

describe("what a round of a memory is about", () => {
  it("102: four lit lamps build the lighthouse", () => {
    const { world, run, put, sleep, events } = play(102);
    sleep();
    for (let i = 0; i < BUILD.wins; i += 1) { put(world.p1, world.goal.mark()); run(0.1); expect(world.goal.hud().got[0]).toBe(i + 1); }
    expect(events.filter((e) => e.kind === "ko")).toEqual([expect.objectContaining({ winner: 0, goal: "build" })]);
  });

  it("103: who is still up when the last lamp is out has won", () => {
    const { world, run, sleep } = play(103);
    sleep();
    run(LAST.seconds - 1);
    expect(world.goal.winner()).toBe(-1);
    run(1.2);
    expect(world.goal.winner()).toBe(0);
  });

  it("103: a lamp that still burns still lights the map, to the last one", () => {
    const { world, run, sleep } = play(103);
    sleep();
    for (const seconds of [1, 5, 5, 5, 4]) {
      run(seconds);
      const burning = world.lamps.items.filter((l) => l.state === "burn");
      expect(burning.length).toBeGreaterThan(0);
      expect(burning.some((l) => l.light?.alive)).toBe(true);
    }
  });

  it("109: the way out at the top wins, and the dark from below takes who stands still", () => {
    const up = play(109);
    up.sleep();
    up.run(0.2);
    up.put(up.world.p1, up.world.goal.mark());
    up.run(0.1);
    expect(up.world.goal.winner()).toBe(0);
    const down = play(109);
    down.sleep();
    down.run(CLIMB.wait + CLIMB.seconds);
    expect(down.world.goal.winner()).toBe(1);
  });

  it("110: six lamps at once win, a rival blows one out, and three falls lose", () => {
    const { world, run, put, sleep, events } = play(110);
    sleep();
    world.bots.forEach((b) => put(b, { x: 0, y: -90 }));
    for (let i = 0; i < SIX.lamps - 1; i += 1) { put(world.p1, world.goal.mark()); run(0.05); }
    expect(world.goal.hud().got[0]).toBe(SIX.lamps - 1);
    expect(world.goal.winner()).toBe(-1);
    put(world.p1, world.goal.mark());
    run(0.05);
    expect(world.goal.winner()).toBe(0);
    expect(events.some((e) => e.kind === "goal" && e.what === "lit")).toBe(true);
    const blown = play(110);
    blown.sleep();
    blown.put(blown.world.p1, blown.world.goal.mark());
    blown.run(0.05);
    const at = { x: blown.world.p1.x, y: blown.world.p1.y };
    blown.put(blown.world.p1, { x: at.x + 9, y: at.y });
    blown.put(blown.world.p2, at);
    blown.run(SIX.blow + 0.3);
    expect(blown.events.some((e) => e.kind === "goal" && e.what === "blown")).toBe(true);
    const lost = play(110).world;
    expect([1, 2, 3].map(() => lost.goal.fell(lost.p1))).toEqual([...Array(SIX.falls - 1).fill("back"), "end"]);
    expect(lost.goal.winner()).toBe(1);
  });
});

describe("level 108, the first smile", () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("has a first smile that is too much, and at the third the visitor smiles back", () => {
    expect(SMILE_TIME.grins[0]).toBe(Math.max(...SMILE_TIME.grins));
    expect(smileAt("come", 0, 0).x).toBe(SMILE_LAYOUT.away);
    expect(smileAt("come", 99999, 2)).toMatchObject({ x: SMILE_LAYOUT.near[2], done: true });
    expect(smileAt("smile", 99999, 0)).toMatchObject({ x: SMILE_LAYOUT.away, back: false, done: true });
    expect(smileAt("smile", SMILE_TIME.backMs + 1, 2)).toMatchObject({ back: true, done: false });
    expect(SMILE_LAYOUT.near[2]).toBeLessThan(SMILE_LAYOUT.near[0]); // he dares to come closer each time
  });
});

describe("the key after level 110", () => {
  it("turns three times and then goes where it was told", () => {
    let now = 1000;
    const clock = vi.spyOn(performance, "now").mockImplementation(() => now);
    const next = { scene: "story_end_film", payload: { chapter: 11 } };
    const r = openScreen(new StoryKeyScene(), { state: climb(KEY_LEVEL), payload: { next } });
    const turn = () => r.s.controls.find((c) => c.id === "turn").onPress(r.game);
    for (let i = 0; i < TURNS; i += 1) {
      turn();
      turn(); // a second press while it still turns does nothing
      expect(r.s.turns).toBe(i + 1);
      now += KEY_TIME.turnMs + 10;
    }
    now += KEY_TIME.endMs;
    r.s.update(DT);
    expect(r.went.at(-1)).toEqual([next.scene, next.payload]);
    clock.mockRestore();
  });
});

describe("Glim comes back", () => {
  it("on Home once level 110 is won, and says so once", () => {
    expect(glimOnHome(climb(109)).line).toBe("");
    expect(glimOnHome(climb(110)).line).toBe("Missed me?");
    expect(glimOnHome(climb(111)).line).not.toBe("Missed me?");
  });
});
