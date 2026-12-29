import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { createHush, createLie, createPlates, createRing, HUSH_PLAYS } from "../src/tower/bossTricks.js";
import { TRICKS } from "../src/tower/towerWorld.js";
import { PLATES } from "../src/hero/dots/lightsout/hollow.js";

// The bosses of chapters 7 to 10 (tower/bossTricks.js), the rules alone.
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

describe("the Keeper's ring lives on two lamps", () => {
  const make = () => {
    const { ctx, said } = world();
    const items = [[-8, 0], [6, 0], [2, 4], [12, 8]].map(([x, y]) => ({ x, y, state: "sleep", t: 0 }));
    ctx.p1 = { x: 0, y: 0, ko: 0 };
    ctx.lamps = { items, wake: (l) => { l.state = "burn"; }, snuff: (l) => { l.state = "rest"; } };
    const f = { x: 5, y: 0, ko: 0, team: 1, bot: {}, haunt: { hit() {}, still() {} } };
    const trick = createRing(ctx, f, TRICKS);
    trick.reset(1);
    return { ctx, f, said, trick };
  };
  it("no shot reaches him until both lamps are shot out, and the ring comes back later", () => {
    const { ctx, said, trick } = make();
    run(trick, TRICKS.ringFirst + 0.1);
    expect(trick.lamps).toHaveLength(TRICKS.ringLamps);
    const shoot = (lamp, owner = ctx.p1) => trick.onBullet({ owner, x: lamp.x, y: lamp.y }, 0, 0, (l) => l === lamp);
    shoot(trick.lamps[0], {}); // his own shot does nothing
    shoot(trick.lamps[0]);
    expect(trick.shields()).toBe(true);
    shoot(trick.lamps[0]);
    expect(trick.shields()).toBe(false);
    expect(said.at(-1)).toBe("ringoff");
    run(trick, TRICKS.ringRests + 0.1);
    expect(trick.shields()).toBe(true);
  });
  it("he spares Glim: no level shot while Glim floats between the two", () => {
    const { f, trick } = make();
    trick.glim.set(2, 1.2, 0);
    expect(trick.spares()).toBe(true);
    f.x = -5; // now Glim is behind the player
    expect(trick.spares()).toBe(false);
  });
});

describe("Hush, one match in three parts", () => {
  const make = (won) => {
    const { ctx, said } = world();
    const slept = [];
    Object.assign(ctx, { p1: { x: 0, y: 0, ko: 0, score: won, maxHp: 9, speed: 1.1 }, lamps: { items: [], sleep: (on) => slept.push(on) }, map: { half: 20, floors: [{ x0: -10, x1: 10, y: 0 }, { x0: 2, x1: 10, y: 4 }] } });
    const f = { x: 0, y: 0, ko: 0, hp: 13, maxHp: 13, score: 0, team: 1, bot: {}, haunt: { hit() {}, still() {}, clear() {} } };
    const trick = createHush(ctx, f, TRICKS);
    trick.reset();
    return { ctx, f, said, slept, trick };
  };
  it("the part is the number of rounds the player has won, so a lost round takes nothing away", () => {
    for (const won of [0, 1, 2]) expect(make(won).trick.part).toBe(won);
    const { f, trick } = make(1);
    f.score = 2; // he won two rounds
    trick.reset();
    expect(trick.part).toBe(1);
    expect(f.maxHp).toBe(13 + TRICKS.hushHearts[1]); // his hearts do not add up from round to round
  });
  it("part 1 moves as fast as the player, part 2 plays every old boss in turn", () => {
    const first = make(0);
    expect([first.trick.now, first.f.speed]).toEqual(["echo", 1.1]);
    const { trick } = make(1), seen = new Set();
    for (let t = 0; t < HUSH_PLAYS.length * TRICKS.hushPlays; t += DT) { trick.tick(DT, true); if (trick.now) seen.add(trick.now); }
    expect([...seen].sort()).toEqual([...HUSH_PLAYS].sort());
  });
  it("in the last dark no lamp works, and each hit carries the spark a floor up", () => {
    const { f, said, slept, trick } = make(2);
    expect([slept.at(-1), f.maxHp]).toEqual([true, TRICKS.darkHits]);
    trick.struck();
    expect([f.y, said.at(-1)]).toEqual([4, "aim"]);
  });
});
