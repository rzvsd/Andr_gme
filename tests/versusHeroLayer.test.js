import { readFileSync } from "node:fs";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  HERO_RIG_HEIGHT_UNITS,
  HeroLayer,
  STILL_BOX,
  getHeroDef,
  heroLayer,
  heroLookId,
} from "../src/scenes/versus/versusHeroLayer.js";
import { createProgress, saveProgress } from "../src/config/progress.js";
import { cardDef } from "../src/hero/lantern/cards.js";
import { MenuScene } from "../src/scenes/MenuScene.js";
import { GameOverScene, SHOW_START_MS, SKIP_GUARD_SECONDS } from "../src/scenes/GameOverScene.js";
import { cardRect, cardStills, drawCard } from "../src/ui/lanternCard.js";
import { PLAYER_CHARACTER_ROSTER } from "../src/theme/playerRoster.js";
import { ROSTER, creatureId } from "../src/hero/roster.js";
import { itemName } from "../src/ui/itemNames.js";
import { ARMS_DEF, ARM_IDS } from "../src/hero/dots/arms.js";
import { bonesOf, partsOf } from "../src/hero/dots/body.js";
import { buildDot } from "../src/hero/dots/buildDot.js";
import { dragThing, footOf, thingAt, turnToSee } from "../src/hero/dots/builder.js";
import { FAMILY, getMember } from "../src/hero/dots/family/index.js";
import { keep, letGo, loadMesh, readyMesh } from "../src/hero/dots/load.js";
import { POSE, bendPoint, createDotMotion, topOf } from "../src/hero/dots/motion.js";
import { THINGS, THINGS_DEF } from "../src/hero/dots/things.js";
import { CROWD, DESIGNS, EMPTY_WORLD, addThing, apart, decodeWorld, encodeWorld, freeSpot, removeThing, rivalWorld, sizeThing } from "../src/hero/dots/world.js";
import { EV, createRigState, rigStateOf } from "../src/hero/lantern/rigState.js";
import { RULES } from "../src/hero/lantern/rules.js";
import { TELL_MARKS } from "../src/hero/lantern/voices.js";
import { WEAPONS } from "../src/tower/towerData.js";

// The baked meshes, from the disk in place of the network.
const loadBig = (...ids) => Promise.all(ids.map((id) => loadMesh(id, "big")));
beforeAll(async () => {
  vi.stubGlobal("fetch", async (url) => {
    const file = readFileSync(new URL(`../src/hero/dots/baked/${String(url).split("/").at(-1)}`, import.meta.url));
    return { ok: true, arrayBuffer: async () => file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) };
  });
  await Promise.all([...FAMILY.map((m) => m.id), "things", "arms"].flatMap((id) => [loadMesh(id, "big"), loadMesh(id, "small")]));
  vi.unstubAllGlobals();
});

const fullWorld = THINGS.reduce((world, t) => sizeThing(addThing(world, t.id), t.id, 3), EMPTY_WORLD);

function stubCanvas(copies = []) {
  vi.stubGlobal("OffscreenCanvas", class {
    constructor(width, height) { Object.assign(this, { width, height }); }
    getContext() { return { drawImage: (_, ...r) => copies.push(r) }; }
    transferToImageBitmap() { return { width: this.width, height: this.height }; }
  });
  return copies;
}

// The graphics context of the stub renderer. sync: { signal: the chip is through, made, deleted: the marks, lost, known }.
const chip = (sync) => ({
  isContextLost: () => Boolean(sync.lost), flush() {}, SIGNALED: 1, isSync: () => sync.known !== false,
  fenceSync: () => { sync.made += 1; return {}; }, deleteSync: () => { sync.deleted += 1; }, getSyncParameter: () => (sync.signal ? 1 : 0),
});

// The menu layer with a stub renderer (T-208, DDC 8.2). `seen` gets one record per draw.
function stubLayer() {
  const layer = new HeroLayer();
  const seen = [];
  let ratio = 1;
  const canvas = { style: {}, width: 300, height: 150 };
  layer.canvas = canvas;
  layer.available = true;
  layer.renderer = {
    viewport: null,
    lost: false,
    getContext() { return { isContextLost: () => this.lost }; },
    setPixelRatio: (r) => { ratio = r; },
    getPixelRatio: () => ratio,
    setSize(w, h) { this.setDrawingBufferSize(w, h, ratio); },
    setDrawingBufferSize(w, h, r) {
      ratio = r;
      Object.assign(canvas, { width: w * r, height: h * r });
      this.viewport = [0, 0, w, h];
    },
    setViewport(...v) { this.viewport = v; },
    render(scene, camera) {
      const rigs = [];
      scene.traverseVisible((o) => { if (FAMILY.some((m) => m.id === o.name)) rigs.push(o); });
      seen.push({ rigs, camera, viewport: this.viewport, preset: layer.lightPreset, rims: [...layer.actors.values()].map((x) => x.rig.meshes[0].material.uniforms.uHull.value) });
    },
  };
  let now = 1000;
  return {
    layer, canvas, seen,
    frame(actors, ms = 1000 / 60, more = {}) {
      now += ms;
      return layer.render({ width: 800, height: 400, dpr: 2, unitPx: 80, nowMs: now, actors, ...more });
    },
  };
}

