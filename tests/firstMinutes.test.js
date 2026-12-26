import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLesson, lampAhead, roundHint } from "../src/tower/firstMinutes.js";
import { getMap } from "../src/tower/towerMaps.js";

// A-404: a new save plays a "shoot to see" moment: it asks for a shot, and the shot lights the place.
const TOWER = getMap("tower");
function storageMock() {
  const store = new Map();
  return {
    setItem: (k, v) => void store.set(String(k), String(v)),
    getItem: (k) => store.get(String(k)) ?? null,
    removeItem: (k) => void store.delete(String(k)),
  };
}
const run = (lesson, seconds) => { for (let t = 0; t < seconds; t += 0.1) lesson.update(0.1); };

describe("the lamp of the lesson", () => {
  it("stands ahead of the start, on its floor, in reach of the BLASTER and with no crate in between", () => {
    const { lamp, start } = createLesson(TOWER);
    const [player] = TOWER.spawns[start];
    const far = (lamp.x - player.x) * player.facing;
    expect(lamp.y).toBe(player.y);
    expect(far).toBeGreaterThan(3);
    expect(far).toBeLessThan(9); // also a kept BOOMER gets there
    expect(TOWER.crates.filter((c) => c.y === player.y && c.x > player.x && c.x < lamp.x)).toEqual([]);
  });

  it("is not one behind the player, on another floor, too far away or behind a crate", () => {
    const start = { x: 0, y: 0, facing: 1 };
    const lamp = (x, y = 0) => ({ x, y });
    expect(lampAhead({ lamps: [lamp(12), lamp(8)], crates: [] }, start)).toEqual(lamp(8));
    expect(lampAhead({ lamps: [lamp(8)], crates: [lamp(5)] }, start)).toBeNull();
    expect(lampAhead({ lamps: [lamp(8)], crates: [lamp(9), lamp(5, 4.5), lamp(-3)] }, start)).toEqual(lamp(8));
    for (const l of [lamp(-8), lamp(8, 4.5), lamp(40), lamp(1)]) expect(lampAhead({ lamps: [l], crates: [] }, start)).toBeNull();
    expect(lampAhead({ lamps: [lamp(-8)], crates: [] }, { ...start, facing: -1 })).toEqual(lamp(-8));
  });

  it("gives no lesson on a map where no start has such a lamp", () => {
    expect(createLesson({ ...TOWER, lamps: [] })).toBeNull();
  });
});

describe("the steps of the lesson", () => {
  it("dark until a lamp burns, then the light, then the robot, then the match", () => {
    const lesson = createLesson(TOWER);
    expect([lesson.step, lesson.holds]).toEqual(["dark", true]);
    expect(lesson.words).toEqual(["SHOOT THE LAMP", "IT IS TOO DARK TO SEE"]);
    run(lesson, 5);
    expect(lesson.step).toBe("dark");
    lesson.shot();
    lesson.lampLit();
    expect([lesson.step, lesson.holds]).toEqual(["light", true]);
    run(lesson, 2.6);
    expect([lesson.step, lesson.holds]).toEqual(["find", false]);
    run(lesson, 2.4);
    expect([lesson.step, lesson.done, lesson.words]).toEqual(["done", true, null]);
  });

  it("changes its words after two shots that lit nothing", () => {
    const lesson = createLesson(TOWER);
    lesson.shot();
    expect(lesson.words[1]).toBe("IT IS TOO DARK TO SEE");
    lesson.shot();
    expect(lesson.words).toEqual(["SHOOT THE LAMP", "TURN TO IT FIRST"]);
  });

  it("lets go of a player who does something else, and stops at once when somebody is hit", () => {
    const slow = createLesson(TOWER);
    run(slow, 25.2);
    expect([slow.step, slow.holds]).toEqual(["find", false]);
    const over = createLesson(TOWER);
    over.stop();
    expect([over.done, over.holds]).toEqual([true, false]);
    over.lampLit();
    expect(over.step).toBe("done");
  });

  it("says one more thing before each of the next rounds", () => {
    expect(roundHint(0)).toBe("");
    for (const round of [1, 2, 3]) expect(roundHint(round), String(round)).toMatch(/^[A-Z :·]{10,46}$/);
    expect(roundHint(4)).toBe("");
  });
});

