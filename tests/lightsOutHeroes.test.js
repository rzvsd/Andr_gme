// LIGHTS OUT! heroes (T-483) and their eyes and grin in the dark (T-484, T-485).
import { meshOf } from "../src/hero/dots/load.js";
import { existsSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { seededRandom } from "../src/config/progress.js";
import { EMPTY_INPUT, TRICKS, createTowerWorld } from "../src/tower/towerWorld.js";
import { useBakedMeshes } from "./helpers/menuScreens.js";
import { FAMILY, getMember } from "../src/hero/dots/family/index.js";
import { FORMS, LO_LOOKS, baseOf, formLook, formOf, loLook } from "../src/hero/dots/lightsout/index.js";
import { buildDot } from "../src/hero/dots/buildDot.js";
import { fragmentShader } from "../src/hero/dots/paint.js";
import { THINGS_DEF } from "../src/hero/dots/things.js";
import { ARMS_DEF } from "../src/hero/dots/arms.js";
import { creatureSfx, TELL_MARKS } from "../src/hero/lantern/voices.js";
import { getHeroDef } from "../src/scenes/versus/versusHeroLayer.js";
import { heroTint } from "../src/hero/championPowers.js";
import { ROSTER } from "../src/hero/roster.js";
import { HAUNT, createHaunt, createStillWatch, faceAt, hauntSign } from "../src/hero/haunt.js";

const IDS = ["gulp1", "gulp4", "nap1", "nap4", "dot1", "dot4", "clunk1", "clunk4", "gulpdark", "boo", "bite1", "bite4", "mawking", "ruby", "zip1", "zip4", "crash", "mochi1", "mochi4", "thorn", "ray1", "ray4", "eclking", "kragg", "boltg", "craterg", "frostg", "viperg", "zorgg", "hollow", "nova1", "nova4", "hoop1", "hoop4", "keeper", "hushdark", "hush1", "hush4"]; // the heroes of LIGHTS OUT! and the bosses and guardians of its ten chapters
const run = (h, seconds, dt = 1 / 60) => {
  const faces = [];
  for (let t = 0; t < seconds; t += dt) { const f = h.step(dt); faces.push(f && { ...f }); }
  return faces;
};

describe("LIGHTS OUT! forms are ready to play (T-483)", () => {
  it("has forms 1 and 4 of Dot, Gulp, Nap, Clunk and Bite, and maps them both ways", () => {
    expect(LO_LOOKS.map((d) => d.id).sort()).toEqual([...IDS].sort());
    for (const [hero, forms] of Object.entries(FORMS)) {
      for (const form of forms) {
        const id = formLook(hero, form);
        expect(loLook(id)).not.toBeNull();
        expect(baseOf(id)).toBe(hero);
        expect(formOf(id)).toBe(form);
      }
    }
    expect(formLook("gulp", 2)).toBe("gulp");
    expect(baseOf("zip")).toBe("zip");
    expect(formOf("gulp")).toBeNull();
    expect([baseOf("gulpdark"), formOf("gulpdark")]).toEqual(["gulp", 4]); // a boss look of Gulp's shape
    expect(baseOf("boo")).toBe("nap"); // a Dreamer on Nap's rig
    expect([baseOf("bite1"), baseOf("mawking"), baseOf("ruby")]).toEqual(["bite", "gulp", "clunk"]); // Bite is a hero of his own; a Void and an Ember
  });

  it.each(IDS)("%s has the rig, size and hit box of its hero, its meshes, a voice and a tell mark", (id) => {
    const look = loLook(id);
    const base = FAMILY.find((d) => d.id === ({ bite: "gulp", mochi: "dot", hush: "dot" }[look.base] ?? look.base)); // Bite and Mochi are new: a Void sized as Gulp, a Sprout sized as Dot
    expect(base).toBeTruthy();
    expect(look.height).toBe(base.height);
    expect(look.hand).toBeTruthy();
    for (const size of ["big", "small"]) {
      const file = `src/hero/dots/baked/${meshOf(look)}.${size}.bin`; // a guardian wears the mesh of its champion
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(10_000);
    }
    expect(TELL_MARKS[look.tellMark]).toBeTypeOf("function");
    for (const moment of ["shot", "hit", "land", "ko"]) expect(creatureSfx(id, moment)).toMatch(/^voice_/);
    const def = getHeroDef(id);
    expect(def.id).toBe(id);
    expect(def.member).toBe(look);
    expect(getMember(id)).toBe(look);
    expect(heroTint(id)).toBe(heroTint(look.base));
  });

  it("keeps Classic as it is: the forms are not in ROSTER", () => {
    expect(ROSTER.map((c) => c.id)).toEqual(FAMILY.map((d) => d.id));
    for (const id of IDS) expect(ROSTER.some((c) => c.id === id)).toBe(false);
  });
});

describe("the eyes and grin in the dark: drawing (T-484)", () => {
  it.each([...IDS, ...FAMILY.map((d) => d.id)])("the shader of %s knows the haunt", (id) => {
    const src = fragmentShader(getMember(id));
    expect(src).toContain("uniform vec4 uHaunt");
    expect(src).toContain("if(uHaunt.x>.5){");
    expect(src).toMatch(/if\(uHull>0\.\)\{if\(uHaunt\.x>\.5\)discard;/); // no outline gives the body away
  });

  it("Gulp's grin is its painted grin, the others show their mouth", () => {
    for (const id of ["gulp1", "gulp4"]) {
      const src = fragmentShader(getMember(id));
      expect(src).toContain("grinOn=max(grinOn,a*");
      expect(src).not.toContain("grinOn=max(grinOn,mouthOn)");
    }
    for (const id of ["nap1", "nap4", "dot1", "dot4"]) expect(fragmentShader(getMember(id))).toContain("grinOn=max(grinOn,mouthOn)");
  });

  it("only the things layer turns glow into lights, never the weapon", () => {
    expect(fragmentShader(THINGS_DEF)).toContain("lights=max(lights,step(.3,glow))");
    expect(fragmentShader(ARMS_DEF)).not.toContain("lights=max(lights,step(.3,glow))");
  });

  it("setHaunt switches the look and clamps, null draws the whole hero", () => {
    const rig = buildDot(getMember("gulp1"), { size: "small", light: "match" });
    const u = rig.meshes[1].material.uniforms.uHaunt.value;
    rig.setHaunt({ eyes: 2, grin: -1 });
    expect([u.x, u.y, u.z]).toEqual([1, 1, 0]);
    rig.setHaunt({ eyes: 0, grin: 0 });
    expect(u.x).toBe(0);
    rig.setHaunt({ eyes: 0.5, grin: 0.25 });
    expect([u.x, u.y, u.z, u.w]).toEqual([1, 0.5, 0.25, 0]);
    expect(rig.state.haunt).toBe(true);
    rig.setHaunt(null);
    expect(u.x).toBe(0);
    expect(rig.state.haunt).toBe(false);
    rig.dispose();
  });

  it("draws the face larger, grown from its middle, and only for the face alone", () => {
    const rig = buildDot(getMember("gulp1"), { size: "small", light: "match" });
    const pose = new Float32Array(64);
    rig.setHaunt({ eyes: 1, grin: 0, size: 2 });
    rig.pose(pose, 0);
    expect(rig.root.scale.y).toBe(2);
    expect(rig.root.position.y).toBeLessThan(0);
    rig.setHaunt(null);
    rig.pose(pose, 0);
    expect([rig.root.scale.y, rig.root.position.y]).toEqual([1, 0]);
    rig.dispose();
  });

  it("a shadow stays a black shape with its eyes where light falls on it", () => {
    const rig = buildDot(getMember("nap1"), { size: "small", light: "match" });
    const u = rig.meshes[1].material.uniforms.uHaunt.value;
    rig.setHaunt({ eyes: 1, grin: 0, shade: true, size: 2 });
    expect([u.x, u.y, u.z]).toEqual([2, 1, 0]);
    expect(rig.state).toMatchObject({ haunt: false, faceSize: 1 }); // its body is there
    expect(fragmentShader(getMember("nap1"))).toContain("if(uHaunt.x<1.5)discard;");
    rig.dispose();
  });

  it("Dot's lights are its sign; the tint comes from the hero", () => {
    const dot = buildDot(getMember("dot4"), { size: "small", light: "match" });
    dot.setHaunt({ eyes: 1, grin: 0 });
    expect(dot.meshes[1].material.uniforms.uHaunt.value.w).toBe(1);
    const gulp = buildDot(getMember("gulp1"), { size: "small", light: "match" });
    const nap = buildDot(getMember("nap1"), { size: "small", light: "match" });
    expect(gulp.meshes[1].material.uniforms.uHauntCol.value).not.toEqual(nap.meshes[1].material.uniforms.uHauntCol.value);
    for (const r of [dot, gulp, nap]) r.dispose();
  });
});

describe("the eyes and grin in the dark: when (T-484)", () => {
  it("before a shot the eyes open first, then the grin, and both close after the shot", () => {
    const h = createHaunt();
    h.glow(0.8);
    const faces = run(h, 2);
    const eyesAt = faces.findIndex((f) => f?.eyes > 0.5);
    const grinAt = faces.findIndex((f) => f?.grin > 0.5);
    expect(eyesAt).toBeGreaterThan(0);
    expect(grinAt).toBeGreaterThan(eyesAt);
    expect(grinAt / 60).toBeLessThan(0.8); // the grin is there before the shot goes
    const end = faces.findIndex((f, i) => i > grinAt && f === null);
    expect(end / 60).toBeCloseTo(0.8 + HAUNT.shotHold + HAUNT.close, 1);
    expect(faces.slice(end).every((f) => f === null)).toBe(true);
  });

  it("the face waits, open, while it still aims, and closes after the shot", () => {
    const h = createHaunt();
    h.glow(0.4);
    let f = null;
    for (let t = 0; t < 3; t += 1 / 60) f = h.step(1 / 60, true);
    expect(f).toMatchObject({ eyes: 1, grin: 1 });
    const after = run(h, 1).filter(Boolean).length / 60;
    expect(after).toBeGreaterThan(0.1);
    expect(after).toBeLessThan(HAUNT.shotHold + HAUNT.close + 0.1);
  });

  it("a short glow still shows the whole face", () => {
    const h = createHaunt();
    h.glow(0.1);
    expect(Math.max(...run(h, 1).map((f) => f?.grin ?? 0))).toBeGreaterThan(0.9);
  });

  it("after a hit only the grin stays, about a second", () => {
    const h = createHaunt();
    h.hit();
    const faces = run(h, 1.5);
    expect(faces.every((f) => !f || f.eyes === 0)).toBe(true);
    const shown = faces.filter((f) => f?.grin > 0.5).length / 60;
    expect(shown).toBeGreaterThan(0.7);
    expect(shown).toBeLessThanOrEqual(HAUNT.hitFor);
  });

  it("standing still brings two eyes that blink once and go, with no grin", () => {
    const h = createHaunt();
    h.still();
    const eyes = run(h, 2).map((f) => f?.eyes ?? 0);
    expect(eyes.every((e, i) => i === 0 || e >= 0)).toBe(true);
    const peak = Math.max(...eyes);
    const mid = eyes.slice(10, Math.round(HAUNT.stillFor * 60) - 10);
    expect(peak).toBeGreaterThan(0.9);
    expect(Math.min(...mid)).toBeLessThan(0.2); // the blink
    expect(eyes.filter((e) => e > 0).length / 60).toBeLessThanOrEqual(HAUNT.stillFor);
  });

  it("a moment that matters more is never cut short", () => {
    const h = createHaunt();
    h.glow(1);
    run(h, 0.3);
    expect(h.still()).toBe(false);
    expect(h.hit()).toBe(false);
    expect(h.kind).toBe("glow");
    const g = createHaunt();
    g.still();
    expect(g.glow(1)).toBe(true);
    expect(g.kind).toBe("glow");
    g.clear();
    expect(g.step(1 / 60)).toBeNull();
  });

  it("faceAt stays in 0..1", () => {
    for (const kind of ["glow", "hit", "still", "none"]) {
      for (let t = 0; t < 2; t += 0.01) {
        const f = faceAt(kind, t, 1.2);
        for (const v of [f.eyes, f.grin]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
      }
    }
  });

  it("the still watch fires after 4 s of standing, then after 6 s more, and any move starts again", () => {
    const w = createStillWatch();
    const fires = [];
    for (let i = 0; i < 60 * 11; i += 1) if (w.step(1 / 60, true)) fires.push(i / 60);
    expect(fires).toHaveLength(2);
    expect(fires[0]).toBeCloseTo(HAUNT.stillAfter, 1);
    expect(fires[1]).toBeCloseTo(HAUNT.stillAfter + HAUNT.stillAgain, 1);
    const v = createStillWatch();
    let fired = false;
    for (let i = 0; i < 60 * 10; i += 1) fired ||= v.step(1 / 60, i % 180 !== 0); // a step every 3 s
    expect(fired).toBe(false);
  });

  it("each Story hero has a sign of its own (T-485)", () => {
    const signs = ["gulp1", "nap1", "dot1"].map((id) => hauntSign(getMember(id)));
    expect(new Set(signs).size).toBe(3);
    expect(hauntSign(getMember("gulp4"))).toBe(signs[0]);
    expect(hauntSign(getMember("clunk"))).toBe("EYES IN THE DARK");
  });
});

describe("the match in the dark", () => {
  useBakedMeshes(["dot1", "gulp1", "nap1", "nap4", "things", "arms"]);
  const stub = () => ({ domElement: {}, info: { render: { calls: 0, triangles: 0 }, programs: [] }, compile() {}, render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, forceContextLoss() {} });
  function match(rivals, haunt) {
    const world = createTowerWorld(["dot1", ...rivals].map(getHeroDef), () => {}, { map: "tower", botPower: -2, haunt, random: seededRandom(5), makeRenderer: stub });
    world.resize(844, 390, 1);
    world.resetRound(0);
    return world;
  }

  it("a rival aims and grins with its eyes and its grin alone; its body needs a light", () => {
    const world = match(["gulp1"], [{}]);
    const { p1, p2 } = world;
    const { rig } = p2.view;
    const faces = {};
    for (let i = 0; i < 60 * 40; i += 1) {
      p1.hp = 5; // nobody falls: the dark goes on
      world.step(1 / 60, EMPTY_INPUT, true);
      if (!p2.haunt.kind || world.isLit()) continue;
      const light = p2.lit || p2.reveal > 0 || p2.glimpse > 0;
      if (p2.face) faces[p2.haunt.kind] = (faces[p2.haunt.kind] ?? 0) + 1;
      expect(p2.face, "the face alone is never in a light").toBe(p2.face && !light);
      if (!light && rig.root.visible) expect(rig.state.haunt, p2.haunt.kind).toBe(true);
    }
    expect(Object.keys(faces).sort()).toEqual(["glow", "hit", "still"]);
    world.dispose();
  });

  it("the shadow of level 20 stays a shadow with the lights on and in a replay", () => {
    const world = match(["nap4", "nap1"], [{}, { shadow: true }]);
    const shade = () => world.bots.map((f) => f.view.rig.meshes[1].material.uniforms.uHaunt.value.x);
    world.setLit(true);
    for (let i = 0; i < 120; i += 1) world.step(1 / 60, EMPTY_INPUT, true);
    expect(shade()).toEqual([0, 2]);
    world.startReplay(0.2, 0);
    world.replayStep(1 / 60);
    expect(shade()).toEqual([0, 2]);
    world.dispose();
  });

  // Razvan, 2026-12-28: on levels 1-9 one fights a stranger: eyes and a smile, a black shape even in the light, "???".
  it("the stranger of levels 1-9 is a black shape with eyes and a smile, also with the lights on", async () => {
    const { foesOf, foeName } = await import("../src/story/foes.js");
    for (let n = 1; n <= 9; n += 1) for (const f of foesOf(n, {})) expect([f.shadow, f.smile, foeName(f)], `level ${n}`).toEqual([true, true, "???"]);
    expect(foesOf(10, {})[0].shadow).toBeFalsy(); // level 10 shows who it was
    const world = match(["gulp1"], [{ shadow: true, smile: true }]);
    world.setLit(true);
    for (let i = 0; i < 120; i += 1) world.step(1 / 60, EMPTY_INPUT, true);
    const haunt = world.p2.view.rig.meshes[1].material.uniforms.uHaunt.value;
    expect([haunt.x, haunt.y]).toEqual([2, 1]);
    expect(haunt.z).toBeGreaterThan(0.3);
    world.dispose();
  });

  it("Dark Gulp does what the player did half a second ago (TRICKS.echo)", () => {
    const world = match(["gulp1"], [{ trick: "echo" }]);
    const { p1, p2 } = world;
    const presses = [60, 140, 220, 300, 380, 460];
    const jumps = [];
    for (let i = 0; i < 60 * 9; i += 1) {
      p1.hp = p2.hp = 99;
      const wasDown = p2.onGround;
      world.step(1 / 60, presses.includes(i) ? { ...EMPTY_INPUT, jumpEdge: true } : EMPTY_INPUT, true);
      if (wasDown && !p2.onGround && p2.vy > 0) jumps.push(i);
    }
    // When it stands on the floor at that moment (its own hops come too), it jumps TRICKS.echo s after the player.
    const late = Math.round(TRICKS.echo * 60);
    const echoed = presses.filter((i) => jumps.some((j) => j >= i + late - 1 && j <= i + late + 2));
    expect(echoed.length, `its jumps: ${jumps}`).toBeGreaterThanOrEqual(2);
    world.dispose();
  });

  it("a copy of Boo never shoots, goes in a light and comes back beside Boo", () => {
    const world = match(["nap1", "nap1"], [{}, { shadow: true, trick: "decoy" }]);
    const [boo, copy] = world.bots;
    world.p1.hp = 99;
    let shots = 0;
    for (let i = 0; i < 60 * 8; i += 1) {
      const before = copy.shots;
      world.step(1 / 60, EMPTY_INPUT, true);
      if (copy.shots < before) shots += 1;
    }
    expect(shots).toBe(0);
    world.setLit(true);
    world.step(1 / 60, EMPTY_INPUT, true);
    expect(copy.out).toBe(true);
    world.setLit(false);
    for (let i = 0; i < 60 * TRICKS.decoyBack + 10; i += 1) world.step(1 / 60, EMPTY_INPUT, true);
    expect(copy.out).toBe(false);
    expect(Math.abs(copy.x - boo.x)).toBeLessThan(3);
    world.dispose();
  });

  it("Maw eats shots while his mouth is open, takes them while he chews, and spits back what he ate", () => {
    const world = match(["mawking"], [{ trick: "swallow" }]);
    const [maw] = world.bots;
    world.p1.hp = 99;
    const hp = maw.hp;
    world.hit(maw, 1);
    world.hit(maw, 1);
    expect([maw.hp, maw.maw.held]).toEqual([hp, 2]); // eaten
    for (let i = 0; i < 60 * TRICKS.mawOpen + 2; i += 1) world.step(1 / 60, EMPTY_INPUT, true);
    expect(maw.maw.open).toBe(false);
    world.hit(maw, 1);
    expect(maw.hp).toBe(hp - 1); // chewing: it counts
    let spat = 0;
    for (let i = 0; i < 60 * (TRICKS.mawChew + 1); i += 1) {
      const before = maw.shots;
      world.step(1 / 60, EMPTY_INPUT, true);
      if (maw.shots < before) spat += 1;
    }
    expect(spat).toBeGreaterThanOrEqual(2); // the two he ate
    world.dispose();
  });

  it("Ruby is stone in the dark, soft while a lamp burns, and blows the lamps out", () => {
    const world = match(["ruby"], [{ trick: "stone" }]);
    const [ruby] = world.bots;
    const hp = ruby.hp;
    world.hit(ruby, 1);
    expect(ruby.hp).toBe(hp); // the first hit in the dark only chips
    world.hit(ruby, 1);
    expect(ruby.hp).toBe(hp - 1); // the second counts
    const lamp = world.lamps.items[0];
    Object.assign(lamp, { state: "burn", t: 4 });
    world.hit(ruby, 1);
    world.hit(ruby, 1);
    expect(ruby.hp).toBe(hp - 3); // a lamp burns: every hit counts
    world.p1.hp = 99;
    for (let i = 0; i < 60 * TRICKS.rubyBlow + 2; i += 1) world.step(1 / 60, EMPTY_INPUT, true);
    expect(world.lamps.items.some((l) => l.state === "burn")).toBe(false); // she blew it out
    world.dispose();
  });

  it("Crash warns with a glitch, then flips one thing in turn: the light, the bridges, the way shots fly", () => {
    const events = [];
    const world = createTowerWorld(["dot1", "crash"].map(getHeroDef), (kind, data) => events.push([kind, data]), { map: "w10", botPower: -2, haunt: [{ trick: "glitch" }], random: seededRandom(5), makeRenderer: stub });
    world.resize(844, 390, 1);
    world.resetRound(0);
    world.p1.hp = 99;
    const flips = [], heights = new Set();
    for (let i = 0; i < 60 * TRICKS.crashEvery * 3.2; i += 1) {
      world.step(1 / 60, EMPTY_INPUT, true);
      for (const m of world.toys.lifts.movers) heights.add(Math.round(m.y * 10) / 10);
    }
    let warned = 0;
    for (const [kind, data] of events) {
      if (kind === "glitch") warned += 1;
      if (kind === "glitched") {
        flips.push(data.what);
        expect(warned).toBe(flips.length); // never without a warning
      }
    }
    expect(flips.slice(0, 3)).toEqual(["light", "floor", "curve"]);
    expect([heights.has(4.4), heights.has(7.1)]).toEqual([true, true]); // a bridge went up
    world.dispose();
  });

  it("Thorn's flowers are eyes in the dark that shoot where they saw you; a shot shuts one, light opens them all", () => {
    const events = [];
    const world = createTowerWorld(["dot1", "thorn"].map(getHeroDef), (kind) => events.push(kind), { map: "w3", botPower: -2, haunt: [{ trick: "eyes" }], random: seededRandom(5), makeRenderer: stub });
    world.resize(844, 390, 1);
    world.resetRound(1);
    const [thorn] = world.bots;
    const { flowers } = world.garden;
    expect(flowers.length).toBeGreaterThanOrEqual(6);
    const [eye] = flowers;
    const stand = (seconds) => { for (let i = 0; i < 60 * seconds; i += 1) { Object.assign(world.p1, { x: eye.x + 3, y: eye.y, vx: 0, vy: 0, hp: 99 }); Object.assign(thorn, { x: 30, y: 0, asleep: 1 }); world.step(1 / 60, EMPTY_INPUT, true); } };
    stand(4.5);
    expect(events).toContain("stare");
    expect(events).toContain("seed");
    expect(world.p1.hp).toBe(99);
    world.setLit(true);
    events.length = 0;
    stand(4);
    expect(events).not.toContain("stare"); // light is safe here
    world.setLit(false);
    for (const o of flowers) o.shut = 9;
    stand(4);
    expect(events).not.toContain("stare"); // shut
    world.dispose();
  });

  it("when the real Boo falls the round is won, whatever his copy does", () => {
    const events = [];
    const world = createTowerWorld(["dot1", "nap1", "nap1"].map(getHeroDef), (kind) => events.push(kind), { map: "tower", botPower: -2, haunt: [{}, { shadow: true, trick: "decoy" }], random: seededRandom(5), makeRenderer: stub });
    world.resize(844, 390, 1);
    world.resetRound(0);
    const [boo] = world.bots;
    boo.hp = 0.01;
    world.hit(boo, 1);
    expect(events).toContain("ko");
    world.dispose();
  });
});
