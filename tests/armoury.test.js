// T-421: weapons the player keeps and upgrades, and hits that take more than one heart.
import { describe, expect, it } from "vitest";
import { armForWorld, armInUse, armLevel, armOpensAt, buyArm, chooseArm, matchArm, ownedArms } from "../src/config/armoury.js";
import { KEPT_ARMS, armDamage, armPrice } from "../src/config/armPower.js";
import { modelArm } from "../src/config/championGate.js";
import { decodeChallenge, encodeChallenge, withArm } from "../src/config/challenge.js";
import { createProgress, normalizeProgress } from "../src/config/progress.js";
import { EMPTY_INPUT, createTowerWorld } from "../src/tower/towerWorld.js";
import { getHeroDef } from "../src/scenes/versus/versusHeroLayer.js";
import { useBakedMeshes } from "./helpers/menuScreens.js";

useBakedMeshes();
const p = (extra) => ({ ...createProgress(), ...extra });

describe("the armoury", () => {
  it("gives the player every weapon the ladder has shown, for good, and uses the newest until one is chosen", () => {
    expect(ownedArms(p({}))).toEqual(["base"]);
    expect(ownedArms(p({ levels: "3" }))).toEqual(["base", "quiet", "wide"]);
    expect(armInUse(p({ levels: "33" }))).toBe("base"); // island 1: the BLASTER until one is chosen (T-462)
    expect(armInUse(p({ levels: "3".repeat(10) }))).toBe(ownedArms(p({ levels: "3".repeat(10) })).at(-1));
    expect(new Set(ownedArms(p({ levels: "3".repeat(60) })))).toEqual(new Set(KEPT_ARMS));
    for (const id of KEPT_ARMS.slice(1)) {
      const n = armOpensAt(id);
      expect([ownedArms(p({ levels: "3".repeat(n) })).includes(id), ownedArms(p({ levels: "3".repeat(n - 1) })).includes(id)], id).toEqual([true, false]);
    }
    const chosen = chooseArm(p({ levels: "33" }), "quiet");
    expect(armInUse({ ...chosen, levels: "3".repeat(60) })).toBe("quiet");
    expect(chooseArm(chosen, "lance")).toBe(chosen);
  });

  it("sells levels in a straight line of prices, each a quarter of a heart, and starts a new weapon fair", () => {
    expect([1, 2, 3, 5].map(armPrice)).toEqual([200, 400, 600, 1000]);
    expect([1, 2, 5].map(armDamage)).toEqual([1, 1.25, 2]);
    const save = p({ levels: "33", coins: 650 });
    const two = buyArm(buyArm(save, "twin"), "twin");
    expect(two).toMatchObject({ coins: 50, arm: "twin", arms: { twin: 3 } });
    expect(buyArm(two, "twin")).toBe(two);
    expect(armLevel(two, "quiet")).toBe(2);
    expect(buyArm({ ...save, coins: 9999 }, "lance").coins).toBe(9999);
    expect([modelArm(1, true), modelArm(2, true)]).toEqual([1, 2]); // the model player buys the first one on island 2
  });

  it("survives a save, and drops what is no weapon or level", () => {
    const save = normalizeProgress({ ...p({ levels: "33" }), arms: { twin: 4, quiet: "x", trap: 9, base: 5000 }, arm: "trap" });
    expect([save.arms, save.arm]).toEqual([{ base: 999, twin: 4 }, null]);
    expect(normalizeProgress(JSON.parse(JSON.stringify(save)))).toEqual(save);
  });

  it("goes with a challenge link, also without upgrades; older links stay as they are", () => {
    const base = { map: "tower", botHero: "clunk", botRank: 1, twist: null, score: [3, 1], rounds: [true, false, true, true] };
    const level = { level: 11, ease: 0, botHeroes: ["clunk"], score: [3, 1], rounds: [true, false, true, true] };
    for (const duel of [base, level]) {
      const arm = { id: "twin", level: 12 };
      const code = encodeChallenge({ ...duel, ...withArm(arm) });
      expect(code.endsWith(".0000.twin12")).toBe(true);
      expect(decodeChallenge(code)).toMatchObject({ ...duel, arm });
      expect(encodeChallenge(decodeChallenge(code))).toBe(code);
      expect(decodeChallenge(encodeChallenge(duel)).arm).toBeUndefined();
      for (const bad of ["trap2", "twin0", "twin", "twin1000", "12", "constructor3", ""]) expect(decodeChallenge(code.replace("twin12", bad)), bad).toBeNull();
    }
    expect(withArm({ id: "base", level: 1 })).toEqual({});
  });
});

describe("a kept weapon in a match", () => {
  const stub = () => ({ domElement: {}, info: { render: { calls: 0, triangles: 0 }, programs: [] }, compile() {}, render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, forceContextLoss() {} });
  function duel(arm) {
    const world = createTowerWorld(["dot", "clunk"].map(getHeroDef), () => {}, { map: "tower", arm, makeRenderer: stub, random: () => 0.5 });
    world.resetRound(0);
    world.setLit(true);
    const [me, foe] = [world.p1, world.bots[0]];
    const face = () => { Object.assign(foe, { x: me.x + me.facing * 2, y: me.y, vx: 0, vy: 0 }); };
    foe.skill = { ...foe.skill, reaction: 99, dodge: 0 };
    const run = (seconds, input = {}) => { for (let t = 0; t < seconds; t += 1 / 60) { face(); foe.shots = 0; foe.refill = 9; world.step(1 / 60, { ...EMPTY_INPUT, ...input }, true); } };
    const shoot = () => { run(1 / 60, { shootEdge: true }); run(0.4); };
    return { world, me, foe, run, shoot };
  }

  it("takes as many hearts a hit as its level says; a robot's hit takes one", () => {
    const { me, foe, shoot, world } = duel(armForWorld({ id: "quiet", level: 3 }));
    expect([me.weapon, foe.weapon]).toEqual(["quiet", "base"]);
    shoot();
    expect(foe.hp).toBe(5 - 1.5);
    expect(world.p1.hp).toBe(5);
  });

  it("fills up with the clip, and a level 1 BLASTER is as it always was", () => {
    const { me, foe, run, shoot } = duel(armForWorld({ id: "punch", level: 1 }));
    shoot(); shoot();
    expect([me.weapon, me.shots]).toEqual(["base", 1]); // PUNCH has two shots a clip, the third is the BLASTER's
    run(3.2);
    expect([me.weapon, me.uses, me.shots, foe.hp]).toEqual(["punch", 2, 3, 3]);
    const plain = duel(armForWorld(matchArm(p({}))));
    plain.shoot();
    expect([plain.me.weapon, plain.foe.hp]).toEqual(["base", 4]);
  });
});