describe("hero layer", () => {
  const at = (slot, heroId, more = {}) => ({ slot, heroId, x: 160, y: 320, facing: 1, ...more });
  const lightsIn = (scene) => {
    let n = 0;
    scene.traverse((o) => { if (o.isLight) n += 1; });
    return n;
  };

  it("maps hero ids, the ids of the two old casts and looks to heroes; an unknown id gives Dot", () => {
    for (const member of FAMILY) expect(getHeroDef(member.id)).toMatchObject({ id: member.id, name: member.name, member });
    for (const { key } of PLAYER_CHARACTER_ROSTER) expect(getHeroDef(key)).toEqual(getHeroDef(creatureId(key)));
    expect(["bonkle", "lug", "fizz", "taper", "dottle", "tuft", "glint", "poff"].map((id) => getHeroDef(id).id)).toEqual(FAMILY.map((m) => m.id));
    for (const id of ["pear", "", undefined]) expect(getHeroDef(id).id).toBe("dot");
    expect(getHeroDef(heroLookId("clunk", fullWorld)).world).toEqual(fullWorld);
    expect(getHeroDef("chonk~tophat~default").world).toEqual(getHeroDef("clunk").world); // the look of an old save
    expect(HERO_RIG_HEIGHT_UNITS).toBe(RULES.hitH);
  });

  it("names every hero of the roster", () => {
    for (const c of ROSTER) expect(itemName("hero", c.id)).toBe(c.name.toUpperCase());
    expect(itemName("hero", "pudd")).toBe("DOT");
  });

  it("gives every hero room in a still, with every toy at its largest", () => {
    for (const member of FAMILY) expect(topOf(member, fullWorld), member.id).toBeLessThan(STILL_BOX.h - STILL_BOX.floor);
  });

  it("reports unavailable without a DOM and renders nothing", () => {
    const layer = new HeroLayer();
    expect(layer.isAvailable()).toBe(false);
    expect(layer.render({ width: 800, height: 400, actors: [] })).toBe(false);
    expect(layer.snapshot(getHeroDef("clunk"), "win", 100, 130)).toBe(null);
    expect(() => layer.clear()).not.toThrow();
  });

  it("keeps one light set: the same count with 1, 4 and 12 actors, after 20 swaps and in both presets", () => {
    const { layer, frame } = stubLayer();
    const lights = [lightsIn(layer.scene)];
    for (const n of [1, 4, 12]) {
      frame(Array.from({ length: n }, (_, i) => at(i, FAMILY[i % 4].id)));
      expect(layer.actors.size).toBe(n);
      lights.push(lightsIn(layer.scene));
    }
    for (let i = 0; i < 20; i += 1) frame([at(0, FAMILY[i % 4].id)]);
    layer.setLightPreset("menu");
    lights.push(lightsIn(layer.scene));
    expect(new Set(lights)).toEqual(new Set([2]));
    layer.clear();
  });

  it("frees a rig on every swap, after the draw that shows the new one, and keeps it when only its world changes", () => {
    const { layer, seen, frame } = stubLayer();
    frame([at("a", "hoop")]);
    const old = layer.actors.get("a").rig;
    const freedAt = [];
    old.materials.owned[0].addEventListener("dispose", () => freedAt.push(seen.length));
    frame([at("a", "clunk")]);
    expect(freedAt).toEqual([2]); // the second draw is done
    const { rig } = layer.actors.get("a");
    const before = layer.stage.children.length;
    for (let i = 0; i < 20; i += 1) frame([at("a", heroLookId("clunk", i % 2 ? fullWorld : EMPTY_WORLD))]);
    expect([layer.actors.get("a").rig, rig.state.world, layer.stage.children.length]).toEqual([rig, fullWorld, before]);
    frame([]); // an actor that is not in the frame goes too
    expect([rig.state.disposed, layer.actors.size]).toEqual([true, 0]);
    frame([at("a", "hoop"), at("b", "hoop")]);
    layer.clear();
    expect(layer.stage.children.length).toBe(0);
  });

  it.each([50, 60, 90, 120, 144])("steps the motion 60 times a second at %i frames a second", (hz) => {
    const { layer, frame } = stubLayer();
    frame([at("a", "dot")]);
    const { motion } = layer.actors.get("a");
    let ticks = 0;
    const alphas = [];
    const { step, apply } = motion;
    motion.step = (state, dt) => {
      expect(dt).toBeCloseTo(1 / 60, 9);
      ticks += 1;
      return step(state, dt);
    };
    motion.apply = (rig, alpha) => {
      alphas.push(alpha);
      apply(rig, alpha);
    };
    for (let i = 0; i < hz; i += 1) frame([at("a", "dot")], 1000 / hz);
    expect(Math.abs(ticks - 60)).toBeLessThanOrEqual(1);
    expect(alphas.every((x) => x >= 0 && x < 1)).toBe(true);
    ticks = 0;
    frame([at("a", "dot")], 5000); // back from the background: no long catch-up
    expect(ticks).toBeLessThanOrEqual(7);
    layer.clear();
  });

  it("sets the rim of every actor right before each draw, from the px per unit of that draw", () => {
    const { layer, seen, frame } = stubLayer();
    for (const unitPx of [80, 33]) {
      frame([at("a", "hoop"), at("b", "zip")], 16, { unitPx });
      expect(seen.at(-1).rims).toEqual([RULES.rimPx / unitPx, RULES.rimPx / unitPx]);
    }
    layer.clear();
  });

  it("puts the feet at the given screen point, in the look of the entry, with its weapon, rim and dim", () => {
    const { layer, frame } = stubLayer();
    frame([at("a", heroLookId("zip", fullWorld))]);
    const { rig, place } = layer.actors.get("a");
    const { uDim, uHullCol } = rig.meshes[1].material.uniforms;
    expect([place.position.x, place.position.y]).toEqual([2, -4]);
    expect([rig.state.world, rig.state.arm, uDim.value]).toEqual([fullWorld, "base", 1]);
    const red = uHullCol.value.getHex();
    frame([at("a", heroLookId("zip", fullWorld), { dim: 0.5, rimColor: "#5d6577", arm: null })], 0);
    expect([uDim.value, uHullCol.value.getHex() === red, rig.state.arm]).toEqual([0.5, false, null]);
    frame([at("a", heroLookId("zip", fullWorld), { arm: "lance" })], 0);
    expect([uDim.value, uHullCol.value.getHex(), rig.state.arm]).toEqual([1, red, "lance"]);
    layer.clear();
  });

  it("plays the win once per rise of the flag, also when it rises in a frame without a tick", () => {
    const { layer, frame } = stubLayer();
    frame([at("a", "clunk")]);
    const { motion } = layer.actors.get("a");
    frame([at("a", "clunk", { win: true })], 0);
    expect(motion.act).toBe("idle");
    frame([at("a", "clunk", { win: true })]);
    expect(motion.act).toBe("win");
    for (let i = 0; i < 200; i += 1) frame([at("a", "clunk", { win: true })]);
    expect(motion.act).not.toBe("win");
    frame([at("a", "clunk")]);
    frame([at("a", "clunk", { win: true })]);
    expect(motion.act).toBe("win");
    layer.clear();
  });

  it("passes the reduce flashing setting of each frame on to the motion", () => {
    const { layer, frame } = stubLayer();
    for (const reduceFlashing of [true, false]) {
      frame([at("a", "clunk")], 16, { reduceFlashing });
      expect(layer.actors.get("a").motion.reduce).toBe(reduceFlashing);
    }
    layer.clear();
  });

  it("snapshot draws the still alone, gives its bitmap, and puts the live picture back", () => {
    const copies = stubCanvas();
    try {
      const { layer, canvas, seen, frame } = stubLayer();
      frame([at("a", "clunk")]);
      const live = layer.actors.get("a").rig.root;
      for (const [pose, w, h] of [["idle", 264, 352], ["win", 264, 352], ["unlit", 264, 352], ["win", 600, 900]]) {
        seen.length = 0;
        expect(layer.snapshot(getHeroDef(heroLookId("hoop", fullWorld)), pose, w, h)).toEqual({ width: w, height: h });
        expect(seen).toHaveLength(2);
        expect(seen[0].rigs.map((r) => r.name)).toEqual(["hoop"]);
        expect(seen[0].preset).toBe("menu");
        const shape = seen[0].rigs[0].getObjectByName("hoop-paint").material.uniforms.uFlash.value.y;
        expect(shape).toBe(pose === "unlit" ? 1 : 0); // a hero that is not earned is a dark shape
        expect([seen[1].rigs, seen[1].camera, seen[1].preset]).toEqual([[live], layer.camera, "match"]);
        expect(seen[1].viewport).toEqual([0, 0, 800, 400]);
        expect([canvas.width, canvas.height]).toEqual([1600, 800]);
      }
      layer.renderer.lost = true; // an empty still must not be kept
      expect(layer.snapshot(getHeroDef("hoop"), "win", 264, 352)).toBeNull();
      layer.renderer.lost = false;
      expect(copies[0]).toEqual([0, 800 - 704, 528, 704, 0, 0, 264, 352]); // drawn at twice its size, for smooth edges
      expect(copies[3]).toEqual([0, 0, 600, 900, 0, 0, 600, 900]); // the canvas grew for this one
      const last = layer.leaving.at(-1);
      expect(last.state.disposed).toBe(false); // the last still keeps the shaders until the next draw
      frame([at("a", "clunk")]);
      expect(last.state.disposed).toBe(true);
      layer.clear();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  // The first draw of a new shader stops the picture, so it is a few pixels nobody sees and the hero waits until it is over.
  it("shows a hero only after its shader was built and drawn once, unseen, and the graphics chip is through with it", async () => {
    stubCanvas();
    const { layer, seen, frame } = stubLayer();
    const sync = { signal: false, made: 0, deleted: 0 };
    let ms = 1000;
    vi.spyOn(performance, "now").mockImplementation(() => ms);
    let compiled;
    layer.renderer.compileAsync = () => new Promise((resolve) => { compiled = resolve; });
    layer.renderer.getContext = () => chip(sync);
    const shown = () => { seen.length = 0; frame([at("a", "zip")]); return { hero: layer.actors.get("a").place.visible, draws: seen.map((d) => [d.rigs.map((r) => r.name).join(), d.viewport.at(-1)]) }; };
    try {
      expect(shown()).toEqual({ hero: false, draws: [["", 400]] }); // the shader is being built
      compiled();
      await layer.kept.get("zip").done;
      expect(shown()).toEqual({ hero: false, draws: [["zip", 4], ["", 400]] }); // its first draw: 4 px, then the live picture again
      const sample = layer.kept.get("zip").root;
      const drawn = [];
      sample.traverse((o) => { if (o.isMesh && o.visible) drawn.push(o.name); });
      expect(drawn).toEqual(expect.arrayContaining(["zip-paint", "zip-hull", "things-paint", "arms-paint"])); // all that a hero can wear
      expect(shown()).toEqual({ hero: false, draws: [["", 400]] }); // the chip still works on it
      sync.signal = true;
      expect(shown()).toEqual({ hero: true, draws: [["zip", 400]] });
      expect(sync).toMatchObject({ made: 1, deleted: 1 });

      // A still asks for a hero that was never drawn: it waits, and the live picture is there again.
      sync.signal = false;
      expect(layer.snapshot(getHeroDef("nap"), "idle", 100, 120)).toBeNull();
      compiled();
      await layer.kept.get("nap").done;
      seen.length = 0;
      expect(layer.snapshot(getHeroDef("nap"), "idle", 100, 120)).toBeNull();
      expect([seen.length, layer.snapshot(getHeroDef("zip"), "idle", 100, 120)]).toEqual([0, { width: 100, height: 120 }]); // a moment for the heroes that are ready
      ms += 200;
      seen.length = 0;
      expect(layer.snapshot(getHeroDef("nap"), "idle", 100, 120)).toBeNull();
      expect(seen.map((d) => d.rigs.map((r) => r.name).join())).toEqual(["nap", "zip"]);
      expect(layer.snapshot(getHeroDef("nap"), "idle", 100, 120)).toBeNull();
      expect(layer.snapshot(getHeroDef("zip"), "idle", 100, 120)).toBeNull(); // also not of a hero that is ready: it would wait for the chip
      sync.signal = true;
      expect(layer.snapshot(getHeroDef("nap"), "idle", 100, 120)).toEqual({ width: 100, height: 120 });

      // A toy asks the same way, with Dot under it, and gives the live picture back too.
      ms += 200;
      sync.signal = false;
      expect(layer.toy("tree", 100, 120)).toBeNull();
      compiled();
      await layer.kept.get("dot").done;
      seen.length = 0;
      expect(layer.toy("tree", 100, 120)).toBeNull();
      expect(seen.map((d) => d.rigs.map((r) => r.name).join())).toEqual(["dot", "zip"]);
      sync.signal = true;
      expect(layer.toy("tree", 100, 120)).toEqual({ width: 100, height: 120 });
    } finally {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    }
  });

  it("gives a hero its first draw again when the graphics context was lost in it, or gave no mark", async () => {
    for (const hurt of [(sync) => { sync.lost = true; }, (sync) => { sync.known = false; }, (sync, layer) => { layer.warming.fence = null; }]) {
      const { layer, frame } = stubLayer();
      const sync = { signal: false, made: 0, deleted: 0, lost: false, known: true };
      layer.renderer.compileAsync = async () => {};
      layer.renderer.getContext = () => chip(sync);
      const shown = () => { frame([at("a", "zip")]); return layer.actors.get("a").place.visible; };
      shown();
      await layer.kept.get("zip").done;
      expect([shown(), sync.made]).toEqual([false, 1]);
      hurt(sync, layer);
      expect(shown()).toBe(false);
      expect(sync.made).toBe(sync.lost ? 1 : 2); // no draw while it is lost
      Object.assign(sync, { lost: false, known: true });
      shown();
      sync.signal = true;
      expect([shown(), sync.made]).toEqual([true, 2]);
    }
  });

  it("does not wait for ever for shapes that never load", async () => {
    vi.useFakeTimers();
    try {
      const { layer } = stubLayer();
      layer.renderer.compileAsync = async () => {};
      layer.renderer.getContext = () => chip({ signal: true });
      const { root } = buildDot(getMember("zip"), { size: "small" });
      const ready = () => layer.isBuilt("x", () => ({ root, loaded: new Promise(() => {}) }));
      expect(ready()).toBe(false);
      await vi.advanceTimersByTimeAsync(2900);
      expect(ready()).toBe(false);
      await vi.advanceTimersByTimeAsync(200);
      expect(ready()).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("jumps as high after a win as the page asks, a whole jump without a wish", () => {
    const top = (more) => {
      const { layer, frame } = stubLayer();
      const out = { high: 0, long: 0, flat: 1 };
      frame([at("a", "dot", more)]);
      for (let i = 0; i < 100; i += 1) {
        frame([at("a", "dot", { ...more, win: true })]);
        const { bob, sq } = layer.actors.get("a").motion.state;
        out.high = Math.max(out.high, bob);
        out.long = Math.max(out.long, sq);
        out.flat = Math.min(out.flat, sq);
      }
      return out;
    };
    const whole = top({});
    const low = top({ hop: 0.16, tall: 1.02 });
    expect(whole.high).toBeGreaterThan(0.4);
    expect(low.high).toBeLessThan(whole.high * 0.3);
    expect(whole.long).toBeGreaterThan(1.1);
    expect(low.long).toBeLessThan(1.03); // it stretches no further than the page allows
    expect(low.flat).toBeCloseTo(whole.flat, 1); // and squashes as softly as ever
  });

  it("cheers again for a second win while the first still plays, when the number of the win is a new one", () => {
    const { layer, frame } = stubLayer();
    const act = () => layer.actors.get("a").motion.state;
    frame([at("a", "dot")]);
    for (let i = 0; i < 25; i += 1) frame([at("a", "dot", { win: 500 })]);
    const { at: into } = act();
    expect([act().act, into > 0.3]).toEqual(["win", true]);
    expect(act().bob).toBeGreaterThan(0);
    frame([at("a", "dot", { win: 1500 })]);
    expect(act().at).toBeGreaterThan(into); // in the air: it lands first
    let starts = 0;
    for (let i = 0, last = act().at; i < 60; i += 1) {
      const { bob } = act();
      frame([at("a", "dot", { win: 1500 })]);
      if (act().at < last) { starts += 1; expect(bob).toBe(0); }
      last = act().at;
    }
    expect([act().act, starts]).toEqual(["win", 1]);
  });

  it("keeps its own habits low too, where something stands over its head", () => {
    const high = (hop) => {
      const { layer, frame } = stubLayer();
      frame([at("a", "dot", { hop })]);
      const { state } = layer.actors.get("a").motion;
      Object.assign(state, { act: "bounce", at: 0 });
      let top = 0;
      for (let i = 0; i < 60; i += 1) { frame([at("a", "dot", { hop })]); top = Math.max(top, state.bob); }
      return top;
    };
    expect(high(0.16)).toBeLessThan(high(1) * 0.4);
  });

  it("has no habits of its own where the page wants it quiet, and has them again after", () => {
    const { layer, frame } = stubLayer();
    const acts = (hop, seconds) => {
      const seen = new Set();
      for (let i = 0; i < seconds * 60; i += 1) { frame([at("a", "dot", { hop })]); seen.add(layer.actors.get("a").motion.state.act); }
      return [...seen];
    };
    expect(acts(0, 40)).toEqual(["idle"]);
    expect(acts(1, 40).length).toBeGreaterThan(1);
  });

  // A new hero on Result: its picture in the card comes alive.
  it("waits in the pose of its win still, goes on from there, and cheers anew when it is told to win", () => {
    stubCanvas();
    try {
      for (const id of ["zip", "nova", "gulp"]) {
        const { layer, seen, frame } = stubLayer();
        // Every part of a rig, where it is.
        const pose = (rig) => { const out = []; rig.traverse((o) => { o.updateMatrix(); out.push(...o.matrix.elements); }); return out; };
        for (let i = 0; i < 7; i += 1) frame([at("other", "dot")]); // not the first hero of this layer
        layer.snapshot(getHeroDef(id), "win", 264, 352);
        const still = pose(seen.at(-2).rigs[0]);
        for (let i = 0; i < 90; i += 1) frame([at("a", id, { win: "still" })]);
        const { rig, motion } = layer.actors.get("a");
        const held = pose(rig.root);
        expect(held).toHaveLength(still.length);
        held.forEach((v, i) => expect(Math.abs(v - still[i])).toBeLessThan(0.06)); // it is drawn between two ticks, so less than one tick away
        expect(motion.act).toBe("win");
        const { at: into } = motion.state;
        frame([at("a", id)]);
        expect(motion.state.at - into).toBeCloseTo(1 / 60, 5); // one tick on, in the same jump
        const step = Math.max(...pose(rig.root).map((v, i) => Math.abs(v - held[i])));
        expect(step).toBeLessThan(0.2);
        let last = motion.state.at;
        let anew = 0;
        for (let i = 0; i < 60; i += 1) {
          frame([at("a", id, { win: true })]);
          if (motion.state.at < last) anew += 1;
          last = motion.state.at;
        }
        expect([motion.act, anew]).toEqual(["win", 1]);
        layer.clear();
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("does not wait for ever for a chip that never answers", async () => {
    const { layer, frame } = stubLayer();
    layer.renderer.compileAsync = async () => {};
    layer.renderer.getContext = () => chip({ signal: false });
    frame([at("a", "zip")]);
    await layer.kept.get("zip").done;
    frame([at("a", "zip")]);
    expect(layer.actors.get("a").place.visible).toBe(false);
    layer.warming.atMs -= 3001;
    frame([at("a", "zip")]);
    expect(layer.actors.get("a").place.visible).toBe(true);
  });
});

// The rigs of the Dot family (src/hero/dots). Geometry builds in Node; no WebGL.
describe("Dot family rig", () => {
  const triangles = (rig) => rig.meshes.filter((m) => m.visible).reduce((n, m) => n + m.geometry.index.count / 3, 0);

  it("has baked meshes that belong to the definitions: the same parts, all of them there", () => {
    for (const def of [...FAMILY, THINGS_DEF, ARMS_DEF]) {
      for (const size of ["big", "small"]) {
        const mesh = readyMesh(def.id, size);
        expect(mesh.runs.length, `${def.id}.${size}: run scripts/bake-dots.mjs`).toBe(partsOf(def).length);
        if (size === "big") expect(mesh.runs.every(([, count]) => count > 0), def.id).toBe(true); // small: a tiny detail may go
        expect(Math.max(...mesh.bone.filter((_, i) => i % 2 === 0))).toBeLessThan(Math.max(1, bonesOf(def).length));
      }
    }
  });

  it("stays inside the phone budget of a match with every toy on it and the largest weapon", () => {
    for (const def of FAMILY) {
      for (const arm of ARM_IDS) {
        const rig = buildDot(def, { size: "small", light: "match" });
        rig.setWorld(fullWorld);
        rig.setArm(arm);
        expect(rig.meshes.filter((m) => m.visible).length).toBeLessThanOrEqual(6); // draw calls
        expect(triangles(rig), `${def.id} with ${arm}`).toBeLessThan(24000);
        rig.dispose();
      }
    }
  });

  it("draws only the toys of its world and only the weapon in its hand", () => {
    const rig = buildDot(getMember("dot"), { size: "small" });
    const shown = (name) => rig.meshes.find((m) => m.name === `${name}-paint`);
    const partsIn = (name) => {
      const { index } = shown(name).geometry;
      const { misc } = readyMesh(name, "small");
      return new Set(Array.from(index.array, (i) => misc[i * 2]));
    };
    expect(shown("things").visible).toBe(false);
    rig.setWorld(addThing(addThing(EMPTY_WORLD, "tree"), "rocket"));
    const things = new Set([...partsIn("things")].map((part) => THINGS[partsOf(THINGS_DEF)[part].thing].id));
    expect(things).toEqual(new Set(["tree", "rocket"]));
    for (const id of ARM_IDS) {
      rig.setArm(id);
      expect(new Set([...partsIn("arms")].map((part) => partsOf(ARMS_DEF)[part].arm))).toEqual(new Set([id]));
    }
    rig.setArm(null);
    expect(shown("arms").visible).toBe(false);
    rig.dispose();
  });

  it("has a model for every weapon of the game", () => {
    expect([...ARM_IDS].sort()).toEqual(Object.keys(WEAPONS).sort());
  });

  it("frees what it owns, once, and never a shape that others use", () => {
    const def = getMember("nap");
    const [a, b] = [buildDot(def, { size: "small" }), buildDot(def, { size: "small" })];
    const freed = [];
    for (const m of a.materials.owned) m.addEventListener("dispose", () => freed.push("material"));
    a.meshes[1].geometry.addEventListener("dispose", () => freed.push("shape"));
    expect(a.meshes[1].geometry).toBe(b.meshes[1].geometry);
    expect(a.meshes[1].geometry.userData.shared).toBe(true);
    a.dispose();
    a.dispose();
    expect(freed).toEqual(a.materials.owned.map(() => "material"));
    letGo("big");
    expect(freed).not.toContain("shape");
    letGo("small"); // a match that ends: its renderer lets go of the shapes, and they stay good
    expect(freed.filter((x) => x === "shape")).toHaveLength(1);
    expect(b.meshes[1].geometry.index.count).toBeGreaterThan(0);
    b.dispose();
    expect(keep({ userData: {} }, "big").userData.shared).toBe(true);
  });

  it("tell marks differ in shape only: the same length of line inside the same ripple", () => {
    const measure = (mark, r) => {
      let length = 0, at = [0, 0], far = [0, 0];
      const reach = (x, y) => { far = [Math.max(far[0], Math.abs(x - 50)), Math.max(far[1], Math.abs(y - 20))]; };
      mark({
        moveTo: (x, y) => { at = [x, y]; },
        lineTo: (x, y) => { length += Math.hypot(x - at[0], y - at[1]); reach(x, y); at = [x, y]; },
        rect: (x, y, w, h) => { length += 2 * (w + h); reach(x, y); reach(x + w, y + h); },
        ellipse: (x, y, a, b) => {
          for (let i = 0; i < 360; i += 1) length += Math.hypot(a * Math.sin((i * Math.PI) / 180), b * Math.cos((i * Math.PI) / 180)) * (Math.PI / 180);
          reach(x + a, y + b);
          reach(x - a, y - b);
        },
      }, 50, 20, r);
      return { length, far };
    };
    const plain = (r) => measure((ctx, x, y) => ctx.ellipse(x, y, r, r * 0.35), r);
    const shapes = new Set();
    for (const def of FAMILY) {
      shapes.add(TELL_MARKS[def.tellMark]);
      for (const r of [4, 10, 47]) {
        const { length, far } = measure(TELL_MARKS[def.tellMark], r);
        expect(length / plain(r).length, `${def.id} at ${r}`).toBeGreaterThan(0.98);
        expect(length / plain(r).length, `${def.id} at ${r}`).toBeLessThan(1.02);
        expect(far[0]).toBeLessThanOrEqual(r * 1.001);
        expect(far[1]).toBeLessThanOrEqual(r * 0.35 * 1.001);
      }
    }
    expect(shapes.size).toBe(FAMILY.length);
  });

  it("tell marks keep their ink when small: lines that cross would leave less than the plain ripple", () => {
    // The drawn area of each mark at the two sizes TowerScene uses (quiet r 4 with a 1.2 px line, loud r 10 with 2 px),
    // counted on a grid of 1/8 of the line width, against the plain ripple.
    const ink = (mark, r, width) => {
      const lines = [];
      let at = [0, 0];
      const to = (x, y) => { lines.push([at[0], at[1], x, y]); at = [x, y]; };
      mark({
        moveTo: (x, y) => { at = [x, y]; },
        lineTo: to,
        rect: (x, y, w, h) => { at = [x, y]; to(x + w, y); to(x + w, y + h); to(x, y + h); to(x, y); },
        ellipse: (x, y, a, b) => { at = [x + a, y]; for (let i = 1; i <= 48; i += 1) to(x + a * Math.cos((i * Math.PI) / 24), y + b * Math.sin((i * Math.PI) / 24)); },
      }, 0, 0, r);
      const half = width / 2;
      const near = (x, y) => lines.some(([x0, y0, x1, y1]) => {
        if (x < Math.min(x0, x1) - half || x > Math.max(x0, x1) + half || y < Math.min(y0, y1) - half || y > Math.max(y0, y1) + half) return false;
        const len = Math.hypot(x1 - x0, y1 - y0) || 1e-9;
        const u = Math.min(len, Math.max(0, ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / len));
        return Math.hypot(x - x0 - ((x1 - x0) * u) / len, y - y0 - ((y1 - y0) * u) / len) <= half;
      });
      const step = width / 8;
      let n = 0;
      for (let x = -r - width; x <= r + width; x += step) for (let y = -r * 0.35 - width; y <= r * 0.35 + width; y += step) if (near(x, y)) n += 1;
      return n;
    };
    for (const [r, width] of [[4, 1.2], [10, 2]]) {
      const plain = ink((ctx, x, y) => ctx.ellipse(x, y, r, r * 0.35), r, width);
      for (const def of FAMILY) expect(ink(TELL_MARKS[def.tellMark], r, width) / plain, `${def.id} at ${r}`).toBeGreaterThan(0.85);
    }
  });
});

describe("Dot family world", () => {
  it("goes into a code and back, and a code that is not one gives null", () => {
    const worlds = [EMPTY_WORLD, fullWorld, ...FAMILY.flatMap((m) => [0, 2, 5].map((power) => rivalWorld(m.id, power, { seed: power, champion: power })))];
    for (const world of worlds) {
      const code = encodeWorld(world);
      expect(code.length).toBeLessThanOrEqual(2 + THINGS.length * 3);
      expect(decodeWorld(code)).toEqual(world);
    }
    for (const code of ["", null, "A", "AAA", "zz", "A9", `${encodeWorld(fullWorld)}AAA`, "AAAAAAAA", "<script>"]) expect(decodeWorld(code), String(code)).toBeNull();
  });

  it("puts new toys apart from each other, each once, and takes them off again", () => {
    let world = EMPTY_WORLD;
    for (const t of THINGS) world = addThing(world, t.id);
    const ground = world.things.filter((t) => !THINGS.find((k) => k.id === t.id).flies);
    for (const a of ground) for (const b of ground) if (a !== b) expect(apart(a, b), `${a.id} and ${b.id}`).toBeGreaterThanOrEqual(CROWD);
    expect(addThing(world, THINGS[0].id)).toBe(world);
    for (const t of THINGS) world = removeThing(world, t.id);
    expect(world).toEqual(EMPTY_WORLD);
    expect(freeSpot(world)).toEqual(freeSpot(EMPTY_WORLD));
  });

  it("gives a rival the same world for the same level, more toys with more power, and a champion its design", () => {
    expect(rivalWorld("dot", 4, { seed: 7 })).toEqual(rivalWorld("dot", 4, { seed: 7 }));
    expect([0, 1, 2, 3, 4, 5].map((p) => rivalWorld("ray", p).things.length)).toEqual([0, 1, 2, 3, 4, 4]);
    expect(rivalWorld("ray", 3).design).toBe(0);
    DESIGNS.forEach((d, i) => { if (i) expect(rivalWorld("ray", 3, { champion: d.champions }).design).toBe(i); });
  });

  it("finds the toy under a finger, moves it there, and never on top of another one", () => {
    for (const def of FAMILY) {
      let world = addThing(addThing(EMPTY_WORLD, "house"), "tree");
      for (const { id } of world.things) {
        const thing = () => world.things.find((t) => t.id === id);
        const turn = turnToSee(def, thing(), 0);
        const [x, y] = footOf(def, thing(), turn);
        expect(thingAt(def, world, turn, x, y + 0.1), `${def.id} ${id}`).toBe(id);
      }
      const other = world.things.find((t) => t.id === "house");
      const [hx, hy] = footOf(def, other, 0);
      expect(dragThing(def, world, "tree", 0, hx, hy)).toBe(world);
      const moved = dragThing(def, world, "tree", 0, hx + 0.5 * def.size, hy - 0.5 * def.size);
      expect(apart(moved.things.find((t) => t.id === "tree"), other)).toBeGreaterThanOrEqual(CROWD);
    }
  });
});

describe("Dot family motion", () => {
  const DT = 1 / 60;

  // Scripted fighters: each writes the state of tick t (event bits are cleared before the call).
  const idle = () => {};
  const run = (s, t) => {
    s.vx = Math.min(7, t * 1.17);
    s.x += s.vx * DT;
  };
  const jump = (s, t) => {
    if (t === 5) {
      s.vy = 12.5;
      s.onGround = false;
      s.ev = EV.jump;
    }
    if (s.onGround) return;
    s.vy -= (s.vy > 0 ? 30 : 42) * DT;
    s.y += s.vy * DT;
    if (s.y > 0) return;
    s.y = 0;
    s.vy = 0;
    s.onGround = true;
    s.ev = EV.land;
  };
  const shoot = (every, reveal) => (s, t) => {
    s.reveal = Math.max(0, s.reveal - DT);
    if (t % every !== 5) return;
    s.ev |= EV.shot;
    s.reveal = reveal;
  };
  const hit = (dir) => (s, t) => {
    s.reveal = Math.max(0, s.reveal - DT);
    s.vx = t === 5 ? 3 * dir : 0;
    if (t !== 5) return;
    s.ev = EV.hit;
    s.reveal = 0.5;
  };
  const ko = (s, t) => {
    s.reveal = Math.max(0, s.reveal - DT);
    if (t !== 5) return;
    s.ev = EV.hit | EV.ko;
    s.ko = true;
    s.reveal = 0.5;
  };
  const win = (s, t) => {
    if (t === 5) s.ev = EV.win;
  };

  // Runs a script and calls read(pose, motion, t, out) after each tick; the pose is what the rig would draw.
  function play(def, ticks, drive, read, options) {
    const motion = createDotMotion(def, options);
    motion.setWorld(fullWorld);
    const state = createRigState();
    let pose;
    const rig = { state: { glowUp: false }, setGlowUp(on) { this.state.glowUp = on; }, pose: (p) => { pose = p; } };
    for (let t = 0; t < ticks; t += 1) {
      state.ev = 0;
      drive(state, t);
      const out = motion.step(state, DT);
      motion.apply(rig, 1);
      read(pose, motion, t, out);
    }
  }
  const all = { idle, run, jump, shoot: shoot(20, 0.35), hit: hit(1), ko, win };

  it("rigStateOf fills and returns the given object and never writes to the fighter", () => {
    const f = Object.freeze({
      x: 3, y: 4.5, vx: -7, vy: 2, onGround: false, climbing: { x: 3 }, facing: -1, ko: 1.7, locker: null, reveal: -0.4,
      team: 1, hitDir: -1, ev: EV.shot | EV.hit,
    });
    const out = createRigState();
    expect(rigStateOf(f, out)).toBe(out);
    expect(out).toEqual({
      x: 3, y: 4.5, vx: -7, vy: 2, onGround: false, climbing: true, facing: -1, ko: true, locker: false, reveal: 0, team: 1, hitDir: -1,
      ev: 3,
    });
    // a world that does not set `ev` and `hitDir` yet
    expect(rigStateOf({ ...f, ev: undefined, hitDir: undefined, reveal: 0.3 }, out)).toBe(out);
    expect(out.ev).toBe(0);
    expect(out.hitDir).toBe(0);
    expect(out.reveal).toBe(0.3);
  });

  it("only reads the state and gives one readout object", () => {
    for (const def of FAMILY) {
      const motion = createDotMotion(def, { menu: true });
      const out = motion.step(createRigState(), DT);
      for (const bit of [0, ...Object.values(EV)]) {
        const state = Object.freeze({ ...createRigState(), x: 1, vx: 3, ev: bit, ko: bit === EV.ko, reveal: 0.2 });
        for (let i = 0; i < 5; i += 1) expect(motion.step(state, DT)).toBe(out);
      }
    }
  });

  it.each(FAMILY)("$id keeps a sound pose in every moment: numbers only, the squash inside its limits, never far from its feet", (def) => {
    for (const [name, drive] of Object.entries(all)) {
      for (const options of [{}, { menu: true, seed: 3 }, { reduce: true }]) {
        play(def, 150, drive, (p) => {
          expect(p.every(Number.isFinite), name).toBe(true);
          expect(p[POSE.sq], name).toBeGreaterThanOrEqual(0.6);
          expect(p[POSE.sq], name).toBeLessThanOrEqual(1.35);
          expect(Math.abs(p[POSE.lag]), name).toBeLessThanOrEqual(0.45);
          expect(p[POSE.bob], name).toBeLessThan(1);
        }, options);
      }
    }
  });

  it.each(FAMILY)("$id comes to rest again after a hit, a jump and a win", (def) => {
    for (const drive of [jump, hit(-1), win]) {
      play(def, 330, drive, (p, motion, t) => {
        if (t < 320) return;
        expect(p[POSE.sq]).toBeCloseTo(1, 1);
        expect(motion.act).toBe("idle");
      });
    }
  });

  it("a respawn puts the pose back at rest at once, also from a knockout", () => {
    for (const def of FAMILY) {
      const drive = (s, t) => {
        ko(s, t);
        if (t < 60) return;
        s.ko = false;
        s.ev = t === 60 ? EV.respawn : 0;
      };
      play(def, 61, drive, (p, motion, t) => {
        if (t === 59) expect([motion.act, p[POSE.roll] > 1.2]).toEqual(["out", true]); // it lies on its side
        if (t === 60) expect([motion.act, Math.abs(p[POSE.roll]) < 0.1, Math.abs(p[POSE.sq] - 1) < 0.05]).toEqual(["idle", true, true]);
      });
    }
  });

  it("holds the weapon in front, near the place the shots leave from, in every shot", () => {
    for (const def of FAMILY) {
      const bone = bonesOf(def).findIndex((b) => b.name === "armL");
      play(def, 60, shoot(20, 0.35), (p, motion, t) => {
        if (t % 20 !== 5) return;
        const [x, y] = bendPoint(def, p, def.hand, bone, motion.yaw).map((v) => v * def.size);
        expect(x, def.id).toBeGreaterThan(0.2);
        expect(x, def.id).toBeLessThan(RULES.muzzle.x + 0.35);
        expect(Math.abs(y - RULES.muzzle.y), def.id).toBeLessThan(0.5);
      });
    }
  });

  it("asks for dust at a jump, a landing, a knockout and the hops of a win, and in no other tick", () => {
    const dusty = (drive, ticks = 150) => {
      const found = [];
      play(getMember("dot"), ticks, drive, (_, motion, t, out) => { if (out.dust) found.push(t); });
      return found;
    };
    expect(dusty(idle)).toEqual([]);
    expect(dusty(run)).toEqual([]);
    expect(dusty(shoot(20, 0.35))).toEqual([]);
    expect(dusty(jump)).toHaveLength(2);
    expect(dusty(ko)).toEqual([5]);
    expect(dusty(win)).toHaveLength(2);
  });

  it("flashes white on a hit only, fades in a tenth of a second, and stays far weaker with reduced effects", () => {
    for (const reduce of [false, true]) {
      let most = 0;
      let last = 0;
      play(getMember("ray"), 60, hit(1), (p, _, t) => {
        most = Math.max(most, p[POSE.flash]);
        if (p[POSE.flash] > 0.01) last = t;
      }, { reduce });
      expect(most).toBeLessThanOrEqual(reduce ? 0.25 : 1);
      expect(last - 5).toBeLessThanOrEqual(6);
    }
    for (const drive of [idle, run, jump, shoot(20, 0.35), win]) play(getMember("ray"), 90, drive, (p) => expect(p[POSE.flash]).toBe(0));
  });

  it("draws between two ticks with alpha", () => {
    const motion = createDotMotion(getMember("dot"));
    const state = createRigState();
    const seen = [];
    const rig = { state: {}, pose: (p) => seen.push(p[POSE.x]) };
    motion.step(state, DT);
    state.x = 1;
    motion.step(state, DT);
    for (const alpha of [0, 0.25, 1]) motion.apply(rig, alpha);
    expect(seen).toEqual([0, 0.25, 1]);
  });

  it("wakes Nap up when something happens to it, and lets it sleep when nothing does", () => {
    const lid = (drive) => {
      let last;
      play(getMember("nap"), 40, drive, (p) => { last = p[POSE.lid]; });
      return last;
    };
    expect(lid(run)).toBeLessThan(-0.5);
    expect(lid(idle)).toBeGreaterThan(-0.1);
  });
});

describe("glow-up everywhere and the Result card fixes (T-217)", () => {
  const at = (more = {}) => ({ slot: "a", heroId: "dot", x: 160, y: 320, facing: 1, ...more });
  const night = (rig) => rig.meshes[1].material.uniforms.uNight.value; // what the shader reads
  const gradient = { addColorStop() {} };
  const fakeCtx = (images = [], texts = []) => {
    const own = {
      globalAlpha: 1, letterSpacing: "0px", font: "600 11px x", createRadialGradient: () => gradient, createLinearGradient: () => gradient,
      measureText: (t) => ({ width: t.length * 7 }), fillText: (t) => texts.push(t), drawImage: () => images.push(own.globalAlpha),
      getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
    };
    return new Proxy(own, { get: (o, k) => o[k] ?? (() => {}) });
  };
  const stubStorage = () => {
    const store = new Map();
    vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
    const sprite = new Proxy({}, { get: () => () => {} });
    vi.stubGlobal("document", { addEventListener() {}, removeEventListener() {}, getElementById: () => null, createElement: () => ({ getContext: () => sprite }) });
    vi.stubGlobal("localStorage", { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) });
  };
  const glowSave = (on, more = {}) => saveProgress({ ...createProgress(), heroWins: { dot: 10 }, glowUps: on ? ["dot"] : [], ...more });
  // Every still the cards ask the hero layer for, with its look; the layer itself needs WebGL.
  const stills = () => {
    const made = [];
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(false);
    vi.spyOn(heroLayer, "snapshot").mockImplementation((def, pose, w, h, opts) => {
      made.push({ id: def.id, pose, glowUp: Boolean(opts?.glowUp) });
      return { width: w, height: h, close() {} };
    });
    return made;
  };
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    cardStills.clear();
  });

  it("puts the glow-up on an actor when its entry asks for it, and leaves the look alone when the entry has no field", () => {
    const { layer, frame } = stubLayer();
    frame([at({ glowUp: true })]);
    const { rig } = layer.actors.get("a");
    expect([rig.state.glowUp, night(rig)]).toEqual([true, 1]);
    frame([at()]); // an entry with no glowUp field keeps the look the rig wears
    expect(rig.state.glowUp).toBe(true);
    frame([at({ glowUp: false })]);
    expect([rig.state.glowUp, night(rig)]).toEqual([false, 0]);
    layer.clear();
  });

  it.each([false, true])("plays a trim once in the frame it is given and swaps the look at its low point (reduceFlashing %s)", (reduceFlashing) => {
    const { layer, frame } = stubLayer();
    const more = { reduceFlashing };
    frame([at({ glowUp: false })], 1000 / 60, more);
    const { rig, motion } = layer.actors.get("a");
    const looks = [];
    frame([at({ glowUp: true, trim: true })], 1000 / 60, more);
    expect(motion.trimming).toBe(true);
    for (let i = 0; i < 45; i += 1) {
      frame([at({ glowUp: true })], 1000 / 60, more);
      if (looks.at(-1) !== rig.state.glowUp) looks.push(rig.state.glowUp);
    }
    expect(looks).toEqual([false, true]);
    expect(motion.trimming).toBe(false);
    layer.clear();
  });

  it.each([false, true])("starts a trim from the look the rig shows: two taps in one frame never show the other look (%s)", (on) => {
    const { layer, frame } = stubLayer();
    frame([at({ glowUp: on })]);
    const { rig, motion } = layer.actors.get("a");
    const looks = new Set();
    frame([at({ glowUp: on, trim: on })]); // the save is back where it was, and one trim toward it runs
    expect(motion.trimming).toBe(true);
    for (let i = 0; i < 45; i += 1) {
      frame([at({ glowUp: on })]);
      looks.add(rig.state.glowUp);
    }
    expect([...looks]).toEqual([on]);
    layer.clear();
  });

  it("draws a still with the night lights when asked, and without them by default", async () => {
    await loadBig("clunk", "things");
    stubCanvas();
    const { layer, seen } = stubLayer();
    const shown = [];
    for (const glowUp of [true, false]) {
      seen.length = 0;
      layer.snapshot(getHeroDef("clunk"), "win", 120, 160, { glowUp });
      shown.push(night({ meshes: seen[0].rigs[0].getObjectsByProperty("isMesh", true) }));
    }
    expect(shown).toEqual([1, 0]);
    layer.clear();
  });

  it.each([true, false])("dresses the player's hero on Home and Result in the glow-up when the switch is %s", (on) => {
    stubStorage();
    glowSave(on);
    const game = { viewWidth: 891, viewHeight: 411, dpr: 1, switchScene: () => true };
    const home = new MenuScene();
    home.onEnter(game);
    let actors = [];
    home.renderHeroes = (_g, _rig, list) => { actors = list; };
    home.render(fakeCtx(), 1, game);
    expect(actors.map((a) => [a.slot, a.glowUp])).toEqual([["home-p1", on]]);
    const result = new GameOverScene();
    result.onEnter(game, { payload: { map: "tower", botRank: 0, stats: {}, playerLook: "dot~DBAEQ" } });
    result.renderHeroes = (_g, _rig, list) => { actors = list; };
    result.render(fakeCtx(), 1, game);
    expect(actors.map((a) => [a.slot, a.glowUp])).toEqual([["result-p1", on]]);
  });

  it("keeps the night lights of one hero off another hero on Home", () => {
    stubStorage();
    glowSave(true, { equipped: { ...createProgress().equipped, hero: "clunk" } });
    const home = new MenuScene();
    home.onEnter({ viewWidth: 891, viewHeight: 411 });
    let actors = [];
    home.renderHeroes = (_g, _rig, list) => { actors = list; };
    home.render(fakeCtx(), 1, null);
    expect(actors[0]).toMatchObject({ heroId: expect.stringMatching(/^clunk/), glowUp: false });
  });

  it.each(FAMILY.map((c) => [c.id]))("draws the AT NIGHT card of %s with its night lights and its hero card plain", (id) => {
    const made = stills();
    const state = { ...createProgress(), heroWins: { [id]: 10 }, cards: [`moment.glowup.${id}`, `creature.${id}`], met: [], cardDates: {}, mapMatches: {} };
    drawCard(fakeCtx(), cardDef(`moment.glowup.${id}`), state, cardRect(0, 0, 160), { px: 1 });
    drawCard(fakeCtx(), cardDef(`creature.${id}`), state, cardRect(0, 0, 160), { px: 1 });
    expect(made.map((m) => [m.id, m.glowUp])).toEqual([[id, true], [id, false]]);
  });

  it("draws a card without a hero with the player's own look, the glow-up included, and dims the picture only", () => {
    const made = stills();
    const state = { ...createProgress(), heroWins: { dot: 10 }, glowUps: ["dot"], cards: ["moment.firstWin"], wins: 1, met: [], cardDates: {}, mapMatches: {} };
    const images = [];
    const texts = [];
    drawCard(fakeCtx(images, texts), cardDef("moment.firstWin"), state, cardRect(0, 0, 160), { px: 1, dim: 0.78 });
    expect(made).toEqual([{ id: "dot", pose: "win", glowUp: true }]);
    expect(images).toEqual([0.78]);
    expect(texts).toContain("FIRST WIN");
  });

  describe("Result", () => {
    // A Result screen after a match that gave `cards`; `frame` draws one frame and counts the new stills.
    function result({ cards = ["moment.firstWin"], seen = false, book = false, map = "tower" } = {}) {
      stubStorage();
      saveProgress({ ...createProgress(), stars: 3, wins: 1, cards: [...createProgress().cards, ...cards] });
      const made = stills();
      const went = [];
      const game = {
        viewWidth: 891, viewHeight: 411, dpr: 1, scenes: new Map(book ? [["book", {}]] : []),
        switchScene: (name, payload) => (name === "book" && !book ? false : (went.push([name, payload]), true)),
      };
      const s = new GameOverScene();
      const progress = { starsFrom: 0, starsTo: 3, won: true, breakdown: [], unlocked: [], cards, rankFrom: 0, rankTo: 0 };
      s.onEnter(game, { payload: { map, botRank: 0, stats: { p1Kills: 3, p2Kills: 1 }, playerLook: "dot", progress, ...(seen && { seen }) } });
      s.renderHeroes = () => {};
      const frame = () => {
        made.length = 0;
        const texts = [];
        s.render(fakeCtx([], texts), 1, game);
        s.update(1 / 60);
        return { made: made.length, texts };
      };
      return { s, game, went, frame };
    }

    it.each([["tower", "TOWER · VS ROOKIE"], [undefined, "VS ROOKIE"]])("writes the line under the score with no leading separator (map %s)", (map, line) => {
      const { frame } = result({ map, cards: [] });
      expect(frame().texts).toContain(line);
    });

    // A tap on the big card, through the real pointer path.
    const tapCard = (s, game) => {
      const { x, y, width, height } = s.box.prize;
      const { scale, offsetX, offsetY } = s.transform;
      const pointer = { id: 1, x: offsetX + (x + width / 2) * scale, y: offsetY + (y + height / 2) * scale };
      s.handlePointerDown(pointer, game);
      s.handlePointerUp(pointer, game);
      if (s.pending) s.firePending(game);
    };

    it("ends the show with a tap on the big card, then opens the Star Book at that card", () => {
      const { s, game, went } = result({ book: true });
      s.update(SHOW_START_MS / 1000);
      tapCard(s, game);
      expect([s.running, went]).toEqual([false, []]);
      s.update(SKIP_GUARD_SECONDS);
      tapCard(s, game);
      expect(went).toEqual([["book", { card: "moment.firstWin", back: { scene: "game_over", payload: expect.objectContaining({ seen: true }) } }]]);
    });

    it("a fast double tap on the big card only ends the show: the book opens on a tap 0.3 s or more after it", () => {
      const { s, game, went } = result({ book: true });
      s.update(SHOW_START_MS / 1000);
      tapCard(s, game);
      s.update(SKIP_GUARD_SECONDS - 0.05);
      tapCard(s, game); // the second tap of a double tap
      expect(went).toEqual([]);
      s.update(0.05);
      tapCard(s, game);
      expect(went.map(([name]) => name)).toEqual(["book"]);
    });

    it("leaves the big card without a press after the show when there is no book", () => {
      const { s, game, went } = result();
      s.update(SHOW_START_MS / 1000);
      tapCard(s, game); // the show can still be ended
      expect(s.running).toBe(false);
      s.update(1);
      expect(s.byId.get("prize").disabled).toBe(true);
      tapCard(s, game);
      expect(went).toEqual([]);
    });

    it("makes one still a frame when it opens again from the book, and shows every picture in the end", () => {
      const cards = ["moment.firstWin", "moment.flawless", "moment.rank2", "secret.tower.mug"];
      const { s, frame } = result({ cards, seen: true });
      const frames = Array.from({ length: 8 }, frame);
      const counts = frames.map((f) => f.made);
      expect(Math.max(...counts)).toBe(1);
      expect(counts.at(-1)).toBe(0);
      expect([s.card.id, frames.at(-1).texts.includes("3 CARDS")]).toEqual(["moment.firstWin", true]);
    });
  });
});
