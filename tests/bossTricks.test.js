import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { createLie, createPlates } from "../src/tower/bossTricks.js";
import { TRICKS } from "../src/tower/towerWorld.js";
import { PLATES } from "../src/hero/dots/lightsout/hollow.js";

// The bosses of chapters 7 and 8 (tower/bossTricks.js), the rules alone.
const DT = 1 / 60;
const run = (trick, s, active = true) => { for (let t = 0; t < s; t += DT) trick.tick(DT, active); };
const world = () => {
  const said = [];
  return { said, ctx: { THREE, scene: new THREE.Scene(), map: { half: 20 }, fx: { pick() {} }, glow: () => new THREE.MeshBasicMaterial(), onEvent: (kind) => said.push(kind) } };
};

describe("Eclipse lies", () => {
  const make = () => {
    const { ctx, said } = world();
    const face = [];
    const f = { x: 0, y: 0, facing: -1, ko: 0, team: 1, bot: { aiming: false, burst: false }, haunt: { glow: () => face.push("glow"), hit: () => face.push("smile"), clear: () => face.push("gone") } };
    const trick = createLie(ctx, f, TRICKS);
    trick.reset(1);
    return { f, face, said, trick };
  };
  it("his face glows when no shot comes, and his crown tips only before a real one", () => {
    const { f, face, trick } = make();
    run(trick, 8);
    expect(face.filter((k) => k === "glow").length).toBeGreaterThanOrEqual(2);
    expect(f.tip).toBe(0);
    face.length = 0;
    f.bot.aiming = true;
    run(trick, TRICKS.crownTips + 0.05);
    expect(f.tip).toBe(1);
    run(trick, 5);
    expect(face).toEqual([]); // never both: the crown does not lie
    f.bot.aiming = false;
    run(trick, 0.5);
    expect(f.tip).toBe(0);
  });
  it("before the first round he smiles, sees Glim, stops smiling and steps back", () => {
    const { f, face, trick } = make();
    trick.reset(0);
    for (let t = 0; t < 2.5; t += DT) trick.wakeUp(DT);
    expect([face[0], face.at(-1)]).toEqual(["smile", "gone"]);
    expect(f.x).toBeGreaterThan(0.4); // away from the player, whom he faces
  });
});

describe("the Hollow King hides behind six plates", () => {
  const make = (index = 1) => {
    const { ctx, said } = world();
    const f = { x: 0, y: 0, ko: 0, hp: 6, maxHp: 6, team: 1, haunt: { still() {} } };
    const trick = createPlates(ctx, f, TRICKS, PLATES);
    trick.reset(index);
    return { f, said, trick };
  };
  it("only a shot from the side that glows counts, and the side changes", () => {
    const { said, trick } = make();
    const open = () => [-1, 1].filter((dir) => !trick.shields(dir));
    run(trick, 0.1);
    const first = open();
    expect(first).toHaveLength(1);
    run(trick, TRICKS.plateSwap);
    expect(open()).toEqual([-first[0]]);
    expect(said).toContain("swap");
  });
  it("a shot straight from above or below always counts", () => expect(make().trick.shields(0)).toBe(false));
  it("loses a plate with each sixth of his hearts and gets faster, and has them all again in the next round", () => {
    const { f, said, trick } = make();
    run(trick, 0.1);
    f.hp = 3;
    run(trick, 0.1);
    expect([f.left, said.includes("plate")]).toEqual([3, true]);
    expect(f.speed).toBeCloseTo(1 + 3 * TRICKS.plateHurry);
    trick.reset(2);
    expect([f.left, f.speed, f.join]).toEqual([6, 1, 1]);
  });
  it("flies together from six sides before the first round only", () => {
    const { f, said, trick } = make(0);
    expect(f.join).toBe(0);
    for (let t = 0; t < TRICKS.platesJoin + 0.1; t += DT) trick.wakeUp(DT);
    expect([f.join, said.filter((k) => k === "clang").length]).toEqual([1, 6]);
  });
});
