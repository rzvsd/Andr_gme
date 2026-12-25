import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { FAMILY, getMember } from "../src/hero/dots/family/index.js";
import { ENTRANCE, POSE, WIN_MS, createDotMotion } from "../src/hero/dots/motion.js";
import { EV, createRigState } from "../src/hero/lantern/rigState.js";
import { getHeroDef } from "../src/scenes/versus/versusHeroLayer.js";
import { createFighterView } from "../src/tower/fighterView.js";

// The champion entrance (T-395): drop, slam, roar. Visual only; the other acts and the family heroes do not change.

const DT = 1 / 60;
const sink = () => {
  const rig = { state: { glowUp: false }, setGlowUp() {}, last: null, pose(p) { this.last = Float32Array.from(p); } };
  return rig;
};

// A scripted run of every act; one checksum per hero. The numbers were taken from motion.js before T-395.
function familyRun(id, menu) {
  const m = createDotMotion(getMember(id), { menu, seed: 2 });
  const st = createRigState();
  let sum = 0;
  const rig = { state: { glowUp: false }, setGlowUp() {}, pose(p) { for (let i = 0; i < p.length; i += 1) sum += p[i] * ((i % 7) + 1); } };
  for (let k = 0; k < 600; k += 1) {
    st.ev = 0; st.vx = k > 30 && k < 90 ? 5 : 0;
    if (k === 100) { st.ev = EV.jump; st.onGround = false; st.vy = 8; }
    if (!st.onGround) { st.vy -= 22 / 60; st.y += st.vy / 60; if (st.y <= 0) { st.y = 0; st.vy = 0; st.onGround = true; st.ev |= EV.land; } }
    if (k === 200 || k === 230) st.ev |= EV.shot;
    if (k === 280) { st.ev |= EV.hit; st.hitDir = -1; }
    if (k === 360) st.ev |= EV.win;
    if (k === 470) st.ev |= EV.respawn;
    if (k === 500) m.trim(true);
    m.step(st, DT);
    m.apply(rig, 0.5);
  }
  return Math.round(sum * 1000) / 1000;
}
const BEFORE = {
  dot: [30822.62, 31318.147], clunk: [31895.916, 32372.864], zip: [31447.719, 31843.582], hoop: [31743.516, 31883.615],
  nova: [31754.25, 31759.466], nap: [29404.839, 29451.651], ray: [32623.666, 32774.34], gulp: [32845.934, 33156.919],
  krag: [32165.785, 32711.283], "maw-3": [33983.634, 34143.564],
};

// Runs an entrance on a fresh motion and gives every pose, one per tick.
function entrance(id, opts = {}) {
  const m = createDotMotion(getMember(id), opts);
  const st = createRigState();
  const rig = sink();
  const poses = [];
  const dust = [];
  m.step(st, DT);
  m.enter();
  for (let k = 0; k < 120; k += 1) {
    const out = m.step(st, DT);
    if (out.dust) dust.push([k, out.dust, out.dustKind]);
    m.apply(rig, 1);
    poses.push({ act: m.act, entering: m.entering, p: rig.last });
  }
  return { m, poses, dust };
}