describe("the first match of a player", () => {
  let scene, game, world;
  beforeEach(() => {
    vi.resetModules();
    globalThis.localStorage = storageMock();
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {}, location: { search: "" } });
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.doUnmock("../src/tower/towerWorld.js"); });

  async function match(payload, progress = {}) {
    world = {
      p1: { score: 0 }, p2: { score: 0 }, bots: [{ asleep: 0 }], lit: false, starts: [], map: null,
      resize() {}, dispose() {}, setWinner() {}, setCameraFocus() {}, hold() {}, toScreen: () => [100, 100],
      step(dt) { for (const b of world.bots) b.asleep = Math.max(0, b.asleep - dt); },
      resetRound(...how) { world.starts.push(how); }, setLit(on) { world.lit = on; }, isLit: () => world.lit,
    };
    vi.doMock("../src/tower/towerWorld.js", async (original) => ({
      ...(await original()), createTowerWorld: (defs, onEvent, options) => { world.map = getMap(options.map); return world; },
    }));
    const P = await import("../src/config/progress.js");
    P.saveProgress(P.normalizeProgress({ ...P.createProgress(), ...progress }));
    const { TowerScene } = await import("../src/scenes/TowerScene.js");
    scene = new TowerScene();
    game = { viewWidth: 844, viewHeight: 390, sceneData: {}, switchScene() {} };
    scene.onEnter(game, payload);
    scene.readInput = () => ({});
    return P;
  }
  const play = (seconds) => { for (let t = 0; t < seconds; t += 0.05) scene.update(0.05, game); };
  const toPlay = () => { while (scene.phase === "intro") scene.update(0.05, game); };

  it("starts with the lesson, at the start that has the lamp ahead, with no pickup and without the small map tip", async () => {
    await match({ level: 1 });
    expect(scene.lesson.step).toBe("dark");
    expect(world.starts).toEqual([[scene.lesson.start, { pickups: false }]]);
    expect(scene.tipLine).toBeNull();
  });

  it("holds the robot and the round clock until a lamp burns, and then lets both go", async () => {
    const P = await match({ level: 1 });
    toPlay();
    play(4);
    expect([scene.roundT, world.bots[0].asleep > 0]).toEqual([0, true]);
    for (let i = 0; i < 3; i += 1) scene.onWorldEvent("shot", { team: 1 });
    expect(scene.lesson.words[1]).toBe("IT IS TOO DARK TO SEE"); // only the player's own shots count
    scene.onWorldEvent("lamp", {});
    expect(P.loadProgress().seenTips).toContain("map.tower");
    play(2);
    expect([scene.lesson.step, scene.roundT]).toEqual(["light", 0]);
    play(1);
    expect([scene.lesson.step, scene.roundT > 0, world.bots[0].asleep]).toEqual(["find", true, 0]);
    world.bots[0].asleep = 2.5; // a power put it to sleep: the lesson leaves that alone
    play(1);
    expect(world.bots[0].asleep).toBeGreaterThan(1);
  });

  it("keeps the tip of the power for later while its own words stand there", async () => {
    const P = await match({ level: 1 });
    toPlay();
    scene.onWorldEvent("power_ready", { team: 0 });
    expect([scene.tipLine, P.loadProgress().seenTips]).toEqual([null, []]);
    scene.lesson.lampLit();
    scene.lesson.update(2.5);
    expect(scene.lesson.step).toBe("find");
    scene.onWorldEvent("power_ready", { team: 0 });
    expect(scene.tipLine).toBeNull();
    scene.lesson.stop();
    scene.onWorldEvent("power_ready", { team: 0 });
    expect(scene.tipLine.text).toMatch(/^POWER IS READY/);
  });

  it("ends when somebody is hit: the robot wakes and the match goes on", async () => {
    for (const kind of ["hit", "ko"]) {
      vi.resetModules();
      await match({ level: 1 });
      toPlay();
      play(1);
      scene.onWorldEvent(kind, { team: 1, winner: 0, voice: "dot" });
      expect(scene.lesson.done, kind).toBe(true);
      play(1); // the breath after a hit and the slow moment after a knockout are over
      expect(world.bots[0].asleep, kind).toBe(0);
      if (kind === "hit") expect(scene.roundT).toBeGreaterThan(0);
    }
  });

  it("comes in the first round of a first match on TOWER, and nowhere else", async () => {
    await match({ level: 1 });
    scene.round = 1;
    scene.startRound();
    expect([scene.lesson, world.starts.at(-1)]).toEqual([null, [1]]);
    for (const [payload, progress] of [[{ level: 1 }, { tutorialDone: true }], [{ map: "warehouse" }, {}], [{ map: "spire" }, {}], [{ daily: true }, {}]]) {
      vi.resetModules();
      await match(payload, progress);
      expect([scene.lesson, world.starts], JSON.stringify(payload)).toEqual([null, [[0]]]);
    }
  });
});