describe("champion entrance (T-395)", () => {
  it("does not change any other act or any family hero", () => {
    expect(WIN_MS).toBe(1600);
    for (const [id, [match, menu]] of Object.entries(BEFORE)) {
      expect(familyRun(id, false), id).toBe(match);
      expect(familyRun(id, true), `${id} menu`).toBe(menu);
    }
    expect(Object.keys(BEFORE)).toEqual(expect.arrayContaining(FAMILY.map((d) => d.id)));
  });

  it("drops in from above, slams down, roars and ends in its time", () => {
    for (const id of ["krag", "bolt", "eclipse", "crater", "frost", "viper", "maw", "zorg", "krag-3", "dot"]) {
      const { poses, dust } = entrance(id);
      const at = (s) => poses[Math.round(s / DT) - 1];
      expect(ENTRANCE.seconds).toBeGreaterThanOrEqual(1.2);
      expect(ENTRANCE.seconds).toBeLessThanOrEqual(1.6);
      expect(at(0.02).p[POSE.bob], id).toBeGreaterThan(ENTRANCE.drop * 0.9); // high up at the start
      expect(at(ENTRANCE.land + 0.05).p[POSE.bob], id).toBeLessThan(0.1); // on the ground
      const squash = Math.min(...poses.slice(Math.round(ENTRANCE.land / DT), Math.round((ENTRANCE.land + 0.2) / DT)).map(({ p }) => p[POSE.sq]));
      expect(squash, id).toBeLessThan(0.8); // a heavy squash
      expect(dust.find(([, n, kind]) => kind === "slam" && n === 7), id).toBeTruthy(); // the big dust burst
      expect(Math.abs(at(ENTRANCE.land + 0.05).p[POSE.ripple]), id).toBeGreaterThan(0.8); // the ripple
      const roar = at((ENTRANCE.roar + ENTRANCE.calm) / 2).p;
      expect(roar[POSE.open], id).toBeGreaterThan(1.2); // mouth wide
      expect(roar[POSE.lid], id).toBeGreaterThan(0.15); // stern brows
      for (const { p } of poses) for (const v of p) expect(Number.isFinite(v), id).toBe(true);
      const end = poses.findIndex((q) => !q.entering);
      expect(end, id).toBeGreaterThan(0);
      expect((end + 1) * DT, id).toBeCloseTo(ENTRANCE.seconds, 1);
      expect(poses[end].act, id).toBe("idle");
      expect(poses.at(-1).p[POSE.bob], id).toBeCloseTo(0, 2);
      // the fighter's own place never moves
      for (const { p } of poses) { expect(p[POSE.x]).toBe(0); expect(p[POSE.y]).toBe(0); }
    }
  });

  it("can start again, and a respawn ends it", () => {
    const m = createDotMotion(getMember("maw"));
    const st = createRigState();
    m.enter();
    for (let k = 0; k < 50; k += 1) m.step(st, DT);
    expect(m.entering).toBe(true);
    m.enter();
    const rig = sink();
    m.step(st, DT);
    m.apply(rig, 0.5);
    expect(rig.last[POSE.bob]).toBeGreaterThan(ENTRANCE.drop * 0.9); // back at the top, with no in-between frame
    st.ev = EV.respawn;
    m.step(st, DT);
    expect(m.entering).toBe(false);
  });

  it("shakes less with reduced effects", () => {
    const shake = (reduce) => {
      const { poses } = entrance("krag", { reduce });
      const roll = poses.slice(Math.round(0.8 / DT), Math.round(1.2 / DT)).map(({ p }) => p[POSE.roll]);
      return Math.max(...roll) - Math.min(...roll);
    };
    expect(shake(true)).toBeLessThan(shake(false) * 0.6);
  });

  it("the fighter view plays it on the tick after the respawn and tells the scene while it runs", () => {
    const scene = new THREE.Scene();
    const view = createFighterView(scene, getHeroDef("krag"));
    const f = { x: 3, y: 1, vx: 0, vy: 0, onGround: true, climbing: null, facing: -1, ko: 0, locker: null, reveal: 0, team: 1, hitDir: 0, ev: 0 };
    expect(view.entering).toBe(false);
    view.entrance();
    expect(view.entering).toBe(true);
    f.ev = EV.respawn; // the round's respawn comes in the same tick: it must not cancel the entrance
    view.endStep(f, DT, false);
    f.ev = 0;
    let ticks = 1;
    let slam = false;
    while (view.entering && ticks < 200) {
      view.endStep(f, DT, false);
      slam ||= view.dust.mesh.visible && view.dust.mesh.count === 7;
      ticks += 1;
    }
    expect(slam).toBe(true);
    expect(ticks * DT).toBeGreaterThan(ENTRANCE.seconds - 0.05);
    expect(ticks * DT).toBeLessThan(ENTRANCE.seconds + 0.1);
    expect([f.x, f.y]).toEqual([3, 1]); // the view never writes to the fighter
    view.draw(1);
    expect(view.rig.root.position.x).toBe(3);
    view.dispose();
  });
});
